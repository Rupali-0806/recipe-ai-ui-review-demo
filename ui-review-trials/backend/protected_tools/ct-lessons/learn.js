/* What fills the lesson screen around the picture (no side columns: everything sits inside the one screen):
     - a step line along the top: where this step sits in the lesson and what is still to come
     - a row of cards under the picture, only the ones that matter for the step on screen:
         the big idea of the step being taught (from the step's own "Remember" statement),
         the rules already taught (to use while practising), and the key words used so far.
   What Rio is saying is the large caption under the picture (app.js), so it is not repeated here.
   app.js calls Learn.mount(stage) once and Learn.render(state) whenever the scene or the spoken sentence changes. */
(function (root) {
  'use strict';
  const { esc, markup } = root.SceneUtil;
  let steps = null, below = null, seen = new Set(), seenFor = null;

  function mount(stage) {
    steps = document.createElement('nav'); steps.id = 'steps'; steps.className = 'steps'; steps.setAttribute('aria-label', 'Lesson steps');
    below = document.createElement('div'); below.id = 'learn'; below.className = 'below';
    stage.querySelector('.scene-head').after(steps);
    // In the app the cards live in a side column of fixed width with Rio at its top (refine.css), so the picture never
    // changes size as cards come and go; the app puts Rio into #rioSlot.
    const rail = document.createElement('aside'); rail.className = 'rail'; rail.setAttribute('aria-label', 'Big idea and key words');
    const slot = document.createElement('div'); slot.id = 'rioSlot'; slot.className = 'rio-slot'; slot.setAttribute('aria-hidden', 'true');
    rail.append(slot, below);
    stage.querySelector('#caption').after(rail);
    document.body.classList.add('has-learn');
    // The subtitle floats over the picture; it rises above these cards so it never covers them (refine.css).
    const fit = () => stage.style.setProperty('--below-h', below.offsetHeight ? below.offsetHeight + 8 + 'px' : '0px');
    if (window.ResizeObserver) new ResizeObserver(fit).observe(below);
    fit();
  }

  const card = (cls, title, body) => `<section class="lc ${cls}"><h3>${title}</h3>${body}</section>`;

  // The step's own conclusion: the idea being taught, or (chapter lessons) the idea being applied. Never an application's answer.
  function bigIdea(cap, graph, f) {
    if (['ENTRY', 'RECAP', 'END'].includes(f.type)) return '';
    if (cap.format === 'F') return /^F0[2-6]/.test(f.fstep || '') ? (cap.formal || '') : '';
    if (f.app) return '';
    const j = graph.frames[f.group + '-J'];
    return j && j.definition ? j.definition : '';
  }

  // The rules already taught in this lesson, to use while practising (all of them in the applications).
  function rulesSoFar(cap, graph, f) {
    if (cap.format === 'F' || ['ENTRY', 'RECAP', 'END'].includes(f.type)) return [];
    const groups = graph.chapters.filter(c => c.kind === 'group');
    const at = groups.findIndex(c => c.id === f.chapter);
    const upto = f.app ? groups.length : at < 0 ? 0 : at;
    return groups.slice(Math.max(0, upto - 3), upto).map(c => graph.frames[c.id + '-J']).filter(j => j && j.definition).map(j => j.definition);
  }

  function render(s) {
    if (!steps) return;
    const { cap, graph, cover, sentences = [], idx = -1, done = false } = s;
    const f = s.frame || {};
    if (seenFor !== cap.id) { seenFor = cap.id; seen = new Set(); }
    sentences.slice(0, done ? sentences.length : Math.max(0, idx + 1)).forEach(x => seen.add(x.text.toLowerCase()));
    const seenText = [...seen].join(' ');

    // The step line: every step as a dot, the current one named.
    const chs = graph.chapters.filter(c => c.kind !== 'scene' || cap.format === 'F');
    if (chs.length > 1 && !cover) {
      const cur = Math.max(0, chs.findIndex(c => c.id === f.chapter));
      steps.innerHTML = `<ol>${chs.map((c, i) => `<li class="${i < cur ? 'done' : i === cur ? 'cur' : ''}" title="${esc(c.title)}"><span>${i < cur ? '✓' : esc(c.label)}</span></li>`).join('')}</ol>`
        + `<p><b>Step ${cur + 1} of ${chs.length}</b> · ${esc(chs[cur].title)}</p>`;
    } else steps.innerHTML = '';

    // The cards under the picture.
    let html = '';
    if (!cover) {
      const idea = bigIdea(cap, graph, f);
      if (idea) html += card('lc-idea', cap.format === 'F' && f.app ? 'The idea to use' : 'The big idea', `<p>${markup(idea)}</p>`);
      const rules = rulesSoFar(cap, graph, f);
      if (rules.length) html += card('lc-rules', f.app ? 'Rules you can use' : 'Rules so far', `<ul>${rules.map(r => `<li>${markup(r)}</li>`).join('')}</ul>`);
      const all = (cap.entry && cap.entry.terms) || cap.terms || [];
      const now = sentences[idx] ? sentences[idx].text.toLowerCase() : '';
      const terms = all.filter(([t]) => seenText.includes(String(t).toLowerCase()));
      // The word being said now first, then the rest, at most three.
      terms.sort((a, b) => Number(now.includes(String(b[0]).toLowerCase())) - Number(now.includes(String(a[0]).toLowerCase())));
      if (terms.length) html += card('lc-words', 'Key words', `<dl>${terms.slice(0, 3).map(([t, d]) => `<dt>${esc(t)}</dt><dd>${markup(d)}</dd>`).join('')}</dl>`);
    }
    below.innerHTML = html;
    below.dataset.cards = String((html.match(/class="lc /g) || []).length);
  }

  root.Learn = { mount, render };
})(window);
