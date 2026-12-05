'use strict';

// Language (grammar and sentence) practice at three levels:
//   Beginner: short sentences with common words, for early readers.
//   Intermediate: sentences of about 6 to 9 words.
//   Advanced: longer sentences with more than one idea (clauses joined with because, so, when, and but).
// Every sentence is an everyday one from school, home, the store or the park. Every item is built from code, so every
// answer key is exact. Topics alternate identify items (find or name a part) and correct items (fix a mistake).
const { pick, shuffle } = require('./rng');
const names = require('../names');

const LEVELS = [
  { id: 'beginner', name: 'Beginner', note: 'Short sentences with common words.' },
  { id: 'intermediate', name: 'Intermediate', note: 'Sentences of about 6 to 9 words.' },
  { id: 'advanced', name: 'Advanced', note: 'Longer sentences with more than one idea.' },
];
const LEVEL_IDS = LEVELS.map((l) => l.id);
const levelName = (id) => (LEVELS.find((l) => l.id === id) || { name: id }).name;

// Full first names only (no two-letter initials), so capital-letter items read naturally.
const NAMES = names.ALL.filter((n) => n.length >= 4);

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
// [subject, predicate] pairs; the sentence is the subject, a space, the predicate and a period
const pair = ([subject, predicate]) => ({ subject, predicate });
const sentenceOf = ({ subject, predicate }) => `${subject} ${predicate}.`;
const listNoCommas = (list) => `${list.slice(0, -1).join(' ')} and ${list[list.length - 1]}`;
const listWithCommas = (list) => `${list.slice(0, -1).join(', ')}, and ${list[list.length - 1]}`;

