// One dot does everything. It jumps off the i in the name, opens into a lens, reads the lease,
// joins founders to mentors, and ends up as the dot in the email address.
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
const letter = $('.i'), hero = $('.intro'), lines = $('.lines'), sheet = $('.sheet'), stop = $('.stop');
const SMALL = 13; // the dot's radius while it travels
const VIEW = 200; // the lens is drawn at this radius and scaled to size

body.classList.add('live');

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
  const nav = at($('nav')), name = textBox($('h1', hero)), photo = at($('img', hero)), goal = textBox($('.goal', hero));
  const about = textBox($('.goal + p', hero)), links = at($('.links', hero));
  const wide = W >= 700;
  const left = wide ? Math.max(name.x + name.w, goal.x + goal.w) + 28 : photo.x + photo.w + 18;
  const right = W - (wide ? 28 : 8);
  // It never covers the lines beside it.
  const low = about.x + about.w + 8 > left ? about.y - 10 : links.y + links.h + 24;
  const high = nav.y + nav.h;
  const r = wide ? Math.min((right - left) / 2, (low - high) / 2, 225) : Math.min((right - left) / 2, 101);
  geo.home =
    r < 64
      ? null
      : { x: wide ? (left + Math.min(right, left + r * 2.4)) / 2 : left + r, y: wide ? (high + low) / 2 : photo.y + photo.h / 2 - 5, r, z: 2.4 };
  geo.quiet = { right: Math.max(goal.x + goal.w, links.x + links.w * 0.4), top: goal.y - 12, high, end: at(hero).y + at(hero).h };
  pin(heroTwin, hero);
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
  geo.turns = clamp(Math.round(w.h / (R * 1.5)), 3, 5);
  // Sideways and down the page the words sit further apart than the lines do, so one clause fills the lens.
  geo.zx = 2.3;
  geo.zy = (VIEW * geo.k * 1.25) / clauses[0].el.offsetHeight;
  for (const c of clauses) {
    [c.x, c.y] = middle(c.el);
    c.words.style.left = `${(c.x * geo.zx) / geo.k}px`;
    c.words.style.top = `${(c.y * geo.zy) / geo.k}px`;
  }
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

const measure = () => {
  const W = document.documentElement.clientWidth;
  // Where the dot belongs, from the shapes of Figtree's own i and full stop.
  const i = at(letter.firstElementChild), size = parseFloat(getComputedStyle(letter).fontSize);
  geo.start = { x: i.x + i.w / 2, y: i.y + size * 0.293, r: size * 0.076 };
  const e = at(stop), end = parseFloat(getComputedStyle(stop).fontSize);
  geo.end = { x: e.x + e.w / 2, y: e.y + e.h * (0.95 / 1.2) - end * 0.066, r: end * 0.08 };
  world.style.width = `${W}px`;
  if (hero) measureHero(W);
  if (lines) measureLines(W);
  if (sheet) measureSheet(W);
};

// ---- reading the lease: a weave down the lines
const readingPath = (p) => {
  const w = geo.lines, reach = w.w / 2 - geo.R * 0.9;
  return { x: w.x + w.w / 2 - reach * Math.cos(Math.PI * geo.turns * p), y: mix(w.top, w.low, p), r: geo.R };
};
let read = 0;
const setRead = (value) => {
  read = value;
  for (const c of clauses) if (c.bad && c.when <= read) c.el.classList.add('on');
};
const picked = () => clauses.find((c) => c.input.checked);
const nearest = (x, y) => clauses.reduce((a, b) => (Math.hypot((b.x - x) * 0.6, b.y - y) < Math.hypot((a.x - x) * 0.6, a.y - y) ? b : a));

// ---- joining founders to mentors: across to a mentor, down a row, back to a founder
const CROSS = 0.56, HOP = 0.17, TOTAL = CROSS * 6 + HOP * 5;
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

// ---- where the dot should be
const L = { x: 0, y: 0, r: 10, z: 2, px: 0, py: 0 };
let mode = 'rest', flight = null, mouse = null, last = 0, frame = 0, speed = [0, 0], colour = '';

