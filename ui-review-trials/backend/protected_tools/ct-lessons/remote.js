/* Lessons from the Recipe AI database (?gen=1). Built-in lessons are stored as
   their original chapter scripts and run exactly as written; topics the super
   admin added were written by the Claude API in this player's F01–F07 capsule
   format as data. Inside the app (?gen=1) every lesson speaks with the app's
   recorded narration voice (Kokoro, the same audio for every student) instead
   of the browser's. */
(function (root) {
  'use strict';
  const L = root.Lesson;
  const params = new URLSearchParams(location.search);
  const GEN = params.has('gen');
  const API = '/api';
  const token = () => { try { return localStorage.getItem('recipeai_token') || ''; } catch { return ''; } };
  const auth = () => (token() ? { Authorization: 'Bearer ' + token() } : {});

  // Wrong-answer rules arrive as data ({"eq": v} / {"key": [k, v]}); the player wants predicates.
  const rule = r => {
    if (!r || typeof r !== 'object') return null;
    if ('eq' in r) return L.P.eq(r.eq);
    if (Array.isArray(r.key) && r.key.length === 2) return L.P.key(r.key[0], r.key[1]);
    return null;
  };
  function toCapsule(code, topic) {
    const c = JSON.parse(JSON.stringify(topic.content.lesson));
    const W4 = (c.F04.W || []).map(w => ({ ...w, when: rule(w.when) })).filter(w => w.when);
    c.F04.W = W4;
    return {
      ...c, id: code, format: 'F', grade: topic.grade, unit: topic.unit || topic.module.title,
      chapter: topic.module.title, wpm: 125, voice: 'app', generated: true
    };
  }

  // A chapter script registers its lessons when run; each script runs once.
  const ran = new Set();
  async function runScript(key) {
    if (ran.has(key)) return;
    const r = await fetch(`${API}/modules/scripts/${encodeURIComponent(key)}`, { headers: auth() });
    if (!r.ok) throw new Error('This lesson could not be loaded.');
    const el = document.createElement('script');
    el.textContent = (await r.json()).source;
    document.head.appendChild(el);
    ran.add(key);
  }

  // Opening one lesson: don't flash the player's own home page while it loads.
  if (GEN && /^#\/G/.test(location.hash)) { const home = document.getElementById('home'); if (home) home.hidden = true; }

  async function loadRemote() {
    if (!GEN) return;
    const m = location.hash.match(/^#\/(G[\w.-]+)/);
    if (!m || L.byId[m[1]]) return;
    const r = await fetch(`${API}/modules/topics/${encodeURIComponent(m[1])}`, { headers: auth() });
    if (!r.ok) throw new Error('This lesson could not be loaded.');
    const topic = await r.json();
    const lesson = topic.content.lesson || {};
    if (lesson.script) await runScript(lesson.script);
    else L.capsule(toCapsule(m[1], topic));
  }

  /* ---------- the app voice ---------- */
  const clips = new Map();
  function clip(text) {
    let p = clips.get(text);
    if (!p) {
      p = fetch(`${API}/tts/speech`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...auth() }, body: JSON.stringify({ text }) })
        .then(r => (r.ok ? r.blob() : null)).then(b => (b ? URL.createObjectURL(b) : null)).catch(() => null);
      clips.set(text, p);
      p.then(u => { if (!u) clips.delete(text); });
    }
    return p;
  }
  // Keep one upcoming sentence ready while the current one plays.
  let prefetching = false;
  function prefetch(texts) {
    if (prefetching) return;
    const next = texts.find(t => !clips.has(t));
    if (!next) return;
    prefetching = true;
    clip(next).finally(() => { prefetching = false; });
  }

  let audio = null;
  const AppVoice = {
    /** Speaks `text`; resolves true when it finished, false if it could not play. */
    speak(text, onStart, rate) {
      return clip(text).then(url => new Promise(resolve => {
        if (!url) { resolve(false); return; }
        if (audio) audio.pause();
        audio = new Audio(url);
        audio.playbackRate = rate || 1;
        audio.onplaying = () => onStart && onStart();
        audio.onended = () => resolve(true);
        audio.onerror = () => resolve(false);
        audio.play().catch(() => resolve(false));
      }));
    },
    stop() { if (audio) { audio.pause(); audio = null; } },
    prefetch,
    /** Every lesson uses this voice (not only generated ones) when the player runs inside the app. */
    all: GEN
  };

  L.loadRemote = loadRemote;
  root.AppVoice = AppVoice;
})(typeof window !== 'undefined' ? window : globalThis);
