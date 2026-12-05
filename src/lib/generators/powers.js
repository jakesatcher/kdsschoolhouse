'use strict';

// Powers of 10 (grade 5): multiply a decimal by a power of 10 (the decimal point moves to the right), read 10 to a power
// as a number, and write a large number as a number times a power of 10. Exponents run from 1 to 9.
// prompt is the plain text (used for layout and checks); promptHtml and answerHtml use <sup> for the exponent and are
// built here only, from numbers, so nothing from the page is ever put into HTML.
const { int, pick } = require('./rng');
const { fmt } = require('./math');

const sup = (n) => `10<sup>${n}</sup>`;

// a = m / 10^d, with m not ending in 0 (so the decimal is never 2.0 or 5.0). Standard form is m x 10^(n - d), a whole number when n >= d.
function decimalA(rng) {
  const d = int(rng, 1, 2);
  let m;
  do { m = d === 1 ? int(rng, 11, 99) : int(rng, 101, 999); } while (m % 10 === 0);
  return { m, d, a: (m / 10 ** d).toFixed(d) };
}

// The three kinds of powers-of-10 item. Each returns { instruction?, prompt, promptHtml?, answer, answerHtml?, layout }.
const KINDS = {
  // 5.8 x 10^8 = 580,000,000
  multiply(rng) {
    const { m, d, a } = decimalA(rng);
    const n = int(rng, d, 9);
    return { prompt: `${a} × 10^${n} =`, promptHtml: `${a} × ${sup(n)} =`, answer: fmt(m * 10 ** (n - d)), layout: 'inline' };
  },
  // 10^5 = 100,000
  exponent(rng) {
    const n = int(rng, 1, 9);
    return { prompt: `10^${n} =`, promptHtml: `${sup(n)} =`, answer: fmt(10 ** n), layout: 'inline' };
  },
  // 580,000,000 = 5.8 x 10^8
  write(rng) {
    const { m, d, a } = decimalA(rng);
    const n = int(rng, d, 9);
    const value = m * 10 ** (n - d);
    return { prompt: `Write ${fmt(value)} as a decimal times a power of 10.`, answer: `${a} × 10^${n}`, answerHtml: `${a} × ${sup(n)}`, layout: 'inline' };
  },
};
const KIND_IDS = Object.keys(KINDS);

// `count` items of one kind (or a random mix when kind is 'mixed')
function powers(rng, { kind = 'mixed', count = 10 }) {
  const items = [];
  for (let i = 0; i < count; i++) {
    const k = kind === 'mixed' ? pick(rng, KIND_IDS) : kind;
    if (!KINDS[k]) return { items: [], error: 'Choose a kind of powers of 10 problem.' };
    items.push(KINDS[k](rng));
  }
  return { items, error: null };
}

module.exports = { powers, KINDS, KIND_IDS, sup, decimalA };
