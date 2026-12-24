// One dot does everything. It jumps off the i in the name, opens into a lens, reads the lease,
// joins founders to mentors, draws the timeline, and ends up as the dot in the email address.
// Without this script the page simply shows everything finished.

const $ = (selector, el = document) => el.querySelector(selector);
const $$ = (selector, el = document) => [...el.querySelectorAll(selector)];
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const overshoot = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const make = (className, parent) => {
  const el = document.createElement('div');
  el.className = className;
  parent.append(el);
  return el;
};

const body = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const letter = $('.i'), hero = $('.intro'), lines = $('.lines'), sheet = $('.sheet'), roles = $('.roles'), stop = $('.stop');
const SMALL = 13; // the dot's radius while it travels
const VIEW = 200; // the lens is drawn at this radius and scaled to size

body.dataset.lens = '';

// ---- the dot, the lens, and what can be seen through it
const disc = make('disc', body);
const lens = make('lens', body);
lens.setAttribute('aria-hidden', 'true');
lens.inert = true;

const copy = (el) => {
  const twin = el.cloneNode(true);
  for (const node of [twin, ...$$('[id]', twin)]) node.removeAttribute('id');
  return twin;
};
const world = make('world', lens); // enlarged copies of the first screen and the spreadsheet
const heroTwin = hero && world.appendChild(copy(hero));
const sheetTwin = sheet && world.appendChild(copy(sheet));

// Long clauses are cut down to the words around the problem. The whole clause is always below the lines.
const short = (source) => {
  const p = document.createElement('p');
  const marked = $('mark', source);
  const words = (text) => text.split(/(?<=\s)/);
  if (source.textContent.length <= 112) p.innerHTML = source.innerHTML;
  else if (!marked) p.textContent = `${words(source.textContent.slice(0, 84)).slice(0, -1).join('').trim()}…`;
  else {
    const before = source.firstChild === marked ? '' : source.firstChild.textContent;
    const after = source.lastChild === marked ? '' : source.lastChild.textContent;
    const room = Math.max(20, (100 - marked.textContent.length) / 2);
    const head = before.length > room ? `…${words(before.slice(-room)).slice(1).join('')}` : before;
    const tail = after.length > room ? `${words(after.slice(0, room)).slice(0, -1).join('').trimEnd()}…` : after;
    p.append(head, marked.cloneNode(true), tail);
  }
  return p;
};
const print = make('print', lens); // the words behind each line
const clauses = lines
  ? $$('.line', lines).map((el) => ({
      el,
      input: el.previousElementSibling,
      bad: el.classList.contains('bad'),
      words: print.appendChild(short($('.lease', el.nextElementSibling))),
      seen: -1,
    }))
  : [];
const heroWords = heroTwin && lines ? heroTwin.appendChild(short($('#clause-1 .lease'))) : null;
heroWords?.classList.add('hidden-print');

const notes = make('glass-notes', lens); // one thing worth knowing about each role
const jobs = roles
  ? $$('details', roles).map((el) => {
      const note = document.createElement('p');
      note.textContent = el.dataset.glass;
      notes.append(note);
      note.style.top = `${notes.children.length * 420 - 420}px`;
      return { el, bar: $('.bar', el), track: $('.track', el) };
    })
  : [];
if (roles) {
  // Today moves on between builds.
  const day = new Date(), months = (day.getFullYear() - 2026) * 12 + day.getMonth() - 2 + day.getDate() / 31, now = clamp(months / 14);
  roles.style.setProperty('--now', now);
  roles.classList.toggle('late', now > 0.8);
  for (const { bar } of jobs) if (Number(bar.dataset.from) < now) bar.classList.remove('next');
}
// Small print around the name that only the glass can read. What it finds stays on the page.
const finds = hero
  ? $$(':scope > .finds .find', hero).map((el, i) => ({ el, twin: $$('.finds .find', heroTwin)[i], found: false }))
  : [];
let grab = null, held = null, demo = null, played = false;
if (finds.length) {
  grab = document.createElement('button');
  grab.className = 'grab';
  grab.setAttribute('aria-label', 'Magnifying glass. Drag it, or use the arrow keys, to look around the page.');
  body.append(grab);
}
const show = (layer) => {
  if (L.layer === layer) return;
  L.layer = layer;
  for (const el of [world, print, notes]) el.hidden = el !== layer;
};

// ---- measuring
const geo = {};
const at = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
};
const middle = (el) => {
  const r = at(el);
  return [r.x + r.w / 2, r.y + r.h / 2];
};
const textBox = (el) => {
  const range = document.createRange();
  range.selectNodeContents(el);
  const r = range.getBoundingClientRect();
  return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
};
const ring = (r) => clamp(r * 0.075, 5, 15);
const pin = (twin, el) => {
  const r = at(el);
  twin.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;
};

