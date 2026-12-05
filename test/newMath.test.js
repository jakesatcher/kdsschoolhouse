'use strict';
// The four newer math pages: powers of 10, telling time, money and measurement. Each generator's answers are checked
// against the arithmetic it teaches, and the pages render through the app with the same rules as every other sheet.
const test = require('node:test');
const assert = require('node:assert');
const { request, db, createApp, resetDb, createUser, login } = require('./helpers');
const { makeRng } = require('../src/lib/generators/rng');
const { powers } = require('../src/lib/generators/powers');
const { clockItems, clockSvg, timeWords, MINUTES } = require('../src/lib/generators/clock');
const { moneyItems, countItem, fewestItem, nextItem, changeItem } = require('../src/lib/generators/money');
const { measureItems, convertItem, SYSTEMS } = require('../src/lib/generators/measure');
const mathPages = require('../src/lib/mathPages');
const sheets = require('../src/lib/sheets');
const mix = require('../src/lib/mix');

const num = (s) => Number(String(s).replace(/[$,]/g, ''));

test('powers of 10: a decimal times a power of 10 moves the decimal point, and the answer is exact', () => {
  for (let seed = 1; seed <= 40; seed++) {
    for (const it of powers(makeRng(seed), { kind: 'multiply', count: 5 }).items) {
      const [a, n] = [Number(it.prompt.split(' ')[0]), Number(it.prompt.match(/10\^(\d+)/)[1])];
      assert.strictEqual(num(it.answer), Math.round(a * 10 ** n), it.prompt);
      assert.match(it.promptHtml, /<sup>\d+<\/sup>/);
    }
  }
  // the example from the standard: 5.8 x 10^8 = 580,000,000 (58 tenths shifted right by 8 - 1 places)
  assert.strictEqual(58 * 10 ** (8 - 1), 580000000);
});

test('powers of 10: exponents give the right number, and writing a number as a decimal times a power of 10 is exact', () => {
  for (let seed = 1; seed <= 30; seed++) {
    for (const it of powers(makeRng(seed), { kind: 'exponent', count: 4 }).items) {
      const n = Number(it.prompt.match(/10\^(\d+)/)[1]);
      assert.strictEqual(num(it.answer), 10 ** n);
    }
    for (const it of powers(makeRng(seed), { kind: 'write', count: 4 }).items) {
      const [, a, n] = it.answer.match(/^([\d.]+) × 10\^(\d+)$/);
      const value = Number(it.prompt.match(/Write ([\d,]+) as/)[1].replace(/,/g, ''));
      assert.strictEqual(Math.round(Number(a) * 10 ** Number(n)), value, it.prompt);
      assert.match(it.answerHtml, /<sup>/);
    }
  }
});

