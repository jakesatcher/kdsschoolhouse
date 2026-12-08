'use strict';
// Language practice (grammar and sentences at three levels) and Mixed Practice (several skills on one worksheet with checkboxes).
const test = require('node:test');
const assert = require('node:assert');
const { request, db, createApp, resetDb, createUser, login } = require('./helpers');
const { language, createRecord, sceneWords, mostShared, TOPICS, LEVEL_IDS, parseLevels } = require('../src/lib/generators/language');
const { makeRng } = require('../src/lib/generators/rng');
const { phonics } = require('../src/lib/generators/phonics');
const mix = require('../src/lib/mix');
const sheets = require('../src/lib/sheets');

test('every grammar topic: alternates identify and correct items, has answers, and never repeats a prompt', () => {
  for (const t of TOPICS) {
    const r = language(makeRng(12), { topic: t.id, levels: LEVEL_IDS, count: 12 });
    assert.strictEqual(r.error, null, t.id);
    assert.strictEqual(r.items.length, 12, `${t.id} count`);
    assert.deepStrictEqual(r.items.map((i) => i.kind), r.items.map((_, i) => (i % 2 ? 'correct' : 'identify')), `${t.id} mix`);
    assert.strictEqual(new Set(r.items.map((i) => i.prompt)).size, 12, `${t.id} repeats a prompt`);
    for (const i of r.items) {
      assert.ok(i.answer && String(i.answer).trim(), `${t.id} empty answer`);
      if (i.kind === 'correct') assert.notStrictEqual(i.answer, i.prompt, `${t.id} correct item already right`);
    }
  }
});

test('the chosen levels are all used, identify and correct alternate, and every item records its level', () => {
  const r = language(makeRng(2), { topic: 'parts-of-speech', levels: ['beginner', 'advanced'], count: 8 });
  assert.deepStrictEqual(r.items.map((i) => i.kind), ['identify', 'correct', 'identify', 'correct', 'identify', 'correct', 'identify', 'correct']);
  assert.ok(r.items.every((i) => ['beginner', 'advanced'].includes(i.level)), 'every item has a chosen level');
  for (const level of ['beginner', 'advanced']) assert.ok(r.items.filter((i) => i.level === level).length >= 2, level);
  const all = language(makeRng(2), { topic: 'capitals', levels: LEVEL_IDS, count: 9 });
  assert.deepStrictEqual(new Set(all.items.map((i) => i.level)), new Set(LEVEL_IDS));
});

// No two items on one sheet may share a scene word (any sentence, any topic), so one scene cannot appear twice.
test('no two items on a worksheet share a scene word, in any topic, or across mixed language skills', () => {
  for (const t of TOPICS) {
    for (let seed = 1; seed <= 10; seed++) {
      const items = language(makeRng(seed), { topic: t.id, levels: LEVEL_IDS, count: 12 }).items;
      assert.strictEqual(items.length, 12, `${t.id} seed ${seed} count`);
      if (t.id === 'commas-series') continue; // list items share foods by design; the opening phrase is what must not repeat
      const words = items.map((i) => sceneWords(i.prompt));
      for (let a = 0; a < words.length; a++) for (let b = 0; b < a; b++) assert.strictEqual(mostShared([words[b]], words[a]), 0, `${t.id} seed ${seed}: ${items[b].prompt} / ${items[a].prompt}`);
    }
  }
  for (let seed = 1; seed <= 20; seed++) {
    const rng = makeRng(seed); const record = createRecord(); const all = [];
    for (const topic of ['sentence-parts', 'capitals', 'end-marks', 'parts-of-speech', 'subject-verb', 'apostrophes', 'sentence-types', 'compound', 'run-ons']) all.push(...language(rng, { topic, levels: LEVEL_IDS, count: 2, record }).items);
    const words = all.map((i) => sceneWords(i.prompt));
    for (let a = 0; a < words.length; a++) for (let b = 0; b < a; b++) assert.strictEqual(mostShared([words[b]], words[a]), 0, `mixed seed ${seed}: ${all[b].prompt} / ${all[a].prompt}`);
  }
});

test('no levels chosen means all three, and an unknown skill is refused', () => {
  assert.deepStrictEqual(parseLevels(undefined), LEVEL_IDS);
  assert.deepStrictEqual(parseLevels(['intermediate', 'nope']), ['intermediate']);
  assert.match(language(makeRng(1), { topic: 'nope' }).error, /Choose a language skill/);
});