const measureHero = (W) => {
  const head = at($('.site-head')), name = textBox($('h1', hero)), photo = at($('img', hero)), goal = textBox($('.goal', hero));
  const about = textBox($('.goal + p', hero)), links = at($('.links', hero));
  const wide = W >= 700;
  const left = wide ? Math.max(name.x + name.w, goal.x + goal.w) + 28 : photo.x + photo.w + 18;
  const right = W - (wide ? 28 : 8);
  // It never covers the lines beside it.
  const low = about.x + about.w + 8 > left ? about.y - 10 : links.y + links.h + 24;
  const high = head.y + head.h - 8;
  const r = wide ? Math.min((right - left) / 2, (low - high) / 2, 225) : Math.min((right - left) / 2, 101);
  geo.home =
    r < 64
      ? null
      : { x: wide ? (left + Math.min(right, left + r * 2.4)) / 2 : left + r, y: wide ? (high + low) / 2 : photo.y + photo.h / 2 - 5, r, z: 2.4 };
  geo.name = { ...name, y: name.y + name.h * 0.12, h: name.h * 0.76 };
  geo.heroEnd = at(hero).y + at(hero).h;
  pin(heroTwin, hero);
  for (const f of finds) [f.x, f.y] = middle(f.el);
  if (!geo.home) return;
  const inner = (r - ring(r)) / geo.home.z, from = at(hero);
  heroWords.style.cssText = `left:${geo.home.x - from.x}px;top:${geo.home.y - from.y}px;width:${inner * 1.64}px;font-size:${inner * 0.138}px`;
};

const measureLines = (W) => {
  const w = (geo.lines = at(lines));
  w.h = at(clauses.at(-1).el).y + at(clauses.at(-1).el).h - w.y;
  const R = (geo.R = W >= 700 ? clamp(W * 0.105, 104, 150) : 96);
  // The lens stays clear of the links above the lines and the clause below them.
  w.top = w.y + R - 14;
  w.low = w.y + w.h - R + 10;
  geo.k = (R - ring(R)) / VIEW;
  // Sideways and down the page the words sit further apart than the lines do, so one clause fills the lens.
  geo.zx = 2.3;
  geo.zy = (VIEW * geo.k * 1.25) / clauses[0].el.offsetHeight;
  for (const c of clauses) {
    [c.x, c.y] = middle(c.el);
    c.words.style.left = `${(c.x * geo.zx) / geo.k}px`;
    c.words.style.top = `${(c.y * geo.zy) / geo.k}px`;
  }
  // It stops to read a handful of problems on the way down, from side to side, and ends on the one already picked.
  geo.stops = [];
  for (let i = 0; i < 5; i++) {
    const y = w.y + (w.h * (i + 0.5)) / 6, x = w.x + w.w * (i % 2 ? 0.76 : 0.2);
    geo.stops.push(
      clauses
        .filter((c) => c.bad && c !== picked() && !geo.stops.includes(c))
        .reduce((a, b) => (Math.hypot((b.x - x) * 0.5, b.y - y) < Math.hypot((a.x - x) * 0.5, a.y - y) ? b : a)),
    );
  }
  geo.stops.push(picked());
  for (const c of clauses) {
    let near = 1e9;
    for (let i = 0; i <= 240; i++) {
      const p = readingPath(i / 240), far = Math.hypot(p.x - c.x, p.y - c.y);
      if (far < near) [near, c.when] = [far, i / 240];
      if (far < R * 0.6) break;
    }
  }
};

const NS = 'http://www.w3.org/2000/svg';
const mentorOf = [2, 0, 4, 1, 5, 3], maybe = [[1, 3], [2, 1], [3, 5], [0, 2], [4, 3], [5, 4]];
const measureSheet = (W) => {
  const s = (geo.sheet = at(sheet));
  geo.f = $$('.f', sheet).map(middle);
  geo.m = $$('.m', sheet).map(middle);
  geo.fr = W >= 700 ? clamp(W * 0.08, 74, 112) : 56;
  geo.table = null;
  const curve = (a, b) => {
    const [x, y, u, v] = [a[0] - s.x, a[1] - s.y, b[0] - s.x, b[1] - s.y], q = (u - x) * 0.45;
    return `M${x} ${y}C${x + q} ${y} ${u - q} ${v} ${u} ${v}`;
  };
  pin(sheetTwin, sheet);
  geo.sets = [sheet, sheetTwin].map((el) => {
    $('.drawn', el)?.remove();
    const svg = document.createElementNS(NS, 'svg');
    svg.classList.add('drawn');
    svg.setAttribute('aria-hidden', 'true');
    const add = (d, className) => {
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('class', className);
      svg.append(path);
      return path;
    };
    if (el === sheetTwin) maybe.forEach((mentors, i) => mentors.forEach((k) => add(curve(geo.f[i], geo.m[k]), 'maybe')));
    const paths = mentorOf.map((k, i) => {
      const path = add(i % 2 ? curve(geo.m[k], geo.f[i]) : curve(geo.f[i], geo.m[k]), 'yes');
      path.setAttribute('pathLength', 1);
      return path;
    });
    el.append(svg);
    return { paths, f: $$('.f', el), m: $$('.m', el) };
  });
  drawMatches();
};

