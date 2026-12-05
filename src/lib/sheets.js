'use strict';

// Builds worksheet data from a path + query. Used by the live routes, by Favorites / Print Later (which re-build a
// saved sheet from its URL), and by batch printing. Every parameter is whitelisted or range-checked here.
const querystring = require('querystring');
const { oneOf, intIn, flag, str } = require('./params');
const { makeRng } = require('./generators/rng');
const math = require('./generators/math');
const { decimals } = require('./generators/decimals');
const numberSense = require('./generators/numberSense');
const { fractionProblems } = require('./generators/fractionProblems');
const spiral = require('./generators/spiral');
const wp = require('./generators/wordProblems');
const { phonics } = require('./generators/phonics');
const { sightWords } = require('./generators/sight');
const { writing, TYPES: WRITING_TYPES } = require('./generators/writing');
const { language, levelName } = require('./generators/language');
const mix = require('./mix');
const mathPages = require('./mathPages');

const MATH_TYPES = { addition: 'Addition', subtraction: 'Subtraction', multiplication: 'Multiplication', division: 'Division', 'fast-facts-multiplication': 'Fast Facts: Multiplication', 'fast-facts-division': 'Fast Facts: Division', decimals: 'Decimals', fractions: 'Fractions', 'place-value': 'Place Value', rounding: 'Rounding', 'spiral-review': 'Spiral Review', 'word-problems': 'Word Problems' };

const WORKSHEET_RE = [
  /^\/math\/(addition|subtraction|multiplication|division|fast-facts-multiplication|fast-facts-division|decimals|fractions|place-value|rounding|spiral-review|word-problems|powers-of-ten|telling-time|money|measurement)\/worksheet$/,
  /^\/reading\/phonics\/worksheet$/,
  /^\/reading\/sight-words\/worksheet$/,
  /^\/writing\/worksheet$/,
  /^\/language\/worksheet$/,
  /^\/mix\/worksheet$/,
];
const isSheetPath = (p) => WORKSHEET_RE.some((re) => re.test(p));

const validSeed = (q) => intIn(q.seed, 1, 2147483647, 0);
const newSeed = () => Math.floor(Math.random() * 2147483646) + 1;

// Print layout: vertical sheets are 5 columns x 5 rows (25 problems per page), horizontal sheets 3 columns x 5 rows
// (15 per page). Longer sheets continue on more pages. These must match the grid rules in public/css/app.css.
const PER_PAGE = { vertical: 25, horizontal: 15 };
// Multiplication and division facts print larger: vertical sheets are 4 columns x 5 rows (20 per page), horizontal 3 x 5 (15).
// Longer sheets continue on the back (two sides of one sheet of paper).
const FACTS_PER_PAGE = { vertical: 20, horizontal: 15 };
// Font size (Regular, Larger, Largest): bigger type means fewer problems per page, so every page stays evenly filled.
// `per` = problems per page; `cls` = grid classes in public/css/app.css (columns, rows, type size).
const SIZES = ['regular', 'larger', 'largest'];
const GRID = {
  vertical: { regular: { per: 25 }, larger: { per: 16, cls: 'cols-4 rows-4 fs-24' }, largest: { per: 9, cls: 'cols-3 rows-3 fs-30' } },
  horizontal: { regular: { per: 15 }, larger: { per: 10, cls: 'cols-2 rows-5 fs-24' }, largest: { per: 6, cls: 'cols-2 rows-3 fs-30' } },
};
const FACTS_GRID = {
  vertical: { regular: { per: 20 }, larger: { per: 12, cls: 'cols-3 rows-4 fs-30' }, largest: { per: 8, cls: 'cols-2 rows-4 fs-38' } },
  horizontal: { regular: { per: 15 }, larger: { per: 10, cls: 'cols-2 rows-5 fs-30' }, largest: { per: 8, cls: 'cols-2 rows-4 fs-38' } },
};
const gridOf = (layout, size, facts = false) => { const g = (facts ? FACTS_GRID : GRID)[layout][size] || (facts ? FACTS_GRID : GRID)[layout].regular; return { perPage: g.per, gridClass: g.cls || '' }; };
// numbered-question sheets (place value, rounding): problems per page by size
const NUM_PER = { ask: { regular: 12, larger: 8, largest: 6 }, round: { regular: 12, larger: 8, largest: 6 }, list: { regular: 20, larger: 12, largest: 8 } };
const FAST_PER_PAGE = 50; // Fast Facts sheets: 5 columns x 10 rows
const digitLabel = (v, mixedText) => (v === 'mixed' ? `${mixedText}-digit` : `${v}-digit`);

