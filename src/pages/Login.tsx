import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, Lock, User } from "lucide-react";
import { LoginActivity } from "./LoginActivity";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { LoginScene } from "@/components/login-scene/LoginScene";
import { RaiLoader, RaiMark3D } from "@/components/ui/RaiLoader";

const REMEMBER_KEY = "recipeai_ui_review_username";

// ── Backdrop ─────────────────────────────────────────────────────────────────
// The AI/computational-thinking scene, built from live UI components over the
// plain pastel background (see components/login-scene) rather than one flat
// picture, laid out exactly where the original illustration had each card.
function LoginBackdrop() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <LoginScene />
      {/* A plain white sheet over the backdrop only — the login box below
          is untouched by this. */}
      <div className="absolute inset-0 bg-white/30" />
    </div>
  );
}

// ── Logo ─────────────────────────────────────────────────────────────────────
// The Rai mark in 3D, with the dot resting on the i (components/ui/RaiLoader).
// "Recipe AI" is set as crisp text so it isn't thickened.
function AppLogo() {
  return (
    <div className="flex flex-col items-center select-none">
      <div role="img" aria-label="Rai — Recipe AI"><RaiMark3D height={64} still /></div>
      <p className="mt-1 text-[13px] font-bold tracking-[0.32em] uppercase" style={{ color: "#1F2440" }}>Recipe AI</p>
      <p className="mt-1.5 text-sm italic tracking-wide text-center whitespace-nowrap" style={{ color: "#8890B5" }}>
        UI review demo
      </p>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export function Login() {
  const [username, setUsername] = useState("");
  const [code, setCode] = useState("");
  const [admin, setAdmin] = useState("");
  const isAdmin = username.trim() === "demo_super";
  const close = useCallback(() => {
    void fetch("/api/audit/logout", {method:"POST", headers:{Authorization:"Bearer " + admin}}).catch(()=>{});
    setAdmin("");
    setUsername("");
  }, [admin]);
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]     = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [busy, setBusy]         = useState(false);
  const [forgotNote, setForgotNote] = useState(false);
  const { login, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  // Prefill from a previously "remembered" sign-in, if any.
  useEffect(() => {
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved) { setUsername(saved); setRemember(true); }
  }, []);

  useEffect(() => {
    if (!user) return;
    navigate("/student/roadmap", { replace: true });
  }, [user, navigate]);

  if (admin) return <LoginActivity token={admin} close={close} />;
  if (authLoading) return <RaiLoader screen />;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() && !password) { setError("Please enter your username and password."); return; }
    if (!username.trim()) { setError("Please enter your username."); return; }
    if (!password) { setError("Please enter your password."); return; }
    setBusy(true);
    if (remember && !isAdmin) localStorage.setItem(REMEMBER_KEY, username.trim());
    else localStorage.removeItem(REMEMBER_KEY);
    try {
      if (isAdmin) {
        const response = await fetch("/api/auth/login", {
          method:"POST", headers:{"Content-Type":"application/json"},
          body:JSON.stringify({username:username.trim(), password, code}),
        });
        const data = await response.json();
        if (!response.ok || !data.admin) throw Error(data.detail || "Login failed");
        setPassword("");
        setCode("");
        setAdmin(data.admin);
      } else await login(username.trim(), password);
    }
    catch (err) { setError(err instanceof Error ? err.message : "Login failed"); }
    finally { setBusy(false); }
  };

  const fieldShell = "flex items-center gap-3 rounded-xl px-4 py-3 border transition-colors";

  return (
    <div className="min-h-screen relative overflow-hidden font-sans flex items-center justify-center px-5 py-10">
      <LoginBackdrop />

      {/* The card — genuinely transparent glass, exactly centred on the page
          (the page is a full-height flex box that centres it both ways). */}
      <div className="relative z-10 w-full max-w-[380px]">
      <motion.div className="relative rounded-[24px] px-6 pt-7 pb-6 border"
        initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        style={{
          background: "rgba(255,255,255,0.28)",
          borderColor: "rgba(255,255,255,0.5)",
          backdropFilter: "blur(22px) saturate(140%)", WebkitBackdropFilter: "blur(22px) saturate(140%)",
          boxShadow: "0 24px 60px -14px rgba(35,40,80,0.3), 0 4px 16px rgba(35,40,80,0.14), inset 0 1px 0 rgba(255,255,255,0.45)",
        }}>

        <AppLogo />

        <form onSubmit={onSubmit} className="mt-9 space-y-3.5">
          {/* Username */}
          <div>
            <label htmlFor="demo-username" className="block text-sm font-semibold mb-1.5" style={{ color: "#1F2440" }}>
              Username
            </label>
            <div className={fieldShell} style={{
              borderColor: "rgba(31,36,64,0.14)", background: "rgba(255,255,255,0.55)",
            }}>
              <User className="w-4 h-4 shrink-0" style={{ color: "#5B6EE8" }} />
              <input id="demo-username" value={username} onChange={e => setUsername(e.target.value)}
                placeholder="Enter your username" autoComplete="username"
                className="w-full bg-transparent text-sm outline-none placeholder:text-[#8890B5]"
                style={{ color: "#1F2440" }} />
            </div>
          </div>

          {/* Password */}
          <div>
            <label htmlFor="demo-password" className="block text-sm font-semibold mb-1.5" style={{ color: "#1F2440" }}>
              Password
            </label>
            <div className={fieldShell} style={{
              borderColor: "rgba(31,36,64,0.14)", background: "rgba(255,255,255,0.55)",
            }}>
              <Lock className="w-4 h-4 shrink-0" style={{ color: "#5B6EE8" }} />
              <input id="demo-password" type={showPw ? "text" : "password"} value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter your password" autoComplete="current-password"
                className="w-full bg-transparent text-sm outline-none placeholder:text-[#8890B5]"
                style={{ color: "#1F2440" }} />
              <button type="button" onClick={() => setShowPw(v => !v)} className="shrink-0" style={{ color: "#8890B5" }}>
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {isAdmin && <label className="block text-sm font-semibold text-slate-800">Private access code
            <input required className="mt-1 w-full rounded-xl border p-3" type="password" autoComplete="off"
              value={code} onChange={e=>setCode(e.target.value)} />
          </label>}
          {/* Remember me / Forgot password */}
          <div className="flex items-center justify-between pt-0.5">
            <label className="flex items-center gap-2 text-sm cursor-pointer select-none" style={{ color: "#1F2440" }}>
              <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}
                className="w-4 h-4 rounded" style={{ accentColor: "#5B6EE8" }} />
              Remember me
            </label>
            <button type="button" onClick={() => setForgotNote(v => !v)}
              className="text-sm font-medium hover:underline" style={{ color: "#5B6EE8" }}>
              Forgot password?
            </button>
          </div>

          <AnimatePresence>
            {forgotNote && (
              <motion.p className="text-xs rounded-xl px-3.5 py-2.5" style={{ color: "#5B6EE8", background: "rgba(91,110,232,0.08)" }}
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                Use the demo credentials included with this preview.
              </motion.p>
            )}
          </AnimatePresence>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.p className="text-sm font-medium rounded-xl px-4 py-3 bg-error-container text-on-error-container"
                initial={{ opacity: 0, y: -6, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}>
                {error}
              </motion.p>
            )}
          </AnimatePresence>

          {/* Sign In */}
          <p className="text-xs leading-4 text-slate-700">Sign-in attempts record the time, account, device type and approximate country. IP addresses are not saved in login history.</p>
          <motion.button type="submit" disabled={busy}
            className="w-full py-3.5 rounded-xl font-bold text-sm text-white disabled:opacity-60 mt-2"
            style={{ background: "linear-gradient(90deg, #97A2F0 0%, #5B6EE8 100%)" }}
            whileHover={{ filter: "brightness(1.05)" }} whileTap={{ scale: 0.98 }}
          >
            <span className="flex items-center justify-center gap-2">
              {busy
                ? <div className="w-5 h-5 border-2 border-white/35 border-t-white rounded-full animate-spin" />
                : <><span>Sign In</span><ArrowRight className="w-4 h-4" /></>}
            </span>
          </motion.button>

        </form>
      </motion.div>
      </div>
    </div>
  );
}