const measureRoles = (W) => {
  geo.roles = at(roles);
  geo.wide = W >= 900;
  geo.rr = clamp(W * 0.1, 104, 146);
  for (const job of jobs) {
    const bar = at(job.bar), row = at(job.el);
    Object.assign(job, { x: bar.x, w: bar.w, y: bar.y + bar.h / 2, top: row.y, low: row.y + row.h, rise: bar.h > 20 ? 7 : 4.5, wave: bar.w / Math.max(1, Math.round(bar.w / (bar.h > 20 ? 44 : 30))) });
  }
  // The glass never covers the dates or a description someone has opened.
  const words = document.createRange();
  geo.clear = 0;
  for (const el of $$('.dates,[open]>p', roles)) {
    words.selectNodeContents(el);
    geo.clear = Math.max(geo.clear, words.getBoundingClientRect().right + 16);
  }
  let time = 0;
  for (const job of jobs) {
    job.from = time;
    job.time = 0.14 + job.w / 1500;
    time += job.time + 0.16;
  }
  geo.ride = time - 0.16;
  drawRoles();
};

const measureEnd = () => {
  const e = at(stop), end = parseFloat(getComputedStyle(stop).fontSize);
  geo.end = { x: e.x + e.w / 2, y: e.y + e.h * (0.95 / 1.2) - end * 0.066, r: end * 0.08 };
};

const measure = () => {
  const W = document.documentElement.clientWidth;
  // Where the dot belongs, from the shapes of Figtree's own i and full stop.
  const i = at(letter.firstElementChild), size = parseFloat(getComputedStyle(letter).fontSize);
  geo.start = { x: i.x + i.w / 2, y: i.y + size * 0.293, r: size * 0.076 };
  measureEnd();
  world.style.width = `${W}px`;
  if (hero) measureHero(W);
  if (lines) measureLines(W);
  if (sheet) measureSheet(W);
  if (roles) measureRoles(W);
};

// ---- reading the lease: across, stop, read, and on to the next
const readingPath = (p) => {
  const i = Math.min(geo.stops.length - 1, Math.floor(p * geo.stops.length)), t = inOut(clamp((p * geo.stops.length - i) / 0.42));
  const from = over(geo.stops[Math.max(0, i - 1)]), to = over(geo.stops[i]);
  return { x: mix(from.x, to.x, t), y: mix(from.y, to.y, t), px: mix(from.px, to.px, t), py: mix(from.py, to.py, t), r: geo.R };
};
let read = 0;
const setRead = (value) => {
  read = value;
  for (const c of clauses) if (c.bad && c.when <= read) c.el.classList.add('on');
};
const picked = () => clauses.find((c) => c.input.checked);
const nearest = (x, y) => clauses.reduce((a, b) => (Math.hypot((b.x - x) * 0.6, b.y - y) < Math.hypot((a.x - x) * 0.6, a.y - y) ? b : a));

