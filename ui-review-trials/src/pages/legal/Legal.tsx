// The public privacy and legal pages (/legal and /legal/:doc), open without signing in.
// Always light, in the sign-in page's type and colours, and print-friendly:
//   /legal          a hub — the student data promise up front, then every document;
//   /legal/:doc     one document — the list of documents on the left, the text in the
//                   middle (an "In short" box, then numbered sections), and "On this
//                   page" links on wide screens.
// The words live in ./content.ts.
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Building2, CircleSlash, FileText, HeartHandshake, ListChecks, Lock, Mail,
  ShieldCheck, Smile, Sparkles, Users, type LucideIcon,
} from "lucide-react";
import { Fragment, useEffect, type ReactNode } from "react";
import { Link, Navigate, NavLink, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { MadeByEigenloop } from "@/ui/brand/Eigenloop";
import { RaiLogo } from "@/ui/brand/RaiLogo";
import { DOC_BY_KEY, DOCS, LEGAL, type Block, type DocKey, type LegalDoc } from "./content";

export const INK = "var(--rai-ink)";
export const SOFT = "var(--rai-ink-soft)";
export const BLUE = "rgb(var(--brand-ink))";
export const LINE = "var(--rai-card-line)";
const FONT = { fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", sans-serif' };

export const DOC_ICON: Record<DocKey, LucideIcon> = {
  promise: HeartHandshake, privacy: ShieldCheck, children: Smile, ai: Sparkles, security: Lock, consent: Users, terms: FileText,
};
const DOC_TINT: Record<DocKey, [string, string]> = {
  promise: ["#fff1ec", "#d4572f"], privacy: ["var(--rai-tint)", BLUE], children: ["#fff7dc", "#a86b00"], ai: ["#f3edff", "#7a4de0"],
  security: ["#e7f7f1", "#0f8a5f"], consent: ["#e8f4ff", "#1f6fd1"], terms: ["var(--rai-tile)", "var(--rai-ink-soft)"],
};

const HOME_FOR: Record<string, string> = {
  student: "/student/home", teacher: "/teacher", parent: "/parent", super_admin: "/admin", school_admin: "/school-admin",
};

// ── Inline text: **bold**, *italic*, [link](/path) ───────────────────────────────

function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("**")) return <strong key={i} className="font-semibold" style={{ color: INK }}>{p.slice(2, -2)}</strong>;
        const link = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link) {
          const [, label, href] = link;
          const cls = "font-semibold underline decoration-[1.5px] underline-offset-[3px] transition-colors hover:text-[var(--rai-link)]";
          return href.startsWith("/")
            ? <Link key={i} to={href} className={cls} style={{ color: BLUE, textDecorationColor: "rgb(var(--brand) / 0.35)" }}>{label}</Link>
            : <a key={i} href={href} className={cls} style={{ color: BLUE, textDecorationColor: "rgb(var(--brand) / 0.35)" }}>{label}</a>;
        }
        if (p.length > 2 && p.startsWith("*") && p.endsWith("*")) return <em key={i}>{p.slice(1, -1)}</em>;
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

