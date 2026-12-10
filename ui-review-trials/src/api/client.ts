import { DEMO } from "@/lib/demo";
import { toSpokenMath } from "@/lib/mathSpeech";

export const API_BASE = import.meta.env.VITE_API_URL ?? "/api";
const base = API_BASE;

export const TOKEN_KEY = "recipeai_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function getAuthHeaders(json = true): HeadersInit {
  const h: Record<string, string> = {};
  if (json) h["Content-Type"] = "application/json";
  const t = getToken();
  if (t) h["Authorization"] = `Bearer ${t}`;
  return h;
}

// Turns one FastAPI/pydantic validation item into a sentence a user can act on,
// e.g. "String should have at least 1 character" on `username` -> "Please enter your username."
type ValidationItem = { loc?: unknown[]; msg?: string; type?: string; ctx?: { min_length?: number } };
function validationMessage(x: ValidationItem): string {
  const field = String(x.loc?.[x.loc.length - 1] ?? "")
    .replace(/_/g, " ")
    .trim();
  const label = field && field !== "body" ? field : "this field";
  switch (x.type) {
    case "missing":
    case "string_too_short":
      if (x.type === "string_too_short" && (x.ctx?.min_length ?? 1) > 1)
        return `Your ${label} must be at least ${x.ctx!.min_length} characters.`;
      return `Please enter your ${label}.`;
    case "string_too_long":
      return `Your ${label} is too long.`;
    default:
      if (x.type?.startsWith("value_error") && /email/i.test(x.msg ?? "")) return "Please enter a valid email address.";
      return x.msg ? `${label.charAt(0).toUpperCase()}${label.slice(1)}: ${x.msg.charAt(0).toLowerCase()}${x.msg.slice(1)}.` : "";
  }
}

export async function unwrap<T>(r: Response): Promise<T> {
  const raw = await r.text();
  if (!r.ok) {
    let detail: unknown;
    try { detail = (JSON.parse(raw) as { detail?: unknown }).detail; } catch { /* not JSON */ }
    if (typeof detail === "string" && detail) throw new Error(detail);
    if (Array.isArray(detail)) {
      const msg = [...new Set(detail.map(validationMessage).filter(Boolean))].join(" ");
      throw new Error(msg || "Some of the details you entered are not valid.");
    }
    if (r.status >= 500 || !raw.trim() || raw.trimStart().startsWith("<"))
      throw new Error("We couldn't reach the server. Please try again in a moment.");
    throw new Error(raw);
  }
  if (!raw.trim()) return undefined as T;
  try { return JSON.parse(raw) as T; }
  catch { throw new Error("We got an unexpected reply from the server. Please try again."); }
}

export type Role = "student" | "teacher" | "parent" | "super_admin" | "school_admin";

export type UserProfile = {
  id: string;
  username: string;
  email: string;
  phone_number?: string | null;
  role: Role;
  full_name: string;
  roll_number?: string | null;
  organization_id?: string | null;
  organization_name?: string | null;
  student_id?: string | null;
  teacher_id?: string | null;
  parent_id?: string | null;
  linked_student_id?: string | null;
};

export type TokenResponse = {
  access_token: string;
  token_type: string;
  user: UserProfile;
};

export async function loginRequest(username: string, password: string, role?: Role) {
  const r = await fetch(`${base}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password, role: role ?? null }),
  });
  return unwrap<TokenResponse>(r);
}

export async function fetchMe() {
  const r = await fetch(`${base}/auth/me`, { headers: getAuthHeaders() });
  return unwrap<UserProfile>(r);
}

export type SignupPendingResponse = { status: "pending"; message: string };

export async function studentSignupRequest(body: {
  full_name: string;
  username: string;
  email: string;
  password: string;
  join_code: string;
  guardian_consent: boolean;
  policy_version: string;
}) {
  const r = await fetch(`${base}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return unwrap<SignupPendingResponse>(r);
}

export type OtpRequestResponse = {
  request_id: string;
  field: string;
  expires_at: string;
  debug_otp?: string | null;
};

export async function requestProfileOtp(field: "email" | "phone_number", new_value: string) {
  const r = await fetch(`${base}/profile/request-otp`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ field, new_value }),
  });
  return unwrap<OtpRequestResponse>(r);
}

export async function verifyProfileOtp(request_id: string, code: string) {
  const r = await fetch(`${base}/profile/verify-otp`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ request_id, code }),
  });
  return unwrap<UserProfile>(r);
}

