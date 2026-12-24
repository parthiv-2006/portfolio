// One line, one walker. The scroll position is the only thing that says where the walker is.
const $ = (s) => document.querySelector(s);
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement, canvas = $('canvas'), ctx = canvas.getContext('2d'), grip = $('.grip'), approve = $('.approve');
const clauses = JSON.parse($('#clauses').textContent), roles = JSON.parse($('#roles').textContent);
const caps = Object.fromEntries([...document.querySelectorAll('.cap')].map((el) => [el.dataset.at, el]));

// ---- the name, written without lifting the pen. Every letter stands on the same line.
const arc = (a, b, c, d) => ['c', a, b, c, d];
const letters = {
  P: [48, [10, 0], [10, -66], arc([10, -66], [54, -70], [54, -26], [10, -30]), [10, 0]],
  a: [52, [6, 0], arc([8, -18], [8, 6], [8, 6], [8, -18]), arc([8, -18], [8, -46], [44, -46], [44, -18]), arc([44, -18], [44, 6], [8, 6], [8, -18]), arc([8, -18], [8, -46], [44, -46], [44, -18]), [44, -42], [44, 0]],
  r: [34, [8, 0], [8, -38], [8, -20], arc([8, -20], [10, -36], [20, -42], [31, -36]), arc([31, -36], [20, -42], [10, -36], [8, -20]), [8, 0]],
  t: [34, [15, 0], [15, -38], [3, -38], [28, -38], [15, -38], [15, -62], [15, 0]],
  h: [50, [8, 0], [8, -70], [8, -18], arc([8, -18], [8, -46], [42, -46], [42, -18]), [42, 0]],
  i: [20, [9, 0], [9, -38], [9, 0]],
  v: [42, [20, 0], [4, -38], [20, 0], [36, -38], [20, 0]],
  u: [52, [25, 0], arc([25, 0], [10, 0], [8, -8], [8, -20]), [8, -38], [8, -20], arc([8, -20], [8, -8], [10, 0], [25, 0]), arc([25, 0], [38, 0], [42, -8], [42, -20]), [42, -38], [42, 0]],
  l: [20, [8, 0], [8, -70], [8, 0]],
  ' ': [30],
};
const write = (text) => {
  const points = [];
  let x = 0, dot = 0;
  for (const ch of text) {
    const [width, ...parts] = letters[ch];
    if (ch === 'i') dot = x + 9;
    for (const part of parts) {
      if (part[0] !== 'c') points.push([x + part[0], part[1]]);
      else
        for (let k = 1; k <= 12; k++) {
          const t = k / 12, u = 1 - t, [, a, b, c, d] = part;
          points.push([0, 1].map((n) => (n ? 0 : x) + u ** 3 * a[n] + 3 * u * u * t * b[n] + 3 * u * t * t * c[n] + t ** 3 * d[n]));
        }
    }
    x += width + 6;
  }
  return { points, width: x, dot };
};
const name = write('Parthiv Paul');

