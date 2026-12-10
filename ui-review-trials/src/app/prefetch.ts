// Fetch the pages someone is likely to open next while the app is idle, so a click opens them at once.
//
// Every page is its own chunk (App.tsx), fetched the first time it is opened, which is what made the first visit to
// a page (Profile, Progress, a lesson…) feel slow; the second visit was instant. Once the current page has painted
// and the browser is idle, this loads the chunks for the signed-in role, one at a time so it never competes with
// what is on screen. It changes nothing visible: the same pages, just already downloaded. The specifiers match
// App.tsx's lazy imports exactly, so they share one module cache. (In development the Vite server also warms these
// files when it starts: vite.config.ts.)
import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";

type Loader = () => Promise<unknown>;

const STUDENT: Loader[] = [
  () => import("@/pages/student/home/HomePage"),
  () => import("@/layouts/JuniorLayout"),
  () => import("@/pages/student/junior/JuniorProfile"),
  () => import("@/pages/student/junior/JuniorProgress"),
  () => import("@/pages/student/junior/JuniorBadges"),
  () => import("@/pages/student/CTLessonPage"),
  () => import("@/pages/student/AIExplorerExperiment"),
  () => import("@/pages/student/ModuleGuide"),
  () => import("@/pages/student/CTQuiz"),
  () => import("@/pages/student/CTMathLab"),
  () => import("@/pages/student/StudentAnalytics"),
  () => import("@/ui/three/Rio3D"),
];
const TEACHER: Loader[] = [
  () => import("@/layouts/TeacherLayout"),
  () => import("@/pages/teacher/TeacherHome"),
  () => import("@/pages/teacher/ClassHub"),
  () => import("@/pages/teacher/TeacherStudentStats"),
  () => import("@/pages/teacher/TeacherStudentDetail"),
  () => import("@/pages/teacher/TeacherMessages"),
  () => import("@/pages/Profile"),
];
const PARENT: Loader[] = [
  () => import("@/layouts/ParentLayout"),
  () => import("@/pages/parent/ParentHome"),
  () => import("@/pages/parent/ParentComments"),
  () => import("@/pages/parent/ParentMessages"),
  () => import("@/pages/Profile"),
];
const SCHOOL_ADMIN: Loader[] = [
  () => import("@/layouts/SchoolAdminLayout"),
  () => import("@/pages/school-admin/SchoolAdminHome"),
  () => import("@/pages/school-admin/SchoolAdminClasses"),
  () => import("@/pages/school-admin/SchoolAdminUsers"),
  () => import("@/pages/school-admin/SchoolAdminJoinRequests"),
  () => import("@/pages/school-admin/SchoolAdminStats"),
  () => import("@/pages/school-admin/SchoolAdminStudent"),
  () => import("@/pages/Profile"),
];
const SUPER_ADMIN: Loader[] = [
  () => import("@/layouts/AdminLayout"),
  () => import("@/pages/admin/AdminOverview"),
  () => import("@/pages/admin/AdminPeople"),
  () => import("@/pages/admin/AdminSchoolWorkspace"),
  () => import("@/pages/admin/AdminSchoolContent"),
  () => import("@/pages/admin/AdminModules"),
  () => import("@/pages/admin/AdminStats"),
  () => import("@/pages/admin/AdminUsage"),
  () => import("@/pages/admin/AdminLlm"),
  () => import("@/pages/admin/AdminBilling"),
  () => import("@/pages/admin/AdminSubscriptions"),
  () => import("@/pages/Profile"),
];
/** Before sign-in: the student pages, since most people signing in are students. */
const BY_ROLE: Record<string, Loader[]> = { student: STUDENT, teacher: TEACHER, parent: PARENT, school_admin: SCHOOL_ADMIN, super_admin: SUPER_ADMIN };

const idle = (fn: () => void) => {
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(fn, { timeout: 2500 });
  else setTimeout(fn, 400);
};

/** Prefetch the signed-in role's pages, one by one, whenever the browser is idle. */
export function usePrefetchPages() {
  const { user, loading } = useAuth();
  const role = loading ? null : user?.role ?? "guest";
  useEffect(() => {
    if (!role) return;
    // Slow or metered connections: leave the bandwidth to what the person is doing.
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType ?? "")) return;
    const list = BY_ROLE[role] ?? STUDENT;
    let i = 0, stop = false;
    const next = () => {
      if (stop || i >= list.length) return;
      list[i++]().catch(() => null).finally(() => idle(next));
    };
    // Give the page that is opening a moment to paint first.
    const t = window.setTimeout(() => idle(next), 1200);
    return () => { stop = true; window.clearTimeout(t); };
  }, [role]);
}