const choose = () => {
  const H = innerHeight, y = scrollY;
  // On a tall screen the lease is already in view, but the name still comes first.
  if (hero && geo.home && y < 40) return 'hero';
  if (geo.end.y - y < H * 0.92) return 'end';
  if (sheet && geo.sheet.y - y < H * 0.62) return 'sheet';
  if (lines && geo.lines.y - y < H * 0.78) return 'lines';
  return hero && geo.home ? 'hero' : 'rest';
};
// Near an edge the lens stays on the page and still shows the clause it points at.
const over = (c) => {
  const w = geo.lines, W = document.documentElement.clientWidth;
  const x = clamp(c.x, geo.R + 10, W - geo.R - 10), y = clamp(c.y, w.top, w.low);
  return { x, y, r: geo.R, px: c.x - x, py: c.y - y };
};
const target = () => {
  if (mode === 'end') return geo.end;
  if (mode === 'sheet') return joining();
  if (mode === 'lines') {
    if (read >= 1 && !mouse) return over(picked());
    // The words lean towards the middle of the lens, so there is always one clause to read.
    const spot = read < 1 ? readingPath(read) : { ...mouse, r: geo.R }, c = nearest(spot.x, spot.y);
    return { ...spot, px: (c.x - spot.x) * 0.92, py: (c.y - spot.y) * 0.92 };
  }
  if (mode === 'hero' && geo.home) return mouse ? { ...mouse, r: geo.home.r * 0.62, z: geo.home.z } : geo.home;
  return geo.start;
};

const finish = (next) => {
  // Whatever was left half done is finished before leaving.
  if (lines && (next === 'sheet' || next === 'end')) setRead(1);
  if (sheet && (mode === 'sheet' || mode === 'end')) {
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
  const from = { x: L.x, y: clamp(L.y, top, bottom), r: hidden ? SMALL : L.r, z: L.z };
  L.px = L.py = 0;
  mode = next;
  mouse = null;
  flight = { from, first, t: first ? -0.5 : 0, time: next === 'end' || first ? 1.15 : 0.95 };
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
  if (inner < 2) return;
  const k = inner / VIEW, x = L.x + L.px, y = L.y + L.py;
  // While it closes, it still shows the place it is leaving.
  const words = flight && flight.t < 0.5 ? L.words : mode === 'lines';
  if (words !== L.words) {
    L.words = words;
    print.hidden = !words;
    world.hidden = words;
  }
  lens.style.transform = `translate(${L.x}px,${L.y}px) scale(${k})`;
  if (!words) {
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
  const next = flight ? 'ink' : mode === 'sheet' ? 'match' : (mode === 'hero' && !mouse) || (c && c.bad) ? 'flag' : 'ink';
  if (next !== colour) disc.style.backgroundColor = `var(--${(colour = next)})`;
};
const settle = () => {
  if (mode === 'hero') heroWords?.classList.add('on');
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
    const to = { px: 0, py: 0, ...target() }, ease = 1 - Math.exp(-dt * (moving ? 26 : 9));
    let left = 0;
    for (const key in to) {
      left += Math.abs(to[key] - L[key]);
      L[key] += (to[key] - L[key]) * (moving && !(key === 'px' || (key === 'py' && mode === 'lines')) ? 1 : ease);
    }
    if (left > 0.4) busy = true;
    else Object.assign(L, to);
  }
  speed = [(L.x - x) / dt, (L.y - y) / dt];
  tint();
  paint(squash);
  if (busy) wake();
};
// With reduced motion the lens never travels. It is simply already where it is needed.
const place = () => {
  const next = choose();
  if (next === 'rest') return;
  mode = next === 'lines' || (next === 'sheet' && lines) || (next === 'end' && lines) ? 'lines' : next === 'end' && sheet ? 'sheet' : next;
  if (mode === 'end') return;
  Object.assign(L, { px: 0, py: 0 }, target());
  tint();
  paint();
};
const wake = () => {
  if (calm) return place();
  if (frame) return;
  if (performance.now() - last > 100) last = performance.now() - 16;
  frame = requestAnimationFrame(step);
};

// ---- the visitor
addEventListener('pointermove', ({ pointerType, pageX: x, pageY: y }) => {
  if (pointerType !== 'mouse' || flight || calm) return;
  let on = false;
  if (mode === 'hero') on = y > geo.quiet.high && y < geo.quiet.end && !(y > geo.quiet.top && x < geo.quiet.right);
  else if (mode === 'lines' && read >= 1) on = y > geo.lines.y - 10 && y < geo.lines.y + geo.lines.h + 10 && x > geo.lines.x && x < geo.lines.x + geo.lines.w;
  if (!on && !mouse) return;
  mouse = on ? { x, y } : null;
  wake();
});
lines?.addEventListener('change', () => {
  setRead(1);
  mouse = null;
  wake();
});

const start = () => {
  measure();
  Object.assign(L, geo.start);
  if (calm) {
    heroWords?.classList.add('on');
    drawn = TOTAL;
    if (sheet) drawMatches();
    if (lines) setRead(1);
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
Promise.all([document.fonts.load('700 40px Figtree'), document.fonts.load('400 12px Literata')]).then(() => document.fonts.ready).then(start);

let wide = innerWidth;
const redo = () => {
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
new ResizeObserver(() => !frame && geo.end && redo()).observe($('main'));
addEventListener('scroll', wake, { passive: true });
