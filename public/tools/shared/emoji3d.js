/* 3D illustrations for emoji (Microsoft Fluent Emoji 3D, MIT licence; files in
   ./emoji/<codepoint>.webp, list in ./emoji/manifest.js).

   The simulations draw their objects as emoji — in SVG <text> elements inside a
   scene, and as plain text in cards and buttons. Emoji3D.watch(root) swaps each
   one for its 3D illustration as it appears, so every simulation — built-in or
   generated — looks the same everywhere without touching its own code. Anything
   without an illustration is left as it was.

   SVG: a <text> whose text is only emoji becomes a <g> of <image>s placed where
   the glyphs were (from its x/y, font-size and text-anchor); its class, style,
   transform and child animations carry over (x/y animations become a translate).
   HTML: each emoji in a text node becomes an inline <img class="emoji3d">. */
(function () {
  'use strict';
  const SET = new Set(window.Emoji3DSet || []);
  const BASE = (document.currentScript && document.currentScript.src.replace(/emoji3d\.js.*$/, '')) + 'emoji/';
  const ONE = /\p{Extended_Pictographic}️?/gu;
  const ONLY = /^(?:\p{Extended_Pictographic}️?|\s)+$/u;
  const HAS = /\p{Extended_Pictographic}/u;
  const SVGNS = 'http://www.w3.org/2000/svg';

  const code = e => [...e].filter(c => c !== '️').map(c => c.codePointAt(0).toString(16)).join('-');
  const url = e => { const k = code(e); return SET.has(k) ? BASE + k + '.webp' : null; };

  function svgText(t) {
    const text = [...t.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join('');
    // The app's own illustration (../shared/sprites.js): asked for by name, or
    // standing in for an emoji that has one. Drawn in the emoji's place.
    const S = window.Sprites;
    const named = S && t.getAttribute('data-sprite');
    if (named && S.has(named)) return place(t, [S.svg(named)], 'sprite');
    if (!text.trim() || !ONLY.test(text)) return;
    const list = text.match(ONE);
    if (S && list && list.every(e => S.forEmoji(e))) return place(t, list.map(e => S.svg(S.forEmoji(e))), 'sprite');
    if (!list || !list.every(url)) return;
    place(t, list.map(e => `<image href="${url(e)}" width="100" height="100"/>`), 'emoji3d');
  }

  /** Replaces <text> `t` with drawings (each in a 100×100 box) where its glyphs were. */
  function place(t, drawings, cls) {
    const cs = getComputedStyle(t);
    const fs = parseFloat(t.getAttribute('font-size')) || parseFloat(cs.fontSize) || 16;
    const anchor = t.getAttribute('text-anchor') || cs.textAnchor || 'start';
    const x = parseFloat(t.getAttribute('x')) || 0, y = parseFloat(t.getAttribute('y')) || 0;
    const size = fs * 1.12, total = size * drawings.length;
    const x0 = anchor === 'middle' ? x - total / 2 : anchor === 'end' ? x - total : x;
    const g = document.createElementNS(SVGNS, 'g');
    for (const a of ['class', 'style', 'transform', 'opacity']) if (t.hasAttribute(a)) g.setAttribute(a, t.getAttribute(a));
    g.classList.add(cls);
    drawings.forEach((d, i) => {
      const inner = document.createElementNS(SVGNS, 'g');
      inner.setAttribute('transform', `translate(${x0 + i * size} ${y - fs * 0.92}) scale(${size / 100})`);
      inner.innerHTML = d;
      g.appendChild(inner);
    });
    // Animations of the text move the whole group; x/y attribute animations become a translate.
    for (const an of [...t.children]) {
      const name = an.getAttribute('attributeName');
      if (an.tagName === 'animate' && (name === 'x' || name === 'y')) {
        const tr = document.createElementNS(SVGNS, 'animateTransform');
        for (const a of an.getAttributeNames()) if (!['attributeName', 'from', 'to', 'values', 'by'].includes(a)) tr.setAttribute(a, an.getAttribute(a));
        tr.setAttribute('attributeName', 'transform');
        tr.setAttribute('type', 'translate');
        tr.setAttribute('additive', 'sum');
        const base = name === 'x' ? x : y;
        const pt = v => { const d = parseFloat(v) - base; return name === 'x' ? `${d} 0` : `0 ${d}`; };
        if (an.hasAttribute('values')) tr.setAttribute('values', an.getAttribute('values').split(';').map(pt).join(';'));
        else { tr.setAttribute('from', pt(an.getAttribute('from') ?? base)); tr.setAttribute('to', pt(an.getAttribute('to'))); }
        g.appendChild(tr);
      } else {
        g.appendChild(an.cloneNode(true));
      }
    }
    t.replaceWith(g);
  }

  function htmlText(node) {
    const s = node.data;
    if (!HAS.test(s)) return;
    const frag = document.createDocumentFragment();
    let last = 0, changed = false;
    for (const m of s.matchAll(ONE)) {
      const u = url(m[0]);
      if (!u) continue;
      if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
      const img = document.createElement('img');
      img.className = 'emoji3d';
      img.src = u;
      img.alt = m[0];
      img.draggable = false;
      frag.appendChild(img);
      last = m.index + m[0].length;
      changed = true;
    }
    if (!changed) return;
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    node.replaceWith(frag);
  }

  function apply(root) {
    if (!SET.size || !root) return;
    if (root.nodeType === 3) { if (!root.parentNode || root.parentNode.closest('svg, script, style, textarea')) return; htmlText(root); return; }
    if (root.nodeType !== 1) return;
    if (root.tagName === 'text') { svgText(root); return; }
    root.querySelectorAll('text').forEach(svgText);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (HAS.test(n.data) && !n.parentNode.closest('svg, script, style, textarea, option') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT)
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(htmlText);
  }

  function watch(root) {
    apply(root);
    new MutationObserver(list => {
      for (const m of list) {
        if (m.type === 'characterData') apply(m.target);
        else m.addedNodes.forEach(apply);
      }
    }).observe(root, { childList: true, subtree: true, characterData: true });
  }

  window.Emoji3D = { apply, watch, url, has: e => !!url(e) };
})();
