// The student dashboard shell, in the same look as the other portals
// (components/rai/PortalShell): pastel backdrop, a floating frosted sidebar,
// and a frosted top bar + slide-in drawer on narrow screens. It isn't
// PortalShell itself because the student side also carries the teacher-notes
// bell, the onboarding modal and the teacher-feedback popup.
import { AnimatePresence, motion } from "framer-motion";
import { Award, BarChart3, LogOut, Map, Menu, UserRound, X } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Avatar, RAI, glass } from "@/components/rai/ui";
import { PastelBlobBackdrop } from "@/components/ui/PastelBlobBackdrop";
import { OnboardingModal } from "@/components/onboarding/OnboardingModal";
import { TeacherNotes } from "@/components/student/TeacherNotes";
import { TeacherFeedbackPopup } from "@/components/student/TeacherFeedbackPopup";

const nav = [
  { to: "/student/roadmap", label: "My Path", icon: Map },
  { to: "/student/progress", label: "Progress", icon: BarChart3 },
  { to: "/student/badges", label: "Skill Badges", icon: Award },
];

export function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const name = user?.full_name ?? "Student";

  const signOut = () => {
    logout();
    navigate("/login");
  };

  const navList = (
    <nav className="flex flex-col gap-1 mt-6" aria-label="Student navigation">
      {nav.map((item) => (
        <NavLink key={item.to} to={item.to} onClick={() => setDrawerOpen(false)}
          className="relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-extrabold transition-colors">
          {({ isActive }) => (
            <>
              {isActive && (
                <motion.span layoutId="student-nav-active" className="absolute inset-0 rounded-2xl"
                  style={{ background: RAI.gradient, boxShadow: "0 10px 24px -12px rgba(91,110,232,0.8)" }}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }} />
              )}
              <item.icon className="relative w-[18px] h-[18px] shrink-0" style={{ color: isActive ? "#fff" : RAI.violet }} />
              <span className="relative flex-1" style={{ color: isActive ? "#fff" : RAI.ink }}>{item.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  const userCard = (
    <div className="rounded-2xl border p-3" style={{ background: "rgba(255,255,255,0.65)", borderColor: RAI.line }}>
      <div className="flex items-center gap-3">
        <Avatar name={name} size={38} />
        <div className="min-w-0">
          <p className="text-sm font-extrabold truncate" style={{ color: RAI.ink }}>{name}</p>
          <p className="text-xs truncate" style={{ color: RAI.inkSoft }}>{user?.organization_name || "Student"}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1.5 mt-3">
        <button type="button" onClick={() => { setDrawerOpen(false); navigate("/student/profile"); }}
          className="inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold border"
          style={{ background: "rgba(255,255,255,0.8)", borderColor: RAI.line, color: RAI.ink }}>
          <UserRound className="w-3.5 h-3.5" /> Profile
        </button>
        <button type="button" onClick={signOut}
          className="inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold"
          style={{ background: RAI.blush, color: RAI.blushInk }}>
          <LogOut className="w-3.5 h-3.5" /> Log out
        </button>
      </div>
    </div>
  );

  const brand = (
    <div className="flex flex-col items-center text-center select-none">
      <img src="/logos/rai-wordmark.webp" alt="Rai — Recipe AI" className="h-14 w-auto object-contain" />
      <span className="mt-2 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em]"
        style={{ background: `${RAI.violet}18`, color: RAI.violet }}>Student</span>
    </div>
  );

  return (
    <div className="relative min-h-screen">
      <div className="fixed inset-0"><PastelBlobBackdrop /></div>
      <OnboardingModal />
      <TeacherFeedbackPopup />

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed left-4 top-4 bottom-4 w-[248px] z-20 flex-col rounded-[28px] border p-5" style={glass}>
        {/* The notes dropdown opens rightwards, over the page, so it never runs off the left edge. */}
        <div className="absolute right-3 top-3 z-10"><TeacherNotes align="left" /></div>
        {brand}
        <div className="flex-1 overflow-y-auto -mx-1 px-1">{navList}</div>
        {userCard}
      </aside>

      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 border-b" style={glass}>
        <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Open menu" className="rounded-full p-2" style={{ background: "rgba(255,255,255,0.7)" }}>
          <Menu className="w-5 h-5" style={{ color: RAI.ink }} />
        </button>
        <img src="/logos/rai-wordmark.webp" alt="Rai — Recipe AI" className="h-9 w-auto object-contain" />
        <div className="flex items-center gap-1.5 shrink-0">
          <TeacherNotes />
          <Avatar name={name} size={34} />
        </div>
      </header>

      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div className="lg:hidden fixed inset-0 z-40" style={{ background: "rgba(31,36,64,0.25)" }}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawerOpen(false)} />
            <motion.aside className="lg:hidden fixed left-0 top-0 bottom-0 z-50 w-[280px] max-w-[85vw] flex flex-col p-5 border-r"
              style={{ ...glass, background: "rgba(255,255,255,0.88)" }}
              initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "tween", duration: 0.22 }}>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close menu" className="absolute right-3 top-3 rounded-full p-1.5">
                <X className="w-5 h-5" style={{ color: RAI.inkSoft }} />
              </button>
              {brand}
              <div className="flex-1 overflow-y-auto">{navList}</div>
              {userCard}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <main className="relative z-10 lg:pl-[280px] px-4 sm:px-6 lg:pr-8 py-6 lg:py-8">
        <div className="mx-auto w-full max-w-[1240px]"><Outlet /></div>
      </main>
    </div>
  );
}
