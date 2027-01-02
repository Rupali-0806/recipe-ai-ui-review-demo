/* Player: plays a capsule's frame graph as one continuous narrated scene. */
(() => {
  'use strict';
  const L = window.Lesson;
  const $ = id => document.getElementById(id);
  const { esc, markup } = window.SceneUtil;
  const params = new URLSearchParams(location.search);
  const TEST = params.has('test');
  // ?embed=1 — hosted inside Recipe AI (CTCapsuleActivity.tsx): leaving a lesson for the home page asks the host to exit.
  // ?owner=<student> — keeps each signed-in student's progress separate on a shared device.
  const EMBED = params.has('embed');
  const OWNER = params.get('owner');
  // ?next=mathlab|quiz — what the host offers after this lesson (its MathLab, or its quiz when it
  // has no MathLab); the end screen and the cover link to it. ?mathlab=1 is the older spelling.
  const NEXT = EMBED ? (params.get('next') || (params.has('mathlab') ? 'mathlab' : '')) : '';
  const MATHLAB = !!NEXT;
  const NEXT_LABEL = NEXT === 'quiz' ? 'the quiz' : 'MathLab';
  const NEXT_NOTE = NEXT === 'quiz' ? 'Next: answer five quick questions to check what you learned.' : 'Next: solve this lesson’s problems by building computational graphs.';
  const goNext = () => window.parent.postMessage({ type: NEXT === 'quiz' ? 'ct-lessons:quiz' : 'ct-lessons:mathlab' }, location.origin);
  const synth = TEST ? null : window.speechSynthesis;

  const S = {
    graph: null, cap: null, frame: null, ctx: {}, scene: null, tray: null,
    token: 0, started: false, playing: false, phase: 'idle', history: [],
    sound: !TEST, speed: 1, gentle: matchMedia('(prefers-reduced-motion: reduce)').matches,
    audioFailed: false, lock: false, holdLeft: 0, last: performance.now(), store: null
  };
  const N = { text: '', sentences: [], cues: [], ci: 0, pos: 0, idx: -1, done: true, mode: 'captions', sTime: 0, uid: 0 };

  const KICKER = { ENTRY: '', T: 'A NEW IDEA', D: 'WATCH IT WORK', I: 'YOUR TURN', C: 'FOLLOW THE REASONING', W1: 'LOOK AGAIN', W2: 'LOOK AGAIN', W: 'LOOK AGAIN', W0: 'CHECK THE START', H: 'ONE STEP AT A TIME', R: 'TRY AGAIN, WITH SUPPORT', M: 'WATCH THIS', J: 'PUTTING IT TOGETHER', RECAP: 'YOUR RECAP', END: 'END OF THIS LESSON' };
  const STATUS = { narrate: 'WATCH & LISTEN', input: 'YOUR TURN', hold: 'WATCH & LISTEN', cont: 'READY WHEN YOU ARE', end: 'LESSON COMPLETE', cover: 'READY TO PLAY' };

  /* ---------------- persistence ---------------- */
  const storeKey = id => 'ivm:v1:' + (OWNER ? OWNER + ':' : '') + id;
  const loadStore = id => { try { return JSON.parse(localStorage.getItem(storeKey(id))) || null; } catch { return null; } };
  const blank = () => ({ frame: null, ctx: {}, visited: [], log: [], retries: {}, jumped: false, complete: false });
  function save() {
    if (!S.cap || !S.store) return;
    S.store.frame = S.frame ? S.frame.id : null; S.store.ctx = S.ctx; S.store.updated = Date.now();
    try { localStorage.setItem(storeKey(S.cap.id), JSON.stringify(S.store)); } catch { /* storage unavailable: progress lives in memory only */ }
  }
  const mandatory = g => g.order.filter(id => g.frames[id].mandatory);
  const coverage = (g, store) => { const m = mandatory(g); const v = new Set((store && store.visited) || []); const seen = m.filter(id => v.has(id)).length; return { seen, total: m.length, complete: seen === m.length }; };

  /* ---------------- speech ---------------- */
  let voice = null;
  function pickVoice() {
    if (!synth) return null;
    const vs = synth.getVoices().filter(v => /^en/i.test(v.lang));
    const prefs = [/Neerja.*Natural|Aria.*Natural|Jenny.*Natural|Ava.*Natural|Emma.*Natural|Libby.*Natural|Sonia.*Natural/i, /Natural/i, /Zira|Heera|Samantha|Karen|Google UK English Female|Google US English/i];
    for (const re of prefs) { const v = vs.find(x => re.test(x.name)); if (v) return v; }
    return vs[0] || null;
  }
  if (synth) { voice = pickVoice(); synth.addEventListener && synth.addEventListener('voiceschanged', () => { voice = pickVoice(); }); }
  // Inside the app every lesson plays the app's recorded Kokoro narration (js/remote.js);
  // standalone, only lessons that ask for it (voice: 'app') do, and the rest use the browser's voice.
  const appVoice = () => !!(S.cap && window.AppVoice && (S.cap.voice === 'app' || window.AppVoice.all) && !TEST);
  const canSpeak = () => S.sound && (appVoice() || !!synth) && !S.audioFailed;
  const rate = () => Math.max(0.6, Math.min(1.5, (S.cap.wpm || 125) * S.speed / 190));
  const cps = () => (S.cap.wpm || 125) * S.speed * 5.9 / 60 * (TEST ? 40 : 1);

  function retryAudio() {
    if (!appVoice()) return;
    window.AppVoice.unlock();
    if (S.audioFailed) {
      S.audioFailed = false;
      $('lessonNote').textContent = '';
    }
  }

  function audioFail() {
    if (N.mode !== 'speech') return;
    N.mode = 'captions'; S.audioFailed = true;
    $('lessonNote').textContent = 'Narration is temporarily unavailable. Follow the captions or resume the lesson to try the voice again.';
  }
  // A breath between sentences: a little longer after a question or a colon, so one thought never runs into the next.
  const gapAfter = t => (/\?["”’)]*$/.test(t) ? 700 : /[:;]["”’)]*$/.test(t) ? 520 : 460) / S.speed;
  const afterSentence = (s, my) => setTimeout(() => { if (my === N.uid && S.playing) nextSentence(); }, gapAfter(s.text));
  function speakSentence(s) {
    if (appVoice()) {
      const my = ++N.uid;
      const playback = window.AppVoice.speak(L.speakable(s.text), () => {
        if (my !== N.uid) return;
        N.sTime = performance.now();
        window.AppVoice.prefetch(N.sentences.slice(N.idx + 1).map(x => L.speakable(x.text)));
      }, S.speed);
      playback.then(result => {
        if (my !== N.uid || result === 'stopped') return;
        if (result === 'blocked') {
          $('pausedNote').textContent = 'Tap the pause symbol to hear Rio.';
          $('pausedNote').hidden = false;
          pause();
          $('resumeBtn').focus({ preventScroll: true });
          return;
        }
        if (result !== 'done') { audioFail(); return; }
        $('lessonNote').textContent = '';
        N.pos = Math.max(N.pos, s.end); afterSentence(s, my);
      });
      return;
    }
    const my = ++N.uid;
    const u = new SpeechSynthesisUtterance(L.speakable(s.text));
    if (!voice) voice = pickVoice();
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : 'en-US'; u.rate = rate(); u.pitch = 1;
    let started = false;
    u.onstart = () => { if (my !== N.uid) return; started = true; N.sTime = performance.now(); };
    u.onboundary = e => { if (my !== N.uid) return; const frac = e.charIndex / Math.max(1, u.text.length); N.pos = Math.max(N.pos, s.start + frac * (s.end - s.start)); };
    u.onend = () => { if (my !== N.uid) return; N.pos = Math.max(N.pos, s.end); afterSentence(s, my); };
    u.onerror = e => { if (my !== N.uid) return; if (e.error === 'interrupted' || e.error === 'canceled') return; audioFail(); };
    try { synth.speak(u); } catch { audioFail(); return; }
    setTimeout(() => { if (my === N.uid && !started && S.playing && N.mode === 'speech') { N.uid++; synth.cancel(); audioFail(); } }, 4500);
  }
  function stopSpeech() { N.uid++; if (synth) synth.cancel(); if (window.AppVoice) window.AppVoice.stop(); }

  // Rio introduces themself once per student (on a device): the first time any lesson opens, not in every lesson.
  function withIntro(text) {
    const key = 'ct-lessons:rio-intro:' + (OWNER || 'guest');
    try { if (localStorage.getItem(key)) return text; localStorage.setItem(key, '1'); } catch { return text; }
    return 'Hi! I’m Rio, and I’ll be your guide today. ' + text;
  }

  /* ---------------- narration clock ---------------- */
  function startNarration(text, cues) {
    N.text = text || ''; N.sentences = L.splitSentences(N.text);
    const r = L.resolveCues(N.text, cues); if (r.errors.length) console.warn(S.frame.id, r.errors);
    N.cues = r.cues.slice().sort((a, b) => a.pos - b.pos); N.ci = 0; N.pos = 0; N.idx = -1; N.done = false;
    N.mode = canSpeak() ? 'speech' : 'captions';
    if (!N.sentences.length) { N.done = true; return; }
    nextSentence();
  }
  function nextSentence() {
    N.idx++;
    if (N.idx >= N.sentences.length) { N.done = true; N.pos = N.text.length + 1; refreshLearn(); return; }
    const s = N.sentences[N.idx];
    N.pos = Math.max(N.pos, s.start); N.sTime = performance.now();
    showCaption(s.text);
    if (N.mode === 'speech' && S.playing) speakSentence(s);
  }
  function fireCues(upTo) {
    while (N.ci < N.cues.length && N.cues[N.ci].pos <= upTo) { const c = N.cues[N.ci++]; if (c.actions) S.scene.enqueue(c.actions); }
  }
  function showCaption(t) { $('caption').innerHTML = markup(t); refreshLearn(); }
  // The step line and the cards under the picture (js/learn.js) follow the scene and the sentence being spoken.
  function refreshLearn(cover) {
    if (!window.Learn || !S.cap || !S.graph) return;
    window.Learn.render({ cap: S.cap, graph: S.graph, frame: S.frame, cover: !!cover, sentences: N.sentences, idx: N.idx, done: N.done });
  }

  function tick(now) {
    const dt = Math.min(0.1, (now - S.last) / 1000); S.last = now;
    if (S.playing && S.frame) {
      if (S.phase === 'narrate') {
        if (!N.done) {
          const s = N.sentences[N.idx];
          if (N.mode === 'captions') { N.pos += dt * cps(); if (N.pos >= s.end + cps() * 0.45) nextSentence(); }
          else { const est = s.start + (now - N.sTime) / 1000 * cps(); N.pos = Math.max(N.pos, Math.min(s.end - 1, est)); }
        }
        fireCues(N.done ? Infinity : N.pos);
        if (N.done && N.ci >= N.cues.length && S.scene.idle) narrationComplete();
      } else if (S.phase === 'hold') {
        S.holdLeft -= dt * 1000;
        if (S.holdLeft <= 0) {
          if (S.audioFailed || S.frame.pauseAfter) { S.phase = 'cont'; $('continueWrap').hidden = false; $('continueBtn').focus({ preventScroll: true }); updateStatus(); }
          else advance();
        }
      }
    }
    requestAnimationFrame(tick);
  }

  /* ---------------- frames ---------------- */
  function markVisited(id) { if (!S.store.visited.includes(id)) S.store.visited.push(id); S.store.complete = coverage(S.graph, S.store).complete; }
  function narrationComplete() {
    const f = S.frame;
    if (f.mandatory) markVisited(f.id);
    save();
    if (f.input) { S.phase = 'input'; enableInput(true); updateStatus(); return; }
    S.phase = 'hold'; S.holdLeft = TEST ? (params.has('stay') ? 1e9 : 20) : (f.hold || 800); updateStatus();
  }
  function advance() { $('continueWrap').hidden = true; if (S.frame && S.frame.next) go(S.frame.next, {}); }

  function go(id, ctx = {}, { push = true } = {}) {
    if (push && S.frame) { S.history.push({ id: S.frame.id, ctx: S.ctx }); if (S.history.length > 200) S.history.shift(); }
    enter(id, ctx);
  }
  function enter(id, ctx = {}) {
    const f = S.graph.frames[id]; if (!f) { console.error('Unknown frame', id); return; }
    S.token++; stopSpeech(); if (S.scene) S.scene.destroy();
    S.frame = f; S.ctx = ctx || {}; S.lock = false;
    $('continueWrap').hidden = true; $('paused').hidden = true; closeMenu(true);
    let say = f.say, cues = f.cues;
    const variant = L.pickVariant(f, S.ctx.answer); if (variant) { say = variant.say; if (variant.cues) cues = variant.cues; }

    // heading
    $('kicker').textContent = f.kicker || (f.app && f.type === 'T' ? 'IN THE WORLD · APPLICATION ' + f.group.split('-A')[1] : (f.type === 'ENTRY' ? f.kicker : KICKER[f.type] || ''));
    $('title').textContent = f.type === 'ENTRY' ? S.cap.title : f.title || '';
    $('stage').dataset.type = f.type;
    document.querySelector('.scene-head').hidden = f.type === 'END';
    $('stage').classList.toggle('is-app', !!f.app);
    // banner: definition (J), problem (applications) or nothing
    const banner = $('banner');
    if (f.type === 'J' && f.definition) { banner.hidden = false; banner.className = 'banner def'; banner.innerHTML = `<span class="b-k">${f.app ? 'Conclusion' : 'Remember'}</span>${markup(f.definition)}`; }
    else if (f.app && f.problem && ['T', 'I', 'R', 'H'].includes(f.type)) { banner.hidden = false; banner.className = 'banner problem'; banner.innerHTML = `<span class="b-k">The situation</span>${markup(f.problem)}`; }
    else { banner.hidden = true; banner.innerHTML = ''; }
    // scene
    S.scene = new window.Scene($('math'), f.stage || { blocks: [] }, { gentle: S.gentle, fast: TEST, onJump: jump, debug: TEST });
    // Blocks that a cue swaps in ("gone A; show B") should not reserve space before they appear.
    (f.cues || []).forEach(([, ...acts]) => { const a = L.parseActions(acts.join(';')); if (!a.some(x => x[0] === 'gone')) return;
      a.filter(x => x[0] === 'show').forEach(x => x.slice(1).forEach(id => { const e = S.scene.find(id); if (e && e.classList.contains('is-hidden')) e.classList.add('gone'); })); });
    watchFit(S.scene.root);
    // preserved student answer
    const chip = $('answerChip');
    if (f.showAnswer && S.ctx.answer !== undefined && S.ctx.answer !== null && S.ctx.input) {
      chip.hidden = false; chip.innerHTML = `<span>Your answer</span><b>${esc(L.formatAnswer(S.ctx.input, S.ctx.answer))}</b>`;
      if (S.ctx.input.pick && typeof S.ctx.answer === 'number') S.scene.apply(`pred ${S.ctx.input.pick} ${S.ctx.answer}`);
    } else { chip.hidden = true; chip.innerHTML = ''; }
    const hint = $('hintPanel');
    if (f.hint && ['W0', 'H', 'R'].includes(f.type)) { hint.hidden = false; hint.innerHTML = `<span>Support</span>${markup(f.hint)}`; } else { hint.hidden = true; hint.innerHTML = ''; }
    $('math').hidden = !!(f.input && f.input.replaces);
    $('stage').classList.toggle('has-input', !!f.input); $('stage').classList.toggle('no-math', !!(f.input && f.input.replaces));
    // input tray
    $('tray').innerHTML = ''; S.tray = null;
    if (f.input) {
      S.tray = window.Inputs.render(f.input, { onSubmit: submit, onHelp: help, scene: S.scene });
      $('tray').append(S.tray.el); S.tray.enable(false); watchFit(S.tray.el);
    }
    $('caption').innerHTML = '';
    updateLabels();
    if (!(id === S.graph.start && !S.started)) save(); // showing the cover must not overwrite a saved place

    if (f.type === 'END') { renderEnd(); S.phase = 'end'; S.playing = false; updateStatus(); return; }
    if (id === S.graph.start && !S.started) { showCover(); return; }
    $('cover').hidden = true;
    if (!S.started) { S.started = true; }
    S.playing = true; S.phase = 'narrate';
    startNarration(id === S.graph.start ? withIntro(say) : say, cues);
    refreshLearn();
    updateStatus();
  }

  function enableInput(on) {
    if (!S.tray) return;
    S.tray.enable(on);
    const pick = S.frame.input && S.frame.input.pick;
    if (pick) {
      const values = (S.frame.input.options || []).map(o => Array.isArray(o) ? o[0] : o).filter(v => typeof v === 'number');
      S.scene.setPick(on ? values : null, v => submit(v));
    }
    if (on) { showCaption(N.text); S.tray.focus(); }
  }
  function submit(payload) {
    if (S.lock || S.phase !== 'input') return;
    S.lock = true; enableInput(false);
    const f = S.frame, r = L.route(f, payload);
    S.store.log.push({ frame: f.id, response: payload, normalized: r.payload === undefined ? null : r.payload, route: r.key, to: r.to, t: Date.now() });
    if (f.type === 'R') S.store.retries[f.group] = (S.store.retries[f.group] || 0) + 1;
    if (r.key === 'correct') rio('cheer');
    go(r.to, { answer: r.payload === undefined ? payload : r.payload, input: f.input, from: f.id, route: r.key });
  }
  function help() {
    if (S.lock || S.phase !== 'input') return;
    S.lock = true; enableInput(false);
    const f = S.frame;
    S.store.log.push({ frame: f.id, response: null, route: 'help', to: f.onHelp, t: Date.now() });
    if (f.type === 'R') S.store.retries[f.group] = (S.store.retries[f.group] || 0) + 1;
    go(f.onHelp, { answer: null, input: f.input, from: f.id, route: 'help' });
  }
  function jump(target) {
    const ch = S.graph.chapters.find(c => c.id === target || c.start === target) || S.graph.chapters[target];
    if (!ch) return;
    S.store.jumped = true;
    go(ch.start, {});
  }

  /* ---------------- cover, end, labels ---------------- */
  function showCover() {
    S.phase = 'cover'; S.playing = false;
    const cap = S.cap, saved = S.store && S.store.frame && S.store.frame !== S.graph.start && S.store.frame !== S.graph.end;
    $('cover').hidden = false;
    $('coverEyebrow').textContent = `GRADE ${cap.grade} · ${cap.unit.toUpperCase()}`;
    $('coverTitle').innerHTML = esc(cap.title);
    $('coverText').textContent = cap.entry ? cap.entry.say : (cap.goal || '');
    $('startBtn').innerHTML = saved ? '<span aria-hidden="true">▶</span> Resume the lesson' : '<span aria-hidden="true">▶</span> Play the lesson';
    $('restartCoverBtn').hidden = !saved;
    refreshLearn(true);
    const terms = (cap.entry && cap.entry.terms) || cap.terms || [];
    $('refresher').hidden = !terms.length;
    $('refresherList').innerHTML = terms.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${markup(d)}</dd>`).join('');
    updateStatus();
    setTimeout(() => $('startBtn').focus({ preventScroll: true }), 50);
  }
  function startFromCover(resume) {
    retryAudio();
    $('cover').hidden = true; S.started = true;
    const saved = S.store.frame;
    if (resume && saved && S.graph.frames[saved] && saved !== S.graph.start && saved !== S.graph.end) {
      // feedback frames need their answer context; resume them from their interaction when it is missing
      const f = S.graph.frames[saved];
      if (['C', 'W', 'W0', 'W1', 'W2', 'H', 'R', 'M'].includes(f.type) && !S.store.ctx) enter(f.group + '-I', {});
      else enter(saved, S.store.ctx || {});
    } else enter(S.graph.start, {});
  }
  const chapterSlug = c => ('g' + c.grade + '-' + c.unit).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  // Closure: a warm, varied "well done" when every part was covered, an honest "covered X of Y"
  // with the parts still to do when not. The wording is picked per lesson so a replay reads the same.
  const PRAISE = ['Well done!', 'Great work!', 'You did it!', 'Brilliant effort!'];
  const CHEER = [
    'You stayed with every step, from the big idea to the recap.',
    'You worked through each idea, tried it yourself and checked your thinking.',
    'Every part of this lesson is done. Careful thinking like that pays off.',
    'You followed each idea all the way through. That is how understanding grows.'
  ];
  const pick = (list, key) => { let h = 0; for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return list[h % list.length]; };
  const CONFETTI = ['#7d6fea', '#5B6EE8', '#97A2F0', '#f5b84b', '#5fc8a8', '#f08aa8'];
  function confetti(n = 26) {
    let out = '';
    for (let i = 0; i < n; i++) {
      const a = Math.round(i * 360 / n + ((i * 37) % 17) - 8), d = 70 + ((i * 53) % 70), w = 6 + (i % 3) * 2, hgt = i % 4 === 0 ? w : w + 5;
      out += `<i style="--a:${a}deg;--d:${d}px;--c:${CONFETTI[i % CONFETTI.length]};--w:${w}px;--h:${hgt}px;--spin:${(i % 2 ? 1 : -1) * (180 + (i * 41) % 360)}deg;--delay:${(i % 5) * 40}ms;--r:${i % 4 === 0 ? '50%' : '2px'}"></i>`;
    }
    return out;
  }
  const STAR = '<svg viewBox="0 0 96 96" aria-hidden="true"><defs><linearGradient id="endBadgeG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#97A2F0"/><stop offset="1" stop-color="#5B6EE8"/></linearGradient></defs><circle cx="48" cy="48" r="44" fill="url(#endBadgeG)"/><circle cx="48" cy="48" r="36" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-dasharray="3 5"/><path d="M48 24l7.1 14.6 16 2.3-11.6 11.3 2.7 16L48 60.6 33.8 68.2l2.7-16L24.9 40.9l16-2.3z" fill="#fff"/></svg>';
  function renderEnd() {
    const c = coverage(S.graph, S.store), isF = S.graph.format === 'F';
    S.store.complete = c.complete; save();
    const done = S.store.complete, rc = S.graph.recap;
    const unit = isF ? 'capsule' : 'lesson';
    // What is left: the chapters holding mandatory moments that were not seen yet.
    const visited = new Set(S.store.visited || []);
    const left = [];
    mandatory(S.graph).filter(id => !visited.has(id)).forEach(id => { const ch = S.graph.chapters.find(x => x.id === S.graph.frames[id].chapter); if (ch && !left.includes(ch)) left.push(ch); });
    const learned = rc && rc.items.length ? `<section class="end-learned" aria-labelledby="endLearnedH"><h3 id="endLearnedH">You learned</h3><ul>${rc.items.slice(0, 3).map(it => `<li>${it.parts.map(p => markup(p.text)).join(' ')}</li>`).join('')}</ul></section>` : '';
    $('math').innerHTML = `<div class="end-card ${done ? 'is-done' : 'is-partial'}">
      ${done ? `<div class="end-badge" aria-hidden="true"><div class="end-burst">${confetti()}</div>${STAR}<span class="end-stamp">Lesson complete</span></div>`
        : `<div class="end-ring" style="--p:${Math.round(c.seen / Math.max(1, c.total) * 100)}" aria-hidden="true"><span>${c.seen}<small>/${c.total}</small></span></div>`}
      ${done ? '' : '<div class="eyebrow end-eyebrow">KEEP GOING</div>'}
      <h2 class="done-title">${done ? pick(PRAISE, S.cap.id) : 'You’re making good progress'}</h2>
      <p class="done-text" id="endCheer" role="status" aria-live="polite"></p>
      ${done ? learned : left.length ? `<div class="end-left"><span class="end-left-k">Still to explore</span>${left.slice(0, 4).map(ch => `<button class="end-left-btn" data-ch="${esc(ch.id)}">${esc(ch.title)} ›</button>`).join('')}${left.length > 4 ? `<span class="end-left-more">and ${left.length - 4} more in Chapters</span>` : ''}</div>` : ''}
      ${MATHLAB ? `<div class="next-mathlab">
        <button class="start-btn" id="endMathLab">Continue to ${NEXT_LABEL} ›</button>
        <p>${NEXT_NOTE}</p>
      </div>` : ''}
      <div class="end-actions${MATHLAB ? ' secondary' : ''}">
        ${isF ? '<button class="answer-btn" id="endTeach">Revisit a scene</button>' : '<button class="answer-btn" id="endTeach">Revisit a teaching stage</button><button class="answer-btn" id="endApp">Revisit an application</button>'}
        <button class="answer-btn" id="endReplay">Replay this ${unit}</button>
        <button class="answer-btn${MATHLAB ? '' : ' primary'}" id="endHome">Back to ${isF ? 'chapter' : 'all lessons'}</button>
      </div></div>`; watchFit($('math').firstElementChild);
    // Filled after the live region exists, so screen readers announce it.
    const cheer = done
      ? `You finished <b>${esc(S.cap.title)}</b>. ${esc((rc && rc.canNow) || pick(CHEER, S.cap.id + '*'))}`
      : `You have covered ${c.seen} of ${c.total} key moments in <b>${esc(S.cap.title)}</b>. Your place is saved${left.length ? ', so you can pick up the parts below whenever you like' : ''}.`;
    setTimeout(() => { const el = $('endCheer'); if (el) { el.innerHTML = cheer; scheduleFit(); } }, 60);
    $('caption').innerHTML = ''; // the end card speaks for itself (its message is a live region)
    $('math').querySelectorAll('.end-left-btn').forEach(b => { b.onclick = () => jump(b.dataset.ch); });
    $('endTeach').onclick = () => openMenu(isF ? 'scene' : 'group'); if ($('endApp')) $('endApp').onclick = () => openMenu('app');
    $('endReplay').onclick = () => go(isF ? S.graph.start : S.graph.frames[S.graph.start].next, {});
    $('endHome').onclick = () => { location.hash = isF ? '#/chapter/' + chapterSlug(S.cap) : '#/'; };
    // Tell the host the lesson has ended (and whether every part was covered) so it can record
    // the lesson and offer the next step in its header too.
    if (EMBED) window.parent.postMessage({ type: 'ct-lessons:ended', complete: !!S.store.complete }, location.origin);
    if (MATHLAB) {
      $('endMathLab').onclick = goNext;
      setTimeout(() => $('endMathLab') && $('endMathLab').focus({ preventScroll: true }), 50);
    }
  }
  function updateLabels() {
    const f = S.frame;
    $('capLabel').innerHTML = `<b>${esc(S.cap.id)}</b> · ${esc(S.cap.title)}`;
    $('chapterList').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.ch === f.chapter));
  }
  // Rio, beside the lesson in the app, follows along: talking while the lesson speaks, thinking while it is the
  // student's turn, cheering a right answer and the end, and resting while paused or waiting.
  function rio(mood) { if (EMBED) window.parent.postMessage({ type: 'ct-lessons:rio', mood }, location.origin); }
  const rioMood = () => !S.playing && S.phase !== 'end' ? 'idle' : ({ narrate: 'talk', input: 'think', end: 'cheer' }[S.phase] || 'idle');
  function updateStatus() { rio(rioMood()); const label = S.phase === 'end' && S.store && !S.store.complete ? 'END OF THIS LESSON' : STATUS[S.phase]; $('statusLabel').innerHTML = `<i></i> ${label || 'YOUR INTERACTIVE LESSON'}`; $('stage').dataset.phase = S.phase; }

  /* ---------------- pause and resume (Space, leaving the tab, the pause screen) ---------------- */
  function pause() {
    if (!S.playing) return;
    S.playing = false; stopSpeech(); S.scene && S.scene.pause();
    $('paused').hidden = false; updateStatus();
  }
  function resume() {
    if (S.phase === 'cover') { startFromCover(true); return; }
    if (S.phase === 'end') return;
    retryAudio();
    $('pausedNote').hidden = true;
    S.playing = true; $('paused').hidden = true; S.scene && S.scene.resume();
    if (S.phase === 'narrate' && !N.done) { N.mode = canSpeak() ? 'speech' : 'captions'; const s = N.sentences[N.idx]; N.sTime = performance.now(); if (N.mode === 'speech') speakSentence(s); }
    updateStatus();
  }
  const togglePlay = () => S.playing ? pause() : resume();
  // The pause screen is just a pause sign over the picture: tapping anywhere on it carries on.
  $('paused').addEventListener('click', e => { if (!e.target.closest('button')) resume(); });

  /* ---------------- chapters menu ---------------- */
  function buildMenu() {
    const list = $('chapterList'); list.innerHTML = '';
    let lastKind = null;
    S.graph.chapters.forEach(ch => {
      if (ch.kind !== lastKind) { const h = document.createElement('div'); h.className = 'menu-sec'; h.textContent = ch.kind === 'scene' ? 'Scenes in this capsule' : ch.kind === 'group' ? 'Teaching stages' : ch.kind === 'app' ? 'Applications' : 'Finish'; h.dataset.kind = ch.kind; list.append(h); lastKind = ch.kind; }
      const b = document.createElement('button'); b.className = 'chapter-item'; b.dataset.ch = ch.id; b.dataset.kind = ch.kind;
      b.innerHTML = `<span>${esc(ch.label)}</span><span>${esc(ch.title)}</span>`;
      b.onclick = () => { closeMenu(); jump(ch.id); };
      list.append(b);
    });
  }
  let menuWasPlaying = false;
  function openMenu(kind) {
    if (!S.graph) return;
    menuWasPlaying = S.playing; if (S.playing) pause();
    $('chapterList').querySelectorAll('[data-kind]').forEach(e => e.classList.toggle('muted', !!kind && kind !== true && e.dataset.kind !== kind));
    $('chapterMenu').hidden = false; $('chaptersBtn').setAttribute('aria-expanded', 'true'); $('closeMenu').focus();
  }
  function closeMenu(silent) {
    if ($('chapterMenu').hidden) return;
    $('chapterMenu').hidden = true; $('chaptersBtn').setAttribute('aria-expanded', 'false');
    if (!silent && menuWasPlaying && !S.playing && S.phase !== 'end') resume();
    if (!silent) $('chaptersBtn').focus();
  }

  /* ---------------- home ---------------- */
  function renderHome() {
    const byGrade = {};
    L.capsules.forEach(c => { const gr = (byGrade[c.grade] = byGrade[c.grade] || {}); (gr[c.unit] = gr[c.unit] || []).push(c); });
    const card = c => {
      const st = loadStore(c.id), g = L.graph(c.id), cov = coverage(g, st);
      const started = st && st.frame && st.frame !== g.start;
      const pct = Math.round(cov.seen / cov.total * 100);
      return `<a class="cap-card" href="#/${esc(c.id)}"><span class="cap-id">${esc(c.id)}</span><strong>${esc(c.title)}</strong><span class="cap-desc">${esc(c.summary || '')}</span><span class="cap-prog" aria-label="${pct}% covered"><i style="width:${pct}%"></i></span><span class="cap-state">${st && st.complete ? 'Covered ✓' : started ? 'Resume · ' + pct + '% covered' : 'Start'}</span></a>`;
    };
    $('capsuleList').innerHTML = Object.keys(byGrade).sort().map(gr => `<section class="grade-sec"><h2>Grade ${gr}</h2>${Object.keys(byGrade[gr]).map(unit => { const caps = byGrade[gr][unit]; return `<div class="chap" id="ch-${chapterSlug(caps[0])}"><h3>${esc(unit)} <small>${caps.length} capsule${caps.length === 1 ? '' : 's'}</small></h3><div class="cap-grid">${caps.map(card).join('')}</div></div>`; }).join('')}</section>`).join('');
  }

  /* ---------------- fit the lesson inside a fixed-size stage (no page scrolling) ---------------- */
  // The stage height is fixed by the viewport. The question tray keeps its natural size unless it would crowd
  // the scene, and the scene (stage-blocks) is zoomed down until it fits the space that is left.
  let fitQueued = false, fitRO = null, fitMO = null;
  function fitStage() {
    fitQueued = false;
    const stage = $('stage'), math = $('math'), tray = $('tray');
    if (!stage || $('player').hidden) return;
    const root = math.querySelector(':scope > .stage-blocks, :scope > .end-card');
    const trayEl = tray.firstElementChild;
    stage.classList.remove('scrolly'); math.classList.remove('math-scroll'); math.style.minHeight = ''; $('banner').style.maxHeight = ''; if (root) root.style.translate = '';
    if (root) root.style.zoom = 1;
    if (trayEl) trayEl.style.zoom = 1;
    const sh = stage.clientHeight, side = getComputedStyle(stage).display === 'grid';
    if (trayEl && side) {
      // In the question column, a long problem text gives way first (it scrolls in its own box), then the question shrinks a little.
      const banner = $('banner');
      if (!banner.hidden && trayEl.offsetHeight > tray.clientHeight) banner.style.maxHeight = Math.max(76, banner.offsetHeight - (trayEl.offsetHeight - tray.clientHeight) - 6) + 'px';
      const ah = tray.clientHeight, th = trayEl.offsetHeight;
      if (th > ah) trayEl.style.zoom = Math.max(0.55, ah / th);
    } else if (trayEl) {
      // Stacked (phones, narrow windows): keep at least a third of the stage for the picture.
      if (!math.hidden) math.style.minHeight = Math.round(sh * 0.32) + 'px';
      const over = stage.scrollHeight - sh;
      if (over > 0) trayEl.style.zoom = Math.max(0.6, (trayEl.offsetHeight - over - 4) / trayEl.offsetHeight);
    }
    if (root && !math.hidden) {
      // The room the picture has: the area inside the card's padding, less a small margin all round.
      const cs = getComputedStyle(math);
      const aw = math.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 16;
      const ah = math.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 16;
      // What is really drawn (labels, glows and arrows can stick out of the container's own box), in screen pixels.
      const extent = () => {
        let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
        root.querySelectorAll('*').forEach(e => {
          if (e.closest('.is-hidden, .gone')) return;
          const q = e.getBoundingClientRect(); if (q.width < 1 || q.height < 1) return;
          const v = getComputedStyle(e); if (v.visibility === 'hidden' || v.display === 'none') return;
          l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom);
        });
        return r > l && b > t ? { w: r - l, h: b - t, l, t, r, b } : { w: root.scrollWidth, h: root.offsetHeight };
      };
      // Reading screens (recap, end) never shrink below a readable size: on short screens their card scrolls instead.
      const reading = root.classList.contains('end-card') || !!root.querySelector('.recap-card');
      const minZ = reading ? 0.82 : 0.3;
      const fit = (e) => Math.min(ah > 0 && e.h > 0 ? ah / e.h : 1, aw > 0 && e.w > 0 ? aw / e.w : 1);
      // Grow the picture to fill its area (never past 1.5x), whatever shape the screen is...
      let z = Math.min(1.5, fit(extent()));
      root.style.zoom = Math.max(minZ, z);
      // ...then check what actually rendered (text re-wraps when it is scaled) and tighten until it really fits.
      for (let i = 0; i < 5; i++) {
        const k = fit(extent());
        if (!(k > 0) || k >= 0.995) break;
        z = parseFloat(root.style.zoom) * k * 0.99;
        root.style.zoom = Math.max(minZ, z);
        if (z < minZ) break;
      }
      if (reading && z < minZ) math.classList.add('math-scroll');
      // Something that sticks out of the picture's box (a label above it, a glow) can leave it off-centre: centre what is
      // actually drawn in the area, so it neither crowds the top nor leaves a gap below.
      if (!reading) {
        const e = extent(), m = math.getBoundingClientRect();
        if (e.l !== undefined) {
          const zz = parseFloat(root.style.zoom) || 1;
          const dx = (m.left + parseFloat(cs.paddingLeft) + aw / 2 + 8) - (e.l + e.r) / 2;
          const dy = (m.top + parseFloat(cs.paddingTop) + ah / 2 + 8) - (e.t + e.b) / 2;
          if (Math.abs(dx) > 1 || Math.abs(dy) > 1) root.style.translate = `${dx / zz}px ${dy / zz}px`;
        }
      }
    }
    // Last resort on very small screens: the stage scrolls inside the card; the page itself never scrolls.
    if (stage.scrollHeight - stage.clientHeight > 2) stage.classList.add('scrolly');
  }
  function scheduleFit() { if (!fitQueued) { fitQueued = true; requestAnimationFrame(fitStage); } }
  function watchFit(el) {
    if (!window.ResizeObserver) return;
    if (!fitRO) { fitRO = new ResizeObserver(scheduleFit); ['stage', 'tray', 'math'].forEach(id => fitRO.observe($(id))); window.addEventListener('resize', scheduleFit); }
    if (el) {
      fitRO.observe(el);
      // Cues reveal labels and arrows without resizing the picture's box, so also re-fit when what is shown changes
      // (class changes and added content; the fit's own style edits are not watched, so it cannot loop).
      if (window.MutationObserver) { if (fitMO) fitMO.disconnect(); fitMO = new MutationObserver(scheduleFit); fitMO.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); }
    }
    scheduleFit();
  }
  function showHome() {
    if (S.frame) { pause(); stopSpeech(); if (S.scene) S.scene.destroy(); }
    S.graph = null; S.cap = null; S.frame = null; S.history = []; S.started = false; S.phase = 'idle'; S.playing = false;
    $('home').hidden = false; $('player').hidden = true; $('homeBtn').hidden = true; $('chaptersBtn').hidden = true; document.body.classList.remove('in-player');
    $('gradePill').innerHTML = 'GRADES 5 <span>–</span> 8';
    document.title = 'Little by Little · Interactive Maths';
    renderHome();
  }
  function openCapsule(id) {
    const cap = L.byId[id]; if (!cap) { location.hash = '#/'; return; }
    if (S.cap && S.cap.id === id) return;
    if (S.frame) { stopSpeech(); if (S.scene) S.scene.destroy(); }
    S.cap = cap; S.graph = L.graph(id); S.store = loadStore(id) || blank(); S.history = []; S.started = false; S.frame = null; S.audioFailed = false;
    $('home').hidden = true; $('player').hidden = false; $('homeBtn').hidden = false; $('chaptersBtn').hidden = false; document.body.classList.add('in-player'); scheduleFit();
    $('gradePill').innerHTML = `GRADE ${cap.grade} <span>·</span> ${esc(cap.unit.toUpperCase())}`;
    $('menuTitle').textContent = cap.title;
    document.title = cap.title + ' · Grade ' + cap.grade;
    buildMenu();
    enter(S.graph.start, {});
  }
  function onHash() {
    const ch = location.hash.match(/^#\/chapter\/([\w-]+)/);
    const m = location.hash.match(/^#\/(G[\w.-]+)/);
    if (EMBED && !(m && L.byId[m[1]])) window.parent.postMessage({ type: 'ct-lessons:exit' }, location.origin);
    if (ch) { showHome(); const t = document.getElementById('ch-' + ch[1]); if (t) setTimeout(() => t.scrollIntoView({ block: 'start' }), 30); return; }
    if (m) openCapsule(m[1]); else showHome();
  }

  /* ---------------- wiring ---------------- */
  $('startBtn').onclick = () => startFromCover(true);
  // Embedded with a next step: the cover offers to skip straight to it.
  $('skipMathLabBtn').hidden = !MATHLAB;
  $('skipMathLabBtn').textContent = `Skip to ${NEXT_LABEL} ›`;
  $('skipMathLabBtn').onclick = goNext;
  $('restartCoverBtn').onclick = () => { retryAudio(); S.store = blank(); save(); $('cover').hidden = true; S.started = true; enter(S.graph.start, {}); };
  $('resumeBtn').onclick = resume;
  $('continueBtn').onclick = () => { retryAudio(); advance(); };
  $('chaptersBtn').onclick = () => $('chapterMenu').hidden ? openMenu() : closeMenu();
  $('closeMenu').onclick = () => closeMenu();
  $('restartBtn').onclick = () => { retryAudio(); closeMenu(true); S.store = blank(); save(); S.history = []; S.playing = true; go(S.graph.frames[S.graph.start].next, {}, { push: false }); };
  $('menuHomeBtn').onclick = () => { closeMenu(true); location.hash = '#/'; };
  $('homeBtn').onclick = () => { location.hash = '#/'; };
  // Reduced motion follows the device's setting; there is no on-screen toggle.
  function setMotion() { document.body.classList.toggle('gentle', S.gentle); if (S.scene) S.scene.gentle = S.gentle; }
  setMotion();
  // The step line and the cards under the picture (js/learn.js) live inside the stage: the screen has no side columns.
  if (window.Learn) window.Learn.mount($('stage'));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeMenu();
    const a = document.activeElement;
    if (e.code === 'Space' && S.frame && !$('player').hidden && !['BUTTON', 'A', 'INPUT', 'SUMMARY'].includes(a.tagName) && !a.closest('[role="button"]')) { e.preventDefault(); togglePlay(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.playing) pause(); });
  document.addEventListener('click', e => { if (!$('chapterMenu').hidden && !$('chapterMenu').contains(e.target) && !$('chaptersBtn').contains(e.target) && !e.target.closest('.end-actions')) closeMenu(); });
  window.addEventListener('hashchange', onHash);
  if (EMBED) {
    // The host's header replaces our masthead; its Chapters button drives our chapter menu.
    document.documentElement.classList.add('embed'); document.body.classList.add('embed');
    window.addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.type === 'ct-lessons:chapters') $('chapterMenu').hidden ? openMenu() : closeMenu(); });
  }
  requestAnimationFrame(tick);
  // A generated lesson is fetched from the app first (js/remote.js), then routed like any other.
  if (L.loadRemote) L.loadRemote().then(onHash, () => { $('lessonNote').textContent = 'This lesson could not be loaded. Please go back and try again.'; onHash(); });
  else onHash();

  /* ---------------- programmatic access (tests, assistive agents) ---------------- */
  const state = () => ({ capsule: S.cap && S.cap.id, frame: S.frame && S.frame.id, type: S.frame && S.frame.type, phase: S.phase, playing: S.playing, narration: N.mode, sentence: N.idx, done: N.done, history: S.history.length, ctx: S.ctx, visited: S.store ? S.store.visited.length : 0, audioFailed: S.audioFailed });
  window.Capsule = {
    state, open: id => { location.hash = '#/' + id; onHash(); }, answer: submit, help, pause, resume,
    go: id => { S.started = true; $('cover').hidden = true; go(id, {}); }, play: () => startFromCover(true),
    graph: () => S.graph, store: () => S.store, scene: () => S.scene
  };
  if (document.modelContext && document.modelContext.registerTool) {
    const tools = [
      { name: 'read_lesson_state', description: 'Read the current lesson frame and playback state.', inputSchema: { type: 'object', properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true }, execute: async () => state() },
      { name: 'answer_lesson_question', description: 'Submit an answer to the active question (or null for help).', inputSchema: { type: 'object', properties: { answer: {} }, required: ['answer'] }, execute: async ({ answer }) => { if (S.phase !== 'input') throw Error('No active question'); answer === null ? help() : submit(answer); return state(); } }
    ];
    for (const t of tools) { try { Promise.resolve(document.modelContext.registerTool(t)).catch(() => {}); } catch { /* optional integration */ } }
  }
})();