// ---- joining founders to mentors: across to a mentor, down a row, back to a founder
const CROSS = 0.44, HOP = 0.12, TOTAL = CROSS * 6 + HOP * 5;
let drawn = 0;
const bezier = (a, b, t) => {
  const q = (b[0] - a[0]) * 0.45, u = 1 - t, k = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
  return [k[0] * a[0] + k[1] * (a[0] + q) + k[2] * (b[0] - q) + k[3] * b[0], (k[0] + k[1]) * a[1] + (k[2] + k[3]) * b[1]];
};
const ends = (n) => (n % 2 ? [geo.m[mentorOf[n]], geo.f[n]] : [geo.f[n], geo.m[mentorOf[n]]]);
const split = (time) => {
  const n = Math.min(5, Math.floor(time / (CROSS + HOP))), t = time - n * (CROSS + HOP);
  return [n, clamp(t / CROSS), clamp((t - CROSS) / HOP)];
};
// How much of the line is behind the point at t.
const along = (t) => {
  if (!geo.table) {
    const [a, b] = ends(0);
    let from = a;
    geo.table = [0];
    for (let i = 1; i <= 60; i++) {
      const to = bezier(a, b, i / 60);
      geo.table.push(geo.table[i - 1] + Math.hypot(to[0] - from[0], to[1] - from[1]));
      from = to;
    }
  }
  const i = Math.min(59, Math.floor(t * 60));
  return mix(geo.table[i], geo.table[i + 1], t * 60 - i) / geo.table[60];
};
const drawMatches = () => {
  const [n, t] = split(drawn);
  mentorOf.forEach((mentor, i) => {
    const v = drawn >= TOTAL || i < n ? 1 : i === n ? along(smooth(t)) : 0;
    for (const { paths, f, m } of geo.sets) {
      paths[i].style.strokeDashoffset = 1 - v;
      paths[i].style.visibility = v ? '' : 'hidden';
      f[i].classList.toggle('on', i % 2 ? v > 0.96 : v > 0.02);
      m[mentor].classList.toggle('on', i % 2 ? v > 0.02 : v > 0.96);
    }
  });
};
const joining = () => {
  const [n, t, hop] = split(drawn), [a, b] = ends(n);
  let [x, y] = bezier(a, b, smooth(t));
  if (hop && n < 5) {
    const [c] = ends(n + 1);
    [x, y] = [mix(b[0], c[0], smooth(hop)), mix(b[1], c[1], smooth(hop))];
  }
  // At the end it lifts a little, so the caption below stays readable.
  const top = drawn >= TOTAL ? Math.min(y, geo.sheet.y + geo.sheet.h + 8 - geo.fr) : y;
  return { x, y: top, py: y - top, r: geo.fr, z: 2.1 };
};

// ---- drawing the timeline: the dot rolls along the top of each wave, then hops back to the start of the next
let ridden = 0;
const ROLL = 10;
const crest = (job, x) => job.y - job.rise * Math.cos((2 * Math.PI * (x - job.x)) / job.wave) - ROLL - job.rise * 0.46;
const drawRoles = () => {
  for (const job of jobs) {
    const v = clamp((ridden - job.from) / job.time);
    job.bar.style.clipPath = v < 0.999 ? `inset(-4px ${(1 - v) * 100}% -4px -4px)` : '';
  }
};
const riding = () => {
  const i = jobs.findLastIndex((job) => ridden >= job.from), job = jobs[i], t = (ridden - job.from) / job.time;
  if (t <= 1 || !jobs[i + 1]) {
    const x = job.x + job.w * clamp(t);
    return { x, y: crest(job, x), r: ROLL };
  }
  const next = jobs[i + 1], hop = clamp((ridden - job.from - job.time) / 0.16), x = job.x + job.w;
  return { x: mix(x, next.x, hop), y: mix(crest(job, x), crest(next, next.x), hop) - Math.sin(hop * Math.PI) * 22, r: ROLL };
};
let chosen = jobs.find(({ el }) => el.open) ?? jobs[0];
const resting = () => {
  const job = mouse?.job ?? chosen;
  // On a small screen there's no room for the glass, so the dot waits at the end of the line.
  if (!geo.wide) return { x: job.x + job.w - ROLL, y: crest(job, job.x + job.w - ROLL), r: ROLL };
  const { x, w, y, h } = geo.roles, far = x + w - geo.rr * 0.8;
  return { x: clamp(job.x + job.w / 2, Math.min(geo.clear + geo.rr, far), far), y: clamp(job.y, y + geo.rr * 0.7, y + h - geo.rr * 0.7), r: geo.rr, py: job.y };
};

// ---- where the dot should be
const L = { x: 0, y: 0, r: 10, z: 2, px: 0, py: 0 };
let mode = 'rest', flight = null, mouse = null, last = 0, frame = 0, speed = [0, 0], colour = '';

