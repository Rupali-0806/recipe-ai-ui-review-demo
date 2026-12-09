/* Answer inputs rendered inside the scene tray. Every widget supports
   pointer and keyboard use; multi-part answers are staged until Check. */
(function () {
  'use strict';
  const L = window.Lesson;
  const { esc, markup } = window.SceneUtil;
  const optValue = o => Array.isArray(o) ? o[0] : o;
  const optLabel = o => Array.isArray(o) ? o[1] : L.fmt(o);
  const key = v => typeof v === 'number' ? 'n' + v : 's' + v;
  const isPrime = L.math.isPrime;

  function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

  /* Each part renderer returns {el, get()} ; immediate=true for a lone single choice. */
  function singlePart(spec, onPick, immediate) {
    const wrap = el(`<div class="opt-group" role="${immediate ? 'group' : 'radiogroup'}" aria-label="${esc(spec.label || 'Choices')}"></div>`);
    let val;
    (spec.options || []).forEach(o => {
      const b = el(`<button class="answer-btn" type="button" ${immediate ? '' : 'role="radio" aria-checked="false"'}>${markup(optLabel(o))}</button>`);
      b.onclick = () => {
        if (immediate) { onPick(optValue(o)); return; }
        val = optValue(o);
        wrap.querySelectorAll('button').forEach(x => { x.classList.remove('sel'); x.setAttribute('aria-checked', 'false'); });
        b.classList.add('sel'); b.setAttribute('aria-checked', 'true'); onPick && onPick(val, true);
      };
      wrap.append(b);
    });
    return { el: wrap, get: () => val, set: v => { const i = (spec.options || []).findIndex(o => L.same(optValue(o), v)); if (i >= 0) wrap.querySelectorAll('button')[i].click(); } };
  }
  function setPart(spec) {
    const wrap = el(`<div class="opt-group" role="group" aria-label="${esc(spec.label || 'Select all that apply')}"></div>`);
    const chosen = new Map();
    (spec.options || []).forEach(o => {
      const b = el(`<button class="answer-btn toggle" type="button" aria-pressed="false">${markup(optLabel(o))}</button>`);
      b.onclick = () => { const k = key(optValue(o)); if (chosen.has(k)) chosen.delete(k); else chosen.set(k, optValue(o)); b.classList.toggle('sel', chosen.has(k)); b.setAttribute('aria-pressed', chosen.has(k)); };
      wrap.append(b);
    });
    return { el: wrap, get: () => [...chosen.values()] };
  }
  function multisetPart(spec) {
    const wrap = el(`<div class="ms"><div class="ms-tray" aria-live="polite"><span class="ms-empty">Tap factors below to build the product</span></div><div class="opt-group ms-bank" role="group" aria-label="Available factors"></div></div>`);
    const tray = wrap.querySelector('.ms-tray'), bank = wrap.querySelector('.ms-bank');
    const picked = []; // indexes into tokens
    const draw = () => {
      tray.innerHTML = picked.length ? picked.map((i, n) => `${n ? '<span class="times">×</span>' : ''}<button type="button" class="tok-btn" data-n="${n}" aria-label="Remove ${spec.tokens[i]}">${spec.tokens[i]}</button>`).join('') : '<span class="ms-empty">Tap factors below to build the product</span>';
      tray.querySelectorAll('button').forEach(b => { b.onclick = () => { picked.splice(Number(b.dataset.n), 1); draw(); }; });
      bank.querySelectorAll('button').forEach((b, i) => { b.disabled = picked.includes(i); b.dataset.used = picked.includes(i) ? '1' : ''; });
    };
    spec.tokens.forEach((t, i) => { const b = el(`<button type="button" class="answer-btn">${t}</button>`); b.onclick = () => { if (!picked.includes(i)) { picked.push(i); draw(); } }; bank.append(b); });
    draw();
    return { el: wrap, get: () => picked.map(i => spec.tokens[i]) };
  }
  function mapPart(spec) {
    const wrap = el(`<div class="map-grid" role="group" aria-label="${esc(spec.label || 'Match each item')}"></div>`);
    const val = {};
    spec.keys.forEach(k => {
      const kv = optValue(k);
      const row = el(`<div class="map-row"><span class="map-key">${markup(optLabel(k))}</span></div>`);
      const sp = singlePart({ options: spec.options, label: String(optLabel(k)) }, v => { val[kv] = v; }, false);
      row.append(sp.el); wrap.append(row);
    });
    return { el: wrap, get: () => ({ ...val }) };
  }
  function pairPart(spec) {
    const wrap = el(`<div class="pair-grid"></div>`);
    const vals = new Array(spec.fields.length);
    spec.fields.forEach((f, i) => {
      const row = el(`<div class="map-row"><span class="map-key">${esc(f.label)}</span></div>`);
      const sp = singlePart(f, v => { vals[i] = v; }, false); row.append(sp.el); wrap.append(row);
    });
    return { el: wrap, get: () => vals.slice() };
  }
  function numbersPart(spec) {
    const wrap = el(`<div class="num-grid"></div>`);
    const inputs = {};
    spec.fields.forEach(f => {
      const id = 'f' + Math.random().toString(36).slice(2, 8);
      const row = el(`<label class="num-row" for="${id}"><span>${esc(f.label)}</span><input id="${id}" inputmode="${f.kind ? 'text' : 'numeric'}" autocomplete="off" aria-label="${esc(f.label)}" placeholder="?">${f.unit ? `<em>${esc(f.unit)}</em>` : ''}</label>`);
      inputs[f.key] = row.querySelector('input'); wrap.append(row);
    });
    return { el: wrap, get: () => { const o = {}; Object.keys(inputs).forEach(k => { o[k] = inputs[k].value; }); return o; }, focus: () => Object.values(inputs)[0].focus() };
  }
  function exprPart(spec) {
    const wrap = el(`<div class="expr-builder"><div class="expr-out" aria-live="polite" aria-label="Expression so far"></div><div class="opt-group expr-bank" role="group" aria-label="Expression tokens"></div></div>`);
    const out = wrap.querySelector('.expr-out'), bank = wrap.querySelector('.expr-bank');
    const toks = [];
    const draw = () => { out.innerHTML = toks.length ? toks.map(t => `<span class="et">${esc(t)}</span>`).join('') : '<span class="ms-empty">Build the expression with the tokens below</span>'; };
    const names = { '∧': 'AND', '∨': 'OR', '¬': 'NOT', '(': 'open bracket', ')': 'close bracket' };
    spec.tokens.forEach(t => { const b = el(`<button type="button" class="answer-btn tok" aria-label="${esc(names[t] || t)}">${esc(t)}</button>`); b.onclick = () => { toks.push(t); draw(); }; bank.append(b); });
    const back = el(`<button type="button" class="answer-btn subtle" aria-label="Delete last token">⌫</button>`); back.onclick = () => { toks.pop(); draw(); };
    const clr = el(`<button type="button" class="answer-btn subtle">Clear</button>`); clr.onclick = () => { toks.length = 0; draw(); };
    bank.append(back, clr); draw();
    return { el: wrap, get: () => toks.join('') };
  }
  // Interactive factor tree: select a composite leaf, then choose a factor pair.
  function treePart(spec) {
    const wrap = el(`<div class="tree-builder"><div class="tb-svg"></div><div class="tb-pick" aria-live="polite"></div><div class="tb-tools"><button type="button" class="answer-btn subtle tb-undo">Undo split</button></div></div>`);
    const splits = {}; const order = [];
    (spec.given || []).forEach(([p, a, b]) => { splits[p] = [a, b]; order.push(p); });
    let selected = null;
    const value = p => { if (p === 'r') return spec.root; return splits[p.slice(0, -1)][Number(p.slice(-1))]; };
    const leaves = () => { const out = []; const w = p => { if (splits[p]) { w(p + '0'); w(p + '1'); } else out.push(p); }; w('r'); return out; };
    const draw = () => {
      const lv = [], depth = {}; const w = (p, d) => { depth[p] = d; if (splits[p]) { w(p + '0', d + 1); w(p + '1', d + 1); } else lv.push(p); }; w('r', 0);
      const xs = {}; lv.forEach((p, i) => { xs[p] = i; }); const setX = p => { if (splits[p]) { setX(p + '0'); setX(p + '1'); xs[p] = (xs[p + '0'] + xs[p + '1']) / 2; } }; setX('r');
      const maxD = Math.max(...Object.values(depth)); const W = Math.max(240, lv.length * 84), H = 70 + maxD * 78;
      const X = p => lv.length === 1 ? W / 2 : 42 + xs[p] * ((W - 84) / (lv.length - 1)); const Y = p => 36 + depth[p] * 78;
      let s = '';
      Object.keys(depth).forEach(p => { if (p !== 'r') s += `<line x1="${X(p.slice(0, -1))}" y1="${Y(p.slice(0, -1)) + 23}" x2="${X(p)}" y2="${Y(p) - 23}"/>`; });
      Object.keys(depth).forEach(p => {
        const v = value(p), leaf = !splits[p], pr = leaf && isPrime(v), can = leaf && !pr && v > 3;
        s += `<g class="node${pr ? ' prime' : ''}${can ? ' can' : ''}${selected === p ? ' sel' : ''}" data-p="${p}" ${can ? `tabindex="0" role="button" aria-label="Split ${v}"` : `aria-label="${v}${pr ? ', prime' : ''}"`}><circle cx="${X(p)}" cy="${Y(p)}" r="23"/><text x="${X(p)}" y="${Y(p) + 7}" text-anchor="middle">${v}</text>${pr ? `<text x="${X(p)}" y="${Y(p) + 40}" text-anchor="middle" class="pl">prime</text>` : ''}</g>`;
      });
      wrap.querySelector('.tb-svg').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Your factor tree">${s}</svg>`;
      wrap.querySelectorAll('.node.can').forEach(g => {
        const act = () => { selected = g.dataset.p; draw(); };
        g.onclick = act; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
      });
      const pick = wrap.querySelector('.tb-pick');
      if (selected) {
        const v = value(selected), pairs = [];
        for (let a = 2; a * a <= v; a++) if (v % a === 0) pairs.push([a, v / a]);
        pick.innerHTML = `<span>Split ${v} into</span>` + pairs.map(([a, b]) => `<button type="button" class="answer-btn" data-a="${a}" data-b="${b}">${a} × ${b}</button>`).join('');
        pick.querySelectorAll('button').forEach(b => { b.onclick = () => { splits[selected] = [Number(b.dataset.a), Number(b.dataset.b)]; order.push(selected); selected = null; draw(); }; });
      } else {
        const comp = leaves().filter(p => !isPrime(value(p)));
        pick.innerHTML = comp.length ? `<span>Tap a composite number in the tree to split it.</span>` : `<span>Every leaf is prime.</span>`;
      }
      wrap.querySelector('.tb-undo').disabled = order.length <= (spec.given || []).length;
    };
    wrap.querySelector('.tb-undo').onclick = () => { if (order.length > (spec.given || []).length) { const p = order.pop(); delete splits[p]; selected = null; draw(); } };
    draw();
    return { el: wrap, get: () => (order.length ? { leaves: leaves().map(value), splits: order.map(p => [p, ...splits[p]]) } : { leaves: [] }) };
  }
  // Repeated-division ladder: choose a prime divisor each step.
  function ladderPart(spec) {
    const wrap = el(`<div class="ladder-builder"><table class="lb-table"></table><div class="lb-pick"></div><div class="lb-msg" aria-live="polite"></div></div>`);
    const divs = []; let q = spec.n;
    const draw = (msg = '') => {
      let rows = '', v = spec.n; divs.forEach(d => { rows += `<tr><td class="dv">${d}</td><td class="qv">${v}</td></tr>`; v /= d; });
      rows += `<tr class="cur"><td class="dv">${v === 1 ? '' : '?'}</td><td class="qv">${v}${v === 1 ? ' <small>stop</small>' : ''}</td></tr>`;
      wrap.querySelector('.lb-table').innerHTML = rows;
      const pick = wrap.querySelector('.lb-pick');
      pick.innerHTML = (q === 1 ? '' : `<span>Divide ${q} by</span>` + spec.primes.map(p => `<button type="button" class="answer-btn" data-p="${p}">${p}</button>`).join('')) + (divs.length ? '<button type="button" class="answer-btn subtle lb-undo">Undo</button>' : '');
      pick.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { const p = Number(b.dataset.p); if (q % p) { draw(`${p} does not divide ${q} exactly. Try another prime.`); return; } divs.push(p); q /= p; draw(); }; });
      const u = pick.querySelector('.lb-undo'); if (u) u.onclick = () => { q *= divs.pop(); draw(); };
      wrap.querySelector('.lb-msg').textContent = msg;
    };
    draw();
    return { el: wrap, get: () => divs.slice() };
  }

  // Interaction carried out on a scene object (strip parts, number-line placement, bars, angles, trays…).
  function scenePart(spec, _p, _i, ctx) {
    const wrap = el(`<div class="scene-part"></div>`);
    const blk = ctx && ctx.scene && ctx.scene.blocks[spec.block];
    let started = false;
    const api = blk && blk.interactive;
    return {
      el: wrap,
      enable(on) {
        if (!api) return;
        if (on && !started) { started = true; const c = api.start(spec, () => {}); if (c) wrap.append(c); }
        if (!on && started) { api.stop(); started = false; wrap.innerHTML = ''; }
      },
      get: () => api ? (api.value ? api.value(spec) : api.get()) : null
    };
  }
  // Choose an equality-preserving operation at each step; each choice reveals its resulting equation.
  function stepsPart(spec) {
    const wrap = el(`<div class="steps-part"><ol class="trail"></ol><div class="opt-group step-opts" role="group"></div><button type="button" class="answer-btn subtle step-undo">Undo last step</button></div>`);
    const chosen = [];
    const draw = () => {
      const trail = wrap.querySelector('.trail');
      trail.innerHTML = `<li class="start">${markup(spec.start)}</li>` + chosen.map((id, i) => { const o = spec.stages[i].options.find(o => o[0] === id); return `<li><span class="op">${markup(o[1])}</span><span class="eqn">${markup((typeof o[2] === 'function' ? o[2](chosen.slice(0, i + 1)) : o[2]) || '')}</span></li>`; }).join('');
      const opts = wrap.querySelector('.step-opts'); opts.innerHTML = '';
      const st = spec.stages[chosen.length];
      if (st) {
        opts.setAttribute('aria-label', st.prompt || 'Next operation');
        opts.append(el(`<span class="ctl-l">${markup(st.prompt || 'Next step:')}</span>`));
        st.options.forEach(([id, lab]) => { const b = el(`<button type="button" class="answer-btn">${markup(lab)}</button>`); b.onclick = () => { chosen.push(id); draw(); }; opts.append(b); });
      } else opts.append(el(`<span class="ctl-l">All steps chosen. Press Check.</span>`));
      wrap.querySelector('.step-undo').disabled = !chosen.length;
    };
    wrap.querySelector('.step-undo').onclick = () => { chosen.pop(); draw(); };
    draw();
    return { el: wrap, get: () => chosen.slice() };
  }

  const PARTS = { single: singlePart, set: setPart, multiset: multisetPart, map: mapPart, pair: pairPart, numbers: numbersPart, expr: exprPart, tree: treePart, ladder: ladderPart, scene: scenePart, steps: stepsPart };

  /* Render the tray for a frame's input. Returns {el, enable(bool), focus}. */
  function render(spec, { onSubmit, onHelp, scene }) {
    const ctx = { scene };
    const tray = el(`<div class="input-tray"></div>`);
    const body = el(`<div class="tray-body"></div>`);
    const foot = el(`<div class="tray-foot"><span class="tray-msg" aria-live="polite"></span></div>`);
    let parts = [];
    const immediate = spec.type === 'single' && !spec.confirm;
    if (immediate) {
      const p = singlePart(spec, v => onSubmit(v), true); body.append(p.el); parts = [p];
    } else if (spec.type === 'form') {
      spec.parts.forEach(part => {
        const sec = el(`<div class="form-part">${part.label ? `<div class="part-label">${markup(part.label)}</div>` : ''}</div>`);
        const p = PARTS[part.type](part, null, false, ctx); sec.append(p.el); body.append(sec); parts.push({ key: part.key, ...p });
      });
    } else {
      const p = PARTS[spec.type](spec, null, false, ctx); body.append(p.el); parts = [p];
    }
    const check = immediate ? null : el(`<button type="button" class="check-btn">Check</button>`);
    const help = el(`<button type="button" class="answer-btn subtle help-btn">I’m not sure</button>`);
    let busy = false;
    if (check) {
      check.onclick = () => {
        if (busy) return;
        const payload = spec.type === 'form' ? Object.fromEntries(parts.map(p => [p.key, p.get()])) : parts[0].get();
        const msg = L.check.incomplete(spec, payload);
        if (msg) { foot.querySelector('.tray-msg').textContent = msg; return; }
        foot.querySelector('.tray-msg').textContent = '';
        busy = true; onSubmit(payload);
      };
      foot.append(check);
    }
    foot.append(help); help.onclick = () => onHelp();
    tray.append(body, foot);
    const enable = on => {
      tray.classList.toggle('disabled', !on);
      parts.forEach(p => p.enable && p.enable(on));
      tray.querySelectorAll('button,input').forEach(b => { b.disabled = !on; });
      if (on) tray.querySelectorAll('.ms-bank button[data-used="1"]').forEach(b => { b.disabled = true; });
    };
    return { el: tray, enable, focus: () => { const f = tray.querySelector('input, button:not(:disabled)'); f && f.focus({ preventScroll: true }); } };
  }
  window.Inputs = { render };
})();
