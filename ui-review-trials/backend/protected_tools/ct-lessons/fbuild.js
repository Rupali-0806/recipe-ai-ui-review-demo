/* F01–F07 capsule format used by the 54-capsule guide (Grades 5–8 chapters).
   F01 context → F02 formal idea → F03 demonstration(s) → F04 guided interaction
   (C / W / H / R / M) → F05 shared explanation → F06 transfer(s) (C / W / H / R / M) → F07 recap → END */
(function (root) {
  'use strict';
  const L = root.Lesson;
  // Data constructors for the chapter-capsule scene blocks (rendered by js/scene2.js).
  const mk = kind => (id, o = {}) => ({ kind, id, ...o });
  Object.assign(L.B, {
    props: (id, items, o = {}) => ({ kind: 'props', id, items, ...o }),
    collection: mk('collection'), strip: mk('strip'), fline: mk('fline'), angle: mk('angle'), clock: mk('clock'),
    geo: (id, items, o = {}) => ({ kind: 'geo', id, items, ...o }),
    chart: mk('chart'), pie: mk('pie'), table: mk('table'), tally: mk('tally'), picto: mk('picto'), stacks: mk('stacks'),
    balance: mk('balance'), trays: mk('trays'), sim: mk('sim'), pv: mk('pv'), grid100: mk('grid100'), meter: mk('meter')
  });
  const KICK = { F01: 'IN EVERYDAY LIFE', F02: 'THE BIG IDEA', F03: 'WATCH IT WORK', F05: 'PUTTING IT TOGETHER', F06: 'TRY IT IN A NEW SITUATION', F07: 'YOUR RECAP' };
  const COMPARE = 'Let’s compare your answer with the starting information.';
  const HELP = 'Let’s take the next step together.';
  const cueActions = cues => (cues || []).map(c => c.slice(1).join(';')).filter(Boolean).join(';');
  const joinInit = (...parts) => parts.filter(Boolean).join(';');
  const watchThis = s => 'Watch this. ' + String(s).replace(/^(Yes|Exactly|That’s it|Correct|Right)[.,!]\s*/i, '');
  const collectIds = (blocks, out = []) => { for (const b of blocks || []) { if (b.id) out.push(b.id); if (b.blocks) collectIds(b.blocks, out); } return out; };

  function buildF(cap) {
    const P = cap.id, frames = {}, order = [], chapters = [];
    const add = f => {
      if (frames[f.id]) throw new Error('Duplicate frame id ' + f.id);
      f.capsule = cap.id; f.persistentObjectIds = f.stage && f.stage.blocks ? collectIds(f.stage.blocks) : [];
      frames[f.id] = f; order.push(f.id); return f;
    };
    const letters = 'abcdefgh';
    const d3 = cap.F03.map((_, k) => cap.F03.length === 1 ? `${P}-F03` : `${P}-F03${letters[k]}`);
    const t6 = cap.F06.map((_, k) => cap.F06.length === 1 ? `${P}-F06` : `${P}-F06${letters[k]}`);
    const scene = (id, label, title) => chapters.push({ id, label, title, start: id, kind: 'scene' });
    const g = { learningGoal: cap.goal || cap.title };

    scene(`${P}-F01`, 'F01', 'The situation');
    add({ ...g, chapter: `${P}-F01`, id: `${P}-F01`, type: 'T', fstep: 'F01', kicker: KICK.F01, title: cap.F01.title || cap.title, say: cap.F01.say, stage: cap.F01.stage, cues: cap.F01.cues || [], next: `${P}-F02`, hold: 900 });
    scene(`${P}-F02`, 'F02', 'The big idea');
    add({ ...g, chapter: `${P}-F02`, id: `${P}-F02`, type: 'T', fstep: 'F02', kicker: KICK.F02, title: cap.F02.title || 'The big idea', say: cap.F02.say, stage: cap.F02.stage, cues: cap.F02.cues || [], next: d3[0], hold: 1100, mandatory: true });
    scene(d3[0], 'F03', 'Worked demonstration');
    cap.F03.forEach((d, k) => add({ ...g, chapter: d3[0], id: d3[k], type: 'D', fstep: 'F03', kicker: KICK.F03, title: d.title || cap.title, say: d.say, stage: d.stage, cues: d.cues || [], next: k < d3.length - 1 ? d3[k + 1] : `${P}-F04`, hold: 1000, mandatory: true, pauseAfter: !!d.pauseAfter }));

    const I = cap.F04, c4 = `${P}-F04`, gi = { ...g, chapter: c4 };
    scene(c4, 'F04', 'Your turn');
    const iInit = I.stage.init || '', hintInit = cueActions(I.hint.cues), solveInit = cueActions(I.solve);
    const t4 = I.title || cap.title;
    add({ ...gi, id: c4, type: 'I', fstep: 'F04', kicker: 'YOUR TURN', title: t4, say: I.say, stage: I.stage, cues: I.cues || [], input: I.input, accept: I.accept, rules: [], onCorrect: c4 + 'C', onOther: c4 + 'W', onHelp: c4 + 'H', onNoResponse: c4, retryBudget: 1, helpFrame: c4 + 'H' });
    add({ ...gi, id: c4 + 'C', type: 'C', fstep: 'F04C', title: t4, say: I.C, stage: I.stage, cues: I.solve || [], showAnswer: true, next: `${P}-F05` });
    add({ ...gi, id: c4 + 'W', type: 'W', fstep: 'F04W', title: t4, say: COMPARE + ' ' + (I.compare || I.hint.say || I.hint.text), variants: (I.W || []).map(w => ({ when: w.when, say: w.say, cues: w.cues })), stage: I.stage, cues: I.compareCues || I.hint.cues || [], showAnswer: true, next: c4 + 'R' });
    add({ ...gi, id: c4 + 'H', type: 'H', fstep: 'F04H', title: t4, say: HELP + ' ' + (I.hint.say || I.hint.text), hint: I.hint.text, stage: I.stage, cues: I.hint.cues || [], next: c4 + 'R' });
    add({ ...gi, id: c4 + 'R', type: 'R', fstep: 'F04R', title: t4, say: I.say, hint: I.hint.text, stage: { ...I.stage, init: joinInit(iInit, hintInit) }, cues: [], input: I.input, accept: I.accept, rules: [], onCorrect: c4 + 'C', onOther: c4 + 'M', onHelp: c4 + 'M', onNoResponse: c4 + 'R', retryBudget: 0 });
    add({ ...gi, id: c4 + 'M', type: 'M', fstep: 'F04M', title: t4, say: I.M || watchThis(I.C), stage: I.stage, cues: I.solve || [], next: `${P}-F05` });

    scene(`${P}-F05`, 'F05', 'Shared explanation');
    const F5 = cap.F05 || {};
    add({ ...g, chapter: `${P}-F05`, id: `${P}-F05`, type: 'J', fstep: 'F05', kicker: KICK.F05, title: F5.title || t4, say: F5.say || cap.F02.say, definition: cap.formal || cap.F02.say, stage: F5.stage || { ...I.stage, init: joinInit(iInit, solveInit) }, cues: F5.cues || [], next: t6[0], hold: 2200, mandatory: true });

    scene(t6[0], 'F06', 'Transfer');
    cap.F06.forEach((x, k) => {
      const b = t6[k], next = k < t6.length - 1 ? t6[k + 1] : `${P}-F07`, tt = x.title || 'A new situation';
      const gt = { ...g, chapter: t6[0], app: true, problem: x.problem || null };
      const frozen = joinInit(x.stage.init, cueActions(x.cues));
      const tStage = { ...x.stage, init: frozen };
      add({ ...gt, id: b, type: 'I', fstep: 'F06', kicker: KICK.F06, title: tt, say: x.say, stage: x.stage, cues: x.cues || [], input: x.input, accept: x.accept, rules: [], onCorrect: b + 'C', onOther: b + 'W', onHelp: b + 'H', onNoResponse: b, retryBudget: 1, helpFrame: b + 'H', mandatory: true });
      add({ ...gt, id: b + 'C', type: 'C', fstep: 'F06C', title: tt, say: 'Let’s verify that result. ' + x.solve.say, stage: tStage, cues: x.solve.cues || [], showAnswer: true, next });
      add({ ...gt, id: b + 'W', type: 'W', fstep: 'F06W', title: tt, say: (x.W && x.W.say) || COMPARE, variants: (x.W && x.W.variants) || [], stage: tStage, cues: (x.W && x.W.cues) || [], showAnswer: true, next: b + 'R' });
      add({ ...gt, id: b + 'H', type: 'H', fstep: 'F06H', title: tt, say: 'Here is a first step. ' + x.H.say, hint: x.H.text || x.H.say, stage: tStage, cues: x.H.cues || [], next: b + 'R' });
      add({ ...gt, id: b + 'R', type: 'R', fstep: 'F06R', title: tt, say: x.prompt || x.say, hint: x.H.text || x.H.say, stage: { ...tStage, init: joinInit(frozen, cueActions(x.H.cues)) }, cues: [], input: x.input, accept: x.accept, rules: [], onCorrect: b + 'C', onOther: b + 'M', onHelp: b + 'M', onNoResponse: b + 'R', retryBudget: 0 });
      add({ ...gt, id: b + 'M', type: 'M', fstep: 'F06M', title: tt, say: watchThis(x.solve.say), stage: tStage, cues: x.solve.cues || [], next });
    });

    scene(`${P}-F07`, 'F07', 'Recap');
    add({ id: `${P}-F07`, type: 'RECAP', fstep: 'F07', kicker: KICK.F07, chapter: `${P}-F07`, title: cap.F07.title || 'Recap', say: cap.F07.say, stage: cap.F07.stage, cues: cap.F07.cues || [], next: `${P}-END`, hold: 3000, mandatory: true });
    add({ id: `${P}-END`, type: 'END', chapter: `${P}-F07`, title: 'Capsule complete', say: '', stage: { blocks: [] }, cues: [] });
    order.forEach((id, n) => { frames[id].index = n; frames[id].replaySnapshot = { stage: frames[id].stage, init: (frames[id].stage || {}).init || '' }; });
    return { cap, frames, order, start: `${P}-F01`, end: `${P}-END`, chapters, format: 'F' };
  }
  L.buildF = buildF;
  const baseGraph = L.graph;
  L.graph = id => { const c = L.byId[id]; if (!c) return null; if (c.format !== 'F') return baseGraph(id); c._graph = c._graph || buildF(c); return c._graph; };
  const baseCapsule = L.capsule;
  L.capsule = def => { if (def.format === 'F') def.prefix = def.id; return baseCapsule(def); };
  if (typeof module !== 'undefined') module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
