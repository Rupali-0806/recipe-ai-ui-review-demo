/* Scene library for the chapter capsules: real-life illustrations, fraction strips,
   fraction number lines, angles, clocks, exact geometry, charts, pie charts, tables,
   tallies, pictographs, mean stacks, balances, sorting trays, simulations, place value.
   Blocks may expose `interactive` = { start(part, notify) → controlsEl|null, stop(), get() }. */
(function () {
  'use strict';
  const K = window.SceneKinds;
  const { esc, markup } = window.SceneUtil;
  const NS = 'http://www.w3.org/2000/svg';
  const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const toNum = a => { if (typeof a === 'number') return a; const r = window.Lesson.rational.parse(String(a)); return r ? r.n / r.d : Number(a); };
  const icon = (n, o) => window.Icons.svg(n, o);
  const btn = (label, cls = '') => h(`<button type="button" class="answer-btn ${cls}">${label}</button>`);
  const fmtNum = v => { const s = Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : String(+v.toFixed(2)); return s.replace('-', '−'); };
  const fracLabel = (k, d, reduce) => { if (k === 0) return '0'; if (reduce) { const g = window.Lesson.rational.gcd(k, d); k /= g; d /= g; } if (d === 1) return String(k); return `${k}/${d}`; };
  const tween = (scene, ms, step, done) => {
    const dur = scene.t(ms); if (dur <= 8) { step(1); done && done(); return; }
    const t0 = performance.now();
    const f = now => { if (!scene.alive) return; const p = Math.min(1, (now - t0) / dur); step(p * p * (3 - 2 * p)); if (p < 1) requestAnimationFrame(f); else done && done(); };
    requestAnimationFrame(f);
  };
  const svgFrac = (x, y, label, cls = 'fl-l', size = 18) => {
    const m = String(label).match(/^(\d+)\/(\d+)$/);
    if (!m) return `<text x="${x}" y="${y + 6}" text-anchor="middle" class="${cls}" font-size="${size}">${esc(label)}</text>`;
    return `<g class="${cls}"><text x="${x}" y="${y - 3}" text-anchor="middle" font-size="${size - 2}">${m[1]}</text><line x1="${x - 9}" x2="${x + 9}" y1="${y + 1}" y2="${y + 1}" stroke="currentColor" stroke-width="1.6"/><text x="${x}" y="${y + size}" text-anchor="middle" font-size="${size - 2}">${m[2]}</text></g>`;
  };

  /* ---------------- props: real-life illustrations ---------------- */
  K.props = (def) => {
    const el = h(`<div class="blk props ${esc(def.cls || '')}" data-id="${esc(def.id)}"></div>`);
    el.innerHTML = def.items.map(([pid, name, cap, o = {}]) => `<figure class="prop${o.hidden || def.hideAll ? ' is-hidden' : ''}" data-id="${esc(pid)}" style="--s:${o.size || def.size || 96}px">${icon(name, o)}${cap ? `<figcaption>${markup(cap)}</figcaption>` : ''}</figure>`).join('');
    return { el, act: () => null };
  };

  /* ---------------- collection: countable real objects, equal groups ---------------- */
  K.collection = (def, scene) => {
    const el = h(`<div class="blk collection" data-id="${esc(def.id)}"></div>`);
    let n = def.n, groups = def.groups || 0, sel = new Set(), cardSel = def.select || 0, pick = false, notify = null;
    const unit = def.unit || 'objects';
    const render = (fresh = 0) => {
      const it = k => `<span class="obj${k >= n - fresh ? ' new' : ''}" data-id="${esc(def.id)}.${k}">${icon(def.icon || 'orange')}</span>`;
      let html = '';
      if (!groups) html = `<div class="objs" style="--cols:${def.cols || Math.min(n, 8)}">${Array.from({ length: n }, (_, k) => it(k)).join('')}</div>`;
      else {
        const size = Math.floor(n / groups); let k = 0;
        html = `<div class="ogroups">` + Array.from({ length: groups }, (_, g) => `<button type="button" class="ogrp${sel.has(g) ? ' sel' : ''}" data-g="${g}" ${pick ? '' : 'tabindex="-1"'} aria-pressed="${sel.has(g)}" aria-label="Group ${g + 1} of ${size} ${unit}">${Array.from({ length: size }, () => it(k++)).join('')}</button>`).join('') + `</div>`;
        const rest = n - size * groups; if (rest) html += `<div class="objs extra">${Array.from({ length: rest }, () => it(k++)).join('')}</div>`;
      }
      const selCount = groups ? [...sel].length * Math.floor(n / groups) : 0;
      html += `<div class="cnt-l">${groups ? `${groups} equal group${groups === 1 ? '' : 's'} of ${Math.floor(n / groups)}` : `${n} ${esc(unit)}`}${sel.size ? ` · <b>selected: ${sel.size} group${sel.size === 1 ? '' : 's'} = ${selCount} ${esc(unit)}</b>` : ''}</div>`;
      el.innerHTML = html;
      el.querySelectorAll('.ogrp').forEach(b => { b.disabled = !pick; b.onclick = () => { const g = +b.dataset.g; sel.has(g) ? sel.delete(g) : sel.add(g); render(); notify && notify(); }; });
    };
    render();
    return {
      el,
      act(verb, args, instant) {
        if (verb === 'groups') { groups = toNum(args[0]); sel.clear(); render(); return instant ? 0 : 700; }
        if (verb === 'ungroup') { groups = 0; sel.clear(); render(); return instant ? 0 : 400; }
        if (verb === 'selg') { sel = new Set(args.map(toNum)); render(); return instant ? 0 : 450; }
        if (verb === 'clearsel') { sel.clear(); render(); return 0; }
        if (verb === 'count') { const nn = toNum(args[0]), fr = Math.max(0, nn - n); n = nn; render(instant ? 0 : fr); return instant ? 0 : 600; }
        return null;
      },
      interactive: {
        start(part, ntf) {
          notify = ntf; pick = true; render();
          if (!part.chooseGroups) return null;
          const c = h(`<div class="opt-group" role="group" aria-label="Number of equal groups"><span class="ctl-l">Make</span></div>`);
          part.chooseGroups.forEach(g => { const b = btn(`${g} groups`); b.onclick = () => { groups = g; sel.clear(); render(); c.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); ntf(); }; c.append(b); });
          return c;
        },
        stop() { pick = false; render(); },
        get() { return { groups, selected: sel.size, count: groups ? sel.size * Math.floor(n / groups) : 0 }; }
      }
    };
  };

  /* ---------------- strip: fraction bar of one whole ---------------- */
  K.strip = (def, scene) => {
    const el = h(`<div class="blk strip-wrap${def.hidden ? ' is-hidden' : ''}" data-id="${esc(def.id)}" style="max-width:${Math.round(760 * Math.min(1, ((def.len || 1) * 560 + 110) / 670))}px"></div>`);
    const L0 = def.len || 1, W = 560 * L0, H = 64, X = 20, Y = 34;
    let widths = def.widths ? def.widths.slice() : Array(def.parts || 1).fill(1);
    let amt = def.amount !== undefined ? toNum(def.amount) : (def.shade || 0) / widths.length;
    let sel = new Set(def.sel || []), overlay = 0, label = def.label === undefined ? 'auto' : def.label, pick = false, notify = null, marks = [];
    const edges = () => { const tot = widths.reduce((a, b) => a + b, 0); let acc = 0; return [0, ...widths.map(w => (acc += w) / tot)]; };
    const render = () => {
      const e = edges();
      let s = `<rect x="${X}" y="${Y}" width="${W}" height="${H}" class="st-whole"/>`;
      if (amt > 0) s += `<rect x="${X}" y="${Y}" width="${W * Math.min(1, amt)}" height="${H}" class="st-amt"/>`;
      widths.forEach((_, i) => { s += `<rect x="${X + W * e[i]}" y="${Y}" width="${W * (e[i + 1] - e[i])}" height="${H}" class="st-part${sel.has(i) ? ' sel' : ''}${pick ? ' pickable' : ''}" data-i="${i}" ${pick ? `tabindex="0" role="button" aria-pressed="${sel.has(i)}" aria-label="Part ${i + 1}"` : ''}/>`; });
      e.slice(1, -1).forEach(f => { s += `<line x1="${X + W * f}" x2="${X + W * f}" y1="${Y}" y2="${Y + H}" class="st-cut"/>`; });
      if (overlay) for (let k = 1; k < overlay; k++) s += `<line x1="${X + W * k / overlay}" x2="${X + W * k / overlay}" y1="${Y - 6}" y2="${Y + H + 6}" class="st-ovl"/>`;
      s += `<rect x="${X}" y="${Y}" width="${W}" height="${H}" class="st-outline"/>`;
      marks.forEach(([f, t]) => { s += `<path d="M${X + W * f} ${Y - 4} v-10" class="st-mk"/><text x="${X + W * f}" y="${Y - 18}" text-anchor="middle" class="st-mt">${esc(t)}</text>`; });
      const n = sel.size ? sel.size : Math.round(amt * widths.length * 1000) / 1000;
      const lab = label === 'auto' ? (Number.isInteger(n) ? `${n}/${widths.length}` : '') : label;
      if (def.title) s += `<text x="${X}" y="${Y + H + 24}" class="st-title">${esc(def.title)}</text>`;
      const lx = X + W + 46;
      el.innerHTML = `<svg viewBox="0 0 ${W + 110} ${H + 66}" role="${pick ? 'group' : 'img'}" aria-label="${esc(def.aria || 'Fraction strip')}">${s}${lab && label !== 'none' ? svgFrac(lx, Y + H / 2 - 4, lab, 'st-lab', 24) : ''}</svg>`;
      el.querySelectorAll('.st-part.pickable').forEach(r => {
        const tog = () => { const i = +r.dataset.i; sel.has(i) ? sel.delete(i) : sel.add(i); render(); notify && notify(); };
        r.addEventListener('click', tog); r.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tog(); } });
      });
    };
    render();
    return {
      el,
      act(verb, args, instant) {
        switch (verb) {
          case 'parts': widths = Array(toNum(args[0])).fill(1); sel.clear(); render(); return instant ? 0 : 600;
          case 'unequal': widths = args.map(toNum); sel.clear(); render(); return instant ? 0 : 600;
          case 'shade': { const k = toNum(args[0]); const e = edges(); const target = e[k]; if (instant) { amt = target; render(); return 0; } const a0 = amt; tween(scene, 600, p => { amt = a0 + (target - a0) * p; render(); }); return 650; }
          case 'amt': { const target = toNum(args[0]); if (instant) { amt = target; render(); return 0; } const a0 = amt; tween(scene, 600, p => { amt = a0 + (target - a0) * p; render(); }); return 650; }
          case 'sel': args.forEach(a => sel.add(toNum(a))); render(); return instant ? 0 : 350;
          case 'clearsel': sel.clear(); render(); return 0;
          case 'overlay': overlay = toNum(args[0]); render(); return instant ? 0 : 500;
          case 'label': label = args[0]; render(); return instant ? 0 : 300;
          case 'mark': marks = marks.filter(m => m[0] !== toNum(args[0])); marks.push([toNum(args[0]), args[1] || '']); render(); return instant ? 0 : 250;
        }
        return null;
      },
      interactive: {
        start(part, ntf) { notify = ntf; pick = true; render(); return null; },
        stop() { pick = false; render(); },
        get() { return [...sel].sort((a, b) => a - b); }
      }
    };
  };

  /* ---------------- fline: number line with fractional ticks ---------------- */
  K.fline = (def, scene) => {
    const el = h(`<div class="blk fline${def.hidden ? ' is-hidden' : ''}" data-id="${esc(def.id)}"></div>`);
    const min = toNum(def.min || 0), max = toNum(def.max || 1), den = def.den || 4, W = 860, H = 150, ax = 74;
    const X = v => 40 + (v - min) / (max - min) * (W - 80);
    let labels = def.labels || 'int', pts = [], hops = [], hls = [], pick = false, items = [], cur = null, placed = {}, notify = null;
    const render = () => {
      let s = `<line x1="24" x2="${W - 24}" y1="${ax}" y2="${ax}" class="fl-axis"/>`;
      hls.forEach(([a, b]) => { s += `<rect x="${X(a)}" y="${ax - 9}" width="${X(b) - X(a)}" height="18" class="fl-hl"/>`; });
      for (let k = Math.round(min * den); k <= Math.round(max * den); k++) {
        const v = k / den, x = X(v), whole = k % den === 0;
        s += `<g class="fl-tick${pick ? ' pickable' : ''}" data-v="${v}" ${pick ? `tabindex="0" role="button" aria-label="Place at ${fracLabel(k, den, def.reduce)}"` : ''}><rect x="${x - 14}" y="${ax - 26}" width="28" height="52" class="hit"/><line x1="${x}" x2="${x}" y1="${ax - (whole ? 14 : 9)}" y2="${ax + (whole ? 14 : 9)}" class="${whole ? 'whole' : ''}"/>`;
        if (whole) s += `<text x="${x}" y="${ax + 40}" text-anchor="middle" class="fl-int">${k / den}</text>`;
        else if (labels === 'frac') s += svgFrac(x, ax + 34, fracLabel(k, den, def.reduce), 'fl-l', 17);
        else if (labels === 'dec') s += `<text x="${x}" y="${ax + 38}" text-anchor="middle" class="fl-l">${fmtNum(v)}</text>`;
        s += `</g>`;
      }
      hops.forEach(([a, b], i) => { const x1 = X(a), x2 = X(b); s += `<path d="M${x1} ${ax - 8} Q${(x1 + x2) / 2} ${ax - 44} ${x2} ${ax - 8}" class="fl-hop" pathLength="1"/>`; });
      pts.forEach(([v, lab, cls]) => { s += `<circle cx="${X(v)}" cy="${ax}" r="9" class="fl-pt ${cls || ''}"/>${lab ? `<text x="${X(v)}" y="${ax - 50}" text-anchor="middle" class="fl-pl">${esc(lab)}</text>` : ''}`; });
      Object.entries(placed).forEach(([key, v]) => { const it = items.find(i => i[0] === key); s += `<circle cx="${X(v)}" cy="${ax}" r="10" class="fl-pt placed"/><text x="${X(v)}" y="${ax - 50}" text-anchor="middle" class="fl-pl placed">${esc(String(it ? it[1] : key).split('[[').join('').split(']]').join(''))}</text>`; });
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="${pick ? 'group' : 'img'}" aria-label="${esc(def.aria || 'Number line')}">${def.unitLabel ? `<text x="${W - 30}" y="${ax - 30}" text-anchor="end" class="fl-unit">${esc(def.unitLabel)}</text>` : ''}${s}</svg>`;
      el.querySelectorAll('.fl-tick.pickable').forEach(g => {
        const put = () => { if (!cur) return; placed[cur] = +g.dataset.v; const idx = items.findIndex(i => i[0] === cur); const nxt = items.find((it, j) => j > idx && placed[it[0]] === undefined); render(); notify && notify(nxt ? nxt[0] : cur); };
        g.addEventListener('click', put); g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); put(); } });
      });
    };
    render();
    return {
      el,
      act(verb, args, instant) {
        switch (verb) {
          case 'pt': pts = pts.filter(p => Math.abs(p[0] - toNum(args[0])) > 1e-9 || p[2] !== (args[2] || '')); pts.push([toNum(args[0]), args[1] || '', args[2] || '']); render(); return instant ? 0 : 350;
          case 'clearpts': pts = []; render(); return 0;
          case 'labels': labels = args[0]; render(); return instant ? 0 : 300;
          case 'span': hls.push([toNum(args[0]), toNum(args[1])]); render(); return instant ? 0 : 350;
          case 'clearspan': hls = []; render(); return 0;
          case 'hop': {
            const a = toNum(args[0]), b = toNum(args[1]), dir = Math.sign(b - a), steps = Math.round(Math.abs(b - a) * den);
            const list = Array.from({ length: steps }, (_, i) => [a + dir * i / den, a + dir * (i + 1) / den]);
            if (instant) { hops.push(...list); render(); return 0; }
            const per = scene.t(420); list.forEach((hp, i) => scene.later(i * per, () => { hops.push(hp); render(); }));
            return steps * per + 80;
          }
          case 'clearhops': hops = []; render(); return 0;
        }
        return null;
      },
      interactive: {
        start(part, ntf) {
          items = part.items; cur = items[0][0]; placed = {}; pick = true; notify = (nk) => { if (nk) cur = nk; paint(); ntf(); }; render();
          const c = h(`<div class="opt-group" role="radiogroup" aria-label="Choose what to place"><span class="ctl-l">Place</span></div>`);
          const paint = () => c.querySelectorAll('button').forEach(b => { b.classList.toggle('sel', b.dataset.k === cur); b.setAttribute('aria-checked', b.dataset.k === cur); b.querySelector('em').textContent = placed[b.dataset.k] !== undefined ? ' ✓' : ''; });
          items.forEach(([k, lab]) => { const b = h(`<button type="button" class="answer-btn" role="radio" data-k="${esc(k)}">${markup(lab)}<em></em></button>`); b.onclick = () => { cur = k; paint(); }; c.append(b); });
          paint(); return c;
        },
        stop() { pick = false; render(); },
        get() { return { ...placed }; }
      }
    };
  };

  /* ---------------- angle: arms, a door seen from above, or a turning arrow ---------------- */
  K.angle = (def, scene) => {
    const el = h(`<div class="blk angle${def.hidden ? ' is-hidden' : ''}" data-id="${esc(def.id)}"${def.maxw ? ` style="width:min(100%,${def.maxw}px)"` : ''}></div>`);
    const kind = def.type || 'arms', W = def.w || 460, H = def.h || 320;
    const st = { deg: def.deg !== undefined ? def.deg : 90, len: def.len || 170, len1: def.len1 || 190, base: def.base || 0, heading: def.heading || 0, tester: !!def.tester, showDeg: !!def.showDeg, arc: def.arc !== false, ghosts: [], ghostHead: def.ghostHead !== undefined ? def.ghostHead : null, label: def.label || '' };
    const V = kind === 'arms' ? [def.vx || 150, def.vy || H - 70] : [W / 2, H / 2];
    let pick = false;
    const pt = (deg, r) => [V[0] + r * Math.cos(deg * Math.PI / 180), V[1] - r * Math.sin(deg * Math.PI / 180)];
    const arcPath = (a1, a2, r) => { const [x1, y1] = pt(a1, r), [x2, y2] = pt(a2, r); const large = Math.abs(a2 - a1) > 180 ? 1 : 0; return `M${x1} ${y1} A${r} ${r} 0 ${large} 0 ${x2} ${y2}`; };
    const render = () => {
      let s = '';
      if (kind === 'arrow') {
        const comp = (hd) => 90 - hd; // compass heading (0 up, clockwise) → math angle
        s += `<circle cx="${V[0]}" cy="${V[1]}" r="128" class="ang-ring"/>`;
        [['up', 0], ['right', 90], ['down', 180], ['left', 270]].forEach(([t, hd]) => { const [x, y] = pt(comp(hd), 146); s += `<text x="${x}" y="${y + 5}" text-anchor="middle" class="ang-dir">${t}</text>`; });
        if (st.ghostHead !== null) { const [gx, gy] = pt(comp(st.ghostHead), 112); s += `<line x1="${V[0]}" y1="${V[1]}" x2="${gx}" y2="${gy}" class="ang-ghost"/>`; }
        if (st.ghostHead !== null && Math.abs(st.heading - st.ghostHead) > 0.5) {
          const a1 = comp(st.ghostHead), a2 = comp(st.heading), r = 60, cw = st.heading > st.ghostHead;
          const [x1, y1] = pt(a1, r), [x2, y2] = pt(a2, r), sweep = Math.abs(st.heading - st.ghostHead);
          s += sweep >= 359.5 ? `<circle cx="${V[0]}" cy="${V[1]}" r="${r}" class="ang-turn"/>` : `<path d="M${x1} ${y1} A${r} ${r} 0 ${sweep > 180 ? 1 : 0} ${cw ? 1 : 0} ${x2} ${y2}" class="ang-turn"/>`;
        }
        const [ax, ay] = pt(comp(st.heading), 112), [hx1, hy1] = pt(comp(st.heading) + 158, 22), [hx2, hy2] = pt(comp(st.heading) - 158, 22);
        s += `<line x1="${V[0]}" y1="${V[1]}" x2="${ax}" y2="${ay}" class="ang-arrow"/><path d="M${ax} ${ay} L${ax + (hx1 - V[0])} ${ay + (hy1 - V[1])} L${ax + (hx2 - V[0])} ${ay + (hy2 - V[1])} Z" class="ang-head"/>`;
        s += `<circle cx="${V[0]}" cy="${V[1]}" r="8" class="ang-vertex" data-id="${esc(def.id)}.v"/>`;
      } else {
        const a1 = st.base, a2 = st.base + st.deg;
        if (kind === 'door') {
          const [wx, wy] = pt(a1 + 180, 120); const [wx2, wy2] = pt(a1, 6);
          s += `<line x1="${wx}" y1="${wy}" x2="${V[0]}" y2="${V[1]}" class="door-wall"/>`;
          const [cx, cy] = pt(a1, st.len); s += `<line x1="${V[0]}" y1="${V[1]}" x2="${cx}" y2="${cy}" class="ang-ghost"/>`;
          const [dx, dy] = pt(a2, st.len); s += `<line x1="${V[0]}" y1="${V[1]}" x2="${dx}" y2="${dy}" class="door-panel"/>`;
          void wx2; void wy2;
        } else {
          st.ghosts.forEach(([g, l]) => { const [gx, gy] = pt(st.base + g, l); s += `<line x1="${V[0]}" y1="${V[1]}" x2="${gx}" y2="${gy}" class="ang-ghost"/>`; });
          const [x1, y1] = pt(a1, st.len1), [x2, y2] = pt(a2, st.len);
          s += `<line x1="${V[0]}" y1="${V[1]}" x2="${x1}" y2="${y1}" class="ang-arm" data-id="${esc(def.id)}.a1"/><line x1="${V[0]}" y1="${V[1]}" x2="${x2}" y2="${y2}" class="ang-arm arm2" data-id="${esc(def.id)}.a2"/>`;
          s += `<circle cx="${x1}" cy="${y1}" r="5" class="ang-end"/><circle cx="${x2}" cy="${y2}" r="5" class="ang-end"/>`;
        }
        if (st.tester) { const p = (d, r) => pt(a1 + d, r).join(' '); s += `<path d="M${V[0]} ${V[1]} L${p(0, 80)} L${pt(a1, 80)[0] + (pt(a1 + 90, 80)[0] - V[0])} ${pt(a1, 80)[1] + (pt(a1 + 90, 80)[1] - V[1])} L${p(90, 80)} Z" class="ang-tester"/>`; }
        if (st.arc && Math.abs(st.deg) > 0.5) {
          if (Math.abs(st.deg - 90) < 0.5 && !def.noSquare) { const s1 = pt(a1, 24), s2 = pt(a2, 24); s += `<path d="M${s1[0]} ${s1[1]} L${s1[0] + (s2[0] - V[0])} ${s1[1] + (s2[1] - V[1])} L${s2[0]} ${s2[1]}" class="ang-sq"/>`; }
          else s += `<path d="${arcPath(a1, a2, 42)}" class="ang-arc"/>`;
          if (st.showDeg) { const [lx, ly] = pt(a1 + st.deg / 2, 70); s += `<text x="${lx}" y="${ly + 6}" text-anchor="middle" class="ang-deg">${Math.round(st.deg)}°</text>`; }
        }
        s += `<circle cx="${V[0]}" cy="${V[1]}" r="7" class="ang-vertex" data-id="${esc(def.id)}.v"/>`;
        if (kind === 'door') s += `<text x="${V[0] - 14}" y="${V[1] + 26}" class="ang-cap">hinge</text>`;
      }
      if (st.label) s += `<text x="${W / 2}" y="${H - 12}" text-anchor="middle" class="ang-cap">${esc(st.label)}</text>`;
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(def.aria || 'Angle')}">${s}</svg>`;
    };
    render();
    const anim = (key, target, ms = 700) => { const a0 = st[key]; tween(scene, ms, p => { st[key] = a0 + (target - a0) * p; render(); }); return scene.t(ms) + 60; };
    return {
      el,
      act(verb, args, instant) {
        const v = toNum(args[0]);
        switch (verb) {
          case 'rot': if (instant) { st.deg = v; render(); return 0; } return anim('deg', v);
          case 'len': if (instant) { st.len = v; render(); return 0; } return anim('len', v);
          case 'base': if (instant) { st.base = v; render(); return 0; } return anim('base', v, 900);
          case 'head': if (instant) { st.heading = v; render(); return 0; } return anim('heading', v, 900);
          case 'ghosthead': st.ghostHead = args[0] === 'none' ? null : v; render(); return 0;
          case 'ghost': st.ghosts.push([st.deg, st.len]); render(); return 0;
          case 'clearghost': st.ghosts = []; render(); return 0;
          case 'tester': st.tester = args[0] !== 'off'; render(); return instant ? 0 : 400;
          case 'showdeg': st.showDeg = args[0] !== 'off'; render(); return instant ? 0 : 300;
          case 'arc': st.arc = args[0] !== 'off'; render(); return 0;
          case 'caption': st.label = args.join(' '); render(); return instant ? 0 : 250;
        }
        return null;
      },
      interactive: {
        start(part, ntf) {
          pick = true;
          const c = h(`<div class="opt-group ctl" role="group" aria-label="Controls"></div>`);
          const add = (label, fn) => { const b = btn(label); b.onclick = () => { fn(); render(); ntf(); }; c.append(b); };
          if (part.mode === 'turn') {
            st.ghostHead = st.ghostHead === null ? st.heading : st.ghostHead;
            add('↻ Quarter turn clockwise', () => anim('heading', Math.round(st.heading / 90) * 90 + 90, 600));
            add('↺ Quarter turn anticlockwise', () => anim('heading', Math.round(st.heading / 90) * 90 - 90, 600));
            add('Start again', () => { st.heading = st.ghostHead; });
          } else {
            const step = part.step || 15;
            if (part.mode !== 'length') {
              add('◀ Close the opening', () => anim('deg', Math.max(step, Math.round(st.deg / step) * step - step), 350));
              add('Open wider ▶', () => anim('deg', Math.min(part.maxDeg || 180, Math.round(st.deg / step) * step + step), 350));
              if (part.snapRight) add('Snap to a right angle', () => anim('deg', 90, 350));
            }
            if (part.mode === 'length' || part.mode === 'both') {
              add('Shorter arm', () => anim('len', Math.max(80, st.len - 40), 350));
              add('Longer arm', () => anim('len', Math.min(260, st.len + 40), 350));
            }
          }
          return c;
        },
        stop() { pick = false; },
        get() { return { deg: Math.round(st.deg), len: Math.round(st.len), heading: ((Math.round(st.heading) % 360) + 360) % 360, turned: Math.round(st.heading - (st.ghostHead || 0)) }; }
      }
    };
  };

  /* ---------------- clock face ---------------- */
  K.clock = (def, scene) => {
    const el = h(`<div class="blk clock${def.hidden ? ' is-hidden' : ''}" data-id="${esc(def.id)}"></div>`);
    let hr = def.h || 3, arc = def.arc !== false; const R = 92, C = 110;
    const render = () => {
      const ha = hr * 30, P = (a, r) => [C + r * Math.sin(a * Math.PI / 180), C - r * Math.cos(a * Math.PI / 180)];
      let s = `<circle cx="${C}" cy="${C}" r="${R + 8}" class="ck-face"/>`;
      for (let i = 1; i <= 12; i++) { const [x, y] = P(i * 30, R - 14); s += `<text x="${x}" y="${y + 6}" text-anchor="middle" class="ck-n">${i}</text>`; }
      const small = Math.min(ha % 360, 360 - ha % 360);
      if (arc && small > 0.5) {
        const from = ha % 360 <= 180 ? 0 : ha % 360, to = ha % 360 <= 180 ? ha % 360 : 360;
        const [x1, y1] = P(from, 40), [x2, y2] = P(to, 40);
        s += `<path d="M${C} ${C} L${x1} ${y1} A40 40 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2} Z" class="ck-arc"/>`;
      }
      const [mx, my] = P(0, R - 22), [hx, hy] = P(ha, R - 40);
      s += `<line x1="${C}" y1="${C}" x2="${mx}" y2="${my}" class="ck-min"/><line x1="${C}" y1="${C}" x2="${hx}" y2="${hy}" class="ck-hr"/><circle cx="${C}" cy="${C}" r="6" class="ck-c"/>`;
      el.innerHTML = `<svg viewBox="0 0 220 230" role="img" aria-label="Clock showing ${Math.round(hr)} o’clock">${s}</svg><div class="ck-l">${def.caption || Math.round(hr) + ' o’clock'}</div>`;
    };
    render();
    return { el, act(verb, args, instant) {
      if (verb === 'time') { const t = toNum(args[0]); if (instant) { hr = t; render(); return 0; } const h0 = hr; tween(scene, 800, p => { hr = h0 + (t - h0) * p; render(); }); return scene.t(800) + 50; }
      if (verb === 'arc') { arc = args[0] !== 'off'; render(); return 0; }
      return null; } };
  };

  /* ---------------- geo: exact geometry from coordinates (y up) ---------------- */
  K.geo = (def, scene) => {
    const el = h(`<div class="blk geo${def.hidden ? ' is-hidden' : ''}" data-id="${esc(def.id)}"${def.maxw ? ` style="width:min(100%,${def.maxw}px)"` : ''}></div>`);
    const W = def.w || 520, H = def.h || 340, Y = y => H - y;
    const P = p => `${p[0]} ${Y(p[1])}`;
    const pick = { on: false, ids: [], multi: false, sel: new Set() };
    const shifts = {};
    const item = it => {
      const cls = `g-${it.t} ${it.cls || ''}${it.hidden ? ' is-hidden' : ''}`;
      const tr = shifts[it.id] ? ` style="transform:translate(${shifts[it.id][0]}px,${-shifts[it.id][1]}px)"` : '';
      let inner = '';
      switch (it.t) {
        case 'seg': inner = `<line x1="${it.a[0]}" y1="${Y(it.a[1])}" x2="${it.b[0]}" y2="${Y(it.b[1])}"/>`; break;
        case 'line': case 'ray': {
          const dx = it.b[0] - it.a[0], dy = it.b[1] - it.a[1], L0 = Math.hypot(dx, dy), ux = dx / L0, uy = dy / L0, ext = it.ext || 2000;
          const s0 = it.t === 'line' ? [it.a[0] - ux * ext, it.a[1] - uy * ext] : it.a, s1 = [it.b[0] + ux * (it.over || 0), it.b[1] + uy * (it.over || 0)];
          const far = it.t === 'line' ? [it.a[0] + ux * ext, it.a[1] + uy * ext] : s1;
          inner = `<line x1="${s0[0]}" y1="${Y(s0[1])}" x2="${far[0]}" y2="${Y(far[1])}"/>`;
          if (it.t === 'ray' || it.arrows) { const tip = it.t === 'ray' ? s1 : [it.b[0], it.b[1]]; const l = [tip[0] - ux * 14 - uy * 7, tip[1] - uy * 14 + ux * 7], r = [tip[0] - ux * 14 + uy * 7, tip[1] - uy * 14 - ux * 7]; inner += `<path d="M${P(tip)} L${P(l)} L${P(r)} Z" class="g-head"/>`; if (it.arrows === 2) { const t2 = it.a; const l2 = [t2[0] + ux * 14 - uy * 7, t2[1] + uy * 14 + ux * 7], r2 = [t2[0] + ux * 14 + uy * 7, t2[1] + uy * 14 - ux * 7]; inner += `<path d="M${P(t2)} L${P(l2)} L${P(r2)} Z" class="g-head"/>`; } }
          break;
        }
        case 'pt': inner = `<circle cx="${it.p[0]}" cy="${Y(it.p[1])}" r="${it.r || 5}"/>` + (it.label ? `<text x="${it.p[0] + (it.dx || 10)}" y="${Y(it.p[1]) + (it.dy !== undefined ? -it.dy : -10)}" class="g-lab">${esc(it.label)}</text>` : ''); break;
        case 'arc': case 'wedge': {
          const r = it.r || 34, a1 = it.a1 * Math.PI / 180, a2 = it.a2 * Math.PI / 180;
          const p1 = [it.c[0] + r * Math.cos(a1), it.c[1] + r * Math.sin(a1)], p2 = [it.c[0] + r * Math.cos(a2), it.c[1] + r * Math.sin(a2)];
          const large = ((it.a2 - it.a1) % 360 + 360) % 360 > 180 ? 1 : 0;
          inner = it.t === 'wedge' ? `<path d="M${P(it.c)} L${P(p1)} A${r} ${r} 0 ${large} 0 ${P(p2)} Z"/>` : `<path d="M${P(p1)} A${r} ${r} 0 ${large} 0 ${P(p2)}" fill="none"/>`;
          if (it.label) { const am = (it.a1 + ((it.a2 - it.a1 + 360) % 360) / 2) * Math.PI / 180, lr = it.lr || r + 18; inner += `<text x="${it.c[0] + lr * Math.cos(am)}" y="${Y(it.c[1] + lr * Math.sin(am)) + 6}" text-anchor="middle" class="g-alab">${esc(it.label)}</text>`; }
          break;
        }
        case 'right': { const s = it.s || 16, a = it.a1 * Math.PI / 180, b = (it.a1 + 90) * Math.PI / 180; const p1 = [it.c[0] + s * Math.cos(a), it.c[1] + s * Math.sin(a)], p3 = [it.c[0] + s * Math.cos(b), it.c[1] + s * Math.sin(b)], p2 = [p1[0] + s * Math.cos(b), p1[1] + s * Math.sin(b)]; inner = `<path d="M${P(p1)} L${P(p2)} L${P(p3)}" fill="none"/>`; break; }
        case 'tick': { const mx = (it.a[0] + it.b[0]) / 2, my = (it.a[1] + it.b[1]) / 2, dx = it.b[0] - it.a[0], dy = it.b[1] - it.a[1], L0 = Math.hypot(dx, dy), nx = -dy / L0, ny = dx / L0, ux = dx / L0, uy = dy / L0; for (let k = 0; k < (it.n || 1); k++) { const o = (k - ((it.n || 1) - 1) / 2) * 6; inner += `<line x1="${mx + ux * o - nx * 7}" y1="${Y(my + uy * o - ny * 7)}" x2="${mx + ux * o + nx * 7}" y2="${Y(my + uy * o + ny * 7)}"/>`; } break; }
        case 'par': { const t0 = it.at || 0.5, mx = it.a[0] + (it.b[0] - it.a[0]) * t0, my = it.a[1] + (it.b[1] - it.a[1]) * t0, dx = it.b[0] - it.a[0], dy = it.b[1] - it.a[1], L0 = Math.hypot(dx, dy), ux = dx / L0, uy = dy / L0; for (let k = 0; k < (it.n || 1); k++) { const o = k * 9; const tip = [mx + ux * (o + 6), my + uy * (o + 6)], l = [tip[0] - ux * 9 - uy * 6, tip[1] - uy * 9 + ux * 6], r = [tip[0] - ux * 9 + uy * 6, tip[1] - uy * 9 - ux * 6]; inner += `<path d="M${P(l)} L${P(tip)} L${P(r)}" fill="none"/>`; } break; }
        case 'poly': inner = `<path d="M${it.pts.map(P).join(' L')} Z"/>`; break;
        case 'path': inner = `<path d="M${it.pts.map(P).join(' L')}" fill="none"/>`; break;
        case 'text': inner = `<text x="${it.at[0]}" y="${Y(it.at[1])}" text-anchor="${it.anchor || 'middle'}" class="g-txt">${markup(it.str)}</text>`; break;
        case 'icon': inner = `<g transform="translate(${it.at[0] - (it.size || 60) / 2} ${Y(it.at[1]) - (it.size || 60) / 2}) scale(${(it.size || 60) / 100})">${window.Icons.raw[it.name] ? window.Icons.raw[it.name](it) : ''}</g>`; break;
        case 'sq': { inner = `<path d="M${it.pts.map(P).join(' L')} Z"/>` + (it.label ? `<text x="${it.pts.reduce((a, p) => a + p[0], 0) / 4}" y="${Y(it.pts.reduce((a, p) => a + p[1], 0) / 4) + 7}" text-anchor="middle" class="g-sqlab">${esc(it.label)}</text>` : ''); break; }
      }
      const pk = pick.on && pick.ids.includes(it.id);
      return `<g class="${cls}${pk ? ' pickable' : ''}${pick.sel.has(it.id) ? ' picked' : ''}" data-id="${esc(it.id || '')}"${tr}${pk ? ` tabindex="0" role="button" aria-pressed="${pick.sel.has(it.id)}" aria-label="${esc(it.aria || it.label || it.id)}"` : ''}>${inner}</g>`;
    };
    let rot = def.rotate || 0;
    const render = () => {
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="${pick.on ? 'group' : 'img'}" aria-label="${esc(def.aria || 'Diagram')}"><g class="g-root" style="transform-origin:${W / 2}px ${H / 2}px;transform:rotate(${-rot}deg)">${def.items.map(item).join('')}</g></svg>`;
      el.querySelectorAll('.pickable').forEach(g => {
        const tog = () => { const id = g.dataset.id; if (pick.multi) { pick.sel.has(id) ? pick.sel.delete(id) : pick.sel.add(id); } else { pick.sel = new Set([id]); } render(); pick.notify && pick.notify(); };
        g.addEventListener('click', tog); g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tog(); } });
      });
    };
    render();
    return {
      el,
      act(verb, args, instant) {
        if (verb === 'rotate') { const t = toNum(args[0]); if (instant) { rot = t; render(); return 0; } const r0 = rot; tween(scene, 900, p => { rot = r0 + (t - r0) * p; render(); }); return scene.t(900) + 60; }
        if (verb === 'shift') { const id = args[0], dx = toNum(args[1]), dy = toNum(args[2]); shifts[id] = [dx, dy]; render(); return instant ? 0 : 650; }
        if (verb === 'unshift') { delete shifts[args[0]]; render(); return instant ? 0 : 500; }
        return null;
      },
      interactive: {
        start(part, ntf) { pick.on = true; pick.ids = part.ids; pick.multi = !!part.multi; pick.sel = new Set(); pick.notify = ntf; render(); return null; },
        stop() { pick.on = false; render(); },
        get() { return pick.multi ? [...pick.sel].sort() : ([...pick.sel][0] || null); }
      }
    };
  };

  /* ---------------- chart: bar, double bar, histogram, line, coordinate grid ---------------- */
  K.chart = (def, scene) => {
    const el = h(`<div class="blk chart${def.hidden ? ' is-hidden' : ''}" data-id="${esc(def.id)}"></div>`);
    const kind = def.type || 'bar', W = def.w || 640, H = def.h || 380, ml = 70, mr = 26, mt = def.title ? 46 : 22, mb = 66;
    const pw = W - ml - mr, ph = H - mt - mb;
    const ymin = def.ymin || 0, ymax = def.ymax, ystep = def.ystep || 1;
    const yv = v => mt + ph - (v - ymin) / (ymax - ymin) * ph;
    const xmin = def.xmin || 0, xmax = def.xmax || 10, xstep = def.xstep || 1;
    const xv = v => ml + (v - xmin) / (xmax - xmin) * pw;
    const series = (def.series || []).map(s => ({ ...s }));
    const cur = series.map(s => s.vals.map(v => def.empty ? 0 : v));
    let traces = [], yLabels = def.yLabels || null, ptsShown = def.empty ? 0 : (def.points || []).length, extra = [], ests = [], guides = [], segHl = null, pick = { mode: null, items: [], cur: null, placed: {}, notify: null, sel: null };
    const cats = def.cats || [];
    const band = kind === 'hist' ? 0 : pw / Math.max(1, cats.length);
    const barGeom = (s, i) => {
      if (kind === 'hist') { const xs = def.xs; const x1 = xv(xs[i]), x2 = xv(xs[i + 1]); return [x1, x2 - x1]; }
      const ns = series.length, bw = band * (ns > 1 ? 0.34 : 0.56); const x0 = ml + band * i + (band - bw * ns) / 2 + bw * s; return [x0, bw];
    };
    const render = () => {
      let s = '';
      if (def.title) s += `<text x="${ml + pw / 2}" y="26" text-anchor="middle" class="ch-title">${esc(def.title)}</text>`;
      // y grid and labels
      const nT = Math.round((ymax - ymin) / ystep);
      for (let k = 0; k <= nT; k++) { const v = ymin + k * ystep, y = yv(v); s += `<line x1="${ml}" x2="${ml + pw}" y1="${y}" y2="${y}" class="ch-grid"/><text x="${ml - 10}" y="${y + 5}" text-anchor="end" class="ch-yt" data-id="${esc(def.id)}.y${k}">${esc(yLabels ? yLabels[k] : fmtNum(v))}</text>`; }
      if (kind === 'line' || kind === 'grid') {
        for (let v = xmin; v <= xmax + 1e-9; v += xstep) { const x = xv(v); s += `<line x1="${x}" x2="${x}" y1="${mt}" y2="${mt + ph}" class="ch-grid${kind === 'grid' ? '' : ' faint'}"/><text x="${x}" y="${mt + ph + 22}" text-anchor="middle" class="ch-xt">${esc(def.xFmt ? def.xFmt(v) : fmtNum(v))}</text>`; }
      }
      s += `<line x1="${ml}" x2="${ml}" y1="${mt - 6}" y2="${mt + ph}" class="ch-axis"/><line x1="${ml}" x2="${ml + pw + 6}" y1="${mt + ph}" y2="${mt + ph}" class="ch-axis"/>`;
      if (def.yLabel) s += `<text transform="translate(18 ${mt + ph / 2}) rotate(-90)" text-anchor="middle" class="ch-al">${esc(def.yLabel)}</text>`;
      if (def.xLabel) s += `<text x="${ml + pw / 2}" y="${H - 12}" text-anchor="middle" class="ch-al">${esc(def.xLabel)}</text>`;
      if (kind === 'bar' || kind === 'dbar' || kind === 'hist') {
        cur.forEach((vals, si) => vals.forEach((v, i) => {
          const [x, w] = barGeom(si, i), y = yv(v);
          s += `<rect x="${x}" width="${w}" style="y:${y}px;height:${Math.max(0, mt + ph - y)}px" class="ch-bar s${si}${series[si].pattern ? ' pat' : ''}${pick.sel === `${def.id}.${si}.${i}` ? ' picked' : ''}${pick.mode === 'pick' ? ' pickable' : ''}" data-id="${esc(def.id)}.${si}.${i}" ${pick.mode === 'pick' ? `tabindex="0" role="button" aria-label="${esc(kind === 'hist' ? def.xs[i] + ' to below ' + def.xs[i + 1] : cats[i])}"` : ''}/>`;
          if (def.valueLabels && v > 0) s += `<text x="${x + w / 2}" y="${y - 6}" text-anchor="middle" class="ch-vl">${fmtNum(v)}</text>`;
        }));
        if (kind === 'hist') def.xs.forEach(v => { s += `<text x="${xv(v)}" y="${mt + ph + 22}" text-anchor="middle" class="ch-xt">${v}</text>`; });
        else cats.forEach((c, i) => { s += `<text x="${ml + band * i + band / 2}" y="${mt + ph + 24}" text-anchor="middle" class="ch-xt">${esc(c)}</text>`; });
        if (series.length > 1) series.forEach((se, si) => { s += `<rect x="${ml + pw - 150}" y="${mt + 4 + si * 22}" width="16" height="14" class="ch-bar s${si}${se.pattern ? ' pat' : ''}"/><text x="${ml + pw - 128}" y="${mt + 16 + si * 22}" class="ch-leg">${esc(se.name)}</text>`; });
      }
      if (kind === 'line' || kind === 'grid') {
        const pts = def.points || [];
        if (kind === 'line' && ptsShown > 1) s += `<path d="M${pts.slice(0, ptsShown).map(p => `${xv(p[0])} ${yv(p[1])}`).join(' L')}" class="ch-line"/>`;
        if (segHl !== null && pts[segHl + 1]) s += `<line x1="${xv(pts[segHl][0])}" y1="${yv(pts[segHl][1])}" x2="${xv(pts[segHl + 1][0])}" y2="${yv(pts[segHl + 1][1])}" class="ch-seghl"/>`;
        pts.slice(0, ptsShown).forEach((p, k) => { s += `<circle cx="${xv(p[0])}" cy="${yv(p[1])}" r="6" class="ch-pt" data-id="${esc(def.id)}.p${k}"/>${p[2] ? `<text x="${xv(p[0]) + 10}" y="${yv(p[1]) - 10}" class="ch-pl">${esc(p[2])}</text>` : ''}`; });
      }
      guides.forEach(([x, y]) => { s += `<path d="M${xv(xmin)} ${yv(0)} L${xv(x)} ${yv(0)} L${xv(x)} ${yv(y)}" class="ch-guide"/>`; });
      extra.forEach(([x, y, lab]) => { s += `<circle cx="${xv(x)}" cy="${yv(y)}" r="7" class="ch-pt"/><text x="${xv(x) + 10}" y="${yv(y) - 10}" class="ch-pl">${esc(lab || '')}</text>`; });
      ests.forEach(([x, y, lab]) => { s += `<circle cx="${xv(x)}" cy="${yv(y)}" r="7" class="ch-est"/><text x="${xv(x) + 10}" y="${yv(y) + 22}" class="ch-pl est">${esc(lab || '')}</text>`; });
      traces.forEach(([x, y, lab]) => { s += `<path d="M${x} ${y} H${ml}" class="ch-trace"/><text x="${ml + 6}" y="${y - 6}" class="ch-tl">${esc(lab)}</text>`; });
      Object.entries(pick.placed).forEach(([key, [x, y]]) => { const it = pick.items.find(i => i[0] === key); s += `<circle cx="${xv(x)}" cy="${yv(y)}" r="8" class="ch-pt placed"/><text x="${xv(x) + 10}" y="${yv(y) - 10}" class="ch-pl placed">${esc(String(it ? it[1] : key).split('[[').join('').split(']]').join(''))}</text>`; });
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="${pick.mode ? 'group' : 'img'}" aria-label="${esc(def.title || 'Graph')}"><defs><pattern id="hatch-${esc(def.id)}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" class="hatch-bg"/><line x1="0" y1="0" x2="0" y2="8" class="hatch-ln"/></pattern></defs>${s}</svg>`;
      el.querySelectorAll('.ch-bar.pat').forEach(r => { r.style.fill = `url(#hatch-${def.id})`; });
      if (pick.mode === 'plot') {
        const svgEl = el.querySelector('svg');
        svgEl.style.cursor = 'crosshair';
        svgEl.onclick = ev => {
          const pt = svgEl.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const p = pt.matrixTransform(svgEl.getScreenCTM().inverse());
          const sx = pick.snapX || xstep, sy = pick.snapY || ystep;
          const x = Math.round(((p.x - ml) / pw * (xmax - xmin) + xmin) / sx) * sx, y = Math.round(((mt + ph - p.y) / ph * (ymax - ymin) + ymin) / sy) * sy;
          if (x < xmin - 1e-9 || x > xmax + 1e-9 || y < ymin - 1e-9 || y > ymax + 1e-9 || !pick.cur) return;
          pick.placed[pick.cur] = [+x.toFixed(4), +y.toFixed(4)];
          const idx = pick.items.findIndex(i => i[0] === pick.cur); const nxt = pick.items.find((it, j) => j > idx && !pick.placed[it[0]]); if (nxt) pick.cur = nxt[0];
          render(); pick.notify && pick.notify();
        };
      }
      if (pick.mode === 'pick') el.querySelectorAll('.ch-bar.pickable').forEach(r => { const f = () => { pick.sel = r.dataset.id; render(); pick.notify && pick.notify(); }; r.addEventListener('click', f); r.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); f(); } }); });
    };
    render();
    const growBar = (si, i, target, instant) => { if (instant) { cur[si][i] = target; render(); return 0; } const v0 = cur[si][i]; tween(scene, 650, p => { cur[si][i] = v0 + (target - v0) * p; render(); }); return scene.t(650) + 50; };
    return {
      el,
      act(verb, args, instant) {
        switch (verb) {
          case 'grow': {
            if (args[0] === 'all') { let d = 0; series.forEach((se, si) => se.vals.forEach((v, i) => { d = Math.max(d, growBar(si, i, v, instant)); })); return d; }
            const si = toNum(args[0]), i = toNum(args[1]); return growBar(si, i, series[si].vals[i], instant);
          }
          case 'set': return growBar(toNum(args[0]), toNum(args[1]), toNum(args[2]), instant);
          case 'trace': { const si = toNum(args[0]), i = toNum(args[1]); const [x, w] = barGeom(si, i); traces.push([x + w / 2, yv(cur[si][i]), args[2] || fmtNum(series[si].vals[i])]); render(); return instant ? 0 : 450; }
          case 'tracey': traces.push([xv(toNum(args[0])), yv(toNum(args[1])), args[2] || fmtNum(toNum(args[1]))]); render(); return instant ? 0 : 450;
          case 'untrace': traces = []; render(); return 0;
          case 'plot': ptsShown = Math.max(ptsShown, toNum(args[0]) + 1); render(); return instant ? 0 : 450;
          case 'plotall': ptsShown = (def.points || []).length; render(); return instant ? 0 : 500;
          case 'pt': extra.push([toNum(args[0]), toNum(args[1]), args[2] || '']); render(); return instant ? 0 : 400;
          case 'clearpts': extra = []; guides = []; render(); return 0;
          case 'guide': guides.push([toNum(args[0]), toNum(args[1])]); render(); return instant ? 0 : 600;
          case 'est': ests.push([toNum(args[0]), toNum(args[1]), args[2] || 'estimate']); render(); return instant ? 0 : 400;
          case 'seg': segHl = toNum(args[0]); render(); return instant ? 0 : 400;
          case 'yscale': yLabels = args[0].split(','); render(); return instant ? 0 : 400;
        }
        return null;
      },
      interactive: {
        start(part, ntf) {
          pick.mode = part.mode; pick.notify = ntf;
          if (part.mode === 'bars') {
            const si = part.series || 0;
            const c = h(`<div class="bar-ctl" role="group" aria-label="Adjust bar heights"></div>`);
            const draw = () => { c.innerHTML = ''; cats.forEach((cn, i) => { const row = h(`<div class="bar-row"><span>${esc(kind === 'hist' ? def.xs[i] + '–' + def.xs[i + 1] : cn)}</span><button type="button" class="answer-btn" aria-label="Lower ${esc(cn || '')}">▼</button><b>${fmtNum(cur[si][i])}</b><button type="button" class="answer-btn" aria-label="Raise ${esc(cn || '')}">▲</button></div>`); const [dn, up] = row.querySelectorAll('button'); dn.onclick = () => { cur[si][i] = Math.max(ymin, cur[si][i] - (part.step || ystep)); render(); draw(); ntf(); }; up.onclick = () => { cur[si][i] = Math.min(ymax, cur[si][i] + (part.step || ystep)); render(); draw(); ntf(); }; c.append(row); }); };
            draw(); return c;
          }
          if (part.mode === 'plot') {
            pick.items = part.items; pick.cur = part.items[0][0]; pick.placed = {}; pick.snapX = part.snapX; pick.snapY = part.snapY; render();
            const c = h(`<div class="opt-group" role="radiogroup" aria-label="Choose a point to plot"><span class="ctl-l">Plot</span></div>`);
            const paint = () => c.querySelectorAll('button').forEach(b => { b.classList.toggle('sel', b.dataset.k === pick.cur); b.querySelector('em').textContent = pick.placed[b.dataset.k] ? ' ✓' : ''; });
            part.items.forEach(([k, lab]) => { const b = h(`<button type="button" class="answer-btn" role="radio" data-k="${esc(k)}">${markup(lab)}<em></em></button>`); b.onclick = () => { pick.cur = k; paint(); }; c.append(b); });
            const prev = pick.notify; pick.notify = () => { paint(); prev(); };
            // keyboard alternative: numeric entry of the coordinates for the selected point
            const kb = h(`<div class="plot-kb"><label>x <input inputmode="decimal" aria-label="Horizontal coordinate"></label><label>y <input inputmode="decimal" aria-label="Vertical coordinate"></label><button type="button" class="answer-btn subtle">Place</button></div>`);
            kb.querySelector('button').onclick = () => { const [ix, iy] = kb.querySelectorAll('input'); const x = toNum(ix.value), y = toNum(iy.value); if (isFinite(x) && isFinite(y) && pick.cur) { pick.placed[pick.cur] = [x, y]; render(); pick.notify(); } };
            paint(); const wrap = h('<div class="ctl-col"></div>'); wrap.append(c, kb); return wrap;
          }
          if (part.mode === 'pick') { render(); return null; }
          return null;
        },
        stop() { pick.mode = null; render(); },
        get() { if (pick.mode === 'bars' || !pick.mode && cur) return cur[0].map(v => +v.toFixed(4)); return null; },
        value(part) { if (part.mode === 'bars') return cur[part.series || 0].map(v => +v.toFixed(4)); if (part.mode === 'plot') return { ...pick.placed }; if (part.mode === 'pick') return pick.sel; return null; }
      }
    };
  };

  /* ---------------- pie chart ---------------- */
  K.pie = (def, scene) => {
    const el = h(`<div class="blk pie${def.hidden ? ' is-hidden' : ''}" data-id="${esc(def.id)}"></div>`);
    const cats = def.cats, total = def.total || cats.reduce((a, c) => a + c[1], 0), R = 120, C = [150, 150];
    let shown = new Set(def.shown === 'all' || def.shown === undefined ? cats.map((_, i) => i) : def.shown), mode = def.show || 'name', prot = false;
    const render = () => {
      let s = `<circle cx="${C[0]}" cy="${C[1]}" r="${R}" class="pie-bg"/>`; let a = 0;
      cats.forEach(([name, v], i) => {
        const ang = v / total * 360, a1 = a, a2 = a + ang; a = a2;
        if (!shown.has(i)) return;
        const P = d => [C[0] + R * Math.sin(d * Math.PI / 180), C[1] - R * Math.cos(d * Math.PI / 180)];
        const [x1, y1] = P(a1), [x2, y2] = P(a2), mid = (a1 + a2) / 2, lp = [C[0] + R * 0.62 * Math.sin(mid * Math.PI / 180), C[1] - R * 0.62 * Math.cos(mid * Math.PI / 180)];
        s += ang >= 359.9 ? `<circle cx="${C[0]}" cy="${C[1]}" r="${R}" class="pie-s c${i}" data-id="${esc(def.id)}.${i}"/>` : `<path d="M${C[0]} ${C[1]} L${x1} ${y1} A${R} ${R} 0 ${ang > 180 ? 1 : 0} 1 ${x2} ${y2} Z" class="pie-s c${i}" data-id="${esc(def.id)}.${i}"/>`;
        const lab = mode === 'pct' ? `${+(v / total * 100).toFixed(1)}%` : mode === 'deg' ? `${+ang.toFixed(1)}°` : mode === 'count' ? String(v) : mode === 'frac' ? fracLabel(v, total, true) : '';
        s += `<text x="${lp[0]}" y="${lp[1] - (lab ? 4 : -5)}" text-anchor="middle" class="pie-n">${esc(name)}</text>${lab ? `<text x="${lp[0]}" y="${lp[1] + 16}" text-anchor="middle" class="pie-v">${esc(lab)}</text>` : ''}`;
      });
      if (prot) { for (let d = 0; d < 360; d += 10) { const r1 = d % 30 ? R + 4 : R + 2, r2 = d % 30 ? R + 10 : R + 16; s += `<line x1="${C[0] + r1 * Math.sin(d * Math.PI / 180)}" y1="${C[1] - r1 * Math.cos(d * Math.PI / 180)}" x2="${C[0] + r2 * Math.sin(d * Math.PI / 180)}" y2="${C[1] - r2 * Math.cos(d * Math.PI / 180)}" class="pie-prot"/>`; } }
      s += `<circle cx="${C[0]}" cy="${C[1]}" r="3" class="pie-c"/>`;
      const legend = cats.map(([n, v], i) => `<li class="${shown.has(i) ? '' : 'dim'}"><i class="c${i}"></i>${esc(n)} <b>${v}</b></li>`).join('');
      el.innerHTML = `<svg viewBox="0 0 300 300" role="img" aria-label="${esc(def.title || 'Pie chart')}">${s}</svg><div class="pie-side">${def.title ? `<div class="pie-t">${esc(def.title)}</div>` : ''}<ul class="pie-leg">${legend}</ul><div class="pie-tot">Total: ${total}${def.unit ? ' ' + esc(def.unit) : ''}</div></div>`;
    };
    render();
    return { el, act(verb, args, instant) {
      if (verb === 'sector') { shown.add(toNum(args[0])); render(); return instant ? 0 : 600; }
      if (verb === 'sectors') { shown = new Set(cats.map((_, i) => i)); render(); return instant ? 0 : 600; }
      if (verb === 'clear') { shown = new Set(); render(); return 0; }
      if (verb === 'mode') { mode = args[0]; render(); return instant ? 0 : 400; }
      if (verb === 'protractor') { prot = args[0] !== 'off'; render(); return instant ? 0 : 400; }
      return null; } };
  };

  /* ---------------- table ---------------- */
  K.table = (def) => {
    const hidden = new Set(def.hide || []);
    const el = h(`<div class="blk tbl${def.hidden ? ' is-hidden' : ''}" data-id="${esc(def.id)}"><table>${def.caption ? `<caption>${markup(def.caption)}</caption>` : ''}<thead><tr>${def.head.map(c => `<th>${markup(c)}</th>`).join('')}</tr></thead><tbody>${def.rows.map((r, ri) => `<tr data-id="${esc(def.id)}.r${ri}">${r.map((c, ci) => { const id = `${def.id}.${ri}.${ci}`; return `<td data-id="${esc(id)}" class="${hidden.has(id) ? 'is-hidden' : ''}">${markup(String(c))}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`);
    return { el, act: () => null };
  };

  /* ---------------- tally table ---------------- */
  K.tally = (def, scene) => {
    const el = h(`<div class="blk tally" data-id="${esc(def.id)}"></div>`);
    const rows = def.rows.map(r => ({ label: r[0], n: def.empty ? 0 : r[1], target: r[1] }));
    let freq = new Set(def.freq ? rows.map((_, i) => i) : []), pick = null;
    const marks = n => { let s = ''; const g = Math.floor(n / 5), r = n % 5; let x = 6; for (let k = 0; k < g; k++) { for (let j = 0; j < 4; j++) s += `<line x1="${x + j * 9}" x2="${x + j * 9}" y1="6" y2="34"/>`; s += `<line x1="${x - 4}" x2="${x + 31}" y1="30" y2="10" class="diag"/>`; x += 52; } for (let j = 0; j < r; j++) s += `<line x1="${x + j * 9}" x2="${x + j * 9}" y1="6" y2="34"/>`; return `<svg viewBox="0 0 ${Math.max(60, x + r * 9 + 10)} 40" class="tm" style="width:${Math.max(60, x + r * 9 + 10)}px">${s}</svg>`; };
    const render = () => {
      el.innerHTML = `<table><thead><tr><th>${esc(def.head ? def.head[0] : 'Category')}</th><th>Tally</th><th>${esc(def.head ? def.head[2] : 'Frequency')}</th></tr></thead><tbody>${rows.map((r, i) => `<tr data-id="${esc(def.id)}.${i}"><td>${esc(r.label)}</td><td class="tm-c">${marks(r.n)}</td><td class="fq">${freq.has(i) ? r.n : ''}</td></tr>`).join('')}${def.total ? `<tr class="tot"><td>Total</td><td></td><td data-id="${esc(def.id)}.total">${freq.size === rows.length ? rows.reduce((a, r) => a + r.n, 0) : ''}</td></tr>` : ''}</tbody></table>`;
    };
    render();
    return {
      el,
      act(verb, args, instant) {
        if (verb === 'tally') { const i = toNum(args[0]), n = toNum(args[1]); if (instant) { rows[i].n = n; render(); return 0; } const per = scene.t(260); const start = rows[i].n; for (let k = start + 1; k <= n; k++) scene.later((k - start - 1) * per, () => { rows[i].n = k; render(); }); return Math.max(0, n - start) * per + 50; }
        if (verb === 'freq') { if (args[0] === 'all' || args[0] === undefined) rows.forEach((_, i) => freq.add(i)); else freq.add(toNum(args[0])); render(); return instant ? 0 : 300; }
        return null;
      },
      interactive: {
        start(part, ntf) {
          const i = part.row || 0; pick = i; rows[i].n = 0; render();
          const c = h(`<div class="opt-group" role="group" aria-label="Tally controls"></div>`);
          const add = btn('+ Add one mark'), rem = btn('− Remove a mark', 'subtle');
          add.onclick = () => { rows[i].n++; render(); ntf(); }; rem.onclick = () => { rows[i].n = Math.max(0, rows[i].n - 1); render(); ntf(); };
          c.append(add, rem); return c;
        },
        stop() { pick = null; },
        get() { return pick === null ? rows.map(r => r.n) : rows[pick].n; }
      }
    };
  };

  /* ---------------- pictograph ---------------- */
  K.picto = (def, scene) => {
    const el = h(`<div class="blk picto" data-id="${esc(def.id)}"></div>`);
    const rows = def.rows.map(r => ({ label: r[0], v: r[1], shown: !def.empty && !(def.hideRows || []).includes(r[0]), full: 0, half: 0 }));
    rows.forEach(r => { r.full = Math.floor(r.v / def.key); r.half = r.v % def.key ? 1 : 0; });
    let pickRow = null;
    const ic = (half) => `<span class="pic${half ? ' half' : ''}">${icon(def.icon || 'book')}</span>`;
    const render = () => {
      el.innerHTML = `${def.title ? `<div class="pic-t">${esc(def.title)}</div>` : ''}<table><tbody>${rows.map((r, i) => `<tr data-id="${esc(def.id)}.${i}"><th>${esc(r.label)}</th><td>${r.shown ? Array.from({ length: r.full }, () => ic(false)).join('') + (r.half ? ic(true) : '') : ''}</td></tr>`).join('')}</tbody></table><div class="pic-key">Key: ${ic(false)} = ${def.key} ${esc(def.unit || '')}${def.showHalf ? ` &nbsp; ${ic(true)} = ${def.key / 2} ${esc(def.key / 2 === 1 ? String(def.unit || '').replace(/s$/, '') : def.unit || '')}` : ''}</div>`;
    };
    render();
    return {
      el,
      act(verb, args, instant) {
        if (verb === 'row') { rows[toNum(args[0])].shown = true; render(); return instant ? 0 : 500; }
        if (verb === 'rows') { rows.forEach(r => { r.shown = true; }); render(); return instant ? 0 : 500; }
        return null;
      },
      interactive: {
        start(part, ntf) {
          const r = rows[part.row]; pickRow = part.row; r.shown = true; r.full = 0; r.half = 0; render();
          const c = h(`<div class="opt-group" role="group" aria-label="Pictograph controls"></div>`);
          const a = btn('+ Full symbol'), b = btn('+ Half symbol'), d = btn('− Remove', 'subtle');
          a.onclick = () => { r.full++; render(); ntf(); }; b.onclick = () => { r.half = Math.min(1, r.half + 1); render(); ntf(); }; d.onclick = () => { if (r.half) r.half = 0; else r.full = Math.max(0, r.full - 1); render(); ntf(); };
          c.append(a, b, d); return c;
        },
        stop() {},
        get() { const r = rows[pickRow]; return { full: r.full, half: r.half }; }
      }
    };
  };

  /* ---------------- stacks: equal sharing for the mean ---------------- */
  K.stacks = (def, scene) => {
    const el = h(`<div class="blk stacks" data-id="${esc(def.id)}"></div>`);
    let vals = def.vals.slice(), held = null, pick = false, mean = def.mean ? true : false, notify = null;
    const render = () => {
      const mx = def.max || Math.max(...def.vals) + 1, total = vals.reduce((a, b) => a + b, 0), m = total / vals.length;
      el.innerHTML = `<div class="stk-row">${vals.map((v, i) => `<button type="button" class="stk${held === i ? ' held' : ''}" data-i="${i}" ${pick ? '' : 'tabindex="-1"'} aria-label="${esc(def.names[i])}: ${v}"><span class="stk-col" style="--mx:${mx}">${Array.from({ length: v }, () => `<i></i>`).join('')}</span><b>${v}</b><small>${esc(def.names[i])}</small></button>`).join('')}${mean ? `<div class="stk-mean" style="--mx:${mx};--m:${m}"><span>mean ${fmtNum(m)}</span></div>` : ''}</div><div class="cnt-l">Total ${total} ${esc(def.unit || '')} · ${vals.length} ${esc(def.who || 'stacks')}</div>`;
      el.querySelectorAll('.stk').forEach(b => { b.disabled = !pick; b.onclick = () => { const i = +b.dataset.i; if (held === null) { if (vals[i] > 0) held = i; } else { if (i !== held) { vals[held]--; vals[i]++; } held = null; } render(); notify && notify(); }; });
    };
    render();
    return {
      el,
      act(verb, args, instant) {
        if (verb === 'move') { vals[toNum(args[0])]--; vals[toNum(args[1])]++; render(); return instant ? 0 : 380; }
        if (verb === 'level') {
          const total = vals.reduce((a, b) => a + b, 0), target = total / vals.length; const moves = [];
          const v = vals.slice(); let guard = 0;
          while (guard++ < 200) { const hi = v.indexOf(Math.max(...v)), lo = v.indexOf(Math.min(...v)); if (v[hi] - v[lo] <= (Number.isInteger(target) ? 0 : 1)) break; v[hi]--; v[lo]++; moves.push([hi, lo]); }
          if (instant) { vals = v; render(); return 0; }
          const per = scene.t(330); moves.forEach(([a, b], k) => scene.later(k * per, () => { vals[a]--; vals[b]++; render(); }));
          return moves.length * per + 60;
        }
        if (verb === 'mean') { mean = args[0] !== 'off'; render(); return instant ? 0 : 400; }
        if (verb === 'reset') { vals = def.vals.slice(); render(); return 0; }
        return null;
      },
      interactive: { start(part, ntf) { pick = true; notify = ntf; render(); return h('<div class="ctl-note">Tap a stack to pick up one tile, then tap another stack to place it.</div>'); }, stop() { pick = false; held = null; render(); }, get() { return vals.slice(); } }
    };
  };

  /* ---------------- balance with algebra tiles ---------------- */
  K.balance = (def, scene) => {
    const el = h(`<div class="blk balance" data-id="${esc(def.id)}"></div>`);
    const parse = str => String(str).split(',').map(t => t.trim()).filter(Boolean).flatMap(t => t === 'x' ? [{ k: 'x' }] : Array.from({ length: Number(t) }, () => ({ k: '1' })));
    let L0 = parse(def.left), R0 = parse(def.right), groups = 0, eq = def.eq || '';
    const tiles = (arr, side) => {
      if (groups > 1) { const per = arr.length / groups; return Array.from({ length: groups }, (_, g) => `<span class="bal-grp${g === 0 ? ' first' : ''}">${arr.slice(g * per, (g + 1) * per).map(t => `<i class="bt ${t.k === 'x' ? 'x' : 'u'}${t.gone ? ' gone-t' : ''}">${t.k === 'x' ? 'x' : ''}</i>`).join('')}</span>`).join(''); }
      return arr.map(t => `<i class="bt ${t.k === 'x' ? 'x' : 'u'}${t.gone ? ' gone-t' : ''}">${t.k === 'x' ? 'x' : ''}</i>`).join('');
    };
    const render = () => { el.innerHTML = `<div class="bal"><div class="pan l">${tiles(L0)}</div><div class="pan r">${tiles(R0)}</div><div class="beam"></div><div class="fulcrum"></div></div><div class="bal-eq" data-id="${esc(def.id)}.eq">${markup(eq)}</div>`; };
    render();
    const remove = (arr, k, n) => { let c = 0; for (let i = arr.length - 1; i >= 0 && c < n; i--) if (arr[i].k === k && !arr[i].gone) { arr[i].gone = true; c++; } };
    const purge = () => { L0 = L0.filter(t => !t.gone); R0 = R0.filter(t => !t.gone); };
    return { el, act(verb, args, instant) {
      if (verb === 'both' || verb === 'take') {
        const k = args[0] === 'x' ? 'x' : '1', n = toNum(args[1]), side = verb === 'take' ? args[2] : 'both';
        if (side !== 'r') remove(L0, k, n); if (side !== 'l') remove(R0, k, n); render();
        if (instant) { purge(); render(); return 0; } scene.later(scene.t(700), () => { purge(); render(); }); return scene.t(800);
      }
      if (verb === 'split') { groups = toNum(args[0]); render(); return instant ? 0 : 700; }
      if (verb === 'eq') { eq = args.join(' '); render(); return instant ? 0 : 350; }
      if (verb === 'set') { L0 = parse(args[0]); R0 = parse(args[1]); groups = 0; render(); return instant ? 0 : 400; }
      return null; } };
  };

  /* ---------------- trays: sort observation cards into categories ---------------- */
  K.trays = (def, scene) => {
    const el = h(`<div class="blk trays" data-id="${esc(def.id)}"></div>`);
    let place = {}; (def.cards || []).forEach(([cid, , t]) => { if (t) place[cid] = t; });
    let pick = false, held = null, notify = null;
    const card = ([cid, lab]) => `<button type="button" class="tcard${held === cid ? ' held' : ''}" data-c="${esc(cid)}" data-id="${esc(cid)}" ${pick ? '' : 'tabindex="-1"'} aria-pressed="${held === cid}"><small>${esc(cid)}</small>${markup(lab)}</button>`;
    const render = () => {
      const pool = def.cards.filter(c => !place[c[0]]);
      el.innerHTML = `<div class="tpool" data-id="${esc(def.id)}.pool">${pool.map(card).join('') || '<span class="ms-empty">All cards sorted</span>'}</div><div class="trow">${def.trays.map(([tid, lab]) => { const inn = def.cards.filter(c => place[c[0]] === tid); return `<div class="tray" data-t="${esc(tid)}" data-id="${esc(tid)}"><button type="button" class="tray-h" ${pick ? '' : 'tabindex="-1"'}>${markup(lab)} <b>${inn.length}</b></button><div class="tray-in">${inn.map(card).join('')}</div></div>`; }).join('')}</div><div class="cnt-l">Total cards: ${def.cards.length}</div>`;
      el.querySelectorAll('.tcard').forEach(b => { b.disabled = !pick; b.onclick = (ev) => { ev.stopPropagation(); held = held === b.dataset.c ? null : b.dataset.c; render(); }; });
      el.querySelectorAll('.tray-h').forEach(b => { b.disabled = !pick; b.onclick = () => { if (!held) return; place[held] = b.closest('.tray').dataset.t; held = null; render(); notify && notify(); }; });
      const poolEl = el.querySelector('.tpool'); poolEl.onclick = () => { if (pick && held && place[held]) { delete place[held]; held = null; render(); notify && notify(); } };
    };
    render();
    return {
      el,
      act(verb, args, instant) {
        if (verb === 'move') { place[args[0]] = args[1]; render(); const t = el.querySelector(`[data-c="${CSS.escape(args[0])}"]`); if (t && !instant) t.classList.add('flash'); return instant ? 0 : 420; }
        if (verb === 'sortall') { def.cards.forEach(([cid, , , t]) => { if (t) place[cid] = t; }); render(); return instant ? 0 : 500; }
        if (verb === 'unsort') { place = {}; render(); return 0; }
        return null;
      },
      interactive: { start(part, ntf) { pick = true; notify = ntf; place = {}; render(); return h('<div class="ctl-note">Tap a card, then tap the tray it belongs in. Tap a sorted card, then the card area, to undo.</div>'); }, stop() { pick = false; held = null; render(); }, get() { return { ...place }; } }
    };
  };

  /* ---------------- sim: fair random experiments (never adjusted) ---------------- */
  K.sim = (def, scene) => {
    const el = h(`<div class="blk sim" data-id="${esc(def.id)}"></div>`);
    const outs = def.outcomes, counts = Object.fromEntries(outs.map(o => [o, 0])); let trials = 0, last = null;
    const draw = () => { if (def.type === 'die') return String(1 + Math.floor(Math.random() * 6)); if (def.type === 'coin') return Math.random() < 0.5 ? 'H' : 'T'; if (def.type === 'coins2') return (Math.random() < 0.5 ? 'H' : 'T') + (Math.random() < 0.5 ? 'H' : 'T'); if (def.type === 'bag') return def.bag[Math.floor(Math.random() * def.bag.length)]; return outs[Math.floor(Math.random() * outs.length)]; };
    const lastIcon = () => { if (!last) return ''; if (def.type === 'die') return icon('die', { v: +last }); if (def.type === 'coin') return icon(last === 'H' ? 'coinH' : 'coinT'); if (def.type === 'coins2') return icon(last[0] === 'H' ? 'coinH' : 'coinT') + icon(last[1] === 'H' ? 'coinH' : 'coinT'); if (def.type === 'bag') return icon(last); return ''; };
    const render = () => {
      const mx = Math.max(1, ...Object.values(counts)), ev = def.event ? def.event.reduce((a, o) => a + counts[o], 0) : null;
      el.innerHTML = `<div class="sim-top"><div class="sim-last">${lastIcon()}</div><div><div class="sim-n">${trials} simulated trial${trials === 1 ? '' : 's'}</div>${def.event && trials ? `<div class="sim-ev">${esc(def.eventLabel || 'Event')}: ${ev} of ${trials} (${(ev / trials * 100).toFixed(0)}%)</div>` : ''}<div class="sim-note">Fair random outcomes; results are not adjusted.</div></div></div><div class="sim-bars">${outs.map(o => `<div class="sim-b${def.event && def.event.includes(o) ? ' ev' : ''}"><span style="--h:${counts[o] / mx}"><b>${counts[o]}</b></span><small>${esc(def.labels ? def.labels[o] : o)}</small></div>`).join('')}</div>`;
    };
    render();
    return { el, act(verb, args, instant) {
      if (verb === 'run') { const n = toNum(args[0]); if (instant) { for (let k = 0; k < n; k++) { last = draw(); counts[last]++; trials++; } render(); return 0; }
        const batches = Math.min(n, 20), per = Math.ceil(n / batches), step = scene.t(140); let done = 0;
        for (let b = 0; b < batches; b++) scene.later(b * step, () => { for (let k = 0; k < per && done < n; k++, done++) { last = draw(); counts[last]++; trials++; } render(); });
        return batches * step + 80; }
      if (verb === 'reset') { outs.forEach(o => { counts[o] = 0; }); trials = 0; last = null; render(); return 0; }
      return null; } };
  };

  /* ---------------- place value chart with base-ten pieces ---------------- */
  K.pv = (def, scene) => {
    const el = h(`<div class="blk pv" data-id="${esc(def.id)}"></div>`);
    const cols = def.cols || ['Ones', 'Tenths', 'Hundredths'];
    let digits = (def.digits || cols.map(() => 0)).slice(), pick = false, flash = -1;
    const piece = c => c === 0 ? '<i class="pc one"></i>' : c === 1 ? '<i class="pc tenth"></i>' : c === 2 ? '<i class="pc hund"></i>' : '<i class="pc thou"></i>';
    const value = () => digits.reduce((a, d, i) => a + d * Math.pow(10, -i), 0);
    const render = () => {
      const pi = cols.findIndex(c => /Tenth/.test(c));
      const txt = digits.map((d, i) => (i === pi ? '.' : '') + d).join('');
      el.innerHTML = `<table class="pv-t"><thead><tr>${cols.map((c, i) => `<th>${esc(c)}<small>${i === 0 ? '1' : '1/' + Math.pow(10, i)}</small></th>`).join('')}</tr></thead><tbody><tr>${digits.map((d, i) => `<td data-id="${esc(def.id)}.${i}" class="${flash === i ? 'flash' : ''}"><b>${d}</b><div class="pcs">${Array.from({ length: Math.min(d, 10) }, () => piece(i)).join('')}</div></td>`).join('')}</tr></tbody></table><div class="pv-val" data-id="${esc(def.id)}.val">${def.hideValue ? '' : esc(txt) + (def.unit ? ' ' + esc(def.unit) : '')}</div>`;
      void value;
    };
    render();
    return {
      el,
      act(verb, args, instant) {
        if (verb === 'set') { digits[toNum(args[0])] = toNum(args[1]); flash = toNum(args[0]); render(); return instant ? 0 : 450; }
        if (verb === 'digits') { digits = args.map(toNum); render(); return instant ? 0 : 450; }
        if (verb === 'showval') { def.hideValue = false; render(); return instant ? 0 : 300; }
        return null;
      },
      interactive: {
        start(part, ntf) {
          pick = true; digits = cols.map(() => 0); def.hideValue = true; render();
          const c = h(`<div class="pv-ctl" role="group" aria-label="Build the number"></div>`);
          cols.forEach((cn, i) => { const r = h(`<div class="bar-row"><span>${esc(cn)}</span><button type="button" class="answer-btn" aria-label="Remove one ${esc(cn)}">−</button><b>${digits[i]}</b><button type="button" class="answer-btn" aria-label="Add one ${esc(cn)}">+</button></div>`); const [m, p] = r.querySelectorAll('button'); const upd = () => { r.querySelector('b').textContent = digits[i]; render(); ntf(); }; m.onclick = () => { digits[i] = Math.max(0, digits[i] - 1); upd(); }; p.onclick = () => { digits[i] = Math.min(9, digits[i] + 1); upd(); }; c.append(r); });
          return c;
        },
        stop() { pick = false; },
        get() { return digits.slice(); }
      }
    };
  };

  /* ---------------- hundred grid ---------------- */
  K.grid100 = (def, scene) => {
    const el = h(`<div class="blk g100" data-id="${esc(def.id)}"></div>`);
    let n = def.shade || 0, cmp = def.compare || 0;
    const render = () => { el.innerHTML = `<div class="g100-g">${Array.from({ length: 100 }, (_, i) => `<i class="${i < n ? 'on' : ''}${i >= n && i < n + cmp ? ' cmp' : ''}"></i>`).join('')}</div>${def.caption !== false ? `<div class="cnt-l">${n} of 100 squares${def.unitNote ? ' · ' + esc(def.unitNote) : ''}</div>` : ''}`; };
    render();
    return { el, act(verb, args, instant) {
      if (verb === 'shade') { const t = toNum(args[0]); if (instant) { n = t; render(); return 0; } const n0 = n; tween(scene, 900, p => { n = Math.round(n0 + (t - n0) * p); render(); }); return scene.t(900) + 50; }
      if (verb === 'cmp') { cmp = toNum(args[0]); render(); return instant ? 0 : 400; }
      return null; } };
  };

  /* ---------------- measuring tools: jug, ruler, weighing scale ---------------- */
  K.meter = (def, scene) => {
    const el = h(`<div class="blk meter ${esc(def.type)}" data-id="${esc(def.id)}"></div>`);
    let v = def.value || 0, marks = [];
    const render = () => {
      let s = '';
      if (def.type === 'jug') {
        const H0 = 220, top = 20, x = 70, w = 120, n = def.ticks || 4;
        s += `<rect x="${x}" y="${top + H0 * (1 - v)}" width="${w}" height="${H0 * v}" class="jug-w"/><path d="M${x} ${top} V${top + H0} H${x + w} V${top}" class="jug-o"/>`;
        for (let k = 1; k <= n; k++) { const y = top + H0 * (1 - k / n); s += `<line x1="${x + w}" x2="${x + w + 14}" y1="${y}" y2="${y}" class="jug-t"/>${svgFrac(x + w + 40, y - 2, k === n ? '1 L' : `${k}/${n}`, 'jug-l', 16)}`; }
        el.innerHTML = `<svg viewBox="0 0 260 260" role="img" aria-label="Measuring jug">${s}</svg><div class="cnt-l">${esc(def.caption || 'one-litre jug')}</div>`;
      } else if (def.type === 'ruler') {
        const W = 760, max = def.max || 2, x0 = 30, X = m => x0 + m / max * (W - 60);
        s += `<rect x="${x0 - 10}" y="40" width="${W - 40}" height="50" class="rul"/>`;
        for (let c = 0; c <= max * 100; c += 5) { const x = X(c / 100), big = c % 100 === 0, mid = c % 10 === 0; s += `<line x1="${x}" x2="${x}" y1="40" y2="${40 + (big ? 30 : mid ? 20 : 10)}" class="rul-t"/>`; if (mid) s += `<text x="${x}" y="${big ? 104 : 86}" text-anchor="middle" class="rul-l${big ? ' big' : ''}">${big ? c / 100 + ' m' : c % 50 === 0 ? c : ''}</text>`; }
        s += `<rect x="${x0}" y="22" width="${X(v) - x0}" height="12" rx="4" class="rul-rib"/>`;
        marks.forEach(([m, lab]) => { s += `<path d="M${X(m)} 18 v-10" class="rul-mk"/><text x="${X(m)}" y="12" text-anchor="middle" class="rul-ml">${esc(lab)}</text>`; });
        el.innerHTML = `<svg viewBox="0 0 ${W} 118" role="img" aria-label="Metre ruler">${s}</svg>`;
      } else {
        const C = [130, 130], R = 100, max = def.max || 1; const A = val => -120 + val / max * 240;
        s += `<circle cx="${C[0]}" cy="${C[1]}" r="${R + 10}" class="sc-face"/>`;
        for (let k = 0; k <= 20; k++) { const a = A(k / 20 * max) * Math.PI / 180, r1 = k % 5 ? R - 8 : R - 16; s += `<line x1="${C[0] + R * Math.sin(a)}" y1="${C[1] - R * Math.cos(a)}" x2="${C[0] + r1 * Math.sin(a)}" y2="${C[1] - r1 * Math.cos(a)}" class="sc-t"/>`; if (k % 5 === 0) s += `<text x="${C[0] + (R - 32) * Math.sin(a)}" y="${C[1] - (R - 32) * Math.cos(a) + 5}" text-anchor="middle" class="sc-l">${(k / 20 * max * 1000)}</text>`; }
        const a = A(v) * Math.PI / 180; s += `<line x1="${C[0]}" y1="${C[1]}" x2="${C[0] + (R - 20) * Math.sin(a)}" y2="${C[1] - (R - 20) * Math.cos(a)}" class="sc-needle"/><circle cx="${C[0]}" cy="${C[1]}" r="6" class="sc-c"/><text x="${C[0]}" y="${C[1] + 54}" text-anchor="middle" class="sc-u">grams</text>`;
        el.innerHTML = `<svg viewBox="0 0 260 250" role="img" aria-label="Weighing scale">${s}</svg>`;
      }
    };
    render();
    return { el, act(verb, args, instant) {
      if (verb === 'level') { const t = toNum(args[0]); if (instant) { v = t; render(); return 0; } const v0 = v; tween(scene, 800, p => { v = v0 + (t - v0) * p; render(); }); return scene.t(800) + 50; }
      if (verb === 'mark') { marks.push([toNum(args[0]), args[1] || '']); render(); return instant ? 0 : 300; }
      return null; } };
  };
})();
