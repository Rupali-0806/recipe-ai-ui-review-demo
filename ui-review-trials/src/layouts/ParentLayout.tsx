import { HeartHandshake, MessageCircle, MessageSquareText } from "lucide-react";
import { PortalShell } from "@/components/rai/PortalShell";

export function ParentLayout() {
  return (
    <PortalShell portalLabel="Parent" profileTo="/parent/profile" nav={[
      { to: "/parent", label: "My children", icon: HeartHandshake, end: true },
      { to: "/parent/comments", label: "Teacher comments", icon: MessageSquareText },
      { to: "/parent/messages", label: "Messages", icon: MessageCircle },
    ]} />
  );
}
