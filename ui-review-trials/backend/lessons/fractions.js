(function (L) {
  const { B, P, stage: S } = L;
  const base = { format: 'F', grade: 6, unit: 'Fractions', chapter: 'Fractions', wpm: 125 };
  const links = (P0, items) => B.links('RL', items.map(([t, f]) => [t, `${P0}-${f}`]));
  const near = (a, b) => typeof a === 'number' && Math.abs(a - b) < 1e-6;
  const rv = r => r && r.d ? r.n / r.d : NaN;
  const frac = (key, label, o = {}) => ({ key, label, kind: 'frac', ...o });
  const F = (label, o = {}) => ({ type: 'numbers', label, fields: [frac('v', o.field || 'fraction', o)] });

  /* ---------- G6-FR-01 ---------- */
  L.capsule({ ...base, id: 'G6-FR-01', title: 'Fractions as numbers',
    summary: 'A tailor’s ribbon and a number line from 0 to 2: fractions are numbers, even beyond one.',
    goal: 'We will treat fractions as numbers with exact places on the number line.',
    required: 'Equal parts; unit fractions; fractions of collections; locating fractions on a number line, including beyond one.',
    formal: 'A fraction is a number. On a number line, the denominator tells us how many equal intervals make one unit.',
    terms: [['Unit', 'The length from 0 to 1 — here, one metre.'], ['Interval', 'The gap between two neighbouring marks.']],
    F01: { say: 'Picture a tailor cutting ribbon with a two-metre tape. One piece is three quarters of a metre. Another piece is one whole metre and one more quarter. Here is the puzzle: can a fraction name a length that is longer than one whole?',
      stage: S([B.row(B.props('PR', [['p1', 'ribbon', 'ribbon', { size: 80 }], ['p2', 'scissors', 'tailor’s scissors', { size: 70 }]])), B.meter('RU', { type: 'ruler', max: 2, value: 0 })]),
      cues: [['three quarters of a metre', 'level RU 0.75'], ['one more quarter', 'level RU 1.25']] },
    F05: { say: 'Let’s put it all together. A fraction is a number. On a number line, the denominator tells us how many equal intervals make one unit.' },
    F02: { say: 'Let’s start with the big idea. A fraction is a number. On a number line, the denominator tells us how many equal intervals make one unit.',
      stage: S([B.fline('FL', { min: 0, max: 2, den: 4, labels: 'int', unitLabel: 'metres' })]),
      cues: [['A fraction is a number', 'pt FL 0.75'], ['how many equal intervals', 'span FL 0 1; hop FL 0 1']] },
    F03: [{ title: 'Quarter-metre steps', say: 'Let me show you how this works. Take one metre of ribbon and mark it into quarters. Now unfold a matching number line from zero to two, labelling zero, one and two first. Here’s a tip: we count the gaps between the marks, not the marks themselves. Count three quarter-length steps from zero: that point is three quarters. Now watch. Count five steps: the fifth step goes past one, to five quarters. Notice that after crossing one, every step is still one quarter of a metre, because the unit remains one metre.',
      stage: S([B.strip('S', { parts: 1, label: 'none', title: 'one metre of ribbon' }), B.fline('FL', { min: 0, max: 2, den: 4, labels: 'int', unitLabel: 'metres', hidden: true })]),
      cues: [['mark it into quarters', 'parts S 4'], ['unfold a matching number line', 'show FL'], ['count the gaps', 'span FL 0 1'], ['three quarter-length steps', 'hop FL 0 0.75; pt FL 0.75 "3/4"'], ['Count five steps', 'clearhops FL; hop FL 0 1.25'], ['to five quarters', 'pt FL 1.25 "5/4"'], ['the unit remains one metre', 'span FL 1 2']] }],
    F04: { say: 'Your turn! Each unit from zero to two is divided into equal intervals. Say how many intervals make one unit, then place three quarters and five quarters on the line.',
      stage: S([B.fline('FL', { min: 0, max: 2, den: 4, labels: 'int', unitLabel: 'metres' })]),
      input: { type: 'form', parts: [{ key: 'k', type: 'single', label: 'Equal intervals in one unit', options: ['3', '4', '5'] }, { key: 'pl', type: 'scene', block: 'FL', mode: 'place', items: [['a', '[[3/4]]'], ['b', '[[5/4]]']], label: 'Choose a fraction, then tap its tick', format: p => Object.entries(p).map(([k, v]) => (k === 'a' ? '3/4' : '5/4') + ' at ' + v).join(', '), complete: p => p && p.a !== undefined && p.b !== undefined ? null : 'Place both fractions on the line.' }],
        check: p => String(p.k) === '4' && near(p.pl.a, 0.75) && near(p.pl.b, 1.25), sample: { k: '4', pl: { a: 0.75, b: 1.25 } }, wrongSamples: [{ k: '4', pl: { a: 0.75, b: 0.5 } }, { k: '5', pl: { a: 0.75, b: 1.25 } }],
        format: p => `${p.k} intervals per unit; 3/4 at ${p.pl.a}, 5/4 at ${p.pl.b}` },
      accept: { k: '4', pl: { a: 0.75, b: 1.25 } },
      W: [
        { when: P.fn(a => a.pl && a.pl.b < 1, '5/4 squeezed below 1'), say: 'Not quite. Five quarters cannot fit before one. One whole ends after four quarter steps. Trace five quarter steps from zero: the fifth step crosses one.', cues: [['Trace five quarter steps', 'hop FL 0 1.25']] },
        { when: P.fn(a => String(a.k) !== '4', 'counted marks, not intervals'), say: 'Careful! Count the gaps, not the marks. From zero to one there are four equal intervals, even though you can see five marks including zero and one.', cues: [['four equal intervals', 'span FL 0 1; hop FL 0 1']] }
      ],
      compare: 'Here is the idea. Each unit, from zero to one and from one to two, has four equal intervals. Count steps from zero.', compareCues: [['^', 'span FL 0 1; span FL 1 2']],
      hint: { text: 'One whole ends after four quarter steps. Continue one more identical step.', say: 'Here’s a tip. One whole ends after four quarter steps. Continue one more identical step.', cues: [['^', 'hop FL 0 1'], ['one more identical step', 'hop FL 1 1.25']] },
      C: 'Yes! Each unit has four equal intervals. Three quarter steps reach three quarters, just before one. Five quarter steps pass one and reach five quarters, which is one and one quarter.',
      solve: [['Three quarter steps', 'hop FL 0 0.75; pt FL 0.75 "3/4"'], ['Five quarter steps', 'hop FL 0.75 1.25; pt FL 1.25 "5/4"']] },
    F06: [{ title: 'Packing oranges', say: 'Now it’s your turn with a new problem. A fruit seller packs two thirds of 12 oranges into a bag. How many oranges go into the bag?',
      stage: S([B.collection('C', { n: 12, icon: 'orange', unit: 'oranges', cols: 6 })]),
      input: { type: 'numbers', fields: [{ key: 'n', label: 'oranges', unit: 'oranges' }] }, accept: { n: 8 },
      W: { say: 'Not quite. Two thirds means three equal groups, and two of them.', variants: [{ when: P.key('n', 4), say: 'Almost! Four is one third: one group. Two thirds is two groups of four.' }, { when: P.key('n', 2), say: 'Careful! Two is the number of groups to take. Count the oranges inside those two groups.' }] },
      H: { say: 'Here’s a tip. Make three equal groups. Each group is one third of the whole collection.', text: 'Make three equal groups. Each group is one third of the whole collection.', cues: [['three equal groups', 'groups C 3']] },
      solve: { say: 'Let’s go through it step by step. Three equal groups of four oranges. Each group is a third of the whole collection. Two groups make two thirds: eight oranges.', cues: [['Three equal groups', 'groups C 3'], ['Two groups make two thirds', 'selg C 0 1']] } }],
    F07: { say: 'Let’s recap. Keep the unit fixed and count equal fractional steps or groups.',
      stage: S([B.fline('FL', { min: 0, max: 2, den: 4, labels: 'frac' }), links('G6-FR-01', [['A fraction is a number on the line.', 'F02'], ['Count intervals, not marks.', 'F03'], ['Past one, the unit stays the same.', 'F04']])], 'pt FL 0.75 "3/4"; pt FL 1.25 "5/4"'),
      cues: [['Keep the unit fixed', 'hl RL.2'], ['count equal fractional steps', 'hl RL.1']] },
    verify: () => [['3/4 = 0.75', 3 / 4 === 0.75], ['5/4 = 1.25', 5 / 4 === 1.25], ['2/3 of 12 = 8', 12 / 3 * 2 === 8]]
  });

  })(typeof window !== 'undefined' ? window.Lesson : globalThis.Lesson);
