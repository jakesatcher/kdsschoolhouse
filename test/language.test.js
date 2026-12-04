'use strict';
// Language practice (grammar and sentences) and Mixed Practice (several skills on one worksheet with checkboxes).
const test = require('node:test');
const assert = require('node:assert');
const { request, db, createApp, resetDb, createUser, login } = require('./helpers');
const { language, TOPICS, topicsFor } = require('../src/lib/generators/language');
const { makeRng } = require('../src/lib/generators/rng');
const mix = require('../src/lib/mix');
const sheets = require('../src/lib/sheets');

test('every grammar topic: alternates identify and correct items, has answers, and never repeats a prompt', () => {
  for (const t of TOPICS) for (const grade of [t.min, t.max]) {
    const r = language(makeRng(12), { topic: t.id, grade, count: 10 });
    assert.strictEqual(r.error, null, `${t.id} g${grade}`);
    assert.strictEqual(r.items.length, 10, `${t.id} g${grade} count`);
    assert.deepStrictEqual(r.items.map((i) => i.kind), r.items.map((_, i) => (i % 2 ? 'correct' : 'identify')), `${t.id} mix`);
    assert.strictEqual(new Set(r.items.map((i) => i.prompt)).size, 10, `${t.id} repeats a prompt`);
    for (const i of r.items) {
      assert.ok(i.answer && String(i.answer).trim(), `${t.id} empty answer`);
      if (i.kind === 'correct') assert.notStrictEqual(i.answer, i.prompt, `${t.id} correct item already right`);
    }
  }
});