const choose = () => {
  const H = innerHeight, y = scrollY;
  // On a tall screen the lease is already in view, but the name still comes first.
  if (hero && geo.home && y < 40) return 'hero';
  if (geo.end.y - y < H * 0.92) return 'end';
  if (roles && geo.roles.y - y < H * 0.7) return 'roles';
  if (sheet && geo.sheet.y - y < H * 0.72) return 'sheet';
  if (lines && geo.lines.y - y < H * 0.78) return 'lines';
  return hero && geo.home ? 'hero' : 'rest';
};
// Near an edge the lens stays on the page and still shows the clause it points at.
const over = (c) => {
  const w = geo.lines, W = document.documentElement.clientWidth;
  const x = clamp(c.x, geo.R + 10, W - geo.R - 10), y = clamp(c.y, w.top, w.low);
  return { x, y, r: geo.R, px: c.x - x, py: c.y - y };
};
// Someone using the arrow keys needs to see the line they're on, so the glass sits beside it.
const beside = (c) => {
  const w = geo.lines, half = c.el.offsetWidth / 2 + geo.R + 14, side = c.x > w.x + w.w / 2 ? -1 : 1;
  let x = c.x + half * side, y = clamp(c.y, w.top, w.low);
  if (x < geo.R + 10 || x > document.documentElement.clientWidth - geo.R - 10) {
    x = over(c).x;
    y = c.y + (geo.R + 24) * (c.y > w.y + w.h / 2 ? -1 : 1);
  }
  return { x, y, r: geo.R, px: c.x - x, py: c.y - y };
};
const target = () => {
  if (mode === 'end') return geo.end;
  if (mode === 'sheet') return joining();
  if (mode === 'roles') return ridden < geo.ride ? riding() : resting();
  if (mode === 'lines') {
    if (read < 1) {
      // While it reads, it stays on the screen.
      const spot = readingPath(read), y = clamp(spot.y, scrollY + geo.R + 78, Math.max(geo.lines.low, spot.y));
      const eye = [spot.x + spot.px, spot.y + spot.py], c = nearest(...eye);
      return { ...spot, y, px: spot.px + (c.x - eye[0]) * 0.92, py: spot.py + spot.y - y + (c.y - eye[1]) * 0.92 };
    }
    if (!mouse) {
      const c = picked();
      return c.input.matches(':focus-visible') ? beside(c) : over(c);
    }
    // The words lean towards the middle of the lens, so there is always one clause to read.
    const c = nearest(mouse.x, mouse.y), x = clamp(mouse.x, geo.R + 10, document.documentElement.clientWidth - geo.R - 10);
    return { x, y: mouse.y, r: geo.R, px: mouse.x + (c.x - mouse.x) * 0.92 - x, py: (c.y - mouse.y) * 0.92 };
  }
  if (mode === 'hero' && geo.home) {
    if (held) return { x: held.x, y: held.y, r: geo.home.r * 0.72, z: geo.home.z * 0.9 };
    if (demo) return { x: clamp(demo.x, geo.home.r * 0.72, document.documentElement.clientWidth - geo.home.r * 0.72), y: demo.y, r: geo.home.r * 0.72, z: geo.home.z * 0.9 };
    if (mouse?.name) return { x: mouse.x, y: mouse.y, r: geo.home.r * 0.55, z: geo.home.z };
    // It leans a little towards the mouse, and the words stay where they are.
    const lean = mouse ? [clamp((mouse.x - geo.home.x) / 50, -12, 12), clamp((mouse.y - geo.home.y) / 50, -12, 12)] : [0, 0];
    return { ...geo.home, x: geo.home.x + lean[0], y: geo.home.y + lean[1], px: -lean[0], py: -lean[1] };
  }
  return geo.start;
};

const finish = (next) => {
  // Whatever was left half done is finished before leaving.
  const order = ['rest', 'hero', 'lines', 'sheet', 'roles', 'end'], done = Math.max(order.indexOf(next), order.indexOf(mode));
  if (lines && done > 2) setRead(1);
  if (roles && (mode === 'roles' || done > 4)) {
    ridden = geo.ride;
    drawRoles();
  }
  if (sheet && (mode === 'sheet' || done > 3)) {
    drawn = TOTAL;
    drawMatches();
  }
};
const go = (next) => {
  finish(next);
  const first = mode === 'rest', top = scrollY - 40, bottom = scrollY + innerHeight + 40;
  if (mode === 'end') body.classList.add('waiting');
  if (first) letter.classList.add('gone');
  const hidden = L.y < top - L.r || L.y > bottom + L.r;
  const dark = mode === 'roles', from = { x: L.x, y: clamp(L.y, top, bottom), r: hidden ? SMALL : L.r, z: L.z };
  L.px = L.py = 0;
  mode = next;
  mouse = held = demo = null;
  if (grab && next !== 'hero') grab.hidden = true;
  flight = { from, first, dark, t: first ? (window.portrait ? -0.25 : -0.5) : 0, time: next === 'end' || first ? 1.15 : 0.95 };
  disc.style.opacity = '';
  wake();
};

