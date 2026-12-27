"""Turns data/starter.txt into data/books.js using the Open Library search API.
Run: python3 build/build_books.py"""
import json, re, time, unicodedata, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIELDS = 'key,title,author_name,cover_i,number_of_pages_median,ratings_average,ratings_count,first_publish_year,subject,editions,editions.title,editions.cover_i'
plain = lambda s: re.sub(r'[^a-z0-9 ]', '', unicodedata.normalize('NFD', s.lower().replace('&', 'and'))).strip()

def ask(params):
    url = 'https://openlibrary.org/search.json?' + urllib.parse.urlencode({**params, 'fields': FIELDS, 'lang': 'en', 'limit': 12})
    for wait in (2, 5, 0):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'next-chapter-build'})
            return json.load(urllib.request.urlopen(req, timeout=20))['docs']
        except Exception as e:
            err = e; time.sleep(wait)
    print('  failed', params, err); return []

def cover(d):  # the English edition's cover when there is one
    ed = (d.get('editions') or {}).get('docs') or [{}]
    return ed[0].get('cover_i') or d.get('cover_i')

def find(line):
    title, author, feels, topics, note, *pin = [p.strip() for p in line.split('|')]
    last = plain(author).split()[-1]; want = plain(title)
    time.sleep(1)  # three at a time, a second apart: easy on a free service
    docs = ask({'q': f'key:/works/{pin[0]}'}) if pin else [d for d in ask({'title': title, 'author': author}) if last in plain(' '.join(d.get('author_name', [])))]
    if not docs: docs = [d for d in ask({'q': f'{title} {author}'}) if last in plain(' '.join(d.get('author_name', []))) or plain(d['title']) == want]
    if not docs: docs = [d for d in ask({'q': title})][:1]  # author written in another alphabet: checked by eye below
    if not docs: print('  NOT FOUND', title); return None
    same = [d for d in docs if plain(d['title']) == want] or docs
    votes = lambda d: d.get('ratings_count', 0)
    d = max(same, key=votes); top = max(docs, key=votes)
    if votes(top) > 5 * votes(d) + 5: d = top  # the exact title is a stray copy, the real record is under another title
    if plain(d['title']) != want: print(f"  check: {title} -> {d['title']} by {', '.join(d.get('author_name', []))[:60]}")
    return dict(key=d['key'].split('/')[-1], title=title, author=author, cover=cover(d),
        pages=d.get('number_of_pages_median'), rating=round(d.get('ratings_average', 0), 1), votes=d.get('ratings_count', 0),
        year=d.get('first_publish_year'), tags=d.get('subject', [])[:60],
        feels={f[:-1]: int(f[-1]) for f in feels.split()}, topics=topics.split(), note=note)

lines = [l for l in (ROOT / 'data/starter.txt').read_text().splitlines() if l.strip() and l[0] != '#']
with ThreadPoolExecutor(3) as pool: books = [b for b in pool.map(find, lines) if b]
(ROOT / 'data/books.js').write_text('// Made by build/build_books.py. Edit starter.txt instead.\nvar STARTER = [\n' +
    ',\n'.join(json.dumps(b, ensure_ascii=False) for b in books) + '\n];\n')
print(len(lines), 'lines,', len(books), 'books;', 'no cover:', [b['title'] for b in books if not b['cover']],
      'no pages:', [b['title'] for b in books if not b['pages']], 'few tags:', [b['title'] for b in books if len(b['tags']) < 5])