export async function changePassword(current_password: string, new_password: string) {
  const r = await fetch(`${base}/profile/change-password`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ current_password, new_password }),
  });
  return unwrap<{ ok: boolean }>(r);
}
// Structured chart data — for the concept-explanation flow only, the LLM
// emits one of these instead of drawing SVG itself (see _STRUCTURED_KINDS in
// backend/app/services/tutor.py), rendered by a dedicated animated component
// (AnimatedNumberLine/AnimatedFractionBar/AnimatedCircleChart/AnimatedBarChart
// in components/lesson/diagrams/) that times each item's reveal to when its
// `label` is actually spoken in this step's narration — see
// narrationCueTiming.ts. Field names mirror the backend Pydantic models
// exactly (schemas.py: NumberLineData/FractionBarData/CircleData/BarChartData).
export type NumberLinePoint = { value: number; label: string; emphasize?: boolean };
export type NumberLineData = {
  min: number;
  max: number;
  points: NumberLinePoint[];
};
export type FractionBarData = {
  numerator: number;
  denominator: number;
  label?: string;
};
export type CircleFeature = {
  kind: "radius" | "diameter" | "chord" | "tangent" | "arc" | "angle";
  label?: string;
  start_deg?: number;
  end_deg?: number | null;
  value_label?: string;
};
export type CircleData = {
  features: CircleFeature[];
};
export type BarChartItem = { label: string; value: number; emphasize?: boolean };
export type BarChartData = {
  style: "bar" | "pie" | "tally" | "line";
  items: BarChartItem[];
};

export type QuizItem = { question: string; options: string[]; answer: string; explanation: string };

export type ProgressResponse = {
  student_id: string;
  streak_days: number;
  xp_total: number;
  level: number;
  courses_completed: number;
  courses_total: number;
  items: { course_id: string; title: string; completed: boolean; mastery: number | null; xp_contribution: number }[];
  recommended_courses: string[];
};

export async function getStudentProgress(studentId: string) {
  const r = await fetch(`${base}/student-progress?student_id=${encodeURIComponent(studentId)}`, {
    headers: getAuthHeaders(),
  });
  return unwrap<ProgressResponse>(r);
}

export type Badge = {
  code: string; name: string; description?: string | null; icon?: string | null; tier: number;
  earned: boolean; claimed: boolean; earned_at?: string | null; xp_reward: number;
};

export async function getStudentBadges(studentId: string) {
  const r = await fetch(`${base}/student-badges?student_id=${encodeURIComponent(studentId)}`, { headers: getAuthHeaders() });
  return unwrap<Badge[]>(r);
}

export type BadgeClaimResponse = { badge: Badge; xp_awarded: number; xp_total: number; level: number };

export async function claimBadge(studentId: string, badgeCode: string) {
  const r = await fetch(`${base}/student-badges/claim`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ student_id: studentId, badge_code: badgeCode }),
  });
  return unwrap<BadgeClaimResponse>(r);
}

export type AnalyticsResponse = {
  accuracy_series: { date: string; accuracy: number }[];
  weak_topics: string[];
  engagement_minutes: number;
  suggestions: string[];
  class_weak_topics?: string[] | null;
};

export async function getAnalytics(params: {
  scope?: "student" | "class" | "parent";
  student_id?: string;
  class_id?: string;
  parent_student_id?: string;
}) {
  const q = new URLSearchParams();
  q.set("scope", params.scope ?? "student");
  if (params.student_id) q.set("student_id", params.student_id);
  if (params.class_id) q.set("class_id", params.class_id);
  if (params.parent_student_id) q.set("parent_student_id", params.parent_student_id);
  const r = await fetch(`${base}/analytics?${q.toString()}`, { headers: getAuthHeaders() });
  return unwrap<AnalyticsResponse>(r);
}

export type Organization = {
  id: string;
  name: string;
  admin_contact_name?: string | null;
  admin_contact_email?: string | null;
  plan: "trial" | "standard" | "enterprise";
  status: "draft" | "active" | "suspended";
  user_count: number;
  created_at: string;
};

export async function listOrganizations(params: { search?: string; status?: string } = {}) {
  const q = new URLSearchParams();
  if (params.search) q.set("search", params.search);
  if (params.status) q.set("status", params.status);
  const r = await fetch(`${base}/admin/organizations?${q.toString()}`, { headers: getAuthHeaders() });
  return unwrap<Organization[]>(r);
}

