import { randomUUID } from "node:crypto";
import { topics } from "./content.mjs";

const school = { organization_id: "review-school", organization_name: "Demo Classroom" };
const account = (id, username, role, full_name, extra = {}) => ({
  ...school, id, username, role, full_name, email: `${username}@example.invalid`, ...extra,
});

export const student = account("reviewer", "demo_login", "student", "Student Reviewer", { student_id: "demo-student" });
const child = account("sample-student-user", "sample_avery", "student", "Avery Demo", { student_id: "sample-student" });
const parent = account("review-parent", "demo_parent", "parent", "Morgan Demo", {
  parent_id: "demo-parent", linked_student_id: child.student_id,
});
const admin = account("review-admin", "demo_school", "school_admin", "School Reviewer");
const teacher = account("sample-teacher-user", "sample_sam", "teacher", "Sam Rivera", { teacher_id: "sample-teacher" });

export const accounts = new Map([student, parent, admin].map((profile) => [profile.username, profile]));

const recent = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
const classroom = {
  id: "sample-class", name: "Grade 6 · Blue", join_code: "BLUE06", teacher_id: teacher.teacher_id,
  teacher_name: teacher.full_name, student_count: 1, pending_requests: 1, created_at: recent,
};
const progress = [
  { code: "G6-FR-01", solved: 4, completed: true, score: 4 },
  { code: "G6-DH-04", solved: 2, completed: false, score: null },
].map(({ code, solved, completed, score }) => ({
  capsule_id: code, lesson_status: completed ? "completed" : "in_progress",
  lesson_completed_at: completed ? recent : null, mathlab_solved: solved, mathlab_revealed: 0,
  mathlab_total: topics.get(code).content.mathlab.length, quiz_best_score: score, quiz_last_score: score,
  quiz_attempts: score === null ? 0 : 1, quiz_total: score === null ? null : 5,
  quiz_completed_at: score === null ? null : recent, xp_earned: 10 * solved + (completed ? 10 : 0) + 2 * (score ?? 0),
  updated_at: recent,
}));
const summary = {
  student_id: child.student_id, user_id: child.id, full_name: child.full_name, username: child.username, email: child.email,
  is_active: true, class_id: classroom.id, class_name: classroom.name, teacher_id: teacher.teacher_id,
  teacher_name: teacher.full_name, xp_total: progress.reduce((sum, row) => sum + row.xp_earned, 0),
  level: 1, streak_days: 3, lessons_started: 2, lessons_completed: 1,
  mathlab_solved: 6, quizzes_taken: 1, quiz_average: 80, comments: 1, last_active: recent,
};
const detail = {
  ...summary, ct_progress: progress,
  quiz_attempts: [{ id: "sample-quiz", capsule_id: "G6-FR-01", score: 4, total: 5, answers: [], created_at: recent }],
  comments: [{
    id: "sample-comment", teacher_id: teacher.teacher_id, teacher_name: teacher.full_name,
    body: "Avery explained how fractions fit on a number line and is practising how to compare bars on a chart.",
    read_by_student: true, created_at: recent,
  }],
  parents: [{ parent_id: parent.parent_id, user_id: parent.id, full_name: parent.full_name, email: parent.email }],
};
const firstMessage = {
  id: "sample-message", sender_role: "teacher", body: "Avery worked through four fraction problems in MathLab this week.",
  created_at: recent,
};
const people = [child, teacher, parent, admin].map((person) => ({
  ...person, is_active: true, created_at: recent, last_login: recent,
  student_id: person.student_id ?? null, teacher_id: person.teacher_id ?? null, parent_id: person.parent_id ?? null,
  class_id: person === child ? classroom.id : null, class_name: person === child ? classroom.name : null,
  children: person === parent ? [{ student_id: child.student_id, full_name: child.full_name }] : [],
  parents: person === child ? [{ user_id: parent.id, full_name: parent.full_name }] : [],
  classes: person === teacher ? [{ id: classroom.id, name: classroom.name }] : [],
}));
const request = {
  id: "sample-request", full_name: "Jordan Demo", username: "sample_jordan", email: "sample_jordan@example.invalid",
  class_id: classroom.id, class_name: classroom.name, teacher_name: teacher.full_name,
  status: "pending", created_at: recent, decided_at: null,
};

export async function reviewPortal({ method, route, query, session, readBody, fail, reply }) {
  const { role } = session.profile;
  if (route.startsWith("/parent/") || (role === "parent" && route.startsWith("/ct/students/"))) {
    if (role !== "parent") return fail(403, "Sign in with the parent demo account.");
    if (method === "GET" && route === "/parent/children") return reply([summary]);
    if (method === "GET" && [`/parent/children/${child.student_id}`, `/ct/students/${child.student_id}`].includes(route)) {
      return reply(detail);
    }
    if (route === "/parent/messages" && method === "GET" && query.get("teacher_id") === teacher.teacher_id) {
      return reply([firstMessage, ...session.messages]);
    }
    if (route === "/parent/messages" && method === "POST") {
      const { teacher_id, student_id, body } = await readBody();
      if (teacher_id !== teacher.teacher_id || student_id !== child.student_id) return fail(404, "Conversation not found.");
      const text = typeof body === "string" ? body.trim() : "";
      if (!text || text.length > 2000) return fail(400, "Enter a message of up to 2,000 characters.");
      const message = { id: randomUUID(), sender_role: "parent", body: text, created_at: new Date().toISOString() };
      session.messages.push(message);
      if (session.messages.length > 50) session.messages.shift();
      return reply(message);
    }
    return fail(404, "Parent demo item not found.");
  }

  if (!route.startsWith("/school-admin/")) return;
  if (role !== "school_admin") return fail(403, "Sign in with the school-admin demo account.");
  if (method !== "GET") return fail(403, "School records are read-only in the review demo.");
  switch (route) {
    case "/school-admin/overview": return reply({
      total_students: 1, total_teachers: 1, total_parents: 1, total_classes: 1,
      pending_requests: 1, organization_name: school.organization_name,
    });
    case "/school-admin/classes": return reply([classroom]);
    case `/school-admin/classes/${classroom.id}/students`: return reply([summary]);
    case `/school-admin/students/${child.student_id}`: return reply(detail);
    case "/school-admin/users": return reply(people.filter((person) => !query.has("role") || person.role === query.get("role")));
    case "/school-admin/signup-requests": return reply(["all", "pending", null].includes(query.get("status")) ? [request] : []);
    case "/school-admin/stats": return reply({
      students: [{ ...summary, id: child.student_id, login_count: 5, total_minutes: 32 }],
      teachers: [{ id: teacher.teacher_id, full_name: teacher.full_name, username: teacher.username, login_count: 4, total_minutes: 24, classes: 1 }],
      total_students: 1, total_teachers: 1,
    });
    default: return fail(404, "School demo item not found.");
  }
}