// ---------- everyday sentence pools, one set per level ----------
const SENT = {
  beginner: [
    ['Sam', 'has a red ball'], ['Mia', 'likes her cat'], ['The dog', 'runs fast'], ['The cat', 'sleeps on the bed'],
    ['Dad', 'drives the car'], ['We', 'eat lunch at noon'], ['The bus', 'comes at eight'], ['The bird', 'sings in the tree'],
    ['Mom', 'reads a book'], ['The baby', 'laughs a lot'], ['I', 'like the snow'], ['My friend', 'plays with me'],
    ['The fish', 'swims in the pond'], ['Grandma', 'bakes bread'], ['The sun', 'is hot today'], ['We', 'wash our hands'],
    ['The girls', 'jump rope'], ['Ben', 'brushes his teeth'], ['The teacher', 'reads to us'], ['My dog', 'digs a hole'],
    ['The cows', 'eat grass'], ['Tom', 'got a new bike'], ['The rain', 'stopped at noon'],
  ],
  intermediate: [
    ['My sister', 'plays the piano after dinner'], ['The dog', 'chased a squirrel around the yard'], ['Our class', 'visited the farm last Friday'],
    ['Dad', 'makes pancakes on Saturday mornings'], ['The bus', 'was late because of the rain'], ['Maya', 'packed a lunch for the field trip'],
    ['The kids', 'built a sandcastle at the beach'], ['My grandma', 'grows tomatoes in her garden'], ['The nurse', 'checked my temperature this morning'],
    ['We', 'walked to the library after school'], ['The coach', 'gave the team a water break'], ['Jake', 'lost his favorite pencil at school'],
    ['The baker', 'sells bread at the market downtown'], ['My cousins', 'visit us every summer in July'], ['Ava', 'finished her homework before dinner'],
    ['The class', 'cleaned the room before the party'],
  ],
  advanced: [
    ['The soccer team', 'practiced in the gym after the rain stopped'],
    ['My mom', 'bought new shoes for the school trip, even though they were expensive'],
    ['The farmer', 'planted corn in the spring so the family would have food in the fall'],
    ['Our neighbors', 'repainted their old fence during the long summer weekend'],
    ['The librarian', 'read the new book to the children while they sat on the rug'],
    ['Ben', 'carried the heavy box up the stairs before his mother came home'],
    ['The scientists', 'measured the temperature of the water every hour for a week'],
    ['My brother', 'studied for the spelling test, but he still missed two words'],
    ['The hikers', 'followed the trail carefully because the path was wet and slippery'],
    ['The orchestra', 'played a long concert, and the audience clapped for many minutes'],
  ],
};
// Two sentences that can be joined, run together or compared: [first sentence, second sentence starting with a capital]
const JOIN = {
  beginner: [
    ['Maya likes apples.', 'She likes bananas too.'], ['We went to the park.', 'We played on the slide.'],
    ['The sun is out.', 'It is warm today.'], ['Dad made soup.', 'It was hot and good.'],
  ],
  intermediate: [
    ['My brother made pancakes for breakfast.', 'He burned the first one.'], ['The soccer game started at ten.', 'The field was muddy from the rain.'],
    ['Our class planted seeds in the garden.', 'We will check them every day.'], ['The library was closed for the holiday.', 'We walked to the park instead.'],
  ],
  advanced: [
    ['The library closes early on Sundays.', 'We should return our books before noon.'], ['Dad fixed the bike chain in the garage.', 'Then he took it for a short ride.'],
    ['The farmer checked the weather every morning.', 'Her plans changed when the rain arrived.'],
    ['The choir practiced for hours before the concert.', 'The singers were tired but happy at the end.'],
  ],
};
const QUESTIONS = {
  beginner: ['Is it time to eat?', 'Do you like pizza?', 'Where is my hat?', 'Can we go outside?'],
  intermediate: ['Did Maya finish her homework?', 'What time does the bus come?', 'Can we bring our lunch on the trip?'],
  advanced: ['Would you like to help us plant the garden this weekend?', 'Did the scientists finish measuring the water yet?', 'Why did the orchestra stop playing so early?'],
};
const EXCLAIMS = {
  beginner: ['What a nice dog!', 'We won!', 'Look out!'],
  intermediate: ['The show was so funny tonight!', 'That snow is so deep!'],
  advanced: ['What a beautiful sunset we watched from the hill!', 'The bus is leaving right now, so hurry!'],
};
// [kind, sentence] for the sentence-kinds topic
const TYPES = {
  beginner: [['statement', 'We have a dog.'], ['question', 'Do you have a dog?'], ['command', 'Sit down, please.'], ['exclamation', 'What a nice dog!'], ['statement', 'Mom is home.'], ['command', 'Wash your hands.'], ['question', 'Is it time to eat?'], ['exclamation', 'We won!']],
  intermediate: [['statement', 'We walked to the library after school.'], ['question', 'Did you finish your homework last night?'], ['command', 'Please put your books away before lunch.'], ['exclamation', 'The show was so funny tonight!'], ['statement', 'The store opens at nine in the morning.'], ['command', 'Turn off the lights when you leave the room.'], ['question', 'Can we bring our own lunch on the trip?'], ['exclamation', 'That snow is so deep!']],
  advanced: [['statement', 'After the storm passed, the neighbors cleaned up the fallen branches together.'], ['question', 'Would you like to help us plant the garden this weekend?'], ['command', 'Please finish reading the chapter before you start the quiz.'], ['exclamation', 'What a beautiful sunset we watched from the hill!']],
};
// [statement, question] pairs
const QPAIRS = {
  beginner: [['Dad is home.', 'Is Dad home?'], ['You can swim.', 'Can you swim?'], ['The bus is here.', 'Is the bus here?']],
  intermediate: [['They are going to the game.', 'Are they going to the game?'], ['She has a red bike.', 'Does she have a red bike?'], ['We can see the moon tonight.', 'Can we see the moon tonight?']],
  advanced: [['The library is open until six on Saturday.', 'Is the library open until six on Saturday?'], ['Your sister finished her science project early.', 'Did your sister finish her science project early?'], ['The new teacher knows every student by name.', 'Does the new teacher know every student by name?']],
};
// [adjective, noun, verb, rest of the sentence]
const PARTS = {
  beginner: [['big', 'dog', 'runs', 'fast'], ['red', 'ball', 'rolls', 'down the hill'], ['happy', 'cat', 'sleeps', 'on the bed']],
  intermediate: [['tall', 'tree', 'grows', 'near our house'], ['soft', 'blanket', 'covers', 'the sleeping baby'], ['loud', 'bell', 'rings', 'at noon every day']],
  advanced: [['quiet', 'library', 'opens', 'at nine on weekdays'], ['bright', 'sun', 'warms', 'the wet grass in spring']],
};
// [present sentence, past-tense sentence]
const PAST = {
  beginner: [['Sam walks home.', 'Sam walked home.'], ['Mom bakes bread.', 'Mom baked bread.'], ['The cat sleeps.', 'The cat slept.'], ['I play ball.', 'I played ball.'], ['Dad drives the car.', 'Dad drove the car.']],
  intermediate: [['My sister sings in the school choir.', 'My sister sang in the school choir.'], ['The students draw pictures of the ocean.', 'The students drew pictures of the ocean.'], ['Our class visits the farm every spring.', 'Our class visited the farm every spring.'], ['The baby eats her lunch quickly.', 'The baby ate her lunch quickly.'], ['The team plays a game on Friday.', 'The team played a game on Friday.']],
  advanced: [['The farmer grows corn and beans on her land.', 'The farmer grew corn and beans on her land.'], ['My brother writes a letter to our grandmother every week.', 'My brother wrote a letter to our grandmother every week.'], ['The coach teaches the team to listen carefully.', 'The coach taught the team to listen carefully.'], ['Ava buys a new pair of boots before the storm.', 'Ava bought a new pair of boots before the storm.'], ['The students hide their lunches in their desks.', 'The students hid their lunches in their desks.']],
};
const SUBJ_SING = { beginner: ['The dog', 'My cat', 'Dad', 'The baby', 'Mom'], intermediate: ['My sister', 'Our teacher', 'The farmer', 'The bus driver', 'Grandpa'], advanced: ['My older brother', 'The new neighbor', 'The little girl down the street', 'The school nurse'] };
const SUBJ_PLUR = { beginner: ['The dogs', 'My cats', 'The girls', 'The boys', 'My friends', 'The kids'], intermediate: ['The students', 'Our neighbors', 'My cousins', 'Two boys', 'The players'], advanced: ['The hikers', 'The scientists', 'My cousins from the city', 'The students in the band'] };
// [base verb, -s verb, rest of the sentence]
const VERBS = {
  beginner: [['play', 'plays', 'with a ball'], ['eat', 'eats', 'lunch at noon'], ['run', 'runs', 'fast'], ['sleep', 'sleeps', 'late on Sundays']],
  intermediate: [['sing', 'sings', 'in the school choir'], ['read', 'reads', 'before bed every night'], ['swim', 'swims', 'at the lake on Sundays'], ['draw', 'draws', 'pictures of horses'], ['play', 'plays', 'the piano after dinner']],
  advanced: [['help', 'helps', 'with the cooking every Sunday afternoon'], ['wash', 'washes', 'the dishes after every family dinner'], ['watch', 'watches', 'the stars from the back porch each night'], ['visit', 'visits', 'the museum on the first Friday of each month']],
};
// Event words for "I" sentences (past tense, so "Yesterday I ..." reads correctly)
const I_PRED = {
  beginner: ['ate lunch at noon', 'played ball at recess', 'read a book'],
  intermediate: ['walked to the library after school', 'finished my homework early'],
  advanced: ['helped my grandmother bake bread for the party', 'found a lost puppy near the park gate'],
};
const NAME_PRED = {
  beginner: ['went to the park', 'played a game'],
  intermediate: ['walked to the library', 'ate lunch at the park'],
  advanced: ['visited the science museum', 'practiced soccer in the rain'],
};
// [wrong spelling, right spelling, sentence with {} where the word goes]
const CONTR = {
  beginner: [['dont', "don't", 'We {} have school.'], ['cant', "can't", 'I {} see it.'], ['isnt', "isn't", 'It {} my turn.']],
  intermediate: [['didnt', "didn't", 'We {} see the parade downtown.'], ['isnt', "isn't", 'The store {} open on holidays.'], ['wont', "won't", 'It {} rain much this week.']],
  advanced: [['couldnt', "couldn't", 'Even after the long practice, we {} finish the puzzle before dinner.'], ['shouldnt', "shouldn't", 'You {} leave your bike in the rain all night.'], ['doesnt', "doesn't", 'The new bus route {} stop near the library, so we walk.']],
};
// [owner, thing, rest]: "The dogs bowl is empty." -> "The dog's bowl is empty."
const POSS = {
  beginner: [['dog', 'bowl', 'is empty'], ['cat', 'food', 'is gone']],
  intermediate: [['teacher', 'desk', 'is clean'], ['farmer', 'truck', 'is parked by the barn'], ['girl', 'backpack', 'is blue']],
  advanced: [['neighbor', 'dog', 'barked all night'], ['coach', 'whistle', 'is lost somewhere on the field'], ['dentist', 'office', 'is closed on Mondays']],
};
// A list of three or four things and the words that start the sentence
const COMMA = {
  beginner: { frame: 'We bought', items: ['apples', 'bread', 'milk', 'juice', 'grapes'], n: 3 },
  intermediate: { frame: 'For lunch we packed', items: ['sandwiches', 'apples', 'juice', 'cookies', 'crackers'], n: 4 },
  advanced: { frame: 'Our backpacks held', items: ['a map', 'a compass', 'a flashlight', 'a jacket', 'a water bottle'], n: 4 },
};

