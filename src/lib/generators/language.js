'use strict';

// Language (grammar and sentence) practice at three levels:
//   Beginner: short sentences with common words, for early readers.
//   Intermediate: sentences of about 6 to 9 words.
//   Advanced: longer sentences with more than one idea (clauses joined with because, so, when, and but).
// Every sentence is an everyday one from school, home, the store or the park, written in the present, past or future
// tense. Every item is built from code, so every answer key is exact. Topics alternate identify items (find or name
// a part) and correct items (fix a mistake), and the tense cycles present, past, future across each worksheet.
const { pick, shuffle } = require('./rng');
const names = require('../names');

const LEVELS = [
  { id: 'beginner', name: 'Beginner', note: 'Short sentences with common words.' },
  { id: 'intermediate', name: 'Intermediate', note: 'Sentences of about 6 to 9 words.' },
  { id: 'advanced', name: 'Advanced', note: 'Longer sentences with more than one idea.' },
];
const LEVEL_IDS = LEVELS.map((l) => l.id);
const levelName = (id) => (LEVELS.find((l) => l.id === id) || { name: id }).name;

// Plain single first names only (no initials, no "Ms" titles, no DeBray-style capitals), so capital-letter items read naturally.
const NAMES = names.ALL.filter((n) => /^[A-Z][a-z]{3,}$/.test(n));

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const listNoCommas = (list) => `${list.slice(0, -1).join(' ')} and ${list[list.length - 1]}`;
const listWithCommas = (list) => `${list.slice(0, -1).join(', ')}, and ${list[list.length - 1]}`;

// ---------- tense ----------
const TENSES = ['present', 'past', 'future'];
// Where each tense sits in a [subject, present, past, future] row, or in a [present, past, future] row (index 0 = present)
const TENSE_IDX = { present: 0, past: 1, future: 2 };
// Time phrases that match each tense, for the capital-letter items
const TIME = {
  present: ['every day', 'on Saturdays', 'most mornings'],
  past: ['yesterday', 'last night', 'this morning'],
  future: ['tomorrow', 'next week', 'this weekend'],
};
// Pool rows that carry their tense in the last place: entries with a matching tense, or all of them if none match
const tenseOf = (row) => row[row.length - 1];
const tensed = (pool, tense) => { const m = pool.filter((r) => tenseOf(r) === tense); return m.length ? m : pool; };

// Picks an entry this worksheet has not used yet. When every entry has been used, any entry may repeat.
// `used` is a Set that one language() call shares across all of its items.
function fresh(rng, pool, used) {
  const open = pool.filter((x) => !used.has(x));
  const choice = pick(rng, open.length ? open : pool);
  used.add(choice);
  return choice;
}

// A record holds what one worksheet has already used. Mixed practice shares one record across its language skills,
// so a sentence cannot repeat between two skills on the same sheet.
function createRecord() {
  return { used: new Set(), seen: new Set(), scenes: [] };
}

// ---------- repeat check: the scene words of an item ----------
// Two items on one sheet may not share a scene word, so one scene cannot appear twice in any wording.
// Names, pronouns, filler words and time words are ignored, and verb forms are reduced to a base form (ate -> eat).
const NAME_WORDS = new Set(names.ALL.flatMap((n) => n.toLowerCase().split(" ")));
const SCENE_STOP = new Set(('the a an and or was is are were be been to of in on at for with from by after before every each this that it its they them their '
  + 'we our us i my me you your he she his her him has had have did do does not but so then when because than very too all some one two three four five six '
  + 'seven eight nine ten who what where why how there here also just yet still only any about into over under up out down off again more most much many can could '
  + 'will would should may might must let lets dont cant isnt wasnt today yesterday tonight tomorrow day morning night week weekend last next').split(' '));
const IRREGULAR = { ate: 'eat', eaten: 'eat', had: 'have', has: 'have', went: 'go', goes: 'go', ran: 'run', drew: 'draw', rode: 'ride', sang: 'sing', sat: 'sit', saw: 'see', came: 'come', took: 'take', made: 'make', bought: 'buy', flew: 'fly', drove: 'drive', grew: 'grow', knew: 'know', wrote: 'write', taught: 'teach', caught: 'catch', hid: 'hide', built: 'build', found: 'find', told: 'tell', felt: 'feel', began: 'begin', cooked: 'cook', slept: 'sleep', swam: 'swim', kept: 'keep', left: 'leave', lost: 'lose', fed: 'feed', rang: 'ring', dug: 'dig', hopped: 'hop', kicked: 'kick', got: 'get', gave: 'give', rose: 'rise', lit: 'light', smelt: 'smell', fell: 'fall' };
function stem(w) {
  if (IRREGULAR[w]) return IRREGULAR[w];
  for (const suf of ['ing', 'ed', 'es', 's']) if (w.length > suf.length + 3 && w.endsWith(suf)) return w.slice(0, -suf.length);
  return w;
}
function sceneWords(prompt) {
  return new Set(prompt.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/)
    .filter((w) => w.length >= 3 && !SCENE_STOP.has(w) && !NAME_WORDS.has(w)).map(stem));
}
// The largest number of scene words that `words` shares with one earlier item on the sheet
function mostShared(earlier, words) {
  let most = 0;
  for (const other of earlier) {
    let n = 0;
    for (const w of words) if (other.has(w)) n++;
    if (n > most) most = n;
  }
  return most;
}

