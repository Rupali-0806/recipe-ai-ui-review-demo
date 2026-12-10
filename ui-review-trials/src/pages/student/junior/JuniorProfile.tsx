// The student's profile in every look: who they are, their looks
// (junior / middle / senior, light / dark), and their account — the same email, phone
// (OTP-verified) and password rows as the original profile page.
import { motion } from "framer-motion";
import { Lock, LogOut, Mail, Phone, School, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { EditableRow, PasswordRow } from "@/pages/Profile";
import { StudentPage } from "@/ui/StudentPage";
import { LooksCard } from "@/ui/junior/LooksCard";
import { Rio } from "@/ui/junior/Rio";
import { useMiddle, useSenior } from "@/theme/UiTheme";

export function JuniorProfile() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const senior = useSenior();
  const middle = useMiddle();
  if (!user) return null;
  const initials = user.full_name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <StudentPage>
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
          className="k-card k-hero relative flex flex-wrap items-center gap-5 overflow-hidden p-6 sm:p-7">
          <span aria-hidden="true" className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-k-primary-soft" />
          <span className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-[30px] font-kid text-4xl font-bold text-white"
            style={{ background: "linear-gradient(145deg, rgb(var(--k-primary)), rgb(var(--k-sky)))", boxShadow: "0 calc(6px * var(--k-lip)) 0 rgb(var(--k-primary-lip))" }}>{initials}</span>
          <div className="relative min-w-0 flex-1">
            <h1 className="font-kid text-3xl font-bold leading-tight text-k-ink">{user.full_name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-k-primary px-3 py-1 font-kid text-sm font-semibold text-k-on-primary">Student</span>
              {user.organization_name && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-k-surface-2 px-3 py-1 text-sm font-bold text-k-ink-soft">
                  <School className="h-4 w-4" /> {user.organization_name}
                </span>
              )}
            </div>
          </div>
          <div className="relative -my-6 hidden sm:block"><Rio mood="wave" size={senior ? 130 : middle ? 140 : 150} dark={senior || undefined} /></div>
        </motion.section>

        <LooksCard />

        {/* Account: the rows keep their own bright form styling (and at night sit on paper). */}
        <section className="k-card k-paper p-5 sm:p-6" aria-labelledby="acct-title">
          <div className="mb-4 flex items-center gap-2">
            <UserRound className="h-5 w-5 text-k-primary-ink" />
            <h2 id="acct-title" className="font-kid text-xl font-semibold text-k-ink">My account</h2>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-2xl border p-4" style={{ borderColor: "rgba(31,36,64,0.1)", background: "rgba(255,255,255,0.6)" }}>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: "#e9edfe" }}><UserRound className="h-4 w-4" style={{ color: "#5062a4" }} /></div>
              <div className="min-w-0 flex-1">
                <p className="text-cap font-extrabold uppercase tracking-widest" style={{ color: "rgba(31,36,64,0.45)" }}>Full Name</p>
                <p className="truncate text-sm font-bold" style={{ color: "#1F2440" }}>{user.full_name}</p>
              </div>
              <Lock className="h-3.5 w-3.5 shrink-0" style={{ color: "rgba(31,36,64,0.2)" }} />
            </div>
            <EditableRow label="Email" icon={Mail} field="email" value={user.email} onChanged={(v) => setUser({ ...user, email: v })} />
            <EditableRow label="Phone Number" icon={Phone} field="phone_number" value={user.phone_number ?? ""} onChanged={(v) => setUser({ ...user, phone_number: v })} />
            <PasswordRow />
          </div>
        </section>

        <button type="button" onClick={() => { logout(); navigate("/login"); }} className="k-btn k-btn-coral w-full sm:w-auto sm:self-center">
          <LogOut className="h-5 w-5" /> Log out
        </button>
      </div>
    </StudentPage>
  );
}
