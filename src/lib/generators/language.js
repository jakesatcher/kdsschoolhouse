'use strict';

// Language (grammar and sentence) practice for grades 1 to 5.
// Every item is built from code, so every answer key is exact. Topics alternate identify items (find or name a part)
// and correct items (fix a mistake), so a sheet always mixes the two. Topics are only offered for the grades that suit them.
const { int, pick, shuffle } = require('./rng');
const names = require('../names');

// Full first names only (no two-letter initials), so capital-letter items read naturally.
const NAMES = names.ALL.filter((n) => n.length >= 4);

const SUBJ_SING = ['The dog', 'The cat', 'The girl', 'The boy', 'The bird', 'The frog', 'The teacher', 'My dad', 'My mom', 'The farmer', 'The horse', 'The fox'];
const SUBJ_PLUR = ['The dogs', 'The cats', 'The girls', 'The boys', 'The birds', 'The frogs', 'My friends', 'The kids', 'Two foxes', 'The horses'];
const PRED_SHORT = ['ran fast', 'sat down', 'jumped high', 'slept well', 'sang a song', 'ate lunch', 'laughed a lot'];
const PRED_LONG = ['went to the park after school', 'found a shiny rock by the tree', 'drew a big picture of the sun', 'read a book in the quiet library', 'walked to school with a friend', 'made a cake for the party'];
const FOODS = ['apples', 'bananas', 'grapes', 'cookies', 'crayons', 'pencils', 'juice', 'bread', 'milk', 'carrots', 'rocks', 'shells'];

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// A subject and predicate that suit the grade (short predicates for grade 1, longer ones from grade 2 on).
function clause(rng, grade) {
  const subject = grade >= 2 && rng() < 0.35 ? pick(rng, NAMES) : pick(rng, rng() < 0.5 ? SUBJ_SING : SUBJ_PLUR);
  const predicate = grade <= 1 || (grade === 2 && rng() < 0.5) ? pick(rng, PRED_SHORT) : pick(rng, PRED_LONG);
  return { subject, predicate };
}
const sentenceOf = ({ subject, predicate }) => `${subject} ${predicate}.`;

