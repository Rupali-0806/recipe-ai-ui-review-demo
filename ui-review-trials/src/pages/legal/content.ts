// The legal and trust documents shown at /legal. Written to match what Recipe AI
// actually does today (checked against the code on 16 Nov 2026). Before changing a
// promise here, make sure the product really keeps it; before going live, have a
// lawyer review these for India (DPDP Act 2023 and DPDP Rules 2025) and the UAE
// (PDPL and the 2025 Child Digital Safety Law).
//
// Things these pages commit to that are operational rather than automatic — keep
// them true: deleting a school's data within 90 days of its contract ending,
// pruning login history after 12 months, answering parent requests within 30 days,
// switching Ask Rio off for a school on request, serving production over HTTPS,
// and the breach-notice steps in the security policy.
//
// Inline markup in any string: **bold** and [link text](/path).

export const LEGAL = {
  company: "Eigenloop AI Private Limited",
  product: "Recipe AI",
  app: "Rai",
  email: "business@recipeai.in",
  website: "recipeai.in",
  updated: "16 November 2026",
  version: "1.0",
} as const;

export type Block =
  | string
  | { list: string[] }
  | { table: { head: string[]; rows: string[][] } }
  | { note: string };

export type Section = { id: string; title: string; blocks: Block[] };

export type DocKey = "promise" | "privacy" | "children" | "ai" | "security" | "consent" | "terms";

export type LegalDoc = {
  key: DocKey;
  title: string;
  /** Short name for menus. */
  short: string;
  /** One line for cards. */
  blurb: string;
  /** Who it is written for. */
  audience: string;
  /** Three or four lines at the top of the page. */
  summary: string[];
  sections: Section[];
};

const C = LEGAL.company;
const MAIL = `[${LEGAL.email}](mailto:${LEGAL.email})`;

// ── Our Student Data Protection Promise ─────────────────────────────────────────

const promise: LegalDoc = {
  key: "promise",
  title: "Our Student Data Protection Promise",
  short: "Our promise",
  blurb: "The commitments we make to every student, parent and school.",
  audience: "Parents, students and schools",
  summary: [
    "Your child's privacy comes first. Recipe AI is built for learning, not for collecting data.",
    "We never sell student data, never show advertising, and student questions are never used to train AI models.",
    "This page is the short version. The full detail is in our [Privacy Policy](/legal/privacy).",
  ],
  sections: [
    {
      id: "promises", title: "What we promise", blocks: [
        { list: [
          "**Private by design.** Only the people who need student information for learning can see it: the student, their teachers, their parents or guardians, their school's administrators, and a small number of our own staff who run the service.",
          "**No AI training on student conversations.** When a student asks Rio a question, it is not used to train our AI provider's models, and we do not train models on it either.",
          "**No selling, no advertising.** We do not sell or rent children's personal information, and there are no advertisements, advertising trackers or analytics trackers anywhere in Recipe AI.",
          "**Only what learning needs.** We ask for a name, a username and a password. An email address is optional for students. We never ask for home addresses, photos or identity documents.",
          "**Each school's data is kept apart.** A school can only ever see its own students, classes and results.",
          "**Parents stay in control.** Parents and guardians can see their child's progress, ask for a copy of their child's data, and ask for it to be deleted.",
        ] },
      ],
    },
    {
      id: "honest", title: "Being clear about AI", blocks: [
        "To answer a student's question, Rio sends the question and the lesson it is about to our AI provider, **Anthropic** (the maker of Claude). We do not send the student's name, username or school with it. Anthropic does not use these questions to train its models and deletes them after a limited period, under its commercial terms.",
        "So we do not claim that no information ever leaves our servers — we tell you exactly which information does, and why. See our [AI Transparency Policy](/legal/ai).",
      ],
    },
    {
      id: "more", title: "Read more", blocks: [
        { list: [
          "[Privacy Policy](/legal/privacy) — the full detail.",
          "[Privacy for students](/legal/children) — written for children.",
          "[Data Protection and Security](/legal/security) — how we protect information.",
          "[Parent and Guardian Consent](/legal/consent) — how parents give and withdraw permission.",
        ] },
      ],
    },
  ],
};

// ── Privacy Policy ──────────────────────────────────────────────────────────────

