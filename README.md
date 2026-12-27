# Next Chapter

Pick how you feel and how you want to feel. Get a short path of books between the two.

Most book sites match one book to one mood. This one builds a route: the first book gets where you are, the next one turns the corner and the last one lands you where you want to be.

**Try it:** https://duariy.github.io/next-chapter/

<img src="demo.gif" width="800" alt="Going from stuck to comforted: a path of three books appears along a ribbon, then it changes for low energy, two books, a swapped book and a quicker pace.">

## What it does

- **A path you can bend.** Pull the ribbon up to get to the good part sooner or down to take it slowly. Choose one, two or three books.
- **Reasons for every book.** You can see how much of each feeling a book carries and which tags put it there.
- **"Not this one."** Say you've read it, it's too heavy, too long or not for you. The book gets swapped and the rest of the path is worked out again from there.
- **Energy for reading.** Low energy leans towards shorter and lighter books.
- **Topics to avoid.** Leave out things like grief, war or illness.

## How it picks

1. Every book gets a score for 14 feelings. The 115 books in the starter list are rated by hand and their Open Library tags nudge the score.
2. Books found live only have tags, and one tag can be very wrong. (Searching "cozy" once gave me a Stephen King horror collection.) So a live book needs three different clues before it counts.
3. Each stop on the path has a target mix of the two feelings. The code tries the best few books at every stop and keeps the path that works best as a whole: close to the target, never going backwards, and each book leading into the next.

To see how far tags get on their own, I compared them with the hand ratings. The strongest feeling from the tags was one of the hand-rated feelings for 85 of the 103 books that had useful tags. The clue rules were written with these same books in view, so expect it to do worse on new ones.

The idea is borrowed from the [iso principle](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8656869/) in music therapy: start with music that matches a mood, then shift it gradually. That research is about music and it is still limited, so this is a reading list and not a treatment.

## Built with

JavaScript, HTML, CSS and SVG with no framework, Python for building the book list, and the [Open Library API](https://openlibrary.org/developers/api) for search, covers, ratings and descriptions. No account or API key needed, and nothing you pick is stored.

## Run it

Open `index.html` in a browser. If Open Library is down it still works from the starter list, without covers.

```
node path.test.js             # tests for the path logic
python3 build/build_books.py  # rebuild data/books.js after editing data/starter.txt
```

## Where things are

| File | What it is |
| --- | --- |
| `data/starter.txt` | The hand-rated list. Add a line to add a book. |
| `path.js` | Scoring and path building, no page code |
| `app.js` | The page, the ribbon and the Open Library calls |
| `build/build_books.py` | Matches the list to Open Library |

## Future improvements

- Ask people whether a path felt right and use that to improve the ratings
- Catch more topics, since Open Library tags miss some
- Skip books that come later in a series
- Link to a library copy near you