const fly = (to) => {
  const { from, first, t } = flight;
  if (t < 0) {
    // A small crouch before the jump.
    const k = Math.sin((clamp((t + 0.28) / 0.28) * Math.PI) / 2);
    Object.assign(L, { x: from.x, y: from.y + from.r * 0.35 * k, r: from.r });
    return 0.3 * k;
  }
  // Once it has left, the letter grows a new dot.
  if (first && t > 0.35) letter.classList.add('back');
  if (mode === 'end') {
    // Dropped from above, it bounces once and settles.
    const fall = clamp(t / 0.55), bounce = clamp((t - 0.55) / 0.3), settle = clamp((t - 0.85) / 0.15);
    L.x = mix(from.x, to.x, fall);
    L.y = mix(from.y, to.y, fall * fall) - Math.sin(bounce * Math.PI) * 74 - Math.sin(settle * Math.PI) * 14;
    L.r = mix(mix(from.r, SMALL, clamp(t / 0.25)), to.r, clamp((t - 0.3) / 0.25));
    return bounce > 0 && bounce < 0.12 ? 0.32 : 0;
  }
  const e = inOut(clamp(t / 0.86)), far = Math.hypot(to.x - from.x, to.y - from.y);
  L.x = mix(from.x, to.x, e);
  L.y = mix(from.y, to.y, e) - Math.sin(Math.PI * e) * Math.min(150, far * 0.24);
  const small = first ? mix(from.r, SMALL + 4, clamp(t / 0.4)) : mix(from.r, SMALL, inOut(clamp(t / 0.3)));
  const open = clamp((t - 0.56) / 0.44);
  // It stays a dot when that is all it needs to be.
  if (to.r < 24) {
    L.r = mix(mix(from.r, SMALL, inOut(clamp(t / 0.3))), to.r, open);
    return 0;
  }
  L.r = open > 0 ? mix(small, to.r, overshoot(open)) : small;
  if (t > 0.5) Object.assign(L, { z: to.z ?? L.z, px: to.px ?? 0, py: to.py ?? 0 });
  return 0;
};

const paint = (squash = 0) => {
  // The middle opens like an iris once the dot is bigger than a dot.
  const inner = L.r < 24 ? 0 : (L.r - ring(L.r)) * clamp((L.r - 24) / 26);
  const long = inner ? 0 : clamp(Math.hypot(...speed) / 5200, 0, 0.55), turn = long > 0.02 ? Math.atan2(speed[1], speed[0]) : 0;
  const s = L.r / 50;
  disc.style.visibility = 'visible';
  disc.style.transform = `translate(${L.x}px,${L.y}px) rotate(${turn}rad) scale(${s * (1 + long + squash)},${s * (1 - long * 0.45 - squash)})`;
  lens.style.visibility = inner < 2 ? 'hidden' : 'visible';
  if (inner < 2) {
    // Left where it was, it could make a narrower window scroll sideways.
    lens.style.transform = '';
    return;
  }
  const k = inner / VIEW, x = L.x + L.px, y = L.y + L.py;
  // While it closes, it still shows the place it is leaving.
  if (!flight || flight.t > 0.5) show(mode === 'lines' ? print : mode === 'roles' ? notes : world);
  lens.style.transform = `translate(${L.x}px,${L.y}px) scale(${k})`;
  if (L.layer === notes) {
    // The notes sit one above the other and slide past as the glass moves between rows.
    const row = L.py, i = clamp(jobs.findLastIndex((job) => job.y <= row), 0, jobs.length - 1), next = jobs[i + 1];
    const f = next ? i + clamp((row - jobs[i].y) / (next.y - jobs[i].y)) : i;
    notes.style.transform = `translateY(${VIEW - f * 420}px)`;
    return;
  }
  if (L.layer === world) {
    const q = L.z / k;
    world.style.transform = `translate(${VIEW - q * x}px,${VIEW - q * y}px) scale(${q})`;
    return;
  }
  print.style.transform = `translate(${VIEW - (geo.zx * x) / geo.k}px,${VIEW - (geo.zy * y) / geo.k}px)`;
  for (const c of clauses) {
    const far = Math.hypot(((c.x - x) * geo.zx) / 1.15, (c.y - y) * geo.zy) / geo.R;
    const seen = Math.round(clamp(1.75 - far * 1.5) * 20) / 20;
    if (seen !== c.seen) c.words.style.opacity = c.seen = seen;
  }
};
const tint = () => {
  const c = mode === 'lines' && read >= 1 && (mouse ? nearest(mouse.x, mouse.y) : picked());
  // On the dark section the dot is white and the glass has a sky blue rim.
  const light = flight ? (mode === 'roles') === flight.t > 0.4 && (mode === 'roles' || flight.dark) : mode === 'roles';
  const next = light ? (flight || !geo.wide || ridden < geo.ride ? 'paper' : 'sky') : flight ? 'ink' : mode === 'sheet' ? 'match' : (mode === 'hero' && !mouse?.name && !held && !demo) || (c && c.bad) ? 'flag' : 'ink';
  if (next !== colour) disc.style.backgroundColor = `var(--${(colour = next)})`;
};
const settle = () => {
  if (mode === 'hero') {
    heroWords?.classList.add('on');
    if (grab) grab.hidden = false;
    // Left alone, the glass reads one of them itself, so people who only watch see how it works.
    if (finds.length && !played) setTimeout(() => {
      if (mode !== 'hero' || mouse || held || played) return;
      demo = finds.at(-1);
      wake();
      setTimeout(() => {
        demo = null;
        wake();
      }, 2100);
    }, 1500);
  }
  if (mode === 'end') {
    body.classList.remove('waiting');
    disc.style.opacity = 0;
  }
};