// ---------- everyday sentence pools ----------
// SENT rows: [subject, present, past, future]. The sentence is the subject, a space and the predicate for the tense.
const SENT = {
  beginner: [
    ['Sam', 'has a red ball', 'had a red ball', 'will have a red ball'],
    ['Mia', 'likes her cat', 'liked her cat', 'will like her cat'],
    ['The dog', 'runs fast', 'ran fast', 'will run fast'],
    ['The cat', 'sleeps on the bed', 'slept on the bed', 'will sleep on the bed'],
    ['Dad', 'drives the car', 'drove the car', 'will drive the car'],
    ['We', 'eat a snack at noon', 'ate a snack at noon', 'will eat a snack at noon'],
    ['The bus', 'comes at eight', 'came at eight', 'will come at eight'],
    ['The bird', 'sings in the tree', 'sang in the tree', 'will sing in the tree'],
    ['Mom', 'reads a book', 'read a book', 'will read a book'],
    ['The baby', 'laughs a lot', 'laughed a lot', 'will laugh a lot'],
    ['I', 'like the snow', 'liked the snow', 'will like the snow'],
    ['My friend', 'plays with me', 'played with me', 'will play with me'],
    ['The fish', 'swims in the pond', 'swam in the pond', 'will swim in the pond'],
    ['Grandma', 'bakes bread', 'baked bread', 'will bake bread'],
    ['The sun', 'is hot', 'was hot', 'will be hot'],
    ['We', 'wash our hands', 'washed our hands', 'will wash our hands'],
    ['The girls', 'jump rope', 'jumped rope', 'will jump rope'],
    ['Ben', 'brushes his teeth', 'brushed his teeth', 'will brush his teeth'],
    ['The teacher', 'reads to us', 'read to us', 'will read to us'],
    ['My dog', 'digs a hole', 'dug a hole', 'will dig a hole'],
    ['The cows', 'eat grass', 'ate grass', 'will eat grass'],
    ['Tom', 'has a new bike', 'had a new bike', 'will have a new bike'],
    ['The rain', 'stops at noon', 'stopped at noon', 'will stop at noon'],
    ['The frog', 'hops on a log', 'hopped on a log', 'will hop on a log'],
    ['Lily', 'draws a flower', 'drew a flower', 'will draw a flower'],
    ['The puppy', 'chews a new toy', 'chewed a new toy', 'will chew a new toy'],
    ['My brother', 'climbs the big tree', 'climbed the big tree', 'will climb the big tree'],
    ['Our teacher', 'writes on the board', 'wrote on the board', 'will write on the board'],
    ['The duck', 'swims in the lake', 'swam in the lake', 'will swim in the lake'],
    ['Jack', 'kicks the ball', 'kicked the ball', 'will kick the ball'],
    ['I', 'see a red bug', 'saw a red bug', 'will see a red bug'],
    ['We', 'ride the bus to school', 'rode the bus to school', 'will ride the bus to school'],
    ['Nana', 'knits a warm hat', 'knitted a warm hat', 'will knit a warm hat'],
    ['The horse', 'eats hay in the barn', 'ate hay in the barn', 'will eat hay in the barn'],
    ['Sara', 'sits by the window', 'sat by the window', 'will sit by the window'],
    ['The man', 'buys milk at the store', 'bought milk at the store', 'will buy milk at the store'],
    ['My baby sister', 'naps in the afternoon', 'napped in the afternoon', 'will nap in the afternoon'],
    ['The school', 'opens at eight', 'opened at eight', 'will open at eight'],
    ['Kim', 'packs her backpack', 'packed her backpack', 'will pack her backpack'],
    ['The truck', 'goes down the road', 'went down the road', 'will go down the road'],
    ['The kids', 'play tag at recess', 'played tag at recess', 'will play tag at recess'],
    ['We', 'read in the library', 'read in the library', 'will read in the library'],
    ['Grandpa', 'fixes the fence', 'fixed the fence', 'will fix the fence'],
    ['The lamp', 'is on the desk', 'was on the desk', 'will be on the desk'],
    ['The apples', 'are red and sweet', 'were red and sweet', 'will be red and sweet'],
    ['Ray', 'gets a new hat', 'got a new hat', 'will get a new hat'],
    ['The clock', 'ticks on the wall', 'ticked on the wall', 'will tick on the wall'],
    ['I', 'love my dog', 'loved my dog', 'will love my dog'],
    ['The bell', 'rings at three', 'rang at three', 'will ring at three'],
    ['Chen', 'draws a big sun', 'drew a big sun', 'will draw a big sun'],
  ],
  intermediate: [
    ['My sister', 'plays the piano after dinner', 'played the piano after dinner', 'will play the piano after dinner'],
    ['The dog', 'chases a squirrel around the yard', 'chased a squirrel around the yard', 'will chase a squirrel around the yard'],
    ['Our class', 'visits the farm every spring', 'visited the farm last spring', 'will visit the farm next spring'],
    ['Dad', 'makes pancakes on Saturday mornings', 'made pancakes on Saturday morning', 'will make pancakes on Saturday morning'],
    ['The bus', 'is late because of the rain', 'was late because of the rain', 'will be late because of the rain'],
    ['Maya', 'packs a lunch for the field trip', 'packed a lunch for the field trip', 'will pack a lunch for the field trip'],
    ['The kids', 'build a sandcastle at the beach', 'built a sandcastle at the beach', 'will build a sandcastle at the beach'],
    ['My grandma', 'grows tomatoes in her garden', 'grew tomatoes in her garden', 'will grow tomatoes in her garden'],
    ['The nurse', 'checks my temperature every morning', 'checked my temperature this morning', 'will check my temperature tomorrow morning'],
    ['We', 'walk to the library after school', 'walked to the library after school', 'will walk to the library after school'],
    ['The coach', 'gives the team a water break', 'gave the team a water break', 'will give the team a water break'],
    ['Jake', 'loses his favorite pencil at school', 'lost his favorite pencil at school', 'will lose his favorite pencil at school'],
    ['The baker', 'sells bread at the market downtown', 'sold bread at the market downtown', 'will sell bread at the market downtown'],
    ['My cousins', 'visit us every summer in July', 'visited us last summer in July', 'will visit us next summer in July'],
    ['Ava', 'finishes her homework before dinner', 'finished her homework before dinner', 'will finish her homework before dinner'],
    ['The class', 'cleans the room before the party', 'cleaned the room before the party', 'will clean the room before the party'],
    ['Our family', 'drives to the lake on Fridays', 'drove to the lake on Friday', 'will drive to the lake on Friday'],
    ['The librarian', 'helps me find a good mystery', 'helped me find a good mystery', 'will help me find a good mystery'],
    ['My uncle', 'fixes the leaky faucet in the kitchen', 'fixed the leaky faucet in the kitchen', 'will fix the leaky faucet in the kitchen'],
    ['The art teacher', 'hangs our paintings in the hall', 'hung our paintings in the hall', 'will hang our paintings in the hall'],
    ['Leo', 'rakes the leaves in the front yard', 'raked the leaves in the front yard', 'will rake the leaves in the front yard'],
    ['The mail carrier', 'brings letters to our door each day', 'brought letters to our door yesterday', 'will bring letters to our door tomorrow'],
    ['Our school', 'hosts a book fair every spring', 'hosted a book fair last spring', 'will host a book fair next spring'],
    ['The chef', 'makes a big pot of vegetable soup', 'made a big pot of vegetable soup', 'will make a big pot of vegetable soup'],
    ['Kayla', 'rides her new scooter to the park', 'rode her new scooter to the park', 'will ride her new scooter to the park'],
    ['The firefighters', 'visit our class on Tuesdays', 'visited our class on Tuesday', 'will visit our class on Tuesday'],
    ['My little brother', 'spills his juice on the rug', 'spilled his juice on the rug', 'will spill his juice on the rug'],
    ['The players', 'warm up before the game starts', 'warmed up before the game started', 'will warm up before the game starts'],
    ['Grandpa', 'takes us fishing at the creek', 'took us fishing at the creek', 'will take us fishing at the creek'],
    ['The store', 'sells fresh fruit and vegetables', 'sold fresh fruit and vegetables', 'will sell fresh fruit and vegetables'],
    ['Eli', 'forgets his lunch money at home', 'forgot his lunch money at home', 'will forget his lunch money at home'],
    ['The students', 'plant tomatoes in the school garden', 'planted tomatoes in the school garden', 'will plant tomatoes in the school garden'],
    ['Our neighbor', 'walks her dog every morning', 'walked her dog yesterday morning', 'will walk her dog tomorrow morning'],
    ['The painter', 'covers the old fence with blue paint', 'covered the old fence with blue paint', 'will cover the old fence with blue paint'],
    ['My teacher', 'reads a funny story during recess', 'read a funny story during recess', 'will read a funny story during recess'],
    ['The train', 'arrives at the station ten minutes late', 'arrived at the station ten minutes late', 'will arrive at the station ten minutes late'],
    ['Nia', 'writes a thank-you note to her aunt', 'wrote a thank-you note to her aunt', 'will write a thank-you note to her aunt'],
    ['The farmers', 'harvest the corn before the first frost', 'harvested the corn before the first frost', 'will harvest the corn before the first frost'],
  ],
  advanced: [
    ['The soccer team', 'practices in the gym after the rain stops', 'practiced in the gym after the rain stopped', 'will practice in the gym after the rain stops'],
    ['My mom', 'buys new shoes for the school trip, even though they are expensive', 'bought new shoes for the school trip, even though they were expensive', 'will buy new shoes for the school trip, even though they will be expensive'],
    ['The farmer', 'plants corn in the spring so the family has food in the fall', 'planted corn in the spring so the family had food in the fall', 'will plant corn in the spring so the family will have food in the fall'],
    ['Our neighbors', 'repaint their old fence during the long summer weekend', 'repainted their old fence during the long summer weekend', 'will repaint their old fence during the long summer weekend'],
    ['The librarian', 'reads the new book to the children while they sit on the rug', 'read the new book to the children while they sat on the rug', 'will read the new book to the children while they sit on the rug'],
    ['Ben', 'carries the heavy box up the stairs before his mother comes home', 'carried the heavy box up the stairs before his mother came home', 'will carry the heavy box up the stairs before his mother comes home'],
    ['The scientists', 'measure the temperature of the water every hour for a week', 'measured the temperature of the water every hour for a week', 'will measure the temperature of the water every hour for a week'],
    ['My brother', 'studies for the spelling test, but he still misses two words', 'studied for the spelling test, but he still missed two words', 'will study for the spelling test, but he will still miss two words'],
    ['The hikers', 'follow the trail carefully because the path is wet and slippery', 'followed the trail carefully because the path was wet and slippery', 'will follow the trail carefully because the path will be wet and slippery'],
    ['The orchestra', 'plays a long concert, and the audience claps for many minutes', 'played a long concert, and the audience clapped for many minutes', 'will play a long concert, and the audience will clap for many minutes'],
    ['The new teacher', 'learns the name of every student in the class before the first week', 'learned the name of every student in the class before the first week', 'will learn the name of every student in the class before the first week'],
    ['My aunt', 'drives us to the beach so we can watch the sunrise', 'drove us to the beach so we could watch the sunrise', 'will drive us to the beach so we can watch the sunrise'],
    ['The painters', 'finish the mural on the school wall before the open house', 'finished the mural on the school wall before the open house', 'will finish the mural on the school wall before the open house'],
    ['Our team', 'loses the game, but we learn a lot about teamwork', 'lost the game, but we learned a lot about teamwork', 'will lose the game, but we will learn a lot about teamwork'],
    ['The bakery', 'sells out of bread early because the line is so long', 'sold out of bread early because the line was so long', 'will sell out of bread early because the line will be so long'],
    ['Priya', 'saves her allowance for three months to buy a new bicycle', 'saved her allowance for three months to buy a new bicycle', 'will save her allowance for three months to buy a new bicycle'],
    ['The city council', 'votes to build a new playground near the river', 'voted to build a new playground near the river', 'will vote to build a new playground near the river'],
    ['My cousins', 'camp by the lake and cook dinner over a small fire', 'camped by the lake and cooked dinner over a small fire', 'will camp by the lake and cook dinner over a small fire'],
    ['The pilot', 'announces that the flight will land a few minutes early', 'announced that the flight would land a few minutes early', 'will announce that the flight will land a few minutes early'],
    ['Our class', 'writes letters to the mayor about the broken crosswalk on Main Street', 'wrote letters to the mayor about the broken crosswalk on Main Street', 'will write letters to the mayor about the broken crosswalk on Main Street'],
    ['The gardener', 'pulls weeds from the flower beds before the rain starts', 'pulled weeds from the flower beds before the rain started', 'will pull weeds from the flower beds before the rain starts'],
    ['The team captain', 'asks everyone to stretch before the long run', 'asked everyone to stretch before the long run', 'will ask everyone to stretch before the long run'],
    ['Marcus', 'reads three chapters of the novel before he goes to sleep', 'read three chapters of the novel before he went to sleep', 'will read three chapters of the novel before he goes to sleep'],
    ['The dentist', 'explains how to brush and floss every single day', 'explained how to brush and floss every single day', 'will explain how to brush and floss every single day'],
    ['The museum guide', 'shows us the ancient pottery and tells us where it was found', 'showed us the ancient pottery and told us where it was found', 'will show us the ancient pottery and tell us where it was found'],
    ['My grandmother', 'teaches me how to knit a scarf during the long winter', 'taught me how to knit a scarf during the long winter', 'will teach me how to knit a scarf during the long winter'],
    ['The students', 'work in pairs to solve the math problems on the board', 'worked in pairs to solve the math problems on the board', 'will work in pairs to solve the math problems on the board'],
    ['Our principal', 'announces the winners of the reading contest during assembly', 'announced the winners of the reading contest during assembly', 'will announce the winners of the reading contest during assembly'],
    ['The truck driver', 'delivers the new furniture to the store before noon', 'delivered the new furniture to the store before noon', 'will deliver the new furniture to the store before noon'],
    ['Elena', 'practices the piano for an hour before her recital begins', 'practiced the piano for an hour before her recital began', 'will practice the piano for an hour before her recital begins'],
    ['The storm', 'knocks out the power, so we light candles in the kitchen', 'knocked out the power, so we lit candles in the kitchen', 'will knock out the power, so we will light candles in the kitchen'],
  ],
};
// The predicate of a SENT row for a tense
const predicateOf = (row, tense) => row[1 + TENSE_IDX[tense]];

