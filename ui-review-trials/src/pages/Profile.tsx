import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft, Check, Eye, EyeOff, Loader2, Lock, Mail, Phone,
  School, ShieldCheck, User as UserIcon, X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  changePassword, requestProfileOtp, verifyProfileOtp,
} from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { PageTransition } from "@/components/ui/PageTransition";
import { PageBackdrop } from "@/components/ui/PageBackdrop";
import { LooksCard } from "@/ui/junior/LooksCard";

const ROLE_HOME: Record<string, string> = {
  student: "/student/home",
  teacher: "/teacher",
  super_admin: "/admin",
  school_admin: "/school-admin",
  parent: "/parent",
};

const ROLE_LABEL: Record<string, string> = {
  student: "Student",
  teacher: "Teacher",
  super_admin: "Super Admin",
  school_admin: "School Admin",
  parent: "Parent",
};

type Field = "email" | "phone_number";

// ── Shared card shell ────────────────────────────────────────────────────────

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[24px] p-6 border"
      style={{
        background: "rgba(255,255,255,0.7)", borderColor: "rgba(255,255,255,0.8)",
        backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)",
        boxShadow: "0 12px 30px -12px rgba(35,40,80,0.18)",
      }}>
      {children}
    </div>
  );
}

// ── Editable contact row (email / phone, OTP-verified) ─────────────────────────

