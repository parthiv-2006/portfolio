// One book, one thread, one dot. The scroll position says which page the book is on and how far along the thread the dot has walked.
// Turning a page is always one timed move, so a page is never left half turned. Transforms are written straight to the pages and
// the paper standing on them, because setting them through variables on the book makes the browser restyle all of it every frame.
import { write } from './letters.js';
import { gather } from './opening.js';
import { pluck } from './sound.js';
import { toss } from './confetti.js';
import { planDay } from './plan.js';
import { runner } from './run.js';
import { drawLine } from './line.js';
import { foldUp } from './fold.js';
import { copycat } from './copycat.js';
import { jobFiles } from './folder.js';

const root = document.documentElement;
if (root.classList.contains('booked')) {
  window.bookReady = true;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const spring = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
  const rad = Math.PI / 180;
  // Some browsers refuse storage in private windows. The book then just forgets between pages.
  const keep = {
    get: (key) => { try { return sessionStorage.getItem(key); } catch { return null; } },
    set: (key, value) => { try { sessionStorage.setItem(key, value); } catch {} },
  };
  const book = $('.book'), scroller = $('.scroller'), stage = $('.stage'), dot = $('.dot'), cover = $('.cover'), sticker = $('.sticker'), say = $('.say'), pages = $('.pages');
  const written = [...say.children], legs = $('.legs'), clothes = $('.outfit-on');
  const clauses = JSON.parse($('#clauses').textContent);

  // ---- the thread on each page
  const straight = (f) => Array.from({ length: 121 }, (_, i) => [(i / 120) * 100, f((i / 120) * 100)]);
  const flat = () => 0;
  // Small print, a ridge, and three flights.
  const wavy = (x) => 0.55 * Math.sin(x * 1.4);
  const hills = [[0, 0], [9, -1], [20, -9], [29, -6], [45, -18], [53, -12], [67, -24], [75, -17], [85, -5], [100, 0]];
  const ridge = (x) => {
    const i = Math.max(1, hills.findIndex(([at]) => at >= x)), [a, b] = [hills[i - 1], hills[i]];
    return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
  };
  const HOPS = 82 / 3;
  const flight = (x) => (x < 9 || x > 91 ? 0 : -13 * Math.abs(Math.sin(((x - 9) / HOPS) * Math.PI)));
  const word = (text, from, to) => {
    const { points, i } = write(text, from, to);
    return { line: [[0, 0], ...points, [100, 0]], i, from, to, up: 0 };
  };
  const GAP = [39, 61];

  // ---- pages. How long each takes to scroll through, what the thread does, and how the book is held: tilt, height and distance, on a wide screen and a phone.
  const spreads = {
    name: { long: 0.75, ...word('Parthiv Paul', 4, 96), tilt: [56, 56], y: [0.155, 0.12], z: [60, 0] },
    leaseguard: { long: 1.25, ground: wavy, tilt: [48, 46], y: [0.11, 0.09], z: [60, 0], thing: [50, 16, 23] },
    foundry: { long: 1.15, ground: flat, tilt: [49, 47], y: [0.115, 0.095], z: [50, 0], thing: [89, 16, 23], joined: 0 },
    experience: { long: 2.3, ground: flat, tilt: [50, 47], y: [0.12, 0.095], z: [50, 0], thing: [62, 16, 23] },
    numbers: { long: 1.3, ground: flat, tilt: [50, 47], y: [0.12, 0.17], z: [50, 0] },
    line: { long: 0.8, ground: flat, tilt: [55, 52], y: [0.14, 0.11], z: [50, 0] },
    needs: { long: 1.5, ground: flat, tilt: [50, 47], y: [0.12, 0.095], z: [50, 0] },
    plan: { long: 1.1, ground: flat, tilt: [53, 50], y: [0.13, 0.1], z: [50, 0] },
    first: { long: 0.9, ground: flat, tilt: [50, 47], y: [0.12, 0.095], z: [50, 0] },
    run: { long: 0.9, ground: flat, tilt: [50, 47], y: [0.12, 0.095], z: [50, 0] },
    hike: { long: 1.2, ground: ridge, tilt: [66, 65], y: [0.2, 0.2], z: [30, 0], thing: [45, 16, 23], sway: 6 },
    guitar: { long: 1, ground: flat, tilt: [52, 49], y: [0.13, 0.1], z: [40, 0], thing: [14, 16, 23], sway: 3 },
    read: { long: 1.3, ground: flat, tilt: [50, 47], y: [0.12, 0.13], z: [50, 0], thing: [60, 16, 23] },
    travel: { long: 1.2, ground: flight, tilt: [61, 60], y: [0.17, 0.17], z: [50, 0], thing: [77, 7, 10], sway: 6 },
    contact: { long: 0.6, ...word('hi', 50, 84), tilt: [54, 54], y: [0.15, 0.12], z: [60, 0] },
  };
  for (const [key, s] of Object.entries(spreads)) {
    s.key = key;
    s.el = $(`[data-leaf="${key}"]`);
    s.wall = $(`[data-wall="${key}"]`);
    s.say = $(`[data-spread="${key}"]`);
    if (!s.say) {
      // A project that isn't published has no words, so it gets no page.
      s.el.remove();
      s.wall?.remove();
      delete spreads[key];
      continue;
    }
    s.line ??= straight(s.ground);
    s.ground ??= flat;
    s.layers = $$('.layer', s.el);
    s.shades = $$('.shade', s.el);
    s.ink = $$('.thread path:not(.hill)', s.el);
    s.at = parseFloat($('.layer.thread', s.el).style.getPropertyValue('--at'));
    s.angle = s.speed = 0;
    if (s.thing) s.hung = $('.thing', s.el);
  }
  const routes = {
    hiring: ['name', 'numbers', 'experience', 'plan', 'foundry', 'first', 'leaseguard', 'line', 'needs', 'contact'],
    // For someone with two minutes.
    short: ['name', 'numbers', 'experience', 'contact'],
    looking: ['name', 'hike', 'run', 'leaseguard', 'guitar', 'experience', 'plan', 'read', 'foundry', 'travel', 'contact'],
    nobody: ['name', 'experience', 'hike', 'plan', 'leaseguard', 'run', 'foundry', 'guitar', 'read', 'travel', 'contact'],
  };
  const query = new URLSearchParams(location.search), asked = query.get('for'), arriving = root.classList.contains('arriving');
  // The outfit lasts for the visit, so coming back from a project page or reloading finds the book as you left it. A fresh opening starts undressed.
  const left = history.state?.page, again = !arriving && (!!left || ['reload', 'back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type));
  let place = again ? (keep.get('place') ?? '').split(' ') : [];
  if (left && place[0] !== left) place = [left];
  let who = arriving ? null : (again && keep.get('outfit')) || asked || keep.get('outfit'), order = [];
  if (!['hiring', 'looking'].includes(who)) who = null;
  let brief = who === 'hiring' && (query.has('short') || (!asked && !!keep.get('short')));
  // The short version only has four pages. A link to any other brings the rest of the book back.
  const beyond = (hash) => brief && (hash === '#projects' || (routes.hiring.includes(hash?.slice(1)) && !routes.short.includes(hash.slice(1))));
  if (beyond(place[0] ? `#${place[0]}` : location.hash)) {
    brief = false;
    try { history.replaceState(history.state, '', `?for=hiring${location.hash}`); } catch {}
  }
  keep.set('outfit', who ?? '');

  let W, H, em, D, small, room, SUM;
  const measure = () => {
    W = root.clientWidth;
    H = innerHeight;
    small = W <= 1024;
    em = book.offsetWidth / 100;
    D = book.offsetHeight / em;
    room = scroller.offsetHeight - stage.offsetHeight;
    for (const s of Object.values(spreads)) if (s.hung) s.hung.style.cssText = `left:${s.thing[0] - 5}em;--h:${(s.thing[small ? 2 : 1] - s.ground(s.thing[0])).toFixed(1)}em`;
  };
  // While the cover is shut there's nowhere to scroll to.
  let shut = arriving;
  const length = () => (scroller.style.height = shut ? '100svh' : `${(SUM + 1) * 100}svh`);
  // Tab shouldn't reach pages nobody can see yet.
  const hush = () => { for (const s of Object.values(spreads)) s.say.inert = shut && s.key !== 'name'; };
  const dots = document.createElement('span'), backward = document.createElement('a'), onward1 = document.createElement('a'), title = (s) => s.say.dataset.title ?? 'The start';
  dots.className = 'dots';
  backward.className = 'step back';
  onward1.className = 'step next';
  pages.append(backward, dots, onward1);
  const route = () => {
    order = routes[brief ? 'short' : who ?? 'nobody'].map((key) => spreads[key]).filter(Boolean);
    order.forEach((s, i) => {
      s.lift = (order.length - i) * 0.14;
      if (i) order[i - 1].el.append(s.wall);
      cover.before(s.el);
      say.append(s.say);
      s.goal = 0;
    });
    // Pages this route doesn't use leave the book, words and all. Firefox layers the paper wrongly around hidden ones, and Tab would still stop at their buttons.
    for (const s of Object.values(spreads)) if (!order.includes(s)) for (const el of [s.el, s.wall, s.say]) el?.remove();
    root.dataset.who = who ?? 'nobody';
    root.classList.toggle('twomin', brief);
    keep.set('short', brief ? '1' : '');
    hush();
    SUM = order.reduce((n, s) => n + s.long, 0);
    length();
    dots.replaceChildren(...order.map((s) => {
      const link = document.createElement('a');
      link.href = s.key === 'name' ? '#top' : `#${s.key}`;
      link.ariaLabel = link.dataset.name = title(s);
      s.link = link;
      return link;
    }));
    measure();
  };

  // ---- moving
  let last = 0, frame = 0, rate = 1, clock = 0, opening = null;
  const lid = { angle: 0, speed: 0, goal: 0 };
  let cur = 0, was = -1, turning = 0, rising = false;
  const M = 64, u = new Float32Array(M + 1), v = new Float32Array(M + 1);
  let ringing = false, drag = null;
  const bend = (x) => {
    const i = clamp((x / 100) * M, 0, M - 0.001), k = i | 0;
    return mix(u[k], u[k + 1], i - k);
  };
  const kick = (x, power) => {
    const at = Math.round((x / 100) * M);
    for (let i = -4; i <= 4; i++) if (at + i > 0 && at + i < M) v[at + i] += power * (1 - Math.abs(i) / 5);
    ringing = true;
    wake();
  };
  const swing = (dt) => {
    for (let n = 0; n < 3; n++) {
      const d = dt / 3;
      for (let i = 1; i < M; i++) {
        v[i] += ((u[i - 1] + u[i + 1] - 2 * u[i]) * 3000 - u[i] * 60) * d;
        v[i] *= Math.exp(-d * 3.8);
      }
      for (let i = 1; i < M; i++) u[i] += v[i] * d;
      if (drag)
        for (let i = 1; i < M; i++) {
          const far = ((i / M) * 100 - drag.x) / 11, w = Math.exp(-far * far * 2);
          u[i] = mix(u[i], drag.y * w, w * 0.5);
          v[i] *= 1 - w;
        }
    }
    let live = 0;
    for (let i = 0; i <= M; i++) live += Math.abs(u[i]) + Math.abs(v[i]) * 0.02;
    ringing = !!drag || live > 0.7;
    if (!ringing) u.fill(0), v.fill(0);
  };

  const put = (el, value) => {
    if (el.was !== value) el.style.transform = el.was = value;
  };
  const open = () => clamp(lid.angle / 97);
  // Nothing stands up until there's room for it under the cover.
  const folded = () => lid.angle < (opening ? 26 : 1.5);
  // A mouse turns the book a little on the table, so the paper shows its depth.
  const cam = { tilt: 0, y: 0, z: 0, yaw: 0, set: false };
  let lean = 0, top = 0;
  // The first and last pages have a big line along the bottom, the rest have the thread there, and on a phone or tablet the words sit right under it. This is the lowest the book can go
  // before they cover it: the same sum the browser does to draw the line, run backwards. The numbers match .scene and .ask in book.css.
  const clear = (s, { tilt, z }) => {
    const tall = stage.offsetHeight - 210, eye = tall * 0.2, line = (D / 2 - (s.i ? 0.55 * (s.key === 'name' ? 10.5 : 8.6) : 2)) * em, near = z + line * Math.sin(tilt * rad);
    return (eye + (top - 8 - eye) * (1 - near / 1100) - tall / 2 - line * Math.cos(tilt * rad)) / H;
  };
  const pose = (dt) => {
    const o = smooth(clamp(open())), n = small ? 1 : 0, s = order[cur];
    // On a short phone the words need more of the screen, so the first and last pages move up. On the shortest, the book is smaller and the rest move down.
    const lift = !small || H >= 740 ? 0 : H < 600 ? { name: 0.05, contact: 0.03, foundry: 0, experience: -0.02, leaseguard: -0.075, first: -0.06, numbers: -0.06, line: -0.075, run: -0.075 }[s.key] ?? -0.035 : ({ name: H < 670 ? 0.065 : 0.03, foundry: H < 670 ? 0.03 : 0, contact: 0.08 }[s.key] ?? 0);
    const to = { tilt: s.tilt[n], y: s.y[n] - lift, z: s.z[n], yaw: ((0.5 - along) * (s.sway ?? 0) + lean) * o }, ease = cam.set ? 1 - Math.exp(-dt * 6.5) : 1;
    if (small) to.y = Math.min(to.y, clear(s, to));
    for (const key in to) cam[key] = mix(cam[key], to[key], ease);
    cam.set = true;
    cam.now = mix(small ? 6 : 14, cam.tilt, o);
    put(book, `translate3d(0,${(mix(-0.03, cam.y, o) * H).toFixed(1)}px,${mix(small ? -60 : -260, cam.z, o).toFixed(1)}px) rotateX(${cam.now.toFixed(2)}deg) rotateZ(${cam.yaw.toFixed(2)}deg)`);
    // Once a page stands in front of the cover, the cover isn't needed. Firefox would draw it on top.
    cover.style.visibility = order[0].angle > 80 ? 'hidden' : 'visible';
    put(cover, `translateZ(${(order.length * 0.14 + 0.3).toFixed(2)}em) rotateX(${lid.angle.toFixed(2)}deg)`);
    order.forEach((s, i) => {
      if (s.off) return;
      put(s.el, `translateZ(${s.lift.toFixed(2)}em) rotateX(${s.angle.toFixed(2)}deg)`);
      const up = (i ? order[i - 1].angle : lid.angle) - s.angle;
      const stand = `translateZ(.16em) rotateX(${(180 + up).toFixed(2)}deg)`, fall = `translateZ(.08em) skewX(-32deg) scaleY(${(0.62 * Math.max(0, Math.sin(up * rad))).toFixed(3)})`;
      // Paper lying on its face shows its blank side.
      const down = up < 45;
      if (s.down !== down) s.el.classList.toggle('down', (s.down = down));
      for (const el of s.layers) put(el, stand);
      for (const el of s.shades) put(el, fall);
    });
    return Object.keys(to).some((key) => Math.abs(cam[key] - to[key]) > 0.004);
  };
  // Only the page being read, the wall behind it, and whatever is turning are drawn at all.
  const show = () =>
    order.forEach((s, i) => {
      const moving = was >= 0;
      s.off = !(i === cur || i === cur - 1 || (moving && (i === was || i === was - 1)));
      s.el.classList.toggle('off', s.off);
      s.el.style.visibility = 'visible';
      const gone = folded() || (!moving && i < cur);
      for (const el of [...s.layers, ...s.shades]) if (el.gone !== gone) el.classList.toggle('off', (el.gone = gone));
    });
  const ink = () => {
    const s = order[cur];
    let d = '', pen = 'M';
    const reach = s.key === 'foundry' ? mix(GAP[0], GAP[1], smooth(clamp(s.joined))) : 100, cut = s.key === 'run' && race?.cut();
    for (const [x, y] of s.line) {
      if ((s.key === 'foundry' && x > reach && x < GAP[1]) || (cut && x > cut[0] && x < cut[1])) {
        pen = 'M';
        continue;
      }
      // A word jumps up out of a straight thread, one letter after another.
      const late = s.i ? ((x - s.from) / (s.to - s.from)) * 0.55 : 0, up = s.i ? (s.up > late ? spring(clamp((s.up - late) / 0.42)) : 0) : 1;
      d += `${pen}${x.toFixed(2)} ${(25 + y * up + bend(x)).toFixed(2)}`;
      pen = 'L';
    }
    for (const p of s.ink) p.setAttribute('d', d);
  };
  $('.hill').setAttribute('d', `M0 25.6${hills.map(([x, y]) => `L${x} ${25 + y}`).join('')}V25.6Z`);

  // ---- the dot
  const BALL = 2.5, LEG = 3, ROW = 0.54;
  const pos = { x: 50, d: 0, h: 0, legs: 0, size: 1 }, fly = { vy: 0, air: false };
  let hop = null, stride = 0, facing = 1, pace = 0, along = 0, row = 0;
  const big = () => (small ? 1.75 : 1.15);
  const onThread = (s) => D * (1 - s.at) + 0.6;
  // Where the ground is under any point of this page.
  const floor = (x) => {
    const s = order[cur];
    if ((s.key === 'read' && !row) || (s.key === 'plan' && planner?.stand())) return 0.6;
    const leap = s.key === 'foundry' && s.joined < 1 && x > GAP[0] && x < GAP[1] ? Math.sin(((x - GAP[0]) / (GAP[1] - GAP[0])) * Math.PI) * 13 : 0;
    return 1 - s.ground(x) - bend(x) + leap;
  };
  // Where the dot should be.
  const home = () => {
    const s = order[cur], t = clamp(along * 1.04), end = small ? 83 : 91;
    if (s.i) {
      if (s.key === 'name' && who) {
        // It fills the outfit it was given, standing behind the sign.
        const size = small ? 2.5 : 1.96, reach = BALL * size, tip = cam.now * rad;
        return { x: who === 'hiring' ? 27 : small ? 72.5 : 73, d: D * (small ? 0.66 : 0.68) + 1.5 + reach * Math.cos(tip), h: (small ? 27 : 20) - reach * Math.sin(tip), legs: 0, size };
      }
      const up = spring(clamp((s.up - ((s.i.x - s.from) / (s.to - s.from)) * 0.55) / 0.42)), last = s.key === 'contact';
      return { x: s.i.x, d: onThread(s), h: s.i.h * up - bend(s.i.x) - 1, legs: 0, size: last ? (small ? 1.7 : 1.5) : small ? 0.72 : 0.62 };
    }
    if (s.key === 'read') {
      // Two rows of panels, right to left. It stops before the last one, so it isn't standing on the words.
      const part = (Math.min(0.9999, t) * 2) % 1, x = mix(end, row ? 50 : 8, clamp(part * 1.12));
      return { x, d: row ? onThread(s) : D * (1 - ROW) + 4, h: floor(x), legs: 1, size: big() };
    }
    if (s.key === 'line' && liner) return { x: liner.x() + (small ? 17 : 13) * (liner.x() < 23 ? 1 : -1), d: onThread(s), h: floor(pos.x), legs: 1, size: big() };
    const spot = s.key === 'plan' && planner?.stand();
    if (spot) return { x: spot.x, d: spot.d, h: 0.6, legs: 1, size: big() };
    let x = mix(9, end, smooth(t) * 0.35 + t * 0.65);
    if (s.key === 'run' && race?.on()) x = race.x;
    if (s.key === 'travel') return { x: (x = mix(9, 91, t)), d: onThread(s), h: floor(x) + 0.6, legs: 0, size: big() };
    // Nobody stops in mid-air.
    if (s.key === 'foundry' && s.joined < 1 && x > GAP[0] - 3 && x < GAP[1] + 3) x = x < 50 ? GAP[0] - 3 : GAP[1] + 3;
    return { x, d: onThread(s), h: floor(x), legs: 1, size: big() };
  };
  const leap = (how = {}) => {
    hop = { t: 0, from: { ...pos }, long: how.long ?? 0.62, over: how.over ?? false, high: how.high ?? 15, land: how.land, to: how.to, ride: how.ride };
    fly.vy = 0;
    wake();
  };
  const jump = () => {
    if (hop || opening || order[cur].i || order[cur].key === 'travel') return;
    if (race?.on() && fly.air) {
      // One more push off nothing, with a flip.
      if (fly.twice) return;
      fly.twice = true;
      fly.spin = 1;
      fly.vy = small ? 64 : 54;
      return;
    }
    fly.twice = false;
    fly.vy = (small ? 68 : 58) + (race?.on() ? 6 : 0);
    fly.air = true;
    pos.h += 0.1;
    kick(pos.x, 60);
  };
  const moveDot = (dt) => {
    if (fly.spin) fly.spin = Math.max(0, fly.spin - dt / 0.5);
    const to = home(), before = pos.x, s = order[cur];
    if (hop) {
      hop.t = Math.min(1, hop.t + dt / hop.long);
      const { t, from } = hop, out = D + (small ? 10 : 8), goal = { ...to, ...hop.to };
      for (const key of ['x', 'legs', 'size']) pos[key] = mix(from[key], goal[key], smooth(t));
      // A page sweeps through everything standing on it, so the dot goes out past the front edge and comes back.
      pos.d = !hop.over ? mix(from.d, goal.d, smooth(t)) : t < 0.32 ? mix(from.d, out, smooth(t / 0.32)) : t < 0.68 ? out : mix(out, goal.d, smooth((t - 0.68) / 0.32));
      pos.h = mix(from.h, goal.h, smooth(t)) + Math.sin(t * Math.PI) * hop.high;
      if (t >= 1) {
        const { land } = hop;
        hop = null;
        if ((!s.i || !who || s.key === 'contact') && !(s.key === 'plan' && planner.stand())) kick(pos.x, 95);
        land?.();
      }
      pace = 0;
    } else {
      pos.d = to.d;
      pos.legs = to.legs;
      pos.size = to.size;
      const gap = to.x - pos.x, most = s.key === 'travel' || s.key === 'hike' ? 80 : 170;
      pos.x += clamp(gap * 0.34, -most * dt, most * dt);
      pace = (pos.x - before) / dt;
      if (Math.abs(pace) > 3) facing = Math.sign(pace);
      stride += Math.abs(pos.x - before) / (small ? 3 : 2.1);
      if (s.key === 'run' && race.on() && !fly.air) {
        pace = race.speed();
        facing = 1;
        stride += (pace * dt) / (small ? 5 : 3.6);
      }
      const under = s.i ? to.h : floor(pos.x) + (s.key === 'travel' ? 0.6 : 0);
      if (s.key === 'travel') {
        pos.h = under;
        fly.vy = 0;
        fly.air = false;
      } else {
        // It rests on the thread. If the thread comes up fast enough, it's thrown.
        const lift = -bend(pos.x), lifted = (lift - (fly.floor ?? lift)) / dt;
        fly.floor = lift;
        fly.vy -= 190 * dt;
        pos.h += fly.vy * dt;
        if (pos.h <= under) {
          const hard = fly.air && fly.vy < -14;
          pos.h = under;
          if (hard) kick(pos.x, clamp(-fly.vy * 1.6, 0, 110));
          fly.vy = lifted > 26 ? Math.min(lifted * 1.1, 78) : 0;
          fly.air = lifted > 26;
        }
      }
    }
    return !!hop || Math.abs(to.x - pos.x) > 0.04 || fly.air || Math.abs(pace) > 0.5;
  };
  const drawDot = () => {
    // It faces the camera, so it leans back from its feet. The feet are what stand on the thread.
    const s = pos.size, reach = (BALL + LEG * pos.legs) * s, page = order[cur], riding = page.key === 'travel' ? !hop || hop.ride : !!hop?.ride;
    const slope = riding && !hop ? Math.atan2(page.ground(pos.x + 0.6) - page.ground(pos.x - 0.6), 1.2) / rad : 0;
    put(dot, `translate3d(${(pos.x - 50).toFixed(2)}em,${(pos.d - reach * Math.cos(cam.now * rad)).toFixed(2)}em,${(pos.h + reach * Math.sin(cam.now * rad)).toFixed(2)}em) rotateZ(${(-cam.yaw).toFixed(2)}deg) rotateX(${(-cam.now).toFixed(2)}deg) rotateZ(${(slope * 0.7 - 360 * (fly.spin ?? 0) ** 2).toFixed(1)}deg) scale(${(s * facing).toFixed(3)},${s.toFixed(3)})`);
    dot.classList.toggle('alive', pos.legs > 0.5 || riding || (page.key === 'contact' && !hop) || (page.key === 'name' && !!who && !opening));
    dot.classList.toggle('riding', riding);
    if (pos.legs < 0.05) return legs.removeAttribute('d');
    const go = clamp(Math.abs(pace) / 16), air = hop || fly.air, foot = 10 + 12 * pos.legs;
    let d = '';
    for (const side of [0, Math.PI]) {
      const step = air ? (side ? -5 : 4) : Math.sin(stride + side) * 8 * go + (side ? -1 : 1) * 3.6 * (1 - go), raise = air ? 3 : Math.max(0, Math.cos(stride + side)) * 5 * go;
      d += `M${side ? -2.4 : 2.4} 8Q${(step * 0.5 + 3 * go).toFixed(1)} ${((8 + foot - raise) / 2).toFixed(1)} ${step.toFixed(1)} ${(foot - 1.4 - raise).toFixed(1)}h2.6`;
    }
    legs.setAttribute('d', d);
  };

  // ---- the page you're on
  const where = () => {
    let left = room > 1 ? clamp(scrollY / room) * SUM : 0;
    for (let i = 0; i < order.length; i++) {
      if (left < order[i].long || i === order.length - 1) return [i, clamp(left / order[i].long)];
      left -= order[i].long;
    }
  };
  const go = (key, part = 0.02) => {
    const i = order.findIndex((s) => s.key === key), before = order.slice(0, i).reduce((n, s) => n + s.long, 0);
    if (i < 0) return;
    scrollTo({ top: i ? ((before + part * order[i].long) / SUM) * room : 0, behavior: 'instant' });
    wake();
  };
  // The page just turned stands up as the wall. The ones before it, and the cover, lean back behind it.
  const rest = (i) => (i >= cur ? 0 : i === cur - 1 ? 95 : 101);
  const back = () => (opening?.phase === 'closing' ? AJAR : cur ? 105 : 97);
  const arrow = (word) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${word === 'Next' ? 'M3 10H16M10 4 16 10 10 16' : 'M17 10H4M10 4 4 10 10 16'}" /></svg>`;
  const settle = () => {
    stage.dataset.page = order[cur].key;
    for (const s of Object.values(spreads)) s.say.classList.toggle('on', s === order[cur]);
    order.forEach((s, i) => (i === cur ? s.link.setAttribute('aria-current', 'page') : s.link.removeAttribute('aria-current')));
    for (const [el, s, word] of [[backward, order[cur - 1], 'Back'], [onward1, order[cur + 1], 'Next']]) {
      el.hidden = !s && el !== backward;
      // Back from the first page is the cover.
      if (!s && el === backward) (el.href = '/?cover'), (el.ariaLabel = 'Back to the cover'), (el.innerHTML = `<b>Back to the cover</b>${arrow(word)}`);
      if (!s) continue;
      el.href = s.link.href;
      el.ariaLabel = `${word}: ${title(s)}`;
      el.innerHTML = `<b>${word}: ${title(s)}</b>${arrow(word)}`;
    }
    fit();
    // The page goes in the browser's history too, so Back finds it even where the browser doesn't say it was Back.
    try { history.replaceState({ page: order[cur].key }, ''); } catch {}
  };
  // With very large text the words can outgrow the space beside the book. Then they scroll.
  const fit = () => {
    say.classList.remove('tall');
    say.classList.toggle('tall', say.getBoundingClientRect().top < (small ? 90 : 72));
    top = say.getBoundingClientRect().top;
  };
  const arriveOn = (s) => {
    if (s.key === 'leaseguard' && who === 'hiring') raise(100);
    if (s.key === 'numbers') {
      // The thread comes in slack and pulls itself tight.
      for (let i = 1; i < M; i++) u[i] = 5 * Math.sin((i / M) * Math.PI * 5) * Math.sin((i / M) * Math.PI);
      ringing = true;
    }
    if (s.key === 'read') row = clamp(Math.floor(clamp(along * 1.04) * 2), 0, 1);
    if (s.key === 'contact') {
      count();
      s.up = 0;
      rising = true;
      if (bag.size === ALL && who !== 'hiring' && !cheered) {
        cheered = true;
        setTimeout(() => burst(220), 900);
      }
    }
  };
  const turn = (to) => {
    const forward = to > cur;
    // Leaving a word that's still jumping up: finish it first.
    if (rising) {
      order[cur].up = 1.1;
      rising = false;
      ink();
    }
    for (const game of games) game.leave();
    was = cur;
    cur = to;
    turning = 0;
    drag = null;
    u.fill(0);
    v.fill(0);
    arriveOn(order[cur]);
    show();
    ink();
    fly.floor = undefined;
    // Going forward it jumps a moment before the page moves. Going back they leave together.
    leap({ over: true, long: 0.78, high: small ? 34 : 24 });
    setTimeout(() => {
      order.forEach((s, i) => (s.goal = rest(i)));
      lid.goal = back();
      wake();
    }, forward ? 90 : 0);
    settle();
    close();
    dress();
  };
  const wear = (next, short = false) => {
    who = next;
    brief = short;
    keep.set('outfit', who);
    // The address says who's reading, so a copied link opens the same way.
    try { history.replaceState(history.state, '', `?for=${who}${brief ? '&short' : ''}`); } catch {}
  };
  // A new outfit puts the pages in another order. The page you're on stays put, unless the new order leaves it out.
  const change = (next, short) => {
    for (const game of games) game.leave();
    for (const el of $$('.now')) el.classList.remove('now');
    wear(next, short);
    const old = order[cur].key, had = document.activeElement;
    route();
    const here = target(`#${old}`) || order[1].key;
    if (here !== old) along = 0.02;
    cur = Math.max(0, order.findIndex((s) => s.key === here));
    was = -1;
    order.forEach((s, i) => ((s.goal = s.angle = rest(i)), (s.speed = 0)));
    lid.goal = back();
    show();
    settle();
    if (cur) go(here, along);
    // Putting the pages in order takes them out of the document for a moment, and the focus with them.
    if (had?.isConnected && had !== document.activeElement) had.focus({ preventScroll: true });
  };

  // ---- things that lift as you go past: the folders in the drawer, and the cards for what someone needs
  const lifter = (key, papers, tapped) => {
    const words = $$('.roles > li', spreads[key].say);
    let now = -1, held = null;
    const pull = (n) => {
      if (n === now) return;
      now = n;
      for (const list of [papers, words]) list.forEach((el, i) => el.classList.toggle('on', i === n));
      fit();
    };
    papers.forEach((el, i) => el.addEventListener('click', () => {
      const again = i === now;
      held = along;
      pull(i);
      tapped?.(i, again);
    }));
    // Tabbing to a link lifts the card it belongs to.
    words.forEach((el, i) => el.addEventListener('focusin', () => ((held = order[cur].key === key ? along : 0.02), pull(i))));
    const tick = () => {
      if (held !== null && Math.abs(along - held) > 0.05) held = null;
      if (held === null) pull(Math.min(papers.length - 1, Math.floor(along * papers.length)));
    };
    return Object.assign(tick, { words, now: () => now, hold: (n) => ((held = along), pull(n)) });
  };

  // The shortlist. What someone ticks goes into the note they can take with them.
  const folders = $$('.folder'), cards = $$('.need:not(.ship,.num)'), facts = $$('.num'), wants = new Set((keep.get('wants') ?? '').split('|').filter(Boolean)), asks = $$('[data-want]'), note = $('.takeaway'), list = $('.list');
  const listed = () => {
    asks.forEach((el, i) => {
      const yes = wants.has(el.dataset.want);
      el.setAttribute('aria-pressed', yes);
      el.textContent = yes ? 'Ticked' : 'Tick this one';
      cards[i].classList.toggle('wanted', yes);
    });
    const picked = asks.filter((el) => wants.has(el.dataset.want)), proof = (el) => $('h3+p', el.closest('li')).textContent;
    note.dataset.copy = [note.dataset.head, ...(picked.length ? ['', 'What I was looking for:', ...picked.map((el) => `- ${el.dataset.want}: ${proof(el)}`)] : []), note.dataset.foot].join('\n');
    note.dataset.label = note.textContent = picked.length ? 'Copy my list' : 'Copy a summary';
    list.hidden = !picked.length;
    list.textContent = picked.length ? `You ticked: ${picked.map((el) => el.dataset.want.toLowerCase()).join(', ')}.` : '';
  };
  const want = (i) => {
    const { want: name } = asks[i].dataset;
    if (!wants.delete(name)) wants.add(name);
    keep.set('wants', [...wants].join('|'));
    listed();
    fit();
  };
  asks.forEach((el, i) => el.addEventListener('click', () => want(i)));

  const lift = { experience: lifter('experience', folders, (i, again) => again && files.show(i)), needs: lifter('needs', cards, want), numbers: lifter('numbers', facts) };
  // The first click lifts a folder and the second opens it, so a double click does both.
  const files = jobFiles({ $, folders, words: lift.experience.words, pick: lift.experience.hold });
  $('.file-open').addEventListener('click', () => files.show(Math.max(0, lift.experience.now())));
  listed();

  // ---- the lease
  const tabs = $$('.tab'), card = $('.card'), about = card?.parentElement.querySelector('.about');
  let game = null;
  const raise = (x) => {
    for (const el of tabs) if (!el.classList.contains('up') && el.dataset.x < x) el.classList.add('up');
  };
  const tabFor = (id) => tabs.find((el) => el.dataset.id === String(id));
  const mark = (id) => tabs.forEach((el) => el.classList.toggle('on', el.dataset.id === String(id)));
  const quote = (c, marked = true) => `<p class="q">${marked && c.mark ? c.text.replace(c.mark, `<mark>${c.mark}</mark>`) : c.text}</p>`;
  const fill = (html) => {
    card.innerHTML = html;
    card.hidden = false;
    about.hidden = true;
    fit();
  };
  function close() {
    if (!card) return;
    if (game) raise(100);
    game = null;
    card.hidden = true;
    about.hidden = false;
    mark(null);
  }
  for (const el of tabs)
    el.addEventListener('click', (e) => {
      // A finger on the dot can land on the tab behind it.
      const [x, y] = middle($('.dot circle'));
      if (e.detail && Math.hypot(e.clientX - x, e.clientY - y) < (small ? 20 : 12)) return jump();
      if (game) return;
      const c = clauses.find(({ id }) => id === Number(el.dataset.id));
      if (el.classList.contains('on')) return close();
      mark(c.id);
      fill(`<button class="shut">Close</button>${quote(c)}<p><strong>Risk ${c.score} out of 10.</strong> ${c.note}</p>`);
    });
  const ask = () => {
    const c = game.list[game.n];
    fill(`<p><strong>${game.n + 1} of 5. Fair, or a problem?</strong></p>${quote(c, false)}<p class="answers"><button data-say="fair">Fair</button><button data-say="problem">A problem</button></p>`);
    card.querySelector('[data-say]').focus({ preventScroll: true });
  };
  const answer = (said) => {
    const c = game.list[game.n], right = (said === 'problem') === c.problem;
    game.right += right;
    game.n++;
    if (c.problem) {
      tabFor(c.id).classList.add('up');
      mark(c.id);
    }
    // It jumps if you matched. Otherwise the thread gives a little.
    if (right) jump();
    else kick(pos.x, 160);
    fill(`<p><strong>${right ? 'The checker agrees with you.' : 'The checker disagrees.'}</strong> It gave this one ${c.score} out of 10 for risk, so it’s ${c.problem ? 'a problem' : 'fair'}.</p>${quote(c).replace('"q"', '"q again"')}<p>${c.note}</p><p class="answers"><button class="solid" data-say="next">${game.n < 5 ? 'Next' : 'How did I do?'}</button></p>`);
    card.querySelector('[data-say]').focus({ preventScroll: true });
  };
  $('.play')?.addEventListener('click', () => {
    // Close calls, on purpose.
    game = { list: [2, 12, 33, 26, 37].map((id) => clauses.find((c) => c.id === id)), n: 0, right: 0 };
    for (const el of tabs) el.classList.remove('up');
    ask();
  });
  card?.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.className === 'shut' || b.dataset.say === 'done') {
      close();
      return $('.play').focus({ preventScroll: true });
    }
    if (b.dataset.say !== 'next') return answer(b.dataset.say);
    mark(null);
    if (game.n < 5) return ask();
    raise(100);
    fill(`<p class="lead">You matched it on ${game.right} of 5.</p><p>I picked five close calls on purpose.</p><p class="answers"><a class="button inked" href="/work/leaseguard">How I built it</a><button data-say="done">Close</button></p>`);
    $('a', card).focus({ preventScroll: true });
    if (game.right === 5) toss(card.getBoundingClientRect().left + card.offsetWidth / 2, card.getBoundingClientRect().top, 90);
    game = null;
  });

  // ---- founders and mentors. A stamp comes down on each match. The first one joins the thread and those two meet in the middle.
  const approve = $('.approve');
  let approved = 0;
  approve?.addEventListener('click', () => {
    const n = approved++, f = spreads.foundry;
    if (n > 3) return;
    for (const el of $$(`[data-pair="${n}"]`, f.el)) {
      el.classList.add('on', 'now');
      setTimeout(() => el.classList.remove('now'), 1100);
    }
    // The stamp has to land first.
    if (!n) setTimeout(() => ((f.joined = 0.01), wake()), 230);
    approve.textContent = ['Approve the next', 'Approve the next', 'And the last one', 'All four approved'][n];
    approve.ariaDisabled = String(n === 3);
    fit();
    if (n === 3) setTimeout(() => order[cur] === f && (jump(), burst(50)), 700);
    wake();
  });

  // ---- six strings. They run away from you, so a finger crosses them sideways and the page still scrolls.
  const wires = $$('.strings path'), fingers = $$('.finger'), chords = $$('[data-chord]'), mute = $('.mute'), door = $('.door');
  const APART = 6.6, OPEN = [82.41, 110, 146.83, 196, 246.94, 329.63];
  // Frets for each string, thickest first. -1 isn't played.
  const shapes = { G: [3, 2, 0, 0, 0, 3], D: [-1, -1, 0, 2, 3, 2], Em: [0, 2, 2, 0, 0, 0], C: [-1, 3, 2, 0, 1, 0] };
  const shake = [0, 0, 0, 0, 0, 0], stringAt = (i) => 50 + (i - 2.5) * APART;
  let held = [0, 0, 0, 0, 0, 0], quiet = false, crossed = null;
  const drawStrings = () =>
    wires.forEach((el, n) => {
      const i = n % 6, x = stringAt(i) + (n < 6 ? 0.9 : 0), a = shake[i] * Math.sin(clock * (52 + i * 7)) * 2;
      el.setAttribute('d', `M${x} 0Q${(x + a).toFixed(2)} 40 ${x} 82`);
    });
  const play = (i, loud, wait = 0) => {
    if (held[i] < 0) return;
    shake[i] = loud ? 2.4 : 1;
    if (loud && !quiet) pluck(OPEN[i] * 2 ** (held[i] / 12), wait);
    wake();
  };
  const cross = (from, to, loud) => {
    for (let i = 0; i < 6; i++) if ((from < stringAt(i)) !== (to < stringAt(i))) play(i, loud);
  };
  const finger = (name) => {
      for (const other of chords) other.setAttribute('aria-pressed', other.dataset.chord === name);
      if (!name) return;
      held = shapes[name];
      const down = held.flatMap((fret, i) => (fret > 0 ? [[i, fret]] : []));
      fingers.forEach((el, n) => {
        el.classList.toggle('on', !!down[n]);
        if (down[n]) el.style.setProperty('--s', down[n][0]), el.style.setProperty('--f', down[n][1]);
      });
      held.forEach((fret, i) => (wires[i + 6].style.opacity = fret < 0 ? 0.35 : ''));
      for (let i = 0; i < 6; i++) play(i, true, i * 0.035);
  };
  for (const b of chords)
    b.addEventListener('click', () => {
      if (echo.busy()) return;
      finger(b.dataset.chord);
      echo.hear(b.dataset.chord);
    });
  mute.addEventListener('click', () => {
    quiet = !quiet;
    mute.textContent = quiet ? 'Open the door (sound on)' : 'Shut the door (mute)';
    door.classList.toggle('shut', quiet);
  });
  door.addEventListener('click', () => mute.click());
  $('.laptop').addEventListener('click', () => $('.copycat').hidden || $('.copycat').click());
  const strum = $('.strum'), acrossIt = (e) => (e.offsetX / strum.offsetWidth) * 100;
  strum.addEventListener('pointerdown', (e) => {
    crossed = acrossIt(e);
    const near = [0, 1, 2, 3, 4, 5].find((i) => Math.abs(stringAt(i) - crossed) < APART / 2);
    if (near !== undefined) play(near, true);
  });
  strum.addEventListener('pointermove', (e) => {
    const x = acrossIt(e);
    if (crossed !== null) cross(crossed, x, e.pointerType !== 'mouse' || e.buttons > 0);
    crossed = x;
  });
  for (const type of ['pointerleave', 'pointercancel', 'pointerup']) strum.addEventListener(type, (e) => (type !== 'pointerup' || e.pointerType !== 'mouse') && (crossed = null));

  // ---- the games. Each knows its own page, and gets what it needs of the book from here.
  const burst = (count) => toss(small ? W / 2 : W * 0.61, H * 0.55, count), view = () => ({ D, small });
  const planner = planDay({ $, $$, page: spreads.plan, view, leap, toss: burst });
  const race = runner({
    $, $$, page: spreads.run, view, wake,
    best: { get: () => Number(keep.get('run')) || 0, set: (n) => keep.set('run', n) },
    trip: () => {
      kick(pos.x, -170);
      fly.vy = Math.max(fly.vy, 24);
      fly.air = true;
      dot.classList.remove('ouch');
      void dot.offsetWidth;
      dot.classList.add('ouch');
    },
    stumble: () => {
      kick(pos.x, -300);
      fly.vy = 66;
      fly.air = true;
      toss(...middle(dot), 14);
    },
  });
  const liner = spreads.line && drawLine({ $, $$, page: spreads.line, clauses, wake, kick });
  const strip = foldUp({ $, page: spreads.plan, wall: spreads.plan.wall, jump, done: () => order[cur] === spreads.plan && burst(60) });
  const echo = copycat({ $, page: spreads.guitar, press: finger, toss: burst });
  const games = [planner, race, echo, liner, strip].filter(Boolean);
  const middle = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };

  // Which request ships first. The wrong ones fall over, because there's nothing under them yet. The right one stands the rest back up.
  const ships = $$('.ship'), first = JSON.parse($('#first').textContent);
  const ship = (i) => {
    const told = $('.told', spreads.first.say), right = !!first.cards[i].first;
    if (spreads.first.el.classList.contains('sorted')) return;
    spreads.first.el.classList.toggle('sorted', right);
    for (const el of ships) el.classList.toggle('fell', !right && (el.dataset.ship === String(i) || el.classList.contains('fell')));
    told.textContent = right ? first.right : first.cards[i].no;
    fit();
    if (right) jump(), toss(...middle($('.pull', ships[i])), 40);
    else kick(pos.x, 160);
  };
  if (spreads.first)
    for (const el of [...ships, ...$$('button[data-ship]', spreads.first.say)]) {
      const paper = ships.find((o) => o.dataset.ship === el.dataset.ship);
      el.addEventListener('click', () => ship(Number(el.dataset.ship)));
      el.addEventListener('focus', () => paper.classList.toggle('focus', el.matches(':focus-visible')));
      el.addEventListener('blur', () => paper.classList.remove('focus'));
    }

  // Down goes the sun, and the stars come out.
  const dusk = $('.dusk'), summit = $('.told', spreads.hike.say), night = () => {
    const dark = spreads.hike.el.classList.toggle('night');
    spreads.hike.wall.classList.toggle('night', dark);
    dusk.textContent = dark ? 'Wait for morning' : 'Wait for sunset';
  };
  for (const el of [dusk, $('.sun'), $('.moon')]) el.addEventListener('click', night);

  // Four places to stop on the way across.
  const places = $$('.place').sort((a, b) => a.dataset.place - b.dataset.place), been = new Set();
  const visit = (i) => {
    if (hop || was >= 0) return;
    const el = places[i], told = $('.told', spreads.travel.say), x = parseFloat(el.style.left) + parseFloat(el.style.width) / 2, d = D * (1 - parseFloat(el.style.getPropertyValue('--at')));
    facing = x < pos.x ? -1 : 1;
    leap({ ride: true, long: 0.95, high: 12, to: { x, d: d + 2, h: parseFloat(el.style.height) * 0.72 }, land: () => {
      been.add(i);
      el.classList.add('been');
      told.textContent = `${el.textContent.trim()}, ${stops[i].dataset.food}. ${been.size < 4 ? `${['', 'Three', 'Two', 'One'][been.size]} more to go.` : 'That’s the whole list.'}`;
      if (been.size === 4 && !el.parentElement.classList.contains('toured')) el.parentElement.classList.add('toured'), burst(60);
      const after = home();
      facing = after.x < pos.x ? -1 : 1;
      leap({ ride: true, long: 0.95, high: 10, land: () => (facing = 1) });
    } });
  };
  const stops = $$('button[data-place]');
  places.forEach((el, i) => el.addEventListener('click', () => visit(i)));
  stops.forEach((el, i) => {
    el.addEventListener('click', () => visit(i));
    el.addEventListener('focus', () => places[i].classList.toggle('focus', el.matches(':focus-visible')));
    el.addEventListener('blur', () => places[i].classList.remove('focus'));
  });

  // ---- things hanging over the thread
  const bag = new Set((keep.get('bag') ?? '').split(' ').filter(Boolean)), kept = $$('.kept'), tally = $('.tally');
  const TELL = { key: 'leaseguard', leaf: 'hike', mug: 'foundry', pick: 'guitar', clip: 'experience', bookmark: 'read', stamp: 'travel' };
  // A project that isn't published takes its thing with it.
  for (const el of kept) if (!spreads[TELL[el.dataset.kept]]) el.remove(), bag.delete(el.dataset.kept);
  const ALL = Object.values(spreads).filter((s) => s.hung).length;
  let cheered = bag.size === ALL;
  const count = () => {
    for (const s of Object.values(spreads)) s.hung?.classList.toggle('caught', bag.has(s.hung.dataset.thing));
    for (const el of kept) el.classList.toggle('lost', !bag.has(el.dataset.kept));
    tally.textContent = `${bag.size}/${ALL}`;
    tally.hidden = who === 'hiring' || (!who && !bag.size);
    root.classList.toggle('catching', bag.size > 0);
    root.classList.toggle('all', bag.size === ALL);
    $('.ask', spreads.contact.el).textContent = who === 'hiring' ? 'Take these with you.' : bag.size === ALL ? `All ${ALL === 7 ? 'seven' : ALL}! Have a cape.` : bag.size ? `You caught ${bag.size} of ${ALL}.` : `${ALL} things are still out there.`;
  };
  const grab = (s) => {
    const r = s.hung.firstElementChild.getBoundingClientRect();
    bag.add(s.hung.dataset.thing);
    keep.set('bag', [...bag].join(' '));
    toss(r.left + r.width / 2, r.top + r.height / 2, 16);
    count();
    tally.animate?.([{ transform: 'scale(1.9)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,1.7,.5,1)' });
  };
  for (const s of Object.values(spreads))
    s.hung?.firstElementChild.addEventListener('click', () => {
      if (hop || opening || bag.has(s.hung.dataset.thing)) return;
      if (s.key === 'travel') return grab(s);
      const [x] = s.thing;
      facing = x < pos.x ? -1 : 1;
      leap({ long: 0.5, high: 5, to: { x, d: onThread(s), h: floor(x) + s.thing[small ? 2 : 1] - (BALL + LEG) * big() }, land: () => (bag.has(s.hung.dataset.thing) || grab(s), (fly.air = true)) });
    });
  for (const el of kept) el.addEventListener('click', () => bag.has(el.dataset.kept) || go(TELL[el.dataset.kept], 0.1));
  const reachFor = (s) => {
    if (!s.hung || who === 'hiring' || bag.has(s.hung.dataset.thing) || was >= 0) return;
    const [x] = s.thing, h = s.thing[small ? 2 : 1] - s.ground(x), top = pos.h + (pos.legs ? BALL * 2 + LEG : BALL * 2) * pos.size;
    if (Math.abs(pos.x - x) < (small ? 8 : 6) && top > h - 3 && (fly.air || s.key === 'travel')) grab(s);
  };

  // ---- the last page
  // A letter's been sent. The dot flies it out of the book, and comes back in on the other side.
  document.addEventListener('letter', () => {
    if (opening || order[cur].key !== 'contact') return;
    facing = 1;
    leap({ ride: true, long: 1.15, high: -9, to: { x: small ? 175 : 190, h: 74, size: big() }, land: () => {
      Object.assign(pos, { x: small ? -75 : -90, h: 62 });
      leap({ ride: true, long: 1.25, high: 10, land: () => burst(90) });
    } });
  });
  for (const el of $$('[data-press]')) el.addEventListener('click', () => $(el.dataset.press === 'resume' ? '.go a[href$=".pdf"]' : el.dataset.press === 'summary' ? '.takeaway' : `a[href*="${el.dataset.press}.com"]`, spreads.contact.say).click());
  for (const b of $$('.copy')) {
    const label = [...b.childNodes];
    b.addEventListener('click', async () => {
      let done = false;
      try {
        await navigator.clipboard.writeText(b.dataset.copy);
        done = true;
      } catch {
        // Older browsers, and pages opened inside some apps.
        const area = Object.assign(document.createElement('textarea'), { value: b.dataset.copy });
        area.style.cssText = 'position:fixed;opacity:0';
        document.body.append(area);
        area.select();
        done = document.execCommand('copy');
        area.remove();
        b.focus({ preventScroll: true });
      }
      b.textContent = done ? 'Copied' : 'That didn’t copy';
      setTimeout(() => b.replaceChildren(...(b.dataset.label ? [b.dataset.label] : label)), 1800);
    });
  }
  // ---- getting dressed
  const outfits = $$('.layer.outfit'), looks = $$('[data-view]'), lidLink = $('.to-cover'), turner = $('.turn'), hello = $('.choose p', spreads.name.say), unsure = hello.textContent;
  const dress = () => {
    clothes.setAttribute('href', who ? `#${who}` : '');
    for (const el of outfits) el.classList.toggle('worn', el.dataset.who === who);
    for (const el of looks) el.dataset.view === who ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current');
    shut ? lidLink.setAttribute('aria-current', 'true') : lidLink.removeAttribute('aria-current');
    turner.textContent = shut ? 'Open the book' : 'Turn the page';
    hello.textContent = shut ? 'Or grab the cover and lift it.' : who === 'hiring' ? 'Nice to meet you. I’ve put my work first.' : who ? `Take your time. There are ${ALL === 7 ? 'seven' : ALL} things to catch along the way.` : unsure;
    count();
  };
  const pick = (next) => {
    if (opening) return wear(next), enter();
    if (cur || was >= 0 || who === next) return;
    change(next);
    for (const el of outfits) el.classList.remove('worn');
    leap({ long: 0.6, high: small ? 26 : 18, land: () => (dress(), fit(), (fly.vy = 34), (fly.air = true), (pos.h += 0.1)) });
  };
  // What was pressed stays behind on its own page, so whoever pressed it with a key moves on with the words.
  const follow = (key) => {
    spreads[key].say.tabIndex = -1;
    spreads[key].say.focus({ preventScroll: true });
  };
  turner.addEventListener('click', () => {
    if (shut) return openUp();
    if (opening) return;
    const { key } = order[1];
    go(key);
    follow(key);
  });
  // Two minutes, or the whole thing. The whole thing carries on from the first page the short one skips.
  for (const el of $$('.shorter, .entire'))
    el.addEventListener('click', () => {
      const short = el.classList.contains('shorter');
      if (opening) return;
      change('hiring', short);
      dress();
      if (!short && !cur) return fit(), $('.shorter').focus({ preventScroll: true });
      const key = short ? 'numbers' : 'plan';
      go(key);
      follow(key);
    });
  // The three ways to see the site, along the top. Two of them are outfits. The third is a page of its own, opened at the same place.
  for (const el of looks)
    el.addEventListener('click', (e) => {
      const next = el.dataset.view;
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (next === 'plain') {
        const { key } = order[cur];
        // The hobbies are one line at the end of the plain page.
        el.href = `/?plain${cur ? `#${['experience', 'needs', 'foundry', 'leaseguard'].includes(key) ? key : AKIN[key] ?? 'contact'}` : ''}`;
        return;
      }
      e.preventDefault();
      if (opening) {
        wear(next);
        return enter();
      }
      if (next === who) return;
      if (!cur) return pick(next);
      change(next);
      dress();
      leap({ long: 0.5, high: 14, land: () => ((fly.air = true), (fly.vy = 30)) });
    });
  for (const el of [lidLink, backward])
    el.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || !el.href.endsWith('?cover')) return;
      e.preventDefault();
      closeUp();
    });
  for (const el of outfits) el.addEventListener('click', () => pick(el.dataset.who));
  for (const el of $$('[data-pick]')) {
    const paper = outfits.find((o) => o.dataset.who === el.dataset.pick);
    el.addEventListener('click', () => pick(el.dataset.pick));
    el.addEventListener('focus', () => paper.classList.toggle('focus', el.matches(':focus-visible')));
    el.addEventListener('blur', () => paper.classList.remove('focus'));
  }

  // ---- the opening. Once the face has become the photo, one dot gets out and waits by the cover. The book opens when someone lifts it.
  const OUT = 0.44;
  const begin = () => {
    const skip = document.createElement('button');
    skip.className = 'skip';
    skip.textContent = 'Skip';
    skip.addEventListener('click', () => (rate = 7));
    stage.append(skip);
    opening = { skip, eager: opening?.eager, phase: 'gather', since: 0, dots: gather({ stage, sticker, words: say, small, W, H }) };
  };
  const arrive = (dt) => {
    const o = opening;
    if (!o) return;
    o.since += dt;
    if (o.phase === 'gather') {
      if (!o.dots.step(dt)) return;
      root.classList.replace('arriving', 'shut');
      o.from = { x: small ? 46 : 58, d: small ? 90 : 46, h: 2.2 };
      Object.assign(pos, o.from, { legs: 0, size: 0.2 });
      dot.style.visibility = 'visible';
      o.phase = 'out';
      o.since = 0;
    } else if (o.phase === 'out') {
      const t = clamp(o.since / OUT);
      pos.x = mix(o.from.x, beside().x, smooth(t));
      pos.d = mix(o.from.d, beside().d, smooth(t));
      pos.legs = t;
      pos.h = mix(o.from.h, 0, t) + Math.sin(t * Math.PI) * 16;
      pos.size = mix(0.3, big(), smooth(clamp(t * 2)));
      facing = -1;
      if (t < 1) return;
      o.skip.remove();
      rate = 1;
      waiting();
      if (o.eager) openUp();
    } else if (o.phase === 'closing') {
      if (hop || was >= 0 || lid.angle > AJAR + 1.5) return;
      // It's down. Undress, put the pages back the way they were, and wait to be opened again.
      shut = true;
      who = null;
      brief = false;
      for (const key of ['opened', 'outfit', 'place']) keep.set(key, '');
      cur = along = 0;
      route();
      for (const s of order) s.goal = s.angle = s.speed = 0;
      spreads.name.up = 0;
      settle();
      dress();
      show();
      ink();
      try { history.replaceState(history.state, '', '/'); } catch {}
      for (const type of hurriers) addEventListener(type, hurry, { capture: true, passive: true });
      waiting();
      turner.focus({ preventScroll: true });
    } else if (o.phase === 'shut') {
      if (pos.hop > 0) pos.hop = Math.max(0, pos.hop - dt * 2.6);
      pos.h = Math.sin((pos.hop ?? 0) * Math.PI) * 6;
    } else if (o.phase === 'wait') {
      const t = clamp(o.since / 0.5);
      pos.h = Math.abs(Math.sin(t * Math.PI)) * 5;
      if (t < 1) return;
      o.phase = 'in';
      leap({ long: 0.6, high: small ? 30 : 22, land: opened });
    }
  };
  // Where the dot waits while the cover is shut.
  const beside = () => ({ x: small ? 87 : 84, d: D + (small ? 15 : 9), h: 0, legs: 1, size: big() });
  // The cover comes up a little by itself, and that's all it does.
  const waiting = () => {
    const o = opening;
    o.phase = 'shut';
    o.at = performance.now();
    fly.air = false;
    pos.hop = 0;
    root.classList.add('shut');
    lid.goal = AJAR;
    o.nudges = [600, 3600, 8600].map((wait) => setTimeout(() => {
      if (grip !== null) return;
      lid.speed += 88;
      pos.hop = 1;
      wake();
    }, wait));
  };
  // Back to the closed cover, from any page.
  const closeUp = () => {
    if (opening) return;
    if (cur) go('name');
    opening = { phase: 'closing', since: 0 };
    if (cur) turn(0);
    lid.goal = AJAR;
    rising = false;
    facing = -1;
    leap({ over: true, long: 0.8, high: small ? 34 : 24, to: beside() });
  };
  const AJAR = 9, hurriers = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
  let grip = null;
  const settleIn = () => {
    for (const type of hurriers) removeEventListener(type, hurry, true);
    opening?.nudges?.forEach(clearTimeout);
    opening?.skip?.remove();
    root.classList.remove('arriving', 'shut');
    shut = false;
    hush();
    length();
    measure();
    keep.set('opened', '1');
  };
  const opened = () => {
    settleIn();
    opening = null;
    rate = 1;
    dress();
    fit();
    wake();
  };
  // Off goes the cover.
  const openUp = () => {
    const o = opening;
    if (o?.phase !== 'shut') {
      if (['load', 'gather', 'out'].includes(o?.phase)) (o.eager = true), (rate = 7);
      return;
    }
    grip = null;
    root.classList.remove('shut');
    lid.goal = 97;
    lid.speed += 60;
    rising = true;
    o.phase = 'wait';
    o.since = 0;
    fly.vy = 0;
    wake();
  };
  // While it's still gathering, anything hurries it along. Once the cover is waiting, scrolling or a key opens it, the way it would turn any other page.
  const hurry = (e) => {
    const { phase } = opening ?? {}, keys = [' ', 'Enter', 'ArrowDown', 'ArrowRight', 'PageDown'];
    const pressing = [' ', 'Enter'].includes(e.key) && e.target.closest('a, button');
    const onward = e.type === 'wheel' ? e.deltaY > 0 : e.type === 'touchmove' ? grip === null : e.type === 'keydown' && keys.includes(e.key) && !pressing;
    if (phase === 'gather' || phase === 'out') {
      rate = 7;
      if (onward) opening.eager = true;
    } else if (phase === 'shut' && onward && performance.now() - opening.at > 700) openUp();
  };
  // The cover can be picked up by hand. Let go too soon and it drops.
  const outside = $('.outside');
  outside.addEventListener('pointerdown', (e) => {
    if (opening?.phase !== 'shut') return;
    grip = { y: e.clientY, far: 0 };
    try { outside.setPointerCapture(e.pointerId); } catch {}
  });
  outside.addEventListener('pointermove', (e) => {
    if (!grip) return;
    grip.far = Math.max(grip.far, Math.abs(e.clientY - grip.y));
    grip.angle = AJAR + clamp((grip.y - e.clientY) / (H * 0.42), 0, 1) * 82;
    wake();
  });
  for (const type of ['pointerup', 'pointercancel'])
    outside.addEventListener(type, () => {
      if (!grip) return;
      const { far, angle = 0 } = grip;
      grip = null;
      if (type === 'pointerup' && (far < 6 || angle > 30)) return openUp();
      wake();
    });
  // Straight past the cover, for a menu link or someone who has already said who they are.
  const enter = (key) => {
    opening?.dots?.stop();
    settleIn();
    opening = hop = null;
    rising = false;
    rate = 1;
    route();
    if (key) go(key);
    straightIn();
  };

  // ---- every frame
  const step = (now) => {
    frame = 0;
    const real = clamp((now - last) / 1000, 0.001, 0.033);
    last = now;
    let busy = false;
    for (let n = 0; n < rate; n++) busy = tick(real, n === rate - 1);
    if (busy) wake();
  };
  const tick = (dt, paint) => {
    clock += dt;
    const closed = folded();
    arrive(dt);
    let busy = !!opening && (opening.phase !== 'shut' || pos.hop > 0);
    const [k, part] = where();
    along = part;
    if (!opening && k !== cur) turn(k);
    for (const [hinge, stiff, loose] of [[lid, 30, 7.8], ...order.map((s) => [s, 62, 14.5])]) {
      if (hinge === lid && grip?.angle) {
        hinge.angle = mix(hinge.angle, grip.angle, 1 - Math.exp(-dt * 16));
        hinge.speed = 0;
        busy = true;
        continue;
      }
      hinge.speed += ((hinge.goal - hinge.angle) * stiff - hinge.speed * loose) * dt;
      hinge.angle = Math.max(0, hinge.angle + hinge.speed * dt);
      if (Math.abs(hinge.goal - hinge.angle) < 0.05 && Math.abs(hinge.speed) < 0.4) (hinge.angle = hinge.goal), (hinge.speed = 0);
      else busy = true;
    }
    if (closed !== folded()) show();
    const s = order[cur];
    if (rising && s.i && lid.angle > 42 && (cur === 0 || order[cur - 1].angle > 42)) {
      s.up = Math.min(1.1, s.up + dt * 1.25);
      rising = s.up < 1.1;
      ringing = true;
    }
    busy ||= rising;
    if (s.key === 'foundry' && s.joined > 0 && s.joined < 1) {
      s.joined = Math.min(1, s.joined + dt / 0.4);
      ringing = true;
      if (s.joined === 1) kick(50, -260);
    }
    if (ringing) {
      swing(dt);
      busy = true;
    }
    if (!opening || opening.phase === 'in' || (opening.phase === 'closing' && hop)) busy = moveDot(dt) || busy;
    if (was >= 0 && !hop && (turning += dt) > 0.12) {
      was = -1;
      show();
    }
    if (was >= 0) busy = true;
    const calm = !hop && was < 0;
    lift[s.key]?.();
    if (s.key === 'leaseguard' && !game && calm) raise(who === 'hiring' ? 100 : pos.x + 4);
    if (s.key === 'hike' && calm && pos.x > 64 && !s.el.classList.contains('top')) s.el.classList.add('top'), (summit.textContent = summit.dataset.top);
    if (s.key === 'read') {
      const next = clamp(Math.floor(clamp(along * 1.04) * 2), 0, 1);
      if (next !== row && !hop) {
        row = next;
        leap({ long: 0.45, high: small ? 16 : 10 });
      }
      for (const p of panels) if (p.row < row || (p.row === row && calm && pos.x < p.x + 27)) p.el.classList.add('up');
    }
    if (s.key === 'guitar') {
      if (calm) cross(passed, pos.x, false);
      passed = pos.x;
      for (let i = 0; i < 6; i++)
        if (shake[i] > 0.03) (shake[i] *= Math.exp(-dt * 2.6)), (busy = true);
        else shake[i] = 0;
    }
    if (s.key === 'run' && race.tick(dt, { x: pos.x, h: pos.h - floor(pos.x), wide: BALL * 2 * pos.size })) busy = true;
    if (!opening) reachFor(s);
    if (paint) {
      if (ringing || rising || !cam.set || (s.key === 'run' && race.cut())) ink();
      if (s.key === 'guitar') drawStrings();
      busy = pose(dt) || busy;
      if (dot.style.visibility === 'visible') drawDot();
    }
    return busy;
  };
  let passed = 0;
  const panels = $$('.panel').map((el) => ({ el, row: Number(el.dataset.row), x: parseFloat(el.style.left) + 22 }));
  function wake() {
    if (frame || printing) return;
    if (performance.now() - last > 100) last = performance.now() - 16;
    frame = requestAnimationFrame(step);
  }

  // ---- hands. Across for a strum, a tap for a pluck. A mouse can also pull it up and down. Up and down with a finger is always the page scrolling.
  for (const grab of $$('.grab')) {
    const at = (e) => {
      const r = grab.getBoundingClientRect();
      return clamp((e.clientX - r.left) / r.width) * 100;
    };
    grab.addEventListener('pointerdown', (e) => {
      if (race.on() || (!order[cur].i && Math.abs(at(e) - pos.x) < (small ? 9 : 5))) return jump();
      if (e.pointerType !== 'mouse') return (grab.finger = at(e)), kick(at(e), -150);
      grab.setPointerCapture(e.pointerId);
      drag = { x: at(e), from: e.clientY, y: 0 };
      ringing = true;
      wake();
    });
    grab.addEventListener('pointermove', (e) => {
      if (drag) {
        drag.x = at(e);
        drag.y = clamp((e.clientY - drag.from) / em, -14, 9);
      } else if (e.pointerType === 'mouse') kick(at(e), clamp(e.movementY * 9, -90, 90));
      else if (grab.finger !== undefined && Math.abs(at(e) - grab.finger) > 3) kick((grab.finger = at(e)), -95);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      grab.addEventListener(type, () => {
        drag = null;
        grab.finger = undefined;
        wake();
      });
  }
  $('.dot circle').addEventListener('pointerdown', () => race.on() || jump());
  // While it's running, a tap anywhere is a jump.
  stage.addEventListener('pointerdown', (e) => race.on() && !e.target.closest('.pages, .grab') && jump());
  $('.dash').addEventListener('click', (e) => race.on() && !e.detail && jump());
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || drag) return;
    lean = (0.5 - e.clientX / W) * 4;
    wake();
  });
  // Arrow keys turn pages, the way they would in a slideshow.
  addEventListener('keydown', (e) => {
    // Space scrolls the page too, so it's held back until the score has been read.
    if ((race.on() || race.ending()) && [' ', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      return e.repeat || race.ending() || jump();
    }
    if (e.target.matches?.('input')) return;
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (files.open()) return by && files.turn(by);
    if (!by || opening || e.altKey || e.metaKey || e.ctrlKey || !order[cur + by]) return;
    e.preventDefault();
    go(order[cur + by].key);
  });

  addEventListener('scroll', wake, { passive: true });
  let seen = 0;
  addEventListener('resize', () => {
    // On a phone the address bar coming and going isn't a new layout.
    if (innerWidth === seen && small && Math.abs(scroller.offsetHeight - stage.offsetHeight - room) < 2) return wake();
    seen = innerWidth;
    const here = order[cur].key;
    measure();
    fit();
    if (cur) go(here, along);
    if (opening?.phase === 'shut') Object.assign(pos, beside());
    cam.set = false;
    wake();
  });
  // Coming back finds the same page. The browser's own memory of the scroll can't, because it doesn't know the route.
  addEventListener('pagehide', () => keep.set('place', `${order[cur].key} ${along.toFixed(3)}`));
  // Safari keeps the whole page in memory for Back, but not how far down it was.
  addEventListener('pageshow', (e) => {
    const [key, part] = (keep.get('place') ?? '').split(' ');
    if (!e.persisted) return;
    try { sessionStorage.removeItem('view'); } catch {}
    if (target(key)) go(key, Number(part));
  });
  // On paper it's the plain page, with every part of it.
  let printing = null;
  addEventListener('beforeprint', () => {
    printing ??= [order[cur].key, along];
    root.classList.remove('booked');
    scroller.style.height = '';
    say.append(...written);
  });
  addEventListener('afterprint', () => {
    if (!printing) return;
    const [key, part] = printing;
    root.classList.add('booked');
    length();
    for (const s of Object.values(spreads)) s.say.remove();
    for (const s of order) say.append(s.say);
    printing = null;
    go(key, part);
  });
  // Links to a page of the book turn to it, whichever order the pages are in.
  // A page the other route doesn't have goes to the nearest one it does.
  const AKIN = { plan: 'experience', needs: 'experience', numbers: 'experience', first: 'foundry', line: 'leaseguard' };
  const target = (hash) => {
    const key = { '#top': 'name', '#projects': order.find((s) => s.key === 'leaseguard' || s.key === 'foundry')?.key }[hash] ?? hash?.replace('#', '');
    return [key, AKIN[key]].find((k) => order.some((s) => s.key === k));
  };
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href*="#"]'), ours = link && !link.dataset.view && link.pathname === location.pathname;
    if (ours && !opening && beyond(link.hash)) change('hiring'), dress();
    const key = ours && target(link.hash);
    if (!key) return;
    e.preventDefault();
    if (opening) return enter(key);
    const moving = key !== order[cur].key;
    go(key);
    if (moving && say.contains(link)) follow(key);
  });
  addEventListener('hashchange', () => {
    const { hash } = location;
    if (beyond(hash)) change('hiring'), dress();
    if (target(hash)) go(target(hash));
  });
  // Tabbing into words that belong to another page turns to that page.
  say.addEventListener('focusin', (e) => {
    const key = e.target.closest('[data-spread]')?.dataset.spread;
    if (key && !opening && key !== order[cur].key) go(key);
  });

  // Pages turn by script, so the browser has nothing left to jump to by itself.
  for (const el of $$('.say [id]')) el.removeAttribute('id');
  route();
  seen = innerWidth;
  ink();
  // Straight to the open book.
  const straightIn = () => {
    keep.set('opened', '1');
    spreads.name.up = 1.1;
    [cur, along] = where();
    order.forEach((s, i) => (s.goal = s.angle = rest(i)));
    lid.goal = lid.angle = back();
    settle();
    dress();
    arriveOn(order[cur]);
    show();
    ink();
    pose(0);
    Object.assign(pos, home());
    dot.style.visibility = 'visible';
    wake();
  };
  if (!arriving) {
    if (target(place[0])) go(target(place[0]), Number(place[1]) || 0.02);
    else if (target(location.hash)) go(target(location.hash));
    straightIn();
  } else {
    dress();
    settle();
    show();
    pose(0);
    opening = { phase: 'load' };
    Promise.race([Promise.allSettled([document.fonts.load('700 40px Figtree'), $('img', sticker).decode()]), new Promise((done) => setTimeout(done, 1500))]).then(() => {
      // Someone who has already moved on doesn't need the opening. A menu link tapped before this script ran is still in the address.
      const tapped = target(location.hash);
      if (tapped) return enter(tapped);
      // Or they've already picked a way in.
      if (!opening) return;
      begin();
      for (const type of hurriers) addEventListener(type, hurry, { capture: true, passive: true });
      wake();
    });
  }
  window.where = () => ({ cur, page: order[cur].key, along, pos: { ...pos }, opening: opening?.phase, who, route: order.map((s) => s.key), bag: [...bag] });
}