const privacy: LegalDoc = {
  key: "privacy",
  title: "Privacy Policy",
  short: "Privacy Policy",
  blurb: "What we collect, why, where it is kept, who can see it and for how long.",
  audience: "Everyone",
  summary: [
    `${C} ("Eigenloop", "we") makes ${LEGAL.product}, a learning platform for school students in grades 5 to 10, their teachers, parents and schools.`,
    "We collect only what is needed to teach, track progress and keep accounts safe. We never sell personal information or use it for advertising.",
    "Schools decide which students use Recipe AI. We look after student information on the school's behalf.",
  ],
  sections: [
    {
      id: "who", title: "1. Who we are and our role", blocks: [
        `${LEGAL.product} (the app is called ${LEGAL.app}) is provided by ${C}, a company registered in India.`,
        "Recipe AI is provided to students **through their school**. For student information, the school decides why and how it is used (in Indian law the school is the *data fiduciary*; in UAE law, the *controller*), and Eigenloop processes it on the school's behalf under our agreement with the school. For information about school staff and about how we run our own business, Eigenloop decides how it is used.",
        `Questions about privacy can be sent to ${MAIL}.`,
      ],
    },
    {
      id: "collect", title: "2. What we collect", blocks: [
        { table: { head: ["Information", "Whose", "Why we need it"], rows: [
          ["Name, username and password (stored only as a one-way hash)", "Everyone", "To create the account and sign in"],
          ["Email address — optional for students", "Staff, parents; students only if they choose", "Sign-in and account messages"],
          ["Phone number — optional, only if added in Profile", "Anyone who adds it", "Account recovery and contact"],
          ["School, class and role (student, teacher, parent, admin)", "Everyone", "To show the right lessons and keep each school's data apart"],
          ["Learning progress: lessons opened, quiz answers and scores, MathLab work, badges, time spent", "Students", "To teach, show progress and give feedback"],
          ["Questions asked to Rio, the AI helper", "Students", "To answer them (see section 5) — not stored by us after the answer"],
          ["Messages between teachers, students and parents inside the app", "Users who send them", "To let them communicate about learning"],
          ["Sign-in history: time, IP address, browser and device type", "Everyone", "Security, and to spot misuse of an account"],
        ] } },
        "We do **not** collect home addresses, photos, identity documents, precise location, contacts, or voice recordings. Recipe AI does not use the camera or microphone. The lesson narration you hear is generated on our own servers from lesson text.",
      ],
    },
    {
      id: "use", title: "3. How we use it", blocks: [
        { list: [
          "To run lessons, quizzes, MathLab and the AI Explorer experiments, and to save each student's progress.",
          "To show progress to the student, their teachers, their parents or guardians, and their school.",
          "To answer questions asked to Rio.",
          "To keep accounts secure — for example pausing a login after repeated wrong passwords.",
          "To support schools and fix problems.",
        ] },
        "We do **not** use student information for advertising, for building marketing profiles, or for training AI models, and we do not sell or rent it to anyone.",
      ],
    },
    {
      id: "storage", title: "4. Where it is stored", blocks: [
        "Information is stored in our database on servers run by us or by our hosting provider. The hosting provider and region for each school are named in that school's agreement and in the [list of service providers](/legal/security#providers).",
        "In your browser or on the Android app we keep a small amount of information so the app works: your sign-in token, your username if you tick \"Remember my username\", your chosen look and light or dark mode, and some lesson progress so pages load quickly. We do not use cookies or local storage for advertising or tracking, so there is no cookie banner.",
      ],
    },
    {
      id: "sharing", title: "5. Who we share it with", blocks: [
        "Inside a school: a student's teachers, linked parents or guardians, and the school's administrators can see that student's progress. Students cannot see other students' information, and one school can never see another school's data.",
        "Our service providers, only for running Recipe AI:",
        { list: [
          "**Anthropic** (the AI provider behind Rio): receives the text of a student's question and the lesson it is about — never the student's name, username, email or school. Anthropic does not use it to train its models and deletes it after a limited period, under its commercial terms.",
          "**Our hosting provider**: stores the database and runs the servers.",
        ] },
        "We do not share personal information with anyone else, except when the law requires it (for example a valid court order), and we will tell the school when we are allowed to.",
      ],
    },
    {
      id: "retention", title: "6. How long we keep it", blocks: [
        { list: [
          "Account and learning information: for as long as the student or staff member is enrolled with a school that uses Recipe AI.",
          "When a school removes a student, or a parent's deletion request is confirmed, we delete that account and its learning records.",
          "When a school's contract ends, we delete its students' and staff's personal information within 90 days, unless the law requires us to keep something longer.",
          "Sign-in history: up to 12 months.",
          "Questions to Rio: we do not store them after answering.",
          "Backups: deleted information can remain in our secured backups until they expire — daily backups after 7 days, weekly after 4 weeks, monthly after 6 months.",
        ] },
      ],
    },
    {
      id: "rights", title: "7. Your rights", blocks: [
        "Depending on where you live, you can ask to see the personal information we hold about you or your child, to correct it, to delete it, or to withdraw consent. Parents and guardians make these requests for children.",
        `Ask your school, or email us at ${MAIL}. Because we act for the school, we may pass the request to the school and work with them on it. We will reply within 30 days. We may need to confirm that you are the parent or guardian first.`,
        "If you are not happy with our answer, you can complain to the data protection authority where you live — in India, the Data Protection Board of India; in the UAE, the UAE Data Office.",
      ],
    },
    {
      id: "children", title: "8. Children", blocks: [
        "Most of our users are children. Their accounts are created by, or approved by, their school, and schools obtain parental consent where the law requires it. See our [Parent and Guardian Consent Policy](/legal/consent) and our [privacy page for students](/legal/children).",
        "We do not track children's behaviour for advertising, and we do not show them advertising.",
      ],
    },
    {
      id: "security", title: "9. Security", blocks: [
        "We protect information with access controls, hashed passwords, a private database network and other safeguards described in our [Data Protection and Security Policy](/legal/security). No system is perfectly secure; if a breach affects your information, we will tell the school and the authorities as the law requires.",
      ],
    },
    {
      id: "changes", title: "10. Changes to this policy", blocks: [
        "If we make an important change, we will tell schools before it takes effect and show the new date at the top of this page.",
      ],
    },
  ],
};

