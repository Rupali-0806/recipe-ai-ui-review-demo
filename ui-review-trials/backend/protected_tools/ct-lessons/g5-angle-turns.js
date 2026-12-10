/* Only G5-AN-01 is revised. The shared player still handles answer routing. */
(function (root) {
  'use strict';
  const L = root.Lesson;
  const ID = 'G5-AN-01';
  const { B, P, stage } = L;
  const options = [['up', 'Up ↑'], ['right', 'Right →'], ['down', 'Down ↓'], ['left', 'Left ←']];
  const arrow = () => stage([B.angle('A', {
    type: 'arrow', heading: 0, ghostHead: 0, w: 420, h: 360, maxw: 500,
    aria: 'Arrow turning around a fixed centre. Up, right, down and left are marked.'
  })]);
  const door = (deg = 0) => stage([B.angle('A', {
    type: 'door', deg, len: 135, w: 420, h: 360, maxw: 500, aria: 'Door seen from above, with a fixed hinge.'
  })]);
  const turns = [['One quarter', 'head A 90'], ['Two quarters', 'head A 180'], ['Three quarters', 'head A 270'], ['Four quarters', 'head A 360']];
  const register = L.capsule;
  L.capsule = function (definition) {
    if (definition.id !== ID) return register(definition);
    const cap = { ...definition };
    cap.F01 = {
      title: 'What changes when a door opens?',
      say: 'Imagine looking down at a classroom door. The hinge stays in the same place. Watch the door swing open. The faint line shows where it started. How could we describe that opening?',
      stage: door(), cues: [['hinge stays', 'hl A.v'], ['swing open', 'rot A 60'], ['faint line', 'caption A "Faint arm = closed door"']]
    };
    cap.F02 = {
      title: 'Two arms, one meeting point',
      say: 'These two arms show the starting and finishing directions. The opening between them is the angle. Both arms meet at one point, called the vertex. Watch the opening grow while the vertex stays still.',
      stage: stage([B.angle('A', { deg: 45, w: 420, h: 360, vx: 140, vy: 260, len: 170, len1: 170, maxw: 500 })]),
      cues: [['opening between them', 'caption A "Angle = opening between the arms"'], ['called the vertex', 'hl A.v; caption A "Vertex = where the arms meet"'], ['opening grow', 'rot A 90']]
    };
    cap.F03 = [
      { title: 'A quarter turn makes a square corner', say: 'Let’s open the door through one quarter turn. Its starting and finishing positions make a square corner. The hinge is the vertex, and it stays fixed.', stage: door(), cues: [['one quarter turn', 'rot A 90'], ['hinge is the vertex', 'hl A.v']] },
      { title: 'Follow a clockwise turn', say: 'Our arrow starts facing up. Clockwise follows the hands of a clock. One quarter turn takes it from up to right. The faint arm remembers the start.', stage: arrow(), cues: turns.slice(0, 1) },
      { title: 'Two quarters make a half turn', say: 'Start facing up again. One quarter takes us right. Two quarters take us down. Together they make a half turn.', stage: arrow(), cues: turns.slice(0, 2) },
      { title: 'Four quarters make a full turn', say: 'Let’s go all the way around from up. One quarter faces right. Two quarters face down. Three quarters face left. Four quarters bring us back up. That is one full turn, even though we finish facing the way we started.', stage: arrow(), cues: turns }
    ];
    cap.F04 = {
      title: 'Make one quarter turn clockwise',
      say: 'Now you can try it. Starting from up, turn the arrow one quarter turn clockwise. When you are ready, check your turn.',
      stage: arrow(),
      input: {
        type: 'scene', block: 'A', mode: 'turn',
        check: answer => answer.heading === 90 && answer.turned === 90,
        sample: { heading: 90, turned: 90 },
        wrongSamples: [{ heading: 270, turned: -90 }, { heading: 180, turned: 180 }],
        format: answer => 'Facing ' + (['up', 'right', 'down', 'left'][answer.heading / 90] || 'between directions')
      },
      accept: { heading: 90, turned: 90 },
      W: [
        { when: P.fn(a => a.turned < 0, 'anticlockwise'), say: 'Your turn went anticlockwise. Watch from up towards right. That is clockwise. You will get another try from up.', cues: [['anticlockwise', 'head A -90'], ['from up towards right', 'head A 0; head A 90']] },
        { when: P.fn(a => a.turned > 90, 'too far'), say: 'You went farther than one quarter turn. One quarter is the first stop, from up to right. Try again from up.', cues: [['first stop', 'head A 90']] },
        { when: P.fn(a => a.turned === 0, 'no turn'), say: 'The arrow is still at its start. One quarter turn clockwise takes it from up to right. Try the clockwise button once.', cues: [['up to right', 'head A 90']] }
      ],
      compare: 'One quarter turn clockwise goes from up to right.',
      hint: { text: 'Follow a clock’s hands for one quarter.', say: 'Think of a clock hand moving from twelve towards three. The centre stays still.', cues: [['centre stays still', 'hl A.v']] },
      C: 'Yes! One quarter turn clockwise takes the arrow from up to right.',
      M: 'Let’s watch it together. One quarter turn clockwise takes the arrow from up to right.',
      solve: [['quarter turn clockwise', 'head A 90']]
    };
    cap.F05 = {
      title: 'The same idea in a door and an arrow',
      say: 'The door opens and the arrow turns. In both, we compare a starting direction with a finishing direction around a fixed point. That opening or turn is an angle.',
      stage: door(90), cues: [['fixed point', 'hl A.v']]
    };
    cap.F06 = [
      {
        title: 'Which point stays fixed?', say: 'As this arrow turns, which point stays in the same place?', stage: arrow(), cues: [['arrow turns', 'head A 90']],
        input: { type: 'single', confirm: true, options: [['centre', 'The centre point'], ['tip', 'The arrow tip']] }, accept: 'centre',
        W: { say: 'Watch the tip move around the circle while the centre stays in one place.', cues: [['tip move', 'head A 180'], ['centre stays', 'hl A.v']] },
        H: { say: 'Look at the point the arrow turns around.', text: 'Look at the turning point.', cues: [['^', 'hl A.v']] },
        solve: { say: 'The centre stays fixed. This turning point is the vertex.', cues: [['centre stays fixed', 'hl A.v']] }
      },
      {
        title: 'Where does a half turn finish?', say: 'The arrow starts facing up. Imagine a half turn clockwise. Which way will it face?', stage: arrow(),
        input: { type: 'single', confirm: true, options }, accept: 'down',
        W: { say: 'A half turn takes us to the opposite direction. Watch two quarter turns, then try again from up.', cues: [['two quarter turns', 'head A 90; head A 180']], variants: [
          { when: P.eq('right'), say: 'Right is only one quarter around. One more quarter takes us down. A half turn uses two quarters.', cues: [['one quarter', 'head A 90'], ['One more quarter', 'head A 180']] },
          { when: P.eq('left'), say: 'Going clockwise, left takes three quarters. A half turn stops earlier, after two quarters, facing down.', cues: [['three quarters', 'head A 270'], ['two quarters', 'head A 180']] },
          { when: P.eq('up'), say: 'Up is the start, and also the end of a full turn. A half turn stops on the opposite side, facing down.', cues: [['full turn', 'head A 360'], ['opposite side', 'head A 180']] }
        ] },
        H: { say: 'A half turn is two quarter turns. Trace them in your mind, starting at up.', text: 'Two quarter turns make a half turn.', cues: [] },
        solve: { say: 'One quarter faces right. Two quarters face down. So a half turn from up finishes facing down.', cues: turns.slice(0, 2) }
      },
      {
        title: 'Where does a full turn finish?', say: 'Start from up again. Imagine one full turn clockwise. Which way will the arrow face?', stage: arrow(),
        input: { type: 'single', confirm: true, options }, accept: 'up',
        W: { say: 'A full turn continues all the way back to the starting direction.', cues: [['back to the starting direction', 'head A 360']], variants: [
          { when: P.eq('right'), say: 'Right is a quarter turn. Keep going through down and left, then return to up.', cues: [['quarter turn', 'head A 90'], ['through down', 'head A 180'], ['and left', 'head A 270'], ['return to up', 'head A 360']] },
          { when: P.eq('down'), say: 'Down is halfway around. Continue through left and return to up to finish a full turn.', cues: [['halfway around', 'head A 180'], ['through left', 'head A 270'], ['return to up', 'head A 360']] },
          { when: P.eq('left'), say: 'Left is three quarters around. One more quarter brings us back to up and completes the turn.', cues: [['three quarters', 'head A 270'], ['back to up', 'head A 360']] }
        ] },
        H: { say: 'A full turn goes all the way around and returns to the start.', text: 'Trace all four quarters.', cues: [] },
        solve: { say: 'One quarter faces right. Two quarters face down. Three quarters face left. Four quarters return to up. A full turn brings us back to the start.', cues: turns }
      }
    ];
    cap.F07 = {
      title: 'An angle is an opening or a turn',
      say: 'We found an angle in a door opening and an arrow turning. Both turn about a fixed point, the vertex. From up, one quarter clockwise faces right. A half turn faces down. A full turn comes back up.',
      stage: arrow(), cues: [['fixed point', 'hl A.v'], ['one quarter clockwise', 'head A 90'], ['half turn', 'head A 180'], ['full turn', 'head A 360']]
    };
    return register(cap);
  };
  const graph = L.graph;
  L.graph = function (id) {
    const result = graph(id);
    if (id === ID && result) {
      // Old saved links to the combined half/full question resume at the half-turn question.
      for (const suffix of ['', 'C', 'W', 'H', 'R', 'M']) {
        const oldId = ID + '-F06' + suffix;
        result.frames[oldId] = { ...result.frames[ID + '-F06b' + suffix], id: oldId };
      }
    }
    return result;
  };
  const scope = () => document.body.classList.toggle('angles-turns-lesson', location.hash === '#/' + ID);
  addEventListener('hashchange', scope);
  scope();
})(window);
