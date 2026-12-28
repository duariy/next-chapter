# Next Chapter

Pick how you feel now and how you want to feel. Then get a short path of books between the two.

**[Try Next Chapter](https://duariy.github.io/next-chapter/)**

<img src="demo.gif" width="800" alt="Going from stuck to comforted: a path of three books appears along a ribbon, then it changes for low energy, two books, a swapped book and a quicker pace.">

Most book sites match one book to one mood and stop there. This one builds a path instead. The first book gets where you are and the next one turns the corner. The last one lands you where you want to be.

## What you can do

- **Bend the path.** Pull the ribbon up to get to the good part sooner or down to take it slowly. You can pick one or two or three books.
- **See why each book is there.** Every book shows how much of each feeling it has and which tags put it there.
- **Say "Not this one."** Maybe you've read it or it's too heavy or too long. The book gets swapped and the rest of the path is worked out again.
- **Match your energy.** Low energy leans towards shorter and lighter books.
- **Avoid a topic.** You can leave out things like grief or war. It can miss some so check a book first if a topic really matters to you.

## How it picks

1. Every book gets a score for 14 feelings. The 115 books in the starter list are rated by hand and their Open Library tags nudge the score.
2. New books found live only have tags and one tag can be very wrong. I searched "cozy" once and got a Stephen King horror collection. So a new book needs three different clues before it counts.
3. The code tries the best few books at every stop and keeps the path that works best as a whole. Each book has to lead into the next and the path never goes backwards.

I also checked how well tags do on their own. The strongest feeling from the tags matched my list for 85 of the 103 books that had useful tags. I wrote the rules with those same books in mind so new books will probably do worse.

The idea comes from the [iso principle](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8656869/) in music therapy. You start with music that matches your mood and shift it little by little. I wanted to see if the same thing works with books. That research is about music and it's still limited so this is a reading list and not a treatment.

## Built with

- JavaScript with HTML and CSS
- Python to build the book list
- [Open Library API](https://openlibrary.org/developers/api) for search and covers and ratings

You don't need an account and nothing you pick is stored.

## Run it

Open `index.html` in a browser. There's nothing to install. If Open Library is down it still works from the starter list but without covers.

```
node path.test.js             # runs the tests
python3 build/build_books.py  # rebuilds the book list after you edit data/starter.txt
```

To add a book just add a line to `data/starter.txt`.

## Future improvements

- Ask people if a path felt right and use that to improve the ratings
- Catch more topics since Open Library tags miss some
- Skip books that come later in a series
- Link to a library copy near you

## More projects

This is one of the projects on [my portfolio](https://duariy.github.io/).