export function EditableRow({
  label, icon: Icon, value, field, onChanged,
}: {
  label: string;
  icon: typeof Mail;
  value: string;
  field: Field;
  onChanged: (v: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [stage, setStage] = useState<"idle" | "otp">("idle");
  const [requestId, setRequestId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [debugOtp, setDebugOtp] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setEditing(false);
    setStage("idle");
    setDraft(value);
    setCode("");
    setError(null);
    setRequestId(null);
    setDebugOtp(null);
  };

  const sendOtp = async () => {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === value) { setError("Enter a new value first"); return; }
    setBusy(true); setError(null);
    try {
      const res = await requestProfileOtp(field, trimmed);
      setRequestId(res.request_id);
      setDebugOtp(res.debug_otp ?? null);
      setStage("otp");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send OTP");
    } finally {
      setBusy(false);
    }
  };

  const confirmOtp = async () => {
    if (!requestId || code.trim().length < 4) { setError("Enter the code sent to you"); return; }
    setBusy(true); setError(null);
    try {
      const updated = await verifyProfileOtp(requestId, code.trim());
      const newVal = field === "email" ? updated.email : (updated.phone_number ?? "");
      onChanged(newVal);
      reset();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Verification failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl p-4 border" style={{ borderColor: "rgba(31,36,64,0.1)", background: "rgba(255,255,255,0.6)" }}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#e9edfe" }}>
          <Icon className="w-4 h-4" style={{ color: "#5062a4" }} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-cap font-extrabold uppercase tracking-widest" style={{ color: "rgba(31,36,64,0.45)" }}>{label}</p>
          {!editing && <p className="text-sm font-bold truncate" style={{ color: "#1F2440" }}>{value || "Not set"}</p>}
        </div>
        {!editing && (
          <button
            onClick={() => setEditing(true)}
            className="text-xs font-extrabold shrink-0 px-3 py-1.5 rounded-full border-2 transition-colors"
            style={{ color: "#5062a4", background: "#e9edfe", borderColor: "#5062a4" }}
          >
            Change
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {editing && stage === "idle" && (
          <motion.div key="idle" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-2.5 mt-4">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`New ${label.toLowerCase()}`}
              autoFocus
              className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none transition-colors"
              style={{ background: "rgba(255,255,255,0.9)", border: "1.5px solid rgba(31,36,64,0.14)", color: "#1F2440" }}
            />
            {error && <p className="text-xs text-error font-semibold">{error}</p>}
            <div className="flex gap-2">
              <button onClick={sendOtp} disabled={busy}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-white text-xs font-extrabold disabled:opacity-50"
                style={{ background: "#5062a4", boxShadow: "0 3px 0 0 #37498a" }}>
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                Send OTP
              </button>
              <button onClick={reset} className="px-4 py-2 rounded-full text-xs font-bold hover:bg-black/5" style={{ color: "rgba(31,36,64,0.55)" }}>
                Cancel
              </button>
            </div>
          </motion.div>
        )}

        {editing && stage === "otp" && (
          <motion.div key="otp" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-2.5 mt-4">
            <p className="text-xs" style={{ color: "rgba(31,36,64,0.55)" }}>
              Enter the code sent to <span className="font-bold" style={{ color: "#1F2440" }}>{draft}</span>
            </p>
            {debugOtp && (
              <p className="text-cap font-mono px-2.5 py-1.5 rounded-lg bg-rai-amber text-rai-amber-ink border border-rai-amber-ink/20 inline-block">
                Dev mode — your code is <b>{debugOtp}</b>
              </p>
            )}
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="6-digit code"
              maxLength={8}
              autoFocus
              className="w-full rounded-xl px-3.5 py-2.5 text-sm tracking-[0.35em] font-mono outline-none"
              style={{ background: "rgba(255,255,255,0.9)", border: "1.5px solid rgba(31,36,64,0.14)", color: "#1F2440" }}
            />
            {error && <p className="text-xs text-error font-semibold">{error}</p>}
            <div className="flex gap-2">
              <button onClick={confirmOtp} disabled={busy}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-white text-xs font-extrabold disabled:opacity-50"
                style={{ background: "#5062a4", boxShadow: "0 3px 0 0 #37498a" }}>
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                Verify & Save
              </button>
              <button onClick={reset} className="px-4 py-2 rounded-full text-xs font-bold hover:bg-black/5" style={{ color: "rgba(31,36,64,0.55)" }}>
                <X className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Password row ──────────────────────────────────────────────────────────────

export function PasswordRow() {
  const [editing, setEditing] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const reset = () => {
    setEditing(false); setCurrent(""); setNext("");
    setError(null); setBusy(false);
  };

  const submit = async () => {
    if (!current || next.length < 6) { setError("Enter your current password and a new one (6+ characters)"); return; }
    setBusy(true); setError(null);
    try {
      await changePassword(current, next);
      setDone(true);
      reset();
      setTimeout(() => setDone(false), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change password");
      setBusy(false);
    }
  };

  const inputStyle = "w-full rounded-xl px-3.5 py-2.5 pr-10 text-sm outline-none";

  return (
    <div className="rounded-2xl p-4 border" style={{ borderColor: "rgba(31,36,64,0.1)", background: "rgba(255,255,255,0.6)" }}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#e9edfe" }}>
          <Lock className="w-4 h-4" style={{ color: "#5062a4" }} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-cap font-extrabold uppercase tracking-widest" style={{ color: "rgba(31,36,64,0.45)" }}>Password</p>
          {!editing && <p className="text-sm font-bold" style={{ color: "#1F2440" }}>{done ? "Updated!" : "••••••••"}</p>}
        </div>
        {!editing && (
          <button
            onClick={() => setEditing(true)}
            className="text-xs font-extrabold shrink-0 px-3 py-1.5 rounded-full border-2 transition-colors"
            style={{ color: "#5062a4", background: "#e9edfe", borderColor: "#5062a4" }}
          >
            Change
          </button>
        )}
      </div>

      <AnimatePresence>
        {editing && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-2.5 mt-4">
            <div className="relative">
              <input type={showCurrent ? "text" : "password"} value={current} onChange={(e) => setCurrent(e.target.value)}
                placeholder="Current password" autoFocus
                className={inputStyle} style={{ background: "rgba(255,255,255,0.9)", border: "1.5px solid rgba(31,36,64,0.14)", color: "#1F2440" }} />
              <button type="button" onClick={() => setShowCurrent((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "rgba(31,36,64,0.4)" }}>
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="relative">
              <input type={showNext ? "text" : "password"} value={next} onChange={(e) => setNext(e.target.value)}
                placeholder="New password (6+ characters)"
                className={inputStyle} style={{ background: "rgba(255,255,255,0.9)", border: "1.5px solid rgba(31,36,64,0.14)", color: "#1F2440" }} />
              <button type="button" onClick={() => setShowNext((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "rgba(31,36,64,0.4)" }}>
                {showNext ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {error && <p className="text-xs text-error font-semibold">{error}</p>}
            <div className="flex gap-2">
              <button onClick={submit} disabled={busy}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-white text-xs font-extrabold disabled:opacity-50"
                style={{ background: "#5062a4", boxShadow: "0 3px 0 0 #37498a" }}>
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                Save Password
              </button>
              <button onClick={reset} className="px-4 py-2 rounded-full text-xs font-bold hover:bg-black/5" style={{ color: "rgba(31,36,64,0.55)" }}>
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
// Just the essentials — avatar, name, and account/security settings. Role
// dashboards (progress, badges, classes, etc.) live on their own pages;
// this is account settings, not another home page.

export function Profile() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const home = ROLE_HOME[user.role] ?? "/";
  const initials = user.full_name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("");
  // Every role reaches this page full-bleed, outside any portal layout (see App.tsx).
  return (
    <PageTransition>
      <div className="relative min-h-screen overflow-hidden">
        <PageBackdrop />

        <div className="relative z-10 max-w-xl mx-auto px-5 md:px-0 pt-8 pb-16">
          <button
            onClick={() => navigate(home)}
            className="flex items-center gap-2 text-xs font-bold hover:opacity-70 transition-opacity mb-6 px-3 py-1.5 rounded-full w-fit border"
            style={{ color: "#1F2440", background: "rgba(255,255,255,0.7)", borderColor: "rgba(255,255,255,0.8)" }}
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          {/* Avatar + name */}
          <motion.div className="flex flex-col items-center text-center mb-6"
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <div className="w-24 h-24 rounded-full flex items-center justify-center text-3xl font-extrabold text-white mb-4"
              style={{ background: "linear-gradient(145deg,#687fd4,#8ba2fa)", boxShadow: "0 8px 24px rgba(80,98,164,0.35)" }}>
              {initials}
            </div>
            <p className="text-xl font-extrabold" style={{ color: "#1F2440" }}>{user.full_name}</p>
            <div className="flex items-center gap-2 flex-wrap justify-center mt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-cap font-extrabold uppercase tracking-wider"
                style={{ background: "#e9edfe", color: "#5062a4" }}>
                {ROLE_LABEL[user.role] ?? user.role}
              </span>
              {user.organization_name && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-cap font-bold" style={{ color: "rgba(31,36,64,0.5)" }}>
                  <School className="w-3 h-3" />
                  {user.organization_name}
                </span>
              )}
            </div>
          </motion.div>

          {/* Profile options: name, email, phone, password */}
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <UserIcon className="w-4 h-4" style={{ color: "#5062a4" }} />
              <h2 className="font-display text-base font-extrabold" style={{ color: "#1F2440" }}>Profile</h2>
            </div>
            <div className="space-y-3">
              <div className="rounded-2xl p-4 border flex items-center gap-3" style={{ borderColor: "rgba(31,36,64,0.1)", background: "rgba(255,255,255,0.6)" }}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#e9edfe" }}>
                  <UserIcon className="w-4 h-4" style={{ color: "#5062a4" }} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-cap font-extrabold uppercase tracking-widest" style={{ color: "rgba(31,36,64,0.45)" }}>Full Name</p>
                  <p className="text-sm font-bold truncate" style={{ color: "#1F2440" }}>{user.full_name}</p>
                </div>
                <Lock className="w-3.5 h-3.5 shrink-0" style={{ color: "rgba(31,36,64,0.2)" }} />
              </div>

              <EditableRow label="Email" icon={Mail} field="email" value={user.email} onChanged={(v) => setUser({ ...user, email: v })} />
              <EditableRow label="Phone Number" icon={Phone} field="phone_number" value={user.phone_number ?? ""} onChanged={(v) => setUser({ ...user, phone_number: v })} />
              <PasswordRow />
            </div>
          </Card>

          {/* Students choose their look (junior / senior) and day or night here. */}
          {user.role === "student" && <div className="mt-6"><LooksCard /></div>}

          <button
            onClick={() => { logout(); navigate("/login"); }}
            className="mt-6 w-full py-3 rounded-full text-sm font-bold border transition-colors"
            style={{ color: "#b3261e", background: "rgba(255,255,255,0.7)", borderColor: "rgba(179,38,30,0.25)" }}
          >
            Log out
          </button>
        </div>
      </div>
    </PageTransition>
  );
}
