// API calls for the teacher, parent, school-admin and super-admin portals,
// and for reporting Computational Thinking progress (lesson, MathLab, quiz).
// School-admin calls take an optional `orgId`: the super admin manages any
// school through the same endpoints by naming it.
import { API_BASE as base, getAuthHeaders, getToken, unwrap } from "@/api/client";

const json = (method: string, body?: unknown): RequestInit => ({
  method, headers: getAuthHeaders(), body: body === undefined ? undefined : JSON.stringify(body),
});
const get = <T,>(path: string) => fetch(`${base}${path}`, { headers: getAuthHeaders() }).then((r) => unwrap<T>(r));
const send = <T,>(path: string, method: string, body?: unknown) => fetch(`${base}${path}`, json(method, body)).then((r) => unwrap<T>(r));
const withOrg = (path: string, orgId?: string | null) =>
  orgId ? `${path}${path.includes("?") ? "&" : "?"}org_id=${encodeURIComponent(orgId)}` : path;

// ── Shared shapes ────────────────────────────────────────────────────────────

export type CtProgressRow = {
  capsule_id: string;
  lesson_status: "not_started" | "in_progress" | "completed";
  lesson_completed_at: string | null;
  mathlab_solved: number;
  mathlab_revealed: number;
  mathlab_total: number;
  quiz_best_score: number | null;
  quiz_last_score: number | null;
  quiz_total: number | null;
  quiz_attempts: number;
  quiz_completed_at: string | null;
  xp_earned: number;
  updated_at: string;
};

export type StudentSummary = {
  student_id: string;
  user_id: string;
  full_name: string;
  username: string;
  email: string;
  is_active: boolean;
  class_id: string | null;
  class_name: string | null;
  teacher_id: string | null;
  teacher_name: string | null;
  xp_total: number;
  level: number;
  streak_days: number;
  lessons_started: number;
  lessons_completed: number;
  mathlab_solved: number;
  quizzes_taken: number;
  quiz_average: number | null;
  comments: number;
  last_active: string | null;
};

export type TeacherComment = {
  id: string;
  teacher_id: string;
  teacher_name: string;
  body: string;
  read_by_student: boolean;
  created_at: string;
};

export type QuizAttemptRow = {
  id: string;
  capsule_id: string;
  score: number;
  total: number;
  answers: { question: string; selected: string | null; correct_answer: string; is_correct: boolean }[];
  created_at: string;
};

export type StudentDetail = Omit<StudentSummary, "comments"> & {
  ct_progress: CtProgressRow[];
  quiz_attempts: QuizAttemptRow[];
  comments: TeacherComment[];
  parents: { parent_id: string; user_id: string; full_name: string; email: string }[];
};

// ── Student: CT progress reporting ───────────────────────────────────────────

export type CtProgressResult = { progress: CtProgressRow; xp_awarded: number; xp_total: number; level: number };

/** The student's own rows also carry the MathLab problem ids, so any device can restore them. */
export type MyCtProgressRow = CtProgressRow & { mathlab_solved_ids: string[]; mathlab_revealed_ids: string[] };
export const getMyCtProgress = () => get<MyCtProgressRow[]>("/ct/progress/me");

/** An AI Explorer experiment or a module's "Start here" guide (with its warm-up quiz score). */
export type ActivityKind = "experiment" | "guide";
export type ActivityRow = {
  kind: ActivityKind; item_id: string; status: "in_progress" | "completed";
  score: number | null; total: number | null; completed_at: string | null; updated_at: string;
};
export const getMyActivities = () => get<ActivityRow[]>("/ct/progress/activities/me");
export const reportActivity = (body: { kind: ActivityKind; item_id: string; status: "in_progress" | "completed"; score?: number; total?: number }) =>
  send<ActivityRow>("/ct/progress/activity", "POST", body);
export const reportLessonProgress = (capsule_id: string, status: "in_progress" | "completed") =>
  send<CtProgressResult>("/ct/progress/lesson", "POST", { capsule_id, status });