// Each topic: an identify builder and a correct builder. Both return { instruction, prompt, answer, block }.
// block = true puts the answer on its own line (long answers); otherwise the blank follows the prompt.
const TOPICS = [
  {
    id: 'sentence-parts', name: 'Parts of a sentence', min: 1, max: 3,
    note: 'Subject (who or what) and predicate (what happens). Complete sentences and fragments.',
    identify(rng, grade) {
      const c = clause(rng, grade);
      if (rng() < 0.5) return { instruction: 'Underline the subject (who or what the sentence is about). Write it.', prompt: sentenceOf(c), answer: c.subject, block: false };
      return { instruction: 'Write the predicate (what the subject does).', prompt: sentenceOf(c), answer: c.predicate, block: false };
    },
    correct(rng, grade) {
      const c = clause(rng, grade);
      if (rng() < 0.5) return { instruction: 'This is not a complete sentence. Add a predicate to make it complete.', prompt: `${c.subject}.`, answer: sentenceOf(c), block: true };
      return { instruction: 'This is not a complete sentence. Add a subject to make it complete.', prompt: `${cap(c.predicate)}.`, answer: sentenceOf(c), block: true };
    },
  },
  {
    id: 'capitals', name: 'Capital letters', min: 1, max: 3,
    note: 'Capital letters at the start of sentences, for names and for the word I.',
    identify(rng, grade) {
      const name = pick(rng, NAMES); const c = clause(rng, grade);
      if (rng() < 0.5) return { instruction: 'Which word should start with a capital letter? Write it.', prompt: `${name.toLowerCase()} ${c.predicate}.`, answer: name.toLowerCase(), block: false };
      return { instruction: 'Which word should be a capital letter? Write it.', prompt: `Yesterday i ${c.predicate}.`, answer: 'i', block: false };
    },
    correct(rng) {
      const [a, b] = shuffle(rng, NAMES).slice(0, 2);
      const pred = pick(rng, ['went to the park', 'played a game', 'read a book', 'ate a snack']);
      return { instruction: 'Rewrite the sentence with capital letters where they belong.', prompt: `${a.toLowerCase()} and ${b.toLowerCase()} ${pred} today.`, answer: `${a} and ${b} ${pred} today.`, block: true };
    },
  },
  {
    id: 'end-marks', name: 'End punctuation', min: 1, max: 3,
    note: 'A period ends a statement, a question mark ends a question, and an exclamation point shows strong feeling.',
    identify(rng, grade) {
      const kind = pick(rng, ['statement', 'question', 'exclamation']);
      const s = kind === 'statement' ? sentenceOf(clause(rng, grade)).replace(/\.$/, '') : kind === 'question' ? pick(rng, QUESTIONS).replace(/\?$/, '') : pick(rng, EXCLAIMS).replace(/!$/, '');
      const mark = { statement: '.', question: '?', exclamation: '!' }[kind];
      return { instruction: 'Write the end mark this sentence needs: . ? or !', prompt: s, answer: mark, block: false };
    },
    correct(rng, grade) {
      if (rng() < 0.5) { const q = pick(rng, QUESTIONS); return { instruction: 'Fix the end mark. This sentence is a question.', prompt: q.replace(/\?$/, '.'), answer: q, block: true }; }
      const s = sentenceOf(clause(rng, grade));
      return { instruction: 'Fix the end mark. This sentence is a statement.', prompt: s.replace(/\.$/, '!'), answer: s, block: true };
    },
  },
  {
    id: 'sentence-types', name: 'Kinds of sentences', min: 1, max: 3,
    note: 'Statements, questions, commands and exclamations, and how to change a statement into a question.',
    identify(rng) {
      const [kind, s] = pick(rng, [
        ['statement', 'We went to the park.'], ['question', 'Can we go to the park?'], ['command', 'Please close the door.'], ['exclamation', 'What a fun day!'],
        ['statement', 'The sun is hot today.'], ['command', 'Put your books away.'], ['question', 'Where is my hat?'], ['exclamation', 'We won the game!'],
      ]);
      return { instruction: 'What kind of sentence is this? Write statement, question, command or exclamation.', prompt: s, answer: kind, block: false };
    },
    correct(rng) {
      const [statement, question] = pick(rng, QUESTION_PAIRS);
      return { instruction: 'Change this statement into a question.', prompt: statement, answer: question, block: true };
    },
  },
  {
    id: 'parts-of-speech', name: 'Nouns, verbs and adjectives', min: 1, max: 3,
    note: 'Name the noun (a person, place or thing), the verb (an action word) or the adjective (a describing word).',
    identify(rng) {
      const adj = pick(rng, ['big', 'red', 'happy', 'little', 'shiny']); const noun = pick(rng, ['dog', 'cat', 'ball', 'bird', 'frog']);
      const verb = pick(rng, ['runs', 'jumps', 'sleeps', 'hops', 'sings']);
      const [want, label] = pick(rng, [['noun', 'a person, place or thing'], ['verb', 'an action word'], ['adjective', 'a describing word']]);
      const answer = { noun, verb, adjective: adj }[want];
      return { instruction: `Write the ${want} (${label}).`, prompt: `The ${adj} ${noun} ${verb}.`, answer, block: false };
    },
    correct(rng) {
      const [present, past] = pick(rng, [['runs', 'ran'], ['jumps', 'jumped'], ['sleeps', 'slept'], ['hops', 'hopped'], ['sings', 'sang']]);
      const adj = pick(rng, ['big', 'red', 'happy']); const noun = pick(rng, ['dog', 'cat', 'bird']);
      return { instruction: 'Rewrite the sentence, changing the verb to past tense.', prompt: `The ${adj} ${noun} ${present}.`, answer: `The ${adj} ${noun} ${past}.`, block: true };
    },
  },
  {
    id: 'subject-verb', name: 'Subject and verb agreement', min: 2, max: 5,
    note: 'Singular subjects take the -s verb (the dog runs); plural subjects take the plain verb (the dogs run).',
    identify(rng) {
      const [base, s] = pick(rng, VERB_PAIRS); const plural = rng() < 0.5;
      const subj = pick(rng, plural ? SUBJ_PLUR : SUBJ_SING);
      const place = pick(rng, ['in the park', 'after school', 'on the rug']);
      return { instruction: 'Choose the verb that agrees with the subject. Write it.', prompt: `${subj} (${base} / ${s}) ${place}.`, answer: plural ? base : s, block: false };
    },
    correct(rng) {
      const [base, s] = pick(rng, VERB_PAIRS); const plural = rng() < 0.5;
      const subj = pick(rng, plural ? SUBJ_PLUR : SUBJ_SING); const place = pick(rng, ['in the park', 'after school', 'on the rug']);
      const right = plural ? base : s; const wrong = plural ? s : base;
      return { instruction: 'Fix the verb so it agrees with the subject.', prompt: `${subj} ${wrong} ${place}.`, answer: `${subj} ${right} ${place}.`, block: true };
    },
  },
  {
    id: 'apostrophes', name: 'Apostrophes', min: 3, max: 5,
    note: 'Apostrophes show a contraction (don\'t) or ownership (the dog\'s bowl).',
    identify(rng) {
      if (rng() < 0.5) {
        const [wrong, , sentence] = pick(rng, CONTRACTIONS);
        return { instruction: 'Write the word that needs an apostrophe.', prompt: sentence.replace('{}', wrong), answer: wrong, block: false };
      }
      const [noun, thing, rest] = pick(rng, POSSESSIVES);
      return { instruction: 'Write the word that needs an apostrophe to show who owns the thing.', prompt: `The ${noun}s ${thing} ${rest}.`, answer: `${noun}s`, block: false };
    },
    correct(rng) {
      if (rng() < 0.5) {
        const [wrong, right, sentence] = pick(rng, CONTRACTIONS);
        return { instruction: 'Add the apostrophe in the right place.', prompt: sentence.replace('{}', wrong), answer: sentence.replace('{}', right), block: true };
      }
      const [noun, thing, rest] = pick(rng, POSSESSIVES);
      return { instruction: 'Add the apostrophe to show who owns the thing.', prompt: `The ${noun}s ${thing} ${rest}.`, answer: `The ${noun}'s ${thing} ${rest}.`, block: true };
    },
  },
  {
    id: 'commas-series', name: 'Commas in a list', min: 3, max: 5,
    note: 'Use a comma between items in a list and before the word "and".',
    identify(rng) {
      const list = shuffle(rng, FOODS).slice(0, 3);
      if (rng() < 0.5) return { instruction: 'Does this sentence have a list that needs commas? Write yes or no.', prompt: `We bought ${list[0]} ${list[1]} and ${list[2]}.`, answer: 'yes', block: false };
      return { instruction: 'Does this sentence have a list that needs commas? Write yes or no.', prompt: `We bought ${list[0]} today.`, answer: 'no', block: false };
    },
    correct(rng) {
      const [a, b, c] = shuffle(rng, FOODS).slice(0, 3);
      return { instruction: 'Add the commas to the list.', prompt: `We bought ${a} ${b} and ${c}.`, answer: `We bought ${a}, ${b}, and ${c}.`, block: true };
    },
  },
  {
    id: 'compound', name: 'Joining sentences', min: 4, max: 5,
    note: 'Two sentences can be joined with a comma and and, but or or.',
    identify(rng) {
      const a = pick(rng, ['The sun is up', 'It is raining', 'The bus is late', 'The cake is hot']);
      const b = pick(rng, ['we can go outside', 'the dog is wet', 'we will wait here', 'it is time to eat']);
      const conj = pick(rng, ['and', 'but', 'or']);
      return { instruction: 'Write the joining word that connects the two ideas.', prompt: `${a}, ${conj} ${b}.`, answer: conj, block: false };
    },
    correct(rng) {
      const [n1, n2] = shuffle(rng, NAMES).slice(0, 2);
      const [f1, f2] = shuffle(rng, FOODS).slice(0, 2);
      return { instruction: 'Join the two sentences into one with a comma and "and".', prompt: `${n1} likes ${f1}. ${n2} likes ${f2}.`, answer: `${n1} likes ${f1}, and ${n2} likes ${f2}.`, block: true };
    },
  },
  {
    id: 'run-ons', name: 'Run-on sentences', min: 3, max: 5,
    note: 'Two sentences run together with no period between them.',
    identify(rng, grade) {
      const a = sentenceOf(clause(rng, grade)); const b = sentenceOf(clause(rng, grade));
      if (rng() < 0.5) return { instruction: 'Is this a run-on sentence? Write yes or no.', prompt: `${a.slice(0, -1)} ${b}`, answer: 'yes', block: false };
      return { instruction: 'Is this a run-on sentence? Write yes or no.', prompt: a, answer: 'no', block: false };
    },
    correct(rng, grade) {
      const a = sentenceOf(clause(rng, grade)); const b = sentenceOf(clause(rng, grade));
      return { instruction: 'Fix the run-on. Make two sentences.', prompt: `${a.slice(0, -1)} ${b}`, answer: `${a} ${b}`, block: true };
    },
  },
];

