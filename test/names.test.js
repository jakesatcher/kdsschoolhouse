'use strict';
// Name bank: 16 boys, 16 girls and 13 teachers (Ms ...), and nothing else. Stories draw from the bank at random, every name
// is equally likely, the same seed gives the same names, and pronouns always match the name's gender.
const test = require('node:test');
const assert = require('node:assert');
const names = require('../src/lib/names');
const wp = require('../src/lib/generators/wordProblems');
const sp = require('../src/lib/generators/spiral');
const { makeRng } = require('../src/lib/generators/rng');

const BOYS = ['Aleks', 'Luis', 'Kingston', 'Dorian', 'Michael', 'LJ', 'AJ', 'Alexavier', 'Angel', 'DeBray', 'Camden', 'Logan', 'Gabe', 'Malakai', 'Malakye', 'Hayden'];
const GIRLS = ['Estella', 'Elivia', 'Angie', 'Addie', 'Maddison', 'Meelah', 'Magda', 'Serenity', 'Valarie', 'Bella', 'Lillian', 'Darcy', 'Evelyn', 'Ava', 'Isabella', 'Hadley'];
const TEACHERS = ['Ms Hice', 'Ms Scruggs', 'Ms Moore', 'Ms Koproski', 'Ms Little', 'Ms Jett', 'Ms Coleman', 'Ms Hurwitz', 'Ms Brooke', 'Ms Lovinggood', 'Ms Holmes', 'Ms Turner', 'Ms Satcher'];

test('the bank is exactly the school list: 16 boys, 16 girls, 13 teachers, no duplicates', () => {
  assert.deepStrictEqual(names.BOYS, BOYS); assert.deepStrictEqual(names.GIRLS, GIRLS); assert.deepStrictEqual(names.TEACHERS, TEACHERS);
  assert.strictEqual(names.ALL.length, 45);
  assert.strictEqual(new Set(names.ALL).size, 45, 'no name is repeated');
});

test('genders: boys are m, girls and teachers are f, so pronouns follow the name', () => {
  for (const n of BOYS) assert.strictEqual(names.GENDER[n], 'm', n);
  for (const n of [...GIRLS, ...TEACHERS]) assert.strictEqual(names.GENDER[n], 'f', n);
});

test('every name draws the same chance: each of the 45 names is picked on a fair share of draws', () => {
  const rng = makeRng(11); const counts = {};
  for (let i = 0; i < 9000; i++) {
    names.resetSheet();
    for (const n of names.pickNames(rng, 1)) counts[n] = (counts[n] || 0) + 1;
  }
  const expected = 9000 / 45;
  for (const n of names.ALL) assert.ok(counts[n] > expected * 0.6 && counts[n] < expected * 1.4, `${n} ${counts[n]} vs ${expected.toFixed(0)}`);
});

test('story characters are random picks from the bank, repeat rarely on one sheet, and are reproducible for a seed', () => {
  const seen = new Set(); let boysSeen = 0; let girlsSeen = 0; let teachersSeen = 0;
  for (let seed = 1; seed <= 80; seed++) {
    const out = wp.wordProblems(makeRng(seed), { grade: 4, op: 'mixed', kind: 'mixed', steps: 'mixed', level: 'mixed', count: 10 });
    const found = out.problems.map((p) => names.ALL.filter((n) => new RegExp(`\\b${n}\\b`).test(p.text)));
    found.flat().forEach((n) => {
      seen.add(n);
      if (names.GENDER[n] === 'm') boysSeen++; else girlsSeen++;
      if (TEACHERS.includes(n)) teachersSeen++;
    });
    const firsts = found.map((f) => f[0]).filter(Boolean);
    assert.ok(new Set(firsts).size >= firsts.length - 1, `a sheet reuses a lead name: ${firsts}`);
  }
  assert.strictEqual(seen.size, 45, `${seen.size} different names across 80 sheets`);
  assert.ok(boysSeen > 200 && girlsSeen > 200 && teachersSeen > 200, `boys ${boysSeen}, girls ${girlsSeen}, teachers ${teachersSeen}`);
  const a = wp.wordProblems(makeRng(5), { grade: 3, op: 'mixed', kind: 'whole', steps: 'mixed', level: 'mixed', count: 10 });
  const b = wp.wordProblems(makeRng(5), { grade: 3, op: 'mixed', kind: 'whole', steps: 'mixed', level: 'mixed', count: 10 });
  assert.deepStrictEqual(a.problems.map((p) => p.text), b.problems.map((p) => p.text));
  const s1 = sp.buildTest(makeRng(9), { grade: 4, test: 12 }); const s2 = sp.buildTest(makeRng(9), { grade: 4, test: 12 });
  assert.deepStrictEqual(s1.key, s2.key);
});

test('he/she always matches the character, and teachers are written as she', () => {
  for (let seed = 1; seed <= 40; seed++) for (const g of [2, 4]) {
    for (const p of wp.wordProblems(makeRng(seed * g), { grade: g, op: 'mixed', kind: 'whole', steps: 'mixed', level: 'mixed', count: 10 }).problems) {
      const present = names.ALL.filter((n) => new RegExp(`\\b${n}\\b`).test(p.text));
      if (present.length && present.every((n) => names.GENDER[n] === 'f')) assert.ok(!/\b(he|him|his|himself)\b/i.test(p.text), p.text);
      if (present.length && present.every((n) => names.GENDER[n] === 'm')) assert.ok(!/\b(she|her|hers|herself)\b/i.test(p.text), p.text);
    }
  }
});

test('AI prompts hand the writer names from the bank: boys, girls and teachers', () => {
  const { buildPrompt } = require('../src/lib/wpAi');
  const prompt = buildPrompt({ grade: 3, count: 4, op: 'mixed', kind: 'whole', steps: 'mixed', level: 'mixed' });
  const m = /boys ([A-Za-z, ]+); girls ([A-Za-z, ]+); teachers ([A-Za-z, ]+)\./.exec(prompt); assert.ok(m, prompt);
  m[1].split(', ').forEach((n) => assert.ok(BOYS.includes(n), n));
  m[2].split(', ').forEach((n) => assert.ok(GIRLS.includes(n), n));
  m[3].split(', ').forEach((n) => assert.ok(TEACHERS.includes(n), n));
});
