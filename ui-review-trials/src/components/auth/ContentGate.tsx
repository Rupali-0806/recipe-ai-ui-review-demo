import { Lock } from "lucide-react";
import { Link, Outlet, useParams } from "react-router-dom";
import type { ContentKey } from "@/api/portal";
import { useMyContent } from "@/hooks/useMyContent";
import { isGenerated } from "@/features/generated/registry";
import { RaiLoader } from "@/components/ui/RaiLoader";

/** Route guard: renders its child routes only if the school has been assigned this content. */
export function ContentGate({ content }: { content: ContentKey }) {
  const mine = useMyContent();
  // Generated topics belong to whichever module the admin put them in; the API checks their access.
  const { capsuleId, moduleId } = useParams();
  if (isGenerated(capsuleId) || isGenerated(moduleId)) return <Outlet />;
  if (!mine) return <RaiLoader screen />;
  if (!mine.has(content)) return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <Lock className="h-10 w-10" style={{ color: "rgb(var(--brand))" }} />
      <h1 className="font-display text-2xl font-extrabold" style={{ color: "#1F2440" }}>Not available yet</h1>
      <p className="max-w-sm text-sm font-semibold" style={{ color: "rgba(31,36,64,0.6)" }}>
        This content hasn't been assigned to your school yet. Please ask your school admin.
      </p>
      <Link to="/student/home" className="mt-2 rounded-full px-5 py-2 text-sm font-bold text-[rgb(var(--brand-on))]" style={{ background: "rgb(var(--brand))" }}>Back to My Path</Link>
    </div>
  );
  return <Outlet />;
}