function build(pathname, q) {
  const seed = validSeed(q) || newSeed();
  const rng = makeRng(seed);
  let m;

  // The newer math pages (powers of 10, telling time, money, measurement): sizes or types as checkboxes, one list of problems
  if ((m = /^\/math\/([a-z-]+)\/worksheet$/.exec(pathname)) && mathPages.pageById.has(m[1])) {
    const page = mathPages.pageById.get(m[1]);
    const chosen = mathPages.chooseOptions(page.options, q.opt);
    const count = intIn(q.count, 5, 50, 20);
    const items = mathPages.runSkill(rng, { make: page.make }, chosen, count).map((it, i) => ({ ...it, n: i + 1 }));
    const subtitle = `${page.label}: ${page.options.filter((o) => chosen.includes(o.id)).map((o) => o.label).join(', ')}`;
    const meta = { subject: 'math', kind: m[1], title: `${page.title} Worksheet`, formPath: `/math/${m[1]}`, seed };
    return { ...meta, subtitle, partial: 'items', locals: { title: meta.title, seed, subtitle, sections: [{ id: page.id, label: page.title, note: '', items }], skipped: [], includeKey: flag(q.key, true) } };
  }

  if ((m = /^\/math\/([a-z-]+)\/worksheet$/.exec(pathname)) && MATH_TYPES[m[1]]) {
    const type = m[1];
    const grade = intIn(q.grade, 1, 5, 3);
    const meta = { subject: 'math', kind: type, title: /^fast-facts/.test(type) ? 'Fast Facts Worksheet' : `${MATH_TYPES[type]} Worksheet`, formPath: `/math/${type}`, seed };
    const base = { title: meta.title, seed, includeKey: flag(q.key, true), layout: oneOf(q.layout, ['vertical', 'horizontal'], 'vertical'), size: oneOf(q.size, SIZES, 'regular') };
    if (type === 'addition' || type === 'subtraction') {
      const digits = intIn(q.digits, 2, 7, 2);
      const count = intIn(q.count, 5, 50, 20);
      const regroup = oneOf(q.regroup, ['always', 'any'], 'always');
      const problems = type === 'addition'
        ? math.addition(rng, { digits, count, addends: intIn(q.addends, 2, 3, 2), regroup })
        : math.subtraction(rng, { digits, count, regroup });
      const subtitle = `${digits}-digit ${type}${regroup === 'any' ? '' : ' with regrouping'}`;
      return { ...meta, subtitle, partial: 'math', locals: { ...base, subtitle, digits, problems, ...gridOf(base.layout, base.size) } };
    }
    if (type === 'fast-facts-multiplication' || type === 'fast-facts-division') {
      // Fast Facts: 50 timed-drill problems per page, 0-10 or 0-12 facts, one or more pages
      const mult = type === 'fast-facts-multiplication';
      const range = oneOf(q.range, ['10', '12'], '10');
      const other = oneOf(q.factor, ['all', ...Array.from({ length: 13 }, (_, i) => String(i))], 'all');
      const special = flag(q.special, true);
      const pages = intIn(q.pages, 1, 3, 1);
      const count = FAST_PER_PAGE * pages;
      const layout = q.layout === undefined ? 'horizontal' : base.layout; // across is the usual drill layout
      let problems; let subtitle;
      if (mult) {
        problems = math.multiplication(rng, { mode: 'facts', factor: other, range, special, count });
        subtitle = `Multiplication fast facts 0-${range}${other === 'all' ? '' : `: ${other}s`}${special ? '' : ' (no ×0 or ×1)'}`;
      } else {
        const divisor = other === '0' ? 'all' : other; // never divide by zero
        problems = math.division(rng, { mode: 'facts', divisor, range, special, count });
        subtitle = `Division fast facts 0-${range}${divisor === 'all' ? '' : `: divide by ${divisor}`}${special ? '' : ' (no ÷1 or ÷10)'}`;
      }
      return { ...meta, subtitle, partial: 'math', locals: { ...base, layout, subtitle, digits: 2, problems, facts: true, perPage: FAST_PER_PAGE, gridClass: 'fast' } };
    }
    if (type === 'multiplication') {
      const mode = oneOf(q.mode, ['facts', 'multi', 'mixed'], 'facts');
      const factor = oneOf(q.factor, ['all', ...Array.from({ length: 13 }, (_, i) => i)], 'all');
      const top = oneOf(q.top, ['1', '2', '3', '4', 'mixed'], '2');
      const bottom = oneOf(q.bottom, ['1', '2', 'mixed'], '1');
      const special = flag(q.special, true);
      const range = q.range === undefined ? null : oneOf(q.range, ['10', '12'], '10'); // links saved before the range choice keep their old mix
      const problems = math.multiplication(rng, { mode, factor, top, bottom, special, range, count: intIn(q.count, 5, 60, 30) });
      const subtitle = (mode === 'multi' ? `Multiplication: ${digitLabel(top, '1 to 4')} number × ${digitLabel(bottom, '1 to 2')} number`
        : mode === 'mixed' ? 'Mixed multiplication' : factor === 'all' ? `Multiplication facts 0-${range || 12} (mixed)` : `Multiplication facts: ${factor}s${range ? ` (0-${range})` : ''}`) + (special ? '' : ' (no ×0 or ×1)');
      return { ...meta, subtitle, partial: 'math', locals: { ...base, subtitle, digits: mode === 'facts' ? 2 : 3, problems, facts: mode === 'facts', ...gridOf(base.layout, base.size, mode === 'facts') } };
    }
    if (type === 'division') {
      const mode = oneOf(q.mode, ['facts', 'multi', 'mixed'], 'facts');
      const divisor = oneOf(q.divisor, ['all', ...Array.from({ length: 12 }, (_, i) => i + 1)], 'all');
      const dividend = oneOf(q.dividend, ['2', '3', '4', 'mixed'], '3');
      const vdigits = oneOf(q.vdigits, ['1', '2', 'mixed'], '1');
      const remainders = oneOf(q.remainders, ['none', 'with', 'mixed'], 'mixed');
      const special = flag(q.special, true);
      const range = q.range === undefined ? null : oneOf(q.range, ['10', '12'], '10');
      const problems = math.division(rng, { mode, divisor, dividend, vdigits, remainders, special, range, count: intIn(q.count, 5, 60, 30) });
      const remText = { none: 'no remainders', with: 'with remainders', mixed: 'with and without remainders' }[remainders];
      const subtitle = (mode === 'multi' ? `Division: ${digitLabel(dividend, '2 to 4')} dividend ÷ ${digitLabel(vdigits, '1 to 2')} divisor, ${remText}`
        : mode === 'mixed' ? 'Mixed division (with remainders)' : divisor === 'all' ? `Division facts 0-${range || 12} (mixed)` : `Division facts: divide by ${divisor}${range ? ` (0-${range})` : ''}`) + (special ? '' : ' (no ÷1 or ÷10)');
      return { ...meta, subtitle, partial: 'math', locals: { ...base, subtitle, digits: mode === 'facts' ? 2 : 4, problems, facts: mode === 'facts', ...gridOf(base.layout, base.size, mode === 'facts') } };
    }
    if (type === 'place-value' || type === 'rounding') {
      const nsGrade = oneOf(q.grade, ['4', '5'], '4') === '5' ? 5 : 4;
      const digits = Number(oneOf(q.digits, ['5', '6', '7'], '7'));
      const numbers = nsGrade === 5 ? oneOf(q.numbers, ['whole', 'decimal', 'mixed'], 'mixed') : 'whole';
      const decimalsOpt = oneOf(q.dec, ['1', '2', '3', 'mixed'], 'mixed');
      const size = `up to the ${numberSense.WHOLE_PLACES[digits - 1]} place`;
      const scopeText = nsGrade === 5 ? `${numbers === 'decimal' ? 'decimals' : numbers === 'whole' ? 'whole numbers' : 'whole numbers and decimals'}` : 'whole numbers';
      if (type === 'place-value') {
        const kind = oneOf(q.kind, ['mixed', 'place', 'value', 'digit'], 'mixed');
        const problems = numberSense.placeValue(rng, { grade: nsGrade, digits, numbers, decimals: decimalsOpt, kind, count: intIn(q.count, 6, 30, 12) });
        const subtitle = `Grade ${nsGrade} place value: ${scopeText}, ${size}${numbers !== 'whole' && nsGrade === 5 ? ' (decimals to the thousandths)' : ''}`;
        return { ...meta, subtitle, partial: 'numsheet', locals: { ...base, subtitle, problems, style: 'ask', heading: '', perPage: NUM_PER.ask[base.size] } };
      }
      const place = oneOf(q.place, ['mixed', ...numberSense.ROUND_ORDER.map(String)], 'mixed');
      const bad = numberSense.validRoundPlace(nsGrade, digits, place);
      if (bad) return { ...meta, error: bad };
      const problems = numberSense.rounding(rng, { grade: nsGrade, digits, numbers, decimals: decimalsOpt, place, count: intIn(q.count, 6, 30, 12) });
      const listStyle = place !== 'mixed';
      const subtitle = `Grade ${nsGrade} rounding: ${listStyle ? `to the nearest ${numberSense.ROUND_NAMES[place]}` : 'mixed places'}, ${listStyle && Number(place) <= 0 ? 'decimals to the thousandths' : `${scopeText}, ${size}`}`;
      return { ...meta, subtitle, partial: 'numsheet', locals: { ...base, subtitle, problems, style: listStyle ? 'list' : 'round', heading: listStyle ? `Round each number to the nearest ${numberSense.ROUND_NAMES[place]}.` : '', perPage: NUM_PER[listStyle ? 'list' : 'round'][base.size] } };
    }
    if (type === 'spiral-review') {
      const grade = oneOf(q.grade, ['3', '4', '5'], '5');
      const numbers = spiral.testNumbers(Number(grade));
      // `practice` is the current name; older saved links used `test`
      const test = intIn(q.practice !== undefined ? q.practice : q.test, numbers[0] || 1, numbers[numbers.length - 1] || 1, numbers[0] || 1);
      const copies = intIn(q.pages, 1, 5, 1);
      if (!numbers.includes(test)) return { ...meta, error: `Grade ${grade} Practice ${test} is not available yet.` };
      const pages = Array.from({ length: copies }, () => spiral.buildTest(rng, { grade: Number(grade), test }));
      const subtitle = `Spiral Review: Grade ${grade}, Practice ${test}`;
      return { ...meta, subtitle, partial: 'spiral', locals: { title: meta.title, subtitle, seed, pages, includeKey: base.includeKey } };
    }
    if (type === 'decimals') {
      const op = oneOf(q.op, ['add', 'sub', 'mul', 'div'], 'add');
      const places = oneOf(q.places, ['1', '2', '3', 'mixed'], '2');
      const second = oneOf(q.second, ['whole', 'decimal', 'mixed'], 'whole');
      const digits = intIn(q.digits, 1, 4, op === 'add' || op === 'sub' ? 2 : 1);
      const problems = decimals(rng, { op, places, digits, second, addends: intIn(q.addends, 2, 3, 2), count: intIn(q.count, 5, 50, 20) });
      const placeText = { 1: 'tenths', 2: 'hundredths', 3: 'thousandths', mixed: 'tenths to thousandths' }[places];
      const verb = { add: 'addition', sub: 'subtraction', mul: 'multiplication', div: 'division' }[op];
      const subtitle = `Decimal ${verb} (${placeText})`;
      return { ...meta, subtitle, partial: 'math', locals: { ...base, subtitle, digits: digits + 4, problems, ...gridOf(base.layout, base.size) } };
    }
    if (type === 'fractions') {
      const op = oneOf(q.op, ['add', 'sub', 'mul', 'div'], 'add');
      const den = oneOf(q.den, ['like', 'unlike', 'mixed'], 'unlike');
      const form = oneOf(q.form, ['proper', 'mixed', 'mix'], 'proper');
      // multiplying and dividing fractions are written across the page; adding and subtracting can be stacked
      const layout = op === 'add' || op === 'sub' ? base.layout : 'horizontal';
      const problems = fractionProblems(rng, { op, den, form, maxDen: intIn(q.maxden, 4, 20, 8), count: intIn(q.count, 5, 50, 20) });
      const verb = { add: 'addition', sub: 'subtraction', mul: 'multiplication', div: 'division' }[op];
      const subtitle = `Fraction ${verb} (${{ like: 'like denominators', unlike: 'unlike denominators', mixed: 'like and unlike denominators' }[den]}${form === 'mixed' ? ', mixed numbers' : form === 'mix' ? ', fractions and mixed numbers' : ''})`;
      return { ...meta, subtitle, partial: 'math', locals: { ...base, layout, subtitle, digits: 3, problems, ...gridOf(layout, base.size) } };
    }
    const level = oneOf(q.level, wp.LEVELS, 'mixed');
    const result = wp.wordProblems(rng, { grade, level, op: oneOf(q.op, wp.OPS, 'mixed'), kind: oneOf(q.kind, wp.KINDS, 'whole'), steps: oneOf(q.steps, wp.STEPS, 'mixed'), count: intIn(q.count, 3, 20, 10) });
    if (result.error) return { ...meta, error: result.error };
    const subtitle = `Grade ${grade} word problems${level === 'challenge' ? ' (challenge)' : ''}`;
    return { ...meta, subtitle, partial: 'words', locals: { ...base, subtitle, problems: result.problems } };
  }

  if (pathname === '/reading/phonics/worksheet') {
    // New forms send category + subtype; older saved links send type=category/subtype.
    const legacy = str(q.type).split('/');
    const category = str(q.category) || legacy[0];
    const sub = str(q.category) ? str(q.subtype) : legacy[1];
    const result = phonics(rng, { category, subtype: sub || 'all', count: 20, mix: oneOf(q.mix, ['mixed', 'real', 'nonsense'], 'mixed') });
    const meta = { subject: 'reading', kind: 'phonics', title: 'Phonics Worksheet', formPath: '/reading/phonics', seed };
    if (result.error) return { ...meta, error: result.error };
    const subtitle = result.category.name + (result.subtypeName !== 'All' ? ` — ${result.subtypeName}` : '');
    return { ...meta, subtitle, partial: 'phonics', locals: { title: meta.title, seed, subtitle, result, format: oneOf(q.format, ['list', 'write'], 'list'), markNonsense: flag(q.mark, true), includeKey: flag(q.key, true) } };
  }

  if (pathname === '/reading/sight-words/worksheet') {
    const result = sightWords(rng, { list: str(q.list), count: oneOf(q.count, ['all', '10', '20', '30'], 'all'), order: oneOf(q.order, ['alphabetical', 'random'], 'alphabetical') });
    const meta = { subject: 'reading', kind: 'sight-words', title: 'Sight Words Worksheet', formPath: '/reading/sight-words', seed };
    if (result.error) return { ...meta, error: result.error };
    const subtitle = `${result.list.name} sight words`;
    return { ...meta, subtitle, partial: 'sight', locals: { title: meta.title, seed, subtitle, result, format: oneOf(q.format, ['list', 'cards', 'trace'], 'list') } };
  }

  if (pathname === '/language/worksheet') {
    const meta = { subject: 'language', kind: 'language', title: 'Language Worksheet', formPath: '/language', seed };
    const r = language(rng, { topic: str(q.topic), levels: [].concat(q.level || []), count: intIn(q.count, 4, 20, 10) });
    if (r.error) return { ...meta, error: r.error };
    const subtitle = `${r.levels.map(levelName).join(', ')} · ${r.topic.name}`;
    const section = { id: r.topic.id, label: r.topic.name, note: `${r.topic.note} Levels: ${r.levels.map(levelName).join(', ')}.`, items: r.items.map((it, i) => ({ n: i + 1, instruction: it.instruction, prompt: it.prompt, answer: it.answer, layout: it.block ? 'stack' : 'inline' })) };
    return { ...meta, subtitle, partial: 'items', locals: { title: meta.title, seed, subtitle, sections: [section], skipped: [], includeKey: flag(q.key, true) } };
  }

  if (pathname === '/mix/worksheet') {
    const meta = { subject: 'mixed', kind: 'mix', title: 'Mixed Practice Worksheet', formPath: '/mix', seed };
    const { ids } = mix.parseSkills(q.skill);
    if (!ids.length) return { ...meta, error: 'Choose at least one skill.' };
    const out = mix.build(rng, { skills: ids, opts: mix.parseOptions(q.opt), levels: [].concat(q.level || []) });
    if (out.error) return { ...meta, error: out.error };
    if (!out.sections.length) return { ...meta, error: 'None of the chosen skills could be written. Choose other skills, or other sizes and types.' };
    const subtitle = `${out.sections.length} skill${out.sections.length === 1 ? '' : 's'}, ${out.per} problems each${out.reduced ? ' (reduced to fit two sides)' : ''}`;
    return { ...meta, subtitle, partial: 'items', locals: { title: meta.title, seed, subtitle, sections: out.sections, pages: out.pages, skipped: out.skipped, includeKey: flag(q.key, true) } };
  }

  if (pathname === '/writing/worksheet') {
    const grade = intIn(q.grade, 1, 5, 2);
    const type = oneOf(q.type, WRITING_TYPES, 'opinion');
    const sheet = writing(rng, { type, grade, count: intIn(q.count, 1, 4, 2), lines: intIn(q.lines, 4, 14, 8) });
    const subtitle = `Grade ${grade} · ${type} writing`;
    return { subject: 'writing', kind: 'writing', title: 'Writing Worksheet', formPath: '/writing', seed, subtitle, partial: 'writing', locals: { title: 'Writing Worksheet', seed, subtitle, sheet } };
  }
  return null;
}

// Re-builds a sheet from a stored URL. Returns null unless the URL is a pinned (seeded) worksheet we recognise.
function fromUrl(url) {
  if (typeof url !== 'string' || url.length > 1500 || !url.startsWith('/') || url.startsWith('//')) return null;
  const [pathname, search = ''] = url.split('?');
  if (!isSheetPath(pathname)) return null;
  const q = querystring.parse(search);
  if (!validSeed(q)) return null;
  const built = build(pathname, q);
  if (!built || built.error) return null;
  return { built, url: `${pathname}?${search}` };
}

module.exports = { PER_PAGE, FACTS_PER_PAGE, SIZES, GRID, FACTS_GRID, gridOf, build, fromUrl, isSheetPath, validSeed, newSeed, MATH_TYPES, WRITING_TYPES };
