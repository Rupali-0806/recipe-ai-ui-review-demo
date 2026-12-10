import { BarChart3, GraduationCap, Inbox, LayoutDashboard, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { schoolOverview } from "@/api/portal";
import { PortalShell } from "@/components/rai/PortalShell";
import { SchoolScopeProvider } from "@/pages/school-admin/scope";

export function SchoolAdminLayout() {
  const { pathname } = useLocation();
  const [waiting, setWaiting] = useState(0);
  // Refresh the badge whenever the admin moves between pages (e.g. after approving).
  useEffect(() => {
    const load = () => schoolOverview().then((o) => setWaiting(o.pending_requests)).catch(() => setWaiting(0));
    load();
    window.addEventListener("rai:join-requests-changed", load);
    return () => window.removeEventListener("rai:join-requests-changed", load);
  }, [pathname]);

  return (
    <SchoolScopeProvider value={{ orgId: null, base: "/school-admin" }}>
      <PortalShell portalLabel="School admin" profileTo="/school-admin/profile" nav={[
        { to: "/school-admin", label: "Overview", icon: LayoutDashboard, end: true },
        { to: "/school-admin/users", label: "People", icon: Users },
        { to: "/school-admin/classes", label: "Classes", icon: GraduationCap },
        { to: "/school-admin/join-requests", label: "Join requests", icon: Inbox, badge: waiting },
        { to: "/school-admin/stats", label: "Statistics", icon: BarChart3 },
      ]}>
        <p className="mb-4 rounded-xl bg-k-surface-2 px-4 py-2 text-sm text-k-ink-soft">School review uses read-only sample records.</p>
        <Outlet />
      </PortalShell>
    </SchoolScopeProvider>
  );
}
