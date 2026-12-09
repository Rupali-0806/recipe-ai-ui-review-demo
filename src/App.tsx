import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { ContentGate } from "@/components/auth/ContentGate";
import { AppErrorBoundary } from "@/components/ui/AppErrorBoundary";
import { Login } from "@/pages/Login";
import { RaiLoader } from "@/components/ui/RaiLoader";

const StudentLayout = lazy(() => import("@/layouts/StudentLayout").then((m) => ({ default: m.StudentLayout })));
const Profile = lazy(() => import("@/pages/Profile").then((m) => ({ default: m.Profile })));
const AIExplorerActivity = lazy(() => import("@/pages/student/AIExplorerActivity").then((m) => ({ default: m.AIExplorerActivity })));
const CTCapsuleActivity = lazy(() => import("@/pages/student/CTCapsuleActivity").then((m) => ({ default: m.CTCapsuleActivity })));
const CTMathLab = lazy(() => import("@/pages/student/CTMathLab").then((m) => ({ default: m.CTMathLab })));
const CTQuiz = lazy(() => import("@/pages/student/CTQuiz").then((m) => ({ default: m.CTQuiz })));
const StudentAnalytics = lazy(() => import("@/pages/student/StudentAnalytics").then((m) => ({ default: m.StudentAnalytics })));
const StudentBadges = lazy(() => import("@/pages/student/StudentBadges").then((m) => ({ default: m.StudentBadges })));
const StudentProgress = lazy(() => import("@/pages/student/StudentProgress").then((m) => ({ default: m.StudentProgress })));
const StudentRoadmap = lazy(() => import("@/pages/student/StudentRoadmap").then((m) => ({ default: m.StudentRoadmap })));

function RouteFallback() {
  return <RaiLoader screen />;
}

function DemoRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute roles={["student"]} />}>
          <Route element={<ContentGate content="ai_explorer" />}>
            <Route path="/student/ai-explorer/:moduleId" element={<AIExplorerActivity />} />
          </Route>
          <Route element={<ContentGate content="ct" />}>
            <Route path="/student/ct/:capsuleId" element={<CTCapsuleActivity />} />
            <Route path="/student/ct/:capsuleId/mathlab" element={<CTMathLab />} />
            <Route path="/student/ct/:capsuleId/quiz" element={<CTQuiz />} />
          </Route>
          <Route path="/student/roadmap" element={<StudentRoadmap />} />
          <Route path="/student/profile" element={<Profile />} />
          <Route path="/student" element={<StudentLayout />}>
            <Route index element={<Navigate to="/student/roadmap" replace />} />
            <Route path="progress" element={<StudentProgress />} />
            <Route path="badges" element={<StudentBadges />} />
            <Route path="analytics" element={<StudentAnalytics />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/student/roadmap" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <DemoRoutes />
    </AppErrorBoundary>
  );
}