// ── Children's privacy (for students) ───────────────────────────────────────────

const children: LegalDoc = {
  key: "children",
  title: "Privacy for students",
  short: "For students",
  blurb: "A simple guide for students about their information and Rio.",
  audience: "Students",
  summary: [
    "This page explains, in simple words, what happens to your information when you use Rai.",
    "Your information is kept safe and is only used to help you learn.",
  ],
  sections: [
    {
      id: "what", title: "What do we know about you?", blocks: [
        "Your name, your username and your school class. Your password is scrambled so nobody, not even us, can read it.",
        "How you are doing: which lessons you have finished, your quiz scores, your MathLab work and the badges you have won.",
        "You do not have to give us your email address.",
      ],
    },
    {
      id: "who", title: "Who can see it?", blocks: [
        "You, your teachers, your parents or guardians, and the people who run your school. Other students cannot see your information.",
        "A few people at our company can see it too, but only to keep Rai working.",
      ],
    },
    {
      id: "rio", title: "What about Rio?", blocks: [
        "Rio is an AI helper — a computer program, not a person. When you ask Rio a question, your question goes to a company called Anthropic, which helps Rio find an answer. We do not send your name with it.",
        "Your questions are **not** used to teach the AI new things, and we do not keep them after Rio answers.",
        "Rio can make mistakes. If an answer looks wrong or strange, ask your teacher.",
        "**Never tell Rio personal things** like your address, phone number or passwords. Rio does not need them.",
      ],
    },
    {
      id: "never", title: "Things we never do", blocks: [
        { list: [
          "We never show you adverts.",
          "We never sell your information.",
          "We never ask for photos, your address or your location.",
          "We never use your camera or microphone.",
        ] },
      ],
    },
    {
      id: "help", title: "If you are worried", blocks: [
        "Talk to your parent, guardian or teacher. They can ask us to show them, change or delete your information.",
      ],
    },
  ],
};

// ── AI Transparency Policy ──────────────────────────────────────────────────────