const QUESTIONS = ['Where is the park?', 'Can we play outside?', 'Did Maya find the rock?', 'What is your name?', 'Will the bus come soon?', 'Do you like pizza?'];
const EXCLAIMS = ['What a fun day!', 'Look out!', 'We won the game!', 'That is so cool!'];
const QUESTION_PAIRS = [
  ['You can play outside.', 'Can you play outside?'], ['Dad is at work.', 'Is Dad at work?'], ['They are going home.', 'Are they going home?'],
  ['We can see the moon.', 'Can we see the moon?'], ['She has a red bike.', 'Does she have a red bike?'], ['The bus is here.', 'Is the bus here?'],
];
const VERB_PAIRS = [['run', 'runs'], ['jump', 'jumps'], ['sing', 'sings'], ['play', 'plays'], ['swim', 'swims'], ['hop', 'hops'], ['read', 'reads'], ['eat', 'eats']];
// [wrong spelling, right spelling, sentence with {} where the word goes]
const CONTRACTIONS = [
  ['dont', "don't", 'We {} have school today.'], ['cant', "can't", 'I {} find my shoe.'], ['wont', "won't", 'It {} rain today.'],
  ['isnt', "isn't", 'The park {} far.'], ['didnt', "didn't", 'We {} see the bus.'],
];
// [owner, thing, rest]: "The dogs ball is red." -> "The dog's ball is red."
const POSSESSIVES = [['dog', 'ball', 'is red'], ['cat', 'bowl', 'is empty'], ['girl', 'book', 'is open'], ['bird', 'nest', 'is small'], ['teacher', 'desk', 'is clean']];

const topicById = (id) => TOPICS.find((t) => t.id === id) || null;
const topicsFor = (grade) => TOPICS.filter((t) => grade >= t.min && grade <= t.max);

// Makes `count` items for one topic, alternating identify and correct, with no repeated prompts.
function language(rng, { topic, grade = 3, count = 10 }) {
  const t = topicById(topic);
  if (!t) return { items: [], error: 'Choose a language topic.' };
  if (grade < t.min || grade > t.max) return { items: [], error: `${t.name} is for grades ${t.min} to ${t.max}.` };
  const items = []; const seen = new Set();
  for (let tries = 0; items.length < count && tries < count * 30; tries++) {
    const i = items.length;
    const made = i % 2 === 0 ? t.identify(rng, grade) : t.correct(rng, grade);
    if (seen.has(made.prompt)) continue;
    seen.add(made.prompt);
    items.push({ ...made, kind: i % 2 === 0 ? 'identify' : 'correct' });
  }
  return { items, error: null, topic: t };
}

module.exports = { language, topicById, topicsFor, TOPICS, NAMES };
