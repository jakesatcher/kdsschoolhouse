'use strict';

// Mixed practice: one worksheet with a few problems from each chosen skill (Math, Reading and Language).
// Every skill is turned into the same simple item shape so one template can print them all on one sheet with one answer key.
//   item: { n, instruction?, prompt, answer (string, or null when there is nothing to check), layout: 'inline' | 'block' | 'none' }
const math = require('./generators/math');
const { decimals } = require('./generators/decimals');
const numberSense = require('./generators/numberSense');
const { fractionProblems } = require('./generators/fractionProblems');
const wp = require('./generators/wordProblems');
const { phonics, CATEGORIES } = require('./generators/phonics');
const { sightWords, LISTS } = require('./generators/sight');
const { language, TOPICS } = require('./generators/language');

const MAX_SKILLS = 12;
const PER_SKILL = [4, 6, 8, 10];

const show = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : String(n));
const bandOf = (text) => { const [a, b] = String(text).split('-').map(Number); return [a, b || a]; };
const mathItems = (problems) => problems.map((p) => ({
  prompt: `${p.expr ? p.expr : p.operands.map(show).join(` ${p.op} `)} =`, answer: p.answerText, layout: 'inline',
}));

// Place value and rounding on the same sheet: the digit to name is shown in [brackets] so the item reads clearly.
const placeItems = (problems) => problems.map((p) => ({
  instruction: 'The digit in [brackets] is the one to name.',
  prompt: p.kind === 'digit' ? `${p.q} ${p.plain}` : `${p.q} ${p.num[0]}[${p.num[1]}]${p.num[2]}`,
  answer: p.answerText, layout: 'inline',
}));
const roundItems = (problems) => problems.map((p) => ({ prompt: `Round ${p.plain} to the nearest ${p.placeName}.`, answer: p.answerText, layout: 'block' }));

const MATH = [
  { id: 'addition', label: 'Addition', min: 1, max: 5, run: (rng, g, n) => ({ items: mathItems(math.addition(rng, { digits: g <= 2 ? 2 : 3, count: n, addends: 2, regroup: 'any' })) }) },
  { id: 'subtraction', label: 'Subtraction', min: 1, max: 5, run: (rng, g, n) => ({ items: mathItems(math.subtraction(rng, { digits: g <= 2 ? 2 : 3, count: n, regroup: 'any' })) }) },
  { id: 'multiplication-facts', label: 'Multiplication facts', min: 2, max: 5, run: (rng, g, n) => ({ items: mathItems(math.multiplication(rng, { mode: 'facts', factor: 'all', range: g <= 3 ? '10' : '12', special: true, count: n })) }) },
  { id: 'division-facts', label: 'Division facts', min: 3, max: 5, run: (rng, g, n) => ({ items: mathItems(math.division(rng, { mode: 'facts', divisor: 'all', range: g <= 3 ? '10' : '12', special: true, count: n })) }) },
  { id: 'fractions', label: 'Adding fractions', min: 3, max: 5, run: (rng, g, n) => ({ items: mathItems(fractionProblems(rng, { op: 'add', den: 'unlike', form: 'proper', maxDen: 8, count: n })) }) },
  { id: 'decimals', label: 'Adding decimals', min: 4, max: 5, run: (rng, g, n) => ({ items: mathItems(decimals(rng, { op: 'add', places: '2', digits: 2, second: 'whole', addends: 2, count: n })) }) },
  { id: 'place-value', label: 'Place value', min: 4, max: 5, run: (rng, g, n) => ({ items: placeItems(numberSense.placeValue(rng, { grade: g >= 5 ? 5 : 4, digits: 6, numbers: 'whole', decimals: 'mixed', kind: 'mixed', count: n })) }) },
  { id: 'rounding', label: 'Rounding', min: 4, max: 5, run: (rng, g, n) => ({ items: roundItems(numberSense.rounding(rng, { grade: g >= 5 ? 5 : 4, digits: 6, numbers: 'whole', decimals: 'mixed', place: 'mixed', count: n })) }) },
  {
    id: 'word-problems', label: 'Word problems', min: 1, max: 5,
    run: (rng, g, n) => {
      const r = wp.wordProblems(rng, { grade: g, level: 'mixed', op: 'mixed', kind: 'whole', steps: 'mixed', count: n });
      if (r.error) return { error: r.error };
      return { items: r.problems.map((p) => ({ prompt: p.text, answer: p.answerText, layout: 'block' })) };
    },
  },
];