const ai: LegalDoc = {
  key: "ai",
  title: "AI Transparency Policy",
  short: "AI transparency",
  blurb: "How Rai uses AI, what is sent to AI providers, and its limits.",
  audience: "Parents, teachers and schools",
  summary: [
    "AI helps us make lessons and powers Rio, the helper students can ask about a lesson.",
    "Student questions go to one AI provider, Anthropic, without the student's name. They are not stored by us and not used to train AI models.",
    "AI can be wrong. Teachers and schools stay in charge of learning.",
  ],
  sections: [
    {
      id: "where", title: "1. Where AI is used", blocks: [
        { table: { head: ["Feature", "What the AI does", "Student information involved"], rows: [
          ["Ask Rio", "Answers a student's question about the lesson they are on, with a short explanation and diagram", "The question text and what is on the lesson screen"],
          ["Lesson creation", "Helps our team draft lessons, examples and quizzes, which are checked before students see them", "None"],
          ["Lesson narration", "Reads lesson text aloud, using a voice model that runs on our own servers", "None"],
        ] } },
        "AI is not used to grade students for school reports, to make decisions about them, or to profile them.",
      ],
    },
    {
      id: "providers", title: "2. Which AI provider receives information", blocks: [
        "**Anthropic, PBC** (the maker of Claude) receives the text of questions asked to Rio, together with the lesson they relate to. We do not send the student's name, username, email or school.",
        "Under Anthropic's commercial terms, information sent through its API is **not used to train its models**, and it is kept only for a limited period for safety and abuse monitoring before being deleted. Anthropic processes it in the United States.",
        "We can also run Rio on an AI model hosted on our own servers. If a school prefers that, or prefers Ask Rio switched off for its students, it can ask us.",
      ],
    },
    {
      id: "stored", title: "3. Are conversations stored?", blocks: [
        "No. To keep an answer in context, the app sends the last few turns of the current conversation with each new question. We do not save the conversation on our servers after answering.",
        "Students are told, in the app and on our [students' page](/legal/children), not to share personal information with Rio, and Rio is instructed never to ask for it.",
      ],
    },
    {
      id: "safety", title: "4. Keeping AI age-appropriate", blocks: [
        { list: [
          "Rio is instructed to answer only questions about the lesson, in short sentences suited to the student's grade, and to kindly steer anything off-topic or not appropriate for a school back to the lesson.",
          "If the screen shows a question the student has not answered yet, Rio explains the idea with a similar example instead of giving the answer away.",
          "Rio never asks for personal information.",
          "Each student can ask a limited number of questions in a short time."
        ] },
      ],
    },
    {
      id: "limits", title: "5. Limitations", blocks: [
        "AI can make mistakes or explain something in a confusing way. Rio is a study helper, not a teacher, and its answers are not a substitute for the student's teacher or school curriculum.",
      ],
    },
    {
      id: "oversight", title: "6. Human oversight and reporting", blocks: [
        `Teachers and schools decide what students learn and can see each student's progress. If Rio gives a wrong, unsuitable or worrying answer, tell the teacher or email ${MAIL} with the lesson name and what happened. We review every report and fix the cause.`,
      ],
    },
  ],
};

// ── Data Protection and Security Policy ─────────────────────────────────────────

