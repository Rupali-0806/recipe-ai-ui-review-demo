import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { ctCode, mathLabIds, modules, scripts, tools, topics } from "./content.mjs";
import { narrate } from "./narration.mjs";

const user = {
  id: "reviewer", student_id: "demo-student", role: "student", username: "demo_login",
  full_name: "Trials Reviewer", email: "reviewer@example.invalid", organization_name: "Demo Classroom",
};

function json(res, status, value) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(value));
}

async function readBody(req) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 32_768) throw new Error("Request is too large.");
  }
  const value = JSON.parse(body);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected a JSON object.");
  return value;
}

const digest = (value) => createHash("sha256").update(value).digest();
const sessionLifetime = 12 * 60 * 60 * 1000;
const maxSessions = 128;

export function createDemoApi({ password = process.env.DEMO_PASSWORD } = {}) {
  if (process.env.RENDER === "true" && !password) {
    throw new Error("Set DEMO_PASSWORD to the hosted reviewer password.");
  }
  const expected = digest(password ?? "demo123");
  const sessions = new Map();
  const reply = (res, value) => json(res, 200, value);
  const fail = (res, code, detail) => json(res, code, { detail });

  return async function demoApi(req, res, next) {
    const path = new URL(req.url, "http://localhost").pathname;
    if (path !== "/api" && !path.startsWith("/api/")) return next();
    const route = path.slice(4);

    try {
      if (req.method === "POST" && route === "/auth/login") {
        const { username, password } = await readBody(req);
        if (username !== user.username || typeof password !== "string" || !timingSafeEqual(digest(password), expected)) {
          return fail(res, 401, "Incorrect demo username or password.");
        }
        const token = randomUUID();
        if (sessions.size >= maxSessions) sessions.delete(sessions.keys().next().value);
        sessions.set(token, {
          progress: null, activities: new Map(), profile: { ...user }, expires: Date.now() + sessionLifetime,
        });
        return reply(res, { access_token: token, token_type: "bearer", user });
      }

      const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1];
      const session = sessions.get(token);
      if (!session || session.expires <= Date.now()) {
        sessions.delete(token);
        return fail(res, 401, "Sign in to the demo first.");
      }
      const progress = session.progress;
      const xp = progress?.xp_earned ?? 0;
      if (req.method === "GET") {
        switch (route) {
          case "/auth/me": return reply(res, session.profile);
          case "/content/mine": return reply(res, { content: modules.map((m) => m.key) });
          case "/modules/catalog":
          case "/modules/mine": return reply(res, modules);
          case "/ct/progress/me": return reply(res, progress ? [progress] : []);
          case "/ct/progress/activities/me": return reply(res, [...session.activities.values()]);
          case "/ct/students/demo-student": return reply(res, {
            ct_progress: progress ? [progress] : [], quiz_attempts: [], comments: [], parents: [],
            quiz_average: progress?.quiz_total ? 100 * progress.quiz_last_score / progress.quiz_total : null,
          });
          case "/subjects":
          case "/subtopic-progress":
          case "/feedback/student/demo-student":
          case "/student-badges": return reply(res, []);
          case "/student-progress": return reply(res, {
            student_id: user.student_id, streak_days: progress ? 1 : 0, xp_total: xp, level: 1,
            courses_completed: Number(progress?.lesson_status === "completed") +
              Number(modules[1].topics.every(({ code }) => session.activities.get(code)?.status === "completed")),
            courses_total: modules.length,
            items: [], recommended_courses: [],
          });
          case "/classes/leaderboard": return reply(res, {
            class_name: user.organization_name,
            entries: [{ student_id: user.student_id, full_name: user.full_name, xp_total: xp, level: 1, badges_claimed: 0, rank: 1, is_me: true }],
          });
          case "/analytics": return reply(res, {
            accuracy_series: progress?.quiz_total ? [{ date: progress.updated_at.slice(0, 10), accuracy: progress.quiz_last_score / progress.quiz_total * 100 }] : [],
            weak_topics: [], engagement_minutes: 0, suggestions: [],
          });
        }

        if (route.startsWith("/modules/topics/")) {
          const code = decodeURIComponent(route.slice("/modules/topics/".length));
          if (topics.has(code)) return reply(res, topics.get(code));
        }
        if (route.startsWith("/modules/scripts/")) {
          const key = decodeURIComponent(route.slice("/modules/scripts/".length));
          if (scripts.has(key)) return reply(res, { key, source: scripts.get(key) });
        }
        const tool = /^\/modules\/tools\/([a-z-]+)\.js$/.exec(route)?.[1];
        if (tools.has(tool)) {
          res.writeHead(200, {
            "Content-Type": "application/javascript; charset=utf-8",
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
          });
          return res.end(tools.get(tool));
        }
      }

      if (req.method === "POST") {
        if (route === "/doubts/ask") {
          const { topic_code } = await readBody(req);
          const hints = {
            [ctCode]: "Try listing factor pairs. A prime number has exactly two positive factors, one and itself. A composite number has more than two.",
            "target-g10": "Fit a boundary using the training throws, then check how well it separates scores from misses on the throws held back for testing.",
            "candle-g10": "Fit a line to the training measurements. Test how closely it predicts the heights you held back, then use it to estimate a new height.",
          };
          if (!Object.hasOwn(hints, topic_code)) return fail(res, 404, "Review activity not found.");
          const title = topics.get(topic_code).title;
          const text = hints[topic_code];
          return reply(res, { text, scene: { title, visual: { kind: "title", title, subtitle: text }, beats: [{ say: text }] } });
        }

        if (route === "/ct/progress/activity") {
          const { kind, item_id, status } = await readBody(req);
          if (kind !== "experiment" || !modules[1].topics.some(({ code }) => code === item_id)) {
            return fail(res, 404, "Review experiment not found.");
          }
          if (status !== "in_progress" && status !== "completed") return fail(res, 400, "Invalid activity status.");
          const prior = session.activities.get(item_id);
          if (prior?.status === "completed") return reply(res, prior);
          const now = new Date().toISOString();
          const row = { kind, item_id, status, score: null, total: null,
            updated_at: now, completed_at: status === "completed" ? now : null };
          session.activities.set(item_id, row);
          return reply(res, row);
        }

        if (["lesson", "mathlab", "quiz"].some((action) => route === `/ct/progress/${action}`)) {
          const body = await readBody(req);
          if (body.capsule_id !== ctCode) return fail(res, 404, "Sample lesson not found.");
          if (route.endsWith("/mathlab") && mathLabIds.size === 0) return fail(res, 404, "This lesson has no MathLab.");
          const row = progress ?? {
            capsule_id: ctCode, lesson_status: "not_started", lesson_completed_at: null,
            mathlab_solved: 0, mathlab_revealed: 0, mathlab_total: mathLabIds.size,
            mathlab_solved_ids: [], mathlab_revealed_ids: [],
            quiz_best_score: null, quiz_last_score: null, quiz_total: null, quiz_attempts: 0,
            quiz_completed_at: null, xp_earned: 0,
          };
          const now = new Date().toISOString();

          if (route.endsWith("/lesson") && row.lesson_status !== "completed") {
            row.lesson_status = body.status === "completed" ? "completed" : "in_progress";
            if (row.lesson_status === "completed") row.lesson_completed_at = now;
          } else if (route.endsWith("/mathlab")) {
            for (const field of ["solved", "revealed"]) {
              const ids = Array.isArray(body[field]) ? body[field].filter((id) => mathLabIds.has(id)) : [];
              const key = `mathlab_${field}_ids`;
              row[key] = [...new Set([...row[key], ...ids])];
              row[`mathlab_${field}`] = row[key].length;
            }
          } else if (route.endsWith("/quiz")) {
            if (!Number.isInteger(body.score) || !Number.isInteger(body.total) ||
                body.total < 1 || body.score < 0 || body.score > body.total) {
              return fail(res, 400, "Invalid sample quiz score.");
            }
            row.quiz_last_score = body.score;
            row.quiz_best_score = Math.max(row.quiz_best_score ?? 0, body.score);
            row.quiz_total = body.total;
            row.quiz_attempts += 1;
            row.quiz_completed_at = now;
          }
          row.xp_earned = (row.lesson_completed_at ? 10 : 0) + row.mathlab_solved * 10 + (row.quiz_best_score ?? 0) * 2;
          row.updated_at = now;
          session.progress = row;
          return reply(res, { progress: row, xp_awarded: row.xp_earned - xp, xp_total: row.xp_earned, level: 1 });
        }

        if (route.startsWith("/profile/")) return fail(res, 403, "Account settings are read-only in this demo.");
        if (route === "/tts/speech") {
          const body = await readBody(req);
          const text = typeof body.text === "string" ? body.text.trim().replace(/\s+/g, " ") : "";
          if (!text || text.length > 1200 || text.includes("\0") || /\S{136}/.test(text)) {
            return fail(res, 400, "Narration text must contain 1 to 1200 characters.");
          }
          const controller = new AbortController();
          const disconnect = () => controller.abort();
          res.once("close", disconnect);
          try {
            const audio = await narrate(text, controller.signal);
            if (res.destroyed) return;
            res.writeHead(200, {
              "Content-Type": "audio/wav",
              "Content-Length": audio.byteLength,
              "Cache-Control": "no-store",
            });
            return res.end(audio);
          } catch (error) {
            if (res.destroyed) return;
            console.error("Demo narration failed:", error);
            return fail(res, 503, "Narration is temporarily unavailable.");
          } finally {
            res.off("close", disconnect);
          }
        }
      }

      return fail(res, 404, "This feature is unavailable in the demo.");
    } catch {
      return fail(res, 400, "Invalid demo request.");
    }
  };
}
