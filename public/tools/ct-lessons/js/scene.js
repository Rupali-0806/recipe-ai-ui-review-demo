/* Scene renderer: builds the mathematical stage from block data and runs
   timed actions ("walk L 2; show eq") queued by narration cues. */
(function () {
  'use strict';
  const L = window.Lesson;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => v < 0 ? '−' + Math.abs(v) : String(v);
  const signed = v => v > 0 ? '+' + v : num(v);
  // {id|text} → addressable span; **text** → strong
  const markup = s => esc(s).replace(/\{([\w.-]+)\|([^}]*)\}/g, '<span class="tok" data-id="$1">$2</span>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\[\[([^\]\/]+)\/([^\]]+)\]\]/g,'<span class="frac"><span>$1</span><span>$2</span></span>');
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const svg = (tag, attrs = {}, text) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; return e; };
  const toNum = a => Number(String(a).replace('−', '-'));

  /* ---------------- number line / floors / thermometer ---------------- */
  function lineBlock(def, scene) {
    const vert = def.orient === 'v';
    const { min, max } = def;
    const W = vert ? (def.theme === 'floors' ? 560 : 470) : 900, H = vert ? 400 : def.short ? 104 : 212;
    const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: `nl nl-${def.theme} ${vert ? 'nl-v' : 'nl-h'}`, role: 'group', 'aria-label': def.label || (def.theme === 'floors' ? 'Floor scale' : def.theme === 'temp' ? 'Temperature scale' : 'Number line') });
    const pos = v => vert ? 40 + (max - v) * (320 / (max - min)) : 60 + (v - min) * (780 / (max - min));
    const axisY = def.short ? 40 : 122;
    const unit = def.unit || '';
    const lbl = v => def.theme === 'floors' ? (v > 0 ? '+' + v : num(v)) : num(v) + (unit && def.theme === 'temp' ? '°' : '');
    const layers = { base: svg('g'), hops: svg('g', { class: 'hops' }), arrows: svg('g', { class: 'arrows' }), ticks: svg('g'), marks: svg('g', { class: 'marks' }), marker: svg('g', { class: 'marker' }) };
    Object.values(layers).forEach(l => root.append(l));
    const tickEls = {};

    if (!vert) {
      layers.base.append(svg('line', { x1: 35, x2: 865, y1: axisY, y2: axisY, class: 'axis' }));
      layers.base.append(svg('path', { d: `M35 ${axisY} l9 -5 m-9 5 l9 5 M865 ${axisY} l-9 -5 m9 5 l-9 5`, class: 'axis' }));
      for (let v = min; v <= max; v++) {
        const x = pos(v), g = svg('g', { class: 'tick' + (v === 0 ? ' zero' : '') + (def.hidden ? ' is-hidden' : ''), 'data-v': v });
        g.append(svg('circle', { cx: x, cy: axisY + 34, r: 25, class: 'hit' }));
        g.append(svg('line', { x1: x, x2: x, y1: axisY - 9, y2: axisY + 9 }));
        if (!def.every || v % def.every === 0) g.append(svg('text', { x, y: axisY + 44, 'text-anchor': 'middle', class: 'tl' }, lbl(v)));
        layers.ticks.append(g); tickEls[v] = g;
      }
      layers.marker.innerHTML = `<circle r="15" class="m-halo"/><circle r="7.5" class="m-dot"/>`;
    } else if (def.theme === 'floors') {
      layers.base.append(svg('rect', { x: 150, y: 14, width: 170, height: 372, rx: 16, class: 'building' }));
      layers.base.append(svg('line', { x1: 235, x2: 235, y1: 22, y2: 378, class: 'shaft' }));
      for (let v = max; v >= min; v--) {
        const y = pos(v), g = svg('g', { class: 'tick floor' + (v === 0 ? ' zero' : '') + (def.hidden ? ' is-hidden' : ''), 'data-v': v });
        g.append(svg('rect', { x: 60, y: y - 19, width: 74, height: 38, rx: 10, class: 'hit' }));
        g.append(svg('text', { x: 97, y: y + 8, 'text-anchor': 'middle', class: 'tl' }, lbl(v)));
        g.append(svg('line', { x1: 150, x2: 320, y1: y, y2: y, class: v === 0 ? 'ground' : 'floorline' }));
        layers.ticks.append(g); tickEls[v] = g;
      }
      const gy = pos(0);
      layers.base.append(svg('text', { x: 548, y: gy + 5, 'text-anchor': 'end', class: 'side-note' }, 'GROUND'));
      layers.marker.innerHTML = `<rect x="182" y="-16" width="106" height="32" rx="8" class="lift"/><text x="235" y="5" text-anchor="middle" class="lift-t">LIFT</text>`;
    } else {
      layers.base.append(svg('rect', { x: 205, y: 22, width: 30, height: 345, rx: 15, class: 'tube' }));
      layers.base.append(svg('circle', { cx: 220, cy: 372, r: 22, class: 'bulb' }));
      const merc = svg('rect', { x: 212, width: 16, rx: 8, class: 'mercury' }); layers.base.append(merc);
      for (let v = max; v >= min; v--) {
        const y = pos(v), g = svg('g', { class: 'tick' + (v === 0 ? ' zero' : '') + (def.hidden ? ' is-hidden' : ''), 'data-v': v });
        g.append(svg('rect', { x: 245, y: y - 17, width: 92, height: 34, rx: 9, class: 'hit' }));
        g.append(svg('line', { x1: 236, x2: 252, y1: y, y2: y }));
        g.append(svg('text', { x: 292, y: y + 7, 'text-anchor': 'middle', class: 'tl' }, num(v) + '°C'));
        layers.ticks.append(g); tickEls[v] = g;
      }
      layers.marker.innerHTML = `<path d="M190 0 l-14 -9 v18 z" class="pointer"/>`;
      layers.merc = merc;
    }

    let cur = def.start === null || def.start === undefined ? null : def.start;
    const place = (v, instant) => {
      cur = v;
      if (v === null) { layers.marker.style.opacity = 0; return; }
      layers.marker.style.opacity = 1;
      if (instant) layers.marker.classList.add('no-anim');
      layers.marker.style.transform = vert ? `translate(0px, ${pos(v)}px)` : `translate(${pos(v)}px, ${axisY}px)`;
      if (layers.merc) { const y = pos(v); layers.merc.style.y = y + 'px'; layers.merc.style.height = (372 - y) + 'px'; }
      if (instant) { void layers.marker.getBoundingClientRect(); layers.marker.classList.remove('no-anim'); }
    };
    place(cur, true);

    const hop = (a, b, instant) => {
      const cls = 'hop' + (instant ? ' no-anim' : '');
      if (!vert) {
        const x1 = pos(a), x2 = pos(b), mx = (x1 + x2) / 2;
        layers.hops.append(svg('path', { d: `M${x1} ${axisY - 10} Q${mx} ${axisY - 52} ${x2} ${axisY - 10}`, class: cls, pathLength: 1 }));
      } else {
        const y1 = pos(a), y2 = pos(b), my = (y1 + y2) / 2, x = def.theme === 'floors' ? 322 : 190;
        layers.hops.append(svg('path', { d: `M${x} ${y1} Q${x + (def.theme === 'floors' ? 34 : -34)} ${my} ${x} ${y2}`, class: cls, pathLength: 1 }));
      }
    };
    const arrow = (from, delta, label, cls, instant) => {
      const g = svg('g', { class: 'chg ' + (cls || '') + (instant ? ' no-anim' : '') });
      if (!vert) {
        const x1 = pos(from), x2 = pos(from + delta), y = 46, dir = Math.sign(delta) || 1;
        if (delta === 0) { g.append(svg('circle', { cx: x1, cy: y, r: 7, class: 'zero-chg' })); }
        else {
          g.append(svg('line', { x1, x2: x2 - dir * 12, y1: y, y2: y, pathLength: 1, class: 'shaft' }));
          g.append(svg('path', { d: `M${x2} ${y} l${-dir * 15} -8 v16 z`, class: 'head' }));
        }
        g.append(svg('text', { x: (x1 + x2) / 2, y: y - 14, 'text-anchor': 'middle', class: 'chg-l' }, label || signed(delta)));
      } else {
        const k = layers.arrows.querySelectorAll('.chg').length % 3;
        const y1 = pos(from), y2 = pos(from + delta), x = def.theme === 'floors' ? 372 + k * 30 : 150 - k * 32, dir = delta > 0 ? -1 : 1;
        if (delta === 0) g.append(svg('circle', { cx: x, cy: y1, r: 7, class: 'zero-chg' }));
        else {
          g.append(svg('line', { x1: x, x2: x, y1, y2: y2 - dir * 12, pathLength: 1, class: 'shaft' }));
          g.append(svg('path', { d: `M${x} ${y2} l-8 ${-dir * 15} h16 z`, class: 'head' }));
        }
        if (!cls || !cls.includes('ghost')) layers.arrows.querySelectorAll('.chg-l').forEach(t => t.classList.add('faded'));
        g.append(svg('text', { x: x + (def.theme === 'floors' ? 12 : -12), y: (y1 + y2) / 2 + 6, 'text-anchor': def.theme === 'floors' ? 'start' : 'end', class: 'chg-l' }, label || signed(delta)));
      }
      layers.arrows.append(g); return g;
    };
    let lastArrow = null;
    const mark = (v, text, cls = '') => {
      layers.marks.querySelectorAll(`[data-mv="${v}"]`).forEach(e => e.remove());
      if (!text) return;
      const t = vert ? svg('text', { x: def.theme === 'floors' ? 52 : 345, y: pos(v) + 5, 'text-anchor': def.theme === 'floors' ? 'end' : 'start', class: 'mark ' + cls, 'data-mv': v }, text)
        : svg('text', { x: pos(v), y: axisY + (def.short ? 62 : 76), 'text-anchor': 'middle', class: 'mark ' + cls, 'data-mv': v }, text);
      layers.marks.append(t);
    };

    const api = {
      el: root,
      ticks: tickEls,
      value: () => cur,
      act(verb, args, instant) {
        switch (verb) {
          case 'at': place(args[0] === 'none' ? null : toNum(args[0]), true); return 0;
          case 'walk': {
            const target = toNum(args[0]); if (cur === null) { place(target, true); return 0; }
            const steps = []; let v = cur; while (v !== target) { const nv = v + Math.sign(target - v); steps.push([v, nv]); v = nv; }
            if (instant) { steps.forEach(([a, b]) => hop(a, b, true)); place(target, true); return 0; }
            const per = scene.t(620);
            steps.forEach(([a, b], k) => scene.later(k * per, () => { hop(a, b); place(b); }));
            return steps.length * per + 120;
          }
          case 'clear': layers.hops.innerHTML = ''; layers.arrows.innerHTML = ''; layers.marks.innerHTML = ''; lastArrow = null; Object.values(tickEls).forEach(t => t.classList.remove('hl', 'pred')); return 0;
          case 'clearhops': layers.hops.innerHTML = ''; return 0;
          case 'arrow': { const from = toNum(args[0]), d = toNum(args[1]); layers.arrows.querySelectorAll('.chg').forEach(e => e.classList.add('ghost')); lastArrow = { from, d }; arrow(from, d, args[2], '', instant); return instant ? 0 : 520; }
          case 'flip': {
            if (!lastArrow) return 0;
            layers.arrows.querySelectorAll('.chg').forEach(e => e.classList.add('ghost'));
            const nd = -lastArrow.d; lastArrow = { from: lastArrow.from, d: nd };
            arrow(lastArrow.from, nd, args[0] || 'reversed: ' + signed(nd), 'rev', instant);
            return instant ? 0 : 760;
          }
          case 'noarrow': layers.arrows.innerHTML = ''; lastArrow = null; return 0;
          case 'mark': mark(toNum(args[0]), args[1] || '', args[2] || ''); return instant ? 0 : 200;
          case 'hlv': args.forEach(a => tickEls[toNum(a)] && tickEls[toNum(a)].classList.add('hl')); return instant ? 0 : 220;
          case 'unhlv': args.forEach(a => tickEls[toNum(a)] && tickEls[toNum(a)].classList.remove('hl')); return 0;
          case 'pred': { const v = toNum(args[0]); if (tickEls[v]) tickEls[v].classList.add('pred'); mark(v, 'your answer', 'pred-l'); return 0; }
          case 'tick': args.forEach(a => tickEls[toNum(a)] && tickEls[toNum(a)].classList.remove('is-hidden')); return instant ? 0 : 260;
          case 'ticks': {
            const a = toNum(args[0]), b = toNum(args[1]), dir = Math.sign(b - a) || 1, vals = [];
            for (let v = a; v !== b + dir; v += dir) vals.push(v);
            if (instant) { vals.forEach(v => tickEls[v] && tickEls[v].classList.remove('is-hidden')); return 0; }
            const per = scene.t(300); vals.forEach((v, k) => scene.later(k * per, () => tickEls[v] && tickEls[v].classList.remove('is-hidden')));
            return vals.length * per;
          }
          case 'pt': {
            const v = toNum(args[0]);
            if (!vert) { const x = pos(v); layers.marks.append(svg('circle', { cx: x, cy: axisY, r: 8, class: 'pt' + (instant ? ' no-anim' : '') })); if (args[1]) layers.marks.append(svg('text', { x, y: axisY - 18, 'text-anchor': 'middle', class: 'pt-l' }, args[1])); }
            return instant ? 0 : 320;
          }
        }
        return null;
      },
      setPick(values, cb) {
        Object.entries(tickEls).forEach(([v, g]) => {
          const on = values && values.some(x => x === Number(v));
          g.classList.toggle('pickable', !!on);
          if (on) {
            g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button');
            g.setAttribute('aria-label', 'Choose ' + (def.theme === 'floors' ? 'floor ' : '') + num(Number(v)) + (def.theme === 'temp' ? ' degrees Celsius' : ''));
            g.onclick = () => cb(Number(v));
            g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cb(Number(v)); } };
          } else { g.removeAttribute('tabindex'); g.removeAttribute('role'); g.onclick = null; g.onkeydown = null; }
        });
      }
    };
    return api;
  }

  /* ---------------- counters (equal groups) ---------------- */
  function countersBlock(def, scene) {
    const el = h(`<div class="blk counters" data-id="${esc(def.id)}"></div>`);
    let n = def.n, g = def.group || 0, shownLabel = def.label !== false, ofText = def.of || '';
    const render = (fresh = 0) => {
      const dot = (k) => `<span class="dot${k >= n - fresh ? ' new' : ''}"></span>`;
      let html = '';
      if (!g) {
        html = `<div class="dots" style="--cols:${def.cols || Math.min(n, 12)}">${Array.from({ length: n }, (_, k) => dot(k)).join('')}</div>`;
        if (shownLabel) html += `<div class="cnt-l">${n} ${esc(def.noun || 'objects')}${ofText ? ' ' + esc(ofText) : ''}</div>`;
      } else {
        const q = Math.floor(n / g), r = n % g; let k = 0, groups = '';
        for (let i = 0; i < q; i++) { groups += `<span class="grp">${Array.from({ length: g }, () => dot(k++)).join('')}</span>`; }
        if (r) groups += `<span class="grp extra" aria-label="left over">${Array.from({ length: r }, () => dot(k++)).join('')}<em>left over</em></span>`;
        html = `<div class="groups">${groups}</div>`;
        if (shownLabel) html += `<div class="cnt-l">${q} group${q === 1 ? '' : 's'} of ${g}${r ? `, <b>${r} left over</b>` : ', none left over'}</div>`;
      }
      el.innerHTML = html;
    };
    render();
    return {
      el,
      act(verb, args, instant) {
        if (verb === 'group') { g = toNum(args[0]); render(); return instant ? 0 : 700; }
        if (verb === 'ungroup') { g = 0; render(); return instant ? 0 : 400; }
        if (verb === 'count') { const nn = toNum(args[0]); const fresh = Math.max(0, nn - n); n = nn; render(instant ? 0 : fresh); return instant ? 0 : 650; }
        return null;
      }
    };
  }

  /* ---------------- factor tree ---------------- */
  function treeBlock(def, scene) {
    const el = h(`<div class="blk tree" data-id="${esc(def.id)}"></div>`);
    const splits = {}; (def.splits || []).forEach(([p, a, b]) => { splits[p] = [a, b]; });
    const open = new Set(def.open || []), prime = new Set(def.primes || []);
    let all = !!def.all;
    const value = p => { if (p === 'r') return def.root; const parent = p.slice(0, -1), side = Number(p.slice(-1)); return splits[parent][side]; };
    const render = (fresh = '') => {
      // layout full tree for stable positions
      const leaves = [], depthOf = {};
      const walk = (p, d) => { depthOf[p] = d; if (splits[p]) { walk(p + '0', d + 1); walk(p + '1', d + 1); } else leaves.push(p); };
      walk('r', 0);
      const xs = {}; leaves.forEach((p, i) => { xs[p] = i; });
      const setX = p => { if (splits[p]) { setX(p + '0'); setX(p + '1'); xs[p] = (xs[p + '0'] + xs[p + '1']) / 2; } };
      setX('r');
      const maxD = Math.max(...Object.values(depthOf));
      const W = Math.max(260, leaves.length * 96), Hh = 70 + maxD * 86;
      const X = p => 48 + xs[p] * ((W - 96) / Math.max(1, leaves.length - 1 || 1)) + (leaves.length === 1 ? (W - 96) / 2 : 0);
      const Y = p => 40 + depthOf[p] * 86;
      const visible = p => p === 'r' || (all || open.has(p.slice(0, -1)));
      const visibleDeep = p => { for (let i = 2; i <= p.length; i++) if (!visible(p.slice(0, i))) return false; return true; };
      let lines = '', nodes = '';
      Object.keys(depthOf).forEach(p => {
        if (!visibleDeep(p)) return;
        if (p !== 'r') lines += `<line x1="${X(p.slice(0, -1))}" y1="${Y(p.slice(0, -1)) + 25}" x2="${X(p)}" y2="${Y(p) - 25}" class="${fresh && p.startsWith(fresh) && p !== fresh ? 'new' : ''}"/>`;
        const isLeafShown = !(all || open.has(p)) || !splits[p];
        const pr = prime.has(p) || (def.autoPrime && isLeafShown && L.math.isPrime(value(p)));
        nodes += `<g class="node${pr ? ' prime' : ''}${fresh && p.startsWith(fresh) && p !== fresh ? ' new' : ''}" data-id="${esc(def.id)}.${p}"><circle cx="${X(p)}" cy="${Y(p)}" r="25"/><text x="${X(p)}" y="${Y(p) + 8}" text-anchor="middle">${value(p)}</text>${pr ? `<text x="${X(p)}" y="${Y(p) + 44}" text-anchor="middle" class="pl">prime</text>` : ''}</g>`;
      });
      el.innerHTML = `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Factor tree for ${def.root}">${lines}${nodes}</svg>`;
    };
    render();
    return {
      el,
      act(verb, args, instant) {
        if (verb === 'split') { open.add(args[0]); render(instant ? '' : args[0]); return instant ? 0 : 700; }
        if (verb === 'prime') { args.forEach(a => prime.add(a)); render(); return instant ? 0 : 300; }
        if (verb === 'all') { all = true; render(); return instant ? 0 : 500; }
        return null;
      }
    };
  }

  /* ---------------- division ladder ---------------- */
  function ladderBlock(def) {
    const el = h(`<div class="blk ladder" data-id="${esc(def.id)}"></div>`);
    const rows = []; let q = def.n;
    (def.divisors || []).forEach(d => { rows.push([d, q]); q = q / d; });
    rows.push(['', q]);
    let shown = def.shown || 0;
    const render = () => {
      el.innerHTML = `<table aria-label="Division ladder for ${def.n}">${rows.map(([d, v], i) => `<tr class="${i > shown ? 'is-hidden' : ''}${i === shown && i === rows.length - 1 ? ' stop' : ''}"><td class="dv">${d === '' ? '' : d}</td><td class="qv">${v}${i === rows.length - 1 && i <= shown ? ' <small>stop</small>' : ''}</td></tr>`).join('')}</table>`;
    };
    render();
    return {
      el,
      act(verb, args, instant) {
        if (verb === 'rung') { shown = Math.min(rows.length - 1, toNum(args[0])); render(); return instant ? 0 : 650; }
        if (verb === 'rungs') { shown = rows.length - 1; render(); return instant ? 0 : 400; }
        return null;
      }
    };
  }

  /* ---------------- area model ---------------- */
  function areaBlock(def) {
    const el = h(`<div class="blk area" data-id="${esc(def.id)}"></div>`);
    const hgt = def.h, ws = def.widths, total = ws.reduce((a, b) => a + b, 0), u = def.unit || '';
    const remove = def.mode === 'remove';
    const k = Math.min(520 / total, 190 / hgt), W = total * k + 120, Hh = hgt * k + 96;
    const st = { split: !!def.split, areas: !!def.areas, shade: !!def.shade, total: !!def.total };
    const render = () => {
      const x0 = 70, y0 = 46, x1 = x0 + ws[0] * k, rw = total * k, rh = hgt * k;
      let s = `<rect x="${x0}" y="${y0}" width="${rw}" height="${rh}" class="full"/>`;
      if (remove && st.shade) s += `<rect x="${x1}" y="${y0}" width="${ws[1] * k}" height="${rh}" class="removed"/>`;
      if (st.split || st.shade) s += `<line x1="${x1}" x2="${x1}" y1="${y0}" y2="${y0 + rh}" class="div"/>`;
      s += `<text x="${x0 - 12}" y="${y0 + rh / 2 + 6}" text-anchor="end" class="dl">${hgt}${u}</text>`;
      if (st.split || st.shade) {
        s += `<text x="${x0 + ws[0] * k / 2}" y="${y0 - 14}" text-anchor="middle" class="dl">${ws[0]}${u}</text>`;
        s += `<text x="${x1 + ws[1] * k / 2}" y="${y0 - 14}" text-anchor="middle" class="dl">${ws[1]}${u}</text>`;
      } else s += `<text x="${x0 + rw / 2}" y="${y0 - 14}" text-anchor="middle" class="dl">${def.topLabel || total + u}</text>`;
      if (st.areas) {
        const lab = (w) => `${hgt} × ${w} = ${hgt * w}`;
        if (remove) {
          s += `<text x="${x0 + ws[0] * k / 2}" y="${y0 + rh / 2 + 7}" text-anchor="middle" class="ar">${lab(ws[0])}</text>`;
          s += `<text x="${x1 + ws[1] * k / 2}" y="${y0 + rh / 2 - 4}" text-anchor="middle" class="ar rm">remove</text><text x="${x1 + ws[1] * k / 2}" y="${y0 + rh / 2 + 18}" text-anchor="middle" class="ar rm">${lab(ws[1])}</text>`;
        } else {
          s += `<text x="${x0 + ws[0] * k / 2}" y="${y0 + rh / 2 + 7}" text-anchor="middle" class="ar">${lab(ws[0])}</text>`;
          s += `<text x="${x1 + ws[1] * k / 2}" y="${y0 + rh / 2 + 7}" text-anchor="middle" class="ar">${lab(ws[1])}</text>`;
        }
      }
      if (st.total) s += `<text x="${x0 + rw / 2}" y="${y0 + rh + 34}" text-anchor="middle" class="tot">${def.totalLabel || ''}</text>`;
      el.innerHTML = `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Area model">${s}</svg>`;
    };
    render();
    return {
      el,
      act(verb, args, instant) {
        if (['split', 'areas', 'shade', 'total'].includes(verb)) { st[verb] = true; render(); return instant ? 0 : 650; }
        return null;
      }
    };
  }

  /* ---------------- truth switches ---------------- */
  function truthBlock(def) {
    const el = h(`<div class="blk truth" data-id="${esc(def.id)}"></div>`);
    const vals = {}; (def.vars || []).forEach(([k, , v]) => { vals[k] = v === undefined || v === null ? null : !!v; });
    let expr = def.expr || '', showResult = !!def.result, label = def.label || '';
    const pill = v => v === null ? '<span class="tv unk">?</span>' : v ? '<span class="tv t">True ✓</span>' : '<span class="tv f">False ✗</span>';
    const render = (pulse) => {
      let res = '';
      if (expr) {
        const ast = L.logic.parse(expr);
        const ready = ast && [...L.logic.varsOf(ast)].every(k => vals[k] !== null && vals[k] !== undefined);
        const v = ready ? L.logic.evaluate(ast, vals) : null;
        res = `<div class="truth-res${showResult ? '' : ' is-hidden'}"><span class="expr">${esc(label || expr.replace(/([∧∨])/g, ' $1 '))}</span>${pill(showResult ? v : null)}</div>`;
      }
      el.innerHTML = (def.vars || []).map(([k, text]) => `<div class="truth-row${pulse === k ? ' pulse' : ''}" data-id="${esc(def.id)}.${k}"><span class="var">${k}</span><span class="stmt">${esc(text)}</span>${pill(vals[k])}</div>`).join('') + res;
    };
    render();
    return {
      el,
      act(verb, args, instant) {
        if (verb === 'set') { vals[args[0]] = args[1] === '1' || args[1] === 'T' || args[1] === 'true'; render(instant ? '' : args[0]); return instant ? 0 : 600; }
        if (verb === 'eval') { showResult = true; render(); return instant ? 0 : 600; }
        if (verb === 'hideval') { showResult = false; render(); return 0; }
        if (verb === 'expr') { expr = args[0]; render(); return instant ? 0 : 400; }
        if (verb === 'label') { label = args[0]; render(); return instant ? 0 : 400; }
        return null;
      }
    };
  }

  /* ---------------- sentence with selectable spans ---------------- */
  function sentenceBlock(def) {
    const el = h(`<div class="blk sentence" data-id="${esc(def.id)}"></div>`);
    el.innerHTML = '<p>' + def.parts.map(p => Array.isArray(p) ? `<span class="span" data-id="${esc(p[0])}"><span class="sp-t">${esc(p[1])}</span><span class="sp-tag"></span></span>` : esc(p)).join('') + '</p>';
    return {
      el,
      act(verb, args, instant, scene) {
        if (verb === 'tag') { const s = scene.find(args[0]); if (s) { s.classList.add('tagged'); s.querySelector('.sp-tag').textContent = args[1]; } return instant ? 0 : 450; }
        if (verb === 'sym') { const s = scene.find(args[0]); if (s) { s.classList.add('symbol'); s.querySelector('.sp-t').textContent = args[1]; } return instant ? 0 : 600; }
        return null;
      }
    };
  }

  /* ---------------- text / cards / links ---------------- */
  function textBlock(def) {
    const el = h(`<div class="blk text ${esc(def.cls || '')}${def.hidden ? ' is-hidden' : ''}${def.gone ? ' gone' : ''}" data-id="${esc(def.id)}">${markup(def.text)}</div>`);
    return { el, act: () => null };
  }
  function cardsBlock(def) {
    const hidden = new Set(def.hide || []);
    const el = h(`<div class="blk cards ${esc(def.cls || '')}${def.hidden ? ' is-hidden' : ''}" data-id="${esc(def.id)}">${def.items.map(([id, main, sub, cls]) => `<div class="card ${esc(cls || '')}${hidden.has(id) || def.hideAll ? ' is-hidden' : ''}" data-id="${esc(id)}"><div class="card-main">${markup(main)}</div>${sub ? `<div class="card-sub">${markup(sub)}</div>` : ''}</div>`).join('')}</div>`);
    return { el, act: () => null };
  }
  function linksBlock(def, scene) {
    const el = h(`<div class="blk links" data-id="${esc(def.id)}">${def.items.map(([text, chapter], i) => `<button class="link-item" data-i="${i}" data-id="${esc(def.id)}.${i}"><span>${markup(text)}</span><small>Replay ↺</small></button>`).join('')}</div>`);
    el.querySelectorAll('button').forEach(b => { b.onclick = () => scene.opts.onJump && scene.opts.onJump(def.items[Number(b.dataset.i)][1]); });
    return { el, act: () => null };
  }

  const KINDS = window.SceneKinds = window.SceneKinds || {};
  Object.assign(KINDS, { line: lineBlock, counters: countersBlock, tree: treeBlock, ladder: ladderBlock, area: areaBlock, truth: truthBlock, sentence: sentenceBlock, text: textBlock, cards: cardsBlock, links: linksBlock });

  /* ---------------- scene ---------------- */
  class Scene {
    constructor(container, stage, opts = {}) {
      this.container = container; this.opts = opts; this.gentle = !!opts.gentle;
      this.blocks = {}; this.queue = []; this.timers = new Set(); this.paused = false; this.running = false; this.alive = true;
      container.innerHTML = '';
      const root = document.createElement('div'); root.className = 'stage-blocks';
      (stage.blocks || []).forEach(b => root.append(this.mount(b)));
      container.append(root); this.root = root;
      if (stage.init) this.apply(stage.init, true);
    }
    mount(b) {
      if (b.kind === 'row' || b.kind === 'col') {
        const w = document.createElement('div'); w.className = 'lay-' + b.kind; b.blocks.forEach(x => w.append(this.mount(x))); return w;
      }
      const impl = KINDS[b.kind]; if (!impl) throw new Error('Unknown block ' + b.kind);
      const api = impl(b, this); this.blocks[b.id] = api;
      if (b.kind === 'line') { const wrap = document.createElement('div'); wrap.className = 'blk line-wrap' + (b.orient === 'v' ? ' v' : '') + (b.hiddenBlock ? ' is-hidden' : ''); wrap.dataset.id = b.id; wrap.append(api.el); return wrap; }
      if (b.hidden) api.el.classList.add('is-hidden');
      if (b.maxw && api.el.style) api.el.style.width = `min(100%,${b.maxw}px)`;
      return api.el;
    }
    find(id) { return this.root.querySelector(`[data-id="${CSS.escape(id)}"]`); }
    t(ms) { return this.opts.fast ? Math.min(ms, 6) : this.gentle ? Math.min(ms, 380) : ms; }
    later(ms, fn) { const t = setTimeout(() => { this.timers.delete(t); if (this.alive) fn(); }, ms); this.timers.add(t); }
    // Execute one action; returns its duration in ms.
    exec(a, instant) {
      const [verb, target, ...args] = a;
      const el = target ? this.find(target) : null;
      switch (verb) {
        case 'show': [target, ...args].forEach(id => { const e = this.find(id); e && e.classList.remove('is-hidden', 'gone'); }); return instant ? 0 : 320;
        case 'hide': [target, ...args].forEach(id => { const e = this.find(id); e && e.classList.add('is-hidden'); }); return instant ? 0 : 250;
        case 'gone': [target, ...args].forEach(id => { const e = this.find(id); e && e.classList.add('gone'); }); return 0;
        case 'hl': [target, ...args].forEach(id => { const e = this.find(id); e && e.classList.add('hl'); }); return instant ? 0 : 260;
        case 'unhl': [target, ...args].forEach(id => { const e = this.find(id); e && e.classList.remove('hl'); }); return 0;
        case 'ok': [target, ...args].forEach(id => { const e = this.find(id); e && (e.classList.remove('no'), e.classList.add('ok')); }); return instant ? 0 : 280;
        case 'no': [target, ...args].forEach(id => { const e = this.find(id); e && (e.classList.remove('ok'), e.classList.add('no')); }); return instant ? 0 : 280;
        case 'dim': [target, ...args].forEach(id => { const e = this.find(id); e && e.classList.add('dim'); }); return instant ? 0 : 200;
        case 'undim': [target, ...args].forEach(id => { const e = this.find(id); e && e.classList.remove('dim'); }); return 0;
        case 'text': if (el) { el.innerHTML = markup(args.join(' ')); el.classList.remove('is-hidden', 'gone'); if (!instant) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } } return instant ? 0 : 380;
        case 'cls': if (el) el.classList.add(...args); return 0;
        case 'wait': return instant ? 0 : Number(target) || 400;
      }
      const blk = this.blocks[target];
      if (blk) { const d = blk.act(verb, args, instant, this); if (d !== null && d !== undefined) return d; }
      if (this.opts.debug) console.warn('Unknown action', a.join(' '));
      return 0;
    }
    apply(str, instant) { for (const a of L.parseActions(str)) this.exec(a, true); }
    enqueue(str) { for (const a of L.parseActions(str)) this.queue.push(a); this.pump(); }
    pump() {
      if (this.running || this.paused || !this.alive) return;
      const a = this.queue.shift(); if (!a) return;
      this.running = true;
      const d = this.exec(a, false);
      const wait = this.t(d);
      this.later(Math.max(0, wait), () => { this.running = false; this.pump(); });
    }
    get idle() { return !this.running && !this.queue.length; }
    pause() { this.paused = true; }
    resume() { this.paused = false; this.pump(); }
    flush() { const q = this.queue; this.queue = []; q.forEach(a => this.exec(a, true)); }
    setPick(values, cb) { Object.values(this.blocks).forEach(b => b.setPick && b.setPick(values, cb)); }
    pickTargets() { return Object.values(this.blocks).filter(b => b.setPick); }
    lineIds() { return Object.keys(this.blocks).filter(k => this.blocks[k].setPick); }
    destroy() { this.alive = false; this.timers.forEach(t => clearTimeout(t)); this.timers.clear(); this.queue = []; }
  }
  window.Scene = Scene;
  window.SceneUtil = { markup, esc, num, svg, h, toNum };
})();
