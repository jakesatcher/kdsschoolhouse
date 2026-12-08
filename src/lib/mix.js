'use strict';

// Mixed practice: one worksheet with problems from each chosen skill (Math, Reading and Language), on two sides of one letter sheet.
// Every skill is turned into the same simple item shape so one template prints them all with one answer key.
//   item: { n, instruction?, prompt, promptHtml?, answer (string, or null when there is nothing to check),
//           answerHtml?, svg?, layout: 'inline' | 'block' | 'stack' | 'none' | 'clock' }
// promptHtml, answerHtml and svg are built only by the generators from numbers, never from user input.
const math = require('./generators/math');
const { decimals } = require('./generators/decimals');
const numberSense = require('./generators/numberSense');
const { fractionProblems } = require('./generators/fractionProblems');
const wp = require('./generators/wordProblems');
const { phonics, CATEGORIES } = require('./generators/phonics');
const { sightWords, LISTS } = require('./generators/sight');
const { language, createRecord, TOPICS, LEVEL_IDS, parseLevels } = require('./generators/language');
const { PAGES, chooseOptions, runSkill } = require('./mathPages');

const MAX_SKILLS = 12;
const PER_SKILL = 5; // every chosen skill gets five problems; the sheet steps down only if five will not fit on two sides
const MIX_GRADE = 4; // grade used for the word problems, place value and rounding on a mixed sheet (there is no grade choice here)

const show = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : String(n));
const digitsOf = (id) => Number(id.split('-')[1]);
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

// Long division with a one-digit or two-digit divisor (the exact quotient, or with a remainder), without the x0 and x1 facts
function longDivProblems(rng, dd, vd, count) {
  const out = [];
  while (out.length < count) {
    const p = math.longDivision(rng, dd, vd, rng() < 0.5, false);
    if (p) out.push({ op: '÷', operands: [p.dividend, p.d], answerText: p.r ? `${math.fmt(p.q)} R ${p.r}` : math.fmt(p.q) });
  }
  return out;
}

const ADD_SUB = [2, 3, 4, 5, 6, 7].map((d) => ({ id: `add-${d}`, label: `${d}-digit` }));
const SUB_OPTS = [2, 3, 4, 5, 6, 7].map((d) => ({ id: `sub-${d}`, label: `${d}-digit` }));

// Math skills. `options` are the checkboxes for sizes or types; make(rng, optionId, count) returns items.
const MATH = [
  {
    id: 'addition', label: 'Addition', options: ADD_SUB,
    make: (rng, opt, n) => mathItems(math.addition(rng, { digits: digitsOf(opt), count: n, addends: 2, regroup: 'any' })),
  },
  {
    id: 'subtraction', label: 'Subtraction', options: SUB_OPTS,
    make: (rng, opt, n) => mathItems(math.subtraction(rng, { digits: digitsOf(opt), count: n, regroup: 'any' })),
  },
  {
    id: 'multiplication', label: 'Multiplication',
    options: [
      { id: 'mul-facts', label: 'Facts (1-digit × 1-digit)' },
      { id: 'mul-2', label: '2-digit × 1-digit' },
      { id: 'mul-3', label: '3-digit × 1-digit' },
      { id: 'mul-4', label: '4-digit × 1-digit' },
    ],
    make: (rng, opt, n) => (opt === 'mul-facts'
      ? mathItems(math.multiplication(rng, { mode: 'facts', factor: 'all', range: '12', special: true, count: n }))
      : mathItems(math.multiplication(rng, { mode: 'multi', top: String(digitsOf(opt)), bottom: '1', special: false, count: n }))),
  },
  {
    id: 'division', label: 'Division',
    options: [
      { id: 'div-facts', label: 'Facts (1-digit ÷ 1-digit)' },
      { id: 'div-2', label: '2-digit ÷ 1-digit' },
      { id: 'div-3', label: '3-digit ÷ 1-digit' },
      { id: 'div-4', label: '4-digit ÷ 1-digit' },
      { id: 'div-42', label: '4-digit ÷ 2-digit' },
    ],
    make: (rng, opt, n) => {
      if (opt === 'div-facts') return mathItems(math.division(rng, { mode: 'facts', divisor: 'all', range: '12', special: false, count: n }));
      const [dd, vd] = opt === 'div-42' ? [4, 2] : [digitsOf(opt), 1];
      return mathItems(longDivProblems(rng, dd, vd, n));
    },
  },
  { id: 'fractions', label: 'Adding fractions', make: (rng, _o, n) => mathItems(fractionProblems(rng, { op: 'add', den: 'unlike', form: 'proper', maxDen: 8, count: n })) },
  { id: 'decimals', label: 'Adding decimals', make: (rng, _o, n) => mathItems(decimals(rng, { op: 'add', places: '2', digits: 2, second: 'whole', addends: 2, count: n })) },
  { id: 'place-value', label: 'Place value', make: (rng, _o, n) => placeItems(numberSense.placeValue(rng, { grade: MIX_GRADE, digits: 6, numbers: 'whole', decimals: 'mixed', kind: 'mixed', count: n })) },
  { id: 'rounding', label: 'Rounding', make: (rng, _o, n) => roundItems(numberSense.rounding(rng, { grade: MIX_GRADE, digits: 6, numbers: 'whole', decimals: 'mixed', place: 'mixed', count: n })) },
  {
    id: 'word-problems', label: 'Word problems',
    make: (rng, _o, n) => {
      const r = wp.wordProblems(rng, { grade: MIX_GRADE, level: 'mixed', op: 'mixed', kind: 'whole', steps: 'mixed', count: n });
      return r.error ? [] : r.problems.map((p) => ({ prompt: p.text, answer: p.answerText, layout: 'block' }));
    },
  },
  // the newer math pages: powers of 10, telling time, money and measurement
  ...PAGES.map((p) => ({ id: p.id, label: p.label, options: p.options, make: p.make })),
];

