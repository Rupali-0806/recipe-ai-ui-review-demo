import { MotionConfig } from "framer-motion";
import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { ContentGate } from "@/components/auth/ContentGate";
import { AppErrorBoundary } from "@/components/ui/AppErrorBoundary";
import { Login } from "@/pages/Login";
import { RaiLoader } from "@/components/ui/RaiLoader";
import { usePrefetchPages } from "@/app/prefetch";

// Every page past sign-in is its own chunk, so a parent opening their
// dashboard never downloads MathLab, the lesson whiteboard or the admin
// console. Login stays in the main bundle — it is the first paint.
const HelpPage = lazy(() => import("@/pages/help/Help").then((m) => ({ default: m.HelpPage })));
const LegalHub = lazy(() => import("@/pages/legal/Legal").then((m) => ({ default: m.LegalHub })));
const LegalDocPage = lazy(() => import("@/pages/legal/Legal").then((m) => ({ default: m.LegalDocPage })));
const AdminLayout = lazy(() => import("@/layouts/AdminLayout").then((m) => ({ default: m.AdminLayout })));
const TeacherLayout = lazy(() => import("@/layouts/TeacherLayout").then((m) => ({ default: m.TeacherLayout })));
const AdminBilling = lazy(() => import("@/pages/admin/AdminBilling").then((m) => ({ default: m.AdminBilling })));
const AdminOverview = lazy(() => import("@/pages/admin/AdminOverview").then((m) => ({ default: m.AdminOverview })));
const AdminSchools = lazy(() => import("@/pages/admin/AdminOverview").then((m) => ({ default: m.AdminSchools })));
const AdminPeople = lazy(() => import("@/pages/admin/AdminPeople").then((m) => ({ default: m.AdminPeople })));
const AdminSchoolWorkspace = lazy(() => import("@/pages/admin/AdminSchoolWorkspace").then((m) => ({ default: m.AdminSchoolWorkspace })));
const AdminSchoolContent = lazy(() => import("@/pages/admin/AdminSchoolContent").then((m) => ({ default: m.AdminSchoolContent })));
const AdminModules = lazy(() => import("@/pages/admin/AdminModules").then((m) => ({ default: m.AdminModules })));
const AdminLlm = lazy(() => import("@/pages/admin/AdminLlm").then((m) => ({ default: m.AdminLlm })));
const AdminUsage = lazy(() => import("@/pages/admin/AdminUsage").then((m) => ({ default: m.AdminUsage })));
const AdminStats = lazy(() => import("@/pages/admin/AdminStats").then((m) => ({ default: m.AdminStats })));
const AdminSubscriptions = lazy(() => import("@/pages/admin/AdminSubscriptions").then((m) => ({ default: m.AdminSubscriptions })));
const SchoolAdminHome = lazy(() => import("@/pages/school-admin/SchoolAdminHome").then((m) => ({ default: m.SchoolAdminHome })));
const SchoolAdminClasses = lazy(() => import("@/pages/school-admin/SchoolAdminClasses").then((m) => ({ default: m.SchoolAdminClasses })));
const SchoolAdminJoinRequests = lazy(() => import("@/pages/school-admin/SchoolAdminJoinRequests").then((m) => ({ default: m.SchoolAdminJoinRequests })));
const SchoolAdminUsers = lazy(() => import("@/pages/school-admin/SchoolAdminUsers").then((m) => ({ default: m.SchoolAdminUsers })));
const SchoolAdminStats = lazy(() => import("@/pages/school-admin/SchoolAdminStats").then((m) => ({ default: m.SchoolAdminStats })));
const SchoolAdminStudent = lazy(() => import("@/pages/school-admin/SchoolAdminStudent").then((m) => ({ default: m.SchoolAdminStudent })));
const SchoolAdminLayout = lazy(() => import("@/layouts/SchoolAdminLayout").then((m) => ({ default: m.SchoolAdminLayout })));
const ParentLayout = lazy(() => import("@/layouts/ParentLayout").then((m) => ({ default: m.ParentLayout })));
const Profile = lazy(() => import("@/pages/Profile").then((m) => ({ default: m.Profile })));
const AIExplorerExperiment = lazy(() => import("@/pages/student/AIExplorerExperiment").then((m) => ({ default: m.AIExplorerExperiment })));
const CTLessonPage = lazy(() => import("@/pages/student/CTLessonPage").then((m) => ({ default: m.CTLessonPage })));
const CTMathLab = lazy(() => import("@/pages/student/CTMathLab").then((m) => ({ default: m.CTMathLab })));
const CTQuiz = lazy(() => import("@/pages/student/CTQuiz").then((m) => ({ default: m.CTQuiz })));
const ModuleGuidePage = lazy(() => import("@/pages/student/ModuleGuide").then((m) => ({ default: m.ModuleGuidePage })));
const StudentAnalytics = lazy(() => import("@/pages/student/StudentAnalytics").then((m) => ({ default: m.StudentAnalytics })));
const HomePage = lazy(() => import("@/pages/student/home/HomePage").then((m) => ({ default: m.HomePage })));
const JuniorLayout = lazy(() => import("@/layouts/JuniorLayout").then((m) => ({ default: m.JuniorLayout })));
const JuniorProfile = lazy(() => import("@/pages/student/junior/JuniorProfile").then((m) => ({ default: m.JuniorProfile })));
const JuniorProgress = lazy(() => import("@/pages/student/junior/JuniorProgress").then((m) => ({ default: m.JuniorProgress })));
const JuniorBadges = lazy(() => import("@/pages/student/junior/JuniorBadges").then((m) => ({ default: m.JuniorBadges })));
const ClassHub = lazy(() => import("@/pages/teacher/ClassHub").then((m) => ({ default: m.ClassHub })));
const TeacherHome = lazy(() => import("@/pages/teacher/TeacherHome").then((m) => ({ default: m.TeacherHome })));
const TeacherMessages = lazy(() => import("@/pages/teacher/TeacherMessages").then((m) => ({ default: m.TeacherMessages })));
const TeacherStudentStats = lazy(() => import("@/pages/teacher/TeacherStudentStats").then((m) => ({ default: m.TeacherStudentStats })));
const TeacherStudentDetail = lazy(() => import("@/pages/teacher/TeacherStudentDetail").then((m) => ({ default: m.TeacherStudentDetail })));
const ParentHome = lazy(() => import("@/pages/parent/ParentHome").then((m) => ({ default: m.ParentHome })));
const ParentComments = lazy(() => import("@/pages/parent/ParentComments").then((m) => ({ default: m.ParentComments })));
const ParentMessages = lazy(() => import("@/pages/parent/ParentMessages").then((m) => ({ default: m.ParentMessages })));