export const reportMathLabProgress = (capsule_id: string, solved: string[], revealed: string[], total: number) =>
  send<CtProgressResult>("/ct/progress/mathlab", "POST", { capsule_id, solved, revealed, total });
export const reportQuizResult = (body: {
  capsule_id: string; score: number; total: number;
  answers: { question: string; selected: string | null; correct_answer: string; is_correct: boolean }[];
}) => send<CtProgressResult>("/ct/progress/quiz", "POST", body);
export const getStudentProgressDetail = (studentId: string) => get<StudentDetail>(`/ct/students/${studentId}`);

// ── Teacher ──────────────────────────────────────────────────────────────────

export type TeacherClass = {
  id: string; name: string; join_code: string; teacher_id: string; created_at: string | null; pending_requests: number;
  students: { id: string; full_name: string; username: string; xp_total: number; level: number }[];
};
export type SchoolStudentPick = { student_id: string; full_name: string; username: string; class_id: string | null; class_name: string | null };
export type JoinRequestRow = {
  id: string; full_name: string; username: string; class_id: string; class_name: string | null;
  status: "pending" | "approved" | "rejected"; created_at: string; decided_at: string | null;
};

export const teacherClasses = () => get<TeacherClass[]>("/classes");
export const teacherCreateClass = (name: string) => send<TeacherClass>("/classes", "POST", { name });
export const teacherRenameClass = (id: string, name: string) => send<TeacherClass>(`/classes/${id}`, "PATCH", { name });
export const teacherRegenerateCode = (id: string) => send<TeacherClass>(`/classes/${id}/regenerate-code`, "POST");
export const teacherDeleteClass = (id: string) => send<{ ok: boolean }>(`/classes/${id}`, "DELETE");
export const teacherAddStudent = (classId: string, body: { full_name: string; username: string; email?: string; password: string }) =>
  send<TeacherClass>(`/classes/${classId}/students`, "POST", body);
export const teacherAssignStudents = (classId: string, studentIds: string[]) =>
  send<TeacherClass>(`/classes/${classId}/assign`, "POST", { student_ids: studentIds });
export const teacherRemoveStudent = (classId: string, studentId: string) =>
  send<TeacherClass>(`/classes/${classId}/students/${studentId}`, "DELETE");
export const teacherSchoolStudents = () => get<SchoolStudentPick[]>("/classes/school-students");
export const teacherJoinRequests = () => get<JoinRequestRow[]>("/classes/join-requests");
export const teacherClassProgress = (classId: string) =>
  get<{ class_id: string; class_name: string; students: StudentSummary[] }>(`/classes/${classId}/progress`);
export const teacherStudentDetail = (studentId: string) => get<StudentDetail>(`/classes/students/${studentId}`);
export const teacherSendComment = (studentId: string, body: string) =>
  send<{ id: string }>("/feedback", "POST", { student_id: studentId, body });

export type ParentThread = {
  parent_id: string; parent_name: string; student_id: string | null; student_name: string | null;
  last_message: string | null; last_message_at: string | null;
};
export type ChatMessage = { id: string; sender_role: "parent" | "teacher"; body: string; created_at: string };

export const teacherParentThreads = () => get<ParentThread[]>("/parent/teacher/threads");
export const teacherParentThread = (parentId: string) => get<ChatMessage[]>(`/parent/teacher/thread/${parentId}`);
export const teacherReplyToParent = (parentId: string, body: string, studentId?: string | null) =>
  send<ChatMessage>("/parent/teacher/reply", "POST", { parent_id: parentId, student_id: studentId ?? null, body });

// ── Parent ───────────────────────────────────────────────────────────────────

export const parentChildren = () => get<StudentSummary[]>("/parent/children");
export const parentChildDetail = (studentId: string) => get<StudentDetail>(`/parent/children/${studentId}`);
export const parentMessages = (teacherId: string) => get<ChatMessage[]>(`/parent/messages?teacher_id=${teacherId}`);
export const parentSendMessage = (teacherId: string, body: string, studentId?: string | null) =>
  send<ChatMessage>("/parent/messages", "POST", { teacher_id: teacherId, student_id: studentId ?? null, body });

