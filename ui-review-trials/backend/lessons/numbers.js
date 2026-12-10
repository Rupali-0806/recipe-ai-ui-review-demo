/* G6.1 · Grade 6 · Playing with Numbers · Prime and Composite Numbers, Factors and Multiples */
(function (L) {
  const { B, P, stage: S } = L;
  const CAT = ['Prime', 'Composite', 'Neither'];
  const bell = (id, every, title) => B.col(B.text('t' + id, title, { cls: 'note' }), B.line(id, { min: 0, max: 24, start: null, short: true, every: 6 }));

  L.capsule({
    id: 'G6.1', grade: 6, unit: 'Playing with Numbers', title: 'Prime and Composite Numbers, Factors and Multiples', wpm: 130,
    summary: 'Factors, factor pairs and multiples; classifying numbers as prime, composite or neither.',
    required: 'Exact division; factor pairs; multiples and continuation; prime/composite definitions and classification; examples 2, 5, 8, 12, 15; special case 1; factors versus multiples; corrected scope for 0 and 1.',
    entry: {
      say: 'Have you ever tried to arrange things in neat rows? A gardener has twelve square tiles to lay in neat rows with none left over. Every neat arrangement she finds is linked to a factor of twelve. In this lesson, we will define factors and multiples and classify numbers accurately as prime, composite or neither.',
      cues: [['twelve square tiles','show ex1'],['Every neat arrangement','show ex2; show C']],
      stage: S([B.props('EX', [['ex1','tile','12 garden tiles'],['ex2','fence','a neat rectangle']], { hideAll: true }), B.counters('C', { n: 12, cols: 12, noun: 'counters', hidden: true })]),
      terms: [['Divide exactly', 'Share into equal groups with nothing left over.'], ['Remainder', 'What is left over after making as many equal groups as possible.'], ['Whole number', 'One of 0, 1, 2, 3, … with no fractions.']]
    },
    groups: [
      { title: 'Introduce factors',
        def: 'A factor divides a number exactly, with no remainder.',
        J: 'Remember this: A factor divides a number exactly, with no remainder.',
        T: { say: 'Let’s start with the big idea. A factor divides a number exactly, with no remainder.',
          stage: S([B.counters('C', { n: 12, cols: 12, noun: 'counters' }), B.text('E', '12 ÷ 3 = ?', { cls: 'eq' })]),
          cues: [['divides a number exactly', 'group C 3; text E "12 ÷ 3 = 4"'], ['no remainder', 'text E "12 ÷ 3 = 4, remainder 0"']] },
        D: [{ say: 'Let’s try one together. Four groups of three use all twelve objects. There is no remainder. Three divides twelve exactly, so three is a factor of twelve. Four is also a factor because three times four is twelve.',
          stage: S([B.counters('C', { n: 12, cols: 12, noun: 'counters' }), B.text('E', '12 ÷ 3', { cls: 'eq' }), B.cards('K', [['f3', '3', 'a factor of 12'], ['f4', '4', 'also a factor of 12']], { hideAll: true })]),
          cues: [['Four groups of three', 'group C 3'], ['no remainder', 'text E "12 ÷ 3 = 4, remainder 0"'], ['three is a factor', 'show f3'], ['Four is also a factor', 'show f4'], ['three times four', 'text E "3 × 4 = 12"']] }],
        I: { say: 'Your turn! Can 12 objects be put into groups of 3 with no remainder?',
          stage: S([B.counters('C', { n: 12, cols: 12, noun: 'objects' }), B.text('E', '3 is a factor of 12', { cls: 'eq', hidden: true })]),
          input: { type: 'single', options: ['Yes', 'No'] }, accept: 'Yes',
          W: [{ when: P.eq('No'), say: 'Careful! Each group has three and all twelve objects are used. There are no leftovers. Try again!', cues: [['Each group has three', 'group C 3']] }],
          hint: { text: 'Make groups of 3, then count any objects left outside the groups.', say: 'Here’s a tip. Make groups of three, then count any objects left outside the groups.', cues: [['^', 'group C 3']] },
          C: 'Yes! Four groups of three use all twelve objects. Three is a factor of twelve.',
          solve: [['Four groups of three', 'group C 3'], ['Three is a factor', 'show E']] } },

      { title: 'Find every factor',
        def: 'Factor pairs multiply to make the original number.',
        J: 'Remember this: Factor pairs multiply to make the original number.',
        T: { say: 'Next, let’s look at factor pairs. Factor pairs multiply to make the original number.',
          stage: S([B.cards('P', [['p1', '1 × 12'], ['p2', '2 × 6'], ['p3', '3 × 4']], { hideAll: true }), B.text('E', 'Each pair multiplies to make 12.', { cls: 'note', hidden: true })]),
          cues: [['Factor pairs', 'show p1'], ['multiply', 'show p2'], ['original number', 'show p3; show E']] },
        D: [{ say: 'Let me show you how. The factor pairs are one and twelve, two and six, three and four. Together they give one, two, three, four, six and twelve. Groups of five leave two over, so five is not a factor.',
          stage: S([B.cards('P', [['p1', '1 × 12'], ['p2', '2 × 6'], ['p3', '3 × 4']], { hideAll: true }), B.text('FL', 'Factors of 12: …', { cls: 'eq' }), B.counters('C', { n: 12, cols: 12, noun: 'objects' }), B.cards('X', [['f5', '5', 'groups of 5 leave 2 over']], { hideAll: true, cls: 'small' })]),
          cues: [['one and twelve', 'show p1'], ['two and six', 'show p2'], ['three and four', 'show p3'], ['Together they give', 'text FL "Factors of 12: 1, 2, 3, 4, 6, 12"'], ['Groups of five', 'group C 5; show f5'], ['five is not a factor', 'no f5']] }],
        I: { say: 'Now it’s your turn! Select every positive factor of 12.',
          stage: S([B.cards('P', [['p1', '1 × 12'], ['p2', '2 × 6'], ['p3', '3 × 4']], { hideAll: true }), B.counters('C', { n: 12, cols: 12, noun: 'objects' })]),
          input: { type: 'set', options: [1, 2, 3, 4, 5, 6, 12] }, accept: [1, 2, 3, 4, 6, 12],
          W: [{ when: P.has(5), say: 'Not quite. Five leaves two objects over when dividing twelve, so it is not a factor.', cues: [['Five leaves', 'group C 5']] }],
          hint: { text: 'Rebuild the three factor pairs. Each pair gives you two factors.', say: 'Here’s a tip. Rebuild the three factor pairs. Each pair gives you two factors.', cues: [['^', 'show p1 p2 p3']] },
          C: 'Yes! The pairs one times twelve, two times six and three times four give every factor.',
          solve: [['one times twelve', 'show p1'], ['two times six', 'show p2'], ['three times four', 'show p3']] } },

      { title: 'Name prime and composite',
        def: 'Prime numbers are integers greater than 1 with exactly two distinct positive factors. Composite numbers have more than two.',
        J: 'Remember this: Prime numbers are integers greater than 1 with exactly two distinct positive factors. Composite numbers have more than two.',
        T: { say: 'Now for a new idea. Prime numbers are integers greater than 1 with exactly two distinct positive factors. Composite numbers have more than two.',
          stage: S([B.cards('D', [['dp', 'Prime', 'greater than 1, exactly 2 distinct factors'], ['dc', 'Composite', 'more than 2 distinct factors']], { hideAll: true }), B.cards('X', [['x5', '5', 'factors: 1, 5 → prime'], ['x8', '8', 'factors: 1, 2, 4, 8 → composite']], { hideAll: true, cls: 'small' })]),
          cues: [['Prime numbers', 'show dp'], ['exactly two', 'show x5'], ['Composite numbers', 'show dc; show x8']] },
        D: [
          { title: 'Is 5 prime?', say: 'Let’s try one together. Five does not divide exactly by two, three or four. Five has two distinct positive factors, one and five, so it is prime.',
            stage: S([B.text('N', '5', { cls: 'big' }), B.cards('A', [['a1', '5 ÷ 1 = 5'], ['a2', '5 ÷ 2 → remainder 1'], ['a3', '5 ÷ 3 → remainder 2'], ['a4', '5 ÷ 4 → remainder 1'], ['a5', '5 ÷ 5 = 1']], { hideAll: true, cls: 'small' }), B.text('V', '5 is prime: exactly two factors, 1 and 5', { cls: 'rule', hidden: true })]),
            cues: [['two, three or four', 'show a2 a3 a4; no a2 a3 a4'], ['one and five', 'show a1 a5; ok a1 a5'], ['so it is prime', 'show V']] },
          { title: 'Are 8 and 15 prime?', say: 'Now let’s look at two more. Eight has four factors: one, two, four and eight. Fifteen also has four: one, three, five and fifteen. Each has more than two factors, so each is composite.',
            stage: S([B.cards('E', [['e8', '8', 'factors: 1, 2, 4, 8'], ['e15', '15', 'factors: 1, 3, 5, 15']], { hideAll: true }), B.text('V', '8 and 15 are composite: more than two factors', { cls: 'rule', hidden: true })]),
            cues: [['Eight has four factors', 'show e8'], ['Fifteen also has four', 'show e15'], ['each is composite', 'show V']] }
        ],
        I: { say: 'Your turn! Classify 15 using its factor list.',
          stage: S([B.text('N', 'Factors of 15', { cls: 'note' }), B.cards('F', [['f1', '1'], ['f3', '3'], ['f5', '5'], ['f15', '15']]), B.text('V', '15 is composite: 4 distinct factors', { cls: 'rule', hidden: true })]),
          input: { type: 'single', options: CAT }, accept: 'Composite',
          W: [{ when: P.eq('Prime'), say: 'Hmm, not quite. A prime has exactly two distinct positive factors. Fifteen has four.', cues: [['Fifteen has four', 'hl f1 f3 f5 f15']] }],
          hint: { text: 'Keep the four distinct factors in view while you name the category.', say: 'Here’s a tip. Count the four distinct factors in view, then name the category.', cues: [['^', 'hl f1 f3 f5 f15']] },
          C: 'Yes! Fifteen has factors one, three, five and fifteen: more than two distinct factors.',
          solve: [['one, three, five and fifteen', 'hl f1 f3 f5 f15'], ['more than two', 'show V']] } },

      { title: 'Explain 1 and 2',
        def: '1 has just one factor, so it is neither prime nor composite. 2 has exactly two factors.',
        J: 'Remember this: 1 has just one factor, so it is neither prime nor composite. 2 has exactly two factors.',
        T: { say: 'Now for the trickiest idea. 1 has just one factor, so it is neither prime nor composite. 2 has exactly two factors.',
          stage: S([B.cards('K', [['c1', '1', 'factors: 1'], ['c2', '2', 'factors: 1, 2']], { hideAll: true })]),
          cues: [['1 has just one factor', 'show c1'], ['2 has exactly', 'show c2']] },
        D: [{ say: 'Let’s go through it step by step. One has only one distinct factor, so it is neither prime nor composite. Two has the factors one and two, so it is prime. Every even integer greater than two also has two as a factor. That makes two the only even prime.',
          stage: S([B.cards('K', [['c1', '1', '1 → neither'], ['c2', '2', '1, 2 → prime'], ['c4', '4', '1, 2, 4 → composite'], ['c6', '6', '1, 2, 3, 6 → composite']], { hideAll: true })]),
          cues: [['One has only one', 'show c1'], ['Two has the factors', 'show c2'], ['Every even integer', 'show c4 c6; hl c4 c6'], ['only even prime', 'unhl c4 c6; hl c2']] }],
        I: { say: 'Now it’s your turn! Assign a category to 1 and to 2.',
          stage: S([B.cards('K', [['c1', '1', 'factors: 1'], ['c2', '2', 'factors: 1, 2']])]),
          input: { type: 'map', keys: [1, 2], options: CAT }, accept: { 1: 'Neither', 2: 'Prime' },
          W: [{ when: P.key('1', 'Prime'), say: 'Careful! The definition requires two distinct factors. For one, one and itself are the same factor.', cues: [['same factor', 'hl c1']] }],
          hint: { text: '1 has one factor listed. 2 has two factors listed: 1 and 2.', say: 'Here’s a tip. One has one factor listed. Two has two factors listed: one and two.', cues: [['^', 'hl c1 c2']] },
          C: 'Yes! One has one factor. Two has exactly two distinct factors and is prime.',
          solve: [['One has one factor', 'ok c1'], ['Two has exactly', 'ok c2']] } },

      { title: 'Introduce multiples',
        def: 'A multiple is made by multiplying a number by a whole number.',
        J: 'Remember this: A multiple is made by multiplying a number by a whole number.',
        T: { say: 'Next, let’s meet multiples. A multiple is made by multiplying a number by a whole number.',
          stage: S([B.text('E', '3 × 0,  3 × 1,  3 × 2,  3 × 3,  …', { cls: 'eq' })]),
          cues: [['multiplying a number', 'hl E']] },
        D: [{ say: 'Watch what happens. Multiplying three by zero, one, two, three and four gives zero, three, six, nine and twelve. These are multiples of three. We can keep adding another group of three, so the list continues without end.',
          stage: S([B.counters('C', { n: 0, group: 3, label: false }), B.cards('M', [['m0', '0', '3 × 0'], ['m3', '3', '3 × 1'], ['m6', '6', '3 × 2'], ['m9', '9', '3 × 3'], ['m12', '12', '3 × 4'], ['mx', '…', 'and so on']], { hideAll: true })]),
          cues: [['gives zero', 'show m0'], ['three, six', 'count C 3; show m3'], ['six, nine', 'count C 6; show m6'], ['nine and twelve', 'count C 9; show m9'], ['and twelve', 'count C 12; show m12'], ['continues without end', 'show mx']] }],
        I: { say: 'Your turn! After 0, 3, 6, 9, which multiple of 3 comes next?',
          stage: S([B.counters('C', { n: 9, group: 3, label: false }), B.text('E', '0, 3, 6, 9, ?', { cls: 'eq' })]),
          input: { type: 'single', options: [10, 12, 15] }, accept: 12,
          W: [{ when: P.eq(10), say: 'Not quite. Multiples of three grow by three each time, not by one.', cues: [['grow by three', 'hl E']] }],
          hint: { text: 'Add one complete group of three beside the nine objects.', say: 'Here’s a tip. Add one complete group of three beside the nine objects.', cues: [['^', 'count C 12']] },
          C: 'Yes! Adding another group of three gives twelve, which is three times four.',
          solve: [['another group of three', 'count C 12'], ['three times four', 'text E "0, 3, 6, 9, 12"']] } },

      { title: 'Compare the relationships',
        def: 'Factors divide a number; multiples are made from it.',
        J: 'Remember this: Factors divide a number; multiples are made from it.',
        T: { say: 'Now let’s compare the two ideas. Factors divide a number; multiples are made from it.',
          stage: S([B.cards('K', [['kf', 'Factors of 6', 'divide 6 exactly'], ['km', 'Multiples of 6', '6 × a whole number']], { hideAll: true })]),
          cues: [['Factors divide', 'show kf'], ['multiples are made', 'show km']] },
        D: [{ say: 'Let’s see them side by side. The positive factors of six are one, two, three and six. Its multiples include zero, six, twelve and eighteen, and keep going. Factors divide a number exactly; multiples are made by multiplying it by whole numbers.',
          stage: S([B.cards('K', [['kf', 'Factors of 6', '{fs|…}'], ['km', 'Multiples of 6', '{ms|…}']])]),
          cues: [['one, two, three and six', 'text fs "1, 2, 3, 6"'], ['zero, six, twelve and eighteen', 'text ms "0, 6, 12, 18, 24, …"'], ['Factors divide a number exactly', 'hl kf'], ['multiples are made', 'hl km']] }],
        I: { say: 'Now it’s your turn! Place 2 and 18 in the appropriate list for 6.',
          stage: S([B.cards('K', [['kf', 'Factors of 6', 'divide 6 exactly'], ['km', 'Multiples of 6', '6 × a whole number']]), B.row(B.text('h1', '6 ÷ 2 = 3', { cls: 'eq', hidden: true }), B.text('h2', '6 × 3 = 18', { cls: 'eq', hidden: true }))]),
          input: { type: 'map', keys: [2, 18], options: ['Factor', 'Multiple'] }, accept: { 2: 'Factor', 18: 'Multiple' },
          W: [{ when: P.and(P.key('2', 'Multiple'), P.key('18', 'Factor')), say: 'Careful! Factors divide the chosen number. Multiples are products made from it.', cues: [['Factors divide', 'hl kf'], ['Multiples are products', 'hl km']] }],
          hint: { text: 'Compare 6 ÷ 2 = 3 with 6 × 3 = 18.', say: 'Here’s a tip. Compare six divided by two with six times three.', cues: [['^', 'show h1 h2']] },
          C: 'Yes! Two divides six exactly. Eighteen is six times three.',
          solve: [['Two divides six', 'show h1; hl kf'], ['six times three', 'show h2; hl km']] } }
    ],

    apps: [
      { title: 'School Teams',
        problem: 'A teacher has 24 students and wants to arrange them into equal-sized teams, with no students left over. The possible team sizes are used to understand the factors of 24. Determine whether 24 is prime or composite and give its factors.',
        T: { say: 'Let’s use what we know. A teacher has 24 students and wants equal teams, with no students left over. Every team size that works is a factor of 24. The factor pairs are one times twenty-four, two times twelve, three times eight and four times six.',
          stage: S([B.counters('C', { n: 24, cols: 12, noun: 'students' }), B.cards('P', [['p1', '1 × 24'], ['p2', '2 × 12'], ['p3', '3 × 8'], ['p4', '4 × 6']], { hideAll: true }), B.text('FL', 'Factors: 1, 2, 3, 4, 6, 8, 12, 24 → 24 is composite', { cls: 'rule', hidden: true })]),
          cues: [['one times twenty-four', 'show p1'], ['two times twelve', 'show p2'], ['three times eight', 'show p3'], ['four times six', 'show p4; group C 6']] },
        I: { say: 'Your turn! Select all team sizes that work, then classify 24.',
          input: { type: 'form', parts: [{ key: 'factors', type: 'set', label: 'Team sizes that work', options: [1, 2, 3, 4, 5, 6, 8, 12, 24] }, { key: 'category', type: 'single', label: '24 is…', options: CAT }] },
          accept: { factors: [1, 2, 3, 4, 6, 8, 12, 24], category: 'Composite' } },
        W: { say: 'Not quite. Each factor pair contributes both team sizes. Five leaves students over.', cues: [['Each factor pair', 'hl p1 p2 p3 p4']],
          variants: [
            { when: P.keyHas('factors', 5), say: 'Careful! Five leaves four students over, so 5 is not a team size. Each factor pair contributes both team sizes.' },
            { when: P.key('category', 'Prime'), say: 'Hmm, not quite. A prime has exactly two factors, but 24 has many team sizes. Each factor pair contributes both team sizes.' },
            { when: P.key('category', 'Neither'), say: 'Almost! Only 1 is neither prime nor composite. For 24, each factor pair contributes both team sizes, and there are more than two.' }
          ] },
        H: { say: 'First, find the factor pairs: one times twenty-four, two times twelve, three times eight and four times six.', cues: [['one times twenty-four', 'show p1'], ['two times twelve', 'show p2'], ['three times eight', 'show p3'], ['four times six', 'show p4']] },
        solve: { say: 'Let’s go through it step by step. Build all four pairs, then count the distinct factors: one, two, three, four, six, eight, twelve and twenty-four. That is eight factors, more than two, so 24 is composite.', cues: [['Build all four pairs', 'show p1 p2 p3 p4; hl p1 p2 p3 p4'], ['That is eight factors', 'show FL']] },
        J: { say: 'Let’s put it all together. The factors of 24 are one, two, three, four, six, eight, twelve and twenty-four. More than two factors, so 24 is composite.', text: 'Factors: 1, 2, 3, 4, 6, 8, 12, 24. More than two factors, so **24 is composite**.' } },

      { title: 'Bell Rings',
        problem: 'Three school bells ring at different repeating intervals. One rings every 4 minutes, another every 6 minutes, and another every 8 minutes. Starting together, list the first few times at which the 6-minute bell rings and determine whether 6 has more than two factors.',
        T: { say: 'Here’s another one. Three school bells start ringing together at minute zero. One rings every 4 minutes, another every 6 minutes, and another every 8 minutes. For this task, we follow only the 6-minute bell.',
          stage: S([bell('B4', 4, 'Bell 1 · every 4 minutes'), bell('B6', 6, '{b6|Bell 2 · every 6 minutes}'), bell('B8', 8, 'Bell 3 · every 8 minutes'), B.text('F6', 'Factors of 6: 1, 2, 3, 6 → composite', { cls: 'rule', hidden: true })]),
          cues: [['at minute zero', 'pt B4 0; pt B6 0 "0"; pt B8 0'], ['every 4 minutes', 'pt B4 4; pt B4 8; pt B4 12; pt B4 16; pt B4 20; pt B4 24'], ['every 8 minutes', 'pt B8 8; pt B8 16; pt B8 24'], ['only the 6-minute bell', 'hl b6; dim tB4 tB8']] },
        I: { say: 'Your turn! Complete the first four positive ringing times of the 6-minute bell; then classify 6.',
          input: { type: 'form', parts: [{ key: 'times', type: 'numbers', label: 'Ringing times after the start (minutes)', fields: [{ key: 't1', label: '1st' }, { key: 't2', label: '2nd' }, { key: 't3', label: '3rd' }, { key: 't4', label: '4th' }] }, { key: 'category', type: 'single', label: '6 is…', options: CAT }] },
          accept: { times: { t1: 6, t2: 12, t3: 18, t4: 24 }, category: 'Composite' } },
        W: { say: 'Not quite. Ringing times are multiples of 6. The factor count decides prime or composite.', cues: [['^', 'hl b6']],
          variants: [
            { when: P.fn(a => a.times && a.times.t1 === 0, 'first time is 0'), say: 'Careful! Zero is the shared start, not a ring after it. Ringing times are multiples of 6: the first positive one is 6. The factor count decides prime or composite.' },
            { when: P.fn(a => a.times && [6, 12, 18, 24].some((v, i) => a.times['t' + (i + 1)] !== v), 'a time is not the next multiple of 6'), say: 'Almost! The 6-minute bell rings every 6 minutes, so add 6 each time. Ringing times are multiples of 6. The factor count decides prime or composite.' },
            { when: P.key('category', 'Prime'), say: 'Hmm, not quite. 6 has the factors 1, 2, 3 and 6, which is more than two, so it is not prime. The factor count decides prime or composite.' }
          ] },
        H: { say: 'First, all three bells ring together at minute zero. The 6-minute bell rings again six minutes later, at minute six.', cues: [['at minute zero', 'pt B4 0; pt B6 0 "0"; pt B8 0; hl b6'], ['at minute six', 'pt B6 6 "6"']] },
        solve: { say: 'Let’s go through it step by step. Start at zero, the shared start. Adding six each time gives six, twelve, eighteen and twenty-four minutes. The factors of six are one, two, three and six: more than two, so 6 is composite.', cues: [['the shared start', 'pt B6 0 "0"'], ['gives six, twelve', 'pt B6 6 "6"; pt B6 12 "12"'], ['eighteen and twenty-four', 'pt B6 18 "18"; pt B6 24 "24"'], ['The factors of six', 'show F6']] },
        J: { say: 'Let’s put it all together. From the common start, the 6-minute bell rings at 6, 12, 18 and 24 minutes. Its factors are 1, 2, 3 and 6, so 6 is composite.', text: 'From the common start: 0, 6, 12, 18, 24, … minutes. Factors 1, 2, 3, 6 make **6 composite**.' } },

      { title: 'Number Cards',
        problem: 'A student has three number cards: 1, 7, and 15. She needs to classify each number by examining its factors. Determine which card represents a prime number, which represents a composite number, and which represents neither.',
        T: { say: 'Let’s try one more. A student has three number cards: 1, 7 and 15. She will classify each one by examining its factors. The factors of 1: just 1. The factors of 7: 1 and 7. The factors of 15: 1, 3, 5 and 15.',
          stage: S([B.cards('N', [['n1', '1', 'factors: 1'], ['n7', '7', 'factors: 1, 7'], ['n15', '15', 'factors: 1, 3, 5, 15']], { hideAll: true }), B.cards('K', [['k1', '1 → neither', 'one factor'], ['k7', '7 → prime', 'two factors'], ['k15', '15 → composite', 'four factors']], { hideAll: true, cls: 'small' })]),
          cues: [['The factors of 1:', 'show n1'], ['The factors of 7:', 'show n7'], ['The factors of 15:', 'show n15']] },
        I: { say: 'Your turn! Classify each number.', input: { type: 'map', keys: [1, 7, 15], options: CAT }, accept: { 1: 'Neither', 7: 'Prime', 15: 'Composite' } },
        W: { say: 'Not quite. Count distinct positive factors. One itself is only one distinct factor.', cues: [['Count distinct', 'hl n1 n7 n15']],
          variants: [
            { when: P.key('1', 'Prime'), say: 'Careful! 1 has only one distinct factor, so it cannot be prime. Count distinct positive factors: one itself is only one distinct factor.' },
            { when: P.key('15', 'Prime'), say: 'Almost! 15 has four factors: 1, 3, 5 and 15. Count distinct positive factors; more than two means composite.' },
            { when: P.key('7', 'Composite'), say: 'Hmm, not quite. 7 has exactly two factors, 1 and 7, so it is prime. Count distinct positive factors for each card.' }
          ] },
        H: { say: 'Here’s a tip. First, list the factors of 1: there is only one, the number 1 itself.', cues: [['the factors of 1', 'show n1; hl n1']] },
        solve: { say: 'Let’s go through it step by step. Count one factor for 1, so it is neither. Count two factors for 7, so it is prime. Count four factors for 15, so it is composite.', cues: [['one factor for 1', 'hl n1; show k1'], ['two factors for 7', 'hl n7; show k7'], ['four factors for 15', 'hl n15; show k15']] },
        J: { say: 'Let’s put it all together. 1 is neither prime nor composite. 7 is prime, with factors 1 and 7. 15 is composite, with factors 1, 3, 5 and 15.', text: '1: **neither** · 7: **prime** (1, 7) · 15: **composite** (1, 3, 5, 15)' } }
    ],

    recap: {
      say: 'Great work! Let’s remember what we learned. A factor divides exactly. A multiple is a whole-number product. A prime has exactly two distinct positive factors; a composite has more than two. 1 is neither, and 2 is the only even prime. Next, factors and multiples will help with divisibility rules and prime factorization, and later with greatest common factors and least common multiples.',
      stage: S([
        B.text('W', 'Worked example: {w|12 = 1 × 12 = 2 × 6 = 3 × 4, so its factors are 1, 2, 3, 4, 6, 12: composite.}', { cls: 'def' }),
        B.links('R', [['A factor divides a number exactly.', 'G6-1-01'], ['Factor pairs give every factor.', 'G6-1-02'], ['Prime: exactly two factors. Composite: more than two.', 'G6-1-03'], ['1 is neither; 2 is the only even prime.', 'G6-1-04'], ['Multiples: the number times 0, 1, 2, 3, …', 'G6-1-05'], ['Factors divide; multiples are made from it.', 'G6-1-06']])
      ]),
      cues: [['A factor divides exactly', 'hl R.0 R.1'], ['A multiple is', 'hl R.4'], ['A prime has', 'hl R.2; hl w'], ['1 is neither', 'hl R.3'], ['Next, factors and multiples', 'hl R.5']]
    },

    routeTests: [
      ['G6-1-02-I', [1, 2, 3, 4, 6, 12], 'G6-1-02-C'], ['G6-1-02-I', [12, 6, 4, 3, 2, 1], 'G6-1-02-C'], ['G6-1-02-I', [1, 2, 3, 4, 5, 6, 12], 'G6-1-02-W1'], ['G6-1-02-I', [1, 2, 3], 'G6-1-02-W0'],
      ['G6-1-04-I', { 1: 'Neither', 2: 'Prime' }, 'G6-1-04-C'], ['G6-1-04-I', { 1: 'Prime', 2: 'Prime' }, 'G6-1-04-W1'], ['G6-1-04-I', { 1: 'Neither', 2: 'Composite' }, 'G6-1-04-W0'],
      ['G6-1-06-I', { 2: 'Multiple', 18: 'Factor' }, 'G6-1-06-W1'], ['G6-1-06-I', { 2: 'Factor', 18: 'Factor' }, 'G6-1-06-W0'],
      ['G6-1-A1-I', { factors: [24, 12, 8, 6, 4, 3, 2, 1], category: 'Composite' }, 'G6-1-A1-C'], ['G6-1-A1-I', { factors: [1, 2, 3, 4, 5, 6, 8, 12, 24], category: 'Composite' }, 'G6-1-A1-W'],
      ['G6-1-A2-I', { times: { t1: '6', t2: '12', t3: '18', t4: '24' }, category: 'Composite' }, 'G6-1-A2-C'], ['G6-1-A2-I', { times: { t1: '0', t2: '6', t3: '12', t4: '18' }, category: 'Composite' }, 'G6-1-A2-W'],
      ['G6-1-A3-I', { 1: 'Neither', 7: 'Prime', 15: 'Composite' }, 'G6-1-A3-C'], ['G6-1-A3-I', { 1: 'Prime', 7: 'Prime', 15: 'Composite' }, 'G6-1-A3-W']
    ],
    verify: L => {
      const { factors, isPrime } = L.math;
      return [
        ['factors of 12', L.same(factors(12), [1, 2, 3, 4, 6, 12])],
        ['5 is not a factor of 12 (remainder 2)', 12 % 5 === 2],
        ['5 is prime, 8 and 15 composite', isPrime(5) && factors(8).length === 4 && factors(15).length === 4],
        ['1 has one factor; 2 is the only even prime ≤ 100', factors(1).length === 1 && [...Array(99).keys()].map(k => k + 2).filter(n => n % 2 === 0 && isPrime(n)).join() === '2'],
        ['next multiple of 3 after 9 is 12', 3 * 4 === 12],
        ['2 is a factor and 18 a multiple of 6', 6 % 2 === 0 && 18 % 6 === 0],
        ['factors of 24', L.same(factors(24), [1, 2, 3, 4, 6, 8, 12, 24])],
        ['6-minute bell times', L.same([1, 2, 3, 4].map(k => 6 * k), [6, 12, 18, 24]) && factors(6).length === 4],
        ['cards 1, 7, 15', factors(1).length === 1 && isPrime(7) && !isPrime(15) && factors(15).length > 2]
      ];
    }
  });
})(typeof window !== 'undefined' ? window.Lesson : globalThis.Lesson);
