# parthivpaul.me

My portfolio: who I am, two case studies and my experience. Live at [parthivpaul.me](https://www.parthivpaul.me).

It is a static [Astro](https://astro.build) site with plain CSS, hosted on Vercel. Every page works without JavaScript. The only scripts are Vercel Web Analytics and a few lines in `src/layouts/Base.astro` that play each figure once when it scrolls into view.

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
| The 45 test clauses in the chart | `src/data/clauses.json` |
| Chart, clause pair and Foundry drawing | `src/components/` |
| Colours, type, spacing and motion | `src/styles/global.css` |
| Resume | `public/parthiv-paul-resume.pdf` |

Set `published: false` in a case study to remove its page, its home page section, its sitemap entry and every link to it.

## Deploy

`main` deploys to the live site. Push a branch to get a preview link first.