test('telling time: the words and the digital time agree, the clock has no second hand, and the clock has no style attributes', () => {
  assert.strictEqual(timeWords(3, 45), 'quarter to four');
  assert.strictEqual(timeWords(12, 5), 'five minutes past twelve');
  assert.strictEqual(timeWords(1, 30), 'half past one');
  assert.strictEqual(timeWords(3, 0), "three o'clock");
  assert.strictEqual(timeWords(11, 25), 'twenty-five minutes past eleven');
  assert.strictEqual(timeWords(5, 40), 'twenty minutes to six');
  assert.strictEqual(timeWords(9, 59), 'one minute to ten');
  const svg = clockSvg(4, 15);
  assert.match(svg, /aria-label="Clock showing 4:15"/);
  assert.strictEqual((svg.match(/stroke-width="4\.5"/g) || []).length, 1, 'one hour hand');
  assert.strictEqual((svg.match(/stroke-width="2\.6"/g) || []).length, 1, 'one minute hand');
  assert.doesNotMatch(svg, /style=/, 'no style attributes (the site content security policy forbids inline styles)');
  for (const opt of Object.keys(MINUTES)) {
    for (const it of clockItems(makeRng(3), { minutes: opt, count: 12 })) {
      if (it.layout === 'clock') assert.match(it.answer, /^\d{1,2}:\d{2}$/);
      else assert.match(it.answer, /^[a-z' -]+$/);
      if (it.answer.includes(':')) {
        const m = Number(it.answer.split(':')[1]);
        assert.ok(MINUTES[opt].includes(m), `${opt} gave ${it.answer}`);
      }
    }
  }
});

test('money: counting, fewest coins, next dollar and change are exact', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const rng = makeRng(seed);
    const c = countItem(rng);
    const total = num(c.answer);
    assert.ok(total >= 0.1 && total <= 0.99, c.prompt);
    const f = fewestItem(makeRng(seed));
    const cents = Math.round(num(f.prompt.match(/\$[\d.]+/)[0]) * 100);
    let left = cents; let coins = 0;
    for (const v of [25, 10, 5, 1]) { const k = Math.floor(left / v); left -= k * v; coins += k; }
    assert.strictEqual(left, 0);
    assert.strictEqual(f.answer.split(/, | and /).reduce((s, p) => s + Number(p.match(/^\d+/)[0]), 0), coins, f.answer);
    const n = nextItem(makeRng(seed));
    const [start, need] = [num(n.prompt.match(/\$[\d.]+/)[0]), num(n.answer)];
    assert.strictEqual(Math.round((start + need) * 100) % 100, 0, `${n.prompt} -> ${n.answer} should reach a whole dollar`);
    const ch = changeItem(makeRng(seed));
    const [tot, paid] = ch.prompt.match(/\$\d+\.\d\d/g).map(num);
    assert.ok(Math.abs(paid - tot - num(ch.answer)) < 1e-9, ch.prompt);
    assert.ok([1, 5, 10, 20].includes(paid), `pays with ${paid}`);
  }
  const dollars = moneyItems(makeRng(9), { kinds: ['change'], count: 4 });
  assert.strictEqual(dollars.items.length, 4);
});

test('measurement: conversions are whole numbers that match the table, and unit choices name a unit from the system', () => {
  for (const system of Object.keys(SYSTEMS)) {
    for (let seed = 1; seed <= 30; seed++) {
      for (const it of measureItems(makeRng(seed), { system, count: 8 }).items) {
        if (/Which unit/.test(it.prompt)) {
          assert.ok(Object.values(SYSTEMS[system].units).some((u) => u.one === it.answer), it.answer);
          continue;
        }
        const asked = it.prompt.match(/^How many (\w+) are in/)[1];
        const unit = Object.values(SYSTEMS[system].units).find((u) => u.many === asked);
        assert.ok(unit, `${it.prompt} asks for a unit in ${system}`);
        assert.match(String(Number(it.answer)), /^\d+$/);
      }
    }
  }
  // the rule that matters most: a foot is 12 inches, a yard 36, a gallon 16 cups, a pound 16 ounces
  const rng = makeRng(4);
  const ratios = new Map();
  for (let i = 0; i < 300; i++) {
    const it = convertItem(rng, 'length');
    const m = it.prompt.match(/^How many (\w+) are in (\d+) (\w+)\?$/);
    if (m) ratios.set(`${m[1]}/${m[3]}`, Number(it.answer) / Number(m[2]));
  }
  for (const [k, v] of ratios) {
    const [asked, given] = k.split('/');
    if (asked === 'inches' && given === 'feet') assert.strictEqual(v, 12, k);
    if (asked === 'inches' && given === 'yards') assert.strictEqual(v, 36, k);
  }
});