// ── School admin (and super admin with orgId) ────────────────────────────────

export type SchoolOverviewOut = {
  total_students: number; total_teachers: number; total_parents: number; total_classes: number;
  pending_requests: number; organization_name: string | null;
};
export type SchoolClassRow = {
  id: string; name: string; join_code: string; teacher_id: string | null; teacher_name: string | null;
  student_count: number; pending_requests: number; created_at: string | null;
};
export type SchoolPerson = {
  id: string; username: string; full_name: string; email: string;
  role: "student" | "teacher" | "parent" | "school_admin" | "super_admin";
  class_id: string | null; class_name: string | null; created_at: string; is_active: boolean; last_login: string | null;
  student_id: string | null; teacher_id: string | null; parent_id: string | null;
  children: { student_id: string; full_name: string }[];
  parents: { user_id: string; full_name: string }[];
  classes: { id: string; name: string }[];
};
export type SignupRequestRow = {
  id: string; full_name: string; username: string; email: string; class_id: string; class_name: string;
  teacher_name: string | null; status: "pending" | "approved" | "rejected"; created_at: string; decided_at: string | null;
};
export type SchoolStatsOut = {
  students: { id: string; full_name: string; username: string; class_name: string | null; xp_total: number; level: number;
    streak_days: number; login_count: number; total_minutes: number; lessons_completed: number; mathlab_solved: number;
    quiz_average: number | null }[];
  teachers: { id: string; full_name: string; username: string; login_count: number; total_minutes: number; classes: number }[];
  total_students: number; total_teachers: number;
};

export const schoolOverview = (orgId?: string | null) => get<SchoolOverviewOut>(withOrg("/school-admin/overview", orgId));
export const schoolClasses = (orgId?: string | null) => get<SchoolClassRow[]>(withOrg("/school-admin/classes", orgId));
export const schoolCreateClass = (name: string, teacherId: string | null, orgId?: string | null) =>
  send<SchoolClassRow>(withOrg("/school-admin/classes", orgId), "POST", { name, teacher_id: teacherId });
export const schoolRenameClass = (id: string, name: string, orgId?: string | null) =>
  send<SchoolClassRow>(withOrg(`/school-admin/classes/${id}`, orgId), "PATCH", { name });
export const schoolRegenerateCode = (id: string, orgId?: string | null) =>
  send<SchoolClassRow>(withOrg(`/school-admin/classes/${id}/regenerate-code`, orgId), "POST");
export const schoolAssignTeacher = (id: string, teacherId: string, orgId?: string | null) =>
  send<SchoolClassRow>(withOrg(`/school-admin/classes/${id}/assign-teacher`, orgId), "PATCH", { teacher_id: teacherId });
export const schoolAssignStudents = (id: string, studentIds: string[], orgId?: string | null) =>
  send<SchoolClassRow>(withOrg(`/school-admin/classes/${id}/assign-students`, orgId), "POST", { student_ids: studentIds });
export const schoolClassStudents = (id: string, orgId?: string | null) =>
  get<StudentSummary[]>(withOrg(`/school-admin/classes/${id}/students`, orgId));
export const schoolDeleteClass = (id: string, orgId?: string | null) =>
  send<{ ok: boolean }>(withOrg(`/school-admin/classes/${id}`, orgId), "DELETE");

export const schoolPeople = (role?: string, orgId?: string | null) =>
  get<SchoolPerson[]>(withOrg(`/school-admin/users${role ? `?role=${role}` : ""}`, orgId));
export const schoolCreatePerson = (
  role: "student" | "teacher" | "parent" | "school-admin",
  body: { full_name: string; username: string; email?: string; password: string; class_id?: string | null; student_ids?: string[] },
  orgId?: string | null,
) => send<SchoolPerson>(withOrg(`/school-admin/users/${role}`, orgId), "POST", body);
export const schoolUpdatePerson = (id: string, body: { full_name?: string; email?: string; class_id?: string | null; clear_class?: boolean }, orgId?: string | null) =>
  send<SchoolPerson>(withOrg(`/school-admin/users/${id}`, orgId), "PATCH", body);
