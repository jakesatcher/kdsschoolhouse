'use strict';

// Math skills with a choice of sizes or types (the checkboxes). Each skill lists its options; a worksheet spreads its
// problems across the chosen options, so each chosen option is shown whenever there are enough problems for it.
const { shuffle } = require('./generators/rng');
const { powers } = require('./generators/powers');
const { clockItems } = require('./generators/clock');
const { moneyItems } = require('./generators/money');
const { measureItems } = require('./generators/measure');

// The chosen option ids, in the order they are listed. None chosen means the first option.
function chooseOptions(options, raw) {
  const picked = [].concat(raw || []).map(String);
  const ids = options.map((o) => o.id).filter((id) => picked.includes(id));
  return ids.length ? ids : [options[0].id];
}

// Spreads n problems across the option ids: an equal share each, with the remainder to random options.
// With more options than problems, n of them are drawn at random and each gets one problem.
function plan(rng, optionIds, n) {
  let ids = optionIds.slice();
  if (ids.length > n) ids = shuffle(rng, ids).slice(0, n);
  const base = Math.floor(n / ids.length);
  const extra = new Set(shuffle(rng, ids).slice(0, n % ids.length));
  return optionIds.filter((id) => ids.includes(id)).map((id) => ({ id, count: base + (extra.has(id) ? 1 : 0) })).filter((p) => p.count > 0);
}

// Items for one skill: `optIds` are the chosen options (or [null] for a skill with no options).
function runSkill(rng, skill, optIds, n, ctx = {}) {
  const items = [];
  for (const { id, count } of plan(rng, optIds, n)) items.push(...skill.make(rng, id, count, ctx));
  return items;
}

const POWER_KIND = { 'pow-multiply': 'multiply', 'pow-exponent': 'exponent', 'pow-write': 'write' };
const CLOCK_MINUTES = { 'time-hour': 'hour', 'time-half': 'half', 'time-quarter': 'quarter', 'time-five': 'five', 'time-minute': 'minute' };
const MONEY_KIND = { 'money-count': 'count', 'money-fewest': 'fewest', 'money-next': 'next', 'money-change': 'change' };
const MEASURE_SYSTEM = { 'meas-length': 'length', 'meas-weight': 'weight', 'meas-capacity': 'capacity' };

// The four newer math pages. Each has a title, a short lead, its options and make(rng, optionId, count) -> items.
const PAGES = [
  {
    id: 'powers-of-ten', title: 'Powers of 10', label: 'Powers of 10',
    lead: 'Multiply a decimal by a power of 10 by moving the decimal point, read a power of 10 as a number, and write a large number as a decimal times a power of 10 (grade 5).',
    options: [
      { id: 'pow-multiply', label: 'Decimal × 10ⁿ' },
      { id: 'pow-exponent', label: '10ⁿ as a number' },
      { id: 'pow-write', label: 'Number as decimal × 10ⁿ' },
    ],
    make: (rng, opt, n) => powers(rng, { kind: POWER_KIND[opt], count: n }).items,
  },
  {
    id: 'telling-time', title: 'Telling Time', label: 'Telling time',
    lead: 'Read an analog clock with an hour hand and a minute hand (there is no second hand), and write times in words.',
    options: [
      { id: 'time-hour', label: 'On the hour' },
      { id: 'time-half', label: 'Half hour' },
      { id: 'time-quarter', label: 'Quarter hour' },
      { id: 'time-five', label: 'Every 5 minutes' },
      { id: 'time-minute', label: 'To the minute' },
    ],
    make: (rng, opt, n) => clockItems(rng, { minutes: CLOCK_MINUTES[opt], count: n }),
  },
  {
    id: 'money', title: 'Money', label: 'Money',
    lead: 'Count coins up to one dollar, show an amount with the fewest coins, find the next dollar up, and work out change from a total.',
    options: [
      { id: 'money-count', label: 'Count coins (up to $1)' },
      { id: 'money-fewest', label: 'Fewest coins for an amount' },
      { id: 'money-next', label: 'Next dollar up' },
      { id: 'money-change', label: 'Change from a total' },
    ],
    make: (rng, opt, n) => moneyItems(rng, { kinds: [MONEY_KIND[opt]], count: n }).items,
  },
  {
    id: 'measurement', title: 'Measurement', label: 'Measurement',
    lead: 'Customary measurement: convert between inches, feet and yards, ounces and pounds, and cups, pints, quarts and gallons, and choose the best unit.',
    options: [
      { id: 'meas-length', label: 'Length (inches, feet, yards)' },
      { id: 'meas-weight', label: 'Weight (ounces, pounds)' },
      { id: 'meas-capacity', label: 'Capacity (cups, pints, quarts, gallons)' },
    ],
    make: (rng, opt, n) => measureItems(rng, { system: MEASURE_SYSTEM[opt], count: n }).items,
  },
];
const pageById = new Map(PAGES.map((p) => [p.id, p]));

module.exports = { PAGES, pageById, chooseOptions, plan, runSkill };
