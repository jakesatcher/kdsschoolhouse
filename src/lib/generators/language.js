'use strict';

// Language (grammar and sentence) practice at three levels:
//   Beginner: short sentences with common words, for early readers.
//   Intermediate: sentences of about 6 to 9 words.
//   Advanced: longer sentences with more than one idea (clauses joined with because, so, when, and but).
// Every sentence is an everyday one from school, home, the store or the park. Every item is built from code, so every
// answer key is exact. Topics alternate identify items (find or name a part) and correct items (fix a mistake).
// Within one worksheet, a pool entry is not used twice until the pool runs out (see fresh()).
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
// Two items on one sheet may not share two or more scene words, so "ate lunch" cannot show up twice in different wording.
// Names, pronouns, filler words and time words are ignored, and verb forms are reduced to a base form (ate -> eat, walked -> walk).
const NAME_WORDS = new Set(names.ALL.map((n) => n.toLowerCase()));
const SCENE_STOP = new Set(('the a an and or was is are were be been to of in on at for with from by after before every each this that it its they them their '
  + 'we our us i my me you your he she his her him has had have did do does not but so then when because than very too all some one two three four five six '
  + 'seven eight nine ten who what where why how there here also just yet still only any about into over under up out down off again more most much many can could '
  + 'will would should may might must let lets dont cant isnt wasnt today yesterday tonight').split(' '));
const IRREGULAR = { ate: 'eat', eaten: 'eat', had: 'have', has: 'have', went: 'go', goes: 'go', ran: 'run', drew: 'draw', rode: 'ride', sang: 'sing', sat: 'sit', saw: 'see', came: 'come', took: 'take', made: 'make', bought: 'buy', flew: 'fly', drove: 'drive', grew: 'grow', knew: 'know', wrote: 'write', taught: 'teach', caught: 'catch', hid: 'hide', built: 'build', found: 'find', told: 'tell', felt: 'feel', began: 'begin', cooked: 'cook' };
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

