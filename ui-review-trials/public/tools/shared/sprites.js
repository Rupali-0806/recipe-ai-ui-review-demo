/* The app's own illustrations for the simulations: one drawing style (soft navy
   outline, flat fills from the app palette, one highlight, a contact shadow on
   the ground) instead of emoji.

   Every sprite is drawn in a 100×100 box (grounded things stand on its bottom
   edge) and is asked for by name:
     Sprites.svg('bin')                      an object
     Sprites.svg('bus:flip')                 any sprite, mirrored
     Sprites.svg('kid:throw:happy')          the student: pose, then mood
     Sprites.svg('face:yum')                 just the student's face
     Sprites.svg('keeper:diveR')             a goalkeeper (the other student)
   "kid" is this experiment's student — a girl or a boy, alternating between
   experiments (see Sprites.setKid); "mate" is the other one.

   Scenes ask for a sprite with <text data-sprite="name">, or keep using an emoji
   that has a sprite (Sprites.forEmoji); ../shared/emoji3d.js draws it in the
   emoji's place, so layouts and animations stay the same. Experiments written
   by the Claude API pick names from Sprites.catalog() (the backend keeps the
   same list in services/sprites.py). */
(function () {
  'use strict';
  const OL = '#34306b';                       // outline
  const W = 2;                                // outline width
  const SKIN = { girl: '#c98a62', boy: '#b47650' };
  const HAIR = '#2a2140';
  const C_ = {
    violet: '#7d6fea', lav: '#dcd6f7', lav2: '#c3baf0', navy: '#2f3470', coral: '#f2836b', amber: '#f6c453', orange: '#f2994a',
    teal: '#3fbfa0', green: '#6cc070', leaf: '#4fae6b', sky: '#9fd3ef', ice: '#dff1fb', blue: '#5b8def', red: '#e2574c',
    brown: '#b07a4f', wood: '#c9926a', grey: '#c9c6d8', dark: '#4b4453', white: '#ffffff', cream: '#fff6dd', pink: '#f4a3b4',
  };
  const SHADOW = '<ellipse cx="50" cy="98" rx="26" ry="3.2" fill="#2a2450" opacity=".14"/>';
  const SH = (rx = 26) => `<ellipse cx="50" cy="97.6" rx="${rx}" ry="3.2" fill="#2a2450" opacity=".14"/>`;

  // Drawing helpers: every shape gets the same outline.
  const st = `stroke="${OL}" stroke-width="${W}" stroke-linejoin="round" stroke-linecap="round"`;
  const P = (d, f) => `<path d="${d}" fill="${f}" ${st}/>`;
  const C = (cx, cy, r, f) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" ${st}/>`;
  const E = (cx, cy, rx, ry, f, t) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${st}${t ? ` transform="${t}"` : ''}/>`;
  const R = (x, y, w, h, r, f, t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${st}${t ? ` transform="${t}"` : ''}/>`;
  const L = (d, c = OL, w = W) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const F = (d, f, o = 1) => `<path d="${d}" fill="${f}" opacity="${o}"/>`;                 // a fill without outline
  const HI = (d, w = 3) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity=".6"/>`;
  const line = (pts, color, w) => {
    const d = 'M' + pts.map(p => p.join(' ')).join(' L');
    return `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w + W * 1.6}" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  const rays = (cx, cy, r1, r2, n, c, w) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return line([[cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)], [cx + r2 * Math.cos(a), cy + r2 * Math.sin(a)]], c, w);
  }).join('');
  const zig = (x, y, s) => L(`M${x} ${y} h${s} l${-s} ${s} h${s}`, C_.violet, s / 3.2);

  // ── The student ─────────────────────────────────────────────────────────────
  const shoe = ([x, y], dir = 1) => `<ellipse cx="${x + 2 * dir}" cy="${y + 1}" rx="5" ry="3" fill="${HAIR}" stroke="${OL}" stroke-width="1.2"/>`;
  const hand = ([x, y], color) => `<circle cx="${x}" cy="${y}" r="${color ? 4.2 : 3.1}" fill="${color || 'currentColor'}" stroke="${OL}" stroke-width="1.4"/>`;

  // Limb paths per pose: [back arm, front arm, back leg, front leg]; shoulders at y≈45, hips at y≈70.
  const POSES = {
    stand: { aB: [[41, 46], [37, 57], [37, 66]], aF: [[59, 46], [63, 57], [63, 66]], lB: [[46, 70], [45, 83], [45, 94]], lF: [[54, 70], [55, 83], [55, 94]] },
    walk:  { aB: [[41, 46], [35, 55], [36, 64]], aF: [[59, 46], [64, 55], [67, 62]], lB: [[46, 70], [43, 83], [39, 94]], lF: [[54, 70], [57, 83], [61, 94]] },
    run:   { aB: [[41, 46], [33, 52], [30, 46]], aF: [[59, 46], [66, 55], [62, 62]], lB: [[46, 70], [39, 80], [33, 86]], lF: [[54, 70], [62, 80], [60, 94]] },
    throw: { aB: [[41, 46], [34, 54], [31, 61]], aF: [[59, 46], [67, 38], [74, 29]], lB: [[46, 70], [42, 83], [39, 94]], lF: [[54, 70], [58, 83], [61, 94]] },
    kick:  { aB: [[41, 46], [33, 50], [26, 52]], aF: [[59, 46], [66, 53], [71, 59]], lB: [[46, 70], [46, 83], [46, 94]], lF: [[54, 70], [64, 79], [74, 82]] },
    hold:  { aB: [[41, 46], [37, 57], [37, 66]], aF: [[59, 46], [66, 39], [71, 31]], lB: [[46, 70], [45, 83], [44, 94]], lF: [[54, 70], [56, 83], [57, 94]] },
    ready: { aB: [[41, 46], [32, 39], [26, 31]], aF: [[59, 46], [68, 39], [74, 31]], lB: [[46, 70], [40, 83], [37, 94]], lF: [[54, 70], [60, 83], [63, 94]] },
    cheer: { aB: [[41, 46], [34, 36], [32, 25]], aF: [[59, 46], [66, 36], [68, 25]], lB: [[46, 70], [45, 83], [44, 94]], lF: [[54, 70], [55, 83], [56, 94]] },
    climb: { aB: [[41, 46], [35, 36], [33, 26]], aF: [[59, 46], [65, 52], [70, 49]], lB: [[46, 70], [41, 81], [43, 93]], lF: [[54, 70], [62, 75], [65, 85]] },
    skate: { aB: [[41, 46], [32, 47], [24, 43]], aF: [[59, 46], [68, 47], [76, 43]], lB: [[46, 70], [39, 80], [29, 86]], lF: [[54, 70], [55, 83], [55, 94]] },
  };

  function mouth(mood) {
    if (mood === 'happy' || mood === 'cool') return `<path d="M45.5 32.6 Q50 38.2 54.5 32.6 Z" fill="#7a2337" stroke="${OL}" stroke-width="1.1" stroke-linejoin="round"/><path d="M47.3 35.4 Q50 36.8 52.7 35.4" fill="none" stroke="#e8848f" stroke-width="1.4" stroke-linecap="round"/>`;
    if (mood === 'yum') return `<path d="M45.8 32.8 Q50 37 54.2 32.8" fill="none" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/><path d="M50.4 34.6 q2.6 3.6 4 -.2" fill="#e8848f" stroke="${OL}" stroke-width="1"/>`;
    if (mood === 'wow' || mood === 'scared') return `<ellipse cx="50" cy="34.4" rx="${mood === 'scared' ? 2.8 : 2.1}" ry="${mood === 'scared' ? 3.4 : 2.7}" fill="#7a2337" stroke="${OL}" stroke-width="1.1"/>`;
    if (mood === 'sad' || mood === 'no') return `<path d="M46.3 35.6 Q50 32.6 53.7 35.6" fill="none" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/>`;
    if (mood === 'yuck' || mood === 'dizzy') return `<path d="M45.6 34.4 q1.5 -1.6 2.9 0 q1.5 1.6 2.9 0 q1.5 -1.6 2.9 0" fill="none" stroke="${OL}" stroke-width="1.5" stroke-linecap="round"/>`;
    if (mood === 'tired' || mood === 'hot') return `<path d="M46.8 34.2 H53.2" fill="none" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/>`;
    if (mood === 'sleep') return `<ellipse cx="50" cy="34.2" rx="1.2" ry="1" fill="${OL}"/>`;
    return `<path d="M46.4 33.2 Q50 36 53.6 33.2" fill="none" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/>`;
  }
  function eyes(mood) {
    if (mood === 'tired' || mood === 'sleep') return `<path d="M43.6 ${mood === 'sleep' ? 28 : 28.6} Q45.5 ${mood === 'sleep' ? 29.6 : 27.4} 47.4 ${mood === 'sleep' ? 28 : 28.6} M52.6 ${mood === 'sleep' ? 28 : 28.6} Q54.5 ${mood === 'sleep' ? 29.6 : 27.4} 56.4 ${mood === 'sleep' ? 28 : 28.6}" fill="none" stroke="${OL}" stroke-width="1.5" stroke-linecap="round"/>`;
    if (mood === 'happy' || mood === 'yum') return `<path d="M43.6 28.8 Q45.5 26.4 47.4 28.8 M52.6 28.8 Q54.5 26.4 56.4 28.8" fill="none" stroke="${OL}" stroke-width="1.7" stroke-linecap="round"/>`;
    if (mood === 'cool') return `<path d="M41 25.6 H59 L58 29 Q55.6 31.6 52.6 29.6 L51 27.4 H49 L47.4 29.6 Q44.4 31.6 42 29 Z" fill="${HAIR}" stroke="${OL}" stroke-width="1" stroke-linejoin="round"/><path d="M43.6 27 L45.6 27" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".7"/>`;
    if (mood === 'yuck') return `<path d="M43.8 26.8 L47 28.4 L43.8 30 M56.2 26.8 L53 28.4 L56.2 30" fill="none" stroke="${OL}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (mood === 'dizzy') return `<path d="M44 26.6 L47 29.6 M47 26.6 L44 29.6 M53 26.6 L56 29.6 M56 26.6 L53 29.6" stroke="${OL}" stroke-width="1.5" stroke-linecap="round"/>`;
    const brow = mood === 'sad' || mood === 'no' ? `<path d="M43.4 24.6 L47 23.6 M56.6 24.6 L53 23.6" stroke="${OL}" stroke-width="1.3" stroke-linecap="round"/>`
      : mood === 'scared' ? `<path d="M43.4 23.4 Q45.5 22 47.4 23.2 M52.6 23.2 Q54.5 22 56.6 23.4" fill="none" stroke="${OL}" stroke-width="1.3" stroke-linecap="round"/>` : '';
    const r = mood === 'scared' ? 2.3 : 1.6;
    return brow + `<ellipse cx="45.5" cy="28.2" rx="${r}" ry="${r + 0.5}" fill="${mood === 'scared' ? '#fff' : OL}" stroke="${OL}" stroke-width="${mood === 'scared' ? 1 : 0}"/><ellipse cx="54.5" cy="28.2" rx="${r}" ry="${r + 0.5}" fill="${mood === 'scared' ? '#fff' : OL}" stroke="${OL}" stroke-width="${mood === 'scared' ? 1 : 0}"/>` +
      (mood === 'scared' ? `<circle cx="45.5" cy="28.6" r="1" fill="${OL}"/><circle cx="54.5" cy="28.6" r="1" fill="${OL}"/>` : `<circle cx="46" cy="27.5" r=".55" fill="#fff"/><circle cx="55" cy="27.5" r=".55" fill="#fff"/>`);
  }

  /** The head (hair, ears, face) at its place on the body: centre (50, 27). */
  function head(who, mood) {
    const skin = SKIN[who];
    let s = `<circle cx="37.8" cy="28.5" r="2.6" fill="${skin}" stroke="${OL}" stroke-width="1.4"/><circle cx="62.2" cy="28.5" r="2.6" fill="${skin}" stroke="${OL}" stroke-width="1.4"/>`;
    s += `<circle cx="50" cy="27" r="12.6" fill="${skin}" stroke="${OL}" stroke-width="${W}"/>`;
    s += who === 'girl'
      ? `<path d="M37.2 28 C36 13.5, 64 13.5, 62.8 28 C60.5 22, 55 19.6, 50 21.2 C45 19.6, 39.5 22, 37.2 28 Z" fill="${HAIR}" stroke="${OL}" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 15.2 Q49 19 50 21" fill="none" stroke="#4b3f6e" stroke-width="1.2"/>`
      : `<path d="M37.4 27 C36.4 14, 63.6 13, 62.6 26 C59.6 21.5, 56 21, 52 20.6 L49 22.4 L47 20.8 C43 21.2, 40 22.6, 37.4 27 Z" fill="${HAIR}" stroke="${OL}" stroke-width="1.4" stroke-linejoin="round"/>`;
    s += `<path d="M42 19.5 Q46 16.6 51 16.8" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".35"/>`;
    const blush = mood === 'hot' ? `<ellipse cx="42.4" cy="32" rx="3.4" ry="2.2" fill="#e2574c" opacity=".55"/><ellipse cx="57.6" cy="32" rx="3.4" ry="2.2" fill="#e2574c" opacity=".55"/>`
      : `<circle cx="42.4" cy="32.2" r="2.3" fill="#e8848f" opacity=".45"/><circle cx="57.6" cy="32.2" r="2.3" fill="#e8848f" opacity=".45"/>`;
    s += blush + eyes(mood) + mouth(mood);
    if (mood === 'hot') s += `<path d="M62 18 q2.4 3.6 0 5.4 q-2.4 -1.8 0 -5.4 Z" fill="#7cc9ed" stroke="${OL}" stroke-width=".9"/>`;
    if (mood === 'dizzy') s += `<path d="M40 12 q3 -3 6 0 M54 10 q3 -3 6 0" fill="none" stroke="${C_.amber}" stroke-width="1.6" stroke-linecap="round"/>`;
    return s;
  }
  const braids = who => who !== 'girl' ? '' : line([[38.5, 29], [36.5, 38], [36.8, 45]], HAIR, 5.2) + line([[61.5, 29], [63.5, 38], [63.2, 45]], HAIR, 5.2) +
    `<circle cx="36.8" cy="46" r="2" fill="${C_.violet}" stroke="${OL}" stroke-width="1"/><circle cx="63.2" cy="46" r="2" fill="${C_.violet}" stroke="${OL}" stroke-width="1"/>`;

  /** The student (or a keeper in kit): who = girl | boy. */
  function person(who, pose, mood, kit) {
    const P_ = POSES[pose] || POSES.stand, skin = SKIN[who];
    const shirt = kit === 'keeper' ? C_.orange : '#ffffff';
    const lower = kit === 'keeper' ? C_.navy : who === 'girl' ? '#5b5fd6' : '#4549a8';
    const glove = kit === 'keeper' ? '#2ec4a5' : null;
    const sock = kit === 'keeper' ? C_.orange : '#ffffff';
    const blade = pose === 'skate' ? ([x, y]) => L(`M${x - 6} ${y + 5} H${x + 8}`, '#8d93a6', 2.2) : () => '';
    let s = SHADOW + braids(who);
    s += line(P_.aB, skin, 5.2) + hand(P_.aB[2], glove).replace('currentColor', skin);
    s += line(P_.lB, skin, 6) + line(P_.lB.slice(1), sock, 6.2) + shoe(P_.lB[2], P_.lB[2][0] >= P_.lB[0][0] ? 1 : -1) + blade(P_.lB[2]);
    s += `<path d="M40 43 Q50 40 60 43 L62 66 Q50 69 38 66 Z" fill="${shirt}" stroke="${OL}" stroke-width="${W}" stroke-linejoin="round"/>`;
    s += `<path d="M55.5 43.2 Q58.5 43.4 60 43 L62 66 Q59 67 56.5 67.4 Z" fill="#2a2450" opacity=".07"/>`;
    if (kit === 'keeper') s += `<path d="M48 52 h4 v10 h-4 z" fill="#fff"/>`;
    else s += who === 'boy' ? `<path d="M50 44 L48 47.5 L50 57 L52 47.5 Z" fill="${C_.violet}" stroke="${OL}" stroke-width="1"/>`
      : `<path d="M46 43.5 L50 47 L54 43.5" fill="none" stroke="${C_.violet}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += who === 'girl' && kit !== 'keeper'
      ? `<path d="M40 60 L62 60 L66 76 Q50 79 34 76 Z" fill="${lower}" stroke="${OL}" stroke-width="${W}" stroke-linejoin="round"/>`
      : `<path d="M39 62 L61 62 L62 75 L51.5 75 L50 70 L48.5 75 L38 75 Z" fill="${lower}" stroke="${OL}" stroke-width="${W}" stroke-linejoin="round"/>`;
    s += line(P_.lF, skin, 6) + line(P_.lF.slice(1), sock, 6.2) + shoe(P_.lF[2], P_.lF[2][0] >= P_.lF[0][0] ? 1 : -1) + blade(P_.lF[2]);
    s += `<rect x="47" y="36" width="6" height="7" rx="2" fill="${skin}" stroke="${OL}" stroke-width="1.4"/>`;
    s += head(who, mood);
    s += line(P_.aF, skin, 5.2) + hand(P_.aF[2], glove).replace('currentColor', skin);
    return s;
  }
  /** Just the face, filling the box. */
  const face = (who, mood) => `<g transform="translate(50 56) scale(2.55) translate(-50 -27)">${braids(who)}${head(who, mood)}</g>`;

  // ── Objects ─────────────────────────────────────────────────────────────────
  const O = {
    // the bin experiment and friends
    bin: () => SHADOW + P('M14 26 L86 26 L76 96 Q50 99 24 96 Z', C_.lav) +
      L('M30 34 L33 90 M42 34 L43.5 92 M58 34 L56.5 92 M70 34 L67 90', '#b3a9ea', 2.4) + HI('M20 34 L26 90') +
      R(10, 19, 80, 11, 5.5, C_.lav2) + `<rect x="16" y="21.5" width="40" height="3" rx="1.5" fill="#fff" opacity=".6"/>`,
    paperball: () => C(50, 52, 40, '#fdfcff') +
      L('M28 40 L44 50 L36 68 M54 24 L60 44 L78 50 M52 62 L64 76 M44 50 L60 44', '#c8c1ea', 3) +
      L('M70 72 A40 40 0 0 1 32 86', 'rgba(42,36,80,.08)', 10) + `<ellipse cx="36" cy="32" rx="9" ry="5" fill="#fff" transform="rotate(-30 36 32)"/>`,
    football: () => C(50, 52, 41, '#fff') + F('M50 38 L63 47.5 L58 63 L42 63 L37 47.5 Z', C_.navy) +
      L('M50 38 L50 16 M63 47.5 L83 41 M58 63 L70 80 M42 63 L30 80 M37 47.5 L17 41') +
      F('M41 13 L50 16 L59 13 L56 11.5 Q50 10.5 44 11.5 Z M86 33 L83 41 L89 48 L90.8 42 Q89.6 37 86 33 Z M14 33 L17 41 L11 48 L9.2 42 Q10.4 37 14 33 Z M64 88 L70 80 L78 83 Q72 89 64 88 Z M36 88 L30 80 L22 83 Q28 89 36 88 Z', C_.navy) +
      `<ellipse cx="36" cy="30" rx="8" ry="4.5" fill="#fff" opacity=".9" transform="rotate(-30 36 30)"/>`,
    basketball: () => C(50, 52, 40, C_.orange) + L('M10 52 H90 M50 12 V92 M22 24 Q40 52 22 80 M78 24 Q60 52 78 80', OL, 2.2) + HI('M28 30 Q34 22 42 19', 4),
    volleyball: () => C(50, 52, 40, '#fff') + F('M50 12 Q78 24 86 48 Q70 36 50 38 Z', C_.amber) + F('M16 72 Q24 44 50 38 Q40 54 46 76 Z', C_.blue) +
      L('M50 38 Q70 36 86 48 M50 38 Q40 54 46 76 M50 38 Q46 24 50 12 M46 76 Q66 80 82 72 M50 12 Q78 24 86 48 M16 72 Q24 44 50 38') + C(50, 52, 40, 'none'),
    cricketball: () => C(50, 52, 38, '#c8413a') + L('M30 20 Q46 52 30 84 M70 20 Q54 52 70 84', '#fff', 2.4) + L('M34 30 l-4 2 M36 40 l-4 1 M36 64 l-4 -1 M34 74 l-4 -2', '#fff', 1.4) + HI('M58 22 Q66 26 70 32', 4),
    kite: () => L('M50 78 C42 84, 58 88, 50 94 S 56 99, 60 100', OL, 1.6) + P('M47 85 L53 82 L53 88 Z M51 92 L57 89 L56.5 95 Z', C_.coral) +
      F('M50 4 L84 36 L50 36 Z', C_.amber) + F('M50 4 L16 36 L50 36 Z', C_.coral) + F('M50 78 L84 36 L50 36 Z', C_.teal) + F('M50 78 L16 36 L50 36 Z', C_.violet) +
      L('M50 4 L84 36 L50 78 L16 36 Z', OL, W * 1.2) + L('M50 4 L50 78 M16 36 L84 36', 'rgba(255,255,255,.85)', 2) + HI('M26 32 L44 14', 3),
    bat: () => SH(18) + R(40, 6, 20, 70, 9, '#e8c58a', 'rotate(14 50 50)') + R(46, 74, 8, 22, 3, C_.dark, 'rotate(14 50 50)') + HI('M44 14 L39 64'),
    // weather and sky
    sun: () => rays(50, 50, 30, 44, 10, C_.amber, 5) + C(50, 50, 24, C_.amber) + HI('M38 40 Q42 32 50 30', 4),
    cloud: () => P('M24 74 Q8 74 10 59 Q12 46 27 48 Q29 29 48 31 Q63 20 75 38 Q92 38 90 57 Q90 74 73 74 Z', '#fdfcff') + HI('M30 54 Q32 44 42 42', 4),
    storm: () => P('M24 62 Q8 62 10 47 Q12 34 27 36 Q29 17 48 19 Q63 8 75 26 Q92 26 90 45 Q90 62 73 62 Z', '#b9bdd6') + P('M52 58 L38 80 L50 80 L44 96 L64 72 L52 72 L58 58 Z', C_.amber) + L('M26 70 l-4 8 M78 70 l-4 8', C_.blue, 3),
    suncloud: () => rays(36, 36, 21, 31, 9, C_.amber, 4) + C(36, 36, 17, C_.amber) + P('M30 82 Q16 82 18 69 Q20 58 33 60 Q35 44 52 46 Q65 37 75 52 Q90 52 88 68 Q88 82 73 82 Z', '#fdfcff'),
    snowflake: () => [0, 60, 120].map(a => `<g transform="rotate(${a} 50 50)">${line([[50, 12], [50, 88]], '#8fc7f0', 5)}${line([[42, 20], [50, 28], [58, 20]], '#8fc7f0', 4)}${line([[42, 80], [50, 72], [58, 80]], '#8fc7f0', 4)}</g>`).join(''),
    moon: () => P('M60 12 A40 40 0 1 0 88 70 A32 32 0 1 1 60 12 Z', '#f6e7a8') + C(36, 44, 4, '#ecd88e') + C(46, 70, 5, '#ecd88e'),
    drop: () => P('M50 8 Q76 46 76 62 A26 26 0 0 1 24 62 Q24 46 50 8 Z', '#7cc9ed') + HI('M36 60 Q36 48 44 38', 4),
    puff: () => C(30, 58, 16, '#ece9f6') + C(50, 46, 20, '#f4f2fb') + C(68, 60, 15, '#ece9f6') + L('M10 76 H40 M54 80 H90', C_.grey, 3),
    swirl: () => L('M50 52 a4 4 0 1 1 8 0 a10 10 0 1 1 -20 0 a16 16 0 1 1 32 0 a22 22 0 1 1 -44 0 a28 28 0 1 1 56 0', C_.blue, 4),
    bolt: () => P('M58 6 L22 56 L46 56 L38 94 L80 40 L54 40 Z', C_.amber) + HI('M52 16 L34 48', 3),
    flame: () => P('M50 6 Q72 30 74 56 A24 24 0 0 1 26 56 Q26 40 40 30 Q40 46 48 48 Q44 24 50 6 Z', C_.coral) + F('M50 42 Q63 56 61 70 A11 11 0 0 1 39 70 Q39 58 50 42 Z', C_.amber),
    rainbow: () => ['#e2574c', '#f2994a', '#f6c453', '#6cc070', '#5b8def', '#7d6fea'].map((c, i) => L(`M${10 + i * 5} 80 A${40 - i * 5} ${40 - i * 5} 0 0 1 ${90 - i * 5} 80`, c, 5)).join('') + P('M4 82 Q2 70 14 72 Q18 64 26 72 Q34 72 32 82 Z', '#fff') + P('M68 82 Q66 70 78 72 Q82 64 90 72 Q98 72 96 82 Z', '#fff'),
    // measuring and time
    thermometer: () => R(42, 8, 16, 70, 8, '#fff') + C(50, 80, 14, C_.red) + F('M46.5 30 h7 v46 h-7 z', C_.red) + L('M58 22 h6 M58 34 h6 M58 46 h6 M58 58 h6', OL, 1.6) + HI('M45 14 V40', 2),
    stopwatch: () => R(44, 6, 12, 10, 3, C_.coral) + R(47.5, 14, 5, 7, 1, C_.grey) + C(50, 58, 36, C_.violet) + C(50, 58, 29, '#fff') +
      L('M50 33 v4 M50 79 v4 M25 58 h4 M71 58 h4', OL, 2) + L('M50 58 L50 40', OL, 3) + L('M50 58 L62 64', C_.coral, 3) + C(50, 58, 3, OL),
    clock: () => C(50, 52, 42, C_.violet) + C(50, 52, 35, '#fff') + L('M50 21 v5 M50 78 v5 M19 52 h5 M76 52 h5', OL, 2.2) + L('M50 52 V32', OL, 3.2) + L('M50 52 L64 52', OL, 3.2) + C(50, 52, 3, OL) + HI('M30 30 Q38 22 48 21', 3),
    hourglass: () => R(22, 6, 56, 9, 3, C_.wood) + R(22, 85, 56, 9, 3, C_.wood) + P('M28 15 Q28 40 50 50 Q28 60 28 85 L72 85 Q72 60 50 50 Q72 40 72 15 Z', '#eef6ff') +
      F('M36 28 Q40 42 50 48 Q60 42 64 28 Z', C_.amber) + F('M33 85 Q36 70 50 66 Q64 70 67 85 Z', C_.amber) + L('M50 50 V66', C_.amber, 1.6),
    calendar: () => R(14, 18, 72, 72, 10, '#fff') + P('M14 28 Q14 18 24 18 H76 Q86 18 86 28 V38 H14 Z', C_.coral) + R(30, 10, 6, 16, 3, C_.grey) + R(64, 10, 6, 16, 3, C_.grey) +
      [0, 1, 2, 3].map(i => [0, 1, 2].map(j => `<rect x="${24 + i * 14}" y="${46 + j * 13}" width="8" height="7" rx="2" fill="${i === 2 && j === 1 ? C_.violet : C_.lav}"/>`).join('')).join(''),
    scale: () => SH(30) + R(46, 30, 8, 62, 3, C_.grey) + R(30, 90, 40, 7, 3, C_.violet) + L('M14 30 H86', OL, 4) + C(50, 30, 5, C_.violet) +
      L('M18 30 L10 56 M18 30 L26 56 M82 30 L74 56 M82 30 L90 56', OL, 1.4) + P('M6 56 H30 Q26 66 18 66 Q10 66 6 56 Z', C_.amber) + P('M70 56 H94 Q90 66 82 66 Q74 66 70 56 Z', C_.amber),
    ruler: () => R(8, 36, 84, 26, 4, C_.amber) + L('M16 36 v8 M26 36 v12 M36 36 v8 M46 36 v12 M56 36 v8 M66 36 v12 M76 36 v8 M86 36 v12', OL, 1.6),
    // kitchen and food
    cup: () => SH(30) + E(50, 90, 34, 6, C_.lav) + P('M24 44 L76 44 L70 82 Q50 90 30 82 Z', '#fff') + L('M74 52 Q92 52 88 66 Q84 76 70 74', OL, 6) + L('M74 52 Q92 52 88 66 Q84 76 70 74', '#fff', 3) +
      E(50, 44, 26, 5, '#a86b3c') + L('M40 34 q-4 -8 0 -14 q4 -6 0 -12 M54 34 q-4 -8 0 -14 q4 -6 0 -12', C_.grey, 2.6),
    jug: () => SH(24) + P('M30 26 L66 26 Q70 30 70 40 L72 90 Q50 96 28 90 L30 40 Q24 30 18 28 Q24 22 30 26 Z', C_.ice) + F('M30 58 L71 58 L72 90 Q50 96 28 90 Z', '#7cc9ed', .9) +
      L('M70 40 Q86 40 86 56 Q86 70 71 70', OL, 5) + HI('M36 36 V82', 3),
    glass: () => SH(22) + P('M26 18 L74 18 L68 94 L32 94 Z', '#eef7ff') + F('M28.5 46 L71.5 46 L68 94 L32 94 Z', '#9fd3ef') + L('M28.5 46 H71.5', '#5ba9d6', 2) + HI('M33 26 L36 86', 3),
    bottle: () => SH(18) + R(40, 6, 20, 10, 3, C_.blue) + P('M42 16 H58 Q58 26 66 32 V92 Q50 97 34 92 V32 Q42 26 42 16 Z', '#d6eefb') + F('M34.6 54 H65.4 V92 Q50 97 34.6 92 Z', '#9fd3ef') + HI('M40 38 V84', 3),
    icecube: () => P('M22 40 L44 28 L80 34 L58 46 Z', '#f2fbff') + P('M58 46 L80 34 L80 74 L58 88 Z', '#bfe3f5') + P('M22 40 L58 46 L58 88 L22 80 Z', '#dff1fb') + HI('M28 48 L50 52', 3),
    pan: () => E(42, 64, 34, 16, C_.dark) + R(72, 58, 26, 8, 4, C_.wood, 'rotate(-8 72 62)') + E(42, 60, 28, 11, '#5b5466') +
      P('M24 60 Q22 50 34 50 Q40 44 50 50 Q62 50 58 60 Q52 68 38 66 Q26 66 24 60 Z', '#fff') + C(42, 57, 6, C_.amber),
    popcorn: () => P('M26 46 L74 46 L68 96 L32 96 Z', '#fff') + F('M34 46 L40 46 L41 96 L36 96 Z M50 46 H56 L55 96 H50 Z M66 46 H72 L66 96 L63 96 Z', C_.red) +
      [[30, 40], [42, 34], [55, 32], [68, 38], [36, 28], [50, 22], [62, 26]].map(([x, y]) => C(x, y, 8, '#fff8e1')).join(''),
    icecream: () => P('M32 50 L68 50 L50 96 Z', '#e8b46a') + L('M38 58 L58 76 M46 54 L62 64 M62 58 L42 76 M54 54 L38 64', '#c48a3c', 1.6) +
      P('M27 52 Q24 40 34 36 Q34 18 50 18 Q66 18 66 36 Q76 40 73 52 Z', C_.pink) + C(50, 15, 5, C_.red) + HI('M36 34 Q38 26 46 24', 3),
    lemon: () => E(50, 56, 38, 28, '#f6dd4a', 'rotate(-14 50 56)') + E(88, 46, 5, 4, '#f6dd4a') + P('M58 26 Q70 12 84 18 Q74 30 58 26 Z', C_.leaf) + HI('M28 46 Q34 36 46 32', 4),
    banana: () => P('M14 36 Q34 92 86 68 Q90 60 82 60 Q44 76 26 30 Z', '#f6d34a') + F('M80 60 L90 58 L90 66 Z', C_.brown) + F('M14 36 L20 28 L26 30 Z', C_.brown) + HI('M26 44 Q40 72 70 68', 3),
    apple: () => P('M50 30 Q30 18 18 36 Q8 58 24 82 Q36 98 50 88 Q64 98 76 82 Q92 58 82 36 Q70 18 50 30 Z', C_.red) + L('M50 30 Q50 18 56 10', OL, 3) + P('M54 22 Q66 10 78 16 Q68 28 54 22 Z', C_.leaf) + HI('M28 44 Q30 34 38 30', 4),
    mango: () => P('M30 30 Q60 6 82 34 Q96 60 70 84 Q44 98 24 80 Q8 62 18 44 Q22 36 30 30 Z', '#f6b44a') + F('M30 30 Q60 6 82 34 Q60 30 30 30 Z', '#a7c957', .9) + L('M54 16 L60 8', OL, 3) + P('M60 10 Q74 0 84 8 Q72 16 60 10 Z', C_.leaf) + HI('M28 50 Q30 40 38 36', 4),
    egg: () => SH(20) + E(50, 58, 28, 36, '#fff7ea') + HI('M36 40 Q38 30 46 26', 4),
    // plants
    seedling: () => SH(24) + P('M26 96 Q50 80 74 96 Z', C_.brown) + L('M50 88 Q50 66 50 50', C_.leaf, 5) + P('M50 56 Q30 56 24 38 Q42 34 50 56 Z', C_.green) + P('M50 50 Q60 30 80 32 Q76 50 50 50 Z', C_.green),
    sprout: () => L('M50 96 V56', C_.leaf, 5) + P('M50 66 Q26 70 18 50 Q40 42 50 66 Z', C_.green) + P('M50 58 Q72 60 82 40 Q60 34 50 58 Z', C_.green) + P('M50 52 Q40 30 50 12 Q60 30 50 52 Z', '#8fd47a'),
    pottedplant: () => SH(24) + P('M30 62 L70 62 L64 96 L36 96 Z', '#d9825b') + R(26, 56, 48, 9, 3, '#e8946a') + P('M50 58 Q24 50 18 22 Q42 26 50 58 Z', C_.green) + P('M50 58 Q76 50 84 22 Q58 26 50 58 Z', C_.leaf) + P('M50 58 Q40 28 52 6 Q62 30 50 58 Z', '#8fd47a'),
    sunflower: () => L('M50 96 V48', C_.leaf, 5) + P('M50 76 Q30 76 24 62 Q40 58 50 76 Z', C_.green) +
      Array.from({ length: 12 }, (_, i) => E(50, 16, 6, 12, C_.amber, `rotate(${i * 30} 50 30)`)).join('') + C(50, 30, 12, '#8a5a32') + L('M44 26 h2 M52 24 h2 M48 32 h2 M54 32 h2', '#5b3a1e', 1.6),
    wilted: () => L('M50 96 Q50 64 58 46 Q64 34 74 40', C_.brown, 4.4) + P('M74 40 Q90 38 88 54 Q84 66 72 58 Q66 50 74 40 Z', '#c97a8a') + P('M50 74 Q34 78 28 66 Q42 60 50 74 Z', '#a8a36a') + E(30, 94, 5, 2.6, '#c97a8a'),
    flower: () => L('M50 96 V50', C_.leaf, 5) + P('M50 76 Q30 76 26 62 Q42 60 50 76 Z', C_.green) + [0, 72, 144, 216, 288].map(a => E(50, 18, 10, 13, C_.pink, `rotate(${a} 50 32)`)).join('') + C(50, 32, 8, C_.amber),
    tree: () => SH(30) + R(43, 56, 14, 42, 4, C_.brown) + C(50, 40, 30, C_.green) + C(32, 50, 16, C_.leaf) + C(68, 50, 16, C_.leaf) + HI('M34 26 Q40 16 52 14', 4),
    palm: () => P('M46 96 Q44 70 52 40 L58 40 Q52 70 56 96 Z', C_.brown) + L('M48 82 h7 M49 70 h7 M51 58 h6', '#8a5a32', 1.6) +
      P('M55 40 Q30 22 8 34 Q30 30 55 44 Z', C_.leaf) + P('M55 40 Q78 20 96 32 Q74 30 55 44 Z', C_.leaf) + P('M55 40 Q44 10 24 8 Q46 20 55 42 Z', C_.green) + P('M55 40 Q66 10 86 10 Q66 22 55 42 Z', C_.green) + C(52, 44, 4, '#8a5a32') + C(60, 45, 4, '#8a5a32'),
    // animals
    fish: (a) => { const sad = a === 'sad'; const body = E(46, 52, 32, 21, sad ? '#d8cfc4' : C_.orange) + P('M76 52 L96 34 L96 70 Z', sad ? '#cbbfb2' : C_.coral) + L('M38 34 Q34 52 38 70 M52 32 Q48 52 52 72', '#fff', 3) + P('M44 32 Q52 22 62 32 Z', sad ? '#cbbfb2' : C_.coral) +
        (sad ? L('M22 46 l6 6 M28 46 l-6 6', OL, 2) : C(25, 48, 3.4, OL) + `<circle cx="26" cy="47" r="1" fill="#fff"/>`) + L('M15 58 q4 3 8 0', OL, 1.6);
      return sad ? `<g transform="rotate(180 50 52)">${body}</g>` : body + HI('M30 40 Q36 34 44 33', 3); },
    piggy: () => SH(32) + R(26, 74, 9, 20, 4, '#f08aa3') + R(62, 74, 9, 20, 4, '#f08aa3') + E(48, 58, 36, 27, C_.pink) + P('M30 34 L34 20 L44 32 Z', '#f08aa3') + E(84, 58, 8, 10, '#f08aa3') +
      `<circle cx="82" cy="55" r="1.5" fill="${OL}"/><circle cx="86" cy="61" r="1.5" fill="${OL}"/>` + C(68, 46, 2.6, OL) + L('M40 36 H56', OL, 3) + L('M12 56 q-6 -4 -2 -10', OL, 2.4) + HI('M26 44 Q32 36 42 34', 4),
    bear: (a) => SH(30) + E(50, 72, 28, 24, C_.brown) + E(50, 76, 16, 15, '#d9a066') + C(30, 20, 8, C_.brown) + C(70, 20, 8, C_.brown) + C(50, 36, 21, C_.brown) +
      E(50, 44, 9, 7, '#d9a066') + E(50, 40, 3.4, 2.6, OL) + (a === 'sleep' ? L('M38 34 q3 2 6 0 M56 34 q3 2 6 0', OL, 1.8) : C(41, 33, 2.4, OL) + C(59, 33, 2.4, OL)) +
      E(26, 86, 9, 7, C_.brown) + E(74, 86, 9, 7, C_.brown),
    teddy: () => SH(28) + E(50, 74, 24, 21, '#d9a066') + E(50, 78, 13, 12, '#f0c891') + C(32, 26, 7, '#d9a066') + C(68, 26, 7, '#d9a066') + C(50, 40, 19, '#d9a066') + E(50, 47, 8, 6, '#f0c891') +
      E(50, 44, 3, 2.3, OL) + C(42, 37, 2.2, OL) + C(58, 37, 2.2, OL) + P('M40 58 L50 62 L40 66 Z M60 58 L50 62 L60 66 Z', C_.red) + C(50, 62, 3, C_.red),
    crab: () => SH(30) + L('M22 70 l-12 10 M26 74 l-10 14 M78 70 l12 10 M74 74 l10 14', OL, 3) + E(50, 64, 30, 18, C_.coral) + L('M28 56 Q14 46 18 30 M72 56 Q86 46 82 30', C_.coral, 5) +
      P('M10 30 Q14 18 24 24 L18 30 L26 32 Q22 40 10 30 Z', C_.coral) + P('M90 30 Q86 18 76 24 L82 30 L74 32 Q78 40 90 30 Z', C_.coral) + L('M42 48 V38 M58 48 V38', OL, 2) + C(42, 36, 3.4, '#fff') + C(58, 36, 3.4, '#fff') + C(42, 36, 1.6, OL) + C(58, 36, 1.6, OL),
    duck: () => E(48, 66, 34, 22, C_.amber) + C(66, 38, 16, C_.amber) + P('M80 38 Q94 40 92 46 Q84 48 78 44 Z', C_.orange) + C(70, 34, 2.6, OL) + P('M32 60 Q44 52 56 62 Q46 74 32 60 Z', '#f2c94c') + HI('M26 58 Q30 50 38 48', 3),
    cricket: () => L('M30 50 L10 30 M34 46 L22 14', OL, 1.6) + E(56, 56, 30, 12, C_.green, 'rotate(-8 56 56)') + C(26, 52, 9, '#5aa860') + C(23, 49, 2, OL) +
      L('M60 62 L78 40 L94 78 M44 64 L40 82 M54 66 L56 84', '#3f8a4a', 3) + P('M40 50 Q64 36 86 50 Q64 54 40 50 Z', '#8fd47a'),
    bird: () => P('M84 46 L98 42 L86 52 Z', C_.orange) + E(56, 54, 26, 20, C_.blue) + C(78, 44, 12, C_.blue) + P('M30 54 L8 44 L14 62 Z', '#4a78d0') + P('M44 50 Q58 38 70 52 Q58 64 44 50 Z', '#7fa6f0') + C(81, 42, 2.4, OL) + L('M54 74 v12 M64 74 v12', C_.orange, 2.4),
    cat: () => SH(26) + E(52, 74, 22, 22, C_.orange) + L('M72 88 Q94 84 88 62', C_.orange, 6) + P('M32 30 L36 12 L46 24 Z', C_.orange) + P('M68 30 L64 12 L54 24 Z', C_.orange) + C(50, 38, 19, C_.orange) +
      C(43, 36, 2.4, OL) + C(57, 36, 2.4, OL) + P('M48 42 h4 l-2 3 z', C_.pink) + L('M30 44 H42 M58 44 H70 M30 48 L42 46 M70 48 L58 46', OL, 1.2) + L('M44 58 V90 M60 58 V90', '#d97a2c', 2),
    dog: () => SH(26) + E(52, 74, 22, 22, C_.wood) + L('M74 70 Q90 60 84 48', C_.wood, 6) + C(48, 38, 19, C_.wood) + P('M30 30 Q20 46 28 58 Q36 50 34 32 Z', C_.brown) + P('M66 30 Q76 46 68 58 Q60 50 62 32 Z', C_.brown) +
      E(48, 46, 9, 7, '#e8c091') + E(48, 42, 3.4, 2.6, OL) + C(41, 34, 2.4, OL) + C(55, 34, 2.4, OL) + P('M46 52 q2 6 4 0 Z', C_.pink),
    cow: () => SH(36) + R(22, 70, 8, 26, 3, '#fff') + R(62, 70, 8, 26, 3, '#fff') + E(46, 62, 34, 20, '#fff') + F('M30 52 Q38 46 44 54 Q40 62 30 58 Z M54 62 Q62 56 68 64 Q60 72 54 66 Z', C_.dark) +
      E(82, 44, 13, 15, '#fff') + E(86, 54, 9, 6, C_.pink) + L('M76 32 l-4 -8 M88 32 l4 -8', C_.wood, 3) + C(80, 42, 2, OL) + L('M12 58 q-6 10 -2 16', OL, 2),
    butterfly: () => L('M48 26 L40 12 M52 26 L60 12', OL, 1.6) + E(32, 40, 18, 16, C_.violet) + E(68, 40, 18, 16, C_.violet) + E(34, 66, 13, 12, C_.coral) + E(66, 66, 13, 12, C_.coral) + E(50, 52, 4, 24, C_.navy) + C(30, 38, 5, '#fff') + C(70, 38, 5, '#fff'),
    ant: () => L('M36 60 l-8 14 M48 60 l0 16 M58 60 l8 14 M36 60 l-8 -12 M58 60 l10 -10 M78 46 l6 -12 M82 48 l10 -6', OL, 2) + E(26, 60, 14, 11, C_.dark) + C(48, 58, 8, C_.dark) + C(70, 52, 10, C_.dark) + C(72, 50, 2, '#fff'),
    // vehicles (all face right; add ":flip" to face left)
    bus: () => SH(40) + R(6, 26, 88, 56, 10, C_.amber) + R(12, 34, 60, 18, 4, C_.ice) + R(76, 34, 14, 26, 4, C_.ice) + L('M27 34 V52 M42 34 V52 M57 34 V52', OL, 2) + R(6, 60, 88, 6, 2, '#e0a83a') +
      C(26, 84, 10, C_.dark) + C(74, 84, 10, C_.dark) + C(26, 84, 4, C_.grey) + C(74, 84, 4, C_.grey) + R(88, 68, 6, 6, 2, '#fff7c2'),
    car: () => SH(42) + P('M26 52 L36 32 L66 32 L78 52 Z', C_.red) + R(6, 50, 88, 28, 12, C_.red) + P('M33 50 L40 37 L49 37 L49 50 Z', C_.ice) + P('M54 50 L54 37 L63 37 L71 50 Z', C_.ice) +
      C(28, 80, 11, C_.dark) + C(72, 80, 11, C_.dark) + C(28, 80, 4.5, C_.grey) + C(72, 80, 4.5, C_.grey) + R(86, 58, 8, 6, 3, '#fff7c2') + HI('M14 56 H40', 3),
    truck: () => SH(44) + R(4, 26, 60, 50, 6, C_.amber) + P('M64 40 L84 40 L96 58 L96 76 L64 76 Z', C_.blue) + P('M70 46 L82 46 L90 58 L70 58 Z', C_.ice) +
      C(24, 82, 10, C_.dark) + C(80, 82, 10, C_.dark) + C(24, 82, 4, C_.grey) + C(80, 82, 4, C_.grey) + L('M12 36 H56', '#e0a83a', 3),
    bike: () => L('M26 74 L42 46 L66 46 L76 74 L50 74 L42 46 M66 46 L62 34 L70 34', C_.violet, 4) + L('M40 42 H48', OL, 4) + C(26, 74, 18, 'none') + C(76, 74, 18, 'none') + C(26, 74, 3, OL) + C(76, 74, 3, OL),
    rocket: () => P('M50 4 Q72 22 70 64 L30 64 Q28 22 50 4 Z', '#f3f1ff') + P('M30 50 L14 74 L30 70 Z', C_.coral) + P('M70 50 L86 74 L70 70 Z', C_.coral) + C(50, 34, 9, C_.sky) +
      P('M36 64 L64 64 L60 72 L40 72 Z', C_.grey) + P('M42 72 Q50 98 58 72 Z', C_.amber) + HI('M38 24 Q40 14 46 10', 3),
    satellite: () => R(36, 38, 28, 24, 4, C_.grey) + R(2, 42, 30, 16, 2, C_.blue) + R(68, 42, 30, 16, 2, C_.blue) + L('M12 42 V58 M22 42 V58 M78 42 V58 M88 42 V58', '#cfe0ff', 1.4) + L('M32 50 H36 M64 50 H68') + P('M44 38 Q50 22 58 30 Z', '#fff') + L('M52 30 L56 20', OL, 1.6),
    ufo: () => P('M30 50 Q30 26 50 26 Q70 26 70 50 Z', C_.ice) + E(50, 54, 44, 13, C_.violet) + C(30, 56, 3, C_.amber) + C(50, 60, 3, C_.amber) + C(70, 56, 3, C_.amber) + HI('M38 42 Q40 34 48 32', 3),
    sailboat: () => P('M10 66 L90 66 L78 86 L22 86 Z', C_.red) + L('M50 66 V10', OL, 3) + P('M54 14 L84 60 L54 60 Z', '#fff') + P('M46 20 L22 60 L46 60 Z', C_.lav) + P('M50 10 L62 14 L50 18 Z', C_.amber),
    train: () => SH(44) + R(4, 38, 52, 40, 6, C_.blue) + R(56, 26, 36, 52, 6, C_.red) + R(64, 34, 20, 14, 3, C_.ice) + R(12, 46, 14, 12, 3, C_.ice) + R(34, 46, 14, 12, 3, C_.ice) + R(62, 12, 10, 14, 2, C_.dark) +
      [16, 40, 70, 86].map(x => C(x, 82, 7, C_.dark)).join(''),
    plane: () => P('M8 50 Q8 40 22 40 L80 40 Q96 44 96 50 Q96 56 80 60 L22 60 Q8 60 8 50 Z', '#fff') + P('M44 50 L30 84 L44 84 L62 50 Z', C_.violet) + P('M44 50 L30 16 L44 16 L62 50 Z', C_.violet) + P('M14 44 L8 26 L18 26 L26 42 Z', C_.coral) + [64, 72, 80].map(x => C(x, 48, 2.6, C_.sky)).join(''),
    // things around the experiments
    stopsign: () => SH(14) + R(47, 54, 6, 44, 2, C_.grey) + P('M38 6 H62 L78 22 V46 L62 62 H38 L22 46 V22 Z', C_.red) + L('M40 12 H60 L72 24 V44 L60 56 H40 L28 44 V24 Z', '#fff', 2) + R(34, 30, 32, 8, 3, '#fff'),
    cart: () => SH(40) + C(28, 86, 9, C_.dark) + C(72, 86, 9, C_.dark) + R(12, 46, 76, 34, 6, C_.cream) + F('M12 62 H88 V70 H12 Z', C_.coral) + L('M88 50 L98 40', OL, 3) +
      L('M22 46 V20 M78 46 V20', OL, 2) + P('M14 22 Q50 2 86 22 Z', C_.coral) + F('M30 16 L40 10 L42 20 Z M58 10 L68 14 L60 20 Z', '#fff', .7),
    bag: () => SH(24) + L('M38 34 Q38 14 50 14 Q62 14 62 34', OL, 3) + P('M24 32 L76 32 L80 94 L20 94 Z', C_.violet) + HI('M30 40 L28 84', 3) + C(50, 60, 6, '#fff'),
    bed: () => SH(44) + R(6, 40, 10, 54, 3, C_.wood) + R(6, 66, 88, 18, 4, C_.wood) + R(10, 52, 26, 16, 7, '#fff') +
      `<g transform="translate(23 52) scale(.9) translate(-50 -30)">${head(kid, 'sleep')}</g>` + P('M34 58 Q60 50 92 58 L92 70 L34 70 Z', C_.violet) + L('M44 62 Q66 56 88 62', '#a79cf5', 2),
    zzz: () => zig(16, 64, 18) + zig(42, 40, 24) + zig(66, 12, 28),
    speaker: () => R(16, 32, 30, 36, 6, C_.violet) + P('M46 34 L70 16 L70 84 L46 66 Z', C_.lav2) + L('M78 36 Q86 50 78 64 M86 26 Q100 50 86 74', C_.violet, 3) + C(31, 50, 6, '#fff'),
    plug: () => R(46, 8, 4, 16, 2, C_.grey) + R(56, 8, 4, 16, 2, C_.grey) + R(38, 22, 30, 30, 8, '#f6f4ff') + L('M53 52 Q53 80 30 84 Q12 88 8 98', OL, 5) + L('M53 52 Q53 80 30 84 Q12 88 8 98', C_.dark, 3),
    magnifier: () => L('M62 62 L88 88', OL, 12) + L('M62 62 L88 88', C_.wood, 8) + C(42, 42, 28, C_.ice) + C(42, 42, 22, 'none') + L('M42 42 m-28 0 a28 28 0 1 0 56 0 a28 28 0 1 0 -56 0', C_.violet, 4) + HI('M28 36 Q30 26 40 22', 4),
    link: () => `<g transform="rotate(-45 50 50)">${R(12, 38, 42, 24, 12, 'none')}${L('M24 38 H42 A12 12 0 0 1 42 62 H24 A12 12 0 0 1 24 38 Z', C_.violet, 5)}${L('M58 38 H76 A12 12 0 0 1 76 62 H58 A12 12 0 0 1 58 38 Z', C_.violet, 5)}</g>`,
    envelope: () => R(10, 24, 80, 54, 8, '#fff') + L('M12 28 L50 56 L88 28', OL, 2) + L('M12 76 L40 50 M88 76 L60 50', C_.grey, 2) + C(80, 30, 9, C_.coral),
    inbox: () => P('M10 56 L24 30 L76 30 L90 56 V84 Q90 90 84 90 H16 Q10 90 10 84 Z', C_.ice) + P('M10 56 H34 Q36 66 50 66 Q64 66 66 56 H90 V84 Q90 90 84 90 H16 Q10 90 10 84 Z', '#bfe3f5') + L('M50 8 V44 M40 34 L50 44 L60 34', C_.teal, 4),
    microscope: () => SH(30) + R(18, 86, 64, 10, 4, C_.violet) + L('M36 86 Q36 60 52 50', C_.violet, 8) + R(30, 66, 34, 6, 2, C_.grey) + R(40, 12, 14, 46, 4, '#f3f1ff', 'rotate(-20 47 35)') + R(36, 6, 18, 10, 3, C_.grey, 'rotate(-20 45 11)'),
    detector: () => L('M80 8 L44 76', OL, 6) + L('M80 8 L44 76', C_.grey, 3) + R(72, 6, 16, 10, 4, C_.dark, 'rotate(-62 80 11)') + E(38, 84, 22, 8, C_.amber) + E(38, 82, 12, 3.4, '#fff7c2'),
    pinch: () => { const sk = SKIN[kid]; return P('M22 96 L26 62 Q28 50 42 50 L58 52 Q68 54 68 64 L64 82 Q58 94 42 96 Z', sk) +
      P('M56 54 Q64 30 78 26 Q88 26 84 36 Q74 40 70 58 Z', sk) + P('M64 68 Q78 58 86 46 Q94 42 93 52 Q86 66 68 76 Z', sk) + L('M36 66 Q46 64 54 68', OL, 1.4); },
    footprints: () => [[32, 66, -12], [68, 40, 12]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})">${E(x, y + 8, 12, 19, '#b7aee6')}${C(x - 8, y - 16, 4.2, '#b7aee6')}${C(x, y - 19, 4.8, '#b7aee6')}${C(x + 8, y - 16, 4.2, '#b7aee6')}</g>`).join(''),
    watering: () => P('M30 40 L74 40 L80 80 Q52 88 24 80 Z', C_.teal) + L('M30 48 L6 30', C_.teal, 6) + L('M30 48 L6 30', OL, 1) + R(0, 24, 10, 10, 3, C_.teal, 'rotate(-35 5 29)') + L('M40 40 Q52 18 66 40', OL, 4) + HI('M34 50 L32 74', 3) +
      L('M4 40 v6 M10 44 v6 M2 52 v6', '#7cc9ed', 2.4),
    clapper: () => R(14, 40, 72, 50, 6, C_.navy) + P('M14 26 L84 14 L86 26 L16 38 Z', '#fff') + F('M24 24 L34 22 L28 34 L18 36 Z M46 20 L56 18 L50 30 L40 32 Z M68 16 L78 15 L72 27 L62 28 Z', C_.navy) + L('M24 56 H76 M24 68 H60', '#fff', 3),
    // school, home, money
    book: () => SH(32) + R(18, 18, 64, 74, 6, C_.violet) + F('M76 22 H82 V88 H76 Z', '#fff') + R(30, 32, 36, 12, 3, '#fff') + L('M26 18 V92', '#5b4fd0', 3),
    pencil: () => `<g transform="rotate(-35 50 50)">${R(20, 42, 54, 16, 3, C_.amber)}${P('M74 42 L92 50 L74 58 Z', '#f0d4a8')}${F('M86 47.3 L92 50 L86 52.7 Z', OL)}${R(10, 42, 12, 16, 3, C_.pink)}${L('M20 50 H74', '#e0a83a', 2)}</g>`,
    coin: () => C(50, 52, 40, C_.amber) + C(50, 52, 31, '#f8d77a') + L('M38 36 H62 M38 46 H62 M44 36 Q60 36 60 46 Q60 56 44 56 L60 72', '#b07a1f', 4) + HI('M24 38 Q28 26 38 20', 4),
    note: () => R(6, 28, 88, 48, 6, '#b9e4c9') + R(12, 34, 76, 36, 4, 'none') + C(50, 52, 13, '#dff3e6') + L('M43 44 H57 M43 49 H57 M46 44 Q55 44 55 49 Q55 54 46 54 L55 61', '#3f7a52', 2.6),
    house: () => SH(40) + R(18, 46, 64, 50, 4, C_.cream) + P('M10 50 L50 14 L90 50 Z', C_.coral) + R(42, 66, 16, 30, 3, C_.wood) + R(24, 56, 14, 14, 2, C_.ice) + R(62, 56, 14, 14, 2, C_.ice),
    school: () => SH(46) + R(8, 40, 84, 56, 4, C_.amber) + P('M4 44 L50 14 L96 44 Z', C_.red) + C(50, 32, 7, '#fff') + L('M50 32 V28 M50 32 H53', OL, 1.6) + R(42, 70, 16, 26, 3, C_.wood) +
      [14, 28, 64, 78].map(x => R(x, 54, 9, 10, 2, C_.ice)).join('') + L('M50 14 V2', OL, 2) + P('M50 2 L62 6 L50 10 Z', C_.teal),
    bucket: () => SH(26) + L('M26 36 Q50 6 74 36', OL, 3) + P('M22 34 L78 34 L70 94 L30 94 Z', C_.blue) + E(50, 34, 28, 5, '#9fd3ef') + HI('M30 44 L34 84', 3),
    tap: () => R(8, 26, 40, 14, 4, C_.grey) + P('M48 26 H70 Q84 26 84 42 V56 H70 V44 Q70 40 66 40 H48 Z', C_.grey) + R(22, 14, 12, 12, 3, C_.blue) + P('M77 62 Q84 74 77 80 Q70 74 77 62 Z', '#7cc9ed'),
    umbrella: () => P('M8 50 Q10 10 50 10 Q90 10 92 50 Q84 44 76 50 Q68 44 60 50 Q50 44 40 50 Q32 44 24 50 Q16 44 8 50 Z', C_.coral) + F('M40 50 Q44 20 50 10 Q56 20 60 50 Q50 44 40 50 Z', '#fff', .6) + L('M50 50 V86 Q50 94 42 94 Q36 94 36 88', OL, 4),
    // gadgets
    phone: () => R(28, 6, 44, 88, 9, '#2f2a3a') + R(32, 14, 36, 66, 4, C_.ice) + C(50, 86, 3, C_.grey),
    laptop: () => R(18, 18, 64, 46, 5, '#2f2a3a') + R(23, 23, 54, 36, 2, C_.ice) + P('M8 68 L92 68 L86 80 L14 80 Z', C_.grey),
    bulb: () => rays(50, 40, 34, 44, 8, C_.amber, 3) + P('M50 10 A26 26 0 0 1 64 58 L62 70 L38 70 L36 58 A26 26 0 0 1 50 10 Z', '#fff3b0') + R(38, 70, 24, 16, 4, C_.grey) + L('M44 58 L44 44 L50 50 L56 44 L56 58', '#e0a83a', 2),
    battery: () => R(14, 28, 66, 44, 7, '#fff') + R(80, 40, 8, 20, 3, C_.grey) + R(20, 34, 48, 32, 4, C_.green) + L('M40 50 H50 M45 45 V55', '#fff', 3),
    magnet: () => L('M26 22 V56 A24 24 0 0 0 74 56 V22', OL, 22) + L('M26 22 V56 A24 24 0 0 0 74 56 V22', C_.red, 17) + R(15, 14, 22, 16, 2, C_.grey) + R(63, 14, 22, 16, 2, C_.grey),
    box: () => P('M20 36 L50 24 L80 36 L50 48 Z', '#e8b77a') + P('M20 36 L50 48 L50 92 L20 80 Z', '#d9a066') + P('M80 36 L50 48 L50 92 L80 80 Z', '#c48a4f') + L('M35 30 L65 42', '#f6e7c4', 4),
    tick: () => C(50, 50, 40, C_.green) + L('M30 52 L44 66 L72 36', '#fff', 9),
    cross: () => C(50, 50, 40, C_.red) + L('M34 34 L66 66 M66 34 L34 66', '#fff', 9),
    mountain: () => P('M2 94 L36 30 L54 58 L70 38 L98 94 Z', '#a9a3c9') + P('M36 30 L46 48 L40 44 L34 50 L28 44 Z', '#fff') + P('M70 38 L78 52 L72 50 L66 54 L63 50 Z', '#fff'),
  };

  // Everyday names Claude might reach for → the drawing that shows it.
  const ALIAS = { ball: 'football', soccer: 'football', basket: 'bin', trash: 'bin', dustbin: 'bin', water: 'drop', rain: 'storm', fire: 'flame', candle: 'flame', heat: 'flame',
    temperature: 'thermometer', timer: 'stopwatch', time: 'clock', tea: 'cup', coffee: 'cup', plant: 'pottedplant', money: 'coin', rupee: 'coin', cash: 'note', vehicle: 'car', snow: 'snowflake',
    star: 'sun', light: 'bulb', electricity: 'bolt', energy: 'bolt', email: 'envelope', mail: 'envelope', letter: 'envelope', search: 'magnifier', computer: 'laptop', mobile: 'phone', fruit: 'apple', yes: 'tick', correct: 'tick', right: 'tick', check: 'tick', no: 'cross', wrong: 'cross' };

  let kid = 'girl';
  const other = () => (kid === 'girl' ? 'boy' : 'girl');

  function draw(name) {
    const parts = String(name).trim().split(':');
    const flip = parts.includes('flip');
    const [base, a, b] = parts.filter(p => p !== 'flip');
    let out = null;
    if (base === 'kid' || base === 'mate' || base === 'girl' || base === 'boy') {
      const who = base === 'kid' ? kid : base === 'mate' ? other() : base;
      out = person(who, POSES[a] ? a : 'stand', b || 'calm');
    } else if (base === 'face') {
      out = face(kid, a || 'happy');
    } else if (base === 'keeper') {
      const body = person(other(), 'ready', b || 'wow', 'keeper');
      out = a === 'diveR' ? `<g transform="rotate(38 50 80) translate(6 0)">${body}</g>` : a === 'diveL' ? `<g transform="rotate(-38 50 80) translate(-6 0)">${body}</g>` : body;
    } else {
      const f = O[base] || O[ALIAS[base]];
      out = f ? f(a, b) : null;
    }
    if (out == null) return null;
    return flip ? `<g transform="translate(100 0) scale(-1 1)">${out}</g>` : out;
  }

  // Emoji the scenes already use → their drawing.
  const EMOJI = {
    '🗑': 'bin', '⚪': 'paperball', '⚽': 'football', '🪁': 'kite', '🧤': 'keeper:ready', '🧍': 'kid:stand', '🏃': 'kid:run', '🚶': 'kid:walk', '🧗': 'kid:climb', '⛸': 'kid:skate:happy',
    '⏱': 'stopwatch', '⏳': 'hourglass', '🕐': 'clock', '🗓': 'calendar', '☀': 'sun', '☁': 'cloud', '⛈': 'storm', '🌤': 'suncloud', '❄': 'snowflake', '🌙': 'moon', '💧': 'drop', '💨': 'puff',
    '🌀': 'swirl', '⚡': 'bolt', '🔥': 'flame', '🌡': 'thermometer', '☕': 'cup', '🫗': 'jug', '🧊': 'icecube', '🌱': 'seedling', '🌿': 'sprout', '🪴': 'pottedplant', '🌻': 'sunflower', '🥀': 'wilted',
    '🌴': 'palm', '🍋': 'lemon', '🍌': 'banana', '🍦': 'icecream', '🍳': 'pan', '🍿': 'popcorn', '🎬': 'clapper', '🏀': 'basketball', '🏐': 'volleyball', '🐠': 'fish', '🐷': 'piggy', '🐻': 'bear',
    '🦀': 'crab', '🦆': 'duck', '🦗': 'cricket', '👣': 'footprints', '💤': 'zzz', '📡': 'detector', '📥': 'inbox', '📧': 'envelope', '🔊': 'speaker', '🔌': 'plug', '🔍': 'magnifier', '🔗': 'link',
    '🔬': 'microscope', '🚀': 'rocket', '🛰': 'satellite', '🛸': 'ufo', '🚌': 'bus', '🚗': 'car', '🚚': 'truck', '🚲': 'bike', '🛑': 'stopsign', '🛒': 'cart', '🛍': 'bag', '🧸': 'teddy', '🛌': 'bed',
    '🚿': 'watering', '🤏': 'pinch', '⛵': 'sailboat', '🍎': 'apple', '📚': 'book', '📏': 'ruler', '✏': 'pencil', '🪙': 'coin', '💰': 'coin', '🏏': 'bat', '🌧': 'storm', '🌈': 'rainbow', '🌳': 'tree',
    '🌸': 'flower', '🏠': 'house', '🏫': 'school', '🪣': 'bucket', '📱': 'phone', '💻': 'laptop', '💡': 'bulb', '🔋': 'battery', '🧲': 'magnet', '📦': 'box', '🍼': 'bottle', '🥛': 'glass', '🥚': 'egg',
    '🐦': 'bird', '🐱': 'cat', '🐶': 'dog', '🐄': 'cow', '🦋': 'butterfly', '🐜': 'ant', '⛰': 'mountain', '🚆': 'train', '✈': 'plane', '🚰': 'tap', '⚖': 'scale', '☂': 'umbrella', '🥭': 'mango', '✅': 'tick', '✔': 'tick', '☑': 'tick', '❌': 'cross', '✖': 'cross', '❎': 'cross',
    '😄': 'face:happy', '🙂': 'face:calm', '😋': 'face:yum', '😎': 'face:cool', '😖': 'face:yuck', '😱': 'face:scared', '😵': 'face:dizzy', '🙅': 'face:no', '🥱': 'face:tired', '🥵': 'face:hot',
  };

  const OBJECT_NAMES = Object.keys(O);
  window.Sprites = {
    svg: draw,
    has: name => !!name && draw(name) != null,
    forEmoji: e => EMOJI[String(e).trim().replace(/️/g, '')] || null,
    /** Choose this experiment's student (alternates between girl and boy). */
    setKid: id => { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; kid = h % 2 ? 'boy' : 'girl'; },
    /** Everything a scene (or Claude) can ask for. */
    catalog: () => ({
      objects: OBJECT_NAMES,
      people: ['kid', 'mate'], poses: Object.keys(POSES),
      moods: ['calm', 'happy', 'wow', 'sad', 'tired', 'yum', 'cool', 'yuck', 'scared', 'dizzy', 'hot', 'no', 'sleep'],
      special: ['face:<mood>', 'keeper:ready', 'keeper:diveL', 'keeper:diveR', 'fish:sad', 'bear:sleep', '<name>:flip'],
    }),
  };
  window.Sprites.list = window.Sprites.catalog;
  /** emoji → drawing name (the backend keeps a copy to map Claude's emoji). */
  window.Sprites.emojiMap = () => ({ ...EMOJI });
  window.Sprites.aliases = () => ({ ...ALIAS });
})();