export const schoolResetPassword = (id: string, newPassword: string, orgId?: string | null) =>
  send<{ ok: boolean }>(withOrg(`/school-admin/users/${id}/reset-password`, orgId), "POST", { new_password: newPassword });
export const schoolSetActive = (id: string, isActive: boolean, orgId?: string | null) =>
  send<SchoolPerson>(withOrg(`/school-admin/users/${id}/active`, orgId), "POST", { is_active: isActive });
export const schoolDeletePerson = (id: string, orgId?: string | null) =>
  send<{ ok: boolean }>(withOrg(`/school-admin/users/${id}`, orgId), "DELETE");
export const schoolLinkChildren = (parentUserId: string, studentIds: string[], orgId?: string | null) =>
  send<SchoolPerson>(withOrg(`/school-admin/parents/${parentUserId}/children`, orgId), "POST", { student_ids: studentIds });
export const schoolUnlinkChild = (parentUserId: string, studentId: string, orgId?: string | null) =>
  send<SchoolPerson>(withOrg(`/school-admin/parents/${parentUserId}/children/${studentId}`, orgId), "DELETE");
export const schoolStudentDetail = (studentId: string, orgId?: string | null) =>
  get<StudentDetail>(withOrg(`/school-admin/students/${studentId}`, orgId));
export const schoolStats = (orgId?: string | null) => get<SchoolStatsOut>(withOrg("/school-admin/stats", orgId));

export const schoolSignupRequests = (status: "pending" | "approved" | "rejected" | "all", orgId?: string | null) =>
  get<SignupRequestRow[]>(withOrg(`/school-admin/signup-requests?status=${status}`, orgId));
export const schoolApproveRequest = (id: string, orgId?: string | null) =>
  send<SchoolPerson>(withOrg(`/school-admin/signup-requests/${id}/approve`, orgId), "POST");
export const schoolRejectRequest = (id: string, orgId?: string | null) =>
  send<{ ok: boolean }>(withOrg(`/school-admin/signup-requests/${id}/reject`, orgId), "POST");

export async function schoolBulkImport(file: File, orgId?: string | null) {
  const fd = new FormData();
  fd.append("file", file);
  const t = getToken();
  const r = await fetch(`${base}${withOrg("/school-admin/bulk-import", orgId)}`, {
    method: "POST", body: fd, headers: t ? { Authorization: `Bearer ${t}` } : {},
  });
  return unwrap<{ students_created: number; teachers_created: number; rows_processed: number; errors: string[] }>(r);
}

// ── Super admin ──────────────────────────────────────────────────────────────

export type SchoolOrg = {
  id: string; name: string; admin_contact_name: string | null; admin_contact_email: string | null;
  plan: "trial" | "standard" | "enterprise"; status: "draft" | "active" | "suspended"; user_count: number; created_at: string;
};
export type PlatformOverview = {
  total_schools: number; active_schools: number; total_students: number; total_teachers: number; total_parents: number;
  pending_requests: number; pending_invoices: number;
};
export type SchoolSummary = {
  organization: SchoolOrg; students: number; teachers: number; parents: number; school_admins: number; classes: number;
  pending_requests: number; lessons_completed: number; quiz_average: number | null;
  admins: { id: string; full_name: string; username: string; email: string; is_active: boolean }[];
};
export type DirectoryUser = {
  id: string; full_name: string; username: string; email: string; role: string; is_active: boolean;
  organization_id: string | null; organization_name: string | null; created_at: string;
};

export const platformOverview = () => get<PlatformOverview>("/admin/overview");
export const listSchools = (search?: string) =>
  get<SchoolOrg[]>(`/admin/organizations${search ? `?search=${encodeURIComponent(search)}` : ""}`);
export const createSchool = (body: {
  name: string; admin_contact_name?: string; admin_contact_email?: string; admin_password?: string; plan?: string; status?: string;
}) => send<SchoolOrg>("/admin/organizations", "POST", body);
export const updateSchool = (id: string, body: { plan?: string; status?: string }) =>
  send<SchoolOrg>(`/admin/organizations/${id}`, "PATCH", body);