// Each topic: an identify builder and a correct builder. Both take (rng, level) and return { instruction, prompt, answer, block }.
// block = true puts the answer on its own line (long answers); otherwise the blank follows the prompt.
const TOPICS = [
  {
    id: 'sentence-parts', name: 'Parts of a sentence',
    note: 'Subject (who or what) and predicate (what happens). Complete sentences and fragments.',
    identify(rng, level) {
      const c = pair(pick(rng, SENT[level]));
      if (rng() < 0.5) return { instruction: 'Write the subject (who or what the sentence is about).', prompt: sentenceOf(c), answer: c.subject, block: false };
      return { instruction: 'Write the predicate (what the subject does).', prompt: sentenceOf(c), answer: c.predicate, block: false };
    },
    correct(rng, level) {
      const c = pair(pick(rng, SENT[level]));
      if (rng() < 0.5) return { instruction: 'This is not a complete sentence. Add a predicate to make it complete.', prompt: `${c.subject}.`, answer: sentenceOf(c), block: true };
      return { instruction: 'This is not a complete sentence. Add a subject to make it complete.', prompt: `${cap(c.predicate)}.`, answer: sentenceOf(c), block: true };
    },
  },
  {
    id: 'capitals', name: 'Capital letters',
    note: 'Capital letters at the start of sentences, for names and for the word I.',
    identify(rng, level) {
      // a real sentence with its first letter lowercased: the student writes the first word with its capital letter
      if (rng() < 0.5) {
        const s = sentenceOf(pair(pick(rng, SENT[level])));
        return { instruction: 'Which word should start with a capital letter? Write it with the capital.', prompt: lowerFirst(s), answer: cap(s.split(' ')[0]), block: false };
      }
      return { instruction: 'Which word should be a capital letter? Write it with the capital.', prompt: `Yesterday i ${pick(rng, I_PRED[level])}.`, answer: 'I', block: false };
    },
    correct(rng, level) {
      const [a, b] = shuffle(rng, NAMES).slice(0, 2);
      const pred = pick(rng, NAME_PRED[level]);
      return { instruction: 'Rewrite the sentence with capital letters where they belong.', prompt: `${a.toLowerCase()} and ${b.toLowerCase()} ${pred} today.`, answer: `${a} and ${b} ${pred} today.`, block: true };
    },
  },
  {
    id: 'end-marks', name: 'End punctuation',
    note: 'A period ends a statement, a question mark ends a question, and an exclamation point shows strong feeling.',
    identify(rng, level) {
      const kind = pick(rng, ['statement', 'question', 'exclamation']);
      const s = kind === 'statement' ? sentenceOf(pair(pick(rng, SENT[level]))).replace(/\.$/, '')
        : kind === 'question' ? pick(rng, QUESTIONS[level]).replace(/\?$/, '') : pick(rng, EXCLAIMS[level]).replace(/!$/, '');
      const mark = { statement: '.', question: '?', exclamation: '!' }[kind];
      return { instruction: 'Write the end mark this sentence needs: . ? or !', prompt: s, answer: mark, block: false };
    },
    correct(rng, level) {
      if (rng() < 0.5) { const q = pick(rng, QUESTIONS[level]); return { instruction: 'Fix the end mark. This sentence is a question.', prompt: q.replace(/\?$/, '.'), answer: q, block: true }; }
      const s = sentenceOf(pair(pick(rng, SENT[level])));
      return { instruction: 'Fix the end mark. This sentence is a statement.', prompt: s.replace(/\.$/, '!'), answer: s, block: true };
    },
  },
  {
    id: 'sentence-types', name: 'Kinds of sentences',
    note: 'Statements, questions, commands and exclamations, and how to change a statement into a question.',
    identify(rng, level) {
      const [kind, s] = pick(rng, TYPES[level]);
      return { instruction: 'What kind of sentence is this? Write statement, question, command or exclamation.', prompt: s, answer: kind, block: false };
    },
    correct(rng, level) {
      const [statement, question] = pick(rng, QPAIRS[level]);
      return { instruction: 'Change this statement into a question.', prompt: statement, answer: question, block: true };
    },
  },
  {
    id: 'parts-of-speech', name: 'Nouns, verbs and adjectives',
    note: 'Name the noun (a person, place or thing), the verb (an action word) or the adjective (a describing word).',
    identify(rng, level) {
      const [adj, noun, verb, rest] = pick(rng, PARTS[level]);
      const [want, label] = pick(rng, [['noun', 'a person, place or thing'], ['verb', 'an action word'], ['adjective', 'a describing word']]);
      const answer = { noun, verb, adjective: adj }[want];
      return { instruction: `Write the ${want} (${label}).`, prompt: `The ${adj} ${noun} ${verb} ${rest}.`, answer, block: false };
    },
    correct(rng, level) {
      const [present, past] = pick(rng, PAST[level]);
      return { instruction: 'Rewrite the sentence, changing the verb to past tense.', prompt: present, answer: past, block: true };
    },
  },
  {
    id: 'subject-verb', name: 'Subject and verb agreement',
    note: 'Singular subjects take the -s verb (the dog runs); plural subjects take the plain verb (the dogs run).',
    identify(rng, level) {
      const [base, s, rest] = pick(rng, VERBS[level]);
      const plural = rng() < 0.5;
      const subj = pick(rng, plural ? SUBJ_PLUR[level] : SUBJ_SING[level]);
      return { instruction: 'Choose the verb that agrees with the subject. Write it.', prompt: `${subj} (${base} / ${s}) ${rest}.`, answer: plural ? base : s, block: false };
    },
    correct(rng, level) {
      const [base, s, rest] = pick(rng, VERBS[level]);
      const plural = rng() < 0.5;
      const subj = pick(rng, plural ? SUBJ_PLUR[level] : SUBJ_SING[level]);
      const right = plural ? base : s; const wrong = plural ? s : base;
      return { instruction: 'Fix the verb so it agrees with the subject.', prompt: `${subj} ${wrong} ${rest}.`, answer: `${subj} ${right} ${rest}.`, block: true };
    },
  },
  {
    id: 'apostrophes', name: 'Apostrophes',
    note: 'Apostrophes show a contraction (don\'t) or ownership (the dog\'s bowl).',
    identify(rng, level) {
      if (rng() < 0.5) {
        const [wrong, , sentence] = pick(rng, CONTR[level]);
        return { instruction: 'Write the word that needs an apostrophe.', prompt: sentence.replace('{}', wrong), answer: wrong, block: false };
      }
      const [noun, thing, rest] = pick(rng, POSS[level]);
      return { instruction: 'Write the word that needs an apostrophe to show who owns the thing.', prompt: `The ${noun}s ${thing} ${rest}.`, answer: `${noun}s`, block: false };
    },
    correct(rng, level) {
      if (rng() < 0.5) {
        const [wrong, right, sentence] = pick(rng, CONTR[level]);
        return { instruction: 'Add the apostrophe in the right place.', prompt: sentence.replace('{}', wrong), answer: sentence.replace('{}', right), block: true };
      }
      const [noun, thing, rest] = pick(rng, POSS[level]);
      return { instruction: 'Add the apostrophe to show who owns the thing.', prompt: `The ${noun}s ${thing} ${rest}.`, answer: `The ${noun}'s ${thing} ${rest}.`, block: true };
    },
  },
  {
    id: 'commas-series', name: 'Commas in a list',
    note: 'Use a comma between items in a list and before the word "and".',
    identify(rng, level) {
      const { frame, items, n } = COMMA[level];
      const list = shuffle(rng, items).slice(0, n);
      if (rng() < 0.5) return { instruction: 'Does this sentence have a list that needs commas? Write yes or no.', prompt: `${frame} ${listNoCommas(list)}.`, answer: 'yes', block: false };
      return { instruction: 'Does this sentence have a list that needs commas? Write yes or no.', prompt: `${frame} ${list[0]}.`, answer: 'no', block: false };
    },
    correct(rng, level) {
      const { frame, items, n } = COMMA[level];
      const list = shuffle(rng, items).slice(0, n);
      return { instruction: 'Add the commas to the list.', prompt: `${frame} ${listNoCommas(list)}.`, answer: `${frame} ${listWithCommas(list)}.`, block: true };
    },
  },
  {
    id: 'compound', name: 'Joining sentences',
    note: 'Two sentences can be joined with a comma and and, or with a comma and but.',
    identify(rng, level) {
      const [a, b] = pick(rng, JOIN[level]);
      const conj = pick(rng, ['and', 'but']);
      return { instruction: 'Write the joining word that connects the two ideas.', prompt: `${a.slice(0, -1)}, ${conj} ${lowerFirst(b)}`, answer: conj, block: false };
    },
    correct(rng, level) {
      const [a, b] = pick(rng, JOIN[level]);
      return { instruction: 'Join the two sentences into one with a comma and "and".', prompt: `${a} ${b}`, answer: `${a.slice(0, -1)}, and ${lowerFirst(b)}`, block: true };
    },
  },
  {
    id: 'run-ons', name: 'Run-on sentences',
    note: 'Two sentences run together with no period between them.',
    identify(rng, level) {
      const [a, b] = pick(rng, JOIN[level]);
      if (rng() < 0.5) return { instruction: 'Is this a run-on sentence? Write yes or no.', prompt: `${a.slice(0, -1)} ${b}`, answer: 'yes', block: false };
      return { instruction: 'Is this a run-on sentence? Write yes or no.', prompt: a, answer: 'no', block: false };
    },
    correct(rng, level) {
      const [a, b] = pick(rng, JOIN[level]);
      return { instruction: 'Fix the run-on. Make two sentences.', prompt: `${a.slice(0, -1)} ${b}`, answer: `${a} ${b}`, block: true };
    },
  },
];

