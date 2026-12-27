// node path.test.js
const fs = require('fs'), assert = require('assert'), P = require('./path.js');
const STARTER = new Function(fs.readFileSync(__dirname + '/data/books.js', 'utf8') + ';return STARTER')();
const pool = STARTER.map(P.readStarter), base = { count: 3, pace: .5, energy: 'some', avoid: [] };
let n = 0; const test = (name, f) => { f(); n++; console.log('ok  ' + name); };
const every = f => P.HEAVY.forEach(from => P.LIGHT.forEach(to => f(from, to)));
const p = (b, o) => P.progress(b, o.from, o.to);

test('every start and end gives a full path that begins, turns and lands', () => every((from, to) => [1, 2, 3].forEach(count => {
  const o = { ...base, from, to, count }, path = P.buildPath(pool, o), say = `${from}>${to} x${count}: ` + path.map(b => b.title).join(' / ');
  assert.equal(path.length, count, say);
  assert.equal(new Set(path.map(b => b.author)).size, count, say);
  if (count > 1) { assert(P.feeling(path[0], from) >= 1.5, 'start ' + say); assert(P.feeling(path[count - 1], to) >= 1.8, 'end ' + say); }
  path.forEach((b, i) => i && assert(p(b, o) >= p(path[i - 1], o) - .02, 'backwards ' + say));
})));
test('avoided topics never show up', () => every((from, to) => Object.keys(P.TOPICS).forEach(t =>
  P.buildPath(pool, { ...base, from, to, avoid: [t] }).forEach(b => assert(!b.topics.includes(t), b.title)))));
test('low energy gives shorter paths', () => { let low = 0, lots = 0; every((from, to) => {
  const pages = e => P.buildPath(pool, { ...base, from, to, energy: e }).reduce((s, b) => s + (b.pages || 0), 0); low += pages('low'); lots += pages('lots'); });
  console.log('    average pages per path, low energy ' + Math.round(low / 49) + ', lots ' + Math.round(lots / 49)); assert(low < lots * .8); });
test('a quick path turns earlier than a gentle one', () => { let g = 0, q = 0; every((from, to) => { const at = pace => { const o = { ...base, from, to, pace }; return p(P.buildPath(pool, o)[1], o); }; g += at(0); q += at(1); }); assert(q > g + 5); });
test('swapping keeps earlier books, drops the swapped one and still never goes backwards', () => { let moved = 0; every((from, to) => {
  const o = { ...base, from, to }, a = P.buildPath(pool, o), b = P.buildPath(pool, { ...o, skip: [a[1].key] }, a.slice(0, 1));
  assert.equal(b[0], a[0]); assert(!b.includes(a[1])); assert.equal(b.length, 3); assert(p(b[2], o) >= p(b[1], o) - .02); if (b[2] !== a[2]) moved++; });
  console.log('    swapping the middle book also changed the ending in ' + moved + ' of 49'); });
test('paths are varied, not the same opener and ending every time', () => { const all = new Set(), first = {}; every((from, to) => { const x = P.buildPath(pool, { ...base, from, to }); x.forEach(b => all.add(b.title)); (first[from] = first[from] || new Set()).add(x[0].title); });
  const openers = Object.values(first).map(s => s.size); console.log(`    ${all.size} different books across 49 paths, openers per feeling: ${openers}`); assert(all.size >= 50); assert(Math.min(...openers) >= 2); });
test('too heavy and too long are respected', () => { const o = { ...base, from: 'sad', to: 'hopeful' }, a = P.buildPath(pool, o)[0];
  P.buildPath(pool, { ...o, skip: [a.key], maxHeavy: P.heaviness(a) - 1 }).forEach(b => assert(P.heaviness(b) <= P.heaviness(a) - 1));
  P.buildPath(pool, { ...o, maxPages: 200 }).forEach(b => assert(b.pages <= 200)); });
test('live books need three clues, a readable title and nothing off limits', () => {
  const d = { key: '/works/OL1W', title: 'A Kind Book', author_name: ['A'], subject: ['Loneliness', 'Friendship, fiction', 'Hope'] };
  assert(P.readLive(d).feels.lonely); assert.equal(P.readLive({ ...d, subject: ['Loneliness'] }), null);
  ['人間失格', '[( A Man Called Ove - Large Print', 'Dork Diaries 15', 'Box Set / Two Novels'].forEach(title => assert.equal(P.readLive({ ...d, title }), null, title)); assert.equal(P.readLive({ ...d, subject: [...d.subject, 'Horror tales'] }), null);
  assert.equal(P.readLive({ ...d, title: 'Waves (Vintage Classics Woolf Series)' }).title, 'Waves');
  assert.deepEqual(P.readLive({ ...d, subject: [...d.subject, 'Grief'] }).topics, ['death']); });

// Not a pass or fail: how close do tags alone get to the hand ratings?
let hit = 0, seen = 0; STARTER.forEach(b => { const f = Object.entries(P.readTags(b.tags).feels).sort((x, y) => y[1] - x[1])[0]; if (f) { seen++; if (b.feels[f[0]]) hit++; } });
console.log(`\n${n} tests passed. Tags alone: the strongest feeling matched the hand rating for ${hit} of ${seen} books (${STARTER.length - seen} had no useful tags).`);
if (process.argv[2]) every((f, t) => console.log(`${f} > ${t}: ` + P.buildPath(pool, { ...base, from: f, to: t }).map(b => b.title + ' ' + p(b, { from: f, to: t }).toFixed(2)).join(' | ')));
