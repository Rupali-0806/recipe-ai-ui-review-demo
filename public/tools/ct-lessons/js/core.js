/* Interactive maths video — core.
   Pure logic shared by the browser player and the Node test suite:
   scene/block constructors, answer predicates and canonical checks,
   frame-graph expansion, routing, narration helpers and graph validation. */
(function (root) {
  'use strict';
  const L = root.Lesson = root.Lesson || {};
  L.capsules = L.capsules || [];
  L.byId = L.byId || {};

  /* ---------- formatting ---------- */
  const fmt = v => {
    if (v === null || v === undefined) return '—';
    if (typeof v === 'number') return v < 0 ? '−' + Math.abs(v) : String(v);
    if (Array.isArray(v)) return v.map(fmt).join(', ');
    if (typeof v === 'object') return Object.keys(v).map(k => k + ' = ' + fmt(v[k])).join('; ');
    return String(v);
  };
  L.fmt = fmt;

  /* ---------- scene block constructors (data only) ---------- */
  const B = L.B = {
    line: (id, o = {}) => ({ kind: 'line', id, min: -5, max: 5, start: 0, orient: 'h', theme: 'line', ...o }),
    floors: (id, o = {}) => ({ kind: 'line', id, min: -3, max: 3, start: 0, orient: 'v', theme: 'floors', ...o }),
    temp: (id, o = {}) => ({ kind: 'line', id, min: -4, max: 4, start: 0, orient: 'v', theme: 'temp', unit: '°C', ...o }),
    text: (id, text, o = {}) => ({ kind: 'text', id, text, ...o }),
    cards: (id, items, o = {}) => ({ kind: 'cards', id, items, ...o }),
    counters: (id, o = {}) => ({ kind: 'counters', id, ...o }),
    tree: (id, o = {}) => ({ kind: 'tree', id, ...o }),
    ladder: (id, o = {}) => ({ kind: 'ladder', id, ...o }),
    area: (id, o = {}) => ({ kind: 'area', id, ...o }),
    truth: (id, o = {}) => ({ kind: 'truth', id, ...o }),
    sentence: (id, parts, o = {}) => ({ kind: 'sentence', id, parts, ...o }),
    links: (id, items, o = {}) => ({ kind: 'links', id, items, ...o }),
    row: (...blocks) => ({ kind: 'row', blocks }),
    col: (...blocks) => ({ kind: 'col', blocks })
  };
  L.stage = (blocks, init = '') => ({ blocks: Array.isArray(blocks) ? blocks : [blocks], init });

  /* ---------- equality and predicates ---------- */
  function norm(v) {
    if (typeof v === 'string') {
      const t = v.trim().replace(/−/g, '-');
      if (/^[+-]?\d+$/.test(t)) return Number(t);
      return v.trim();
    }
    return v;
  }
  function same(a, b) {
    a = norm(a); b = norm(b);
    if (Array.isArray(a) || Array.isArray(b)) {
      return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
    }
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      const ka = Object.keys(a), kb = Object.keys(b);
      return ka.length === kb.length && ka.every(k => same(a[k], b[k]));
    }
    return a === b;
  }
  const sortKey = v => typeof norm(v) === 'number' ? String(norm(v) + 1e6).padStart(12, '0') : 'z' + String(v);
  const sorted = arr => arr.slice().sort((x, y) => sortKey(x) < sortKey(y) ? -1 : sortKey(x) > sortKey(y) ? 1 : 0);
  const sameSet = (a, b) => Array.isArray(a) && Array.isArray(b) && same(sorted([...new Map(a.map(x => [sortKey(x), x])).values()]), sorted([...new Map(b.map(x => [sortKey(x), x])).values()])) && new Set(a.map(sortKey)).size === a.length;
  const sameMultiset = (a, b) => Array.isArray(a) && Array.isArray(b) && same(sorted(a), sorted(b));
  L.same = same; L.sameSet = sameSet; L.sameMultiset = sameMultiset;

  const tag = (fn, desc) => { fn.desc = desc; return fn; };
  const has = (a, x) => Array.isArray(a) && a.some(y => same(y, x));
  L.P = {
    eq: v => tag(a => same(a, v), 'equals ' + fmt(v)),
    set: v => tag(a => sameSet(a, v), 'is exactly {' + fmt(v) + '}'),
    has: x => tag(a => has(a, x), 'contains ' + fmt(x)),
    lacks: x => tag(a => Array.isArray(a) && !has(a, x), 'missing ' + fmt(x)),
    key: (k, v) => tag(a => !!a && same(a[k], v), k + ' = ' + fmt(v)),
    keyHas: (k, x) => tag(a => !!a && has(a[k], x), k + ' contains ' + fmt(x)),
    keyLacks: (k, x) => tag(a => !!a && Array.isArray(a[k]) && !has(a[k], x), k + ' missing ' + fmt(x)),
    and: (...ps) => tag(a => ps.every(p => p(a)), ps.map(p => p.desc).join(' and ')),
    or: (...ps) => tag(a => ps.some(p => p(a)), ps.map(p => p.desc).join(' or ')),
    not: p => tag(a => !p(a), 'not (' + p.desc + ')'),
    fn: (f, desc) => tag(f, desc)
  };

  /* ---------- arithmetic helpers ---------- */
  const isPrime = n => { n = Number(n); if (!Number.isInteger(n) || n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
  const factors = n => { const out = []; for (let d = 1; d <= n; d++) if (n % d === 0) out.push(d); return out; };
  const primeFactors = n => { const out = []; let m = n; for (let d = 2; m > 1; d++) while (m % d === 0) { out.push(d); m /= d; } return out; };
  const divisibleBy = (n, d) => n % d === 0;
  L.math = { isPrime, factors, primeFactors, divisibleBy };

  /* ---------- logic expressions (token builder; never eval) ---------- */
  function tokenizeLogic(s) {
    const out = [];
    for (const ch of String(s).replace(/\s+/g, '')) {
      if ('pqr'.includes(ch)) out.push({ t: 'var', v: ch });
      else if (ch === '∧' || ch === '&') out.push({ t: 'and' });
      else if (ch === '∨' || ch === '|') out.push({ t: 'or' });
      else if (ch === '¬' || ch === '!' || ch === '~') out.push({ t: 'not' });
      else if (ch === '(') out.push({ t: 'lp' });
      else if (ch === ')') out.push({ t: 'rp' });
      else return null;
    }
    return out;
  }
  function parseLogic(s) {
    const toks = tokenizeLogic(s); if (!toks || !toks.length) return null;
    let i = 0;
    const peek = () => toks[i];
    function expr() { let l = term(); if (!l) return null; while (peek() && peek().t === 'or') { i++; const r = term(); if (!r) return null; l = { op: 'or', a: l, b: r }; } return l; }
    function term() { let l = factor(); if (!l) return null; while (peek() && peek().t === 'and') { i++; const r = factor(); if (!r) return null; l = { op: 'and', a: l, b: r }; } return l; }
    function factor() {
      const t = peek(); if (!t) return null;
      if (t.t === 'not') { i++; const f = factor(); return f ? { op: 'not', a: f } : null; }
      if (t.t === 'var') { i++; return { op: 'var', v: t.v }; }
      if (t.t === 'lp') { i++; const e = expr(); if (!e || !peek() || peek().t !== 'rp') return null; i++; return e; }
      return null;
    }
    const ast = expr();
    return ast && i === toks.length ? ast : null;
  }
  function evalLogic(ast, env) {
    switch (ast.op) {
      case 'var': return !!env[ast.v];
      case 'not': return !evalLogic(ast.a, env);
      case 'and': return evalLogic(ast.a, env) && evalLogic(ast.b, env);
      case 'or': return evalLogic(ast.a, env) || evalLogic(ast.b, env);
    }
    return false;
  }
  const varsOf = (ast, set = new Set()) => { if (ast.op === 'var') set.add(ast.v); else { varsOf(ast.a, set); if (ast.b) varsOf(ast.b, set); } return set; };
  function logicEquivalent(a, b, vars) {
    const x = parseLogic(a), y = parseLogic(b); if (!x || !y) return false;
    for (const v of varsOf(x)) if (!vars.includes(v)) return false;
    for (let m = 0; m < 1 << vars.length; m++) {
      const env = {}; vars.forEach((v, k) => { env[v] = !!(m & 1 << k); });
      if (evalLogic(x, env) !== evalLogic(y, env)) return false;
    }
    return true;
  }
  L.logic = { parse: parseLogic, evaluate: evalLogic, equivalent: logicEquivalent, varsOf };

  /* ---------- input schema: completeness and canonical checks ---------- */
  function parseInteger(s) {
    if (typeof s === 'number') return Number.isInteger(s) ? s : null;
    if (typeof s !== 'string') return null;
    const t = s.trim().replace(/−/g, '-').replace(/^\+/, '');
    return /^-?\d+$/.test(t) ? Number(t) : null;
  }
  L.parseInteger = parseInteger;
  // Rational parsing: "3/4", "1 3/4", "0.75", "−2", "2.00". Returns {n, d, whole, frac, raw} or null.
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; };
  function parseRational(s) {
    if (typeof s === 'number') { if (!isFinite(s)) return null; const str = String(s); return parseRational(str); }
    if (typeof s !== 'string') return null;
    const t = s.trim().replace(/\u2212/g, '-').replace(/^\+/, '').replace(/\s+/g, ' ');
    let m;
    if ((m = t.match(/^(-?)(\d+) (\d+)\/(\d+)$/))) { const w = +m[2], a = +m[3], b = +m[4]; if (!b) return null; const sg = m[1] ? -1 : 1; return { n: sg * (w * b + a), d: b, whole: true, frac: true, raw: t }; }
    if ((m = t.match(/^(-?\d+)\s?\/\s?(\d+)$/))) { const b = +m[2]; if (!b) return null; return { n: +m[1], d: b, whole: false, frac: true, raw: t }; }
    if ((m = t.match(/^(-?)(\d*)\.(\d+)$/)) || (m = t.match(/^(-?)(\d+)\.?()$/))) {
      const ip = m[2] || '0', fp = m[3] || ''; const d = Math.pow(10, fp.length); const sg = m[1] ? -1 : 1;
      return { n: sg * (Number(ip) * d + Number(fp || 0)), d, whole: false, frac: false, raw: t, decimals: fp.length };
    }
    return null;
  }
  const ratEq = (a, b) => !!a && !!b && a.n * b.d === b.n * a.d;
  const ratVal = r => r.n / r.d;
  const simplest = r => gcd(r.n, r.d) === 1;
  L.rational = { parse: parseRational, eq: ratEq, value: ratVal, simplest, gcd };
  const fieldParse = (f, v) => f.kind ? parseRational(v) : parseInteger(v);
  function fieldOk(f, p, acc) {
    if (!f.kind) return p === acc;
    const a = parseRational(acc); if (!p || !ratEq(p, a)) return false;
    if (f.simplest && p.frac && gcd(p.n, p.d) !== 1) return false;
    if (f.mixed && Math.abs(p.n) > p.d && !p.whole) return false;
    if (f.fraction && !p.frac) return false;
    return true;
  }
  L.fieldOk = fieldOk;
  const optValue = o => Array.isArray(o) ? o[0] : o;

  // Returns null when complete, or a short neutral message when not.
  function incomplete(spec, p) {
    switch (spec.type) {
      case 'single': return p === undefined || p === null || p === '' ? 'Choose one answer.' : null;
      case 'set': return Array.isArray(p) && p.length ? null : 'Select at least one, then press Check.';
      case 'multiset': return Array.isArray(p) && p.length ? null : 'Add at least one factor, then press Check.';
      case 'map': return p && spec.keys.every(k => p[optValue(k)] !== undefined) ? null : 'Choose an answer for every item, then press Check.';
      case 'pair': return Array.isArray(p) && p.length === spec.fields.length && p.every(x => x !== undefined && x !== null) ? null : 'Complete every part, then press Check.';
      case 'numbers': return p && spec.fields.every(f => fieldParse(f, p[f.key]) !== null) ? null : (spec.fields.some(f => f.kind) ? 'Enter a number in every box (fractions like 3/4 are fine), then press Check.' : 'Enter a whole number in every box, then press Check.');
      case 'scene': return spec.complete ? spec.complete(p) : (p === undefined || p === null || (Array.isArray(p) && !p.length) || (typeof p === 'object' && !Array.isArray(p) && !Object.keys(p).length) ? (spec.prompt || 'Use the objects in the scene first, then press Check.') : null);
      case 'steps': return Array.isArray(p) && p.length === spec.stages.length ? null : 'Choose an operation for every step, then press Check.';
      case 'expr': return typeof p === 'string' && parseLogic(p) ? null : 'Finish building a complete expression, then press Check.';
      case 'tree': return (Array.isArray(p) && p.length) || (p && Array.isArray(p.leaves) && p.leaves.length) ? null : 'Split the number at least once, then press Check.';
      case 'ladder': return Array.isArray(p) && p.length ? null : 'Divide at least once, then press Check.';
      case 'form': {
        if (!p) return 'Complete every part, then press Check.';
        for (const part of spec.parts) { const m = incomplete(part, p[part.key]); if (m) return m; }
        return null;
      }
    }
    return null;
  }
  function normalizePayload(spec, p) {
    switch (spec.type) {
      case 'single': return norm(p);
      case 'set': case 'multiset': case 'ladder': return (p || []).map(norm);
      case 'pair': return (p || []).map(norm);
      case 'numbers': { const o = {}; spec.fields.forEach(f => { o[f.key] = fieldParse(f, p[f.key]); }); return o; }
      case 'map': { const o = {}; Object.keys(p || {}).forEach(k => { o[k] = norm(p[k]); }); return o; }
      case 'expr': return String(p).replace(/\s+/g, '');
      case 'tree': return Array.isArray(p) ? { leaves: p.map(norm), splits: [] } : { leaves: p.leaves.map(norm), splits: p.splits || [] };
      case 'form': { const o = {}; spec.parts.forEach(part => { o[part.key] = normalizePayload(part, p[part.key]); }); return o; }
    }
    return p;
  }
  function matches(spec, p, accept) {
    if (spec.check) return !!spec.check(p, accept);
    switch (spec.type) {
      case 'single': return same(p, accept);
      case 'set': return sameSet(p, accept);
      case 'multiset': return sameMultiset(p, accept);
      case 'map': return !!p && Object.keys(accept).every(k => same(p[k], accept[k])) && Object.keys(p).length === Object.keys(accept).length;
      case 'pair': case 'ladder': return same(p, accept);
      case 'numbers': return !!p && spec.fields.every(f => accept[f.key] === undefined || fieldOk(f, p[f.key], accept[f.key]));
      case 'scene': case 'steps': return same(p, accept);
      case 'expr': return logicEquivalent(p, accept, spec.vars);
      case 'tree': return !!p && p.leaves.every(isPrime) && sameMultiset(p.leaves, accept);
      case 'form': return !!p && spec.parts.every(part => matches(part, p[part.key], accept[part.key]));
    }
    return false;
  }
  L.check = { incomplete, normalize: normalizePayload, matches };

  function formatAnswer(spec, p) {
    if (p === null || p === undefined) return 'Help';
    if (spec.format && spec.type !== 'scene') return spec.format(p);
    switch (spec.type) {
      case 'single': { const o = (spec.options || []).find(o => same(optValue(o), p)); return o && Array.isArray(o) ? o[1] : fmt(p); }
      case 'set': return '{' + sorted(p).map(v => { const o = (spec.options || []).find(o => same(optValue(o), v)); return o && Array.isArray(o) ? o[1] : fmt(v); }).join(', ') + '}';
      case 'multiset': case 'ladder': return p.map(fmt).join(spec.type === 'ladder' ? ', ' : ' × ');
      case 'pair': return p.map((v, i) => { const f = spec.fields[i]; const o = (f.options || []).find(o => same(optValue(o), v)); return o && Array.isArray(o) ? o[1] : fmt(v); }).join(' · ');
      case 'map': return Object.keys(p).map(k => k + ' → ' + fmt(p[k])).join('; ');
      case 'numbers': return spec.fields.map(f => (f.label ? f.label + ' ' : '') + (p[f.key] && typeof p[f.key] === 'object' ? p[f.key].raw : fmt(p[f.key])) + (f.unit ? ' ' + f.unit : '')).join('; ');
      case 'scene': return spec.format ? spec.format(p) : fmt(p);
      case 'steps': return p.map((id, i) => { const o = spec.stages[i].options.find(o => o[0] === id); return o ? o[1] : id; }).join(' → ');
      case 'expr': return String(p).replace(/([∧∨])/g, ' $1 ');
      case 'tree': return p.leaves.map(fmt).join(' × ');
      case 'form': return spec.parts.map(part => formatAnswer(part, p[part.key])).join(' | ');
    }
    return fmt(p);
  }
  L.formatAnswer = formatAnswer;

  /* ---------- narration helpers ---------- */
  // Sentence ends at . ! ? (plus closing quotes) followed by whitespace and a capital, digit or symbol.
  function splitSentences(text) {
    const out = []; let start = 0; const n = text.length;
    const push = (a, b) => { const raw = text.slice(a, b); const lead = raw.length - raw.trimStart().length; const t = raw.trim(); if (t) out.push({ text: t, start: a + lead, end: a + lead + t.length }); };
    for (let i = 0; i < n; i++) {
      if (!'.!?'.includes(text[i])) continue;
      let j = i + 1; while (j < n && '"”’)'.includes(text[j])) j++;
      if (j >= n) break;
      if (!/\s/.test(text[j])) continue;
      let k = j; while (k < n && /\s/.test(text[k])) k++;
      if (k < n && /[A-Z“"0-9−¬(]/.test(text[k])) { push(start, j); start = k; i = k - 1; }
    }
    push(start, n);
    return out;
  }
  const ORD = { 2: ['half', 'halves'], 3: ['third'], 4: ['quarter'], 5: ['fifth'], 6: ['sixth'], 7: ['seventh'], 8: ['eighth'], 9: ['ninth'], 10: ['tenth'], 11: ['eleventh'], 12: ['twelfth'], 13: ['thirteenth'], 14: ['fourteenth'], 15: ['fifteenth'], 16: ['sixteenth'], 18: ['eighteenth'], 20: ['twentieth'], 24: ['twenty-fourth'], 25: ['twenty-fifth'], 30: ['thirtieth'], 36: ['thirty-sixth'], 40: ['fortieth'], 50: ['fiftieth'], 100: ['hundredth'], 1000: ['thousandth'] };
  function fracWords(n, d) {
    if (d === 1) return String(n);
    const o = ORD[d]; const sing = o ? o[0] : d + 'th', plur = o ? (o[1] || o[0] + 's') : d + 'ths';
    return `${n === 1 ? 'one' : n} ${n === 1 ? sing : plur}`;
  }
  function speakable(s) {
    return (' ' + String(s) + ' ')
      .replace(/(?:₹|Rs\.?)\s?(\d+(?:\.\d+)?)/g, '$1 rupees')
      .replace(/(\d)\s?°(?!C)/g, '$1 degrees')
      .replace(/(\d+) (\d+)\/(\d+)/g, (m, w, n, d) => `${w} and ${fracWords(+n, +d)}`)
      .replace(/(^|[^\d.])(\d+)\/(\d+)(?!\d|\.\d)/g, (m, pre, n, d) => pre + fracWords(+n, +d))
      .replace(/\//g, ' over ')
      .replace(/\s<\s/g, ' is less than ').replace(/\s>\s/g, ' is greater than ').replace(/\s≠\s/g, ' is not equal to ')
      .replace(/(\d)\s?°C/g, '$1 degrees Celsius')
      .replace(/(\d)\s?m²/g, '$1 square metres')
      .replace(/([0-9a-z])²/g, '$1 squared').replace(/([0-9a-z])³/g, '$1 cubed')
      .replace(/½|\b1\/2\b/g, 'one half')
      .replace(/\(\s*([−-]\d+)\s*\)/g, ' $1 ')
      .replace(/\(/g, ' open bracket ').replace(/\)/g, ' close bracket ')
      .replace(/¬\s?/g, ' not ')
      .replace(/∧/g, ' and ').replace(/∨/g, ' or ')
      .replace(/×/g, ' times ').replace(/÷/g, ' divided by ')
      .replace(/(^|[\s(=,:;→{[])[−-](\d)/g, '$1negative $2')
      .replace(/(^|[\s(=,:;→{[])\+(\d)/g, '$1positive $2')
      .replace(/\s[−-]\s/g, ' minus ')
      .replace(/\s\+\s/g, ' plus ')
      .replace(/\s=\s/g, ' equals ')
      .replace(/\s?→\s?/g, ', then ')
      .replace(/[(){}[\]]/g, ' ')
      // The voice cannot say a bare lowercase "x" ("Let x be…" comes out silent), reads a variable "a" as the
      // article "uh", and skips % and the dash: spell them out so every symbol is spoken and every clause paused.
      // American spellings and names the voice knows (captions keep the lesson's own spelling).
      .replace(/\b(\w*)metre(s?)\b/gi, '$1meter$2').replace(/\blitre(s?)\b/gi, 'liter$1')
      .replace(/\bcolour/gi, 'color').replace(/\blabelled\b/gi, 'labeled').replace(/\borganise/gi, 'organize')
      .replace(/\bfavourite/gi, 'favorite').replace(/\bfavourable\b/gi, 'favorable').replace(/\bRio\b/g, 'Ree-oh')
      .replace(/(\d)x\b/g, '$1 ex').replace(/\bx\b/g, 'ex')
      .replace(/\ba(?=,\s[b-z]\b)/g, 'eh')
      .replace(/(\d)\s?%/g, '$1 percent').replace(/%/g, ' percent')
      .replace(/_{2,}/g, ' blank ')
      .replace(/\s?[—–]\s?/g, ', ').replace(/\s?·\s?/g, ', ')
      .replace(/[“”"]/g, '')
      .replace(/\s+([,.;:!?])/g, '$1')
      .replace(/\s{2,}/g, ' ').trim();
  }
  L.splitSentences = splitSentences;
  L.speakable = s => speakable(s);

  /* ---------- action strings ---------- */
  function parseActions(str) {
    if (!str) return [];
    if (Array.isArray(str)) return str.flatMap(parseActions);
    const out = [];
    for (const part of String(str).split(';')) {
      const toks = []; const re = /"([^"]*)"|(\S+)/g; let m;
      while ((m = re.exec(part))) toks.push(m[1] !== undefined ? m[1] : m[2]);
      if (toks.length) out.push(toks);
    }
    return out;
  }
  L.parseActions = parseActions;

  // Locate each cue phrase in the narration, searching forward from the previous cue.
  function resolveCues(text, cues) {
    const res = [], errors = []; let from = 0; const low = text.toLowerCase();
    for (const c of cues || []) {
      const [at, ...acts] = c; let pos;
      if (at === '^' || at === 0) pos = 0;
      else if (at === '$') pos = text.length;
      else { pos = low.indexOf(String(at).toLowerCase(), from); if (pos < 0) { errors.push('cue phrase not found: "' + at + '"'); pos = text.length; } else from = pos; }
      res.push({ pos, actions: acts.join(';') });
    }
    return { cues: res, errors };
  }
  L.resolveCues = resolveCues;

  /* ---------- frame graph expansion ---------- */
  const GLOBAL_W0 = 'Let’s check the starting information and follow the steps.';
  const GLOBAL_H = 'Let’s take the next step together.';
  const APP_H = 'We will follow the information one step at a time.';
  const APP_C = 'Let’s verify that result.';
  L.scripts = { GLOBAL_W0, GLOBAL_H, APP_H, APP_C };
  const pad = n => String(n).padStart(2, '0');
  const cueActions = cues => (cues || []).map(c => c.slice(1).join(';')).filter(Boolean).join(';');
  const joinInit = (...parts) => parts.filter(Boolean).join(';');
  const watchThis = s => 'Watch this. ' + String(s).replace(/^(Yes|Exactly|That’s it|Correct)[.,!]\s*/i, '');

  function build(cap) {
    const P = cap.prefix, frames = {}, order = [], chapters = [];
    const add = f => {
      if (frames[f.id]) throw new Error('Duplicate frame id ' + f.id);
      f.capsule = cap.id; f.persistentObjectIds = (f.stage && f.stage.blocks ? collectIds(f.stage.blocks) : []);
      frames[f.id] = f; order.push(f.id); return f;
    };
    const gid = i => `${P}-${pad(i + 1)}`;
    const appId = i => `${P}-A${i + 1}`;
    const appStart = i => { const a = cap.apps[i]; return a.instances ? `${appId(i)}-${a.instances[0].key}-T` : `${appId(i)}-T`; };
    const afterGroup = i => i + 1 < cap.groups.length ? gid(i + 1) + '-T' : appStart(0);
    const afterApp = i => i + 1 < cap.apps.length ? appStart(i + 1) : `${P}-RECAP`;

    add({ id: `${P}-ENTRY`, type: 'ENTRY', title: cap.title, kicker: `GRADE ${cap.grade} · ${cap.unit.toUpperCase()}`, say: cap.entry.say, stage: cap.entry.stage, cues: cap.entry.cues || [], next: gid(0) + '-T', learningGoal: cap.entry.say });

    cap.groups.forEach((g, i) => {
      const base = gid(i);
      chapters.push({ id: base, label: pad(i + 1), title: g.title, start: base + '-T', kind: 'group' });
      const common = { group: base, chapter: base, groupTitle: g.title, learningGoal: g.goal || g.title };
      const I = g.I, ds = g.D;
      const dIds = ds.length === 1 ? [base + '-D'] : ds.map((_, k) => `${base}-D.${pad(k + 1)}`);
      const solveInit = cueActions(I.solve);
      const hintInit = cueActions(I.hint.cues);
      const iInit = I.stage.init || '';
      add({ ...common, id: base + '-T', type: 'T', title: g.title, say: g.T.say, stage: g.T.stage, cues: g.T.cues || [], next: dIds[0], hold: 900, mandatory: true });
      ds.forEach((d, k) => add({ ...common, id: dIds[k], type: 'D', title: d.title || g.title, say: d.say, stage: d.stage, cues: d.cues || [], next: k < ds.length - 1 ? dIds[k + 1] : base + '-I', hold: 900, mandatory: true }));
      const wRules = (I.W || []).map((w, k) => ({ key: w.id || 'W' + (k + 1), when: w.when, to: `${base}-${w.id || 'W' + (k + 1)}`, desc: w.when.desc || String(w.when) }));
      add({ ...common, id: base + '-I', type: 'I', title: g.title, say: I.say, stage: I.stage, cues: I.cues || [], input: I.input, accept: I.accept, rules: wRules, onCorrect: base + '-C', onOther: base + '-W0', onHelp: base + '-H', onNoResponse: base + '-I', retryBudget: 1, helpFrame: base + '-H' });
      add({ ...common, id: base + '-C', type: 'C', title: g.title, say: I.C, stage: I.stage, cues: I.solve || [], showAnswer: true, next: base + '-J' });
      (I.W || []).forEach((w, k) => add({ ...common, id: `${base}-${w.id || 'W' + (k + 1)}`, type: w.id || 'W' + (k + 1), title: g.title, say: w.say, stage: I.stage, cues: w.cues || [], showAnswer: true, predicate: wRules[k].desc, next: base + '-R' }));
      add({ ...common, id: base + '-W0', type: 'W0', title: g.title, say: GLOBAL_W0 + ' ' + (I.hint.say || ''), hint: I.hint.text, stage: I.stage, cues: [['^', I.highlightStart || ''], ...(I.hint.cues || [])], showAnswer: true, next: base + '-R' });
      add({ ...common, id: base + '-H', type: 'H', title: g.title, say: GLOBAL_H + ' ' + (I.hint.say || ''), hint: I.hint.text, stage: I.stage, cues: I.hint.cues || [], next: base + '-R' });
      add({ ...common, id: base + '-R', type: 'R', title: g.title, say: I.say, hint: I.hint.text, stage: { ...I.stage, init: joinInit(iInit, hintInit) }, cues: [], input: I.input, accept: I.accept, rules: [], onCorrect: base + '-C', onOther: base + '-M', onHelp: base + '-M', onNoResponse: base + '-R', retryBudget: 0 });
      add({ ...common, id: base + '-M', type: 'M', title: g.title, say: watchThis(I.C), stage: I.stage, cues: I.solve || [], next: base + '-J' });
      add({ ...common, id: base + '-J', type: 'J', title: g.title, say: g.J || g.T.say, definition: g.def || g.T.say, stage: { ...I.stage, init: joinInit(iInit, solveInit) }, cues: [], next: afterGroup(i), hold: 2200, mandatory: true });
    });

    cap.apps.forEach((a, i) => {
      const id0 = appId(i);
      chapters.push({ id: id0, label: 'A' + (i + 1), title: a.title, start: appStart(i), kind: 'app' });
      const instances = a.instances ? a.instances.map(x => ({ ...a, ...x, key: x.key })) : [a];
      instances.forEach((x, k) => {
        const base = a.instances ? `${id0}-${x.key}` : id0;
        const next = k < instances.length - 1 ? `${id0}-${instances[k + 1].key}-T` : afterApp(i);
        const common = { group: id0, chapter: id0, groupTitle: a.title, learningGoal: a.goal || a.title, problem: a.problem, app: true };
        const frozen = joinInit(x.T.stage.init, cueActions(x.T.cues));
        const iStage = { ...x.T.stage, init: frozen };
        const solveInit = cueActions(x.solve.cues);
        add({ ...common, id: base + '-T', type: 'T', title: x.title + (x.subtitle ? ' · ' + x.subtitle : ''), say: x.T.say, stage: x.T.stage, cues: x.T.cues || [], next: base + '-I', hold: 900 });
        add({ ...common, id: base + '-I', type: 'I', title: x.title + (x.subtitle ? ' · ' + x.subtitle : ''), say: x.I.say, stage: iStage, cues: [], input: x.I.input, accept: x.I.accept, rules: [], onCorrect: base + '-C', onOther: base + '-W', onHelp: base + '-H', onNoResponse: base + '-I', retryBudget: 1, helpFrame: base + '-H' });
        add({ ...common, id: base + '-C', type: 'C', title: x.title, say: APP_C + ' ' + x.solve.say, stage: iStage, cues: x.solve.cues || [], showAnswer: true, next: base + '-J' });
        add({ ...common, id: base + '-W', type: 'W', title: x.title, say: x.W.say, variants: x.W.variants || [], stage: iStage, cues: x.W.cues || [], showAnswer: true, next: base + '-R' });
        add({ ...common, id: base + '-H', type: 'H', title: x.title, say: APP_H + ' ' + x.H.say, stage: x.H.stage || x.T.stage, cues: x.H.cues || [], next: base + '-R' });
        add({ ...common, id: base + '-R', type: 'R', title: x.title, say: x.I.say, hint: x.hint, stage: iStage, cues: [], input: x.I.input, accept: x.I.accept, rules: [], onCorrect: base + '-C', onOther: base + '-M', onHelp: base + '-M', onNoResponse: base + '-R', retryBudget: 0 });
        add({ ...common, id: base + '-M', type: 'M', title: x.title, say: watchThis(x.solve.say), stage: iStage, cues: x.solve.cues || [], next: base + '-J' });
        add({ ...common, id: base + '-J', type: 'J', title: x.title, say: x.J.say, definition: x.J.text, stage: { ...iStage, init: joinInit(frozen, solveInit) }, cues: [], next, hold: 2400, mandatory: true });
      });
    });

    chapters.push({ id: `${P}-RECAP`, label: 'R', title: 'Recap', start: `${P}-RECAP`, kind: 'recap' });
    add({ id: `${P}-RECAP`, type: 'RECAP', chapter: `${P}-RECAP`, title: 'Look how far you’ve come', say: cap.recap.say, stage: cap.recap.stage, cues: cap.recap.cues || [], next: `${P}-END`, hold: 3000, mandatory: true });
    add({ id: `${P}-END`, type: 'END', chapter: `${P}-RECAP`, title: 'Capsule complete', say: '', stage: cap.recap.endStage || { blocks: [] }, cues: [] });

    order.forEach((id, n) => { frames[id].index = n; frames[id].replaySnapshot = { stage: frames[id].stage, init: (frames[id].stage || {}).init || '' }; });
    return { cap, frames, order, start: `${P}-ENTRY`, end: `${P}-END`, chapters };
  }
  function collectIds(blocks, out = []) {
    for (const b of blocks || []) { if (b.id) out.push(b.id); if (b.blocks) collectIds(b.blocks, out); }
    return out;
  }
  L.build = build;

  /* ---------- routing ---------- */
  function route(frame, payload) {
    if (!frame.input) return { to: frame.next, key: 'next' };
    if (payload === null) return { to: frame.onHelp, key: 'help' };
    const p = normalizePayload(frame.input, payload);
    if (matches(frame.input, p, frame.accept)) return { to: frame.onCorrect, key: 'correct', payload: p };
    for (const r of frame.rules || []) if (r.when(p)) return { to: r.to, key: r.key, payload: p };
    return { to: frame.onOther, key: 'other', payload: p };
  }
  L.route = route;
  L.pickVariant = (frame, payload) => {
    for (const v of frame.variants || []) if (payload !== null && payload !== undefined && v.when(payload)) return v;
    return null;
  };

  /* ---------- graph analysis ---------- */
  function edgesOf(f) {
    const e = [];
    if (f.input) {
      e.push([f.onCorrect, 'correct']);
      (f.rules || []).forEach(r => e.push([r.to, r.key]));
      e.push([f.onOther, 'other']); e.push([f.onHelp, 'help']);
    } else if (f.next) e.push([f.next, 'next']);
    const seen = new Set(); return e.filter(([to]) => { if (seen.has(to)) return false; seen.add(to); return true; });
  }
  L.edgesOf = edgesOf;
  const templateId = id => id.replace(/-D\.\d+$/, '-D').replace(/-(A\d+)-L\d+-/, '-$1-');
  function analyse(graph) {
    const errors = [], { frames, order, start, end } = graph;
    let edgeCount = 0;
    const tFrames = new Set(), tEdges = new Set();
    for (const id of order) {
      const f = frames[id]; tFrames.add(templateId(id));
      for (const [to, label] of edgesOf(f)) {
        edgeCount++;
        if (!frames[to]) errors.push(`${id} → unresolved destination ${to} (${label})`);
        // Deterministic expansions (D.01→D.02, label-loop J→next label T) are internal to one template frame.
        const li = id.match(/-(A\d+)-(L\d+)-/), lt = to.match(/-(A\d+)-(L\d+)-/);
        const loopInternal = li && lt && li[1] === lt[1] && li[2] !== lt[2];
        if (templateId(id) !== templateId(to) && !loopInternal) tEdges.add(templateId(id) + '>' + templateId(to));
      }
      if (f.type !== 'END' && !edgesOf(f).length) errors.push(`${id} has no exit`);
    }
    // Reachability from ENTRY
    const seen = new Set([start]), stack = [start];
    while (stack.length) { const id = stack.pop(); for (const [to] of edgesOf(frames[id] || {})) if (frames[to] && !seen.has(to)) { seen.add(to); stack.push(to); } }
    order.forEach(id => { if (!seen.has(id)) errors.push(`${id} unreachable from ${start}`); });
    // Cycle check (the specification graph is acyclic: retries cannot loop)
    const state = {}; let cycle = null;
    const dfs = id => { state[id] = 1; for (const [to] of edgesOf(frames[id])) { if (!frames[to]) continue; if (state[to] === 1) { cycle = cycle || id + ' → ' + to; } else if (!state[to]) dfs(to); } state[id] = 2; };
    dfs(start); if (cycle) errors.push('Cycle detected: ' + cycle);
    // Every frame reaches END
    const rev = {}; order.forEach(id => edgesOf(frames[id]).forEach(([to]) => { (rev[to] = rev[to] || []).push(id); }));
    const toEnd = new Set([end]), st2 = [end];
    while (st2.length) { const id = st2.pop(); for (const p of rev[id] || []) if (!toEnd.has(p)) { toEnd.add(p); st2.push(p); } }
    order.forEach(id => { if (!toEnd.has(id)) errors.push(`${id} cannot reach ${end}`); });
    return { frames: order.length, edges: edgeCount, templateFrames: tFrames.size, templateEdges: tEdges.size, errors };
  }
  L.analyse = analyse;
  L.templateId = templateId;

  /* ---------- registry ---------- */
  L.capsule = def => {
    if (L.byId[def.id]) return L.byId[def.id];
    def.prefix = def.prefix || def.id.replace('.', '-').replace(/^G/, 'G');
    L.capsules.push(def); L.byId[def.id] = def; return def;
  };
  L.graph = id => { const c = L.byId[id]; if (!c) return null; c._graph = c._graph || build(c); return c._graph; };

  if (typeof module !== 'undefined') module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
