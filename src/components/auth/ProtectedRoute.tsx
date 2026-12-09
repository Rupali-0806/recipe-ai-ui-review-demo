import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useCatalog } from "@/features/catalog/store";
import { RaiLoader } from "@/components/ui/RaiLoader";

export type Role = "student" | "teacher" | "parent" | "super_admin" | "school_admin";

export function ProtectedRoute({ roles }: { roles: Role[] }) {
  const { user, loading, token } = useAuth();
  const location = useLocation();
  // The lesson catalog (from the database) is loaded once, before any portal page renders.
  const catalogReady = useCatalog(!!token && !!user);

  if (loading || (token && user && !catalogReady)) {
    return <RaiLoader screen label="Getting your space ready…" />;
  }

  if (!token || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!roles.includes(user.role as Role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