const topicById = (id) => TOPICS.find((t) => t.id === id) || null;

// Keeps the levels that were chosen, in the order Beginner, Intermediate, Advanced. Nothing chosen means all three.
function parseLevels(raw) {
  const chosen = [].concat(raw || []).map(String);
  const ids = LEVEL_IDS.filter((id) => chosen.includes(id));
  return ids.length ? ids : LEVEL_IDS.slice();
}

// Makes `count` items for one topic, alternating identify and correct, cycling through the chosen levels,
// with no repeated prompts. Each item records its level.
function language(rng, { topic, levels = LEVEL_IDS, count = 10 }) {
  const t = topicById(topic);
  if (!t) return { items: [], error: 'Choose a language skill.' };
  const chosen = parseLevels(levels);
  const items = []; const seen = new Set();
  for (let tries = 0; items.length < count && tries < count * 30; tries++) {
    const i = items.length;
    // each level gets an identify item and a correct item in turn (a pair per level), so no level is only one kind
    const level = chosen[Math.floor(i / 2) % chosen.length];
    const kind = i % 2 === 0 ? 'identify' : 'correct';
    const made = kind === 'identify' ? t.identify(rng, level) : t.correct(rng, level);
    if (seen.has(made.prompt)) continue;
    seen.add(made.prompt);
    items.push({ ...made, kind, level });
  }
  return { items, error: null, topic: t, levels: chosen };
}

module.exports = { language, topicById, parseLevels, levelName, TOPICS, LEVELS, LEVEL_IDS, NAMES };