test('grammar answers are exact for the rules they teach', () => {
  const cap = language(makeRng(3), { topic: 'capitals', grade: 2, count: 12 }).items.filter((i) => i.kind === 'correct');
  for (const i of cap) assert.match(i.answer, /^[A-Z][a-z]+ and [A-Z][a-z]+ /, i.answer);
  const ap = language(makeRng(4), { topic: 'apostrophes', grade: 4, count: 12 }).items.filter((i) => i.kind === 'correct');
  for (const i of ap) assert.ok(/'/.test(i.answer), i.answer);
  const cs = language(makeRng(5), { topic: 'commas-series', grade: 4, count: 10 }).items.filter((i) => i.kind === 'correct');
  for (const i of cs) assert.match(i.answer, /\w, \w+, and \w+\./, i.answer);
  const ends = language(makeRng(6), { topic: 'end-marks', grade: 2, count: 10 }).items.filter((i) => i.kind === 'identify');
  for (const i of ends) assert.ok(['.', '?', '!'].includes(i.answer));
});

test('topics are only offered for the grades that suit them, and a wrong grade is refused', () => {
  assert.ok(topicsFor(1).some((t) => t.id === 'sentence-parts'));
  assert.ok(!topicsFor(1).some((t) => t.id === 'compound'));
  assert.ok(topicsFor(5).some((t) => t.id === 'compound'));
  assert.match(language(makeRng(1), { topic: 'compound', grade: 2 }).error, /grades 4 to 5/);
  assert.match(language(makeRng(1), { topic: 'nope', grade: 2 }).error, /Choose a language topic/);
});

test('the same seed gives the same grammar sheet', () => {
  const a = sheets.build('/language/worksheet', { topic: 'run-ons', grade: '4', count: '6', seed: '77' });
  const b = sheets.build('/language/worksheet', { topic: 'run-ons', grade: '4', count: '6', seed: '77' });
  assert.deepStrictEqual(a.locals.sections, b.locals.sections);
});

test('mixed practice: skills are checked, de-duplicated and capped; unknown ids are ignored', () => {
  assert.deepStrictEqual(mix.parseSkills(['addition', 'addition', 'bogus', 'language-capitals']).ids, ['addition', 'language-capitals']);
  assert.deepStrictEqual(mix.parseSkills('addition').ids, ['addition']);
  const many = mix.GROUPS.flatMap((g) => g.skills.map((s) => s.id));
  const capped = mix.parseSkills(many);
  assert.strictEqual(capped.ids.length, mix.MAX_SKILLS);
  assert.ok(capped.dropped > 0);
});

test('mixed practice: every skill is available at every grade; out-of-band skills are written at the nearest level and say so', () => {
  const out = mix.build(makeRng(9), { skills: ['addition', 'phonics-cvc', 'language-compound', 'language-capitals'], grade: 2, per: 4 });
  assert.deepStrictEqual(out.sections.map((s) => s.id), ['addition', 'phonics-cvc', 'language-compound', 'language-capitals']);
  assert.deepStrictEqual(out.skipped, []);
  assert.ok(out.sections.every((s) => s.items.length === 4 && s.items[0].n === 1));
  const compound = out.sections.find((s) => s.id === 'language-compound');
  assert.match(compound.note, /Written at grade 4 level/);
  assert.match(out.sections.find((s) => s.id === 'language-capitals').note, /^(?!.*Written at)/);
  for (const g of [1, 3, 5]) {
    // every skill is selectable at every grade: the twelve-skill set always fits at two a skill
    const twelve = mix.GROUPS.flatMap((x) => x.skills.map((s) => s.id)).slice(0, 12);
    const r = mix.build(makeRng(2), { skills: twelve, grade: g, per: 2 });
    assert.strictEqual(r.error, null, `grade ${g}`);
    assert.strictEqual(r.sections.length, 12, `grade ${g} sections`);
  }
  // all 33 skills at once cannot fit on two sides: the builder says so instead of clipping
  assert.match(mix.build(makeRng(2), { skills: mix.GROUPS.flatMap((x) => x.skills.map((s) => s.id)), grade: 1, per: 2 }).error, /Too many skills/);
});

test('mixed practice: the sheet is one article with an answer key; no usable skill gives a clear message', () => {
  const r = sheets.build('/mix/worksheet', { skill: ['addition', 'language-end-marks'], grade: '2', per: '4', key: '1', seed: '5' });
  assert.strictEqual(r.partial, 'items');
  assert.strictEqual(r.locals.sections.length, 2);
  const low = sheets.build('/mix/worksheet', { skill: ['language-compound'], grade: '1', seed: '5' });
  assert.match(low.locals.sections[0].note, /grade 4 level/);
  assert.match(sheets.build('/mix/worksheet', { seed: '5' }).error, /Choose at least one skill/);
});

let agent;
test.before(async () => { await resetDb(); await createUser({ username: 't@example.com', name: 'Teacher' }); agent = request.agent(createApp()); await login(agent, 't@example.com'); });
test.after(async () => { await db.pool.end(); });

test('pages: the grammar form, the mixed form with checkboxes, and the mixed worksheet with a key', async () => {
  const lang = await agent.get('/language');
  assert.strictEqual(lang.status, 200); assert.match(lang.text, /name="topic"/); assert.match(lang.text, /Parts of a sentence/);
  const form = await agent.get('/mix?grade=3');
  assert.strictEqual(form.status, 200);
  assert.match(form.text, /<input type="checkbox" name="skill" value="addition"/);
  assert.match(form.text, /name="skill" value="language-run-ons"/);
  assert.match(form.text, /data-mix-form/);
  const page = await agent.get('/mix/worksheet?skill=addition&skill=language-capitals&grade=3&per=4&seed=8');
  assert.strictEqual(page.status, 200);
  assert.match(page.text, /class="sheet items-sheet mx-fit mx-p1"/); assert.match(page.text, /Answer Key/); assert.match(page.text, /Capital letters/);
  const again = await agent.get('/mix/worksheet?grade=3&seed=8');
  assert.match(again.text, /Choose at least one skill/);
});

test('mixed sheets fit two sides: the planner keeps every item, steps down when needed, and prints as two pages', async () => {
  const many = mix.GROUPS.flatMap((g) => g.skills.map((s) => s.id));
  const out = mix.build(makeRng(4), { skills: many.slice(0, 12), grade: 5, per: 10 });
  assert.strictEqual(out.error, null);
  assert.ok(out.pages.length <= 2, 'at most two sides');
  assert.ok(out.reduced, '12 skills at 10 each cannot fit, so the count steps down');
  const placed = out.pages.flat().reduce((n, sec) => n + sec.items.length, 0);
  assert.strictEqual(placed, out.sections.reduce((n, sec) => n + sec.items.length, 0), 'every item is on a side');
  const small = mix.build(makeRng(4), { skills: ['addition', 'language-capitals'], grade: 3, per: 6 });
  assert.strictEqual(small.reduced, false);
  assert.strictEqual(small.pages.length, 1);
  assert.strictEqual(mix.build(makeRng(1), { skills: [], grade: 3, per: 4 }).sections.length, 0);
  // the page itself: two printed sides (with the key off), and the sides are labelled for print
  const page = await agent.get('/mix/worksheet?skill=addition&skill=word-problems&skill=language-run-ons&skill=language-commas-series&grade=5&per=10&key=0&seed=7');
  assert.strictEqual(page.status, 200);
  const sides = (page.text.match(/class="sheet items-sheet mx-fit mx-p\d"/g) || []).length;
  assert.ok(sides >= 1 && sides <= 2, `sides=${sides}`);
  assert.match(page.text, /mx-p1/); assert.doesNotMatch(page.text, /class="sheet key"/);
});