function BlockView({ b }: { b: Block }) {
  if (typeof b === "string") return <p><Rich text={b} /></p>;
  if ("list" in b) {
    return (
      <ul className="space-y-2.5">
        {b.list.map((li, i) => (
          <li key={i} className="flex gap-3">
            <span aria-hidden="true" className="mt-[10px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: BLUE }} />
            <span><Rich text={li} /></span>
          </li>
        ))}
      </ul>
    );
  }
  if ("note" in b) return <p className="rounded-[14px] border px-4 py-3 text-copy" style={{ borderColor: LINE, background: "var(--rai-tile)" }}><Rich text={b.note} /></p>;
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full min-w-[520px] border-separate border-spacing-0 overflow-hidden rounded-[14px] border text-left text-ui" style={{ borderColor: LINE }}>
        <thead>
          <tr style={{ background: "var(--rai-tile)" }}>
            {b.table.head.map((h) => <th key={h} scope="col" className="px-4 py-3 text-cap font-semibold uppercase tracking-[0.06em]" style={{ color: SOFT }}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {b.table.rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={`border-t px-4 py-3 align-top leading-relaxed ${j === 0 ? "font-semibold" : ""}`} style={{ borderColor: LINE, color: j === 0 ? INK : undefined }}><Rich text={c} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Frame ────────────────────────────────────────────────────────────────────────

/** Footer links to every document; also used on the sign-in page. */
export function LegalLinks({ className = "", only }: { className?: string; only?: DocKey[] }) {
  const docs = only ? DOCS.filter((d) => only.includes(d.key)) : DOCS;
  return (
    <nav aria-label="Privacy and legal" className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 ${className}`}>
      {docs.map((d) => <Link key={d.key} to={`/legal/${d.key}`} className="hover:underline">{d.short}</Link>)}
    </nav>
  );
}

export function LegalShell({ children, label = "Privacy and legal", home = "/legal" }: { children: ReactNode; label?: string; home?: string }) {
  const { user } = useAuth();
  // Legal and help pages are always light (no .rai-auto, so the --rai-* tokens keep their light values).
  const dark = false;
  const { pathname, hash } = useLocation();
  // New page: start at the top, or at the section named in the link.
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) { el.scrollIntoView({ block: "start" }); return; }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  useEffect(() => {
    const doc = DOC_BY_KEY[pathname.split("/")[2] ?? ""];
    document.title = doc ? `${doc.title} — Rai` : `${label} — Rai`;
    return () => { document.title = "Rai — Recipe AI"; };
  }, [pathname, label]);
  const back = user ? { to: HOME_FOR[user.role] ?? "/student/home", label: "Back to Rai" } : { to: "/login", label: "Sign in" };
  const navigate = useNavigate();
  // Browser history when the reader arrived from another page in the app, else where "back" leads.
  const goBack = () => { if (window.history.state?.idx > 0) navigate(-1); else navigate(back.to); };
  return (
    <div className="min-h-screen min-h-[100dvh] bg-[var(--rai-card)]" style={{ ...FONT, colorScheme: "light", color: INK }}>
      <header className="sticky top-0 z-30 border-b bg-[color-mix(in_srgb,var(--rai-card)_85%,transparent)] backdrop-blur-xl print:static print:border-0" style={{ borderColor: LINE }}>
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-3 px-4 sm:gap-4 sm:px-8">
          {/* Back: to the page the reader came from, or the sign-in page / their home when there is none. */}
          <button type="button" onClick={goBack} aria-label="Back"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-ui font-semibold transition-colors hover:bg-[var(--rai-tile)]" style={{ borderColor: LINE, color: INK }}>
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Back</span>
          </button>
          <Link to={home} className="flex items-center gap-3" aria-label={`${label} home`}>
            <RaiLogo size={26} tagline={false} dark={dark} />
            <span aria-hidden="true" className="h-6 w-px" style={{ background: LINE }} />
            <span className="text-ui font-semibold">{label}</span>
          </Link>
          <div className="flex-1" />
          <Link to={back.to} className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-ui font-semibold text-[rgb(var(--brand-on))] transition-[background-color] hover:bg-[rgb(var(--brand-lip))] print:hidden" style={{ background: "rgb(var(--brand))" }}>
            {back.label} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>
      {children}
      <footer className="border-t print:hidden" style={{ borderColor: LINE, background: "var(--rai-tile)" }}>
        <div className="mx-auto flex max-w-[1240px] flex-col items-center gap-6 px-4 py-10 text-meta sm:px-8" style={{ color: SOFT }}>
          <LegalLinks />
          <MadeByEigenloop legal dark={dark} className="text-[var(--rai-ink-faint)]" />
        </div>
      </footer>
    </div>
  );
}

// ── Hub ──────────────────────────────────────────────────────────────────────────

const PROMISES: { icon: LucideIcon; title: string; text: string; tint: [string, string] }[] = [
  { icon: ShieldCheck, title: "Private by design", text: "Only the student, their teachers, parents and school can see their information.", tint: ["var(--rai-tint)", BLUE] },
  { icon: Sparkles, title: "No AI training", text: "Student questions to Rio are never used to train AI models.", tint: ["#f3edff", "#7a4de0"] },
  { icon: CircleSlash, title: "No selling, no ads", text: "We never sell children's data, and there is no advertising or tracking.", tint: ["#fff1ec", "#d4572f"] },
  { icon: ListChecks, title: "Only what learning needs", text: "A name, a username and a password. Email is optional for students.", tint: ["#fff7dc", "#a86b00"] },
  { icon: Building2, title: "Each school kept apart", text: "A school can only ever see its own students, classes and results.", tint: ["#e7f7f1", "#0f8a5f"] },
  { icon: Users, title: "Parents in control", text: "See your child's progress, get a copy of their data, or ask for it to be deleted.", tint: ["#e8f4ff", "#1f6fd1"] },
];

export function LegalHub() {
  return (
    <LegalShell>
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(50% 70% at 12% 0%, var(--rai-tint) 0%, transparent 70%), radial-gradient(40% 60% at 92% 10%, color-mix(in srgb, #ff9a76 14%, transparent) 0%, transparent 70%)" }} />
        <div className="relative mx-auto max-w-[1240px] px-4 pb-14 pt-14 sm:px-8 sm:pt-20">
          <p className="inline-flex items-center gap-2 rounded-full border bg-[var(--rai-card)] px-3 py-1.5 text-meta font-semibold" style={{ borderColor: LINE, color: BLUE }}>
            <HeartHandshake className="h-4 w-4" /> Our student data protection promise
          </p>
          <h1 className="mt-5 max-w-[760px] text-h2 font-extrabold leading-[1.06] tracking-[-0.03em] sm:text-h1">
            Your child's privacy comes first.
          </h1>
          <p className="mt-5 max-w-[620px] text-lead leading-relaxed" style={{ color: SOFT }}>
            Rai is built for learning, not for collecting data. Here is exactly what we collect, who can see it, how AI is used, and the rules everyone agrees to.
          </p>

          <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PROMISES.map((p) => (
              <li key={p.title} className="flex gap-4 rounded-[20px] border bg-[var(--rai-card)] p-5" style={{ borderColor: LINE }}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]" style={{ background: p.tint[0], color: p.tint[1] }}><p.icon className="h-5 w-5" /></span>
                <span>
                  <span className="block text-copy-lg font-bold">{p.title}</span>
                  <span className="mt-1 block text-ui leading-snug" style={{ color: SOFT }}>{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <Link to="/legal/promise" className="mt-6 inline-flex items-center gap-1.5 text-copy font-semibold hover:underline" style={{ color: BLUE }}>
            Read the full promise <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-4 pb-16 sm:px-8">
        <h2 className="text-h5 font-extrabold tracking-[-0.02em]">Policies</h2>
        <p className="mt-1.5 text-copy" style={{ color: SOFT }}>Version {LEGAL.version}, updated {LEGAL.updated}.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DOCS.filter((d) => d.key !== "promise").map((d) => <DocCard key={d.key} d={d} />)}
        </div>

        <div className="mt-10 flex flex-col items-start gap-4 rounded-[24px] p-6 sm:flex-row sm:items-center sm:p-8" style={{ background: "#15123b" }}>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-white/10"><Mail className="h-6 w-6 text-white" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-lead font-bold text-white">Questions or a request about your data?</p>
            <p className="mt-1 text-copy text-white/70">Parents can also ask their child's school. We reply within 30 days.</p>
          </div>
          <a href={`mailto:${LEGAL.email}`} className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--rai-card)] px-5 text-ui font-semibold" style={{ color: INK }}>
            {LEGAL.email} <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </section>
    </LegalShell>
  );
}

function DocCard({ d }: { d: LegalDoc }) {
  const I = DOC_ICON[d.key];
  const [bg, fg] = DOC_TINT[d.key];
  return (
    <Link to={`/legal/${d.key}`} className="group flex flex-col rounded-[20px] border bg-[var(--rai-card)] p-5 transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-24px_rgb(21_18_59/0.35)]" style={{ borderColor: LINE }}>
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-[14px]" style={{ background: bg, color: fg }}><I className="h-5 w-5" /></span>
        <ArrowRight className="h-5 w-5 text-[var(--rai-ink-faint)] transition-[transform,color] group-hover:translate-x-0.5 group-hover:text-[#4B5CF7]" />
      </div>
      <span className="mt-4 text-lead font-bold">{d.title}</span>
      <span className="mt-1.5 flex-1 text-ui leading-snug" style={{ color: SOFT }}>{d.blurb}</span>
      <span className="mt-4 w-fit rounded-full px-2.5 py-1 text-cap font-semibold" style={{ background: "var(--rai-tile)", color: SOFT }}>For {d.audience.toLowerCase()}</span>
    </Link>
  );
}

// ── One document ─────────────────────────────────────────────────────────────────

export function LegalDocPage() {
  const { doc: key = "" } = useParams();
  const d = DOC_BY_KEY[key];
  if (!d) return <Navigate to="/legal" replace />;
  const i = DOCS.indexOf(d);
  const prev = DOCS[i - 1];
  const next = DOCS[i + 1];
  const I = DOC_ICON[d.key];
  const [bg, fg] = DOC_TINT[d.key];
  return (
    <LegalShell>
      <div className="mx-auto grid max-w-[1240px] gap-10 px-4 pb-16 pt-8 sm:px-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:pt-12 xl:grid-cols-[220px_minmax(0,1fr)_200px]">
        {/* All documents */}
        <aside className="hidden lg:block print:hidden">
          <nav aria-label="Documents" className="sticky top-24 flex flex-col gap-0.5">
            <Link to="/legal" className="mb-3 inline-flex items-center gap-1.5 px-3 text-meta font-semibold hover:underline" style={{ color: SOFT }}><ArrowLeft className="h-4 w-4" /> All policies</Link>
            {DOCS.map((x) => {
              const XI = DOC_ICON[x.key];
              return (
                <NavLink key={x.key} to={`/legal/${x.key}`}
                  className={({ isActive }) => `flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-ui font-semibold transition-colors ${isActive ? "bg-[var(--rai-tint)] text-[var(--rai-link)]" : "text-[var(--rai-ink-soft)] hover:bg-[var(--rai-tile)] hover:text-[var(--rai-ink)]"}`}>
                  <XI className="h-4 w-4 shrink-0" />{x.short}
                </NavLink>
              );
            })}
          </nav>
        </aside>

        <article className="min-w-0 max-w-[740px]">
          <Link to="/legal" className="mb-5 inline-flex items-center gap-1.5 text-meta font-semibold hover:underline lg:hidden print:hidden" style={{ color: SOFT }}><ArrowLeft className="h-4 w-4" /> All policies</Link>
          <span className="flex h-12 w-12 items-center justify-center rounded-[16px]" style={{ background: bg, color: fg }}><I className="h-6 w-6" /></span>
          <h1 className="mt-5 text-h3 font-extrabold leading-[1.1] tracking-[-0.025em] sm:text-h2">{d.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-meta font-medium" style={{ color: SOFT }}>
            <span>Version {LEGAL.version}</span>
            <span aria-hidden="true">·</span>
            <span>Updated {LEGAL.updated}</span>
            <span aria-hidden="true">·</span>
            <span>For {d.audience.toLowerCase()}</span>
          </div>

          <div className="mt-8 rounded-[20px] p-5 sm:p-6" style={{ background: "var(--rai-tile)" }}>
            <p className="text-cap font-bold uppercase tracking-[0.12em]" style={{ color: BLUE }}>In short</p>
            <div className="mt-2.5 space-y-2 text-copy-lg leading-relaxed" style={{ color: INK }}>
              {d.summary.map((s, k) => <p key={k}><Rich text={s} /></p>)}
            </div>
          </div>

          <div className="mt-10 space-y-11">
            {d.sections.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-24">
                <h2 className="text-h6 font-bold tracking-[-0.015em] sm:text-h5">{s.title}</h2>
                <div className="mt-4 space-y-4 text-copy-lg leading-[1.7]" style={{ color: "var(--rai-ink-soft)" }}>
                  {s.blocks.map((b, k) => <BlockView key={k} b={b} />)}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-14 grid gap-3 border-t pt-8 sm:grid-cols-2 print:hidden" style={{ borderColor: LINE }}>
            {prev ? <PageLink d={prev} dir="prev" /> : <span />}
            {next && <PageLink d={next} dir="next" />}
          </div>
        </article>

        {/* On this page */}
        <aside className="hidden xl:block print:hidden">
          <nav aria-label="On this page" className="sticky top-24">
            <p className="mb-3 text-cap font-bold uppercase tracking-[0.12em]" style={{ color: "var(--rai-ink-faint)" }}>On this page</p>
            <ul className="space-y-2 border-l text-meta" style={{ borderColor: LINE }}>
              {d.sections.map((s) => (
                <li key={s.id}><a href={`#${s.id}`} className="-ml-px block border-l-2 border-transparent pl-3 leading-snug transition-colors hover:border-[rgb(var(--brand))] hover:text-[var(--rai-ink)]" style={{ color: SOFT }}>{s.title.replace(/^\d+\.\s*/, "")}</a></li>
              ))}
            </ul>
          </nav>
        </aside>
      </div>
    </LegalShell>
  );
}

function PageLink({ d, dir }: { d: LegalDoc; dir: "prev" | "next" }) {
  return (
    <Link to={`/legal/${d.key}`} className={`group rounded-[16px] border p-4 transition-colors hover:border-[var(--rai-card-line)] hover:bg-[var(--rai-tile)] ${dir === "next" ? "sm:text-right" : ""}`} style={{ borderColor: LINE }}>
      <span className={`flex items-center gap-1.5 text-cap font-semibold ${dir === "next" ? "sm:justify-end" : ""}`} style={{ color: SOFT }}>
        {dir === "prev" && <ArrowLeft className="h-3.5 w-3.5" />}{dir === "prev" ? "Previous" : "Next"}{dir === "next" && <ArrowRight className="h-3.5 w-3.5" />}
      </span>
      <span className="mt-1 block text-copy font-bold">{d.title}</span>
    </Link>
  );
}
