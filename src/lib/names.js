'use strict';

// Character names for stories, word problems and practice sentences. The bank is a fixed list chosen by the school:
// 16 boys, 16 girls and 13 teachers (Ms ...). Every name in the bank is equally likely to be picked, so the teachers
// appear as often as any student. Names are plain letters (teacher names add "Ms "), so they print the same everywhere.
const BOYS = [
  'Aleks', 'Luis', 'Kingston', 'Dorian', 'Michael', 'LJ', 'AJ', 'Alexavier', 'Angel', 'DeBray', 'Camden', 'Logan', 'Gabe', 'Malakai', 'Malakye', 'Hayden',
];
const GIRLS = [
  'Estella', 'Elivia', 'Angie', 'Addie', 'Maddison', 'Meelah', 'Magda', 'Serenity', 'Valarie', 'Bella', 'Lillian', 'Darcy', 'Evelyn', 'Ava', 'Isabella', 'Hadley',
];
const TEACHERS = [
  'Ms Hice', 'Ms Scruggs', 'Ms Moore', 'Ms Koproski', 'Ms Little', 'Ms Jett', 'Ms Coleman', 'Ms Hurwitz', 'Ms Brooke', 'Ms Lovinggood', 'Ms Holmes', 'Ms Turner', 'Ms Satcher',
];

const GENDER = {};
BOYS.forEach((n) => { GENDER[n] = 'm'; });
GIRLS.forEach((n) => { GENDER[n] = 'f'; });
TEACHERS.forEach((n) => { GENDER[n] = 'f'; });
const ALL = [...BOYS, ...GIRLS, ...TEACHERS];

// Names already used on the sheet being built, so one worksheet does not repeat a name until the banks run low.
// Cleared at the start of every sheet, so the same seed always gives the same sheet.
const used = new Set();
const resetSheet = () => used.clear();

// n distinct names (every name in the bank equally likely) from the banks, never repeating one already used on this sheet
function pickNames(rng, n = 3) {
  const out = [];
  while (out.length < n) {
    let pool = ALL.filter((x) => !used.has(x) && !out.includes(x));
    if (!pool.length) { used.clear(); pool = ALL.filter((x) => !out.includes(x)); }
    const name = pool[Math.floor(rng() * pool.length)];
    out.push(name); used.add(name);
  }
  return out;
}
// A few names from each bank, for prompts that ask the AI to write the story itself
function promptNames(rng, boys = 4, girls = 4, teachers = 2) {
  const take = (list, k) => { const copy = [...list]; const out = []; while (out.length < k && copy.length) out.push(copy.splice(Math.floor(rng() * copy.length), 1)[0]); return out; };
  return { boys: take(BOYS, boys), girls: take(GIRLS, girls), teachers: take(TEACHERS, teachers) };
}

module.exports = { BOYS, GIRLS, TEACHERS, ALL, GENDER, pickNames, promptNames, resetSheet };