export async function bulkUploadOrganizations(file: File) {
  const fd = new FormData();
  fd.append("file", file);
  const t = getToken();
  const headers: HeadersInit = {};
  if (t) headers["Authorization"] = `Bearer ${t}`;
  const r = await fetch(`${base}/admin/organizations/bulk-upload`, { method: "POST", body: fd, headers });
  return unwrap<{ organizations_created: number; users_created: number; rows_processed: number; errors: string[] }>(r);
}

export type Invoice = {
  id: string;
  organization_id: string;
  organization_name: string;
  amount: number;
  status: "pending" | "paid" | "overdue";
  due_date?: string | null;
  created_at: string;
};

export async function listInvoices(status?: string) {
  const q = status ? `?status=${status}` : "";
  const r = await fetch(`${base}/admin/invoices${q}`, { headers: getAuthHeaders() });
  return unwrap<Invoice[]>(r);
}

export async function markInvoice(id: string, status: string) {
  const r = await fetch(`${base}/admin/invoices/${id}?status=${status}`, { method: "PATCH", headers: getAuthHeaders() });
  return unwrap<Invoice>(r);
}

export type SystemLogEntry = { id: string; event_type: string; message: string; organization_id?: string | null; created_at: string };

export async function getSystemLog(limit = 20) {
  const r = await fetch(`${base}/admin/system-log?limit=${limit}`, { headers: getAuthHeaders() });
  return unwrap<SystemLogEntry[]>(r);
}

export function resolveStudentId(user: UserProfile | null): string {
  return user?.student_id ?? DEMO.studentId;
}

// ── Teacher → student feedback (student sees these as a login notification) ──

export type FeedbackMessageOut = {
  id: string;
  teacher_id: string;
  teacher_name: string;
  student_id: string;
  body: string;
  read_by_student: boolean;
  created_at: string;
};

export async function getStudentFeedback(studentId: string) {
  const r = await fetch(`${base}/feedback/student/${studentId}`, { headers: getAuthHeaders() });
  return unwrap<FeedbackMessageOut[]>(r);
}

export async function markFeedbackRead(id: string) {
  const r = await fetch(`${base}/feedback/${id}/read`, { method: "POST", headers: getAuthHeaders() });
  return unwrap<FeedbackMessageOut>(r);
}

// ── Lessons / Topics / Subtopics ──────────────────────────────────────────────

export type SubtopicOut = {
  id: string;
  topic_id?: string | null;
  subject_id?: string | null;
  title: string;
  content?: string | null;
  xp_reward: number;
  order_index: number;
  quiz: { question: string; options: string[]; answer: string; explanation: string }[];
  content_brief?: string | null;
  word_problems: WordProblemIn[];
  explanation_pool_target: number;
  quiz_pool_target: number;
  word_problem_pool_target: number;
  word_problems_per_student: number;
  word_problems_agent_solved: number;
};

export type WordProblemIn = { text: string; verify_first: boolean };

// ── Subjects ─────────────────────────────────────────────────────────────────

export type SubjectOut = {
  id: string;
  title: string;
  teacher_id?: string | null;
  organization_id?: string | null;
  order_index: number;
};

export async function listSubjects(): Promise<SubjectOut[]> {
  const r = await fetch(`${base}/subjects`, { headers: getAuthHeaders() });
  return unwrap<SubjectOut[]>(r);
}

// ── Topics (flat — attach directly to a Subject, replacing the old
// Lesson -> Topic -> Subtopic nesting) ─────────────────────────────────────

export async function listSubjectTopics(subjectId: string): Promise<SubtopicOut[]> {
  const r = await fetch(`${base}/subjects/${subjectId}/topics`, { headers: getAuthHeaders() });
  return unwrap<SubtopicOut[]>(r);
}

export type QuizQuestion = { question: string; options: string[]; answer: string; explanation: string };

export type SubtopicProgressOut = { subtopic_id: string; completed: boolean; opened_at?: string | null; quiz_score?: number | null; completed_at?: string | null };

export async function getSubtopicProgress(studentId: string): Promise<SubtopicProgressOut[]> {
  const r = await fetch(`${base}/subtopic-progress?student_id=${studentId}`, { headers: getAuthHeaders() });
  return unwrap<SubtopicProgressOut[]>(r);
}