export const schoolSummary = (id: string) => get<SchoolSummary>(`/admin/organizations/${id}/summary`);
export const directory = (params: { search?: string; role?: string; orgId?: string }) => {
  const q = new URLSearchParams();
  if (params.search) q.set("search", params.search);
  if (params.role) q.set("role", params.role);
  if (params.orgId) q.set("org_id", params.orgId);
  return get<DirectoryUser[]>(`/admin/users?${q.toString()}`);
};

// ── Content assignment ───────────────────────────────────────────────────────
// Content is organised in modules — the built-in "ct" and "ai_explorer" plus
// any the super admin creates — and stays locked until assigned to a school.
export type ContentKey = string;
export type ContentAssignment = { catalog: { key: ContentKey; title: string; assigned: boolean }[]; assigned: ContentKey[] };
export const myContent = () => get<{ content: ContentKey[] }>("/content/mine");
export const schoolContent = (orgId: string) => get<ContentAssignment>(`/admin/organizations/${orgId}/content`);
export const setSchoolContent = (orgId: string, content: ContentKey[]) =>
  send<ContentAssignment>(`/admin/organizations/${orgId}/content`, "PUT", { content });

// ── Learning modules and generated topics ────────────────────────────────────
export type ModuleStyle = "ct" | "ai_explorer";
export type GuideStatus = "none" | "generating" | "draft" | "published" | "failed";
export type LearningModule = {
  id: string; key: string; title: string; subtitle: string | null; style: ModuleStyle; builtin: boolean;
  order_index: number; topics: number; published: number;
  /** The module's "Start here" guide lesson (see features/board). */
  guide_status: GuideStatus; guide_step: string | null; guide_error: string | null; guide_warnings: number;
};
export type TopicStatus = "generating" | "draft" | "published" | "failed";
export type ModuleTopic = {
  id: string; module_id: string; code: string; title: string; grade: number | null; unit: string | null; notes: string | null;
  status: TopicStatus; step: string | null; error: string | null; warnings: number; builtin: boolean;
  created_at: string | null; updated_at: string | null; published_at: string | null;
};

export const listModules = () => get<LearningModule[]>("/admin/modules");
export const createModule = (body: { title: string; subtitle?: string; style: ModuleStyle; with_guide: boolean }) =>
  send<LearningModule>("/admin/modules", "POST", body);
export const updateModule = (id: string, body: { title?: string; subtitle?: string }) =>
  send<LearningModule>(`/admin/modules/${id}`, "PATCH", body);
export const deleteModule = (id: string) => send<{ ok: boolean }>(`/admin/modules/${id}`, "DELETE");
export const generateGuide = (id: string, notes?: string) => send<LearningModule>(`/admin/modules/${id}/guide/generate`, "POST", { notes });
export const publishGuide = (id: string) => send<LearningModule>(`/admin/modules/${id}/guide/publish`, "POST");
export const unpublishGuide = (id: string) => send<LearningModule>(`/admin/modules/${id}/guide/unpublish`, "POST");
export const listTopics = (moduleId: string) => get<ModuleTopic[]>(`/admin/modules/${moduleId}/topics`);
export const createTopic = (moduleId: string, body: { title: string; grade: number; unit?: string; notes?: string }) =>
  send<ModuleTopic>(`/admin/modules/${moduleId}/topics`, "POST", body);
export const regenerateTopic = (id: string, notes?: string) => send<ModuleTopic>(`/admin/topics/${id}/regenerate`, "POST", { notes });
export const publishTopic = (id: string) => send<ModuleTopic>(`/admin/topics/${id}/publish`, "POST");
export const unpublishTopic = (id: string) => send<ModuleTopic>(`/admin/topics/${id}/unpublish`, "POST");
export const deleteTopic = (id: string) => send<{ ok: boolean }>(`/admin/topics/${id}`, "DELETE");

/** A module as a student sees it: only assigned modules carry topics (published ones). */
export type MyModule = {
  key: string; title: string; subtitle: string | null; style: ModuleStyle; builtin: boolean; assigned: boolean;
  topics: CatalogTopic[];
  /** It has a published "Start here" guide lesson. */
  guide: boolean;
};
export const myModules = () => get<MyModule[]>("/modules/mine");