function RouteFallback() {
  return <RaiLoader screen />;
}

// Previously wrapped in <AnimatePresence mode="wait"> keyed on the route
// path, meant to cross-fade page transitions — but nothing here actually
// supplied the motion/exit props AnimatePresence needs to orchestrate that
// (each page animates its own content independently, with no `exit` prop of
// its own), so it was dead weight with zero working behavior. Simplified to
// a plain <Routes> for that reason alone — it was NOT the cause of an
// animation-freeze bug briefly suspected here; that turned out to be a
// stray onUpdate debug callback on one element while diagnosing it.
function AnimatedRoutes() {
  // The pages this person is likely to open next are fetched while the app is idle (app/prefetch.ts).
  usePrefetchPages();
  return (
    <Suspense fallback={<RouteFallback />}>
    <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        {/* Privacy and legal pages: public, no sign-in needed. */}
        <Route path="/help" element={<HelpPage />} />
        <Route path="/legal" element={<LegalHub />} />
        <Route path="/legal/:doc" element={<LegalDocPage />} />
        <Route path="/privacy" element={<Navigate to="/legal/privacy" replace />} />
        <Route path="/terms" element={<Navigate to="/legal/terms" replace />} />

        {/* Lesson pages: students, plus the super admin previewing a generated topic before publishing it.
            Locked until the super admin assigns the content to the student's school. */}
        <Route element={<ProtectedRoute roles={["student", "super_admin"]} />}>
          {/* A module's "Start here" guide lesson; the API checks the school has the module. */}
          <Route path="/student/guide/:moduleKey" element={<ModuleGuidePage />} />
          <Route element={<ContentGate content="ai_explorer" />}>
            <Route path="/student/ai-explorer/:moduleId" element={<AIExplorerExperiment />} />
          </Route>
          <Route element={<ContentGate content="ct" />}>
            <Route path="/student/ct/:capsuleId" element={<CTLessonPage />} />
            <Route path="/student/ct/:capsuleId/mathlab" element={<CTMathLab />} />
            <Route path="/student/ct/:capsuleId/quiz" element={<CTQuiz />} />
          </Route>
        </Route>

        {/* The post-login landing page — no sidebar, full-bleed backdrop, matching the reference design
            exactly. The super admin can open it too, so Back from a lesson they open lands on its module. */}
        <Route element={<ProtectedRoute roles={["student", "super_admin"]} />}>
          <Route path="/student/home" element={<HomePage />} />
          {/* The home page used to be called the roadmap; old links still land here. */}
          <Route path="/student/roadmap" element={<Navigate to="/student/home" replace />} />
        </Route>

        <Route element={<ProtectedRoute roles={["student"]} />}>
          {/* Immersive pages — no layout wrapper */}
          {/* The older course / subject lessons were retired — only Computational Thinking and AI Explorer remain. */}
          <Route path="/student/courses/*" element={<Navigate to="/student/home" replace />} />
          <Route path="/student/subjects/*" element={<Navigate to="/student/home" replace />} />
          <Route path="/student/history" element={<Navigate to="/student/home" replace />} />
          {/* Account settings — no sidebar, full-bleed backdrop. */}
          <Route path="/student/profile" element={<JuniorProfile />} />
          <Route path="/student" element={<JuniorLayout />}>
            <Route index element={<Navigate to="/student/home" replace />} />
            <Route path="progress" element={<JuniorProgress />} />
            <Route path="badges" element={<JuniorBadges />} />
            <Route path="analytics" element={<StudentAnalytics />} />
          </Route>
        </Route>

        {/* Teacher, parent, school-admin and super-admin portals share one
            look (components/rai/PortalShell); Profile opens full-bleed for every role. */}
        <Route element={<ProtectedRoute roles={["teacher"]} />}>
          <Route path="/teacher/profile" element={<Profile />} />
          <Route path="/teacher" element={<TeacherLayout />}>
            <Route index element={<TeacherHome />} />
            <Route path="classes" element={<ClassHub />} />
            <Route path="student-stats" element={<TeacherStudentStats />} />
            <Route path="students/:studentId" element={<TeacherStudentDetail />} />
            <Route path="messages" element={<TeacherMessages />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={["parent"]} />}>
          <Route path="/parent/profile" element={<Profile />} />
          <Route path="/parent" element={<ParentLayout />}>
            <Route index element={<ParentHome />} />
            <Route path="comments" element={<ParentComments />} />
            <Route path="messages" element={<ParentMessages />} />
            <Route path="insights" element={<Navigate to="/parent/comments" replace />} />
            <Route path="alerts" element={<Navigate to="/parent/messages" replace />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={["super_admin"]} />}>
          <Route path="/admin/profile" element={<Profile />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="schools" element={<AdminSchools />} />
            <Route path="schools/:orgId" element={<AdminSchoolWorkspace />}>
              <Route index element={<SchoolAdminHome />} />
              <Route path="users" element={<SchoolAdminUsers />} />
              <Route path="classes" element={<SchoolAdminClasses />} />
              <Route path="join-requests" element={<SchoolAdminJoinRequests />} />
              <Route path="stats" element={<SchoolAdminStats />} />
              <Route path="content" element={<AdminSchoolContent />} />
              <Route path="students/:studentId" element={<SchoolAdminStudent />} />
            </Route>
            <Route path="people" element={<AdminPeople />} />
            <Route path="subscriptions" element={<AdminSubscriptions />} />
            <Route path="stats" element={<AdminStats />} />
            <Route path="billing" element={<AdminBilling />} />
            <Route path="modules" element={<AdminModules />} />
            <Route path="llm" element={<AdminLlm />} />
            <Route path="usage" element={<AdminUsage />} />
            <Route path="settings" element={<Navigate to="/admin" replace />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={["school_admin"]} />}>
          <Route path="/school-admin/profile" element={<Profile />} />
          <Route path="/school-admin" element={<SchoolAdminLayout />}>
            <Route index element={<SchoolAdminHome />} />
            <Route path="classes" element={<SchoolAdminClasses />} />
            <Route path="users" element={<SchoolAdminUsers />} />
            <Route path="join-requests" element={<SchoolAdminJoinRequests />} />
            <Route path="stats" element={<SchoolAdminStats />} />
            <Route path="students/:studentId" element={<SchoolAdminStudent />} />
          </Route>
        </Route>
    </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      {/* Framer Motion animations follow the device's "reduce motion" setting (CSS ones do in index.css). */}
      <MotionConfig reducedMotion="user">
        <AnimatedRoutes />
      </MotionConfig>
    </AppErrorBoundary>
  );
}