// Joined pairs: [first sentence, second sentence, joining word, tense]. The joining word is "and" when the ideas add up
// and "but" when they contrast. The second sentence starts with a capital in the pool and is lowercased when joined.
const JOIN = {
  beginner: [
    ['Maya likes apples.', 'She likes bananas too.', 'and', 'present'], ['I like cats.', 'My sister likes dogs.', 'but', 'present'],
    ['Tom has a bike.', 'He rides it to school.', 'and', 'present'], ['Sam can jump high.', 'He cannot reach the top shelf.', 'but', 'present'],
    ['The cat is sleeping.', 'The dog is awake.', 'but', 'present'],
    ['We went to the pool.', 'We played on the slide.', 'and', 'past'], ['I wanted to play outside.', 'It was raining.', 'but', 'past'],
    ['Dad made soup.', 'It was hot and good.', 'and', 'past'], ['Ben had a red ball.', 'He lost it at the park.', 'and', 'past'],
    ['The bus was late.', 'We still got to school on time.', 'but', 'past'], ['We ate pizza for dinner.', 'We had ice cream too.', 'and', 'past'],
    ['We will go to the park.', 'We will play on the slide.', 'and', 'future'], ['It will rain tomorrow.', 'We will stay inside.', 'but', 'future'],
    ['Mom will bake bread.', 'We will eat it with soup.', 'and', 'future'],
  ],
  intermediate: [
    ['My brother made pancakes for breakfast.', 'He burned the first one.', 'but', 'past'],
    ['The soccer game started at ten.', 'The field was muddy from the rain.', 'but', 'past'],
    ['The library was closed for the holiday.', 'We walked to the park instead.', 'but', 'past'],
    ['Ava studied for the test.', 'She got a good grade.', 'and', 'past'], ['The movie was long.', 'Everyone stayed awake until the end.', 'but', 'past'],
    ['The store was crowded on Saturday.', 'We bought our groceries on Friday.', 'and', 'past'],
    ['The choir practices all week.', 'They still lose the first game.', 'but', 'present'],
    ['Jake packs his bag early.', 'He forgets his water bottle.', 'but', 'present'],
    ['The school play will start at seven.', 'Tickets will cost five dollars each.', 'and', 'future'],
    ['Our class will visit the farm next month.', 'We will bring our notebooks and pencils.', 'and', 'future'],
    ['The museum will be closed on Monday.', 'We will walk to the beach instead.', 'but', 'future'],
    ['The farm stand will open at seven tomorrow.', 'Most of the bread will sell out by noon.', 'but', 'future'],
  ],
  advanced: [
    ['The library closes early on Sundays.', 'We should return our books before noon.', 'and', 'present'],
    ['The farmer checks the weather every morning.', 'The rain still arrives earlier than she expects.', 'but', 'present'],
    ['The museum offers free tours on weekends.', 'Visitors can ask questions about the exhibits.', 'and', 'present'],
    ['My cousin wants to join the swim team.', 'Her parents say she has to finish her chores first.', 'but', 'present'],
    ['Dad fixed the bike chain in the garage.', 'Then he took it for a short ride.', 'and', 'past'],
    ['The choir practiced for hours before the concert.', 'The singers were tired but happy at the end.', 'and', 'past'],
    ['The hikers reached the top of the hill.', 'They stopped to rest and enjoy the view.', 'and', 'past'],
    ['We planned a picnic for Saturday.', 'The forecast called for heavy rain all day.', 'but', 'past'],
    ['The students studied all week for the test.', 'Most of them still felt nervous when it started.', 'but', 'past'],
    ['The new bakery opened downtown last week.', 'Its cinnamon rolls sold out before noon.', 'and', 'past'],
    ['The farmers will plant corn in the spring.', 'They will wait for weeks for the seeds to sprout.', 'and', 'future'],
    ['The scouts will build a volcano for the science fair.', 'It will not erupt the way they hoped.', 'but', 'future'],
    ['The swimmers will train every morning.', 'The water will feel cold at first.', 'but', 'future'],
    ['Our town will add a new playground near the river.', 'The families who live nearby will visit it every evening.', 'and', 'future'],
  ],
};

