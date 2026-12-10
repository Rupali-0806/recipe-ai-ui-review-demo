/* The lesson canvas: one screen for every module (see canvas.css).
 *
 *   LessonCanvas.build(container, options)  writes the canvas markup into `container`
 *     (the player card, the note under it, the chapters menu). A module with its own
 *     engine, like the CT player (backend/protected_tools/ct-lessons/app.js), drives those elements itself
 *     by their ids.
 *
 *   LessonCanvas.mount(container, options)  builds it and returns a small controller for
 *     modules that don't: put content on `board` / `panel`, then set the heading, status,
 *     narration and pause screen, and listen for the student's controls with on(action, fn).
 *     Actions: play, pause, start, continue.
 *
 * There is deliberately no player bar (no timeline, play button or step counter): a lesson
 * is not a video. Space pauses, the pause screen resumes.
 *
 * Options: status (the first status line), start (the cover's button), note (under the card).
 */
(function () {
  'use strict';

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function markup(o) {
    return `
  <section id="player" class="player" aria-label="Interactive lesson" hidden>
    <div class="player-top">
      <span id="capLabel" class="cap-label"></span>
      <span class="live-label" id="statusLabel"><i></i> ${esc(o.status || 'YOUR INTERACTIVE LESSON')}</span>
    </div>
    <div class="stage" id="stage">
      <div class="scene-head">
        <div id="kicker" class="scene-kicker"></div>
        <h2 id="title" class="scene-title"></h2>
      </div>
      <div id="banner" class="banner" hidden></div>
      <div id="math" class="math"></div>
      <div class="aux">
        <div id="answerChip" class="answer-chip" hidden></div>
        <div id="hintPanel" class="hint-panel" hidden></div>
      </div>
      <div id="tray" class="tray-slot"></div>
      <div id="caption" class="caption" aria-live="polite"></div>
      <div id="cover" class="cover" hidden>
        <div class="eyebrow" id="coverEyebrow"></div>
        <h1 id="coverTitle"></h1>
        <p id="coverText"></p>
        <div class="cover-actions">
          <button class="start-btn" id="startBtn"><span aria-hidden="true">▶</span> ${esc(o.start || 'Play the lesson')}</button>
          <button class="plain" id="restartCoverBtn" hidden>Start again from the beginning</button>
          <button class="plain skip-mathlab" id="skipMathLabBtn" hidden>Skip to MathLab ›</button>
        </div>
        <details id="refresher" class="refresher" hidden><summary>Need a quick refresher?</summary><dl id="refresherList"></dl></details>
      </div>
      <div id="paused" class="paused" hidden><span id="pausedTitle">Paused</span><p id="pausedNote" class="lc-pause-note" hidden></p><button id="resumeBtn" class="start-btn">Resume lesson</button></div>
      <div id="continueWrap" class="continue-wrap" hidden><button id="continueBtn" class="start-btn">Continue ›</button></div>
    </div>
  </section>

  <div class="under-player">
    <span id="lessonNote">${esc(o.note || '')}</span>
  </div>

  <nav id="chapterMenu" class="chapter-menu" hidden aria-label="Lesson chapters">
    <div class="menu-heading"><strong id="menuTitle">Your journey</strong><button id="closeMenu" class="icon-btn" aria-label="Close chapters">×</button></div>
    <div id="chapterList"></div>
    <button id="restartBtn" class="plain restart">Start this lesson again</button>
    <button id="menuHomeBtn" class="plain restart">Back to all lessons</button>
  </nav>`;
  }

  function build(container, options = {}) {
    container.insertAdjacentHTML('beforeend', markup(options));
    return container;
  }

  function mount(container, options = {}) {
    build(container, options);
    const $ = (id) => document.getElementById(id);
    const handlers = {};
    const emit = (action) => (handlers[action] || []).forEach((fn) => fn());
    const view = { playing: false, paused: false };
    const player = $('player'), stage = $('stage');
    player.hidden = false;
    document.body.classList.add('in-player');
    // Not used by modules driven from here.
    ['restartCoverBtn', 'skipMathLabBtn', 'refresher', 'chapterMenu'].forEach((id) => { $(id).hidden = true; });

    const api = {
      player, stage, board: $('math'), panel: $('tray'),
      on(action, fn) { (handlers[action] = handlers[action] || []).push(fn); return api; },
      /** The scene heading: a chip (kicker), the title, and what kind of moment it is (tone: teach, turn, right, retry). */
      heading({ kicker, title, tone } = {}) {
        if (kicker !== undefined) $('kicker').textContent = kicker || '';
        if (title !== undefined) $('title').textContent = title || '';
        stage.dataset.tone = tone || 'teach';
      },
      /** The status pill: narrate (watch & listen), input (the student's turn), cont (waiting), end. */
      status(phase, label) {
        stage.dataset.phase = phase || '';
        $('statusLabel').innerHTML = `<i></i> ${esc(label || '')}`;
      },
      caption(text) { $('caption').textContent = text || ''; },
      /** Whether the lesson is playing, so Space knows to pause or play. */
      playing(on) { view.playing = !!on; },
      /** The pause screen over the stage. `note` and `button` change its words (e.g. when sound needs a tap). */
      paused(on, { title = 'Paused', note = '', button = 'Resume lesson' } = {}) {
        view.paused = !!on;
        $('paused').hidden = !on;
        $('pausedTitle').textContent = title;
        $('pausedNote').textContent = note; $('pausedNote').hidden = !note;
        $('resumeBtn').textContent = button;
      },
      /** The cover over the stage, before the lesson starts. null hides it. */
      cover(c) {
        $('cover').hidden = !c;
        if (!c) return;
        $('coverEyebrow').textContent = c.eyebrow || '';
        $('coverTitle').textContent = c.title || '';
        $('coverText').textContent = c.text || '';
        $('startBtn').innerHTML = `<span aria-hidden="true">▶</span> ${esc(c.start || options.start || 'Play the lesson')}`;
        setTimeout(() => $('startBtn').focus({ preventScroll: true }), 50);
      },
      continueButton(label) { $('continueWrap').hidden = !label; if (label) $('continueBtn').textContent = label; },
      note(text) { $('lessonNote').textContent = text; },
    };

    $('resumeBtn').onclick = () => emit('play');
    $('startBtn').onclick = () => emit('start');
    $('continueBtn').onclick = () => emit('continue');
    // Space plays or pauses (not while typing an answer), and leaving the tab pauses.
    document.addEventListener('keydown', (e) => {
      if (e.code !== 'Space' || e.repeat || e.target.closest('input, textarea, select, button, [contenteditable]') || !$('cover').hidden) return;
      e.preventDefault();
      emit(view.playing ? 'pause' : 'play');
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && view.playing) emit('pause'); });
    return api;
  }

  window.LessonCanvas = { build, mount };
})();

// Subtitles: each new narration line pops in over the board (canvas.css, .pop).
// Watches the caption itself, so it works however a player writes the line
// (view.caption here, or the CT lessons' own showCaption); re-renders of the
// same line (word highlighting) leave it alone.
(function watchSubtitles() {
  const hook = () => {
    const el = document.getElementById('caption');
    if (!el) return false;
    if (el.__raiSub) return true;
    el.__raiSub = true;
    let last = el.textContent;
    new MutationObserver(() => {
      const t = el.textContent;
      if (t === last) return;
      last = t;
      el.classList.remove('pop');
      if (t.trim()) { void el.offsetWidth; el.classList.add('pop'); }
    }).observe(el, { childList: true, characterData: true, subtree: true });
    return true;
  };
  if (hook()) return;
  const mo = new MutationObserver(() => { if (hook()) mo.disconnect(); });
  mo.observe(document.documentElement, { childList: true, subtree: true });
})();
