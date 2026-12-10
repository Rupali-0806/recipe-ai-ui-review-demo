/* Grade 5 · Angles · G5-AN-01 */
(function (L) {
  const { B, P, stage: S } = L;
  const base = { format: 'F', grade: 5, unit: 'Angles', chapter: 'Angles', wpm: 118 };
  const links = (P0, items) => B.links('RL', items.map(([t, f]) => [t, `${P0}-${f}`]));
  const CLS = [['Acute', 'Acute'], ['Right', 'Right'], ['Obtuse', 'Obtuse'], ['Straight', 'Straight']];
  const small = (id, deg, b = 0, o = {}) => B.angle(id, { deg, base: b, w: 300, h: 300, vx: 150, vy: 150, len: 115, len1: 125, maxw: 250, ...o });

  /* ---------- G5-AN-01 ---------- */
  L.capsule({ ...base, id: 'G5-AN-01', title: 'Discovering angles through turns and openings',
    summary: 'A classroom door on its hinge and a turning arrow: quarter, half and full turns.',
    goal: 'We will see an angle as an opening between two arms, or a turn about a fixed point.',
    required: 'Angle as an opening or turn; two arms and a common vertex; quarter, half and full turns; initial and final directions.',
    formal: 'An angle describes the opening between two arms meeting at a point, or the turn from one direction to another.',
    terms: [['Vertex', 'The point where the two arms of an angle meet.'], ['Clockwise', 'The direction the hands of a clock move.']],
    F01: { say: 'Let’s start with a door. Think about opening the classroom door. The hinge stays still while the door swings open. How can we describe how far the door has turned?',
      stage: S([B.row(B.props('PR', [['p1', 'school', 'the classroom door', { size: 90 }]]), B.angle('A', { type: 'door', deg: 0, len: 170, aria: 'Door seen from above' }))]),
      cues: [['The hinge stays still', 'hl A.v'], ['swings open', 'rot A 60']] },
    F05: { say: 'Let’s put it all together. An angle describes the opening between two arms meeting at a point, or the turn from one direction to another.' },
    F02: { say: 'Now for the big idea. An angle describes the opening between two arms meeting at a point, or the turn from one direction to another.',
      stage: S([B.angle('A', { deg: 55, showDeg: false }), B.cards('K', [['k1', 'two arms', 'the rays that form the angle'], ['k2', 'vertex', 'the point where they meet'], ['k3', 'opening', 'how far apart the arms turn']], { hideAll: true, cls: 'small' })]),
      cues: [['opening between two arms', 'show k1 k3'], ['meeting at a point', 'show k2; hl A.v'], ['the turn from one direction', 'rot A 100']] },
    F03: [
      { title: 'A door turns about its hinge', say: 'Let me show you how this works. Look at the door from above. The hinge is fixed. A faint line shows where the closed door was. Now the door swings through a quarter turn. Notice that the closed door and the open door are the two arms of the angle, and the hinge is the vertex.',
        stage: S([B.angle('A', { type: 'door', deg: 0, len: 170, aria: 'Door seen from above' })]),
        cues: [['The hinge is fixed', 'hl A.v'], ['quarter turn', 'rot A 90'], ['the two arms', 'caption A "two arms meet at the hinge: the vertex"']] },
      { title: 'Quarter, half and full turns', say: 'Let’s try one more together. Now replace the door with an arrow, starting up. A quarter turn clockwise makes it face right. Another quarter turn, making a half turn, faces down. Two more quarter turns complete a full turn, and the arrow faces up again.',
        stage: S([B.angle('A', { type: 'arrow', heading: 0, ghostHead: 0, aria: 'Turning arrow' })]),
        cues: [['A quarter turn clockwise', 'head A 90'], ['making a half turn', 'head A 180'], ['complete a full turn', 'head A 360']] }
    ],
    F04: { say: 'Your turn! Start with the arrow facing up. Turn it clockwise by one quarter turn. Then choose the point that stays fixed.',
      stage: S([B.angle('A', { type: 'arrow', heading: 0, ghostHead: 0, aria: 'Turning arrow' })]),
      input: { type: 'form', parts: [{ key: 't', type: 'scene', block: 'A', mode: 'turn', label: 'Turn the arrow', format: p => `facing ${['up', 'right', 'down', 'left'][p.heading / 90]}` }, { key: 'fixed', type: 'single', label: 'The fixed turning point is…', options: [['centre', 'the centre point'], ['tip', 'the arrow tip'], ['top', 'the word “up”']] }],
        check: p => p.t.heading === 90 && p.t.turned === 90 && p.fixed === 'centre', sample: { t: { heading: 90, turned: 90 }, fixed: 'centre' }, wrongSamples: [{ t: { heading: 270, turned: -90 }, fixed: 'centre' }, { t: { heading: 90, turned: 90 }, fixed: 'tip' }],
        format: p => `arrow faces ${['up', 'right', 'down', 'left'][p.t.heading / 90] || p.t.heading + '°'}; fixed point: ${p.fixed}` },
      accept: { t: { heading: 90, turned: 90 }, fixed: 'centre' },
      W: [
        { when: P.fn(a => a.t.heading === 270, 'turned anticlockwise'), say: 'Not quite. The arrow turned the other way, anticlockwise. Clockwise is the way a clock’s hands move: from up, towards the right.', cues: [['^', 'head A -90'], ['towards the right', 'head A 90']] },
        { when: P.fn(a => a.fixed !== 'centre', 'chose a moving point as fixed'), say: 'Careful! The tip of the arrow moves around the circle. Only the centre point stays still: that is the turning point, the vertex.', cues: [['^', 'hl A.v']] }
      ],
      compare: 'Here’s the difference. Start from up and follow one quarter of a full turn, the way clock hands move.',
      hint: { text: 'Keep the centre still and follow one of four equal parts of a complete turn.', say: 'Here’s a tip. Keep the centre still, and follow one of four equal parts of a complete turn.', cues: [['^', 'hl A.v']] },
      C: 'Yes! From up, one quarter turn clockwise ends facing right. The centre point stays fixed while the arrow turns around it.',
      solve: [['one quarter turn clockwise', 'head A 90'], ['The centre point stays fixed', 'hl A.v']] },
    F06: [{ title: 'Half and full turns', say: 'Now it’s your turn to try a new one. Starting facing up, the arrow makes a half turn. Which way does it face? And after a full turn from up, which way does it face?',
      stage: S([B.angle('A', { type: 'arrow', heading: 0, ghostHead: 0 })]),
      input: { type: 'pair', fields: [{ label: 'After a half turn', options: [['up', 'up'], ['right', 'right'], ['down', 'down'], ['left', 'left']] }, { label: 'After a full turn', options: [['up', 'up'], ['right', 'right'], ['down', 'down'], ['left', 'left']] }] }, accept: ['down', 'up'],
      W: { say: 'Not quite. A half turn is two quarter turns. A full turn is four quarter turns.', variants: [{ when: P.fn(a => a[0] === 'right' || a[0] === 'left', 'half turn read as a quarter'), say: 'Almost! That is only a quarter turn. A half turn is two quarter turns: up, then right, then down.' }, { when: P.fn(a => a[1] === 'down', 'full turn read as half'), say: 'Careful! Down is where a half turn ends. A full turn keeps going all the way round, back to the start.' }] },
      H: { say: 'Here’s a tip. Count quarter turns: two quarter turns make a half turn.', text: 'Count quarter turns: two quarter turns make a half turn.', cues: [['two quarter turns', 'head A 180']] },
      solve: { say: 'Let’s go through it step by step. Two quarter turns make a half turn, so the arrow faces down. Four quarter turns make a full turn, and the arrow returns to up, where it started.', cues: [['faces down', 'head A 180'], ['returns to up', 'head A 360']] } }],
    F07: { say: 'Let’s recap. An angle measures a turn or an opening around a fixed point.',
      stage: S([B.angle('A', { type: 'door', deg: 90, len: 160 }), links('G5-AN-01', [['An angle is an opening or a turn.', 'F02'], ['Quarter, half and full turns.', 'F03'], ['The vertex stays fixed.', 'F04']])]),
      cues: [['a turn or an opening', 'hl RL.0'], ['around a fixed point', 'hl RL.2']] },
    verify: () => [['quarter turn = 90°', 360 / 4 === 90], ['half turn = 180°', 360 / 2 === 180], ['up + 90° clockwise = right', (0 + 90) % 360 === 90]]
  });

  })(typeof window !== 'undefined' ? window.Lesson : globalThis.Lesson);