// ---- the ground
let W, H, base, size, world, nodes = [], path = [], small;
const STEP = 12, EACH = 190, POST = 230;
const plan = () => {
  W = root.clientWidth;
  H = innerHeight;
  small = W < 768;
  base = H * 0.62;
  const scale = Math.min(2, devicePixelRatio || 1);
  canvas.width = W * scale;
  canvas.height = H * scale;
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  size = Math.min((W * (small ? 0.8 : 0.74)) / name.width, 2.1);
  const left = small ? W * 0.05 : clamp(W * 0.08, 20, 120), end = left + name.width * size;
  world = { left, dot: left + name.dot * size, start: end + (small ? 14 : 26) };
  world.lease = Math.max(end + 180, W * 0.9);
  world.clauses = world.lease + 420;
  world.gap = world.clauses + clauses.length * EACH + 420;
  world.over = world.gap + (small ? 150 : 240);
  world.work = world.over + 420;
  world.hike = world.work + roles.length * POST + 200;
  world.guitar = world.hike + 900;
  world.read = world.guitar + 900;
  world.travel = world.read + 800;
  world.end = world.travel + 900;
  root.style.setProperty('--long', `${world.end - world.start + H}px`);
  nodes = Array.from({ length: Math.ceil((world.end + W) / STEP) + 2 }, () => ({ u: 0, v: 0 }));
  build();
};
const peaks = [[0, 0], [70, -26], [120, -10], [230, -150], [290, -96], [380, -210], [470, -88], [520, -112], [640, 0]];
const ground = (x) => {
  if (x > world.clauses && x < world.clauses + clauses.length * EACH) {
    const at = (x - world.clauses) / EACH, c = clauses[Math.floor(at)], t = at % 1;
    // Fair clauses are small print you can stroll over. Problem clauses stick up.
    if (!c.problem) return -5 * Math.sin(t * Math.PI * 4) * Math.sin(t * Math.PI);
    return -(1 - Math.abs(clamp((t - 0.3) / 0.4) * 2 - 1)) * (18 + c.score * 3.4) * (small ? 0.75 : 1);
  }
  if (x > world.hike && x < world.hike + 640) {
    const d = x - world.hike, i = peaks.findIndex(([p]) => p >= d), [a, b] = [peaks[Math.max(0, i - 1)], peaks[i]];
    return mix(a[1], b[1], (d - a[0]) / Math.max(1, b[0] - a[0])) * (small ? 0.62 : 1);
  }
  if (x > world.read && x < world.read + 560) return -7 * Math.sin(((x - world.read) / 40) * Math.PI * 2) * Math.sin(((x - world.read) / 560) * Math.PI);
  return 0;
};
const build = () => {
  path = [[-200, 0]];
  for (const [x, y] of name.points) path.push([world.left + x * size, y * size]);
  for (let x = world.left + name.width * size; x < world.end + W; x += 6) path.push([x, ground(x)]);
  let far = 0;
  path.forEach((p, i) => (p[2] = far += i ? Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0));
  world.written = path[name.points.length][2];
};
const bend = (x) => {
  const i = clamp(x / STEP, 0, nodes.length - 2), k = Math.floor(i);
  return mix(nodes[k].u, nodes[k + 1].u, i - k);
};

// ---- moving
let t = 0, last = 0, frame = 0, x = 0, cam = 0, drag = null, stride = 0, lean = 0, bridge = 0, joined = false, face = 1, speed = 0, plucked = 0, seen = null, count = 0;
const WRITE = 1.5, DROP = 0.55;
const spot = () => world.start + clamp(scrollY, 0, world.end - world.start);
const wobble = (dt) => {
  const from = Math.max(1, Math.floor((cam - 300) / STEP)), to = Math.min(nodes.length - 1, Math.ceil((cam + W + 300) / STEP));
  let live = 0;
  for (let s = 0; s < 3; s++) {
    const d = dt / 3;
    for (let i = from; i < to; i++) {
      const n = nodes[i];
      n.v += ((nodes[i - 1].u + nodes[i + 1].u - 2 * n.u) * 5200 - n.u * 60) * d;
      n.v *= Math.exp(-d * 3.6);
    }
    for (let i = from; i < to; i++) nodes[i].u += nodes[i].v * d;
    if (drag) {
      const at = drag.x + cam, wide = small ? 90 : 150;
      for (let i = Math.max(from, Math.floor((at - wide * 2) / STEP)); i < Math.min(to, (at + wide * 2) / STEP); i++) {
        const far = (i * STEP - at) / wide, w = Math.exp(-far * far * 2);
        nodes[i].u = mix(nodes[i].u, drag.y * w, clamp(w * 1.4) * 0.5);
        nodes[i].v *= 1 - w;
      }
    }
  }
  for (let i = from; i < to; i++) live += Math.abs(nodes[i].u) + Math.abs(nodes[i].v) * 0.02;
  return live;
};
const kick = (at, power) => {
  for (let i = -5; i <= 5; i++) {
    const n = nodes[Math.round(at / STEP) + i];
    if (n) n.v += power * (1 - Math.abs(i) / 6);
  }
};

