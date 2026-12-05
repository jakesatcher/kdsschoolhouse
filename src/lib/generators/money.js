'use strict';

// Money (grade 2 to 3 coins and grade 3 to 4 change): counting coins up to one dollar, showing an amount with the fewest
// coins, the next dollar up, and change from a total. Amounts are whole cents, so every answer is exact.
const { int, pick } = require('./rng');

const COINS = [
  { cents: 25, one: 'quarter', many: 'quarters' },
  { cents: 10, one: 'dime', many: 'dimes' },
  { cents: 5, one: 'nickel', many: 'nickels' },
  { cents: 1, one: 'penny', many: 'pennies' },
];
const money = (cents) => `$${(cents / 100).toFixed(2)}`;
const coinWords = (n, coin) => `${n} ${n === 1 ? coin.one : coin.many}`;
const listWords = (parts) => (parts.length <= 1 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`);

// Counting: a handful of coins (at least two kinds), 10 to 99 cents. "Count these coins: 2 quarters, 1 dime and 3 pennies."
function countItem(rng) {
  let counts; let total;
  do {
    counts = COINS.map(() => int(rng, 0, 4));
    counts[0] = int(rng, 0, 3);
    total = COINS.reduce((s, c, i) => s + c.cents * counts[i], 0);
  } while (total < 10 || total > 99 || counts.filter(Boolean).length < 2);
  const parts = COINS.map((c, i) => (counts[i] ? coinWords(counts[i], c) : null)).filter(Boolean);
  return { prompt: `Count these coins: ${listWords(parts)}. How much money is it?`, answer: money(total), layout: 'inline' };
}

// The fewest coins for an amount (the greedy method is exact for quarters, dimes, nickels and pennies)
function fewestItem(rng) {
  const cents = int(rng, 5, 99);
  let left = cents;
  const parts = COINS.map((c) => { const n = Math.floor(left / c.cents); left -= n * c.cents; return n ? coinWords(n, c) : null; }).filter(Boolean);
  return { prompt: `Show ${money(cents)} with the fewest coins.`, answer: listWords(parts), layout: 'inline' };
}

// The next dollar up from an amount that is not already a whole dollar: "How much more to reach the next dollar?"
function nextItem(rng) {
  let cents;
  do { cents = int(rng, 101, 998); } while (cents % 100 === 0);
  const next = (Math.floor(cents / 100) + 1) * 100;
  return { prompt: `How much more money do you need to go from ${money(cents)} to the next dollar?`, answer: money(next - cents), layout: 'inline' };
}

// Change from a total of $0.25 to $19.99. The bills offered are $1, $5, $10 and $20; most of the time the customer pays
// with the smallest bill that is more than the total, sometimes with a bigger one.
const BILLS = [100, 500, 1000, 2000];
function changeItem(rng) {
  const total = int(rng, 25, 1999);
  const options = BILLS.filter((b) => b > total);
  const paid = rng() < 0.7 ? options[0] : pick(rng, options);
  return {
    prompt: `The total is ${money(total)}. You pay with ${money(paid)}. How much change do you get back?`,
    answer: money(paid - total), layout: 'inline',
  };
}

const KINDS = {
  count: countItem,
  fewest: fewestItem,
  next: nextItem,
  change: changeItem,
};

// `count` items of the kinds given in `kinds` (picked at random for each item)
function moneyItems(rng, { kinds = Object.keys(KINDS), count = 10 } = {}) {
  const pool = kinds.filter((k) => KINDS[k]);
  if (!pool.length) return { items: [], error: 'Choose a money skill.' };
  const items = [];
  for (let i = 0; i < count; i++) items.push(KINDS[pick(rng, pool)](rng));
  return { items, error: null };
}

module.exports = { moneyItems, formatMoney: money, KINDS, COINS, countItem, fewestItem, nextItem, changeItem };