// Reading: phonics categories (real words only, so no nonsense words on a mixed sheet) and sight-word lists
const READING_BANDS = { 'pre-primer': true, primer: true, first: true, second: true, third: true };
const PHONICS = CATEGORIES.map((c) => ({
  id: `phonics-${c.id}`, label: `Phonics: ${c.name.split(' (')[0]}`,
  make: (rng, _o, n) => phonics(rng, { category: c.id, subtype: 'all', count: n, mix: 'real' }).words.map((w) => ({ prompt: w.word, answer: null, layout: 'none' })),
}));
const SIGHT = LISTS.filter((l) => READING_BANDS[l.id]).map((l) => ({
  id: `sight-${l.id}`, label: `Sight words: ${l.name}`,
  make: (rng, _o, n) => sightWords(rng, { list: l.id, count: String(n), order: 'random' }).words.map((w) => ({ prompt: w, answer: null, layout: 'none' })),
}));

// Language: each topic, written at the levels chosen on the form (ctx.levels)
const LANGUAGE = TOPICS.map((t) => ({
  id: `language-${t.id}`, label: t.name, note: t.note,
  make: (rng, _o, n, ctx) => {
    const r = language(rng, { topic: t.id, levels: ctx.levels || LEVEL_IDS, count: n, record: ctx.record });
    return r.items.map((it) => ({ instruction: it.instruction, prompt: it.prompt, answer: it.answer, layout: it.block ? 'stack' : 'inline' }));
  },
}));

const GROUPS = [
  { id: 'math', name: 'Math', skills: MATH.map((s) => ({ ...s, group: 'math' })) },
  { id: 'reading', name: 'Reading', skills: [...PHONICS, ...SIGHT].map((s) => ({ ...s, group: 'reading' })) },
  { id: 'language', name: 'Language (grammar and sentences)', skills: LANGUAGE.map((s) => ({ ...s, group: 'language' })) },
];
const ALL = GROUPS.flatMap((g) => g.skills);
const byId = new Map(ALL.map((s) => [s.id, s]));
// every size or type checkbox, keyed by its own id
const OPTION_IDS = new Set(ALL.flatMap((s) => (s.options || []).map((o) => o.id)));

// Keeps known, unique skill ids in the order chosen, up to MAX_SKILLS. Unknown ids are dropped.
function parseSkills(raw) {
  const list = [].concat(raw || []).map(String);
  const ids = [...new Set(list)].filter((id) => byId.has(id));
  return { ids: ids.slice(0, MAX_SKILLS), dropped: ids.length > MAX_SKILLS ? ids.length - MAX_SKILLS : 0 };
}
// Size and type options that were chosen (unknown ids dropped; each skill uses only its own options)
function parseOptions(raw) {
  return [...new Set([].concat(raw || []).map(String))].filter((id) => OPTION_IDS.has(id));
}

