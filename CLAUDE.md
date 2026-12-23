# parthivpaul.me

Parthiv Paul's portfolio. Astro, static, plain CSS, hosted on Vercel. `main` deploys to the live site, so work on a branch and share the preview first.

- Home page copy: `src/data/home.json`
- Case studies: `src/content/work/*.md`. `published: false` hides one everywhere.
- Design tokens: top of `src/styles/global.css`
- Resume: `public/parthiv-paul-resume.pdf`. Keep its titles and dates the same as the site.

## Rules
- This repo is public. Don't commit private notes, client names or drafts.
- Never add a fact, number or quote that Parthiv hasn't confirmed.
- Pages must work without JavaScript. No animation libraries or UI kits.
- Orange (`--flag`) only means "a problem". Bright blue (`--match`) only means "a match", plus the focus ring. Literata (`--lease`) is only for words quoted from a lease.
- The one idea is sorting. One idea per screen: a picture and a sentence or two, with the rest on the project page. Round shapes, plenty of space. Don’t add cards, tags, icons, stat tiles or fade-ins on every section.
- One solid button per screen at most (`.button`). Everything else is a plain link.
- `src/data/clauses.json` holds LeaseGuard’s real test clauses and scores. Change them only if the real test set or scorer changes. The Foundry drawing is an illustration and has to say so.
- Motion moves only transform, translate, scale, opacity, clip-path or a dot’s size, and is off for reduced motion. It plays once, except the home page dots, which follow the scroll until someone picks a clause. Nothing loops. Without motion or JavaScript, everything shows finished.
- Keep the home page short. A recruiter should get it in 10 seconds.
- Plain words, first person, no em dashes.
- Check 390, 820 and 1440 wide before calling a visual change done.
