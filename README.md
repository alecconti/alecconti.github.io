# alecconti.github.io

My room, in the browser. The red tower holds the site: work, agents and projects are bound as books, and the notebooks show what I'm learning, printed live from [Lexicon](https://github.com/alecconti/Lexicon).

Run it with `python3 -m http.server 8000` and open http://localhost:8000. There is no build step.

It lives at https://alecconti.vercel.app. Vercel publishes `main` on every push and gives each other branch its own preview link. GitHub Pages publishes `main` too, only so that old links to alecconti.github.io keep working: a line at the top of `index.html` and `read.html` forwards them, to the same page and book.

## Moving around

Drag to move, scroll or pinch to zoom, shift-drag to look round, arrow keys to walk, Esc to step back. Click a book to open it, or a picture, the chair, the lamp or the fan to go and see it.

## Things that aren't mentioned on the page

- **The cactus** wobbles, wobbles more, then takes the whole shelf down with it. Typing `timber` skips the first two. The books still open from the floor.
- **The pictures** sway, go crooked, then fall and end up leaning on the wall.
- **The tree** drops leaves when it's shaken. Do it twice and the bluebird that lives in it flies out, sits on a picture for a while, and goes home. Poke what it's sitting on and it moves.
- When the shelf lands, everything else in the room feels it.
- **Tidy up** appears when there's something to tidy, and puts it all back.

## The fan

It never stops, so it is drawn by itself, in a small picture laid over the finished room. Everything else still settles and is left alone. It slows to a stop while a book is open, costs nothing when it's out of sight, and doesn't turn at all for visitors who ask for reduced motion. The speed is `PACE` in `js/fan.js`.

## The light

Three versions share one room. Try them with `?look=morning`, `?look=lamplight` or `?look=night`. The one visitors get is the default in `chooseLook()`, at the end of `js/looks.js`.

## Changing what the books say

The words live in `js/books.js`. To add a book, add an entry to `STATIC_BOOKS`. Then run

    node tools/build-text.mjs

which rewrites the plain versions of the site: `read.html` for people, `llms.txt` for agents, and `sitemap.xml`.

Field Notes, Commonplace, A Private Lexicon and the Reading and Finished books come from Lexicon's public feed on every visit. In Lexicon, mark a book Reading or Finished on its source page to move it between shelves, and tag anything `Private` to keep it off the site. The paperbacks at the bottom are `LIBRARY`, the ones from my shelf at home. They don't open, unless Lexicon has the same title: then that copy moves up to the reading shelf, in its own jacket, and opens to my notes.

My two favorite books ever have a shelf of their own, in `FAVORITES`. Their covers are drawn in code, in `COVERS` in `js/textures.js`.

## Files

| File | What it does |
| --- | --- |
| `js/main.js` | The shelf, the camera, and everything you can touch |
| `js/room.js` | Walls, mouldings, door, window, floor, rug, tower and cactus, and where everything stands |
| `js/furniture.js` | The reading chair, its table, the lamp and the curtains |
| `js/fan.js` | The ceiling fan |
| `js/briefcase.js` | The briefcase |
| `js/studio.js` | Light, shadows, materials, and the slow exposure when nothing moves |
| `js/screen.js` | Lets the room carry on behind Safari's bars on an iPhone |
| `js/glass.js` | The glass buttons. The bending itself is the last step in `js/studio.js` |
| `js/geometry.js`, `js/textures.js` | How a book is built and stamped; cloth, oak, grasscloth, plaster and paper |
| `js/pictures.js`, `img/` | What hangs on the wall, with sources in `img/README.md` |
| `js/reader.js` | Page layout and page turns |
| `js/mischief.js` | What happens when you poke things, and tidying up afterwards |
| `js/physics.js` | How things fall. Loaded on the first poke |
| `js/ficus.js`, `js/bird.js` | The tree, its leaves, and who lives in it |
| `js/visits.js` | Vercel and Google Analytics, only on the live site |
| `vercel.json` | Passes the Lexicon feed through the site's own address |
| `js/vendor/` | Three.js r170 and cannon-es 0.20, kept here so the site doesn't depend on a CDN |

Without WebGL, the shelf becomes a row of flat spines that open the same way.