const place = () => {
  const c = Math.floor((x - world.clauses) / EACH);
  const at = x < world.lease - 40 ? 'name' : x < world.clauses ? 'lease' : c < clauses.length ? 'clause' : x < world.over + 220 ? 'gap' : x < world.work + roles.length * POST ? 'work' : x < world.hike + 760 ? 'hike' : x < world.guitar + 700 ? 'guitar' : x < world.read + 640 ? 'read' : x < world.travel + 620 ? 'travel' : 'end';
  for (const key in caps) caps[key].classList.toggle('on', key === at);
  const n = clamp(Math.floor((x - world.work) / POST), 0, roles.length - 1);
  if (at === 'work' && caps.work.dataset.n !== String(n)) {
    const { org, role, dates, detail } = roles[n];
    caps.work.dataset.n = n;
    [org, `${role}. ${dates}.`, detail].forEach((words, i) => (caps.work.children[i].textContent = words));
  }
  if (at === 'clause' && seen !== c) {
    seen = c;
    const { text, mark, score, problem, note } = clauses[c];
    const [q, risk] = caps.clause.children;
    q.innerHTML = mark ? text.replace(mark, `<mark>${mark}</mark>`) : text;
    risk.textContent = problem ? `Risk ${score} out of 10. ${note}` : 'Fair.';
    if (problem && !calm) kick(world.clauses + (c + 0.5) * EACH, 260);
  }
};

const ink = '#16130C';
const trace = (from, to, shift = () => 0, style = ink, width) => {
  ctx.strokeStyle = style;
  ctx.lineWidth = width ?? (small ? 6 : 9);
  ctx.beginPath();
  let on = false;
  for (const [px, py] of path) {
    if (px < from - 8 || px > to + 8) {
      if (px > to + 8) break;
      continue;
    }
    const sy = base + py + bend(px) + shift(px);
    on ? ctx.lineTo(px - cam, sy) : ctx.moveTo(px - cam, sy);
    on = true;
  }
  ctx.stroke();
};
const draw = () => {
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = ctx.lineJoin = 'round';
  const a = cam - 40, b = cam + W + 40;
  // Written once, then it runs on ahead.
  if (t < WRITE + 0.7) {
    const done = t < WRITE ? smooth(t / WRITE) * world.written : world.written + ((t - WRITE) / 0.7) * W * 1.4;
    ctx.strokeStyle = ink;
    ctx.lineWidth = small ? 6 : 9;
    ctx.beginPath();
    for (const [px, py, far] of path) {
      if (far > done || px > b) break;
      ctx.lineTo(px - cam, base + py + bend(px));
    }
    ctx.stroke();
  } else {
    trace(a, Math.min(b, world.gap));
    if (b > world.over) trace(Math.max(a, world.over), b);
  }
  // Problem clauses, in red.
  for (let i = 0; i < clauses.length; i++) {
    const from = world.clauses + i * EACH;
    if (clauses[i].problem && from + EACH > a && from < b) trace(from + EACH * 0.3, from + EACH * 0.7, undefined, '#D01F12');
  }
  // A founder and a mentor with nothing between them yet.
  if (b > world.gap - 60 && a < world.over + 60) {
    const y0 = base + bend(world.gap), y1 = base + bend(world.over), r = small ? 17 : 24;
    if (bridge > 0) {
      const to = mix(world.gap, world.over, smooth(clamp(bridge)));
      ctx.strokeStyle = ink;
      ctx.lineWidth = small ? 6 : 9;
      ctx.beginPath();
      ctx.moveTo(world.gap - cam, y0);
      for (let px = world.gap; px <= to; px += 6) ctx.lineTo(px - cam, base + bend(px));
      ctx.lineTo(to - cam, base + bend(to));
      ctx.stroke();
    }
    for (const [px, py, smile] of [[world.gap - 46, y0, 0], [world.over + 46, y1, 1]]) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(px - cam, py - r - 4, r, 0, 7);
      ctx.fill();
      ctx.strokeStyle = '#FFB0C6';
      ctx.lineWidth = r * 0.15;
      ctx.beginPath();
      const cx = px - cam, cy = py - r - 4;
      for (const s of [-1, 1]) {
        ctx.moveTo(cx + s * r * 0.34, cy - r * 0.28);
        ctx.lineTo(cx + s * r * 0.34, cy - r * 0.18);
      }
      joined ? ctx.moveTo(cx + r * 0.42, cy + r * 0.2) || ctx.arc(cx, cy + r * 0.12, r * 0.42, 0.2, Math.PI - 0.2) : (ctx.moveTo(cx - r * 0.34, cy + r * 0.34), ctx.lineTo(cx + r * 0.34, cy + r * 0.34));
      ctx.stroke();
    }
  }
  // A post for each role, oldest first. The one you are passing stands taller.
  for (let i = 0; i < roles.length; i++) {
    const px = world.work + (i + 0.5) * POST;
    if (px < a - 60 || px > b + 60) continue;
    const near = smooth(clamp(1 - Math.abs(x - px) / (POST * 0.75))), tall = (small ? 34 : 46) + near * (small ? 30 : 48), foot = base + bend(px), r = 7 + near * 9;
    ctx.strokeStyle = ctx.fillStyle = ink;
    ctx.lineWidth = small ? 4 : 5.5;
    ctx.beginPath();
    ctx.moveTo(px - cam, foot);
    ctx.lineTo(px - cam, foot - tall);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px - cam, foot - tall - r, r, 0, 7);
    // Work that hasn't started yet is only an outline.
    /Incoming/.test(roles[i].role) ? ctx.stroke() : ctx.fill();
  }
  // For a moment the one line is six.
  if (b > world.guitar && a < world.guitar + 700)
    for (let s = 1; s < 6; s++) {
      const open = (px) => smooth(clamp((px - world.guitar) / 130)) * smooth(clamp((world.guitar + 640 - px) / 130));
      const ring = Math.max(0, 1 - (t - plucked - s * 0.05) / 1.6), shake = plucked && t > plucked + s * 0.05 ? ring * ring * 13 : 0;
      trace(Math.max(a, world.guitar), Math.min(b, world.guitar + 640), (px) => open(px) * (s * (small ? 17 : 24) + Math.sin(((px - world.guitar) / 640) * Math.PI * (1 + (s % 3))) * Math.sin(t * (46 + s * 7)) * shake), ink, (small ? 6 : 9) - s * (small ? 0.8 : 1.35));
    }
  // Lines of a page.
  if (b > world.read && a < world.read + 560)
    for (let s = 1; s < 5; s++) trace(Math.max(a, world.read + 20), Math.min(b, world.read + (s === 4 ? 250 : 540)), () => s * (small ? 22 : 30), ink, small ? 3.5 : 5);
  // Travelling is mostly hops.
  walker();
};

