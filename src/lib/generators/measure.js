'use strict';

// Customary measurement: length (inches, feet, yards), weight (ounces, pounds) and capacity (cups, pints, quarts, gallons).
// Each unit is written as its size in the smallest unit of its system, so a conversion is always a whole number
// (1 foot = 12 inches, 1 yard = 36 inches, 1 pound = 16 ounces, 1 pint = 2 cups, 1 quart = 4 cups, 1 gallon = 16 cups).
const { int, pick } = require('./rng');

const SYSTEMS = {
  length: {
    units: { inch: { size: 1, one: 'inch', many: 'inches' }, foot: { size: 12, one: 'foot', many: 'feet' }, yard: { size: 36, one: 'yard', many: 'yards' } },
    // which unit fits best for each thing
    objects: { inch: ['a paper clip', 'a crayon', 'a pencil eraser'], foot: ['a bookshelf', 'a bed', 'a kitchen table'], yard: ['a soccer field', 'a backyard', 'a school hallway'] },
  },
  weight: {
    units: { ounce: { size: 1, one: 'ounce', many: 'ounces' }, pound: { size: 16, one: 'pound', many: 'pounds' } },
    objects: { ounce: ['a letter', 'a slice of bread', 'a box of crayons'], pound: ['a bag of apples', 'a pumpkin', 'a backpack full of books'] },
  },
  capacity: {
    units: { cup: { size: 1, one: 'cup', many: 'cups' }, pint: { size: 2, one: 'pint', many: 'pints' }, quart: { size: 4, one: 'quart', many: 'quarts' }, gallon: { size: 16, one: 'gallon', many: 'gallons' } },
    objects: { cup: ['a glass of milk', 'a bowl of soup'], pint: ['a small carton of milk', 'a container of yogurt'], quart: ['a carton of orange juice', 'a big bowl of rice'], gallon: ['a jug of water', 'a bucket of paint'] },
  },
};

const unitName = (u, n) => (n === 1 ? u.one : u.many);

// Conversion between two units of one system: "How many feet are in 3 yards?" (bigger to smaller) or
// "How many yards are in 9 feet?" (smaller to bigger). The answer is always a whole number.
function convertItem(rng, system) {
  const { units } = SYSTEMS[system];
  const ids = Object.keys(units);
  let big; let small;
  do {
    big = pick(rng, ids); small = pick(rng, ids);
  } while (units[big].size <= units[small].size);
  const ratio = units[big].size / units[small].size;
  // the unit being asked for is always plural in "How many ... are in ...?"
  if (rng() < 0.5) {
    const k = int(rng, 1, 5); // this many big units
    return { prompt: `How many ${units[small].many} are in ${k} ${unitName(units[big], k)}?`, answer: String(k * ratio), layout: 'inline' };
  }
  const k = int(rng, 1, 4); // so the answer is k big units
  const n = k * ratio;
  return { prompt: `How many ${units[big].many} are in ${n} ${units[small].many}?`, answer: String(k), layout: 'inline' };
}

// Which unit would you use for this thing?
function unitItem(rng, system) {
  const { units, objects } = SYSTEMS[system];
  const choice = pick(rng, Object.keys(units));
  const thing = pick(rng, objects[choice]);
  const names = Object.keys(units).map((id) => units[id].one);
  return { prompt: `Which unit would you use to measure ${thing}? Choose from ${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}.`, answer: units[choice].one, layout: 'inline' };
}

// `count` items for one system: mostly conversions, with a unit-choice item every fourth problem
function measureItems(rng, { system = 'length', count = 10 }) {
  if (!SYSTEMS[system]) return { items: [], error: 'Choose a measurement type.' };
  const items = [];
  for (let i = 0; i < count; i++) items.push(i % 4 === 3 ? unitItem(rng, system) : convertItem(rng, system));
  return { items, error: null };
}

module.exports = { measureItems, convertItem, unitItem, SYSTEMS };