const security: LegalDoc = {
  key: "security",
  title: "Data Protection and Security Policy",
  short: "Security",
  blurb: "The safeguards that protect student information, and what happens if something goes wrong.",
  audience: "Schools and IT teams",
  summary: [
    "How we protect information in Recipe AI: who can access it, how accounts are secured, backups, and our response to incidents.",
    "Schools can ask us for a more detailed security overview and our data processing agreement.",
  ],
  sections: [
    {
      id: "access", title: "1. Access control", blocks: [
        { list: [
          "**Role-based permissions.** Each account has one role — student, parent, teacher, school admin or platform admin — and can only open the pages and data that role needs.",
          "**School separation.** Every record is tied to a school, and requests are checked against the signed-in user's school, so one school can never read another's data.",
          "**Restricted staff access.** Only a small number of Eigenloop staff can reach the production systems, and only to run and support the service.",
          "**No direct database access from the app.** The website and Android app only talk to our application server, never to the database. The database is on a private network that is not reachable from the internet.",
        ] },
      ],
    },
    {
      id: "auth", title: "2. Secure sign-in", blocks: [
        { list: [
          "Passwords are stored only as salted one-way hashes (bcrypt) — nobody can read them.",
          "After five wrong passwords in a row, the account is paused for 15 minutes. Repeated sign-in requests from one network are also limited.",
          "Sign-in tokens expire, and accounts can be switched off by the school at any time.",
        ] },
      ],
    },
    {
      id: "transit", title: "3. Encryption", blocks: [
        "Connections to Recipe AI are encrypted in transit with HTTPS. Passwords are never stored in readable form. We are adding encryption for stored data and backups (see section 8).",
      ],
    },
    {
      id: "minimise", title: "4. Collecting and sending less", blocks: [
        { list: [
          "We collect only what learning needs (see the [Privacy Policy](/legal/privacy)). Email is optional for students.",
          "Questions sent to our AI provider do not include the student's name, username, email or school.",
          "We do not use advertising, analytics or tracking services, and fonts and other files are served from our own servers.",
          "Strict security headers stop the app from loading code or content from other websites.",
        ] },
      ],
    },
    {
      id: "backup", title: "5. Backups and recovery", blocks: [
        "The database is backed up every day. Daily backups are kept for 7 days, weekly backups for 4 weeks and monthly backups for 6 months, then deleted.",
      ],
    },
    {
      id: "breach", title: "6. If something goes wrong", blocks: [
        "If we find or suspect a personal data breach, we will:",
        { list: [
          "contain it and work out what happened and whose information is affected;",
          "tell affected schools without undue delay, with what we know and what we are doing;",
          "report it to the authorities within the time the law requires — in India, the Data Protection Board of India; in the UAE, the UAE Data Office — and help schools inform parents and students;",
          "fix the cause and record what we learned.",
        ] },
        `To report a security concern, email ${MAIL}.`,
      ],
    },
    {
      id: "providers", title: "7. Service providers", blocks: [
        "These companies process information on our behalf. We tell schools before we add a new one.",
        { table: { head: ["Provider", "What for", "Information", "Location"], rows: [
          ["Anthropic, PBC", "AI answers for Ask Rio", "Question text and lesson context, no names", "United States"],
          ["Our hosting provider", "Servers and database", "All information in Recipe AI", "Named in each school's agreement"],
        ] } },
      ],
    },
    {
      id: "improving", title: "8. What we are adding next", blocks: [
        "Security is ongoing work. We are adding encryption of the stored database and backups, an off-site copy of backups with regular restore tests, an audit log of administrative actions, two-step sign-in for administrators, and regular independent security testing.",
      ],
    },
  ],
};

// ── Parent / Guardian Consent Policy ────────────────────────────────────────────

const consent: LegalDoc = {
  key: "consent",
  title: "Parent and Guardian Consent Policy",
  short: "Parental consent",
  blurb: "How parents authorise their child's account, and how to withdraw.",
  audience: "Parents, guardians and schools",
  summary: [
    "Children use Recipe AI only with the permission of a parent or guardian, given through their school.",
    "You can see your child's progress, ask for a copy of their data, ask for it to be deleted, and withdraw consent at any time.",
  ],
  sections: [
    {
      id: "how", title: "1. How consent is given", blocks: [
        "Students join Recipe AI through their school. Before student accounts are created, the school obtains consent from each student's parent or guardian where the law requires it — for example under India's DPDP Act for anyone under 18, and under UAE law for children under 13 — using the school's own consent process.",
        "When a student joins a class with a class code, they must confirm that their parent or guardian has agreed, and the school's administrator must approve the account before it can be used. We record when this confirmation was given and which version of our policies it applied to.",
      ],
    },
    {
      id: "what", title: "2. What you are agreeing to", blocks: [
        "That your child's school can create a Recipe AI account for them, and that we can collect and use the information listed in our [Privacy Policy](/legal/privacy) to teach them and show their progress. This includes:",
        { list: [
          "their name, username, class and learning progress;",
          "the **Ask Rio** AI helper, which sends their questions (without their name) to our AI provider to answer them, as explained in our [AI Transparency Policy](/legal/ai).",
        ] },
      ],
    },
    {
      id: "rights", title: "3. Seeing, correcting and deleting your child's data", blocks: [
        "With a parent account linked by the school, you can see your child's lessons, scores and badges in the parent portal.",
        `To get a copy of your child's data, correct it or delete it, ask your school or email ${MAIL}. We may need to confirm that you are the child's parent or guardian. We reply within 30 days.`,
      ],
    },
    {
      id: "withdraw", title: "4. Withdrawing consent", blocks: [
        `You can withdraw consent at any time by telling your child's school or emailing ${MAIL}. We will switch off the account and, if you ask, delete your child's information. Withdrawing consent does not affect anything done before it.`,
        "If you are happy for your child to use lessons but not Ask Rio, tell the school or us and we will arrange for Ask Rio to be switched off.",
      ],
    },
  ],
};

