import { BadgeCheck, BarChart3, BrainCircuit, Coins, Layers, Building2, CreditCard, LayoutDashboard, Users } from "lucide-react";
import { PortalShell } from "@/components/rai/PortalShell";

export function AdminLayout() {
  return (
    <PortalShell portalLabel="Super admin" profileTo="/admin/profile" nav={[
      { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/admin/schools", label: "Schools", icon: Building2 },
      { to: "/admin/people", label: "People", icon: Users },
      { to: "/admin/subscriptions", label: "Subscriptions", icon: BadgeCheck },
      { to: "/admin/stats", label: "Platform stats", icon: BarChart3 },
      { to: "/admin/billing", label: "Billing", icon: CreditCard },
      { to: "/admin/modules", label: "Modules", icon: Layers },
      { to: "/admin/llm", label: "AI engine", icon: BrainCircuit },
      { to: "/admin/usage", label: "Claude usage", icon: Coins },
    ]} />
  );
}
