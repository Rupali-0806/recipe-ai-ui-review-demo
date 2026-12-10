(function (L) {
  const { B, P, stage: S } = L;
  const base = { format: 'F', grade: 6, unit: 'Data Handling', chapter: 'Data Handling', wpm: 125 };
  const links = (P0, items) => B.links('RL', items.map(([t, f]) => [t, `${P0}-${f}`]));
  const RESP = ['Walk', 'Bus', 'Cycle', 'Bus', 'Walk', 'Car', 'Bus', 'Cycle', 'Walk', 'Bus', 'Car', 'Bus'];
  const TRAY = { Walk: 'tW', Bus: 'tB', Cycle: 'tC', Car: 'tK' };
  const IC = { Walk: 'walk', Bus: 'bus', Cycle: 'cycle', Car: 'car' };
  const sid = i => 'S' + String(i + 1).padStart(2, '0');
  const cards = (sorted) => RESP.map((r, i) => [sid(i), r, sorted ? TRAY[r] : null, TRAY[r]]);
  const trays = (id, sorted, o = {}) => B.trays(id, { trays: [['tW', 'Walk'], ['tB', 'Bus'], ['tC', 'Cycle'], ['tK', 'Car']], cards: cards(sorted), ...o });
  const moveAll = RESP.map((r, i) => `move TR ${sid(i)} ${TRAY[r]}`).join('; ');
  const ACT = { cats: ['Reading', 'Art', 'Sport', 'Music'], vals: [6, 10, 8, 4] };
  const bar = (id, o = {}) => B.chart(id, { type: 'bar', title: 'Favourite activity votes', cats: ACT.cats, series: [{ name: 'Votes', vals: ACT.vals }], ymax: 10, ystep: 2, xLabel: 'Activity', yLabel: 'Number of votes', valueLabels: false, ...o });
  const actPicto = (id, o = {}) => B.picto(id, { key: 2, icon: 'trophy', unit: 'votes', rows: ACT.cats.map((c, i) => [c, ACT.vals[i]]), title: 'Favourite activity votes', ...o });
  const actTable = (id, o = {}) => B.table(id, { head: ['Activity', 'Votes'], rows: ACT.cats.map((c, i) => [c, String(ACT.vals[i])]), ...o });

  /* ---------- G6-DH-04 ---------- */
  L.capsule({ ...base, id: 'G6-DH-04', title: 'Reading and constructing bar graphs',
    summary: 'Votes for Reading, Art, Sport and Music as bars against a scale that goes up in twos.',
    goal: 'We will read and draw bar graphs with a scale.',
    required: 'Title; category and frequency axes; zero baseline; uniform scale; equal bar widths and gaps; reading and construction.',
    formal: 'A bar graph represents category values with bar lengths measured against a common numerical scale.',
    F01: { say: 'Students voted for their favourite club activity: Reading six votes, Art ten, Sport eight and Music four. The principal wants to see the results at a glance from across the room.',
      stage: S([B.row(actTable('T', { maxw: 260 }), B.props('PR', [['p1', 'book', 'Reading'], ['p2', 'pencil', 'Art'], ['p3', 'trophy', 'Sport'], ['p4', 'bell', 'Music']]))]), cues: [['at a glance', 'hl T']] },
    F05: { say: 'Let’s put it all together. A bar graph represents category values with bar lengths measured against a common numerical scale.' },
    F02: { say: 'Let’s start with the big idea. A bar graph represents category values with bar lengths measured against a common numerical scale.',
      stage: S([bar('CH')]), cues: [['bar lengths', 'hl CH.0.1'], ['a common numerical scale', 'trace CH 0 1']] },
    F03: [{ title: 'Grow the bars', say: 'Let me show you how to build one. Draw a vertical axis from zero to ten, going up in steps of two, and give the graph a title and axis labels. Every bar starts at zero and has the same width, with equal gaps. Now watch the bars rise. Grow the Reading bar to six. Art grows to ten, Sport to eight and Music to four. Trace each bar top across to the scale to check it matches the table.',
      stage: S([B.row(actTable('T', { maxw: 220 }), bar('CH', { empty: true }))]),
      cues: [['going up in steps of two', 'hl CH.y1 CH.y2'], ['Grow the Reading bar to six', 'grow CH 0 0; trace CH 0 0; hl T.r0'], ['Art grows to ten', 'grow CH 0 1; trace CH 0 1'], ['Sport to eight', 'grow CH 0 2; trace CH 0 2'], ['Music to four', 'grow CH 0 3; trace CH 0 3']] }],
    F04: { say: 'Your turn! Build the graph from the table using the arrows. Then choose the activity with the highest bar and give its number of votes.',
      stage: S([B.row(actTable('T', { maxw: 220 }), bar('CH', { empty: true }))]),
      input: { type: 'form', parts: [{ key: 'b', type: 'scene', block: 'CH', mode: 'bars', step: 2, label: 'Set each bar height', format: p => p.join(', '), complete: p => p && p.some(v => v) ? null : 'Raise the bars first.' }, { key: 'h', type: 'single', label: 'Highest bar', options: ACT.cats }, { key: 'v', type: 'numbers', fields: [{ key: 'n', label: 'its votes' }] }],
        check: p => L.same(p.b, ACT.vals) && p.h === 'Art' && p.v.n === 10, sample: { b: ACT.vals, h: 'Art', v: { n: '10' } }, wrongSamples: [{ b: ACT.vals, h: 'Art', v: { n: '5' } }, { b: [6, 10, 8, 2], h: 'Art', v: { n: '10' } }],
        format: p => `bars ${p.b.join(', ')}; highest ${p.h} with ${p.v.n}` },
      accept: { b: ACT.vals, h: 'Art', v: { n: 10 } },
      W: [
        { when: P.fn(a => a.v.n === 5, 'counted grid lines'), say: 'Careful! The Art bar reaches the fifth line, but each interval on this scale is worth two votes. Trace the bar to the labelled scale: it reads ten.', cues: [['Trace the bar', 'trace CH 0 1']] },
        { when: P.fn(a => !L.same(a.b, ACT.vals), 'bars do not match table'), say: 'Not quite. Check each bar against the table, tracing across to the scale. Every bar starts from zero.', cues: [['Check each bar', 'hl T']] }
      ],
      compare: 'Not quite. Count scale intervals and multiply by the value of each interval.',
      hint: { text: 'Count scale intervals and multiply by the value of each interval (2).', say: 'Here’s a tip. Count scale intervals, and multiply by the value of each interval: two.', cues: [] },
      C: 'Yes! The bars are six, ten, eight and four. Art has the highest bar, with ten votes.',
      solve: [['The bars are', 'grow CH all'], ['Art has the highest bar', 'trace CH 0 1']] },
    F06: [{ title: 'How many more?', say: 'Let’s try one more. How many more students voted for Art than for Music?',
      stage: S([bar('CH')]),
      input: { type: 'numbers', fields: [{ key: 'n', label: 'more votes', unit: 'votes' }] }, accept: { n: 6 },
      W: { say: 'Not quite. Read both bars on the scale, then subtract.', variants: [{ when: P.key('n', 3), say: 'Careful! Three is the number of grid intervals between the bar tops. Each interval is two votes, so the difference is six.' }] },
      H: { say: 'Here’s a tip. Trace Music to four and Art to ten.', text: 'Trace Music to four and Art to ten.', cues: [['Music to four', 'trace CH 0 3'], ['Art to ten', 'trace CH 0 1']] },
      solve: { say: 'Exactly! Music reaches four and Art reaches ten. From four up to ten is six votes.', cues: [['Music reaches four', 'trace CH 0 3'], ['Art reaches ten', 'trace CH 0 1']] } }],
    F07: { say: 'Great work! Let’s remember what we learned. Read bar length using the scale, not the number of grid lines alone.',
      stage: S([bar('CH'), links('G6-DH-04', [['Bars start at zero on one scale.', 'F03'], ['Each interval is worth the step.', 'F04']])]),
      cues: [['using the scale', 'hl RL.1'], ['grid lines', 'hl RL.0']] },
    verify: () => [['Art highest = 10', Math.max(...ACT.vals) === 10 && ACT.vals[1] === 10], ['Art − Music = 6', 10 - 4 === 6], ['scale 0..10 step 2 has 5 intervals', 10 / 2 === 5]]
  });

  })(typeof window !== 'undefined' ? window.Lesson : globalThis.Lesson);
