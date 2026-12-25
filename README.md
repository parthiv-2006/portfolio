# parthivpaul.me

My portfolio, as a pop-up book. Live at [parthivpaul.me](https://www.parthivpaul.me).

The cover stays shut until you open it. One thread runs through the book and a dot walks along it. There are three ways to see everything, and you can switch between them from any page: hiring (my work first, with two puzzles taken from real projects), just looking (a hike, a run, a guitar that plays, a manga page and seven things to catch) and plain. "Cover" shuts the book again from anywhere.

It is a static [Astro](https://astro.build) site with plain CSS and JavaScript, no animation libraries, hosted on Vercel. The book is optional. Every page works without JavaScript, and with reduced motion or [`?plain`](https://www.parthivpaul.me/?plain) the home page is an ordinary page.

## Run it

You need Node 22.23.4 or newer.

```sh
npm install
npm run dev      # local site with live reload
npm run build    # writes the finished site to dist/
npm run preview  # serves dist/ locally
```

`npm run preview` ignores `vercel.json`, so test redirects on a Vercel preview link.

## Change the content

| What | Where |
|---|---|
| Home page text | `src/data/home.json` |
| Case studies | `src/content/work/*.md` |
| The 45 test clauses | `src/data/clauses.json` |
| The pages of the book | `src/components/Scene.astro` and `Words.astro` |
| How the book moves | `src/scripts/book.js` |
| The job folders opening | `src/scripts/folder.js` |
| The little drawing for each job | `src/components/JobPic.astro` |
| The real company logos | `src/data/logos.ts` and `public/logos` |
| The games | `src/scripts/plan.js`, `run.js` and `copycat.js` |
| Colours and type | `src/styles/global.css` and `book.css` |
| Resume | `public/parthiv-paul-resume.pdf` |

Set `published: false` in a case study to remove its page, its home page section, its sitemap entry and every link to it.

## Deploy

`main` deploys to the live site. Push a branch to get a preview link first.
