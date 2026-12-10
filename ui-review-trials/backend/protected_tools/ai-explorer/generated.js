/* Experiments from the Recipe AI database (?topic=<code>). The built-in ones are
   stored as the original activities script and run exactly as written. Topics
   the super admin added were written by the Claude API as data in this tool's
   activity format: their hidden rule arrives as data ({type: "line", m, c, above} …)
   and is turned into the truth/measure functions the engine expects, and their
   scene is drawn from a few emoji (the hand-made ones each draw their own). */
(function () {
  'use strict';
  const params = new URLSearchParams(location.search);
  const CODE = params.get('topic') || params.get('gen');

  function truthOf(r) {
    switch (r.type) {
      case 'line': return (x, y) => (y > r.m * x + r.c ? r.above : 1 - r.above);
      case 'threshold': return x => (x <= r.at ? r.below : 1 - r.below);
      case 'zone': return (x, y) => (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1 ? r.inside : 1 - r.inside);
      case 'circle': return (x, y) => ((x - r.cx) ** 2 + (y - r.cy) ** 2 <= r.r ** 2 ? r.inside : 1 - r.inside);
    }
    return () => 0;
  }
  function measureOf(r) {
    const clamp = v => Math.max(0, Math.min(10, v));
    switch (r.type) {
      case 'linear': return x => clamp(r.m * x + r.c);
      case 'decay': return x => clamp(r.base + r.amp * Math.exp(-x / r.k));
      case 'quadratic': return x => clamp(r.a * (x - r.h) ** 2 + r.k);
    }
    return x => x;
  }

  // The scene, drawn with the app's illustrations (../shared/sprites.js): the
  // student acting it out, the main object, the inputs as gauges with their
  // pictures, and the outcome. Older drafts named emoji; those still work.
  function sceneOf(a) {
    const sc = a.scene || {};
    const pic = (s, v, x, y, size) => (!v ? '' : window.Sprites && Sprites.has(v) ? s.sprite(v, x, y, size) : s.emoji(v, x, y, size));
    const main = sc.main || sc.emoji || a.icon || 'bulb';
    const pose = sc.pose || 'hold';
    const groups = sc.groups || sc.labelEmojis;
    return s => {
      const gauge = (x, label, v, icon) =>
        pic(s, icon, x, 112, 44) +
        `<rect x="${x - 20}" y="128" width="40" height="190" rx="20" fill="#efe9fb" stroke="#ddd5f6" stroke-width="2"/>` +
        `<rect x="${x - 20}" y="${318 - v * 19}" width="40" height="${v * 19}" rx="20" fill="#9d8cf0">${s.ani('y', 318, 318 - v * 19)}${s.ani('height', 0, v * 19)}</rect>` +
        `<text x="${x}" y="350">${label}</text>`;
      const student = s.running ? `kid:${pose}:calm` : s.show ? (a.kind === 'class' ? 'kid:stand:wow' : 'kid:cheer:happy') : 'kid:stand:calm';
      let out = s.base + s.sprite(student, 110, 338, 100);
      out += pic(s, main, 470, 300, s.running ? 150 : 140);
      out += gauge(250, s.shown(s.x, 'x'), s.x, sc.x || sc.xEmoji);
      if (a.kind === 'class' && a.tool !== 'threshold') out += gauge(740, s.shown(s.y, 'y'), s.y, sc.y || sc.yEmoji);
      if (s.show) {
        if (a.kind === 'class' && Array.isArray(groups)) out += `<circle cx="470" cy="100" r="46" fill="#fff" stroke="#e4ddfa" stroke-width="3"/>` + pic(s, groups[s.label], 470, 128, 62);
        else if (a.kind !== 'class') out += pic(s, sc.result || sc.resultEmoji || 'ruler', 740, 214, 60) + `<text x="740" y="262" font-size="26" font-weight="700">${s.shown(s.y, 'y')}</text>`;
      }
      if (s.running) out += s.sprite('hourglass', 470, 112, 48);
      return out;
    };
  }

  function toActivity(code, a) {
    const act = { ...a, id: code };
    if (a.kind === 'class') act.truth = truthOf(a.rule);
    else act.measure = measureOf(a.rule);
    act.scene = sceneOf(a);
    act.reveal = act.reveal || (a.kind === 'class' ? 'Classification: which group?' : 'Regression: predict a number.');
    return act;
  }

  window.AIExplorerGenerated = {
    code: CODE,
    /** A generated activity (data) as the engine runs it — also used to preview one. */
    toActivity,
    async load() {
      if (!CODE) return null;
      let token = '';
      try { token = localStorage.getItem('recipeai_token') || ''; } catch { /* no storage */ }
      const r = await fetch(`/api/modules/topics/${encodeURIComponent(CODE)}`, { headers: token ? { Authorization: 'Bearer ' + token } : {} });
      if (!r.ok) throw new Error('This experiment could not be loaded.');
      const t = await r.json();
      const a = t.content.activity;
      if (!a.script) return [toActivity(CODE, a)];
      const s = await fetch(`/api/modules/scripts/${encodeURIComponent(a.script)}`, { headers: token ? { Authorization: 'Bearer ' + token } : {} });
      if (!s.ok) throw new Error('This experiment could not be loaded.');
      const el = document.createElement('script');
      el.textContent = (await s.json()).source;
      document.head.appendChild(el);
      const act = (window.AIExplorerActivities || []).find(x => x.id === a.id);
      if (!act) throw new Error('This experiment could not be loaded.');
      if (CODE === 'target-copy') return [window.TargetBoardCopy.create(act)];
      // Grade 6–10 copies (Target board, Rocket to orbit, Burning candle): the original experiment, told which grade's
      // stages to add (explorer.js). Grade 10 collects more data, so some can be held back as testing data.
      if (a.grade) {
        const copy = { ...act, grade: a.grade, trials: a.grade === 10 ? (act.kind === 'class' ? 16 : 10) : act.trials };
        // A real measurement is never exactly on the line (a candle doesn't burn perfectly evenly): each x gets its own
        // small, fixed wobble (at most 0.15 of a step), so a fitted line's errors are real but small.
        if (act.measure) { const wobble = x => { const v = Math.sin(x * 12.9898 + 4.1) * 43758.5453; return (v - Math.floor(v) - 0.5) * 0.3; }; copy.measure = x => act.measure(x) + wobble(Math.round(x * 10) / 10); }
        return [copy];
      }
      return [act];
    }
  };
})();