/** A module's "Start here" guide lesson (drafts too, for the super admin's preview). */
export type ModuleGuideOut = {
  key: string; title: string; subtitle: string | null; style: ModuleStyle; status: GuideStatus;
  guide: import("@/features/board/types").ModuleGuide;
};
export const moduleGuide = (key: string) => get<ModuleGuideOut>(`/modules/${encodeURIComponent(key)}/guide`);

/** Ask Rai a doubt about the lesson on screen; Rai answers on its board. */
export type DoubtTurn = { q: string; a: string };
export type DoubtAnswer = {
  text: string;
  scene: import("@/features/board/types").BoardScene;
};
export const askRai = (body: {
  question: string; screen: string; lesson: string; module_key?: string; topic_code?: string; history: DoubtTurn[];
}) => send<DoubtAnswer>("/doubts/ask", "POST", body);

/** A generated topic's playable content (drafts too, for the super admin's preview). */
export type TopicContent = {
  code: string; title: string; grade: number | null; unit: string | null; status: TopicStatus; builtin: boolean;
  module: { key: string; title: string; style: ModuleStyle };
  content: Record<string, unknown>;
};
export const topicContent = (code: string) => get<TopicContent>(`/modules/topics/${encodeURIComponent(code)}`);

/** A published topic as lists show it (no lesson content). */
export type CatalogTopic = {
  code: string; title: string; grade: number | null; unit: string | null; builtin: boolean;
  has_mathlab: boolean; has_quiz: boolean; kind: "class" | "number" | null; type: "C" | "R" | null;
  practiceTopics: string[] | null;
};
export type CatalogModule = { key: string; title: string; subtitle: string | null; style: ModuleStyle; builtin: boolean; topics: CatalogTopic[] };
/** Every module and its published topics: the app's lesson catalog, from the database. */
export const catalogModules = () => get<CatalogModule[]>("/modules/catalog");

// ── Super admin → Claude usage ───────────────────────────────────────────────
export type UsageTotals = {
  calls: number; cost_usd: number; input_tokens: number; output_tokens: number;
  cache_write_5m_tokens: number; cache_write_1h_tokens: number; cache_read_tokens: number;
};
export type UsageGroup = { name: string; calls: number; cost_usd: number; input_tokens: number; output_tokens: number };
export type UsageCredits = { balance_usd: number; as_of: string | null; spent_since: number; remaining: number };
export type UsageSettings = { admin_key_set: boolean; admin_key_preview: string | null; credit_balance_usd: number | null; credit_as_of: string | null };
export type ClaudeUsage = {
  days: number; since: string;
  totals: UsageTotals; today: UsageTotals; this_month: UsageTotals; all_time: UsageTotals;
  unpriced_calls: number;
  daily: { date: string; calls: number; cost_usd: number; input_tokens: number; output_tokens: number }[];
  by_model: UsageGroup[]; by_feature: UsageGroup[];
  recent: { id: number; created_at: string; model: string; feature: string; input_tokens: number; output_tokens: number; cost_usd: number | null }[];
  credits: UsageCredits | null;
  settings: UsageSettings;
};
export type BilledCosts =
  | { available: false; reason: "no_key" | "error"; error?: string }
  | { available: true; total_usd: number; daily: { date: string; cost_usd: number }[];
      by_model: { name: string; cost_usd: number }[]; by_type: { name: string; cost_usd: number }[];
      credits: UsageCredits | null; note: string };

export const getClaudeUsage = (days: number) => get<ClaudeUsage>(`/admin/claude-usage?days=${days}`);
export const getBilledCosts = (days: number) => get<BilledCosts>(`/admin/claude-usage/billed?days=${days}`);
export const updateUsageSettings = (body: { admin_api_key?: string; credit_balance_usd?: number; credit_as_of?: string; clear_credit?: boolean }) =>
  send<UsageSettings>("/admin/claude-usage/settings", "PUT", body);
