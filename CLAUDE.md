# parthivpaul.me

Parthiv Paul's portfolio. Astro, static, plain CSS, hosted on Vercel. `main` deploys to the live site, so work on a branch and share the preview first.

- Home page copy: `src/data/home.json`
- The words of the home page: `src/components/Words.astro`. The paper: `src/components/Scene.astro` and `Paper.astro`. What moves it: `src/scripts/book.js`, and `folder.js` for the job folders. The drawing for each job: `JobPic.astro`. The real logos: `src/data/logos.ts` and `public/logos`. The people on the Foundry page: `Person.astro`. The games: `plan.js`, `run.js`, `copycat.js`, `line.js`. The strip that folds: `fold.js`. The letter people can write from any page: `Letter.astro` and `letter.js`
- Case studies: `src/content/work/*.md`. `published: false` hides one everywhere.
- Shared colours and project pages: `src/styles/global.css`. The book: `src/styles/book.css`
- Resume: `public/parthiv-paul-resume.pdf`. Keep its titles and dates the same as the site.

## Rules
- This repo is public. Don't commit private notes, client names or drafts.
- Never add a fact, number or quote that Parthiv hasn't confirmed. Hobbies are travel, hiking, guitar and reading, with no invented places, books or songs. What's confirmed: day hikes near Toronto and mountains when travelling, for the view; self-taught acoustic guitar, played alone in their room; fantasy, sci-fi and manga, One Piece above all; trips with family or friends, planned around food. The mountains and food are drawings of Switzerland, Italy and France, which they’ve been to. Japan is the next trip, so take “soon” out of `home.json` once they’ve gone. Never use stock photos as if they were Parthiv's.
- The one idea is a pop-up book with one thread through it, and a dot that walks the thread. The dot is the one on the i in the name. It dresses up as whoever is reading, and ends as the dot on the i in "hi".
- The cover stays shut until someone opens it, and no page turns by itself. The words "Open the book" stay on the cover the whole time, with a link to the plain page beside them.
- "Cover" in the header shuts the book from any page (`closeUp` in `book.js`), and so does the back arrow on the first page. It starts them over: no outfit, no place kept. Things they've caught and puzzles they've solved stay that way. `/?cover` does the same from the plain page and the project pages.
- Three views: hiring, just looking and plain. The switcher is in the header of every page and keeps you on the same topic. Nobody has to pick, scrolling always works once the book is open, and the resume and menu are always one tap away. `/?for=hiring` and `/?for=looking` skip the opening. `/?for=hiring&short` is the short version for someone with two minutes: four pages, from `routes.short` in `book.js`. A link to any other page brings the whole book back. `/?plain` is the plain page, and it's remembered for the visit.
- `experience` in `home.json` is written up from Parthiv's resume and notes. Velox says only what the public resume says: no client, screenshots or tree counts. The tree puzzle is a toy and has to say so. Its trees move every day, the same for everyone, and a trip is measured on one fixed size so phones and desktops agree on the score. The strip on that wall only has a time on it at the start and the end, because nothing in between was measured.
- On the hiring route the Foundry puzzle comes before anything that gives its answer away.
- `Words.astro` is a whole page by itself. It's what people get without JavaScript, with reduced motion, with `?plain`, and on a phone held sideways. Anything that only makes sense beside the book gets `book-only`.
- White on `--red` has to stay above 4.5:1 for small text, so don't lighten the red. The same red is written out in `Paper.astro`, `Scene.astro`, `Base.astro`, `confetti.js`, `book.css` and `favicon.svg`.
- Orange (`--orange`) only means "a problem in a lease". Literata (`--lease`) is only for words quoted from a lease.
- `src/data/clauses.json` holds LeaseGuard’s real test clauses and scores. Change them only if the real test set or scorer changes. “Where would you draw the line?” counts them live. LeaseGuard’s red flags list starts at 6 because it’s only for the serious ones, and the report still shows the rest. The Foundry drawings are illustrations and have to say so. The people in them (`Person.astro`) are made up.
- Cut paper look: flat colour, white edges, square corners. No rounded cards, tags, gradients or fade-ins. No animation libraries or UI kits.
- Page turns are timed, never tied to scroll position. Nothing loops, and nothing makes a sound until someone plays the guitar page. The run only moves after someone presses start, and stops when the scissors catch the dot.
- One solid button per page of the book at most (`.button`). Everything else is a link or part of the paper.
- The words sit on white paper in ink, 17px on a desktop. Keep it that way: it's what makes the book readable.
- Any link with `data-letter` opens the letter, starting with whatever words are in the attribute. It's a `mailto:` link underneath, so it still works without JavaScript. The letter goes through EmailJS, and its three ids come from `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID` and `VITE_EMAILJS_PUBLIC_KEY`, in `.env` and in Vercel. Without them there's no letter, only the links. The plane flies only once the letter has really gone. When testing, fake `api.emailjs.com` so nothing gets sent.
- A job folder opens on a double click or double tap, and its tag says so. One tap raises it, a second opens it, and the button always works too.
- Jobs read like good resume bullets: what changed, by how much, and how Parthiv did it. Start with the verb and only use confirmed numbers. Google Developer Groups events were run by the whole team, so they're "we", and DevFest Toronto was co-hosted.
- Logos are the real ones, never redrawn or recoloured. Foundry's is from its own website, and Parthiv asked for it to be here. Harvard's rules ask for permission, so if anyone objects, take `foundry` out of `logos.ts`, `home.json` and the Foundry wall in `Scene.astro`. Applied Optimal has no logo online, so it has only a drawing.
- In each job's drawing the dot is doing that job. It moves once, when the file opens or it scrolls into view, and again if you point at it on the timeline. The class is `moves`, because `go` is a row of links.
- Everywhere else, plain words, first person, no em dashes. Write it the way you'd say it: no "not X but Y", no lists of three for rhythm, no neat closing line.

## Things browsers do
- Chrome skips part of the tilted paper behind anything fully solid, so whatever sits over the book is 99% solid.
- Firefox only hides the back of a face that has its own transform, and draws the open cover over the pages, so the cover is hidden once a page stands in front of it.
- Pages a route doesn't use are taken out of the document, not hidden. Hidden ones upset Firefox's layering and keep their buttons in the tab order.
- The book remembers its own place for reload and Back (`place` in sessionStorage). Printing swaps to the plain page.
- Write transforms straight to elements in `book.js`. Setting them through variables on `.book` restyles all of it every frame.
- Safari scrolls `overflow:hidden` boxes when focus moves inside them, even with `preventScroll`. The job file uses `overflow:clip` for that.
- Fingers: across the thread or strings plucks them, up and down always scrolls (`touch-action: pan-y`).

Check 360, 390, 820 and 1440 wide, a short phone (375x553), both routes, Firefox and Safari, and the plain page before calling a visual change done.
