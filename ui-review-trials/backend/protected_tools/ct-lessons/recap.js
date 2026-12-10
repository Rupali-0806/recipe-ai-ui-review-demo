/* Recap + closure data for every lesson (legacy and F-format).
   Builds a tidy "What you learned" summary from data each lesson already has, and turns the
   RECAP / F07 frame's stage into a single recap card (block kind "recapcard", rendered below).
   - Legacy lessons: the recap's links rows, grouped in the order the narration highlights them.
   - F-format lessons: the F07 links rows, then the F07 spoken summary, the rest of the formal
     definition (F02 big idea) and the lesson goal, de-duplicated.
   Existing cues keep working: every takeaway part keeps the block id the cues highlight ("hl RL.0",
   "hl R.2", "hl w", "hl E"), and parts no cue reaches are lit in sequence when the narration ends. */
(function (root) {
  'use strict';
  const L = root.Lesson;
  const MAX = 110, BIG_MAX = 180, MIN_ITEMS = 3, MAX_ITEMS = 5;
  const DANGLING = /^(It|Its|They|Them|This|These|Those|That)\b/; // needs the sentence before it
  const SPOKEN_ONLY = /^(Great work|Well done|Let[’']s (remember|recap)|You did|Excellent)\b/; // Rio's lead-in / sign-off: said aloud, not a takeaway

  /* ---------- text helpers ---------- */
  const clean = s => String(s || '').replace(/<br\s*\/?>/gi, ' · ').replace(/\s+/g, ' ').trim();
  const plain = s => clean(s).replace(/\{[\w.-]+\|([^}]*)\}/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[\[([^\]/]+)\/([^\]]+)\]\]/g, '$1/$2');
  const sentences = s => L.splitSentences(clean(s)).map(x => x.text);
  const upper1 = s => s.charAt(0).toUpperCase() + s.slice(1);
  const endDot = s => /[.!?…:]$/.test(s) ? s : s + '.';
  const STOP = new Set('that this with from into have them they their there when what which your more than only also each same then over just like does make made will were been being about keep'.split(' '));
  const words = s => new Set(plain(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 3 && !STOP.has(w)));
  // Two lines say the same thing when they share most of their content words.
  function similar(a, b) {
    const A = words(a), B = words(b); if (!A.size || !B.size) return plain(a).toLowerCase() === plain(b).toLowerCase();
    let n = 0; A.forEach(w => { if (B.has(w)) n++; });
    return n / Math.max(A.size, B.size) >= 0.6;
  }
  // A sentence too long for one line is split at its semicolons into separate, complete clauses.
  const lines = s => (Array.isArray(s) ? s : sentences(s)).flatMap(x => plain(x).length <= MAX ? [x] : x.split(/;\s+/).map(c => upper1(endDot(c.trim()))));
  // "We will compare fractions fairly …" / "In this lesson, we will …" → "You can now compare fractions fairly …"
  function canNow(goal) {
    let s = clean(goal).replace(/^In this lesson,\s*/i, '').replace(/^we will\s+/i, '').replace(/^learn (how )?to\s+/i, '');
    if (!s || s === clean(goal)) return '';
    s = s.replace(/\bourselves\b/g, 'yourself').replace(/\bus\b/g, 'you').replace(/\bour\b/g, 'your');
    return endDot('You can now ' + s.charAt(0).toLowerCase() + s.slice(1));
  }

  const walk = (blocks, out = []) => { for (const b of blocks || []) { if (b.blocks) walk(b.blocks, out); else out.push(b); } return out; };
  const cueHl = cues => {
    const ids = [];
    (cues || []).forEach(([, ...acts]) => L.parseActions(acts.join(';')).forEach(a => { if (a[0] === 'hl') ids.push(...a.slice(1)); }));
    return ids;
  };

  /* ---------- extractor ---------- */
  // Returns { big, items: [{ parts: [{ id, text }], jump }], example: { id, text } | null, canNow }
  function recapOf(cap) {
    const isF = cap.format === 'F';
    const rec = isF ? cap.F07 : cap.recap;
    const blocks = walk(rec && rec.stage && rec.stage.blocks);
    const linkBlocks = blocks.filter(b => b.kind === 'links');
    const items = [];
    let big, example = null, n = 0;
    const tid = () => 'TK.' + (n++);

    if (isF) {
      // The big idea is the F02 definition: as many of its opening sentences as fit a short callout
      // (later sentences often lean on the first: "Changing the opening … does."). The rest become takeaways.
      const formal = sentences(cap.formal || (cap.F02 && cap.F02.say) || '');
      let k = 1; while (k < formal.length && plain(formal.slice(0, k + 1).join(' ')).length <= BIG_MAX) k++;
      big = formal.slice(0, k).join(' ') || cap.goal || cap.title;
      const formalRest = formal.slice(k).flatMap(lines).filter(x => !DANGLING.test(x));
      const accept = (text, extra = {}) => {
        const p = plain(text);
        if (!p || p.length > MAX) return false;
        if (extra.src !== 'link' && ((extra.src !== 'goal' && similar(text, big)) || items.some(it => it.parts.some(x => similar(x.text, text))))) return false;
        items.push({ parts: [{ id: extra.id || tid(), text: endDot(clean(text)) }], jump: extra.jump || null, src: extra.src });
        return true;
      };
      // 1. the authored recap rows (the narration highlights these by id)
      linkBlocks.forEach(b => b.items.forEach(([text, jump], i) => {
        accept(text, { id: `${b.id}.${i}`, jump, src: 'link' });
      }));
      // 2. the spoken F07 summary, 3. the rest of the formal definition, 4. the lesson goal
      lines(rec.say).filter(s => !SPOKEN_ONLY.test(s)).forEach(s => accept(s, { src: 'say' }));
      formalRest.forEach(s => items.length < MAX_ITEMS && accept(s, { jump: `${cap.id}-F02`, src: 'formal' }));
      if (items.length < MIN_ITEMS) lines(cap.F05 && cap.F05.say).forEach(s => items.length < MAX_ITEMS && accept(s, { src: 'F05' }));
      if (items.length < MIN_ITEMS) accept(canNow(cap.goal), { src: 'goal' });
      const eq = blocks.find(b => b.kind === 'text' && /\beq\b|\bdef\b/.test(b.cls || ''));
      if (eq) example = { id: eq.id, text: clean(eq.text), label: 'Example' };
    } else {
      big = endDot(clean(cap.summary || cap.title));
      const lb = linkBlocks[0];
      if (lb) {
        // Group the rows the way the narration highlights them, so each takeaway lights up once.
        const groups = [], seen = new Set(), pre = lb.id + '.';
        (rec.cues || []).forEach(([, ...acts]) => {
          const idx = cueHl([[0, ...acts]]).filter(id => id.startsWith(pre)).map(id => Number(id.slice(pre.length))).filter(i => lb.items[i] && !seen.has(i));
          if (idx.length) { idx.forEach(i => seen.add(i)); groups.push(idx); }
        });
        lb.items.forEach((_, i) => { if (!seen.has(i)) groups.push([i]); });
        const len = g => g.reduce((t, i) => t + plain(lb.items[i][0]).length + 1, 0);
        // Merge the shortest neighbouring pair until there are at most five takeaways.
        while (groups.length > MAX_ITEMS) {
          let best = -1, bl = Infinity;
          for (let k = 0; k + 1 < groups.length; k++) { const l = len(groups[k]) + len(groups[k + 1]); if (l < bl) { bl = l; best = k; } }
          groups.splice(best, 2, groups[best].concat(groups[best + 1]));
        }
        groups.forEach(g => items.push({ parts: g.map(i => ({ id: `${lb.id}.${i}`, text: endDot(clean(lb.items[i][0])) })), jump: lb.items[g[0]][1], src: 'link' }));
      }
      if (items.length < MIN_ITEMS) sentences(rec.say).filter(s => !SPOKEN_ONLY.test(s)).forEach(s => { if (items.length < MIN_ITEMS && plain(s).length <= MAX && !items.some(it => it.parts.some(x => similar(x.text, s)))) items.push({ parts: [{ id: tid(), text: s }], jump: null, src: 'say' }); });
      const w = blocks.find(b => b.kind === 'text' && /^Worked example:/i.test(b.text));
      if (w) example = { id: w.id, text: clean(w.text.replace(/^Worked example:\s*(<br\s*\/?>)?\s*/i, '')), label: 'Worked example' };
    }
    const entryLast = !isF && cap.entry ? sentences(cap.entry.say).slice(-1)[0] : '';
    return { big: endDot(clean(big)), items: items.slice(0, MAX_ITEMS), example, canNow: canNow(isF ? cap.goal : entryLast) || '' };
  }
  L.recapOf = recapOf;
  L.recapText = it => it.parts.map(p => plain(p.text)).join(' ');

  /* ---------- turn the recap frame into the recap card ---------- */
  function decorate(g) {
    if (!g || g._recapCard) return g;
    g._recapCard = true;
    const f = Object.values(g.frames).find(x => x.type === 'RECAP');
    if (!f) return g;
    const r = recapOf(g.cap);
    g.recap = r;
    f.recap = r;
    f.title = 'What you learned';
    f.kicker = 'YOUR RECAP';
    f.stage = { blocks: [{ kind: 'recapcard', id: 'RC', recap: r }], init: '' };
    // Highlight cues: keep the authored ones, light the spoken-summary row as narration starts,
    // and light anything the narration never reaches, one by one, when it ends.
    const cues = (f.cues || []).slice();
    const lit = new Set(cueHl(cues));
    const sayIds = r.items.filter(it => it.src === 'say').map(it => it.parts[0].id);
    if (sayIds.length) { cues.unshift(['^', 'hl ' + sayIds[0]]); lit.add(sayIds[0]); }
    const rest = r.items.flatMap(it => it.parts.map(p => p.id)).filter(id => !lit.has(id));
    if (r.example && !lit.has(r.example.id) && !cueHl(cues).includes('w')) rest.push(r.example.id);
    if (rest.length) cues.push(['$', rest.map(id => 'hl ' + id).join('; wait 380; ')]);
    f.cues = cues;
    f.pauseAfter = true; // a recap is for reading: wait for "Continue" instead of moving on by itself
    f.hold = 900;
    f.persistentObjectIds = ['RC'];
    f.replaySnapshot = { stage: f.stage, init: '' };
    return g;
  }
  L.decorateRecap = decorate;
  const baseGraph = L.graph;
  L.graph = id => decorate(baseGraph(id));

  /* ---------- scene block (browser only) ---------- */
  if (typeof window === 'undefined' || typeof document === 'undefined') { if (typeof module !== 'undefined') module.exports = L; return; }
  const KINDS = window.SceneKinds = window.SceneKinds || {};
  KINDS.recapcard = function (def, scene) {
    const { markup, esc } = window.SceneUtil, r = def.recap;
    const el = document.createElement('div');
    el.className = 'blk recap-card'; el.dataset.id = def.id;
    el.innerHTML = `
      <div class="rc-big"><span class="rc-k">The big idea</span><p>${markup(r.big)}</p></div>
      <ol class="rc-list">${r.items.map((it, i) => `<li class="rc-item" style="--i:${i}">
        <span class="rc-n" aria-hidden="true">${i + 1}</span>
        <span class="rc-t">${it.parts.map(p => `<span class="rc-part" data-id="${esc(p.id)}">${markup(p.text)}</span>`).join(' ')}</span>
        ${it.jump ? `<button class="rc-replay" data-i="${i}" title="Replay this part" aria-label="Replay this part of the lesson">↺</button>` : ''}
      </li>`).join('')}</ol>
      ${r.example ? `<div class="rc-ex" data-id="${esc(r.example.id)}"><span class="rc-k">${esc(r.example.label)}</span><span class="rc-ex-t">${markup(r.example.text)}</span></div>` : ''}`;
    el.querySelectorAll('.rc-replay').forEach(b => { b.onclick = () => scene.opts.onJump && scene.opts.onJump(r.items[Number(b.dataset.i)].jump); });
    return { el, act: () => null };
  };
})(typeof window !== 'undefined' ? window : globalThis);
