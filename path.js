// The part that decides. No page code in here, so it can be tested on its own (node path.test.js).
const HEAVY = ['lonely', 'sad', 'heartbroken', 'anxious', 'tired', 'stuck', 'angry'];
const LIGHT = ['hopeful', 'calm', 'comforted', 'amused', 'brave', 'curious', 'loved'];

// Feelings that sit close together. A comforting book is partly right for someone who wants calm.
const NEAR = {
  lonely: { sad: .3, heartbroken: .3 }, sad: { lonely: .3, heartbroken: .4 }, heartbroken: { sad: .4, lonely: .3 },
  anxious: { tired: .3, stuck: .25 }, tired: { stuck: .35, anxious: .3 }, stuck: { tired: .35, anxious: .25 }, angry: { heartbroken: .2, stuck: .2 },
  hopeful: { comforted: .35, brave: .3 }, calm: { comforted: .4, curious: .15 }, comforted: { hopeful: .35, calm: .35 },
  amused: { comforted: .3, curious: .15 }, brave: { hopeful: .35 }, curious: { hopeful: .2, calm: .2 }, loved: { hopeful: .3, comforted: .25, amused: .2 }
};

// What a tag hints at. One hint is weak, several that agree are worth trusting.
const CLUES = [
  [/lonel|solitude|social isolation|alienation|outsiders|recluse/, { lonely: 2 }],
  [/\borphan/, { lonely: 1, hopeful: .5 }],
  [/grief|bereave|mourning|loss \(psych/, { sad: 2 }],
  [/\bdeath|terminally|\bdying|widow/, { sad: 1 }],
  [/depress|melanchol|suicid/, { sad: 1.5 }],
  [/divorce|separation \(psych|breaking up|rejection \(psych|unrequited|adultery/, { heartbroken: 2 }],
  [/anxi|phobia|obsessive|panic|worry/, { anxious: 2 }],
  [/end of the world|dystop|apocalyp|suspense|thriller/, { anxious: 1 }],
  [/burn.?out|stress|fatigue|insomnia|overwork|work-life/, { tired: 2 }],
  [/midlife|life change|quarter.?life|choice \(psych|regret|procrastinat|identity \(psych|writer's block/, { stuck: 2 }],
  [/self-actualization|self-realization|personal growth|motivation/, { stuck: 1, hopeful: 1 }],
  [/revenge|\banger\b|injustice/, { angry: 2 }],
  [/racis|sexis|race relations|prejudice|feminis|civil rights|social justice/, { angry: 1.5, brave: .5 }],
  [/\bhope\b|resilien|second chances|new beginnings|redemption/, { hopeful: 2 }],
  [/healing|recovery|forgiveness|conduct of life|happiness/, { hopeful: 1.5 }],
  [/meditat|mindful|buddhis|stoic|simplicity|serenity|peace of mind/, { calm: 2 }],
  [/\bislands?\b|gardens?\b|country life|seasons/, { calm: 1 }],
  [/\bcozy|found family|kindness|bookstores|booksellers|coffee ?(shops|houses)/, { comforted: 2 }],
  [/friendship|neighbors|\bcats\b|\bdogs\b|cooking|food writing/, { comforted: 1 }],
  [/humou?r|comedy|comedi|satire|\bwit\b/, { amused: 2 }],
  [/courage|heroes|survival|brave/, { brave: 2 }],
  [/adventure|voyages|quests/, { brave: 1, curious: .5 }],
  [/popular works|natural history|discoveries|astronom|cosmolog|curiosit|imaginary voyages/, { curious: 2 }],
  [/^science$|^nature$|science fiction|puzzles|mystery/, { curious: .7 }],
  [/romance|love stories|courtship|mate selection/, { loved: 2 }],
  [/man-woman relationships/, { loved: 1 }]
];

const TOPICS = {
  death: ['Death and grief', /\bdeath|grief|bereave|mourning|terminally|\bdying|widow/],
  suicide: ['Suicide and self-harm', /suicid|self-harm|self-injur|self-mutil/],
  abuse: ['Abuse and assault', /abuse|\brape|incest|sexual assault|domestic violence|victims/],
  war: ['War', /\bwars?\b|holocaust|genocide|concentration camp/],
  illness: ['Serious illness', /cancer|terminally|epidemic|pandemic|alzheimer|dementia|tumou?r|patients/],
  addiction: ['Addiction', /addict|alcohol|drug use|drug abuse|heroin/],
  violence: ['Violence', /murder|violence|serial kill|horror|crime|homicide|massacre|terroris|kidnap/],
  sexual: ['Explicit scenes', /erotic|sex stories|sexual behavior/]
};

const SKIP_LIVE = /picture book|board book|juvenile fiction|juvenile literature|horror|stories in rhyme|toy and movable|comic books|graphic novel|textbook|examinations|erotic/;

const feeling = (b, f) => b.feels[f] || 0;
const light = b => LIGHT.reduce((n, f) => n + feeling(b, f), 0);
// Tired is left out: it says how the reader feels, not how hard the book is.
const heaviness = b => ['lonely', 'sad', 'heartbroken', 'anxious', 'stuck', 'angry'].reduce((n, f) => n + feeling(b, f), 0) + (b.topics || []).length * .5;

function readTags(tags) {
  const feels = {}, clues = [];
  CLUES.forEach(([look, gives]) => {
    const hits = tags.filter(t => look.test(t.toLowerCase()));
    if (!hits.length) return;
    // The same idea is often filed five ways, so repeats only add a little.
    const boost = 1 + Math.min(hits.length - 1, 3) * .15;
    Object.entries(gives).forEach(([f, n]) => feels[f] = Math.min(3, (feels[f] || 0) + n * boost));
    clues.push({ tag: tidy([...hits].sort((a, b) => a.length - b.length)[0]), feels: Object.keys(gives) });
  });
  return { feels, clues };
}
const tidy = t => t.replace(/\s*(--|\/|,)\s*(juvenile )?(fiction|general|biography|psychology).*$/i, '').replace(/^fiction\s*[,/]\s*/i, '').replace(/\s*\(.*\)|\.$/g, '').replace(/^./, c => c.toUpperCase());
const topicsIn = tags => Object.keys(TOPICS).filter(k => tags.some(t => TOPICS[k][1].test(t.toLowerCase())));

// A starter book keeps its hand rating and the tags nudge it. Topics come from both, because missing one matters more.
function readStarter(b) {
  const { feels, clues } = readTags(b.tags), mix = { ...b.feels };
  Object.entries(feels).forEach(([f, n]) => { if (mix[f]) mix[f] = Math.min(3, mix[f] + n * .1); });
  return { ...b, feels: mix, clues: clues.filter(c => c.feels.some(f => mix[f])), topics: [...new Set([...b.topics, ...topicsIn(b.tags)])], live: false };
}
// A live book only has its tags. It needs three separate clues, or it is left out.
function readLive(d) {
  const tags = d.subject || [], all = tags.join(' | ').toLowerCase();
  const ed = d.editions && d.editions.docs && d.editions.docs[0], title = ((ed && ed.title) || d.title || '').replace(/\s*\([^)]*\)\s*$/, ''); // drop edition labels like (Vintage Classics)
  if (!d.key || !d.author_name || SKIP_LIVE.test(all) || !/^[\x20-\x7e\u00c0-\u017f\u2010-\u2026]+$/.test(title) || /\b(vol|volume|book|part)\.? ?\d|[\/\[\]]|large print|collection|omnibus|\D \d+$/i.test(title)) return null;
  const { feels, clues } = readTags(tags);
  if (clues.length < 3) return null;
  return { key: d.key.split('/').pop(), title, author: d.author_name[0], cover: d.cover_i, pages: d.number_of_pages_median, rating: Math.round((d.ratings_average || 0) * 10) / 10,
    votes: d.ratings_count || 0, year: d.first_publish_year, tags, feels, clues, topics: topicsIn(tags), note: '', live: true };
}

// How far along the way a book is: 0 is all "how I feel now", 1 is all "how I want to feel".
function progress(b, from, to) { const a = feeling(b, from), z = feeling(b, to); return a + z ? z / (a + z) : .5; }

// Where the books should fall. Pace 0 stays with the feeling longer, pace 1 turns early.
function plan(count, pace) {
  const spots = { 1: [.6], 2: [.22, .9], 3: [.15, .5, .92] }[count], bend = 1.6 - pace * 1.05;
  return spots.map(s => Math.pow(s, bend));
}

function aim(from, to, p) {
  const t = {};
  [[from, 1 - p], [to, p]].forEach(([f, w]) => { t[f] = (t[f] || 0) + w; Object.entries(NEAR[f]).forEach(([g, n]) => t[g] = (t[g] || 0) + n * w); });
  return t;
}
function alike(feels, target) {
  let dot = 0, a = 0, b = 0;
  Object.entries(feels).forEach(([f, n]) => { dot += n * (target[f] || 0); a += n * n; });
  Object.values(target).forEach(n => b += n * n);
  return a && b ? dot / Math.sqrt(a * b) : 0;
}

const ROOM = { low: 260, some: 420, lots: Infinity };

function score(b, o, spot, i, before) {
  const p = progress(b, o.from, o.to), f = feeling(b, o.from), t = feeling(b, o.to), last = i === o.count - 1;
  let s = alike(b.feels, aim(o.from, o.to, spot)) - Math.abs(p - spot) * .6;
  if (o.count === 1) s -= (f < 1 ? .4 : 0) + (t < 1 ? .4 : 0);
  else if (i === 0) s -= (f < 1.5 ? .35 : 0) + Math.max(0, 2 - light(b)) * .12;   // understands you, but is never hopeless
  else if (last) s -= t < 1.8 ? .4 : 0;
  else s -= (f < 1 ? .25 : 0) + (t < 1 ? .25 : 0);
  if (p < before - .02) s -= .3;                                       // never go backwards
  const room = ROOM[o.energy];
  if (b.pages > room) s -= Math.min(.6, (b.pages - room) / room * .8);
  if (!b.pages) s -= .06;
  if (o.energy === 'low') s -= heaviness(b) * .015;
  if (b.live !== !!o.beyond) s -= o.beyond ? .2 : .12;                 // tags alone are less sure than a hand rating
  return s + Math.min(b.votes, 100) / 100 * .03;
}

// How well one book leads into the next: do they share feelings beyond the two you asked about?
function link(a, b, o) {
  const rest = x => Object.fromEntries(Object.entries(x.feels).filter(([f]) => f !== o.from && f !== o.to));
  return alike(rest(a), rest(b)) * .3 + alike(a.feels, b.feels) * .2;
}

// o: from, to, count, pace, energy, avoid [], beyond, skip (keys), skipAuthors, maxPages, maxHeavy. keep: books already settled.
// Tries the best few books at every stop and keeps the path that works best as a whole.
const TRY = 9;
function buildPath(pool, o, keep = []) {
  const spots = plan(o.count, o.pace), has = (list, x) => (list || []).includes(x);
  const ok = pool.filter(b => !has(o.skip, b.key) && !has(o.skipAuthors, b.author) && !b.topics.some(t => has(o.avoid, t))
    && !(o.maxPages && !(b.pages <= o.maxPages)) && !(o.maxHeavy != null && heaviness(b) > o.maxHeavy));
  const walk = (path, total) => {
    const i = path.length;
    if (i >= o.count) return { path, total };
    const prev = path[i - 1], before = prev ? progress(prev, o.from, o.to) : 0;
    // The rest of the way starts from where the last book really left you, not from where the plan hoped.
    const spot = prev ? before + (1 - before) * (spots[i] - spots[i - 1]) / (1 - spots[i - 1]) : spots[0];
    const next = ok.filter(b => !path.some(x => x.key === b.key || x.author === b.author))
      .map(b => [score(b, o, spot, i, before) + (prev ? link(prev, b, o) : 0), b]).filter(x => x[0] > .1).sort((x, y) => y[0] - x[0]).slice(0, TRY);
    return next.map(([n, b]) => walk([...path, b], total + n))
      .reduce((a, b) => b.path.length > a.path.length || (b.path.length === a.path.length && b.total > a.total) ? b : a, { path, total });
  };
  return walk(keep.slice(0, o.count), 0).path;
}

// The searches behind "live" books: ones tagged with both ends, then ones that suit the ending.
const WORDS = {
  lonely: ['loneliness', 'solitude', 'social isolation', 'orphans', 'alienation (social psychology)'], sad: ['grief', 'bereavement', 'loss (psychology)', 'depression'],
  heartbroken: ['divorce', 'rejection (psychology)', 'separation (psychology)', 'divorced women'], anxious: ['anxiety', 'anxiety disorders', 'panic', 'worry'],
  tired: ['stress', 'burn out (psychology)', 'stress management', 'life change events'], stuck: ['life change events', 'self-actualization (psychology)', 'regret', 'midlife crisis', 'self-realization'],
  angry: ['anger', 'revenge', 'racism', 'sexism', 'feminism'], hopeful: ['hope', 'healing', 'resilience', 'forgiveness', 'happiness', 'conduct of life'],
  calm: ['meditation', 'mindfulness', 'country life', 'buddhism', 'nature'], comforted: ['friendship', 'cozy', 'cooking', 'bookstores', 'neighbors'],
  amused: ['humor', 'humorous', 'fiction, humorous', 'humorous stories', 'satire'], brave: ['courage', 'survival', 'adventure', 'heroes'],
  curious: ['popular works', 'natural history', 'discoveries in science', 'imaginary voyages', 'science'], loved: ['love stories', 'romance', 'man-woman relationships', 'courtship']
};
const any = f => '(' + WORDS[f].map(w => `subject:"${w}"`).join(' OR ') + ')';
function searches(from, to) {
  const known = 'AND language:eng AND ratings_count:';
  return [`${any(from)} AND ${any(to)} ${known}[5 TO *]`, `${any(to)} AND (${any('hopeful')} OR ${any('comforted')}) ${known}[25 TO *]`];
}

if (typeof module !== 'undefined') module.exports = { HEAVY, LIGHT, TOPICS, readTags, readStarter, readLive, topicsIn, progress, plan, buildPath, heaviness, searches, feeling, ROOM };