const step = (now) => {
  frame = 0;
  const dt = clamp((now - last) / 1000, 0.001, 0.034), next = choose();
  last = now;
  if (next !== mode && next !== 'rest' && !(flight?.first && flight.t < 0.6)) go(next);
  if (mode === 'rest') return;
  const [x, y] = [L.x, L.y];
  let busy = true, squash = 0;
  if (flight) {
    flight.t += dt / flight.time;
    if (flight.t >= 1) {
      flight = null;
      letter.classList.add('gone', 'back');
      Object.assign(L, { px: 0, py: 0 }, target());
      settle();
    } else squash = fly(target());
  } else {
    busy = false;
    let moving = false;
    if (mode === 'lines' && read < 1) {
      moving = true;
      const goal = clamp((innerHeight * 0.78 - (geo.lines.y - scrollY)) / Math.max(240, geo.lines.h * 0.75));
      if (goal > read) {
        setRead(Math.min(goal, read + dt / 4.2));
        busy = true;
      }
    }
    if (mode === 'sheet' && drawn < TOTAL) {
      moving = busy = true;
      drawn = Math.min(TOTAL, drawn + dt);
      drawMatches();
    }
    if (mode === 'roles' && ridden < geo.ride) {
      moving = true;
      // On a small screen it never draws a row that hasn't been scrolled to yet.
      const seen = geo.wide ? jobs.at(-1) : jobs.findLast((job) => job.y < scrollY + innerHeight * 0.96);
      const goal = seen ? seen.from + seen.time : 0;
      if (goal > ridden) {
        ridden = Math.min(goal, ridden + dt);
        drawRoles();
        busy = true;
      }
    }
    const to = { px: 0, py: 0, ...target() }, ease = 1 - Math.exp(-dt * (moving ? 26 : 9));
    let left = 0;
    for (const key in to) {
      left += Math.abs(to[key] - L[key]);
      L[key] += (to[key] - L[key]) * (moving && !(key === 'px' || (key === 'py' && mode === 'lines')) ? 1 : ease);
    }
    if (left > 0.4) busy = true;
    else Object.assign(L, to);
  }
  if (mode === 'hero' && !flight && grab) look();
  speed = [(L.x - x) / dt, (L.y - y) / dt];
  tint();
  paint(squash);
  if (busy) wake();
};
// With reduced motion the lens never travels. It is simply already where it is needed.
const place = () => {
  const next = choose();
  if (next === 'rest') return;
  mode = next === 'sheet' && lines ? 'lines' : next === 'end' && roles ? 'roles' : next;
  if (mode === 'end') return;
  if (mode === 'roles' && !geo.wide) return;
  Object.assign(L, { px: 0, py: 0 }, target());
  tint();
  paint();
};
// What the glass is over, and the button that lets it be picked up.
const look = () => {
  const inner = L.r - ring(L.r);
  grab.style.cssText = `width:${L.r * 2}px;height:${L.r * 2}px;transform:translate(${L.x - L.r}px,${L.y - L.r}px)`;
  for (const f of finds)
    if (!f.found && Math.hypot(f.x - L.x - L.px, f.y - L.y - L.py) < inner * 0.5) {
      f.found = true;
      f.el.classList.add('found');
    }
};
if (grab) {
  const carry = (x, y, touch) => {
    held = { x: clamp(x, 40, document.documentElement.clientWidth - 40), y: clamp(y - (touch ? geo.home.r * 0.6 : 0), 40, geo.heroEnd) };
    mouse = demo = null;
    played = true;
    wake();
  };
  grab.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    grab.focus({ preventScroll: true, focusVisible: false });
    grab.setPointerCapture(e.pointerId);
    carry(e.pageX, e.pageY, e.pointerType !== 'mouse');
  });
  grab.addEventListener('pointermove', (e) => grab.hasPointerCapture(e.pointerId) && carry(e.pageX, e.pageY, e.pointerType !== 'mouse'));
  const drop = () => {
    held = null;
    wake();
  };
  // Let go of it and it swings back.
  for (const type of ['lostpointercapture', 'blur']) grab.addEventListener(type, drop);
  grab.addEventListener('keydown', (event) => {
    const { key } = event;
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
    if (key === 'Escape') drop();
    if (!way) return;
    event.preventDefault();
    const from = held ?? L;
    carry(from.x + way[0] * 44, from.y + way[1] * 44);
  });
}
const wake = () => {
  if (!geo.end) return;
  if (calm) return place();
  if (frame) return;
  if (performance.now() - last > 100) last = performance.now() - 16;
  frame = requestAnimationFrame(step);
};

