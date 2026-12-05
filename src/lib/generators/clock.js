'use strict';

// Telling time on an analog clock: hour, half hour, quarter hour, every 5 minutes, or to the minute.
// Hour and minute hands only (no second hand). Every item is built here, so the SVG is generated from numbers only.
const { int, pick } = require('./rng');

const HOUR_WORDS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty'];
const numWord = (n) => (n < 20 ? ONES[n] : n % 10 ? `${TENS[Math.floor(n / 10)]}-${ONES[n % 10]}` : TENS[Math.floor(n / 10)]);
const minutesWord = (n) => (n === 1 ? 'one minute' : `${numWord(n)} minutes`);
const digital = (h, m) => `${h}:${String(m).padStart(2, '0')}`;

// The minutes each option can use. Hours are always 1 to 12.
const MINUTES = {
  hour: [0],
  half: [30],
  quarter: [15, 45],
  five: Array.from({ length: 12 }, (_, i) => i * 5),
  minute: Array.from({ length: 60 }, (_, i) => i),
};

// "three o'clock", "half past three", "quarter to four", "five minutes past two", "twenty-five minutes to six"
function timeWords(h, m) {
  const here = HOUR_WORDS[h % 12];
  const next = HOUR_WORDS[(h % 12) + 1 === 12 ? 0 : (h % 12) + 1];
  if (m === 0) return `${here} o'clock`;
  if (m === 30) return `half past ${here}`;
  if (m === 15) return `quarter past ${here}`;
  if (m === 45) return `quarter to ${next}`;
  if (m < 30) return `${minutesWord(m)} past ${here}`;
  return `${minutesWord(60 - m)} to ${next}`;
}

// The SVG clock face: 60 ticks (every fifth one longer), numerals 1 to 12, an hour hand and a minute hand.
// Attributes only (no style attributes), so it works under the site's content security policy.
function clockSvg(h, m) {
  const at = (deg, len) => {
    const r = (deg * Math.PI) / 180;
    return [(50 + len * Math.sin(r)).toFixed(2), (50 - len * Math.cos(r)).toFixed(2)];
  };
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const big = i % 5 === 0;
    const [x1, y1] = at(i * 6, big ? 39 : 43);
    const [x2, y2] = at(i * 6, 46);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#111" stroke-width="${big ? 2 : 0.8}"/>`;
  }).join('');
  const numerals = Array.from({ length: 12 }, (_, i) => {
    const k = i + 1;
    const [x, y] = at(k * 30, 30);
    return `<text x="${x}" y="${(Number(y) + 3.2).toFixed(2)}" text-anchor="middle" font-size="10" font-family="Andika, Arial, sans-serif" fill="#111">${k}</text>`;
  }).join('');
  const [hx, hy] = at(((h % 12) + m / 60) * 30, 22);
  const [mx, my] = at(m * 6, 34);
  const label = `Clock showing ${digital(h, m)}`;
  return `<svg class="clock" viewBox="0 0 100 100" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">`
    + `<circle cx="50" cy="50" r="47" fill="none" stroke="#111" stroke-width="2"/>${ticks}${numerals}`
    + `<line x1="50" y1="50" x2="${hx}" y2="${hy}" stroke="#111" stroke-width="4.5" stroke-linecap="round"/>`
    + `<line x1="50" y1="50" x2="${mx}" y2="${my}" stroke="#111" stroke-width="2.6" stroke-linecap="round"/>`
    + '<circle cx="50" cy="50" r="2.6" fill="#111"/></svg>';
}

// Items for one option: "read" (show a clock, write the digital time) or "words" (a digital time, write it in words).
function clockItems(rng, { minutes = 'minute', kind = 'mixed', count = 10 }) {
  const allowed = MINUTES[minutes] || MINUTES.minute;
  const items = [];
  for (let i = 0; i < count; i++) {
    const h = int(rng, 1, 12);
    const m = pick(rng, allowed);
    const k = kind === 'mixed' ? (rng() < 0.5 ? 'read' : 'words') : kind;
    if (k === 'read') {
      items.push({ instruction: 'Write the time shown on the clock.', prompt: 'What time is it?', svg: clockSvg(h, m), answer: digital(h, m), layout: 'clock' });
    } else {
      items.push({ prompt: `Write ${digital(h, m)} in words.`, answer: timeWords(h, m), layout: 'inline' });
    }
  }
  return items;
}

module.exports = { clockItems, clockSvg, timeWords, digital, MINUTES, numWord };
