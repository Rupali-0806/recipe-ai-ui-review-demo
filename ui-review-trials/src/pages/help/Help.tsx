// The help page (/help), open without signing in: short answers for students,
// teachers, parents and school admins, in the legal pages' frame (it follows
// the device's light or dark mode). Tabs pick who the answers are for; each
// question opens on its own. Keep the answers true to the app.
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, GraduationCap, Mail, School, ShieldCheck, Users, UserRound, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { LEGAL } from "@/pages/legal/content";
import { LegalShell } from "@/pages/legal/Legal";

type QA = { q: string; a: string };
type Group = { key: string; label: string; icon: LucideIcon; items: QA[] };

const GROUPS: Group[] = [
  {
    key: "students", label: "Students", icon: GraduationCap, items: [
      { q: "How do I find my way around?", a: "Your home page shows your next lesson in the Keep going box. Tap the numbers in that box (done, streak, XP, level, badges) to open My progress or Badges. Your photo at the top right opens your profile and settings; the arrow beside it logs you out. On every other page, the row of links at the top takes you back home or to My progress, Badges and Profile." },
      { q: "How do I start or carry on a lesson?", a: "Press the big button in the Keep going box. Or, in the courses box, switch between Computational Thinking and AI Explorer, open a chapter and press Start, Resume or Review on a topic. AI Explorer has a second switch for Classification and Regression." },
      { q: "What are the steps in a lesson?", a: "First watch the explanation (with subtitles over the video), then build the graphs in MathLab when the lesson has them, then take the quiz. Each step gets a tick when it is done." },
      { q: "How do I ask Rio a question?", a: "In any lesson, press Ask Rio. Rio answers about the lesson you are on and draws it on a board. Rio is an AI and can make mistakes, so check with your teacher if something looks wrong. Never share personal details with Rio." },
      { q: "How do I change how Rai looks, or switch to dark mode?", a: "Tap your photo at the top right to open your profile. Under Looks you can pick a look (Junior, Middle or Senior) and Light, Dark or Automatic." },
      { q: "I forgot my password, or my login is paused.", a: "Ask your teacher or school admin to reset your password. After five wrong passwords in a row a login pauses for 15 minutes; a reset unlocks it straight away." },
      { q: "How do I join my class?", a: "On the sign-in page choose Join your class, enter the class code from your teacher and your details, and confirm your parent or guardian has agreed. Your school approves the account before you can sign in." },
    ],
  },
  {
    key: "teachers", label: "Teachers", icon: Users, items: [
      { q: "How do students join my class?", a: "Each class has a join code. Students enter it on the sign-in page under Join your class; your school admin approves the request. You can also add or assign existing students from the class page." },
      { q: "Where do I see how my students are doing?", a: "Open a class and choose Track progress, or use the student stats page, to see lessons finished, quiz scores and activity for each student." },
      { q: "Can I send a note to a student or a parent?", a: "Yes. Feedback you send appears for the student in their app, and parent messages are on the messages page." },
      { q: "I deleted a class by mistake.", a: "Deleting waits a few seconds with an Undo button at the bottom right. Press Undo before it runs out to keep the class." },
    ],
  },
  {
    key: "parents", label: "Parents", icon: UserRound, items: [
      { q: "How do I get a parent account?", a: "Your child's school creates parent accounts and links them to your child. Ask the school if you do not have one yet." },
      { q: "What can I see?", a: "Your child's lessons, quiz scores, badges and recent activity, and messages with their teacher." },
      { q: "How do I see, change or delete my child's information?", a: "Ask your child's school, or write to us. Our Privacy Policy and Parent and Guardian Consent pages explain your rights." },
    ],
  },
  {
    key: "schools", label: "School admins", icon: School, items: [
      { q: "How do new students get in?", a: "Approve join requests from students who used a class code, or add students yourself on the users page. Approving a request creates the account." },
      { q: "A student cannot sign in.", a: "Reset their password from the users page; this also unlocks a login that paused after too many wrong passwords. Check too that their login has not been switched off." },
      { q: "How do I remove someone?", a: "Use Remove on the users page. It waits a few seconds with an Undo button before the login and its learning history are deleted. To pause access instead, switch the login off." },
      { q: "Which courses can our students open?", a: "Your school's courses are assigned by Recipe AI. Courses that are not assigned show as locked to students." },
    ],
  },
];

function Item({ qa }: { qa: QA }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="overflow-hidden rounded-[18px] border" style={{ borderColor: "var(--rai-card-line)", background: open ? "var(--rai-tile)" : "var(--rai-card)" }}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="flex w-full items-center gap-3 px-5 py-4 text-left text-copy-lg font-bold">
        <span className="flex-1">{qa.q}</span>
        <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} style={{ color: "var(--rai-ink-soft)" }} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
            <p className="px-5 pb-5 text-copy-lg leading-relaxed" style={{ color: "var(--rai-ink-soft)" }}>{qa.a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

export function HelpPage() {
  const [key, setKey] = useState("students");
  const g = GROUPS.find((x) => x.key === key) ?? GROUPS[0];
  return (
    <LegalShell label="Help" home="/help">
      <div className="mx-auto max-w-[860px] px-4 pb-16 pt-10 sm:px-8 sm:pt-14">
        <h1 className="text-h3 font-extrabold tracking-[-0.025em] sm:text-h2">How can we help?</h1>
        <p className="mt-2 text-copy-lg" style={{ color: "var(--rai-ink-soft)" }}>Short answers about using Rai. Pick who you are.</p>

        <div role="tablist" aria-label="Who the answers are for" className="mt-6 flex flex-wrap gap-2">
          {GROUPS.map((x) => {
            const on = x.key === key;
            return (
              <button key={x.key} type="button" role="tab" aria-selected={on} onClick={() => setKey(x.key)}
                className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-ui font-bold transition-colors"
                style={on ? { background: "var(--rai-blue)", color: "#fff" } : { background: "var(--rai-tile)", color: "var(--rai-ink-soft)", boxShadow: "inset 0 0 0 1px var(--rai-card-line)" }}>
                <x.icon className="h-4 w-4" />{x.label}
              </button>
            );
          })}
        </div>

        <ul key={g.key} className="mt-6 grid gap-3">{g.items.map((qa) => <Item key={qa.q} qa={qa} />)}</ul>

        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          <a href={`mailto:${LEGAL.email}`} className="flex items-center gap-3 rounded-[20px] border p-5 transition-colors hover:bg-[var(--rai-tile)]" style={{ borderColor: "var(--rai-card-line)" }}>
            <span className="flex h-11 w-11 items-center justify-center rounded-[14px]" style={{ background: "var(--rai-tint)", color: "var(--rai-link)" }}><Mail className="h-5 w-5" /></span>
            <span><span className="block font-bold">Still stuck?</span><span className="block text-ui" style={{ color: "var(--rai-ink-soft)" }}>Write to {LEGAL.email}</span></span>
          </a>
          <Link to="/legal" className="flex items-center gap-3 rounded-[20px] border p-5 transition-colors hover:bg-[var(--rai-tile)]" style={{ borderColor: "var(--rai-card-line)" }}>
            <span className="flex h-11 w-11 items-center justify-center rounded-[14px]" style={{ background: "var(--rai-tint)", color: "var(--rai-link)" }}><ShieldCheck className="h-5 w-5" /></span>
            <span><span className="block font-bold">Privacy and safety</span><span className="block text-ui" style={{ color: "var(--rai-ink-soft)" }}>Our promise and policies</span></span>
          </Link>
        </div>
      </div>
    </LegalShell>
  );
}
