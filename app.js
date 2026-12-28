const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const FEEL = { // name on the page, colour, lighter colour for the dark header
  lonely: ['lonely', '#5f82ad', '#a9c6e8'], sad: ['sad', '#51709c', '#a3bfe3'], heartbroken: ['heartbroken', '#a35468', '#eeadbb'], anxious: ['anxious', '#7d6aa8', '#c9baec'],
  tired: ['worn out', '#75808a', '#c3ced6'], stuck: ['stuck', '#8a7355', '#dcc7a8'], angry: ['angry', '#b84a35', '#f5a996'],
  hopeful: ['hopeful', '#d9a441', '#f4cc7c'], calm: ['calm', '#4f9a94', '#9bd8d2'], comforted: ['comforted', '#c9764a', '#f2b592'], amused: ['amused', '#d58a1f', '#f8c26e'],
  brave: ['brave', '#c2452f', '#f8a48f'], curious: ['curious', '#3b86a8', '#95d0ea'], loved: ['swept up in love', '#b8506f', '#f4afc3'] };
const word = f => FEEL[f][0];
const starter = STARTER.map(readStarter), found = {}, extra = {};
const S = { from: '', to: '', count: 3, pace: .5, energy: 'some', avoid: [], beyond: false };
let path = [], skip = [], skipAuthors = [], maxPages, maxHeavy, asking = 0;

const options = list => '<option value=""></option>' + list.map(f => `<option value="${f}">${word(f)}</option>`).join('');
$('from').innerHTML = options(HEAVY); $('to').innerHTML = options(LIGHT);
const radios = (name, list) => $(name).innerHTML = list.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}">${t}</label>`).join('');
radios('count', [[1, 'One'], [2, 'Two'], [3, 'Three']]); radios('energy', [['low', 'Low'], ['some', 'Some'], ['lots', 'Lots']]);
$('avoid').innerHTML = Object.entries(TOPICS).map(([k, [t]]) => `<label><input type="checkbox" value="${k}">${t}</label>`).join('');

/* The choices live in the link, so a path can be shared or reopened. */
function readLink() {
  const q = new URLSearchParams(location.hash.slice(1));
  if (HEAVY.includes(q.get('from'))) S.from = q.get('from');
  if (LIGHT.includes(q.get('to'))) S.to = q.get('to');
  if (['1', '2', '3'].includes(q.get('books'))) S.count = +q.get('books');
  if (ROOM[q.get('energy')]) S.energy = q.get('energy');
  if (q.has('pace')) S.pace = Math.min(1, Math.max(0, +q.get('pace') || 0));
  S.avoid = (q.get('avoid') || '').split(',').filter(t => TOPICS[t]); S.beyond = q.get('beyond') === '1';
  return !!(S.from && S.to);
}
const writeLink = () => history.replaceState(null, '', '#' + new URLSearchParams({ from: S.from, to: S.to, books: S.count, energy: S.energy, pace: S.pace, ...(S.avoid.length && { avoid: S.avoid }), ...(S.beyond && { beyond: 1 }) }));
function paintForm() {
  $('from').value = S.from; $('to').value = S.to; $('pace').value = S.pace; $('beyond').checked = S.beyond;
  document.querySelector(`#count [value="${S.count}"]`).checked = document.querySelector(`#energy [value="${S.energy}"]`).checked = true;
  document.querySelectorAll('#avoid input').forEach(i => i.checked = S.avoid.includes(i.value));
  colours();
}
function colours() {
  const r = document.documentElement.style, a = $('from').value, b = $('to').value, plain = '#f3f6f1';
  r.setProperty('--al', a ? FEEL[a][2] : plain); r.setProperty('--bl', b ? FEEL[b][2] : plain);
  $('avoiding').textContent = S.avoid.length ? ` (${S.avoid.length} on)` : '';
}