const walker = () => {
  if (t < WRITE * 0.62) return;
  const R = small ? 11 : 15, stand = R * 2.1;
  let wx = x, wy = base + ground(x) + bend(x) - stand, legs = 1;
  // First it's the dot on the i. Then it hops down.
  const hop = clamp((t - WRITE - 0.35) / DROP);
  if (hop < 1) {
    const pop = clamp((t - WRITE * 0.62) / 0.2), dx = world.dot, dy = base - 58 * size;
    legs = clamp((hop - 0.55) / 0.45);
    wx = mix(dx, x, smooth(hop));
    wy = mix(dy, wy, hop * hop) - Math.sin(hop * Math.PI) * 70;
    if (pop < 1) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(dx - cam, dy, R * smooth(pop), 0, 7);
      return ctx.fill();
    }
  }
  const hopping = x > world.travel && x < world.travel + 560 ? Math.abs(Math.sin(((x - world.travel) / 140) * Math.PI)) * (small ? 60 : 96) : 0;
  // Nobody has to approve anything to get past. Without a line to walk on, he jumps.
  const jump = !joined && x > world.gap - 20 && x < world.over + 20 ? Math.sin(((x - world.gap + 20) / (world.over - world.gap + 40)) * Math.PI) * (small ? 80 : 120) : 0;
  wy -= hopping + jump;
  const sx = wx - cam, bob = hopping || jump ? 0 : Math.abs(Math.sin(stride)) * 3 * clamp(Math.abs(speed) / 60);
  ctx.strokeStyle = ink;
  ctx.lineWidth = small ? 3.5 : 4.5;
  if (legs > 0)
    for (const s of [0, Math.PI]) {
      const go = clamp(Math.abs(speed) / 60), swing = Math.sin(stride + s) * R * 0.95 * go + (s ? -1 : 1) * R * 0.32 * (1 - go), up = Math.max(0, Math.cos(stride + s)) * R * 0.55 * go;
      const fx = sx + swing * face, fy = hopping || jump ? wy + stand * 0.86 : base + ground(wx + swing * face) + bend(wx + swing * face) - up - 3;
      ctx.beginPath();
      ctx.moveTo(sx, wy - bob + R * 0.6);
      ctx.quadraticCurveTo(sx + (swing * 0.5 + R * 0.42 * go) * face, mix(wy + R, fy, 0.5), mix(sx, fx, legs), mix(wy + R, fy, legs));
      ctx.lineTo(mix(sx, fx, legs) + 5 * face * legs, mix(wy + R, fy, legs));
      ctx.stroke();
    }
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(sx + lean * 6, wy - bob, R, 0, 7);
  ctx.fill();
};