// Questions and exclamations: [text, tense]
const QUESTIONS = {
  beginner: [
    ['Is it time to eat?', 'present'], ['Do you like pizza?', 'present'], ['Where is my hat?', 'present'], ['Can we go outside?', 'present'],
    ['Is the dog hungry?', 'present'], ['What is your name?', 'present'], ['Did you feed the cat?', 'past'], ['Did the dog eat its food?', 'past'],
    ['Did you have fun at the park?', 'past'], ['Will you come to the park with us?', 'future'], ['Will it rain tomorrow?', 'future'],
    ['Will we go to the park next week?', 'future'],
  ],
  intermediate: [
    ['What time does the bus come?', 'present'], ['Can we bring our cameras on the trip?', 'present'], ['Has the store opened yet?', 'present'],
    ['Why does the bell ring so early?', 'present'], ['Did Maya finish her homework?', 'past'], ['Where did you put the library book?', 'past'],
    ['Who won the game on Friday?', 'past'], ['Did your class visit the farm?', 'past'], ['Did the baker sell all the bread?', 'past'],
    ['Will it snow before the holiday?', 'future'], ['Will the bus be late on Monday?', 'future'], ['Are we going to the museum next week?', 'future'],
  ],
  advanced: [
    ['Could you help me carry these boxes up to the third floor?', 'present'], ['Why does the library close so early on Sundays?', 'present'],
    ['Which bus should we take to reach the museum before noon?', 'present'], ['Did the scientists finish measuring the water yet?', 'past'],
    ['Why did the orchestra stop playing so early?', 'past'], ['How long did the hikers wait at the top before they went down?', 'past'],
    ['Would you like to help us plant the garden this weekend?', 'future'], ['Will you finish the chapter before the quiz on Monday?', 'future'],
    ['Will the scientists finish the study by next spring?', 'future'], ['How many students will join the choir next year?', 'future'],
  ],
};
const EXCLAIMS = {
  beginner: [
    ['What a nice dog!', 'present'], ['Look out!', 'present'], ['Happy birthday!', 'present'], ['Stop it!', 'present'], ['Wow, that is big!', 'present'],
    ['We won!', 'past'], ['I did it!', 'past'], ['We will win!', 'future'], ['The bus will be here soon!', 'future'],
  ],
  intermediate: [
    ['That snow is so deep!', 'present'], ['What a great day at the beach!', 'present'], ['Look at the rainbow over the hill!', 'present'],
    ['The cookies smell so good!', 'present'], ['The show was so funny last night!', 'past'], ['We finally found the lost puppy!', 'past'],
    ['The farm trip will be so much fun!', 'future'], ['Our team will win the game next week!', 'future'],
  ],
  advanced: [
    ['The bus is leaving right now, so hurry!', 'present'], ['What a beautiful sunset we watched from the hill!', 'past'],
    ['The whole team cheered when the final goal went in!', 'past'], ['What a surprise it was to see the parade come down our street!', 'past'],
    ['The whole town will celebrate when the new bridge opens!', 'future'], ['The concert will start at seven, so please hurry!', 'future'],
  ],
};
// [kind, sentence, tense] for the sentence-kinds topic (commands are present, as they are given now)
const TYPES = {
  beginner: [
    ['statement', 'We have a dog.', 'present'], ['question', 'Do you have a dog?', 'present'], ['command', 'Sit down, please.', 'present'],
    ['exclamation', 'What a nice dog!', 'present'], ['statement', 'Mom is home.', 'present'], ['command', 'Wash your hands.', 'present'],
    ['statement', 'The dog is in the yard.', 'present'], ['command', 'Pick up your toys, please.', 'present'], ['question', 'Do you like the snow?', 'present'],
    ['statement', 'We go to school by bus.', 'present'], ['exclamation', 'We won!', 'past'], ['statement', 'The bell rang at three.', 'past'],
    ['question', 'Where did you put my ball?', 'past'], ['exclamation', 'The cake was so good!', 'past'], ['statement', 'Dad drove us to school.', 'past'],
    ['statement', 'We will go to the park tomorrow.', 'future'], ['question', 'Will you come with us?', 'future'],
    ['exclamation', 'We will win the game!', 'future'], ['statement', 'The bus will come at eight.', 'future'],
  ],
  intermediate: [
    ['statement', 'My grandmother lives on a farm near the river.', 'present'], ['command', 'Please put your books away before the bell.', 'present'],
    ['question', 'Can we bring our own lunch on the trip?', 'present'], ['statement', 'The store opens at nine in the morning.', 'present'],
    ['command', 'Turn off the lights when you leave the room.', 'present'], ['exclamation', 'That snow is so deep!', 'present'],
    ['command', 'Wash your hands before you eat dinner.', 'present'], ['exclamation', 'The baby is finally asleep!', 'present'],
    ['statement', 'We walked to the library after school.', 'past'], ['question', 'Did you finish your homework last night?', 'past'],
    ['exclamation', 'The show was so funny last night!', 'past'], ['question', 'Did the science class finish the project yet?', 'past'],
    ['exclamation', 'What a fun day we had at the zoo!', 'past'], ['statement', 'Our bus left the parking lot at seven thirty.', 'past'],
    ['statement', 'The farmers market will open next Saturday.', 'future'], ['question', 'Are we going to the museum on Friday?', 'future'],
    ['statement', 'Our class will visit the farm in May.', 'future'], ['question', 'Will the library be open on Sunday?', 'future'],
    ['command', 'Bring a jacket because it may be cold this evening.', 'present'], ['command', 'Please read the next two pages and answer the questions.', 'present'],
  ],
  advanced: [
    ['statement', 'After the storm passed, the neighbors cleaned up the fallen branches together.', 'past'],
    ['statement', 'The school bus was late this morning because of the heavy fog.', 'past'],
    ['question', 'Why did the museum close the east wing for the whole winter?', 'past'],
    ['exclamation', 'The whole crowd cheered when the team scored the winning goal!', 'past'],
    ['question', 'Would you like to help us plant the garden this weekend?', 'future'],
    ['statement', 'The whole town will gather in the square to celebrate the new bridge.', 'future'],
    ['question', 'Would it be possible to finish the report before the meeting on Monday?', 'future'],
    ['statement', 'The new library will open next month with a reading room for children.', 'future'],
    ['command', 'Please finish reading the chapter before you start the quiz.', 'present'],
    ['question', 'Could you help me carry these heavy boxes to the car?', 'present'],
    ['command', 'Put the tools back in the box before you leave the garage.', 'present'],
    ['command', 'Before you leave, check that every window is closed and the lights are off.', 'present'],
    ['exclamation', 'The sky turns orange and pink as the sun slips behind the hills!', 'present'],
    ['statement', 'The team practices its passing drills in the cold rain for two hours.', 'present'],
  ],
};
// [statement, question, tense]
const QPAIRS = {
  beginner: [
    ['Dad is home.', 'Is Dad home?', 'present'], ['You can swim.', 'Can you swim?', 'present'], ['The bus is here.', 'Is the bus here?', 'present'],
    ['Mom is at work.', 'Is Mom at work?', 'present'], ['The dog is hungry.', 'Is the dog hungry?', 'present'],
    ['Dad had a new car.', 'Did Dad have a new car?', 'past'], ['The bell rang.', 'Did the bell ring?', 'past'],
    ['We went to the park.', 'Did we go to the park?', 'past'], ['The baby slept.', 'Did the baby sleep?', 'past'],
    ['We will go to the park.', 'Will we go to the park?', 'future'], ['It will rain.', 'Will it rain?', 'future'],
    ['Mom will bake bread.', 'Will Mom bake bread?', 'future'], ['The bus will be late.', 'Will the bus be late?', 'future'],
  ],
  intermediate: [
    ['They are going to the game.', 'Are they going to the game?', 'present'], ['She has a red bike.', 'Does she have a red bike?', 'present'],
    ['We can see the moon tonight.', 'Can we see the moon tonight?', 'present'], ['The store is open on Sunday.', 'Is the store open on Sunday?', 'present'],
    ['They walked to the park.', 'Did they walk to the park?', 'past'], ['The bus came at eight.', 'Did the bus come at eight?', 'past'],
    ['The teacher found the lost book.', 'Did the teacher find the lost book?', 'past'],
    ['We will go to the farm.', 'Will we go to the farm?', 'future'], ['Our class will see the play.', 'Will our class see the play?', 'future'],
    ['The kids will be in the gym.', 'Will the kids be in the gym?', 'future'], ['My cousin will swim across the lake.', 'Will my cousin swim across the lake?', 'future'],
    ['The store will have fresh bread.', 'Will the store have fresh bread?', 'future'],
  ],
  advanced: [
    ['The library is open until six on Saturday.', 'Is the library open until six on Saturday?', 'present'],
    ['The new teacher knows every student by name.', 'Does the new teacher know every student by name?', 'present'],
    ['The library has a new map of the city.', 'Does the library have a new map of the city?', 'present'],
    ['Your sister finished her science project early.', 'Did your sister finish her science project early?', 'past'],
    ['The hikers found a bridge over the creek.', 'Did the hikers find a bridge over the creek?', 'past'],
    ['The coach met us at the gym.', 'Did the coach meet us at the gym?', 'past'],
    ['The class finished the science project on time.', 'Did the class finish the science project on time?', 'past'],
    ['The bakers made bread before sunrise.', 'Did the bakers make bread before sunrise?', 'past'],
    ['The museum will open a new exhibit in May.', 'Will the museum open a new exhibit in May?', 'future'],
    ['The scientists will predict the storm.', 'Will the scientists predict the storm?', 'future'],
    ['The coach will meet us at the gym.', 'Will the coach meet us at the gym?', 'future'],
    ['Our class will finish the project on time.', 'Will our class finish the project on time?', 'future'],
  ],
};
// [adjective, noun, verb, rest of the sentence, tense]. Future rows give "will" verbs and are used for nouns and adjectives.
const PARTS = {
  beginner: [
    ['big', 'dog', 'runs', 'fast', 'present'], ['red', 'ball', 'rolls', 'down the hill', 'present'], ['happy', 'cat', 'sleeps', 'on the bed', 'present'],
    ['little', 'girl', 'sings', 'at the table', 'present'], ['green', 'frog', 'hops', 'into the pond', 'present'], ['new', 'bike', 'rolls', 'down our street', 'present'],
    ['tiny', 'ant', 'carried', 'a crumb to the hill', 'past'], ['loud', 'dog', 'barked', 'at the mail carrier', 'past'],
    ['brown', 'bear', 'slept', 'in the cave all winter', 'past'], ['hot', 'soup', 'cooled', 'on the table', 'past'],
    ['soft', 'pillow', 'rested', 'on my bed', 'past'], ['wet', 'puppy', 'ran', 'across the grass', 'past'],
    ['tiny', 'ant', 'will carry', 'a crumb to the hill', 'future'], ['loud', 'dog', 'will bark', 'at the mail carrier', 'future'],
    ['brown', 'bear', 'will sleep', 'in the cave all winter', 'future'], ['hot', 'soup', 'will cool', 'on the table', 'future'],
    ['soft', 'pillow', 'will rest', 'on my bed', 'future'], ['wet', 'puppy', 'will run', 'across the grass', 'future'],
  ],
  intermediate: [
    ['tall', 'tree', 'grows', 'near our house', 'present'], ['soft', 'blanket', 'covers', 'the sleeping baby', 'present'],
    ['loud', 'bell', 'rings', 'at noon every day', 'present'], ['busy', 'store', 'opens', 'at seven on Saturdays', 'present'],
    ['warm', 'bread', 'smells', 'good in the morning', 'present'], ['wide', 'river', 'flows', 'past the old mill', 'present'],
    ['shiny', 'car', 'drives', 'down Main Street', 'present'], ['quick', 'rabbit', 'hops', 'across the yard', 'present'],
    ['tall', 'tree', 'grew', 'near our house', 'past'], ['soft', 'blanket', 'covered', 'the sleeping baby', 'past'],
    ['loud', 'bell', 'rang', 'at noon yesterday', 'past'], ['busy', 'store', 'opened', 'at seven on Saturday', 'past'],
    ['warm', 'bread', 'smelled', 'good this morning', 'past'], ['wide', 'river', 'flowed', 'past the old mill', 'past'],
    ['shiny', 'car', 'drove', 'down Main Street', 'past'], ['quick', 'rabbit', 'hopped', 'across the yard', 'past'],
    ['tall', 'tree', 'will grow', 'near our house', 'future'], ['soft', 'blanket', 'will cover', 'the sleeping baby', 'future'],
    ['loud', 'bell', 'will ring', 'at noon tomorrow', 'future'], ['busy', 'store', 'will open', 'at seven on Saturday', 'future'],
    ['warm', 'bread', 'will smell', 'good tomorrow morning', 'future'], ['wide', 'river', 'will flow', 'past the old mill', 'future'],
    ['shiny', 'car', 'will drive', 'down Main Street', 'future'], ['quick', 'rabbit', 'will hop', 'across the yard', 'future'],
  ],
  advanced: [
    ['quiet', 'library', 'opens', 'at nine on weekdays', 'present'], ['bright', 'sun', 'warms', 'the wet grass in spring', 'present'],
    ['cold', 'winter', 'brings', 'strong winds to the coast', 'present'], ['noisy', 'factory', 'closes', 'at six each evening', 'present'],
    ['tiny', 'seed', 'grows', 'into a tall plant in one summer', 'present'], ['gentle', 'breeze', 'carries', 'the smell of pine across the lake', 'present'],
    ['thick', 'fog', 'covers', 'the valley every morning in fall', 'present'], ['old', 'bridge', 'crosses', 'the wide river near town', 'present'],
    ['quiet', 'library', 'opened', 'at nine on Monday', 'past'], ['bright', 'sun', 'warmed', 'the wet grass last spring', 'past'],
    ['noisy', 'factory', 'closed', 'at six last night', 'past'], ['tiny', 'seed', 'grew', 'into a tall plant last summer', 'past'],
    ['gentle', 'breeze', 'carried', 'the smell of pine across the lake', 'past'], ['thick', 'fog', 'covered', 'the valley early this morning', 'past'],
    ['old', 'bridge', 'crossed', 'the wide river near town', 'past'], ['tall', 'building', 'stood', 'beside the busy harbor', 'past'],
    ['quiet', 'library', 'will open', 'at nine on Monday', 'future'], ['bright', 'sun', 'will warm', 'the wet grass next spring', 'future'],
    ['cold', 'winter', 'will bring', 'strong winds to the coast', 'future'], ['noisy', 'factory', 'will close', 'at six tonight', 'future'],
    ['tiny', 'seed', 'will grow', 'into a tall plant next summer', 'future'], ['gentle', 'breeze', 'will carry', 'the smell of pine across the lake', 'future'],
    ['thick', 'fog', 'will cover', 'the valley tomorrow morning', 'future'], ['old', 'bridge', 'will cross', 'the wide river near town', 'future'],
  ],
};
// [present, past, future] for the parts-of-speech correct items (the sentence is given in the present)
const PAST = {
  beginner: [
    ['Sam walks home.', 'Sam walked home.', 'Sam will walk home.'], ['Mom bakes bread.', 'Mom baked bread.', 'Mom will bake bread.'],
    ['The cat sleeps.', 'The cat slept.', 'The cat will sleep.'], ['I play ball.', 'I played ball.', 'I will play ball.'],
    ['Dad drives the car.', 'Dad drove the car.', 'Dad will drive the car.'], ['Lily draws a flower.', 'Lily drew a flower.', 'Lily will draw a flower.'],
    ['The dog jumps high.', 'The dog jumped high.', 'The dog will jump high.'], ['We play outside.', 'We played outside.', 'We will play outside.'],
    ['Ben kicks the ball.', 'Ben kicked the ball.', 'Ben will kick the ball.'], ['The bird flies away.', 'The bird flew away.', 'The bird will fly away.'],
  ],
  intermediate: [
    ['My sister sings in the school choir.', 'My sister sang in the school choir.', 'My sister will sing in the school choir.'],
    ['The students draw pictures of the ocean.', 'The students drew pictures of the ocean.', 'The students will draw pictures of the ocean.'],
    ['Our class visits the farm every spring.', 'Our class visited the farm every spring.', 'Our class will visit the farm every spring.'],
    ['The baby drinks her milk quickly.', 'The baby drank her milk quickly.', 'The baby will drink her milk quickly.'],
    ['The team plays a game on Friday.', 'The team played a game on Friday.', 'The team will play a game on Friday.'],
    ['The farmer plants corn in May.', 'The farmer planted corn in May.', 'The farmer will plant corn in May.'],
    ['Maya finishes her homework before dinner.', 'Maya finished her homework before dinner.', 'Maya will finish her homework before dinner.'],
    ['The bus stops at the corner.', 'The bus stopped at the corner.', 'The bus will stop at the corner.'],
    ['We walk to school together.', 'We walked to school together.', 'We will walk to school together.'],
    ['The coach gives us water breaks.', 'The coach gave us water breaks.', 'The coach will give us water breaks.'],
  ],
  advanced: [
    ['The farmer grows corn and beans on her land.', 'The farmer grew corn and beans on her land.', 'The farmer will grow corn and beans on her land.'],
    ['My brother writes a letter to our grandmother every week.', 'My brother wrote a letter to our grandmother every week.', 'My brother will write a letter to our grandmother every week.'],
    ['The coach teaches the team to listen carefully.', 'The coach taught the team to listen carefully.', 'The coach will teach the team to listen carefully.'],
    ['Ava buys a new pair of boots before the storm.', 'Ava bought a new pair of boots before the storm.', 'Ava will buy a new pair of boots before the storm.'],
    ['The students hide their books in their desks.', 'The students hid their books in their desks.', 'The students will hide their books in their desks.'],
    ['The chef cooks a big meal for the family every Sunday.', 'The chef cooked a big meal for the family every Sunday.', 'The chef will cook a big meal for the family every Sunday.'],
    ['The nurse writes the notes after every visit.', 'The nurse wrote the notes after every visit.', 'The nurse will write the notes after every visit.'],
    ['The hikers climb the hill before the sun rises.', 'The hikers climbed the hill before the sun rose.', 'The hikers will climb the hill before the sun rises.'],
    ['Our team builds a robot for the science fair.', 'Our team built a robot for the science fair.', 'Our team will build a robot for the science fair.'],
    ['The librarian reads a story to the children at noon.', 'The librarian read a story to the children at noon.', 'The librarian will read a story to the children at noon.'],
  ],
};
const SUBJ_SING = {
  beginner: ['The dog', 'My cat', 'Dad', 'The baby', 'Mom', 'My brother', 'The frog', 'Our teacher'],
  intermediate: ['My sister', 'Our teacher', 'The farmer', 'The bus driver', 'Grandpa', 'Our neighbor', 'The librarian', 'My uncle'],
  advanced: ['My older brother', 'The new neighbor', 'The little girl down the street', 'The school nurse', 'The Spanish teacher', 'Our science teacher', 'The head chef at the diner', 'My aunt who lives in Ohio'],
};
const SUBJ_PLUR = {
  beginner: ['The dogs', 'My cats', 'The girls', 'The boys', 'My friends', 'The kids', 'The ducks', 'Two frogs'],
  intermediate: ['The students', 'Our neighbors', 'My cousins', 'Two boys', 'The players', 'The farmers', 'Our friends', 'The firefighters'],
  advanced: ['The hikers', 'The scientists', 'My cousins from the city', 'The students in the band', 'The volunteers at the shelter', 'Our parents', 'The pilots', 'The musicians in the orchestra'],
};
// [base verb, -s verb, rest of the sentence]. Agreement only shows in the present tense, so this topic stays present.
const VERBS = {
  beginner: [
    ['play', 'plays', 'with a ball'], ['eat', 'eats', 'carrots and peas'], ['run', 'runs', 'fast'], ['sleep', 'sleeps', 'late on Sundays'],
    ['jump', 'jumps', 'on the bed'], ['swim', 'swims', 'in the pool'], ['climb', 'climbs', 'the tree'], ['laugh', 'laughs', 'a lot'],
  ],
  intermediate: [
    ['sing', 'sings', 'in the school choir'], ['read', 'reads', 'before bed every night'], ['swim', 'swims', 'at the lake on Sundays'],
    ['draw', 'draws', 'pictures of horses'], ['play', 'plays', 'the piano after dinner'], ['carry', 'carries', 'the groceries inside'],
    ['wait', 'waits', 'for the bus each morning'], ['visit', 'visits', 'the library every Friday'], ['bake', 'bakes', 'bread for the bake sale'],
  ],
  advanced: [
    ['help', 'helps', 'with the cooking every Sunday afternoon'], ['wash', 'washes', 'the dishes after every family dinner'],
    ['watch', 'watches', 'the stars from the back porch each night'], ['visit', 'visits', 'the museum on the first Friday of each month'],
    ['clean', 'cleans', 'the kitchen after every party'], ['teach', 'teaches', 'the class about the ocean every spring'],
    ['practice', 'practices', 'the trumpet for an hour every day'], ['collect', 'collects', 'old coins from around the world'],
  ],
};
// Event rows for "I" sentences: [present, past, future] (the "I" is written in the sentence)
const I_PRED = {
  beginner: [
    ['ride my bike home', 'rode my bike home', 'will ride my bike home'], ['play ball at recess', 'played ball at recess', 'will play ball at recess'],
    ['read a book', 'read a book', 'will read a book'], ['draw a red bird', 'drew a red bird', 'will draw a red bird'],
    ['go to the park', 'went to the park', 'will go to the park'], ['make a card for Mom', 'made a card for Mom', 'will make a card for Mom'],
    ['swing on the big swing', 'swung on the big swing', 'will swing on the big swing'], ['feed the fish in the tank', 'fed the fish in the tank', 'will feed the fish in the tank'],
    ['jump in a pile of leaves', 'jumped in a pile of leaves', 'will jump in a pile of leaves'], ['eat soup at noon', 'ate soup at noon', 'will eat soup at noon'],
  ],
  intermediate: [
    ['walk to the library after school', 'walked to the library after school', 'will walk to the library after school'],
    ['finish my homework early', 'finished my homework early', 'will finish my homework early'], ['help Dad wash the car', 'helped Dad wash the car', 'will help Dad wash the car'],
    ['bake cookies with my sister', 'baked cookies with my sister', 'will bake cookies with my sister'],
    ['clean my room before dinner', 'cleaned my room before dinner', 'will clean my room before dinner'],
    ['make a card for my teacher', 'made a card for my teacher', 'will make a card for my teacher'], ['plant a seed in a cup', 'planted a seed in a cup', 'will plant a seed in a cup'],
    ['climb the stairs to the attic', 'climbed the stairs to the attic', 'will climb the stairs to the attic'], ['sort my marbles by color', 'sorted my marbles by color', 'will sort my marbles by color'],
  ],
  advanced: [
    ['help my grandmother bake bread for the party', 'helped my grandmother bake bread for the party', 'will help my grandmother bake bread for the party'],
    ['find a lost puppy near the park gate', 'found a lost puppy near the park gate', 'will find a lost puppy near the park gate'],
    ['write a letter to my pen pal in Canada', 'wrote a letter to my pen pal in Canada', 'will write a letter to my pen pal in Canada'],
    ['practice my piano lesson for an hour', 'practiced my piano lesson for an hour', 'will practice my piano lesson for an hour'],
    ['volunteer at the animal shelter', 'volunteered at the animal shelter', 'will volunteer at the animal shelter'],
    ['build a small kite for the science fair', 'built a small kite for the science fair', 'will build a small kite for the science fair'],
    ['carry the groceries up three flights of stairs', 'carried the groceries up three flights of stairs', 'will carry the groceries up three flights of stairs'],
    ['repaint the old bench by the lake', 'repainted the old bench by the lake', 'will repaint the old bench by the lake'],
  ],
};
// Event rows for the names in capital-letter items: [present, past, future], with no time word (TIME adds one)
const NAME_PRED = {
  beginner: [
    ['go to the park', 'went to the park', 'will go to the park'], ['play a game', 'played a game', 'will play a game'],
    ['eat a snack at recess', 'ate a snack at recess', 'will eat a snack at recess'], ['ride bikes around the block', 'rode bikes around the block', 'will ride bikes around the block'],
    ['paint at the easel', 'painted at the easel', 'will paint at the easel'], ['swim at the pool', 'swam at the pool', 'will swim at the pool'],
    ['build a sandcastle', 'built a sandcastle', 'will build a sandcastle'], ['feed the ducks at the lake', 'fed the ducks at the lake', 'will feed the ducks at the lake'],
    ['draw pictures in class', 'drew pictures in class', 'will draw pictures in class'], ['jump rope at recess', 'jumped rope at recess', 'will jump rope at recess'],
  ],
  intermediate: [
    ['walk to the library', 'walked to the library', 'will walk to the library'], ['picnic at the park', 'picnicked at the park', 'will picnic at the park'],
    ['visit the fire station', 'visited the fire station', 'will visit the fire station'], ['paint a picture at school', 'painted a picture at school', 'will paint a picture at school'],
    ['plant tomatoes in the garden', 'planted tomatoes in the garden', 'will plant tomatoes in the garden'], ['build a snowman in the yard', 'built a snowman in the yard', 'will build a snowman in the yard'],
    ['practice the piano', 'practiced the piano', 'will practice the piano'], ['rake leaves in the yard', 'raked leaves in the yard', 'will rake leaves in the yard'],
    ['hike up the hill by the farm', 'hiked up the hill by the farm', 'will hike up the hill by the farm'], ['pick apples at the orchard', 'picked apples at the orchard', 'will pick apples at the orchard'],
  ],
  advanced: [
    ['visit the science museum', 'visited the science museum', 'will visit the science museum'], ['practice soccer in the rain', 'practiced soccer in the rain', 'will practice soccer in the rain'],
    ['cook dinner for the whole family', 'cooked dinner for the whole family', 'will cook dinner for the whole family'], ['build a model boat at the lake', 'built a model boat at the lake', 'will build a model boat at the lake'],
    ['repair a bike in the garage', 'repaired a bike in the garage', 'will repair a bike in the garage'], ['sketch the mountains from the bridge', 'sketched the mountains from the bridge', 'will sketch the mountains from the bridge'],
    ['sort books for the school library', 'sorted books for the school library', 'will sort books for the school library'], ['measure rainfall in the backyard', 'measured rainfall in the backyard', 'will measure rainfall in the backyard'],
    ['write a poem for the class newspaper', 'wrote a poem for the class newspaper', 'will write a poem for the class newspaper'], ['climb the tallest tree in the park', 'climbed the tallest tree in the park', 'will climb the tallest tree in the park'],
  ],
};
// [wrong spelling, right spelling, sentence with {} where the word goes, tense]
const CONTR = {
  beginner: [
    ['dont', "don't", 'We {} have school.', 'present'], ['cant', "can't", 'I {} see it.', 'present'], ['isnt', "isn't", 'It {} my turn.', 'present'],
    ['thats', "that's", 'I know {} true.', 'present'], ['lets', "let's", 'Come with us, {} go!', 'present'], ['hes', "he's", 'He {} my friend.', 'present'],
    ['theyre', "they're", 'They {} going to the park.', 'present'], ['youre', "you're", 'You {} my best friend.', 'present'],
    ['wasnt', "wasn't", 'The bus {} late yesterday.', 'past'], ['didnt', "didn't", 'We {} see the bus yesterday.', 'past'],
    ['didnt', "didn't", 'Dad {} buy milk last night.', 'past'], ['wont', "won't", 'We {} go to school tomorrow.', 'future'],
    ['wont', "won't", 'It {} rain next week.', 'future'], ['cant', "can't", 'I {} go to the party next week.', 'future'],
  ],
  intermediate: [
    ['isnt', "isn't", 'The store {} open on holidays.', 'present'], ['arent', "aren't", 'The kids {} ready for the trip.', 'present'],
    ['hasnt', "hasn't", 'My brother {} finished his homework yet.', 'present'], ['wouldnt', "wouldn't", 'Dad {} let us stay up late.', 'present'],
    ['dont', "don't", 'We {} need our coats in winter.', 'present'], ['havent', "haven't", 'We {} finished the project yet.', 'present'],
    ['shouldnt', "shouldn't", 'You {} eat so much candy before dinner.', 'present'],
    ['didnt', "didn't", 'We {} see the parade downtown.', 'past'], ['wasnt', "wasn't", 'The movie {} very long.', 'past'],
    ['couldnt', "couldn't", 'I {} find my library card.', 'past'], ['werent', "weren't", 'The bananas {} ripe enough for the snack.', 'past'],
    ['wont', "won't", 'It {} rain much this week.', 'future'], ['wont', "won't", 'The bus {} arrive late on Monday.', 'future'],
    ['wont', "won't", 'We {} be home before dark tomorrow.', 'future'],
  ],
  advanced: [
    ['shouldnt', "shouldn't", 'You {} leave your bike in the rain all night.', 'present'], ['doesnt', "doesn't", 'The new bus route {} stop near the library, so we walk.', 'present'],
    ['hasnt', "hasn't", 'The new library {} opened yet, so we wait outside.', 'present'], ['isnt', "isn't", 'The bridge {} safe to cross while the river is high.', 'present'],
    ['mustnt', "mustn't", 'We {} forget the tickets when we leave for the concert.', 'present'],
    ['couldnt', "couldn't", 'Even after the long practice, we {} finish the puzzle before dinner.', 'past'], ['werent', "weren't", 'The players {} ready when the bus arrived at the field.', 'past'],
    ['hadnt', "hadn't", 'By noon, the tourists {} seen the whole museum yet.', 'past'], ['didnt', "didn't", 'Although the storm was loud, the children {} wake up until morning.', 'past'],
    ['wont', "won't", 'Even with a map, the hikers {} reach the lake before dark.', 'future'], ['wont', "won't", 'The science fair {} start until next Friday.', 'future'],
    ['wont', "won't", 'The new bus route {} stop near the library next year.', 'future'],
  ],
};
// [singular owner, plural owner, thing, rest, tense]: "The dogs bowl is empty." -> "The dog's bowl is empty."
const POSS = {
  beginner: [
    ['dog', 'dogs', 'bowl', 'is empty', 'present'], ['cat', 'cats', 'food', 'is gone', 'present'], ['girl', 'girls', 'backpack', 'is pink', 'present'],
    ['boy', 'boys', 'ball', 'is red', 'present'], ['baby', 'babies', 'blanket', 'is soft', 'present'], ['horse', 'horses', 'stall', 'needs fresh hay', 'present'],
    ['dog', 'dogs', 'bowl', 'was empty yesterday', 'past'], ['cat', 'cats', 'food', 'was gone this morning', 'past'],
    ['boy', 'boys', 'ball', 'was lost yesterday', 'past'], ['duck', 'ducks', 'pond', 'was full of leaves', 'past'], ['kid', 'kids', 'bikes', 'were in the garage', 'past'],
    ['dog', 'dogs', 'bowl', 'will be empty tomorrow', 'future'], ['cat', 'cats', 'food', 'will be gone tomorrow', 'future'],
    ['girl', 'girls', 'backpack', 'will be pink', 'future'], ['baby', 'babies', 'blanket', 'will be soft', 'future'], ['frog', 'frogs', 'log', 'will be green', 'future'],
  ],
  intermediate: [
    ['teacher', 'teachers', 'desk', 'is clean', 'present'], ['farmer', 'farmers', 'truck', 'is parked by the barn', 'present'],
    ['baker', 'bakers', 'van', 'is full of bread', 'present'], ['neighbor', 'neighbors', 'garden', 'is full of tomatoes', 'present'],
    ['coach', 'coaches', 'bag', 'is by the door', 'present'], ['doctor', 'doctors', 'office', 'is on Main Street', 'present'],
    ['teacher', 'teachers', 'desk', 'was clean on Monday', 'past'], ['farmer', 'farmers', 'truck', 'was parked by the barn', 'past'],
    ['artist', 'artists', 'studio', 'was near the park', 'past'], ['librarian', 'librarians', 'desk', 'had a new lamp', 'past'],
    ['dancer', 'dancers', 'costumes', 'were on the rack', 'past'], ['cook', 'cooks', 'kitchen', 'was very clean', 'past'],
    ['teacher', 'teachers', 'desk', 'will be clean tomorrow', 'future'], ['baker', 'bakers', 'van', 'will be full of bread', 'future'],
    ['neighbor', 'neighbors', 'garden', 'will be full of tomatoes next summer', 'future'], ['coach', 'coaches', 'bag', 'will be by the door tomorrow', 'future'],
    ['doctor', 'doctors', 'office', 'will be on Main Street', 'future'], ['librarian', 'librarians', 'desk', 'will have a new lamp', 'future'],
  ],
  advanced: [
    ['neighbor', 'neighbors', 'dog', 'barks all night', 'present'], ['coach', 'coaches', 'whistle', 'is lost somewhere on the field', 'present'],
    ['dentist', 'dentists', 'office', 'is closed on Mondays', 'present'], ['bus driver', 'bus drivers', 'route', 'changes this week', 'present'],
    ['scientist', 'scientists', 'lab', 'is on the third floor of the school', 'present'], ['chef', 'chefs', 'kitchen', 'smells of fresh bread every morning', 'present'],
    ['farmer', 'farmers', 'market', 'opens earlier in the summer', 'present'], ['principal', 'principals', 'office', 'is next to the library', 'present'],
    ['pilot', 'pilots', 'lounge', 'was painted last spring', 'past'], ['hiker', 'hikers', 'map', 'was torn in the rain', 'past'],
    ['musician', 'musicians', 'instruments', 'were moved to the new hall', 'past'], ['neighbor', 'neighbors', 'dog', 'barked all night last night', 'past'],
    ['bus driver', 'bus drivers', 'route', 'changed last week', 'past'], ['dentist', 'dentists', 'office', 'was closed on Monday', 'past'],
    ['coach', 'coaches', 'whistle', 'will be on the field tomorrow', 'future'], ['dentist', 'dentists', 'office', 'will be closed on Monday', 'future'],
    ['bus driver', 'bus drivers', 'route', 'will change next week', 'future'], ['pilot', 'pilots', 'lounge', 'will be painted next spring', 'future'],
    ['scientist', 'scientists', 'lab', 'will move to the third floor', 'future'], ['musician', 'musicians', 'instruments', 'will be moved to the new hall', 'future'],
  ],
};
// A list of three or four things. Each opening phrase has a present, past and future form.
const COMMA = {
  beginner: {
    frames: [
      { present: 'We buy', past: 'We bought', future: 'We will buy' }, { present: 'Mom buys', past: 'Mom bought', future: 'Mom will buy' },
      { present: 'At the store we get', past: 'At the store we got', future: 'At the store we will get' },
      { present: 'For snack we have', past: 'For snack we had', future: 'For snack we will have' },
      { present: 'Dad picks', past: 'Dad picked', future: 'Dad will pick' }, { present: 'The corner shop has', past: 'The corner shop had', future: 'The corner shop will have' },
      { present: 'The farm gives us', past: 'The farm gave us', future: 'The farm will give us' }, { present: 'Grandma sends', past: 'Grandma sent', future: 'Grandma will send' },
    ],
    items: ['apples', 'bread', 'milk', 'juice', 'grapes', 'cheese', 'crackers', 'bananas', 'eggs', 'carrots', 'rice', 'pears'], n: 3,
  },
  intermediate: {
    frames: [
      { present: 'For lunch we pack', past: 'For lunch we packed', future: 'For lunch we will pack' },
      { present: 'At the picnic we eat', past: 'At the picnic we ate', future: 'At the picnic we will eat' },
      { present: 'For the trip we bring', past: 'For the trip we brought', future: 'For the trip we will bring' },
      { present: 'The bake sale sells', past: 'The bake sale sold', future: 'The bake sale will sell' },
      { present: 'Our class collects', past: 'Our class collected', future: 'Our class will collect' },
      { present: 'The cafe serves', past: 'The cafe served', future: 'The cafe will serve' },
      { present: 'At the farm stand we buy', past: 'At the farm stand we bought', future: 'At the farm stand we will buy' },
      { present: 'Our snack basket holds', past: 'Our snack basket held', future: 'Our snack basket will hold' },
    ],
    items: ['sandwiches', 'apples', 'juice', 'cookies', 'crackers', 'carrots', 'grapes', 'pretzels', 'muffins', 'pears', 'raisins', 'pickles'], n: 4,
  },
  advanced: {
    frames: [
      { present: 'Our backpacks hold', past: 'Our backpacks held', future: 'Our backpacks will hold' },
      { present: 'The hikers pack', past: 'The hikers packed', future: 'The hikers will pack' },
      { present: 'Before the trip we buy', past: 'Before the trip we bought', future: 'Before the trip we will buy' },
      { present: 'The camp store sells', past: 'The camp store sold', future: 'The camp store will sell' },
      { present: 'The rescue team carries', past: 'The rescue team carried', future: 'The rescue team will carry' },
      { present: 'Our van is loaded with', past: 'Our van was loaded with', future: 'Our van will be loaded with' },
      { present: 'The scouts bring', past: 'The scouts brought', future: 'The scouts will bring' },
      { present: 'The fishing crew takes', past: 'The fishing crew took', future: 'The fishing crew will take' },
    ],
    items: ['a map', 'a compass', 'a flashlight', 'a jacket', 'a water bottle', 'a rope', 'a first aid kit', 'some snacks', 'a tent', 'a lantern', 'a whistle', 'a sleeping bag'], n: 4,
  },
};
// A list of n items that this worksheet has not used yet as a set (the same items in another order count as a repeat)
function freshList(rng, items, n, used) {
  let list = [];
  for (let tries = 0; tries < 30; tries++) {
    list = shuffle(rng, items).slice(0, n);
    const key = `list:${[...list].sort().join('|')}`;
    if (!used.has(key)) { used.add(key); return list; }
  }
  return list;
}

