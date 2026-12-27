import { record, adminLogin, auditRoute } from "./audit.mjs";
import { randomUUID } from "node:crypto";
import { createEspeak, encodeWav } from "@spelling-creator/spellophone";
import { ctCode, modules, topics } from "./content.mjs";

let narration;

const user = {
  id: "reviewer", student_id: "demo-student", role: "student", username: "demo_login",
  full_name: "UI Reviewer", email: "reviewer@example.invalid", organization_name: "Demo Classroom",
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

export function createDemoApi() {
  const sessions = new Map();
  const reply = (res, value) => json(res, 200, value);
  const fail = (res, code, detail) => json(res, code, { detail });

  return async function demoApi(req, res, next) {
    const path = new URL(req.url, "http://localhost").pathname;
    if (path !== "/api" && !path.startsWith("/api/")) return next();
    const route = path.slice(4);

    try {
      if (req.method === "POST" && route === "/auth/login") {
        const { username, password, code } = await readBody(req);
        if (username === "demo_super") {
          const admin = adminLogin(password, code);
          await record(req, "demo_super", Boolean(admin));
          if (!admin) return fail(res, 401, "Check your credentials and private access code.");
          return reply(res, { admin });
        }
        await record(req, username === user.username ? user.username : "Unknown",
          username === user.username && password === "demo123");
        if (username !== user.username || password !== "demo123") {
          return fail(res, 401, "Incorrect demo username or password.");
        }
        const token = randomUUID();
        sessions.set(token, { progress: null, profile: { ...user } });
        return reply(res, { access_token: token, token_type: "bearer", user });
      }

      if (route === "/audit" || route === "/audit/logout") {
        return auditRoute(req, route, data => reply(res, data), (status, msg) => fail(res, status, msg));
      }
      const session = sessions.get(req.headers.authorization?.replace(/^Bearer /, ""));
      if (!session) return fail(res, 401, "Sign in to the demo first.");
      const progress = session.progress;
      const xp = progress?.xp_earned ?? 0;
      if (req.method === "GET") {
        switch (route) {
          case "/auth/me": return reply(res, session.profile);
          case "/content/mine": return reply(res, { content: modules.map((m) => m.key) });
          case "/modules/catalog":
          case "/modules/mine": return reply(res, modules);
          case "/ct/progress/me": return reply(res, progress ? [progress] : []);
          case "/subjects":
          case "/subtopic-progress":
          case "/feedback/student/demo-student":
          case "/student-badges": return reply(res, []);
          case "/student-progress": return reply(res, {
            student_id: user.student_id, streak_days: progress ? 1 : 0, xp_total: xp, level: 1,
            courses_completed: Number(progress?.lesson_status === "completed"), courses_total: 1,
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
          if (Object.hasOwn(topics, code)) return reply(res, topics[code]);
        }
      }

      if (req.method === "POST") {
        if (route === "/doubts/ask") {
          const { topic_code } = await readBody(req);
          const isCT = topic_code === ctCode;
          const title = isCT ? "Counting equal groups" : "Using examples";
          const text = isCT ? "Multiply the number of groups by the amount in one group." :
            "Collect examples from both groups. Look for a divider that separates them.";
          return reply(res, { text, scene: { title, visual: { kind: "title", title, subtitle: text }, beats: [{ say: text }] } });
        }

        if (["lesson", "mathlab", "quiz"].some((action) => route === `/ct/progress/${action}`)) {
          const body = await readBody(req);
          if (body.capsule_id !== ctCode) return fail(res, 404, "Sample lesson not found.");
          const row = progress ?? {
            capsule_id: ctCode, lesson_status: "not_started", lesson_completed_at: null,
            mathlab_solved: 0, mathlab_revealed: 0, mathlab_total: 1,
            quiz_best_score: null, quiz_last_score: null, quiz_total: null, quiz_attempts: 0,
            quiz_completed_at: null, xp_earned: 0,
          };
          const now = new Date().toISOString();

          if (route.endsWith("/lesson") && row.lesson_status !== "completed") {
            row.lesson_status = body.status === "completed" ? "completed" : "in_progress";
            if (row.lesson_status === "completed") row.lesson_completed_at = now;
          } else if (route.endsWith("/mathlab")) {
            row.mathlab_solved = Math.max(row.mathlab_solved, Number(Boolean(body.solved?.includes("W1"))));
            row.mathlab_revealed = Math.max(row.mathlab_revealed, Number(Boolean(body.revealed?.includes("W1"))));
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
          const text = typeof body.text === "string" ? body.text.trim() : "";
          if (!text || text.length > 1200 || text.includes("\0")) {
            return fail(res, 400, "Narration text must contain 1 to 1200 characters.");
          }
          try {
            // Prefer neural narration when configured; retain the offline demo fallback.
            if (process.env.OPENAI_API_KEY) {
              const speech = await fetch("https://api.openai.com/v1/audio/speech", {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  model: "gpt-4o-mini-tts",
                  voice: "coral",
                  input: text,
                  instructions: "Speak like a patient, warm classroom tutor. Use clear articulation, natural pitch, gentle sentence pauses and a steady conversational pace. Avoid exaggerated emphasis.",
                  response_format: "wav",
                  speed: 0.95,
                }),
                signal: AbortSignal.timeout(15000),
              });
              if (!speech.ok) throw new Error(`Neural narration returned ${speech.status}`);
              const audio = Buffer.from(await speech.arrayBuffer());
              res.writeHead(200, {
                "Content-Type": "audio/wav",
                "Content-Length": audio.byteLength,
                "Cache-Control": "no-store",
              });
              return res.end(audio);
            }
            narration ??= createEspeak({ languages: ["en"] }).catch((error) => {
              narration = undefined;
              throw error;
            });
            const engine = await narration;
            const { samples, sampleRate } = engine.synthesize(text, { voice: "en-gb+f3", rate: 155 });
            const audio = encodeWav(samples, sampleRate);
            res.writeHead(200, {
              "Content-Type": "audio/wav",
              "Content-Length": audio.byteLength,
              "Cache-Control": "no-store",
            });
            return res.end(audio);
          } catch (error) {
            console.error("Demo narration failed:", error);
            return fail(res, 503, "Narration is temporarily unavailable.");
          }
        }
      }

      return fail(res, 404, "This feature is unavailable in the demo.");
    } catch {
      return fail(res, 400, "Invalid demo request.");
    }
  };
}
