/* AI Explorer on the shared lesson canvas (../canvas/canvas.js), when embedded in Recipe AI.
 *
 * The experiment goes on the canvas's board. The guide (Rio) is taught by the host page
 * (src/features/ai-guide: lessonRunner.ts), which posts what she is saying and where the
 * lesson is as `canvas:view`; the canvas shows it in its heading, status pill and narration
 * bar. The student's controls (Space, the pause screen, the cover) go back to the host as
 * `canvas:control` { action: play | pause | start }.
 * While the lesson is paused (or the cover is up) the experiment is held still: its timers
 * wait and its animations freeze (explorer.hold).
 */
(function () {
  'use strict';

  function attach(root) {
    const app = document.createElement('main');
    app.className = 'app';
    root.replaceWith(app);
    document.documentElement.classList.add('embed');
    document.body.classList.add('embed', 'lc-explorer');
    const cv = LessonCanvas.mount(app, { status: 'GETTING READY', start: 'Start the experiment' });
    cv.board.classList.add('lc-free');
    cv.board.append(root);
    cv.status('cont', 'GETTING READY');

    let explorer = null, hold = true;
    const setHold = (on) => { hold = on; if (explorer) explorer.hold(on); };

    // The heading's title follows the experiment's own (its title, then "What happens next?", "Let's see!"…).
    let titleQueued = false;
    new MutationObserver(() => {
      if (titleQueued) return;
      titleQueued = true;
      requestAnimationFrame(() => {
        titleQueued = false;
        const h = root.querySelector('.ae-work-head h2');
        if (h) cv.heading({ title: h.textContent.trim() });
      });
    }).observe(root, { childList: true, subtree: true });

    const STATUS = {
      narrate: 'WATCH & LISTEN', input: 'YOUR TURN · TAKE YOUR TIME', cont: 'READY WHEN YOU ARE', paused: 'PAUSED', ready: 'READY TO PLAY',
    };
    function apply(v) {
      const name = v.agentName || 'Rio';
      cv.cover(v.cover || null);
      cv.caption(v.line || '');
      const st = v.stage;
      cv.heading({ kicker: st ? st.label : '', tone: v.tone || 'teach' });
      if (v.cover) cv.status('cont', STATUS.ready);
      else if (v.blocked) cv.status('cont', `TAP TO HEAR ${name.toUpperCase()}`);
      else if (v.paused) cv.status('cont', STATUS.paused);
      else if (v.speaking || v.holding) cv.status('narrate', STATUS.narrate);
      else if (v.yourTurn) cv.status('input', STATUS.input);
      else cv.status('cont', STATUS.cont);
      cv.playing(!v.cover && !v.paused && !v.blocked);
      if (v.blocked) cv.paused(true, { title: 'Sound is waiting', note: `Your browser needs a tap before ${name} can talk.`, button: `Tap to hear ${name}` });
      else cv.paused(!v.cover && !!v.paused, { button: 'Resume lesson' });
      setHold(!!(v.cover || v.paused || v.blocked));
    }

    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin || e.source !== window.parent || e.data?.type !== 'canvas:view') return;
      apply(e.data.view || {});
    });
    const send = (action) => window.parent !== window && window.parent.postMessage({ type: 'canvas:control', action }, location.origin);
    ['play', 'pause', 'start'].forEach((a) => cv.on(a, () => send(a)));

    return {
      /** The experiment is mounted: hold it if the lesson isn't playing yet, and ask the host for the canvas. */
      ready(x) {
        explorer = x;
        explorer.hold(hold);
        send('ready');
      },
    };
  }

  window.AIExplorerCanvas = { attach };
})();