// ── Terms and Conditions ────────────────────────────────────────────────────────

const terms: LegalDoc = {
  key: "terms",
  title: "Terms and Conditions",
  short: "Terms",
  blurb: "The rules for using Recipe AI, for students, parents, teachers and schools.",
  audience: "Everyone",
  summary: [
    `These terms are an agreement between you and ${C} about using ${LEGAL.product}. Schools also have a separate agreement with us, which takes priority where the two differ.`,
    "In short: use Rai to learn, keep your password to yourself, be kind, and remember that AI can make mistakes.",
  ],
  sections: [
    {
      id: "accept", title: "1. Accepting these terms", blocks: [
        "By signing in to Recipe AI you agree to these terms and to our [Privacy Policy](/legal/privacy). If you are under 18, your parent or guardian must agree as well, which they do through your school (see our [consent policy](/legal/consent)).",
      ],
    },
    {
      id: "use", title: "2. Acceptable use", blocks: [
        "You agree to use Recipe AI only for learning and teaching. You must not:",
        { list: [
          "share your password or use someone else's account;",
          "try to see information you are not meant to see, or break, overload or get around the security of the service;",
          "post or ask anything abusive, hateful, sexual, violent or unlawful, or bully anyone;",
          "share personal information about yourself or others with Rio;",
          "copy, sell or republish lessons or other content outside your school.",
        ] },
      ],
    },
    {
      id: "students", title: "3. Students and parents", blocks: [
        "Students should keep their login safe and tell a teacher if something looks wrong. Parents and guardians are responsible for supervising their child's use at home and can contact the school or us with any concern.",
      ],
    },
    {
      id: "schools", title: "4. Schools", blocks: [
        "Schools decide which students and staff use Recipe AI, obtain parental consent where required, keep account details up to date, remove users who leave, and make sure staff use student information only for teaching. The school's agreement with us sets out these duties in full.",
      ],
    },
    {
      id: "ai", title: "5. AI limitations", blocks: [
        "Rio and other AI features can produce wrong or incomplete answers. They are study aids, not professional or expert advice, and do not replace teachers. Check anything important with your teacher. See our [AI Transparency Policy](/legal/ai).",
      ],
    },
    {
      id: "ip", title: "6. Intellectual property", blocks: [
        `Recipe AI, Rai, Rio, the lessons, animations, experiments and other content belong to ${C} or its licensors. You may use them for learning and teaching within your school. Work that students create in the app remains theirs.`,
      ],
    },
    {
      id: "suspend", title: "7. Suspension and termination", blocks: [
        "A school or Eigenloop may suspend or close an account that breaks these terms or puts others at risk. When a school stops using Recipe AI, its accounts are closed and its data is deleted as described in our Privacy Policy.",
      ],
    },
    {
      id: "liability", title: "8. Availability and liability", blocks: [
        "We work hard to keep Recipe AI available and accurate, but we provide it \"as is\" and cannot promise it will always be error-free or uninterrupted. To the extent the law allows, our responsibility to schools is set out in the school's agreement with us. Nothing in these terms limits rights you have under consumer protection law.",
      ],
    },
    {
      id: "law", title: "9. Governing law and changes", blocks: [
        "These terms are governed by the laws of India, unless a school's agreement with us says otherwise. If we make an important change, we will tell schools before it takes effect and update the date at the top of this page.",
        `Questions: ${MAIL}.`,
      ],
    },
  ],
};

export const DOCS: LegalDoc[] = [promise, privacy, children, ai, security, consent, terms];
export const DOC_BY_KEY: Record<string, LegalDoc> = Object.fromEntries(DOCS.map((d) => [d.key, d]));