// Each topic: an identify builder and a correct builder. Both take (rng, level, used, tense) and return
// { instruction, prompt, answer, block, tense, scene? }. block = true puts the answer on its own line (long answers).
// scene (optional) is the part of the prompt that must not repeat on a sheet; otherwise the whole prompt is used.
const TOPICS = [
  {
    id: 'sentence-parts', name: 'Parts of a sentence',
    note: 'Subject (who or what) and predicate (what happens). Complete sentences and fragments.',
    identify(rng, level, used, tense) {
      const row = fresh(rng, SENT[level], used);
      const prompt = `${row[0]} ${predicateOf(row, tense)}.`;
      if (rng() < 0.5) return { instruction: 'Write the subject (who or what the sentence is about).', prompt, answer: row[0], block: false, tense };
      return { instruction: 'Write the predicate (what the subject does).', prompt, answer: predicateOf(row, tense), block: false, tense };
    },
    correct(rng, level, used, tense) {
      const row = fresh(rng, SENT[level], used);
      const pred = predicateOf(row, tense);
      const full = `${row[0]} ${pred}.`;
      // "I." and "We." alone read oddly as fragments, so those sentences only lose their predicate
      const pronoun = row[0] === 'I' || row[0] === 'We';
      if (!pronoun && rng() < 0.5) return { instruction: 'This is not a complete sentence. Add a predicate to make it complete.', prompt: `${row[0]}.`, answer: full, block: true, tense };
      return { instruction: 'This is not a complete sentence. Add a subject to make it complete.', prompt: `${cap(pred)}.`, answer: full, block: true, tense };
    },
  },
  {
    id: 'capitals', name: 'Capital letters',
    note: 'Capital letters at the start of sentences, for names and for the word I.',
    identify(rng, level, used, tense) {
      // a real sentence with its first letter lowercased: the student writes the first word with its capital letter
      if (rng() < 0.5) {
        const row = fresh(rng, SENT[level], used);
        const s = `${row[0]} ${predicateOf(row, tense)}.`;
        return { instruction: 'Which word should start with a capital letter? Write it with the capital.', prompt: lowerFirst(s), answer: cap(s.split(' ')[0]), block: false, tense };
      }
      const row = fresh(rng, I_PRED[level], used);
      const sentence = { present: `Every day i ${row[0]}.`, past: `Yesterday i ${row[1]}.`, future: `Tomorrow i ${row[2]}.` }[tense];
      return { instruction: 'Which word should be a capital letter? Write it with the capital.', prompt: sentence, answer: 'I', block: false, tense };
    },
    correct(rng, level, used, tense) {
      const [a, b] = shuffle(rng, NAMES).slice(0, 2);
      const row = fresh(rng, NAME_PRED[level], used);
      const pred = row[TENSE_IDX[tense]];
      const time = pick(rng, TIME[tense]);
      return { instruction: 'Rewrite the sentence with capital letters where they belong.', prompt: `${a.toLowerCase()} and ${b.toLowerCase()} ${pred} ${time}.`, answer: `${a} and ${b} ${pred} ${time}.`, block: true, tense };
    },
  },
  {
    id: 'end-marks', name: 'End punctuation',
    note: 'A period ends a statement, a question mark ends a question, and an exclamation point shows strong feeling.',
    identify(rng, level, used, tense) {
      const kind = pick(rng, ['statement', 'question', 'exclamation']);
      if (kind === 'statement') {
        const row = fresh(rng, SENT[level], used);
        return { instruction: 'Write the end mark this sentence needs: . ? or !', prompt: `${row[0]} ${predicateOf(row, tense)}`, answer: '.', block: false, tense };
      }
      if (kind === 'question') {
        const q = fresh(rng, tensed(QUESTIONS[level], tense), used);
        return { instruction: 'Write the end mark this sentence needs: . ? or !', prompt: q[0].replace(/\?$/, ''), answer: '?', block: false, tense: tenseOf(q) };
      }
      const x = fresh(rng, tensed(EXCLAIMS[level], tense), used);
      return { instruction: 'Write the end mark this sentence needs: . ? or !', prompt: x[0].replace(/!$/, ''), answer: '!', block: false, tense: tenseOf(x) };
    },
    correct(rng, level, used, tense) {
      if (rng() < 0.5) {
        const q = fresh(rng, tensed(QUESTIONS[level], tense), used);
        return { instruction: 'Fix the end mark. This sentence is a question.', prompt: q[0].replace(/\?$/, '.'), answer: q[0], block: true, tense: tenseOf(q) };
      }
      const row = fresh(rng, SENT[level], used);
      const s = `${row[0]} ${predicateOf(row, tense)}.`;
      return { instruction: 'Fix the end mark. This sentence is a statement.', prompt: s.replace(/\.$/, '!'), answer: s, block: true, tense };
    },
  },
  {
    id: 'sentence-types', name: 'Kinds of sentences',
    note: 'Statements, questions, commands and exclamations, and how to change a statement into a question.',
    identify(rng, level, used, tense) {
      const row = fresh(rng, tensed(TYPES[level], tense), used);
      return { instruction: 'What kind of sentence is this? Write statement, question, command or exclamation.', prompt: row[1], answer: row[0], block: false, tense: tenseOf(row) };
    },
    correct(rng, level, used, tense) {
      const row = fresh(rng, tensed(QPAIRS[level], tense), used);
      return { instruction: 'Change this statement into a question.', prompt: row[0], answer: row[1], block: true, tense: tenseOf(row) };
    },
  },
  {
    id: 'parts-of-speech', name: 'Nouns, verbs and adjectives',
    note: 'Name the noun (a person, place or thing), the verb (an action word) or the adjective (a describing word).',
    identify(rng, level, used, tense) {
      const row = fresh(rng, tensed(PARTS[level], tense), used);
      const [adj, noun, verb, rest] = row;
      // a future verb is "will" plus the action word, so the verb is not asked for in future sentences
      const wants = tenseOf(row) === 'future'
        ? [['noun', 'a person, place or thing'], ['adjective', 'a describing word']]
        : [['noun', 'a person, place or thing'], ['verb', 'an action word'], ['adjective', 'a describing word']];
      const [want, label] = pick(rng, wants);
      const answer = { noun, verb, adjective: adj }[want];
      return { instruction: `Write the ${want} (${label}).`, prompt: `The ${adj} ${noun} ${verb} ${rest}.`, answer, block: false, tense: tenseOf(row) };
    },
    correct(rng, level, used, tense) {
      const row = fresh(rng, PAST[level], used);
      if (tense === 'present') return { instruction: 'Rewrite the sentence, changing the verb to present tense.', prompt: row[1], answer: row[0], block: true, tense: 'present' };
      if (tense === 'future') return { instruction: 'Rewrite the sentence, changing the verb to future tense (use will).', prompt: row[0], answer: row[2], block: true, tense: 'future' };
      return { instruction: 'Rewrite the sentence, changing the verb to past tense.', prompt: row[0], answer: row[1], block: true, tense: 'past' };
    },
  },
  {
    id: 'subject-verb', name: 'Subject and verb agreement',
    note: 'Singular subjects take the -s verb (the dog runs); plural subjects take the plain verb (the dogs run).',
    identify(rng, level, used) {
      const [base, s, rest] = fresh(rng, VERBS[level], used);
      const plural = rng() < 0.5;
      const subj = fresh(rng, plural ? SUBJ_PLUR[level] : SUBJ_SING[level], used);
      return { instruction: 'Choose the verb that agrees with the subject. Write it.', prompt: `${subj} (${base} / ${s}) ${rest}.`, answer: plural ? base : s, block: false, tense: 'present' };
    },
    correct(rng, level, used) {
      const [base, s, rest] = fresh(rng, VERBS[level], used);
      const plural = rng() < 0.5;
      const subj = fresh(rng, plural ? SUBJ_PLUR[level] : SUBJ_SING[level], used);
      const right = plural ? base : s; const wrong = plural ? s : base;
      return { instruction: 'Fix the verb so it agrees with the subject.', prompt: `${subj} ${wrong} ${rest}.`, answer: `${subj} ${right} ${rest}.`, block: true, tense: 'present' };
    },
  },
  {
    id: 'apostrophes', name: 'Apostrophes',
    note: 'Apostrophes show a contraction (don\'t) or ownership (the dog\'s bowl).',
    identify(rng, level, used, tense) {
      if (rng() < 0.5) {
        const row = fresh(rng, tensed(CONTR[level], tense), used);
        const [wrong, , sentence] = row;
        return { instruction: 'Write the word that needs an apostrophe.', prompt: sentence.replace('{}', wrong), answer: wrong, block: false, tense: tenseOf(row) };
      }
      const row = fresh(rng, tensed(POSS[level], tense), used);
      const [, plural, thing, rest] = row;
      return { instruction: 'Write the word that needs an apostrophe to show who owns the thing.', prompt: `The ${plural} ${thing} ${rest}.`, answer: plural, block: false, tense: tenseOf(row) };
    },
    correct(rng, level, used, tense) {
      if (rng() < 0.5) {
        const row = fresh(rng, tensed(CONTR[level], tense), used);
        const [wrong, right, sentence] = row;
        return { instruction: 'Add the apostrophe in the right place.', prompt: sentence.replace('{}', wrong), answer: sentence.replace('{}', right), block: true, tense: tenseOf(row) };
      }
      const row = fresh(rng, tensed(POSS[level], tense), used);
      const [singular, plural, thing, rest] = row;
      return { instruction: 'Add the apostrophe to show who owns the thing.', prompt: `The ${plural} ${thing} ${rest}.`, answer: `The ${singular}'s ${thing} ${rest}.`, block: true, tense: tenseOf(row) };
    },
  },
  {
    id: 'commas-series', name: 'Commas in a list',
    note: 'Use a comma between items in a list and before the word "and".',
    identify(rng, level, used, tense) {
      const { frames, items, n } = COMMA[level];
      const frame = fresh(rng, frames, used)[tense];
      if (rng() < 0.5) {
        const list = freshList(rng, items, n, used);
        return { instruction: 'Does this sentence have a list that needs commas? Write yes or no.', prompt: `${frame} ${listNoCommas(list)}.`, answer: 'yes', block: false, scene: frame, tense };
      }
      return { instruction: 'Does this sentence have a list that needs commas? Write yes or no.', prompt: `${frame} ${fresh(rng, items, used)}.`, answer: 'no', block: false, scene: frame, tense };
    },
    correct(rng, level, used, tense) {
      const { frames, items, n } = COMMA[level];
      const frame = fresh(rng, frames, used)[tense];
      const list = freshList(rng, items, n, used);
      return { instruction: 'Add the commas to the list.', prompt: `${frame} ${listNoCommas(list)}.`, answer: `${frame} ${listWithCommas(list)}.`, block: true, scene: frame, tense };
    },
  },
  {
    id: 'compound', name: 'Joining sentences',
    note: 'Two sentences can be joined with a comma and and, or with a comma and but.',
    identify(rng, level, used, tense) {
      const row = fresh(rng, tensed(JOIN[level], tense), used);
      const [a, b, conj] = row;
      return { instruction: 'Write the joining word that connects the two ideas.', prompt: `${a.slice(0, -1)}, ${conj} ${lowerFirst(b)}`, answer: conj, block: false, tense: tenseOf(row) };
    },
    correct(rng, level, used, tense) {
      const row = fresh(rng, tensed(JOIN[level], tense), used);
      const [a, b, conj] = row;
      return { instruction: `Join the two sentences into one with a comma and "${conj}".`, prompt: `${a} ${b}`, answer: `${a.slice(0, -1)}, ${conj} ${lowerFirst(b)}`, block: true, tense: tenseOf(row) };
    },
  },
  {
    id: 'run-ons', name: 'Run-on sentences',
    note: 'Two sentences run together with no period between them.',
    identify(rng, level, used, tense) {
      const row = fresh(rng, tensed(JOIN[level], tense), used);
      const [a, b] = row;
      if (rng() < 0.5) return { instruction: 'Is this a run-on sentence? Write yes or no.', prompt: `${a.slice(0, -1)} ${b}`, answer: 'yes', block: false, tense: tenseOf(row) };
      return { instruction: 'Is this a run-on sentence? Write yes or no.', prompt: a, answer: 'no', block: false, tense: tenseOf(row) };
    },
    correct(rng, level, used, tense) {
      const row = fresh(rng, tensed(JOIN[level], tense), used);
      const [a, b] = row;
      return { instruction: 'Fix the run-on. Make two sentences.', prompt: `${a.slice(0, -1)} ${b}`, answer: `${a} ${b}`, block: true, tense: tenseOf(row) };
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

// Makes `count` items for one topic, alternating identify and correct, cycling through the chosen levels and through
// the tenses (present, past, future), with no repeated prompts. Each item records its level and its tense.
function language(rng, { topic, levels = LEVEL_IDS, count = 10, record = createRecord() }) {
  const t = topicById(topic);
  if (!t) return { items: [], error: 'Choose a language skill.' };
  const chosen = parseLevels(levels);
  const items = []; const { seen, used, scenes } = record;
  // First pass: no two items may share a scene word. If a small pool cannot fill the sheet that way,
  // the limit is relaxed to two shared words, then to any, so the sheet is still complete.
  for (const limit of [1, 2, Infinity]) {
    for (let tries = 0; items.length < count && tries < count * 200; tries++) {
      const i = items.length;
      const kind = i % 2 === 0 ? 'identify' : 'correct';
      const tense = TENSES[i % TENSES.length];
      // each level gets an identify item and a correct item in turn (a pair per level), so no level is only one kind.
      // If that level has no fresh sentence left, the other chosen levels are tried before the item is given up.
      const preferred = Math.floor(i / 2) % chosen.length;
      for (let k = 0; k < chosen.length && items.length === i; k++) {
        const level = chosen[(preferred + k) % chosen.length];
        const made = kind === 'identify' ? t.identify(rng, level, used, tense) : t.correct(rng, level, used, tense);
        if (seen.has(made.prompt)) continue;
        const { scene, tense: realized, ...rest } = made;
        const words = sceneWords(scene || made.prompt);
        if (mostShared(scenes, words) >= limit) continue;
        seen.add(made.prompt);
        scenes.push(words);
        items.push({ ...rest, kind, level, tense: realized || tense });
      }
    }
    if (items.length >= count) break;
  }
  return { items, error: null, topic: t, levels: chosen };
}

module.exports = { language, createRecord, sceneWords, mostShared, topicById, parseLevels, levelName, TOPICS, LEVELS, LEVEL_IDS, NAMES };