test('sentences are written at the level chosen: beginner is shortest, advanced longest, and none is the old unrealistic example', () => {
  const words = (level) => {
    const lengths = [];
    for (let seed = 1; seed <= 30; seed++) for (const i of language(makeRng(seed), { topic: 'sentence-parts', levels: [level], count: 6 }).items) lengths.push(i.prompt.split(' ').length);
    return lengths.reduce((a, b) => a + b, 0) / lengths.length;
  };
  const b = words('beginner'); const m = words('intermediate'); const a = words('advanced');
  assert.ok(b < m && m < a, `average words: beginner ${b.toFixed(1)}, intermediate ${m.toFixed(1)}, advanced ${a.toFixed(1)}`);
  const everything = TOPICS.flatMap((t) => [1, 2, 3].flatMap((seed) => language(makeRng(seed), { topic: t.id, levels: LEVEL_IDS, count: 12 }).items.map((i) => `${i.prompt} ${i.answer}`)));
  for (const bad of ['The fox went to the park after school', 'The dogs read a book in the quiet library']) {
    assert.ok(!everything.some((s) => s.includes(bad)), bad);
  }
});

test('grammar answers are exact for the rules they teach', () => {
  const cap = language(makeRng(3), { topic: 'capitals', levels: LEVEL_IDS, count: 12 }).items.filter((i) => i.kind === 'correct');
  for (const i of cap) assert.match(i.answer, /^[A-Z][a-z]+ and [A-Z][a-z]+ /, i.answer);
  const capIdentify = language(makeRng(7), { topic: 'capitals', levels: LEVEL_IDS, count: 12 }).items.filter((i) => i.kind === 'identify');
  for (const i of capIdentify) assert.match(i.answer, /^[A-Z]/, i.answer);
  const ap = language(makeRng(4), { topic: 'apostrophes', levels: LEVEL_IDS, count: 12 }).items.filter((i) => i.kind === 'correct');
  for (const i of ap) assert.ok(/'/.test(i.answer), i.answer);
  const cs = language(makeRng(5), { topic: 'commas-series', levels: LEVEL_IDS, count: 10 }).items.filter((i) => i.kind === 'correct');
  for (const i of cs) assert.match(i.answer, /, [^,]+, and [^,]+\./, i.answer);
  const ends = language(makeRng(6), { topic: 'end-marks', levels: LEVEL_IDS, count: 10 }).items.filter((i) => i.kind === 'identify');
  for (const i of ends) assert.ok(['.', '?', '!'].includes(i.answer));
});

test('the same seed gives the same grammar sheet, and levels change the sheet', () => {
  const a = sheets.build('/language/worksheet', { topic: 'run-ons', level: ['beginner', 'advanced'], count: '6', seed: '77' });
  const b = sheets.build('/language/worksheet', { topic: 'run-ons', level: ['beginner', 'advanced'], count: '6', seed: '77' });
  assert.deepStrictEqual(a.locals.sections, b.locals.sections);
  assert.match(a.locals.sections[0].note, /Levels: Beginner, Advanced/);
  assert.match(a.subtitle, /Beginner, Advanced/);
});

test('mixed practice: skills are checked, de-duplicated and capped; unknown ids are ignored', () => {
  assert.deepStrictEqual(mix.parseSkills(['addition', 'addition', 'bogus', 'language-capitals']).ids, ['addition', 'language-capitals']);
  assert.deepStrictEqual(mix.parseSkills('addition').ids, ['addition']);
  assert.deepStrictEqual(mix.parseOptions(['add-2', 'bogus', 'add-2', 'div-42']), ['add-2', 'div-42']);
  const many = mix.GROUPS.flatMap((g) => g.skills.map((s) => s.id));
  const capped = mix.parseSkills(many);
  assert.strictEqual(capped.ids.length, mix.MAX_SKILLS);
  assert.ok(capped.dropped > 0);
});

test('mixed practice: five problems for each skill, sizes and types spread across the boxes ticked, and levels used', () => {
  const out = mix.build(makeRng(9), { skills: ['addition', 'language-compound', 'language-capitals'], opts: ['add-2', 'add-5'], levels: ['advanced'] });
  assert.strictEqual(out.error, null);
  assert.strictEqual(out.per, 5);
  assert.strictEqual(out.reduced, false);
  const add = out.sections.find((s) => s.id === 'addition');
  assert.strictEqual(add.label, 'Addition');
  assert.match(add.note, /Chosen: 2-digit, 5-digit\./);
  assert.strictEqual(add.items.length, 5);
  // the two sizes are both present when five problems are shared between two boxes (2 and 5 digits)
  const sizes = new Set(add.items.map((it) => it.prompt.split(' + ')[0].replace(/,/g, '').length));
  assert.ok(sizes.has(2) && sizes.has(5), `sizes shown: ${[...sizes]}`);
  for (const s of out.sections) assert.strictEqual(s.items.length, 5, s.label);
  for (const s of out.sections.filter((x) => x.id.startsWith('language-'))) assert.strictEqual(s.items.length, 5, s.id);
  assert.deepStrictEqual(out.levels, ['advanced']);
});

test('mixed practice: a skill with no sizes ticked uses its first size; an unticked size is not shown', () => {
  const out = mix.build(makeRng(3), { skills: ['multiplication'], opts: ['mul-4'] });
  assert.match(out.sections[0].note, /Chosen: 4-digit × 1-digit\./);
  const dflt = mix.build(makeRng(3), { skills: ['multiplication'], opts: [] });
  assert.match(dflt.sections[0].note, /Chosen: Facts \(1-digit × 1-digit\)\./);
  const unrelated = mix.build(makeRng(3), { skills: ['addition'], opts: ['mul-4'] });
  assert.match(unrelated.sections[0].note, /^Chosen: 2-digit\.$/);
});

test('mixed practice: phonics on a mixed sheet uses real words only (no nonsense words)', () => {
  for (const cat of ['blends', 'cvc', 'digraphs']) {
    for (let seed = 1; seed <= 10; seed++) {
      const r = phonics(makeRng(seed), { category: cat, subtype: 'all', count: 6, mix: 'real' });
      assert.ok(r.words.every((w) => w.nonsense === false), `${cat} seed ${seed}`);
    }
  }
  const out = mix.build(makeRng(5), { skills: ['phonics-blends'] });
  assert.ok(out.sections[0].items.every((it) => it.answer === null), 'nothing to check, so no answer');
});

test('mixed practice: every skill is selectable; twelve of them fit on two sides; all of them cannot, and the builder says so', () => {
  const twelve = mix.GROUPS.flatMap((x) => x.skills.map((s) => s.id)).slice(0, 12);
  const r = mix.build(makeRng(2), { skills: twelve });
  assert.strictEqual(r.error, null);
  assert.strictEqual(r.sections.length, 12);
  assert.ok(r.pages.length <= 2);
  assert.match(mix.build(makeRng(2), { skills: mix.GROUPS.flatMap((x) => x.skills.map((s) => s.id)) }).error, /Too many skills/);
});

test('mixed practice: the sheet is one article with an answer key; no usable skill gives a clear message', () => {
  const r = sheets.build('/mix/worksheet', { skill: ['addition', 'language-end-marks'], opt: ['add-3'], level: ['beginner'], key: '1', seed: '5' });
  assert.strictEqual(r.partial, 'items');
  assert.strictEqual(r.locals.sections.length, 2);
  assert.match(sheets.build('/mix/worksheet', { seed: '5' }).error, /Choose at least one skill/);
});

let agent;
test.before(async () => { await resetDb(); await createUser({ username: 't@example.com', name: 'Teacher' }); agent = request.agent(createApp()); await login(agent, 't@example.com'); });
test.after(async () => { await db.pool.end(); });

test('pages: the language form has levels (no grade), the mixed form has sizes and levels (no grade or count), and the mixed worksheet has a key', async () => {
  const lang = await agent.get('/language');
  assert.strictEqual(lang.status, 200); assert.match(lang.text, /name="topic"/); assert.match(lang.text, /Parts of a sentence/);
  assert.match(lang.text, /name="level" value="beginner"/); assert.match(lang.text, /name="level" value="advanced"/);
  assert.doesNotMatch(lang.text, /name="grade"/);
  const form = await agent.get('/mix');
  assert.strictEqual(form.status, 200);
  assert.match(form.text, /<input type="checkbox" name="skill" value="addition"/);
  assert.match(form.text, /name="opt" value="add-2"/); assert.match(form.text, /name="opt" value="div-42"/);
  assert.match(form.text, /name="level" value="intermediate"/);
  assert.match(form.text, /name="skill" value="money"/); assert.match(form.text, /name="skill" value="telling-time"/);
  assert.doesNotMatch(form.text, /name="grade"/); assert.doesNotMatch(form.text, /name="per"/);
  assert.match(form.text, /data-mix-form/);
  const page = await agent.get('/mix/worksheet?skill=addition&opt=add-3&skill=language-capitals&level=beginner&level=advanced&seed=8');
  assert.strictEqual(page.status, 200);
  assert.match(page.text, /class="sheet items-sheet mx-fit mx-p1"/); assert.match(page.text, /Answer Key/); assert.match(page.text, /Capital letters/);
  const again = await agent.get('/mix/worksheet?seed=8');
  assert.match(again.text, /Choose at least one skill/);
});