// Page planning for one letter sheet, front and back. Heights are in inches and deliberately a little generous:
// 13pt prompts in two columns (about 36 characters a line), 12pt instructions, and a fixed answer line.
// PAGE_CAP is the item height each page can take (about 85% of the printable height, after its header).
const PAGE_CAP = [16.0, 17.4]; // front (with the title block), back (with a short running head). Item heights above run about 25% high; measured on print renders, with room for a column break.
const linesOf = (text, perLine) => Math.max(1, Math.ceil(String(text || '').length / perLine));
function itemHeight(it) {
  let h = 0.13; // space after each item
  if (it.instruction) h += linesOf(it.instruction, 34) * 0.24;
  const text = it.layout === 'inline' ? `${it.prompt} ______` : it.prompt;
  h += linesOf(text, 32) * 0.27;
  if (it.layout === 'stack' || it.layout === 'block') h += 0.4;
  if (it.layout === 'clock') h += 1.9; // the clock face, then the answer line
  return h;
}
// A heading wraps on print (14pt, about 24 characters a line in a column) and so does the note (about 38 characters a line)
const sectionHeadHeight = (sec) => 0.3 + linesOf(sec.label, 24) * 0.27 + (sec.note ? linesOf(sec.note, 38) * 0.24 : 0);

// Packs sections into at most PAGE_CAP.length pages. A section may run onto the back; its heading then repeats as "(continued)".
// Returns null when the content does not fit on two sides.
function paginate(sections) {
  const pages = [[]]; let pi = 0; let used = 0;
  const cap = () => PAGE_CAP[pi];
  const turn = () => { if (pi + 1 >= PAGE_CAP.length) return false; pi += 1; pages.push([]); used = 0; return true; };
  for (const sec of sections) {
    if (!sec.items.length) continue;
    const need = sectionHeadHeight(sec) + itemHeight(sec.items[0]);
    if (used + need > cap() && !turn()) return null;
    used += sectionHeadHeight(sec);
    let cur = { id: sec.id, label: sec.label, note: sec.note, items: [] };
    pages[pi].push(cur);
    for (const it of sec.items) {
      const h = itemHeight(it);
      if (used + h > cap()) {
        if (!turn()) return null;
        used += 0.55;
        cur = { id: sec.id, label: `${sec.label} (continued)`, note: '', items: [] };
        pages[pi].push(cur);
      }
      used += h;
      cur.items.push(it);
    }
  }
  return pages;
}

// Builds one section per chosen skill. A skill with options is labelled with the options it uses.
function buildSections(rng, { skills, opts, levels, n }) {
  const sections = []; const skipped = [];
  // one record for the whole sheet, so no sentence repeats between two language skills
  const record = createRecord();
  for (const id of skills) {
    const s = byId.get(id);
    if (!s) continue;
    const optIds = s.options ? chooseOptions(s.options, opts) : [null];
    const items = runSkill(rng, s, optIds, n, { levels, record });
    if (!items.length) { skipped.push({ label: s.label, reason: 'no problems could be written' }); continue; }
    // the heading is the skill; the sizes or types chosen go in the note under it
    const optText = s.options ? s.options.filter((o) => optIds.includes(o.id)).map((o) => o.label).join(', ') : '';
    const note = [optText ? `Chosen: ${optText}.` : '', s.note || ''].filter(Boolean).join(' ');
    sections.push({ id, label: s.label, note, items: items.map((it, i) => ({ ...it, n: i + 1 })) });
  }
  return { sections, skipped };
}

// Five problems per skill. If that will not fit on two sides, the count steps down (never below 2) and `reduced` is set.
function build(rng, { skills, opts = [], levels = LEVEL_IDS, per = PER_SKILL }) {
  const chosenLevels = parseLevels(levels);
  for (let p = per; p >= 2; p--) {
    const { sections, skipped } = buildSections(rng, { skills, opts, levels: chosenLevels, n: p });
    if (!sections.length) return { sections, pages: [], skipped, per: p, reduced: false, levels: chosenLevels, error: null };
    const pages = paginate(sections);
    if (pages) return { sections, pages, skipped, per: p, reduced: p < per, levels: chosenLevels, error: null };
  }
  return { sections: [], pages: [], skipped: [], per, reduced: false, levels: chosenLevels, error: 'Too many skills for two sides of one sheet. Choose fewer skills, or fewer sizes and types.' };
}

module.exports = { build, buildSections, paginate, itemHeight, sectionHeadHeight, parseSkills, parseOptions, GROUPS, MAX_SKILLS, PER_SKILL, byId, ALL };