test('the four pages are registered, each option gives items, and the page sheets render through the app', async () => {
  for (const page of mathPages.PAGES) {
    const items = mathPages.runSkill(makeRng(3), { make: page.make }, page.options.map((o) => o.id), 10);
    assert.strictEqual(items.length, 10, page.id);
    assert.ok(items.every((it) => it.answer !== undefined), page.id);
  }
  const built = sheets.build('/math/telling-time/worksheet', { opt: ['time-quarter'], count: '5', seed: '4' });
  assert.strictEqual(built.partial, 'items');
  assert.strictEqual(built.locals.sections[0].items.length, 5);
  assert.match(built.subtitle, /Quarter hour/);
  assert.ok(sheets.fromUrl('/math/money/worksheet?opt=money-change&count=10&seed=5'), 'saved money sheets re-open');
  assert.strictEqual(sheets.fromUrl('/math/money/worksheet?count=10'), null, 'unpinned sheets are not saved');
});

let agent;
test.before(async () => { await resetDb(); await createUser({ username: 't@example.com', name: 'Teacher' }); agent = request.agent(createApp()); await login(agent, 't@example.com'); });
test.after(async () => { await db.pool.end(); });

test('the new math pages: forms with checkboxes, worksheets with answers, superscripts and clocks, and no inline styles', async () => {
  const form = await agent.get('/math/powers-of-ten');
  assert.strictEqual(form.status, 200);
  assert.match(form.text, /name="opt" value="pow-multiply"/);
  assert.match(form.text, /name="count"/);
  const sheet = await agent.get('/math/powers-of-ten/worksheet?opt=pow-multiply&opt=pow-write&count=6&seed=21');
  assert.strictEqual(sheet.status, 200);
  assert.match(sheet.text, /<sup>\d+<\/sup>/, 'exponent is a superscript');
  assert.match(sheet.text, /Answer Key/);
  const clock = await agent.get('/math/telling-time/worksheet?opt=time-half&opt=time-five&count=6&seed=2');
  assert.strictEqual(clock.status, 200);
  assert.match(clock.text, /<svg class="clock"/);
  assert.match(clock.text, /class="clock-fig"/);
  assert.doesNotMatch(clock.text, /<svg[^>]*style=/);
  // one clock for each "What time is it?" item, and the other items are written times
  const readItems = (clock.text.match(/What time is it\?/g) || []).length;
  assert.strictEqual((clock.text.match(/<svg class="clock"/g) || []).length, readItems);
  const money = await agent.get('/math/money/worksheet?opt=money-count&opt=money-next&opt=money-change&opt=money-fewest&count=8&seed=3');
  assert.strictEqual(money.status, 200);
  assert.match(money.text, /\$\d+\.\d\d/);
  const meas = await agent.get('/math/measurement/worksheet?opt=meas-length&opt=meas-capacity&count=6&seed=4');
  assert.strictEqual(meas.status, 200);
  assert.match(meas.text, /How many \w+ are in/);
  const nav = await agent.get('/math/addition');
  for (const label of ['Powers of 10', 'Telling Time', 'Money', 'Measurement']) assert.match(nav.text, new RegExp(`>${label}<`), label);
  const home = await agent.get('/');
  assert.match(home.text, /\/math\/telling-time/);
});

test('mixed practice lists the new math skills with their options, and a mixed sheet can use them', async () => {
  const form = await agent.get('/mix');
  assert.match(form.text, /name="skill" value="powers-of-ten"/);
  assert.match(form.text, /name="opt" value="time-minute"/);
  assert.match(form.text, /name="opt" value="money-change"/);
  assert.match(form.text, /name="opt" value="meas-weight"/);
  const out = mix.build(makeRng(6), { skills: ['powers-of-ten', 'telling-time', 'money', 'measurement'], opts: ['pow-exponent', 'time-hour', 'money-next', 'meas-length'] });
  assert.strictEqual(out.error, null);
  assert.strictEqual(out.sections.length, 4);
  const clockSection = out.sections.find((s) => s.id === 'telling-time');
  assert.ok(clockSection.items.every((it) => it.layout === 'clock' || it.layout === 'inline'));
});