// ---- the visitor
let dwell = 0;
addEventListener('pointermove', ({ pointerType, pageX: x, pageY: y }) => {
  if (pointerType !== 'mouse' || flight || calm || held) return;
  let on = false, name = false;
  clearTimeout(dwell);
  if (mode === 'hero') {
    const n = geo.name;
    on = y < geo.heroEnd;
    name = x > n.x && x < n.x + n.w && y > n.y && y < n.y + n.h;
  } else if (mode === 'lines') on = y > geo.lines.y - 10 && y < geo.lines.y + geo.lines.h + 10 && x > geo.lines.x && x < geo.lines.x + geo.lines.w;
  else if (mode === 'roles' && geo.wide && ridden >= geo.ride) {
    const job = x > geo.roles.x && x < geo.roles.x + geo.roles.w && jobs.find(({ top, low }) => y > top && y < low);
    if (job === (mouse?.job ?? false)) return;
    mouse = job ? { job } : null;
    return wake();
  }
  if (!on && !mouse) return;
  mouse = on ? { x, y, name } : null;
  if (on && mode === 'lines') {
    setRead(1);
    // Staying on a line for a moment picks it, so the words below match the glass.
    dwell = setTimeout(() => (nearest(x, y).input.checked = true), 160);
  }
  wake();
});
lines?.addEventListener('change', () => {
  setRead(1);
  mouse = null;
  picked().el.scrollIntoView({ block: 'nearest' });
  wake();
});

for (const job of jobs)
  job.el.addEventListener('toggle', () => {
    if (job.el.open) chosen = job;
    mouse = null;
    if (geo.end) measureRoles(document.documentElement.clientWidth);
    wake();
  });

const start = () => {
  L.layer = null;
  // Wide screens have the glass, so the list starts closed and stays short.
  if (innerWidth >= 900) for (const { el } of jobs) el.open = false;
  show(world);
  measure();
  Object.assign(L, geo.start);
  if (calm) {
    heroWords?.classList.add('on');
    drawn = TOTAL;
    if (sheet) drawMatches();
    if (lines) setRead(1);
    if (roles) {
      ridden = geo.ride;
      drawRoles();
    }
    return place();
  }
  body.classList.add('waiting');
  // Coming back to the middle of a page, the lens drops in from above.
  if (choose() !== 'hero' && scrollY > 40) {
    L.y = -999;
    heroWords?.classList.add('on');
  }
  wake();
};
// It starts with the backup fonts if these can't be fetched.
Promise.allSettled([document.fonts.load('700 40px Figtree'), document.fonts.load('400 12px Literata'), window.arrival]).then(start);

let wide = innerWidth;
const redo = () => {
  if (!geo.end) return;
  measure();
  if (!flight && mode !== 'rest' && !calm) Object.assign(L, { px: 0, py: 0 }, target());
  if (mode === 'rest') Object.assign(L, geo.start);
  wake();
};
// A phone's address bar changes only the height, so that just needs a fresh look.
addEventListener('resize', () => {
  if (innerWidth === wide) return wake();
  wide = innerWidth;
  redo();
});
// Opening a role moves only what is below it, so the glass can glide instead of jumping.
new ResizeObserver(() => {
  if (!geo.end) return;
  if (!roles || Math.abs(at(roles).y - geo.roles.y) > 1) return redo();
  measureRoles(document.documentElement.clientWidth);
  measureEnd();
  wake();
}).observe($('main'));
addEventListener('scroll', () => {
  // Scrolling away lets go of the name.
  if (mode === 'hero') mouse = null;
  wake();
}, { passive: true });