const step = (time) => {
  frame = 0;
  const dt = clamp((time - last) / 1000, 0.001, 0.033);
  last = time;
  t += dt;
  const to = spot(), before = x;
  // The walker hurries to wherever the page has been scrolled to.
  x += clamp(to - x, -2600 * dt, 2600 * dt) * (Math.abs(to - x) > 2600 * dt ? 1 : 0.35);
  speed = (x - before) / dt;
  if (Math.abs(speed) > 8) face = Math.sign(speed);
  stride += (Math.abs(x - before) / (small ? 15 : 20));
  lean += (clamp(speed / 500, -1, 1) - lean) * 0.15;
  const eye = Math.max(0, x - W * (small ? 0.42 : 0.4)) * smooth(clamp((x - world.start) / 160));
  cam += (eye - cam) * (calm ? 1 : 1 - Math.exp(-dt * 7));
  const live = wobble(dt);
  // On a slope it slides, and the page goes with it.
  if (drag || live > 40) {
    const slope = bend(x + 14) - bend(x - 14);
    if (Math.abs(slope) > 2.5) scrollBy(0, clamp(slope * 34 * dt, -16, 16));
  }
  if (joined && bridge < 1) bridge += dt / 0.45;
  if (x > world.guitar + 200 && x < world.guitar + 560 && t - plucked > 2.2 && Math.abs(speed) > 20) {
    plucked = t;
    kick(x, 420);
  }
  place();
  draw();
  const ringing = plucked && t - plucked < 2;
  if (drag || live > 3 || t < 3.4 || Math.abs(to - x) > 0.3 || Math.abs(eye - cam) > 0.4 || (joined && bridge < 1) || ringing || Math.abs(speed) > 1) wake();
};
const wake = () => {
  if (frame) return;
  if (performance.now() - last > 100) last = performance.now() - 16;
  frame = requestAnimationFrame(step);
};
const join = () => {
  if (joined) return;
  joined = true;
  approve.textContent = 'Approved';
  approve.disabled = true;
  if (calm) bridge = 1;
  else setTimeout(() => kick((world.gap + world.over) / 2, 500), 420);
  wake();
};
approve.addEventListener('click', join);

grip.addEventListener('pointerdown', (e) => {
  grip.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, from: e.clientY, y: 0 };
  wake();
});
grip.addEventListener('pointermove', (e) => {
  if (!drag) return;
  drag.x = e.clientX;
  drag.y = clamp(e.clientY - drag.from, -H * 0.3, H * 0.24);
});
for (const type of ['pointerup', 'pointercancel']) grip.addEventListener(type, () => (drag = null));
// Running the mouse across the line brushes it, like a string.
grip.addEventListener('pointermove', (e) => {
  if (drag || calm || e.pointerType !== 'mouse') return;
  kick(e.clientX + cam, clamp(e.movementY * 16, -240, 240));
  wake();
});
addEventListener('scroll', wake, { passive: true });
let wide = 0;
const resize = () => {
  if (innerWidth === wide && Math.abs(innerHeight - H) < 120) return;
  wide = innerWidth;
  plan();
  x = spot();
  cam = Math.max(0, x - W * (small ? 0.42 : 0.4)) * smooth(clamp((x - world.start) / 160));
  wake();
};
addEventListener('resize', resize);
if (calm || scrollY > 40) t = 9;
resize();