// Reading: phonics categories and sight-word lists. Their grade bands follow the forms' own guidance.
const READING_BANDS = { 'pre-primer': [1, 1], primer: [1, 2], first: [1, 2], second: [2, 3], third: [3, 4] };
const PHONICS = CATEGORIES.map((c) => {
  const [min, max] = bandOf(c.grades);
  return {
    id: `phonics-${c.id}`, label: `Phonics: ${c.name.split(' (')[0]}`, min, max,
    run: (rng, g, n) => ({ items: phonics(rng, { category: c.id, subtype: 'all', count: n, mix: 'mixed' }).words.map((w) => ({ prompt: w.word, answer: w.nonsense ? 'silly word' : 'real word', layout: 'none' })) }),
  };
});
const SIGHT = LISTS.filter((l) => READING_BANDS[l.id]).map((l) => {
  const [min, max] = READING_BANDS[l.id];
  return {
    id: `sight-${l.id}`, label: `Sight words: ${l.name}`, min, max,
    run: (rng, g, n) => ({ items: sightWords(rng, { list: l.id, count: String(n), order: 'random' }).words.map((w) => ({ prompt: w, answer: null, layout: 'none' })) }),
  };
});

const LANGUAGE = TOPICS.map((t) => ({
  id: `language-${t.id}`, label: t.name, min: t.min, max: t.max, note: t.note,
  run: (rng, g, n) => {
    const r = language(rng, { topic: t.id, grade: g, count: n });
    return { items: r.items.map((it) => ({ instruction: it.instruction, prompt: it.prompt, answer: it.answer, layout: it.block ? 'stack' : 'inline' })) };
  },
}));

const GROUPS = [
  { id: 'math', name: 'Math', skills: MATH.map((s) => ({ ...s, group: 'math' })) },
  { id: 'reading', name: 'Reading', skills: [...PHONICS, ...SIGHT].map((s) => ({ ...s, group: 'reading' })) },
  { id: 'language', name: 'Language (grammar and sentences)', skills: LANGUAGE.map((s) => ({ ...s, group: 'language' })) },
];
const ALL = GROUPS.flatMap((g) => g.skills);
const byId = new Map(ALL.map((s) => [s.id, s]));

// Keeps known, unique skill ids in the order chosen, up to MAX_SKILLS. Unknown ids are dropped.
function parseSkills(raw) {
  const list = [].concat(raw || []).map(String);
  const ids = [...new Set(list)].filter((id) => byId.has(id));
  return { ids: ids.slice(0, MAX_SKILLS), dropped: ids.length > MAX_SKILLS ? ids.length - MAX_SKILLS : 0 };
}

// Every skill can be chosen. A skill whose band does not include the grade is written at the nearest level in its band,
// and the section says so. Nothing is dropped, so the teacher never has to hunt for an option.
function build(rng, { skills, grade, per }) {
  const sections = []; const skipped = [];
  for (const id of skills) {
    const s = byId.get(id);
    if (!s) continue;
    const level = Math.min(Math.max(grade, s.min), s.max);
    const r = s.run(rng, level, per);
    if (r.error) { skipped.push({ label: s.label, reason: r.error }); continue; }
    const note = [s.note, level !== grade ? `Written at grade ${level} level (this skill is for grades ${s.min === s.max ? s.min : `${s.min} to ${s.max}`}).` : ''].filter(Boolean).join(' ');
    sections.push({ id, label: s.label, note, items: r.items.map((it, i) => ({ ...it, n: i + 1 })) });
  }
  return { sections, skipped };
}

module.exports = { build, parseSkills, GROUPS, MAX_SKILLS, PER_SKILL, byId };
