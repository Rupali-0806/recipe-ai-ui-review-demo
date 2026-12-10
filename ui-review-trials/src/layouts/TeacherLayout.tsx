import { BarChart3, GraduationCap, LayoutDashboard, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { teacherJoinRequests } from "@/api/portal";
import { PortalShell } from "@/components/rai/PortalShell";

export function TeacherLayout() {
  const [waiting, setWaiting] = useState(0);
  useEffect(() => {
    teacherJoinRequests().then((r) => setWaiting(r.filter((x) => x.status === "pending").length)).catch(() => setWaiting(0));
  }, []);

  return (
    <PortalShell portalLabel="Teacher" profileTo="/teacher/profile" nav={[
      { to: "/teacher", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/teacher/classes", label: "Classes", icon: GraduationCap, badge: waiting },
      { to: "/teacher/student-stats", label: "Student progress", icon: BarChart3 },
      { to: "/teacher/messages", label: "Parent messages", icon: MessageCircle },
    ]} />
  );
}