/* Open Library */
const get = async url => { const r = await fetch(url, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw Error(r.status); return r.json(); };
const FIELDS = 'key,title,author_name,cover_i,number_of_pages_median,ratings_average,ratings_count,first_publish_year,subject,editions,editions.title';
const search = (q, limit) => get('https://openlibrary.org/search.json?' + new URLSearchParams({ q, fields: FIELDS, limit, lang: 'en' }));
async function findLive() {
  const id = S.from + '>' + S.to;
  if (found[id]) return found[id];
  const out = [];
  for (const q of searches(S.from, S.to)) out.push(...(await search(q, 60)).docs.map(readLive).filter(Boolean)); // one after the other, to go easy on a free service
  const have = new Set(starter.flatMap(b => [b.key, b.title.toLowerCase()]));
  return found[id] = [...new Map(out.filter(b => !have.has(b.title.toLowerCase()) && !have.has(b.key)).map(b => [b.key, b])).values()];
}
// Today's ratings and page counts, plus what each book is about.
async function fillIn(books) {
  const need = books.filter(b => !extra[b.key]); if (!need.length) return;
  const [live, ...works] = await Promise.allSettled([search(need.map(b => 'key:/works/' + b.key).join(' OR '), 5), ...need.map(b => get(`https://openlibrary.org/works/${b.key}.json`))]);
  if (live.status === 'rejected' && works.every(w => w.status === 'rejected')) throw Error('offline');
  need.forEach((b, i) => {
    const d = live.value && live.value.docs.find(d => d.key.endsWith('/' + b.key)), w = works[i].value, text = w && w.description && (w.description.value || w.description);
    extra[b.key] = { about: typeof text === 'string' && !WRONG.includes(b.key) && english(text) ? trim(text) : '' };
    if (d && d.ratings_count) { b.rating = Math.round(d.ratings_average * 10) / 10; b.votes = d.ratings_count; }
    if (d && d.number_of_pages_median) b.pages = d.number_of_pages_median;
  });
}
// Descriptions I read and found to be about something else (a play, a stage version, a reviewer's comment).
const WRONG = ['Kitchen', 'The Year of Magical Thinking', 'The Left Hand of Darkness'].map(t => STARTER.find(b => b.title === t).key);
const english = t => { const words = t.toLowerCase().split(/[^\p{L}']+/u).filter(Boolean); return words.filter(w => /^(the|and|of|to|is|with|her|his|in|for)$/.test(w)).length / words.length > .12; };
function trim(t) {
  t = t.split(/\r?\n\s*-{3,}|\(\[source|\[source|Contains:/i)[0].replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_#]+/g, '').replace(/\s+/g, ' ').trim();
  if (t.length < 420) return t;
  const cut = t.slice(0, 420), stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return stop > 150 ? cut.slice(0, stop + 1) : cut.slice(0, cut.lastIndexOf(' ')) + '…';
}

/* Making a path */
const pool = () => [...starter, ...(found[S.from + '>' + S.to] || [])];
const make = keep => buildPath(pool(), { ...S, skip, skipAuthors, maxPages, maxHeavy }, keep);
async function start() {
  const turn = ++asking; $('main').hidden = false; writeLink();
  path = make(); draw(); say(S.beyond ? 'Searching Open Library…' : '');
  let ok = true;
  try { await findLive(); } catch { ok = false; }
  if (turn !== asking) return;
  if (S.beyond && ok) { path = make(); draw(); }
  if (!ok) say('Open Library isn’t answering right now, so this path only uses the starter list.');
  else if (S.beyond && !path.some(b => b.live)) say('Nothing on Open Library was a clear enough match, so these are from the starter list.');
  else say('');
  details();
}
async function details() {
  const now = path;
  try { await fillIn(now); if (path === now) draw(); } catch {}
}
const say = t => $('say').textContent = path.length < S.count && !/Searching|answering/.test(t) ? (path.length ? `Only ${path.length} ${path.length > 1 ? 'books fit' : 'book fits'} those limits. ` : 'No books fit those limits. ') + 'Try allowing a topic or bringing back swapped books.' : t;

function swap(i, why) {
  const b = path[i], keep = path.slice(0, i), was = path.slice(i + 1).map(x => x.key).join();
  skip.push(b.key);
  if (why === 'long') maxPages = Math.min(maxPages || Infinity, Math.round((b.pages || 400) * .8));
  if (why === 'heavy') maxHeavy = Math.min(maxHeavy == null ? Infinity : maxHeavy, heaviness(b) - 1);
  if (why === 'no') skipAuthors.push(b.author);
  asking++; path = make(keep); draw(); $('reset').hidden = false;
  const moved = path.slice(i + 1).map(x => x.key).join() !== was;
  say(path[i] ? `${path[i].title} takes its place.${moved ? ' The rest of the path changed to follow it.' : ''}` : '');
  details();
  const h = document.querySelector(`#books li:nth-child(${i + 1}) h2`); if (h) h.focus({ preventScroll: true });
}
const forget = () => { skip = []; skipAuthors = []; maxPages = maxHeavy = undefined; $('reset').hidden = true; };

/* Drawing */
const STOPS = { 1: ['Holds both at once'], 2: ['Meets you where you are', 'Lands you there'], 3: ['Meets you where you are', 'Turns the corner', 'Lands you there'] };
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
function curve(p) { // smooth line that never overshoots
  let d = `M${p[0]}`;
  for (let i = 1; i < p.length; i++) { const m = (p[i][0] - p[i - 1][0]) / 2; d += `C${p[i - 1][0] + m},${p[i - 1][1]} ${p[i][0] - m},${p[i][1]} ${p[i]}`; }
  return d;
}
function drawMap() {
  const w = $('stage').clientWidth, h = $('stage').clientHeight, tall = w < 780 ? 115 : 184, wide = tall / 1.5, top = tall / 2 + 14, low = h - tall / 2 - 14;
  const A = FEEL[S.from][1], B = FEEL[S.to][1], edge = w < 780 ? wide / 2 + 14 : 150;
  const gap = Math.max(60, (innerWidth - w) / 2 + 20);
  const at = path.map((b, i) => [Math.round(S.count === 1 ? w / 2 : edge + (w - edge * 2) * i / (S.count - 1)), Math.round(low - (low - top) * progress(b, S.from, S.to))]);
  const line = curve([[-gap, h - 6], ...at, [w + gap, 8]]);
  $('svg').setAttribute('viewBox', `0 0 ${w} ${h}`);
  $('svg').innerHTML = `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" x2="${w}"><stop stop-color="${A}"/><stop offset="1" stop-color="${B}"/></linearGradient><clipPath id="c"><rect x="${-(innerWidth - w) / 2}" y="-20" width="${innerWidth}" height="${h + 40}"/></clipPath></defs>
    <g clip-path="url(#c)" fill="none"><path d="${line}" stroke="url(#g)" stroke-width="${w < 780 ? 20 : 30}"/><path d="${line}" stroke="#fff" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="7 6" transform="translate(0 ${w < 780 ? -7 : -11})"/><path class="grab" d="${line}" stroke="transparent" stroke-width="60"/></g>`;
  // The labels sit in the empty corners: under the ribbon at the start, above it at the end.
  $('endA').textContent = 'from ' + word(S.from); $('endB').textContent = 'to ' + word(S.to);
  if (at.length) { $('endA').style.left = at[0][0] + wide / 2 + 16 + 'px'; $('endB').style.right = w - at[at.length - 1][0] + wide / 2 + 16 + 'px'; }
  $('covers').innerHTML = path.map((b, i) => `<a class="cover" href="#b${i}" data-i="${i}" aria-label="${esc(b.title)}, see details" style="left:${at[i][0]}px;top:${at[i][1]}px"><span>${esc(b.title)}</span>${b.cover ? `<img src="https://covers.openlibrary.org/b/id/${+b.cover}-M.jpg" alt="" draggable="false">` : ''}</a>`).join('');
  document.querySelectorAll('.cover img').forEach(i => i.onerror = () => i.remove());
}
function draw() {
  drawMap();
  const A = FEEL[S.from][1], B = FEEL[S.to][1];
  $('books').style.setProperty('--n', S.count);
  $('books').innerHTML = path.map((b, i) => {
    const more = extra[b.key] || {}, facts = [b.pages && b.pages + ' pages', b.votes > 4 && `rated ${b.rating} out of 5 by ${b.votes} readers`].filter(Boolean).join(', ');
    const bar = f => `<div><dt>${word(f) === 'swept up in love' ? 'in love' : word(f)}</dt><dd><i style="width:${Math.min(100, feeling(b, f) / 3 * 100)}%;background:${FEEL[f][1]}"></i><span class="sr">${feeling(b, f) >= 2.5 ? 'strong' : feeling(b, f) >= 1.5 ? 'clear' : feeling(b, f) ? 'a little' : 'none'}</span></dd></div>`;
    const near = Object.keys(b.feels).filter(f => f !== S.from && f !== S.to && b.feels[f] >= 1.5).slice(0, 2).map(word);
    const clues = b.clues.filter(c => !topicsIn([c.tag]).length).sort((x, y) => mine(y) - mine(x)).slice(0, 4).map(c => esc(c.tag));
    return `<li id="b${i}"><p class="stop" style="--c:${mix(A, B, progress(b, S.from, S.to))}">${STOPS[S.count][i]}</p>
      <h2 tabindex="-1">${esc(b.title)}</h2><p class="by">${esc(b.author)}</p><p class="facts">${facts}</p>
      ${b.note ? `<p class="note">${esc(b.note)}</p>` : '<p class="note">Found on Open Library just now and placed by its tags, so topic warnings may be missing.</p>'}
      <dl class="why">${bar(S.from)}${bar(S.to)}</dl>
      <p class="tags">${near.length ? `Also ${near.join(' and ')}. ` : ''}${clues.length ? 'Tagged ' + clues.join(', ') + '.' : 'Placed by hand, since its tags don’t say much.'}</p>
      ${b.topics.length ? `<p class="heads">Heads up: ${b.topics.map(t => TOPICS[t][0].toLowerCase()).join(', ')}</p>` : ''}
      ${more.about ? `<details><summary>What it’s about</summary><p>${esc(more.about)}</p></details>` : ''}
      <div class="swap"><button type="button" class="plain" data-i="${i}" aria-expanded="false">Not this one</button> &ensp; <a href="https://www.goodreads.com/search?q=${encodeURIComponent(b.title + ' ' + b.author)}" target="_blank" rel="noopener">Find on Goodreads</a></div></li>`;
  }).join('');
}
const mine = c => c.feels.includes(S.from) + c.feels.includes(S.to);

/* Controls */
$('form').addEventListener('submit', e => { e.preventDefault(); S.from = $('from').value; S.to = $('to').value; forget(); start();
  $('main').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
$('form').addEventListener('change', e => {
  if (e.target.name === 'count') S.count = +e.target.value;
  else if (e.target.name === 'energy') S.energy = e.target.value;
  else if (e.target.closest('#avoid')) S.avoid = [...document.querySelectorAll('#avoid :checked')].map(i => i.value);
  else { S.from = $('from').value; S.to = $('to').value; forget(); }
  colours(); if (!$('main').hidden && S.from && S.to) start();
});
$('beyond').addEventListener('change', e => { S.beyond = e.target.checked; start(); });
$('reset').addEventListener('click', () => { forget(); start(); });
let wait; function setPace(p) {
  p = Math.round(Math.min(1, Math.max(0, p)) * 20) / 20; if (p === S.pace) return;
  S.pace = p; $('pace').value = p; asking++; path = make(); draw(); say(''); writeLink(); clearTimeout(wait); wait = setTimeout(details, 600);
}
$('pace').addEventListener('input', e => setPace(+e.target.value));
$('stage').addEventListener('pointerdown', e => { // pull the ribbon up for quick, down for gentle
  if (!e.target.classList.contains('grab')) return;
  e.preventDefault(); const y = e.clientY, p = S.pace, move = m => setPace(p + (y - m.clientY) / 220), done = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', done); removeEventListener('pointercancel', done); };
  addEventListener('pointermove', move); addEventListener('pointerup', done); addEventListener('pointercancel', done);
});
$('covers').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); const li = $('b' + a.dataset.i); li.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); li.querySelector('h2').focus({ preventScroll: true }); });
$('books').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.why) return swap(+b.closest('li').id.slice(1), b.dataset.why);
  const box = b.closest('.swap'), old = box.querySelector('.reasons'); b.setAttribute('aria-expanded', !old);
  if (old) return old.remove();
  box.insertAdjacentHTML('beforeend', `<div class="reasons">${[['read', 'I’ve read it'], ['heavy', 'Too heavy'], ['long', 'Too long'], ['no', 'Not for me']].map(([k, t]) => `<button type="button" data-why="${k}">${t}</button>`).join('')}</div>`);
});
$('copy').addEventListener('click', async e => {
  const b = e.currentTarget, text = `From ${word(S.from)} to ${word(S.to)}:\n` + path.map((x, i) => `${i + 1}. ${x.title} by ${x.author}`).join('\n') + '\n' + location.href;
  try { await navigator.clipboard.writeText(text); b.textContent = 'Copied ✓'; } catch { b.textContent = 'Couldn’t copy'; }
  setTimeout(() => b.textContent = 'Copy my path', 2000);
});
let size; addEventListener('resize', () => { clearTimeout(size); size = setTimeout(() => $('main').hidden || drawMap(), 120); });
addEventListener('hashchange', () => { if (readLink()) { paintForm(); forget(); start(); } });
const shared = readLink(); paintForm(); if (shared) start();