export type LeaderboardEntry = { student_id: string; full_name: string; xp_total: number; level: number; badges_claimed: number; rank: number; is_me: boolean };
export type LeaderboardResponse = { class_name: string | null; entries: LeaderboardEntry[] };

export async function getLeaderboard(studentId: string): Promise<LeaderboardResponse> {
  const r = await fetch(`${base}/classes/leaderboard?student_id=${studentId}`, { headers: getAuthHeaders() });
  return unwrap<LeaderboardResponse>(r);
}

// ── AI engine: Claude API settings (super admin) ─────────────────────────────

export type LlmConfigOut = {
  api_model: string | null;
  api_key_set: boolean;
  api_key_preview: string | null;
  updated_at: string | null;
};

export type LlmStatusResponse = {
  provider: "claude";
  effective_model: string | null;
  default_model: string;
  key_source: "admin" | "environment" | null;
  config: LlmConfigOut;
};

export async function getLlmStatus(): Promise<LlmStatusResponse> {
  const r = await fetch(`${base}/admin/llm/status`, { headers: getAuthHeaders() });
  return unwrap<LlmStatusResponse>(r);
}

export async function updateLlmConfig(body: { api_model?: string | null; api_key?: string | null }): Promise<LlmConfigOut> {
  const r = await fetch(`${base}/admin/llm/config`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(body),
  });
  return unwrap<LlmConfigOut>(r);
}

export type LlmTestResult = { ok: boolean; provider: string; reply?: string | null; error?: string | null };

export async function testLlmConnection(): Promise<LlmTestResult> {
  const r = await fetch(`${base}/admin/llm/test`, { method: "POST", headers: getAuthHeaders() });
  return unwrap<LlmTestResult>(r);
}

// ── Subscriptions ─────────────────────────────────────────────────────────────

export type SubscriptionOut = {
  id: string;
  organization_id?: string | null;
  student_id?: string | null;
  organization_name?: string | null;
  type: string;
  plan: string;
  status: string;
  started_at: string;
  expires_at?: string | null;
};

export async function listSubscriptions(): Promise<SubscriptionOut[]> {
  const r = await fetch(`${base}/subscriptions`, { headers: getAuthHeaders() });
  return unwrap<SubscriptionOut[]>(r);
}

export async function createSubscription(body: { organization_id?: string; student_id?: string; type: string; plan: string; expires_at?: string }): Promise<SubscriptionOut> {
  const r = await fetch(`${base}/subscriptions`, { method: "POST", headers: getAuthHeaders(), body: JSON.stringify(body) });
  return unwrap<SubscriptionOut>(r);
}

export async function updateSubscription(id: string, body: { status?: string; plan?: string }): Promise<{ ok: boolean }> {
  const r = await fetch(`${base}/subscriptions/${id}`, { method: "PATCH", headers: getAuthHeaders(), body: JSON.stringify(body) });
  return unwrap<{ ok: boolean }>(r);
}

// ── Admin global stats ────────────────────────────────────────────────────────

export type GlobalStats = {
  total_students: number;
  total_teachers: number;
  total_schools: number;
  total_logins: number;
  avg_session_minutes: number;
  recent_logins: {
    id: string; user_id: string; username: string; full_name: string; role: string;
    ip_address?: string; user_agent?: string; logged_in_at?: string; duration_minutes?: number;
  }[];
};

export async function getGlobalStats(): Promise<GlobalStats> {
  const r = await fetch(`${base}/admin/stats/global`, { headers: getAuthHeaders() });
  return unwrap<GlobalStats>(r);
}

/** The same Kokoro voice as raw audio, so a caller can fetch the next line while the current one plays.
 *  voice "app" = the app's narration voice for generated topics (the server's default voice and speed). */
export async function fetchKokoroSpeech(text: string, opts: { voice?: string; speed?: number; signal?: AbortSignal } = {}): Promise<Blob | null> {
  try {
    const r = await fetch(`${base}/tts/speech`, {
      method: "POST",
      headers: getAuthHeaders(true),
      body: JSON.stringify(opts.voice === "app"
        ? { text: toSpokenMath(text) }
        : { text: toSpokenMath(text), voice: opts.voice ?? "af_heart", speed: opts.speed ?? 0.75 }),
      signal: opts.signal,
    });
    return r.ok ? await r.blob() : null;
  } catch {
    return null;
  }
}