// ---------- everyday sentence pools, one set per level ----------
const SENT = {
  beginner: [
    ['Sam', 'has a red ball'], ['Mia', 'likes her cat'], ['The dog', 'runs fast'], ['The cat', 'sleeps on the bed'],
    ['Dad', 'drives the car'], ['We', 'eat a snack at noon'], ['The bus', 'comes at eight'], ['The bird', 'sings in the tree'],
    ['Mom', 'reads a book'], ['The baby', 'laughs a lot'], ['I', 'like the snow'], ['My friend', 'plays with me'],
    ['The fish', 'swims in the pond'], ['Grandma', 'bakes bread'], ['The sun', 'is hot today'], ['We', 'wash our hands'],
    ['The girls', 'jump rope'], ['Ben', 'brushes his teeth'], ['The teacher', 'reads to us'], ['My dog', 'digs a hole'],
    ['The cows', 'eat grass'], ['Tom', 'got a new bike'], ['The rain', 'stopped at noon'], ['The frog', 'hops on a log'],
    ['Lily', 'draws a flower'], ['The puppy', 'chews a new toy'], ['My brother', 'climbs the big tree'], ['Our teacher', 'writes on the board'],
    ['The duck', 'swims in the lake'], ['Jack', 'kicks the ball'], ['I', 'see a red bug'], ['We', 'ride the bus to school'],
    ['Nana', 'knits a warm hat'], ['The horse', 'eats hay in the barn'], ['Sara', 'sits by the window'], ['The man', 'buys milk at the store'],
    ['My baby sister', 'naps after lunch'], ['The school', 'opens at eight'], ['Kim', 'packs her lunch box'], ['The truck', 'goes down the road'],
    ['The kids', 'play tag at recess'], ['We', 'read in the library'], ['Grandpa', 'fixes the fence'], ['The lamp', 'is on the desk'],
    ['The apples', 'are red and sweet'], ['Ray', 'got a new hat'], ['The clock', 'ticks on the wall'], ['I', 'love my dog'],
    ['The bell', 'rings at three'], ['Chen', 'draws a big sun'],
  ],
  intermediate: [
    ['My sister', 'plays the piano after dinner'], ['The dog', 'chased a squirrel around the yard'], ['Our class', 'visited the farm last Friday'],
    ['Dad', 'makes pancakes on Saturday mornings'], ['The bus', 'was late because of the rain'], ['Maya', 'packed a lunch for the field trip'],
    ['The kids', 'built a sandcastle at the beach'], ['My grandma', 'grows tomatoes in her garden'], ['The nurse', 'checked my temperature this morning'],
    ['We', 'walked to the library after school'], ['The coach', 'gave the team a water break'], ['Jake', 'lost his favorite pencil at school'],
    ['The baker', 'sells bread at the market downtown'], ['My cousins', 'visit us every summer in July'], ['Ava', 'finished her homework before dinner'],
    ['The class', 'cleaned the room before the party'], ['Our family', 'drove to the lake on Friday'], ['The librarian', 'helped me find a good mystery'],
    ['My uncle', 'fixed the leaky faucet in the kitchen'], ['The art teacher', 'hung our paintings in the hall'], ['Leo', 'raked the leaves in the front yard'],
    ['The mail carrier', 'brings letters to our door each day'], ['Our school', 'hosts a book fair every spring'], ['The chef', 'made a big pot of vegetable soup'],
    ['Kayla', 'rode her new scooter to the park'], ['The firefighters', 'visited our class on Tuesday'], ['My little brother', 'spilled his juice on the rug'],
    ['The players', 'warmed up before the game started'], ['Grandpa', 'took us fishing at the creek'], ['The store', 'sells fresh fruit and vegetables'],
    ['Eli', 'forgot his lunch money at home'], ['The students', 'planted tomatoes in the school garden'], ['Our neighbor', 'walks her dog every morning before work'],
    ['The painter', 'covered the old fence with blue paint'], ['My teacher', 'read a funny story during lunch'], ['The train', 'arrived at the station ten minutes late'],
    ['Nia', 'wrote a thank-you note to her aunt'], ['The farmers', 'harvested the corn before the first frost'],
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
    ['The new teacher', 'learned the name of every student in the class before the first week'],
    ['My aunt', 'drove us to the beach so we could watch the sunrise'],
    ['The painters', 'finished the mural on the school wall before the open house'],
    ['Our team', 'lost the game, but we learned a lot about teamwork'],
    ['The bakery', 'sold out of bread early because the line was so long'],
    ['Priya', 'saved her allowance for three months to buy a new bicycle'],
    ['The city council', 'voted to build a new playground near the river'],
    ['My cousins', 'camped by the lake and cooked dinner over a small fire'],
    ['The pilot', 'announced that the flight would land a few minutes early'],
    ['Our class', 'wrote letters to the mayor about the broken crosswalk on Main Street'],
    ['The gardener', 'pulled weeds from the flower beds before the rain started'],
    ['The team captain', 'asked everyone to stretch before the long run'],
    ['Marcus', 'read three chapters of the novel before he went to sleep'],
    ['The dentist', 'explained how to brush and floss every single day'],
    ['The museum guide', 'showed us the ancient pottery and told us where it was found'],
    ['My grandmother', 'taught me how to knit a scarf during the long winter'],
    ['The students', 'worked in pairs to solve the math problems on the board'],
    ['Our principal', 'announced the winners of the reading contest during assembly'],
    ['The truck driver', 'delivered the new furniture to the store before noon'],
    ['Elena', 'practiced the piano for an hour before her recital began'],
    ['The storm', 'knocked out the power, so we lit candles in the kitchen'],
  ],
};
// Two sentences joined with a comma and a word: [first sentence, second sentence, joining word].
// The joining word is "and" when the ideas add up and "but" when they contrast.
const JOIN = {
  beginner: [
    ['Maya likes apples.', 'She likes bananas too.', 'and'], ['We went to the park.', 'We played on the slide.', 'and'],
    ['I wanted to play outside.', 'It was raining.', 'but'], ['Dad made soup.', 'It was hot and good.', 'and'],
    ['I like cats.', 'My sister likes dogs.', 'but'], ['Ben has a red ball.', 'He lost it at the park.', 'but'],
    ['We built a fort.', 'Then we went outside to play.', 'and'], ['The bus was late.', 'We still got to school on time.', 'but'],
    ['The baby is sleeping.', 'We will be quiet.', 'and'], ['Sam can jump high.', 'He cannot reach the top shelf.', 'but'],
    ['Tom has a bike.', 'He rides it to the park.', 'and'], ['The cat is sleeping.', 'The dog is awake.', 'but'],
    ['I like the rain.', 'My mom likes the sun.', 'but'], ['We ate pizza for dinner.', 'We had ice cream too.', 'and'],
  ],
  intermediate: [
    ['My brother made pancakes for breakfast.', 'He burned the first one.', 'but'], ['The soccer game started at ten.', 'The field was muddy from the rain.', 'but'],
    ['Our class planted seeds in the garden.', 'We will check them every day.', 'and'], ['The library was closed for the holiday.', 'We walked to the park instead.', 'but'],
    ['Ava studied for the test.', 'She got a good grade.', 'and'], ['The movie was long.', 'Everyone stayed awake until the end.', 'but'],
    ['My dad planted a tree.', 'It will grow tall in a few years.', 'and'], ['The team practiced all week.', 'They still lost the first game.', 'but'],
    ['Jake packed his bag early.', 'He forgot his water bottle.', 'but'], ['The store was crowded on Saturday.', 'We bought our groceries early.', 'and'],
    ['The school play starts at seven.', 'Tickets are five dollars each.', 'and'], ['Maya wanted a new bike.', 'Her parents bought her a scooter.', 'but'],
    ['We cleaned the classroom after recess.', 'The teacher gave us extra recess.', 'and'], ['The baker opened early today.', 'Most of the bread was already sold.', 'but'],
  ],
  advanced: [
    ['The library closes early on Sundays.', 'We should return our books before noon.', 'and'],
    ['Dad fixed the bike chain in the garage.', 'Then he took it for a short ride.', 'and'],
    ['The farmer checked the weather every morning.', 'The rain still arrived earlier than she expected.', 'but'],
    ['The choir practiced for hours before the concert.', 'The singers were tired but happy at the end.', 'and'],
    ['The hikers reached the top of the hill.', 'They stopped to rest and enjoy the view.', 'and'],
    ['We planned a picnic for Saturday.', 'The forecast called for heavy rain all day.', 'but'],
    ['The students studied all week for the test.', 'Most of them still felt nervous when it started.', 'but'],
    ['The new bakery opened downtown last month.', 'Its cinnamon rolls sell out before noon.', 'and'],
    ['The museum offers free tours on weekends.', 'Visitors can ask questions about the exhibits.', 'and'],
    ['My cousin wanted to join the swim team.', 'Her parents said she had to finish her chores first.', 'but'],
    ['The farmers planted the fields in early spring.', 'They waited for weeks for the seeds to sprout.', 'and'],
    ['The students built a volcano for the science fair.', 'It did not erupt the way they had planned.', 'but'],
    ['The soccer team trained every morning.', 'The rain made the field too slippery to play.', 'but'],
    ['Our town added a new park near the river.', 'The families who live nearby visit it every evening.', 'and'],
  ],
};
const QUESTIONS = {
  beginner: ['Is it time to eat?', 'Do you like pizza?', 'Where is my hat?', 'Can we go outside?', 'Did you feed the cat?', 'Is the dog hungry?', 'What is your name?', 'Do you want to play?'],
  intermediate: ['Did Maya finish her homework?', 'What time does the bus come?', 'Can we bring our cameras on the trip?', 'Where did you put the library book?', 'Has the store opened yet?', 'Who won the game on Friday?', 'Will it snow before the holiday?', 'Did your class visit the farm?'],
  advanced: ['Would you like to help us plant the garden this weekend?', 'Did the scientists finish measuring the water yet?', 'Why did the orchestra stop playing so early?', 'Could you help me carry these boxes up to the third floor?', 'How long did the hikers wait at the top before they went down?', 'Why does the library close so early on Sundays?', 'Have you finished reading the chapter for tomorrow?', 'Which bus should we take to reach the museum before noon?'],
};
const EXCLAIMS = {
  beginner: ['What a nice dog!', 'We won!', 'Look out!', 'Happy birthday!', 'Stop it!', 'Wow, that is big!', 'I did it!'],
  intermediate: ['The show was so funny tonight!', 'That snow is so deep!', 'What a great day at the beach!', 'Look at the rainbow over the hill!', 'We finally found the lost puppy!', 'The cookies smell so good!'],
  advanced: ['What a beautiful sunset we watched from the hill!', 'The bus is leaving right now, so hurry!', 'The whole team cheered when the final goal went in!', 'What a surprise it was to see the parade come down our street!'],
};
// [kind, sentence] for the sentence-kinds topic
const TYPES = {
  beginner: [
    ['statement', 'We have a dog.'], ['question', 'Do you have a dog?'], ['command', 'Sit down, please.'], ['exclamation', 'What a nice dog!'],
    ['statement', 'Mom is home.'], ['command', 'Wash your hands.'], ['question', 'Is it time to eat?'], ['exclamation', 'We won!'],
    ['statement', 'The bell rings at three.'], ['command', 'Close the door, please.'], ['question', 'Where is my backpack?'], ['exclamation', 'Look at that big truck!'],
    ['statement', 'The dog is in the yard.'], ['command', 'Pick up your toys, please.'], ['question', 'Do you like the snow?'],
    ['exclamation', 'The cake is so good!'], ['statement', 'We go to school by bus.'], ['question', 'What is for lunch today?'],
  ],
  intermediate: [
    ['statement', 'We walked to the library after school.'], ['question', 'Did you finish your homework last night?'], ['command', 'Please put your books away before the bell.'], ['exclamation', 'The show was so funny tonight!'],
    ['statement', 'The store opens at nine in the morning.'], ['command', 'Turn off the lights when you leave the room.'], ['question', 'Can we bring our own lunch on the trip?'], ['exclamation', 'That snow is so deep!'],
    ['statement', 'My grandmother lives on a farm near the river.'], ['question', 'Are we going to the museum on Friday?'], ['command', 'Wash your hands with soap before you touch the food.'], ['exclamation', 'The baby is finally asleep!'],
    ['statement', 'The farmers market is open every Saturday.'], ['command', 'Bring a jacket because it may be cold tonight.'],
    ['question', 'Did the science class finish the project yet?'], ['exclamation', 'What a fun day we had at the zoo!'],
    ['statement', 'Our bus left the parking lot at seven thirty.'], ['command', 'Please read the next two pages and answer the questions.'],
  ],
  advanced: [
    ['statement', 'After the storm passed, the neighbors cleaned up the fallen branches together.'], ['question', 'Would you like to help us plant the garden this weekend?'],
    ['command', 'Please finish reading the chapter before you start the quiz.'], ['exclamation', 'What a beautiful sunset we watched from the hill!'],
    ['statement', 'The school bus was late this morning because of the heavy fog.'], ['question', 'Could you help me carry these heavy boxes to the car?'],
    ['command', 'Put the tools back in the box before you leave the garage.'], ['exclamation', 'The whole crowd cheered when the team scored the winning goal!'],
    ['statement', 'The whole town gathered in the square to celebrate the new bridge.'], ['question', 'Why did the museum close the east wing for the whole winter?'],
    ['command', 'Before you leave, check that every window is closed and the lights are off.'], ['exclamation', 'The sky turned orange and pink as the sun slipped behind the hills!'],
    ['statement', 'The team practiced its passing drills in the cold rain for two hours.'], ['question', 'Would it be possible to finish the report before the meeting on Monday?'],
  ],
};
// [statement, question] pairs
const QPAIRS = {
  beginner: [
    ['Dad is home.', 'Is Dad home?'], ['You can swim.', 'Can you swim?'], ['The bus is here.', 'Is the bus here?'],
    ['Mom is at work.', 'Is Mom at work?'], ['The dog is hungry.', 'Is the dog hungry?'], ['You can see the ball.', 'Can you see the ball?'], ['Dad has a new car.', 'Does Dad have a new car?'],
    ['The sun is out.', 'Is the sun out?'], ['We are at home.', 'Are we at home?'], ['Ben is my friend.', 'Is Ben my friend?'],
    ['The baby is sleeping.', 'Is the baby sleeping?'], ['The bell rang.', 'Did the bell ring?'], ['She can run fast.', 'Can she run fast?'],
  ],
  intermediate: [
    ['They are going to the game.', 'Are they going to the game?'], ['She has a red bike.', 'Does she have a red bike?'], ['We can see the moon tonight.', 'Can we see the moon tonight?'],
    ['The store is open on Sunday.', 'Is the store open on Sunday?'], ['They walked to the park.', 'Did they walk to the park?'], ['The bus comes at eight.', 'Does the bus come at eight?'],
    ['We will go to the farm.', 'Will we go to the farm?'],
    ['The kids are in the gym.', 'Are the kids in the gym?'], ['Our class will see the play.', 'Will our class see the play?'],
    ['The store has fresh bread.', 'Does the store have fresh bread?'], ['My cousin can swim across the lake.', 'Can my cousin swim across the lake?'],
    ['The teacher found the lost book.', 'Did the teacher find the lost book?'],
  ],
  advanced: [
    ['The library is open until six on Saturday.', 'Is the library open until six on Saturday?'], ['Your sister finished her science project early.', 'Did your sister finish her science project early?'],
    ['The new teacher knows every student by name.', 'Does the new teacher know every student by name?'], ['The hikers found a bridge over the creek.', 'Did the hikers find a bridge over the creek?'],
    ['The coach will meet us at the gym.', 'Will the coach meet us at the gym?'], ['The class finished the science project on time.', 'Did the class finish the science project on time?'],
    ['The library has a new map of the city.', 'Does the library have a new map of the city?'],
    ['The bakers made bread before sunrise.', 'Did the bakers make bread before sunrise?'], ['The crowd cheered for the winning team.', 'Did the crowd cheer for the winning team?'],
    ['Our class is learning about the planets.', 'Is our class learning about the planets?'], ['The museum will open a new exhibit in May.', 'Will the museum open a new exhibit in May?'],
    ['The scientists can predict the storm.', 'Can the scientists predict the storm?'],
  ],
};
// [adjective, noun, verb, rest of the sentence]
const PARTS = {
  beginner: [
    ['big', 'dog', 'runs', 'fast'], ['red', 'ball', 'rolls', 'down the hill'], ['happy', 'cat', 'sleeps', 'on the bed'],
    ['little', 'girl', 'sings', 'at the table'], ['green', 'frog', 'hops', 'into the pond'], ['new', 'bike', 'rolls', 'down our street'],
    ['tiny', 'ant', 'carries', 'a crumb to the hill'], ['loud', 'dog', 'barks', 'at the mail carrier'], ['brown', 'bear', 'sleeps', 'in the cave all winter'],
    ['hot', 'soup', 'cools', 'on the table'], ['soft', 'pillow', 'rests', 'on my bed'], ['wet', 'puppy', 'runs', 'across the grass'],
  ],
  intermediate: [
    ['tall', 'tree', 'grows', 'near our house'], ['soft', 'blanket', 'covers', 'the sleeping baby'], ['loud', 'bell', 'rings', 'at noon every day'],
    ['busy', 'store', 'opens', 'at seven on Saturdays'], ['warm', 'bread', 'smells', 'good in the morning'], ['wide', 'river', 'flows', 'past the old mill'],
    ['shiny', 'car', 'drives', 'down Main Street'], ['quick', 'rabbit', 'hops', 'across the yard'], ['old', 'barn', 'stands', 'at the edge of the farm'],
    ['happy', 'crowd', 'cheers', 'at the big game'], ['sweet', 'corn', 'grows', 'in the field behind the school'], ['clean', 'kitchen', 'smells', 'like lemons'],
  ],
  advanced: [
    ['quiet', 'library', 'opens', 'at nine on weekdays'], ['bright', 'sun', 'warms', 'the wet grass in spring'],
    ['cold', 'winter', 'brings', 'strong winds to the coast'], ['noisy', 'factory', 'closes', 'at six each evening'],
    ['tiny', 'seed', 'grows', 'into a tall plant in one summer'], ['gentle', 'breeze', 'carries', 'the smell of pine across the lake'],
    ['thick', 'fog', 'covers', 'the valley every morning in fall'], ['bright', 'lamp', 'lights', 'the long hallway at night'],
    ['old', 'bridge', 'crosses', 'the wide river near town'], ['busy', 'station', 'hums', 'with trains and travelers all day'],
    ['tall', 'building', 'stands', 'beside the busy harbor'], ['wild', 'flower', 'blooms', 'along the path to the lake'],
  ],
};
// [present sentence, past-tense sentence]
const PAST = {
  beginner: [
    ['Sam walks home.', 'Sam walked home.'], ['Mom bakes bread.', 'Mom baked bread.'], ['The cat sleeps.', 'The cat slept.'],
    ['I play ball.', 'I played ball.'], ['Dad drives the car.', 'Dad drove the car.'], ['Lily draws a flower.', 'Lily drew a flower.'],
    ['The dog jumps high.', 'The dog jumped high.'], ['We play outside.', 'We played outside.'], ['Ben kicks the ball.', 'Ben kicked the ball.'],
    ['The bird flies away.', 'The bird flew away.'],
  ],
  intermediate: [
    ['My sister sings in the school choir.', 'My sister sang in the school choir.'], ['The students draw pictures of the ocean.', 'The students drew pictures of the ocean.'],
    ['Our class visits the farm every spring.', 'Our class visited the farm every spring.'], ['The baby drinks her milk quickly.', 'The baby drank her milk quickly.'],
    ['The team plays a game on Friday.', 'The team played a game on Friday.'], ['The farmer plants corn in May.', 'The farmer planted corn in May.'],
    ['Our class goes to the library every week.', 'Our class went to the library every week.'], ['Maya finishes her homework before dinner.', 'Maya finished her homework before dinner.'],
    ['The bus stops at the corner.', 'The bus stopped at the corner.'], ['We walk to school together.', 'We walked to school together.'],
  ],
  advanced: [
    ['The farmer grows corn and beans on her land.', 'The farmer grew corn and beans on her land.'],
    ['My brother writes a letter to our grandmother every week.', 'My brother wrote a letter to our grandmother every week.'],
    ['The coach teaches the team to listen carefully.', 'The coach taught the team to listen carefully.'],
    ['Ava buys a new pair of boots before the storm.', 'Ava bought a new pair of boots before the storm.'],
    ['The students hide their books in their desks.', 'The students hid their books in their desks.'],
    ['The chef cooks a big meal for the family every Sunday.', 'The chef cooked a big meal for the family every Sunday.'],
    ['The nurse writes the notes after every visit.', 'The nurse wrote the notes after every visit.'],
    ['The hikers climb the hill before the sun rises.', 'The hikers climbed the hill before the sun rose.'],
    ['Our team builds a robot for the science fair.', 'Our team built a robot for the science fair.'],
    ['The librarian reads a story to the children at noon.', 'The librarian read a story to the children at noon.'],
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
// [base verb, -s verb, rest of the sentence]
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
// Event words for "I" sentences (past tense, so "Yesterday I ..." reads correctly)
const I_PRED = {
  beginner: ['ate soup at noon', 'played ball at recess', 'read a book', 'drew a red bird', 'went to the park', 'rode my bike home', 'made a card for Mom', 'swung on the big swing',
    'fed the fish in the tank', 'jumped in a pile of leaves'],
  intermediate: ['walked to the library after school', 'finished my homework early', 'helped Dad wash the car', 'baked cookies with my sister', 'cleaned my room before dinner', 'made a card for my teacher', 'planted a seed in a cup',
    'climbed the stairs to the attic', 'sorted my marbles by color'],
  advanced: ['helped my grandmother bake bread for the party', 'found a lost puppy near the park gate', 'wrote a letter to my pen pal in Canada', 'practiced my piano lesson for an hour', 'volunteered at the animal shelter on Saturday', 'built a small kite for the science fair',
    'carried the groceries up three flights of stairs', 'repainted the old bench by the lake'],
};
const NAME_PRED = {
  beginner: ['went to the park', 'played a game', 'ate a snack at recess', 'rode bikes after school', 'painted at the easel', 'swam at the pool',
    'built a sandcastle', 'fed the ducks at the lake', 'drew pictures in class', 'jumped rope at recess'],
  intermediate: ['walked to the library', 'picnicked at the park', 'visited the fire station', 'painted a picture at school', 'planted tomatoes in the garden',
    'built a snowman after school', 'practiced the piano after dinner', 'raked leaves in the yard', 'hiked up the hill by the farm', 'picked apples at the orchard'],
  advanced: ['visited the science museum', 'practiced soccer in the rain', 'cooked dinner for the whole family', 'built a model boat at the lake',
    'repaired a bike in the garage', 'sketched the mountains from the bridge', 'sorted books for the school library', 'measured rainfall in the backyard',
    'wrote a poem for the class newspaper', 'climbed the tallest tree in the park'],
};
// [wrong spelling, right spelling, sentence with {} where the word goes]
const CONTR = {
  beginner: [
    ['dont', "don't", 'We {} have school.'], ['cant', "can't", 'I {} see it.'], ['isnt', "isn't", 'It {} my turn.'],
    ['wasnt', "wasn't", 'The bus {} late today.'], ['thats', "that's", 'I know {} true.'], ['lets', "let's", 'Come with us, {} go!'],
    ['hes', "he's", 'He {} my friend.'], ['theyre', "they're", 'They {} going to the park.'], ['youre', "you're", 'You {} my best friend.'],
  ],
  intermediate: [
    ['didnt', "didn't", 'We {} see the parade downtown.'], ['isnt', "isn't", 'The store {} open on holidays.'], ['wont', "won't", 'It {} rain much this week.'],
    ['wasnt', "wasn't", 'The movie {} very long.'], ['arent', "aren't", 'The kids {} ready for the trip.'], ['hasnt', "hasn't", 'My brother {} finished his homework yet.'],
    ['wouldnt', "wouldn't", 'Dad {} let us stay up late.'], ['dont', "don't", 'We {} need our coats today.'], ['couldnt', "couldn't", 'I {} find my library card.'],
    ['havent', "haven't", 'We {} finished the project yet.'], ['shouldnt', "shouldn't", 'You {} eat so much candy before dinner.'],
  ],
  advanced: [
    ['couldnt', "couldn't", 'Even after the long practice, we {} finish the puzzle before dinner.'], ['shouldnt', "shouldn't", 'You {} leave your bike in the rain all night.'],
    ['doesnt', "doesn't", 'The new bus route {} stop near the library, so we walk.'], ['werent', "weren't", 'The players {} ready when the bus arrived at the field.'],
    ['hadnt', "hadn't", 'By noon, the tourists {} seen the whole museum yet.'],
    ['wont', "won't", 'Even with a map, the hikers {} reach the lake before dark.'], ['hasnt', "hasn't", 'The new library {} opened yet, so we wait outside.'],
    ['isnt', "isn't", 'The bridge {} safe to cross while the river is high.'], ['didnt', "didn't", 'Although the storm was loud, the children {} wake up until morning.'],
    ['mustnt', "mustn't", 'We {} forget the tickets when we leave for the concert.'],
  ],
};
// [owner (singular), owner (plural), thing, rest]: "The dogs bowl is empty." -> "The dog's bowl is empty."
const POSS = {
  beginner: [
    ['dog', 'dogs', 'bowl', 'is empty'], ['cat', 'cats', 'food', 'is gone'], ['girl', 'girls', 'backpack', 'is pink'], ['boy', 'boys', 'ball', 'is red'],
    ['baby', 'babies', 'blanket', 'is soft'], ['horse', 'horses', 'stall', 'needs fresh hay'], ['duck', 'ducks', 'pond', 'is full of leaves'],
    ['bird', 'birds', 'nest', 'is in the tree'], ['frog', 'frogs', 'log', 'is green'], ['kid', 'kids', 'bikes', 'are in the garage'],
  ],
  intermediate: [
    ['teacher', 'teachers', 'desk', 'is clean'], ['farmer', 'farmers', 'truck', 'is parked by the barn'],
    ['baker', 'bakers', 'van', 'is full of bread'], ['neighbor', 'neighbors', 'garden', 'is full of tomatoes'],
    ['coach', 'coaches', 'bag', 'is by the door'], ['doctor', 'doctors', 'office', 'is on Main Street'], ['artist', 'artists', 'studio', 'is near the park'],
    ['librarian', 'librarians', 'desk', 'has a new lamp'], ['dancer', 'dancers', 'costumes', 'are on the rack'], ['cook', 'cooks', 'kitchen', 'is very clean'],
  ],
  advanced: [
    ['neighbor', 'neighbors', 'dog', 'barked all night'], ['coach', 'coaches', 'whistle', 'is lost somewhere on the field'],
    ['dentist', 'dentists', 'office', 'is closed on Mondays'], ['bus driver', 'bus drivers', 'route', 'changed this week'],
    ['pilot', 'pilots', 'lounge', 'was painted last spring'], ['scientist', 'scientists', 'lab', 'is on the third floor of the school'],
    ['hiker', 'hikers', 'map', 'was torn in the rain'], ['musician', 'musicians', 'instruments', 'were moved to the new hall'],
    ['chef', 'chefs', 'kitchen', 'smells of fresh bread every morning'], ['farmer', 'farmers', 'market', 'opens earlier in the summer'],
    ['principal', 'principals', 'office', 'is next to the library'],
  ],
};
// A list of three or four things and the words that start the sentence
const COMMA = {
  beginner: {
    frames: ['We bought', 'Mom bought', 'At the store we got', 'For snack we had', 'Dad picked', 'The corner shop had', 'The farm gave us', 'Grandma sent'],
    items: ['apples', 'bread', 'milk', 'juice', 'grapes', 'cheese', 'crackers', 'bananas', 'eggs', 'carrots', 'rice', 'pears'], n: 3,
  },
  intermediate: {
    frames: ['For lunch we packed', 'At the picnic we ate', 'For the trip we brought', 'The bake sale sold', 'Our class collected', 'The cafe served', 'At the farm stand we bought', 'Our snack basket held'],
    items: ['sandwiches', 'apples', 'juice', 'cookies', 'crackers', 'carrots', 'grapes', 'pretzels', 'muffins', 'pears', 'raisins', 'pickles'], n: 4,
  },
  advanced: {
    frames: ['Our backpacks held', 'The hikers packed', 'Before the trip we bought', 'The camp store sold', 'The rescue team carried', 'Our van was loaded with', 'The scouts brought', 'The fishing crew took'],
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

// Each topic: an identify builder and a correct builder. Both take (rng, level, used) and return { instruction, prompt, answer, block }.
// block = true puts the answer on its own line (long answers); otherwise the blank follows the prompt.
const TOPICS = [
  {
    id: 'sentence-parts', name: 'Parts of a sentence',
    note: 'Subject (who or what) and predicate (what happens). Complete sentences and fragments.',
    identify(rng, level, used) {
      const c = pair(fresh(rng, SENT[level], used));
      if (rng() < 0.5) return { instruction: 'Write the subject (who or what the sentence is about).', prompt: sentenceOf(c), answer: c.subject, block: false };
      return { instruction: 'Write the predicate (what the subject does).', prompt: sentenceOf(c), answer: c.predicate, block: false };
    },
    correct(rng, level, used) {
      const c = pair(fresh(rng, SENT[level], used));
      // "I." and "We." alone read oddly as fragments, so those sentences only lose their predicate
      const pronoun = c.subject === 'I' || c.subject === 'We';
      if (!pronoun && rng() < 0.5) return { instruction: 'This is not a complete sentence. Add a predicate to make it complete.', prompt: `${c.subject}.`, answer: sentenceOf(c), block: true };
      return { instruction: 'This is not a complete sentence. Add a subject to make it complete.', prompt: `${cap(c.predicate)}.`, answer: sentenceOf(c), block: true };
    },
  },
  {
    id: 'capitals', name: 'Capital letters',
    note: 'Capital letters at the start of sentences, for names and for the word I.',
    identify(rng, level, used) {
      // a real sentence with its first letter lowercased: the student writes the first word with its capital letter
      if (rng() < 0.5) {
        const s = sentenceOf(pair(fresh(rng, SENT[level], used)));
        return { instruction: 'Which word should start with a capital letter? Write it with the capital.', prompt: lowerFirst(s), answer: cap(s.split(' ')[0]), block: false };
      }
      return { instruction: 'Which word should be a capital letter? Write it with the capital.', prompt: `Yesterday i ${fresh(rng, I_PRED[level], used)}.`, answer: 'I', block: false };
    },
    correct(rng, level, used) {
      const [a, b] = shuffle(rng, NAMES).slice(0, 2);
      const pred = fresh(rng, NAME_PRED[level], used);
      return { instruction: 'Rewrite the sentence with capital letters where they belong.', prompt: `${a.toLowerCase()} and ${b.toLowerCase()} ${pred} today.`, answer: `${a} and ${b} ${pred} today.`, block: true };
    },
  },
  {
    id: 'end-marks', name: 'End punctuation',
    note: 'A period ends a statement, a question mark ends a question, and an exclamation point shows strong feeling.',
    identify(rng, level, used) {
      const kind = pick(rng, ['statement', 'question', 'exclamation']);
      const s = kind === 'statement' ? sentenceOf(pair(fresh(rng, SENT[level], used))).replace(/\.$/, '')
        : kind === 'question' ? fresh(rng, QUESTIONS[level], used).replace(/\?$/, '') : fresh(rng, EXCLAIMS[level], used).replace(/!$/, '');
      const mark = { statement: '.', question: '?', exclamation: '!' }[kind];
      return { instruction: 'Write the end mark this sentence needs: . ? or !', prompt: s, answer: mark, block: false };
    },
    correct(rng, level, used) {
      if (rng() < 0.5) { const q = fresh(rng, QUESTIONS[level], used); return { instruction: 'Fix the end mark. This sentence is a question.', prompt: q.replace(/\?$/, '.'), answer: q, block: true }; }
      const s = sentenceOf(pair(fresh(rng, SENT[level], used)));
      return { instruction: 'Fix the end mark. This sentence is a statement.', prompt: s.replace(/\.$/, '!'), answer: s, block: true };
    },
  },
  {
    id: 'sentence-types', name: 'Kinds of sentences',
    note: 'Statements, questions, commands and exclamations, and how to change a statement into a question.',
    identify(rng, level, used) {
      const [kind, s] = fresh(rng, TYPES[level], used);
      return { instruction: 'What kind of sentence is this? Write statement, question, command or exclamation.', prompt: s, answer: kind, block: false };
    },
    correct(rng, level, used) {
      const [statement, question] = fresh(rng, QPAIRS[level], used);
      return { instruction: 'Change this statement into a question.', prompt: statement, answer: question, block: true };
    },
  },
  {
    id: 'parts-of-speech', name: 'Nouns, verbs and adjectives',
    note: 'Name the noun (a person, place or thing), the verb (an action word) or the adjective (a describing word).',
    identify(rng, level, used) {
      const [adj, noun, verb, rest] = fresh(rng, PARTS[level], used);
      const [want, label] = pick(rng, [['noun', 'a person, place or thing'], ['verb', 'an action word'], ['adjective', 'a describing word']]);
      const answer = { noun, verb, adjective: adj }[want];
      return { instruction: `Write the ${want} (${label}).`, prompt: `The ${adj} ${noun} ${verb} ${rest}.`, answer, block: false };
    },
    correct(rng, level, used) {
      const [present, past] = fresh(rng, PAST[level], used);
      return { instruction: 'Rewrite the sentence, changing the verb to past tense.', prompt: present, answer: past, block: true };
    },
  },
  {
    id: 'subject-verb', name: 'Subject and verb agreement',
    note: 'Singular subjects take the -s verb (the dog runs); plural subjects take the plain verb (the dogs run).',
    identify(rng, level, used) {
      const [base, s, rest] = fresh(rng, VERBS[level], used);
      const plural = rng() < 0.5;
      const subj = fresh(rng, plural ? SUBJ_PLUR[level] : SUBJ_SING[level], used);
      return { instruction: 'Choose the verb that agrees with the subject. Write it.', prompt: `${subj} (${base} / ${s}) ${rest}.`, answer: plural ? base : s, block: false };
    },
    correct(rng, level, used) {
      const [base, s, rest] = fresh(rng, VERBS[level], used);
      const plural = rng() < 0.5;
      const subj = fresh(rng, plural ? SUBJ_PLUR[level] : SUBJ_SING[level], used);
      const right = plural ? base : s; const wrong = plural ? s : base;
      return { instruction: 'Fix the verb so it agrees with the subject.', prompt: `${subj} ${wrong} ${rest}.`, answer: `${subj} ${right} ${rest}.`, block: true };
    },
  },
  {
    id: 'apostrophes', name: 'Apostrophes',
    note: 'Apostrophes show a contraction (don\'t) or ownership (the dog\'s bowl).',
    identify(rng, level, used) {
      if (rng() < 0.5) {
        const [wrong, , sentence] = fresh(rng, CONTR[level], used);
        return { instruction: 'Write the word that needs an apostrophe.', prompt: sentence.replace('{}', wrong), answer: wrong, block: false };
      }
      const [, plural, thing, rest] = fresh(rng, POSS[level], used);
      return { instruction: 'Write the word that needs an apostrophe to show who owns the thing.', prompt: `The ${plural} ${thing} ${rest}.`, answer: plural, block: false };
    },
    correct(rng, level, used) {
      if (rng() < 0.5) {
        const [wrong, right, sentence] = fresh(rng, CONTR[level], used);
        return { instruction: 'Add the apostrophe in the right place.', prompt: sentence.replace('{}', wrong), answer: sentence.replace('{}', right), block: true };
      }
      const [singular, plural, thing, rest] = fresh(rng, POSS[level], used);
      return { instruction: 'Add the apostrophe to show who owns the thing.', prompt: `The ${plural} ${thing} ${rest}.`, answer: `The ${singular}'s ${thing} ${rest}.`, block: true };
    },
  },
  {
    id: 'commas-series', name: 'Commas in a list',
    note: 'Use a comma between items in a list and before the word "and".',
    identify(rng, level, used) {
      const { frames, items, n } = COMMA[level];
      const frame = fresh(rng, frames, used);
      if (rng() < 0.5) {
        const list = freshList(rng, items, n, used);
        return { instruction: 'Does this sentence have a list that needs commas? Write yes or no.', prompt: `${frame} ${listNoCommas(list)}.`, answer: 'yes', block: false, scene: frame };
      }
      return { instruction: 'Does this sentence have a list that needs commas? Write yes or no.', prompt: `${frame} ${fresh(rng, items, used)}.`, answer: 'no', block: false, scene: frame };
    },
    correct(rng, level, used) {
      const { frames, items, n } = COMMA[level];
      const frame = fresh(rng, frames, used);
      const list = freshList(rng, items, n, used);
      return { instruction: 'Add the commas to the list.', prompt: `${frame} ${listNoCommas(list)}.`, answer: `${frame} ${listWithCommas(list)}.`, block: true, scene: frame };
    },
  },
  {
    id: 'compound', name: 'Joining sentences',
    note: 'Two sentences can be joined with a comma and and, or with a comma and but.',
    identify(rng, level, used) {
      const [a, b, conj] = fresh(rng, JOIN[level], used);
      return { instruction: 'Write the joining word that connects the two ideas.', prompt: `${a.slice(0, -1)}, ${conj} ${lowerFirst(b)}`, answer: conj, block: false };
    },
    correct(rng, level, used) {
      const [a, b, conj] = fresh(rng, JOIN[level], used);
      return { instruction: `Join the two sentences into one with a comma and "${conj}".`, prompt: `${a} ${b}`, answer: `${a.slice(0, -1)}, ${conj} ${lowerFirst(b)}`, block: true };
    },
  },
  {
    id: 'run-ons', name: 'Run-on sentences',
    note: 'Two sentences run together with no period between them.',
    identify(rng, level, used) {
      const [a, b] = fresh(rng, JOIN[level], used);
      if (rng() < 0.5) return { instruction: 'Is this a run-on sentence? Write yes or no.', prompt: `${a.slice(0, -1)} ${b}`, answer: 'yes', block: false };
      return { instruction: 'Is this a run-on sentence? Write yes or no.', prompt: a, answer: 'no', block: false };
    },
    correct(rng, level, used) {
      const [a, b] = fresh(rng, JOIN[level], used);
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
// with no repeated prompts and no pool entry reused until the pool runs out. Each item records its level.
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
      // each level gets an identify item and a correct item in turn (a pair per level), so no level is only one kind.
      // If that level has no fresh sentence left, the other chosen levels are tried before the item is given up.
      const preferred = Math.floor(i / 2) % chosen.length;
      for (let k = 0; k < chosen.length && items.length === i; k++) {
        const level = chosen[(preferred + k) % chosen.length];
        const made = kind === 'identify' ? t.identify(rng, level, used) : t.correct(rng, level, used);
        if (seen.has(made.prompt)) continue;
        // a topic can name the words that make up the scene (commas: the opening phrase), otherwise the whole prompt
        const { scene, ...rest } = made;
        const words = sceneWords(scene || made.prompt);
        if (mostShared(scenes, words) >= limit) continue;
        seen.add(made.prompt);
        scenes.push(words);
        items.push({ ...rest, kind, level });
      }
    }
    if (items.length >= count) break;
  }
  return { items, error: null, topic: t, levels: chosen };
}

module.exports = { language, createRecord, sceneWords, mostShared, topicById, parseLevels, levelName, TOPICS, LEVELS, LEVEL_IDS, NAMES };
