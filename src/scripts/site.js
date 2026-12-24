// One book, one thread, one dot. The scroll position says which page the book is on and how far along the thread the dot has walked.
// Turning a page is always one timed move, so a page is never left half turned. Transforms are written straight to the pages and
// the paper standing on them, because setting them through variables on the book makes the browser restyle all of it every frame.
const root = document.documentElement;
if (root.classList.contains('booked')) {
  window.bookReady = true;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const spring = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
  const rad = Math.PI / 180;
  const book = $('.book'), scroller = $('.scroller'), stage = $('.stage'), dot = $('.dot'), cover = $('.cover'), sticker = $('.sticker'), say = $('.say');
  const legs = $('.legs'), clothes = $('.dot use');
  const clauses = JSON.parse($('#clauses').textContent);

  // ---- the name in one stroke. Every letter stands on the same line.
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
  const name = [];
  let wide = 0, onI = 0;
  for (const ch of 'Parthiv Paul') {
    const [width, ...parts] = letters[ch];
    if (ch === 'i') onI = wide + 9;
    for (const part of parts) {
      if (part[0] !== 'c') name.push([wide + part[0], part[1]]);
      else
        for (let k = 1; k <= 12; k++) {
          const t = k / 12, u = 1 - t, [, a, b, c, d] = part;
          name.push([0, 1].map((n) => (n ? 0 : wide) + u ** 3 * a[n] + 3 * u * u * t * b[n] + 3 * u * t * t * c[n] + t ** 3 * d[n]));
        }
    }
    wide += width + 6;
  }
  const NAME = 92 / wide, I = { x: 4 + onI * NAME, y: 50 * NAME * 1.2 };
  const straight = (f) => Array.from({ length: 121 }, (_, i) => [(i / 120) * 100, f((i / 120) * 100)]);
  // The small print under the lease, and a plain edge in front of the drawer.
  const wavy = (x) => 0.55 * Math.sin(x * 1.4);
  const flat = () => 0;

  // ---- pages
  const spreads = {
    name: { long: 0.75, ground: flat, line: [[0, 0], ...name.map(([x, y]) => [4 + x * NAME, y * NAME * 1.2]), [100, 0]], tilt: [56, 56], y: [0.155, 0.12], z: [60, 0] },
    leaseguard: { long: 1.25, ground: wavy, line: straight(wavy), tilt: [48, 46], y: [0.11, 0.09], z: [60, 0] },
    experience: { long: 1.9, ground: flat, line: straight(flat), tilt: [50, 47], y: [0.12, 0.095], z: [50, 0] },
  };
  for (const [key, s] of Object.entries(spreads)) {
    s.key = key;
    s.el = $(`[data-leaf="${key}"]`);
    s.wall = $(`[data-wall="${key}"]`);
    s.say = $(`[data-spread="${key}"]`);
    s.layers = $$('.layer', s.el);
    s.shades = $$('.shade', s.el);
    s.ink = $$('.thread path', s.el);
    s.at = parseFloat($('.layer.thread', s.el).style.getPropertyValue('--at'));
    s.angle = s.speed = 0;
  }
  const routes = { hiring: ['name', 'experience', 'leaseguard'], looking: ['name', 'leaseguard', 'experience'] };
  const asked = new URLSearchParams(location.search).get('for');
  // The outfit lasts for the visit, so coming back from a project page finds the book as you left it. A fresh opening starts undressed.
  let who = asked === 'hiring' ? asked : root.classList.contains('arriving') ? null : sessionStorage.getItem('outfit'), order = [];
  if (!routes[who]) who = null;

  let W, H, em, D, small, room, SUM;
  const route = () => {
    order = routes[who ?? 'looking'].map((key) => spreads[key]);
    order.forEach((s, i) => {
      s.lift = (order.length - i) * 0.3;
      if (i) order[i - 1].el.append(s.wall);
      say.append(s.say);
      s.goal = 0;
    });
    SUM = order.reduce((n, s) => n + s.long, 0);
    scroller.style.height = `${(SUM + 1) * 100}svh`;
  };
  const measure = () => {
    W = root.clientWidth;
    H = innerHeight;
    small = W <= 1024;
    em = book.offsetWidth / 100;
    D = book.offsetHeight / em;
    room = scroller.offsetHeight - stage.offsetHeight;
  };

  // ---- moving
  let time = 0, last = 0, frame = 0, rate = 1;
  const lid = { angle: 0, speed: 0, goal: 0 };
  let cur = 0, was = -1, turning = 0, popped = 0, popping = false;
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
  const open = () => clamp(lid.angle / 97, 0, 1.06);
  const cam = { tilt: 0, y: 0, z: 0, set: false };
  const pose = (dt) => {
    const o = smooth(clamp(open())), n = small ? 1 : 0, s = order[cur];
    const to = { tilt: s.tilt[n], y: s.y[n], z: s.z[n] }, ease = cam.set ? 1 - Math.exp(-dt * 6.5) : 1;
    for (const key in to) cam[key] = mix(cam[key], to[key], ease);
    cam.set = true;
    cam.now = mix(small ? 6 : 14, cam.tilt, o);
    put(book, `translate3d(0,${(mix(-0.03, cam.y, o) * H).toFixed(1)}px,${mix(small ? -60 : -260, cam.z, o).toFixed(1)}px) rotateX(${cam.now.toFixed(2)}deg)`);
    put(cover, `translateZ(${order.length * 0.3 + 0.4}em) rotateX(${lid.angle.toFixed(2)}deg)`);
    order.forEach((s, i) => {
      if (s.off) return;
      put(s.el, `translateZ(${s.lift}em) rotateX(${s.angle.toFixed(2)}deg)`);
      const up = (i ? order[i - 1].angle : lid.angle) - s.angle;
      const stand = `translateZ(.16em) rotateX(${(180 + up).toFixed(2)}deg)`, fall = `translateZ(.08em) skewX(-32deg) scaleY(${(0.62 * Math.max(0, Math.sin(up * rad))).toFixed(3)})`;
      // Paper lying on its face shows its blank side.
      const down = up < 45;
      if (s.down !== down) s.el.classList.toggle('down', (s.down = down));
      for (const el of s.layers) put(el, stand);
      for (const el of s.shades) put(el, fall);
    });
    return Object.keys(to).some((key) => Math.abs(cam[key] - to[key]) > 0.002);
  };
  // Only the page being read, the wall behind it, and whatever is turning are drawn at all.
  const show = () =>
    order.forEach((s, i) => {
      const moving = was >= 0, shut = lid.angle < 1.5;
      s.off = !(i === cur || i === cur - 1 || (moving && (i === was || i === was - 1)));
      s.el.classList.toggle('off', s.off);
      s.el.style.visibility = 'visible';
      const gone = shut || (!moving && i < cur);
      for (const el of [...s.layers, ...s.shades]) if (el.gone !== gone) el.classList.toggle('off', (el.gone = gone));
    });
  const ink = () => {
    const s = order[cur];
    let d = '';
    s.line.forEach(([x, y], i) => {
      // The name jumps up out of a straight thread, one letter after another.
      const up = s.key === 'name' ? spring(clamp((popped - (x / 100) * 0.55) / 0.42)) * (popped - (x / 100) * 0.55 > 0 ? 1 : 0) : 1;
      d += `${i ? 'L' : 'M'}${x.toFixed(2)} ${(25 + y * up + bend(x)).toFixed(2)}`;
    });
    for (const p of s.ink) p.setAttribute('d', d);
  };

  // ---- the dot
  const BALL = 2.5, LEG = 3;
  const pos = { x: 50, d: 0, h: 0, legs: 0, size: 1 }, fly = { vy: 0, air: false };
  let hop = null, stride = 0, facing = 1, pace = 0, along = 0;
  const big = () => (small ? 1.75 : 1.15);
  const stand = (s = order[cur]) => D * (1 - s.at) + 0.6;
  const home = () => {
    const s = order[cur];
    if (s.key === 'name') {
      if (!who) return { x: I.x, d: stand(s), h: I.y * spring(clamp((popped - (I.x / 100) * 0.55) / 0.42)) - bend(I.x) - 1, legs: 0, size: small ? 0.72 : 0.62 };
      // It fills the outfit it was given.
      const size = small ? 2.5 : 1.96, reach = (BALL + LEG) * size, lean = cam.now * rad;
      return { x: who === 'hiring' ? 27 : small ? 72.5 : 73, d: D * (small ? 0.66 : 0.68) + 1.5 + reach * Math.cos(lean), h: (small ? 22.6 : 17) - reach * Math.sin(lean), legs: 1, size };
    }
    const x = mix(9, small ? 83 : 91, smooth(clamp(along * 1.04)) * 0.35 + clamp(along * 1.04) * 0.65);
    return { x, d: stand(s), h: 1 - s.ground(x) - bend(x), legs: 1, size: big() };
  };
  const leap = (how = {}) => {
    hop = { t: 0, from: { ...pos }, long: how.long ?? 0.62, over: how.over ?? false, high: how.high ?? 15, land: how.land };
    fly.vy = 0;
    wake();
  };
  const moveDot = (dt) => {
    const to = home(), before = pos.x;
    if (hop) {
      hop.t = Math.min(1, hop.t + dt / hop.long);
      const { t, from } = hop, out = D + (small ? 10 : 8);
      for (const key of ['x', 'legs', 'size']) pos[key] = mix(from[key], to[key], smooth(t));
      // A page sweeps through everything standing on it, so the dot goes out past the front edge and comes back.
      pos.d = !hop.over ? mix(from.d, to.d, smooth(t)) : t < 0.32 ? mix(from.d, out, smooth(t / 0.32)) : t < 0.68 ? out : mix(out, to.d, smooth((t - 0.68) / 0.32));
      pos.h = mix(from.h, to.h, smooth(t)) + Math.sin(t * Math.PI) * hop.high;
      if (t >= 1) {
        const { land } = hop;
        hop = null;
        if (order[cur].key !== 'name' || !who) kick(pos.x, 95);
        land?.();
      }
      pace = 0;
    } else {
      pos.d = to.d;
      pos.legs = to.legs;
      pos.size = to.size;
      const gap = to.x - pos.x;
      pos.x += clamp(gap * 0.34, -170 * dt, 170 * dt);
      pace = (pos.x - before) / dt;
      if (Math.abs(pace) > 3) facing = Math.sign(pace);
      stride += Math.abs(pos.x - before) / (small ? 3 : 2.1);
      // It rests on the thread. If the thread comes up fast enough, it's thrown.
      const lifted = (to.h - (fly.floor ?? to.h)) / dt;
      fly.floor = to.h;
      fly.vy -= 190 * dt;
      pos.h += fly.vy * dt;
      if (pos.h <= to.h) {
        const hard = fly.air && fly.vy < -14;
        pos.h = to.h;
        if (hard) kick(pos.x, clamp(-fly.vy * 1.6, 0, 110));
        fly.vy = lifted > 26 ? Math.min(lifted, 78) : 0;
        fly.air = lifted > 26;
      }
    }
    return !!hop || Math.abs(to.x - pos.x) > 0.04 || fly.air || Math.abs(pace) > 0.5;
  };
  const drawDot = () => {
    // It faces the camera, so it leans back from its feet. The feet are what stand on the thread.
    const s = pos.size, reach = (BALL + LEG * pos.legs) * s;
    put(dot, `translate3d(${pos.x - 50}em,${(pos.d - reach * Math.cos(cam.now * rad)).toFixed(2)}em,${(pos.h + reach * Math.sin(cam.now * rad)).toFixed(2)}em) rotateX(${(-cam.now).toFixed(2)}deg) scale(${(s * facing).toFixed(3)},${s.toFixed(3)})`);
    dot.classList.toggle('alive', pos.legs > 0.5);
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
    let left = clamp(scrollY / room) * SUM;
    for (let i = 0; i < order.length; i++) {
      if (left < order[i].long || i === order.length - 1) return [i, clamp(left / order[i].long)];
      left -= order[i].long;
    }
  };
  const go = (key, part = 0.02) => {
    const i = order.findIndex((s) => s.key === key), before = order.slice(0, i).reduce((n, s) => n + s.long, 0);
    scrollTo({ top: i ? ((before + part * order[i].long) / SUM) * room : 0, behavior: 'instant' });
    wake();
  };
  const turn = (to) => {
    const forward = to > cur;
    was = cur;
    cur = to;
    turning = 0;
    drag = null;
    u.fill(0);
    v.fill(0);
    show();
    ink();
    fly.floor = undefined;
    // Going forward it jumps a moment before the page moves. Going back they leave together.
    leap({ over: true, long: 0.78, high: small ? 34 : 24 });
    setTimeout(() => {
      order.forEach((s, i) => (s.goal = i < cur ? 95 : 0));
      wake();
    }, forward ? 90 : 0);
    for (const s of order) s.say.classList.toggle('on', s === order[cur]);
    close();
    if (order[cur].key === 'leaseguard' && who === 'hiring') raise(100);
  };

  // ---- the drawer
  const folders = $$('.folder'), roles = $$('.roles li');
  let role = -1, held = null;
  const pull = (n) => {
    if (n === role) return;
    role = n;
    for (const list of [folders, roles]) list.forEach((el, i) => el.classList.toggle('on', i === n));
  };
  folders.forEach((el, i) =>
    el.addEventListener('click', () => {
      held = along;
      pull(i);
    }),
  );

  // ---- the lease
  const tabs = $$('.tab'), card = $('.card'), about = $('.about');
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
  };
  function close() {
    if (game) raise(100);
    game = null;
    card.hidden = true;
    about.hidden = false;
    mark(null);
  }
  for (const el of tabs)
    el.addEventListener('click', () => {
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
    if (right) fly.vy = 46, (fly.air = true), (pos.h += 0.1);
    else kick(pos.x, 160);
    wake();
    fill(`<p><strong>${right ? 'Same as my checker.' : 'My checker disagrees.'}</strong> It gave this ${c.score} out of 10 for risk${c.problem ? ', a problem' : ', which is fair'}.</p>${quote(c).replace('"q"', '"q again"')}<p>${c.note}</p><p class="answers"><button class="solid" data-say="next">${game.n < 5 ? 'Next' : 'How did I do?'}</button></p>`);
    card.querySelector('[data-say]').focus({ preventScroll: true });
  };
  $('.play').addEventListener('click', () => {
    // Close calls, on purpose.
    game = { list: [2, 12, 33, 26, 37].map((id) => clauses.find((c) => c.id === id)), n: 0, right: 0 };
    for (const el of tabs) el.classList.remove('up');
    ask();
  });
  card.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.className === 'shut') return close();
    if (b.dataset.say === 'done') {
      close();
      return $('.play').focus({ preventScroll: true });
    }
    if (b.dataset.say !== 'next') return answer(b.dataset.say);
    if (game.n < 5) {
      mark(null);
      return ask();
    }
    mark(null);
    raise(100);
    fill(`<p class="lead">You matched it on ${game.right} of 5.</p><p>I picked five of the close calls, so they’re harder than most.</p><p class="answers"><a class="button" style="background:var(--ink);color:var(--white)" href="/work/leaseguard">How I built it</a><button data-say="done">Close</button></p>`);
    game = null;
  });

  // ---- getting dressed
  const outfits = $$('.layer.outfit'), badge = $('.wearing');
  const dress = () => {
    clothes.setAttribute('href', who ? `#${who}` : '');
    for (const el of outfits) el.classList.toggle('worn', el.dataset.who === who);
    badge.hidden = !who;
    if (who) $('use', badge).setAttribute('href', `#${who}`);
  };
  const pick = (next) => {
    if (cur || was >= 0 || opening) return;
    const same = who === next;
    who = next;
    sessionStorage.setItem('outfit', who);
    route();
    show();
    const away = () => setTimeout(() => cur || go(order[1].key), same ? 0 : 420);
    if (same) return away();
    for (const el of outfits) el.classList.remove('worn');
    leap({ long: 0.6, high: small ? 26 : 18, land: () => (dress(), (fly.vy = 34), (fly.air = true), (pos.h += 0.1), away()) });
  };
  for (const el of outfits) el.addEventListener('click', () => pick(el.dataset.who));
  for (const el of $$('[data-pick]')) {
    const paper = outfits.find((o) => o.dataset.who === el.dataset.pick);
    el.addEventListener('click', () => pick(el.dataset.pick));
    el.addEventListener('focus', () => paper.classList.toggle('focus', el.matches(':focus-visible')));
    el.addEventListener('blur', () => paper.classList.remove('focus'));
  }

  // ---- the opening. Dots gather into a face, the face becomes the photo on the cover, and one dot gets out and kicks the book open.
  let opening = null;
  const GATHER = 1.2, HOLD = 0.45, PHOTO = 0.42, OUT = 0.44;
  const begin = () => {
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), scale = Math.min(2, devicePixelRatio || 1), skip = document.createElement('button');
    canvas.className = 'crowd';
    canvas.width = W * scale;
    canvas.height = H * scale;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.scale(scale, scale);
    skip.className = 'skip';
    skip.textContent = 'Skip';
    stage.append(canvas, skip);
    const r = sticker.getBoundingClientRect(), words = say.getBoundingClientRect();
    const place = { x: r.left + r.width / 2, y: r.top + r.height / 2, rx: r.width / 2, ry: r.height / 2 };
    const from = small ? [0, 0, W, words.top - 6] : [words.right + 10, 0, W, H];
    const { dots, ACROSS } = window.crowd, gap = 2 / ACROSS, rise = gap * Math.sqrt(0.75), thin = clamp(((from[2] - from[0]) * (from[3] - from[1])) / 520000, 0.12, 1), list = [];
    let n = 0;
    for (let row = 0, y = -1 + rise / 2; y < 1; row++, y += rise)
      for (let x = -1 + (row % 2 ? gap : gap / 2); x < 1; x += gap) {
        if (Math.hypot(x, y) > 0.985) continue;
        const weight = (dots.charCodeAt(n++) - 48) / 40, large = n % 9 === 0 && Math.random() < thin * 1.6;
        list.push({ hx: x, hy: y, hr: weight * gap * 0.56, x: mix(from[0], from[2], Math.random()), y: mix(from[1], from[3], Math.random()), vx: 0, vy: 0, late: Math.random() * 0.32, r0: large ? (6 + Math.random() * 17) * mix(0.72, 1, thin) : Math.random() * mix(1.3, 2.4, thin) });
      }
    opening = { canvas, ctx, skip, place, from, list, t: 0, phase: 'gather', since: 0, mouse: null, big: small ? 1.16 : 1.24 };
  };
  const gather = (dt) => {
    const o = opening, { ctx, place, list, from } = o, grown = o.phase === 'gather' ? o.big : mix(o.big, 1, spring(clamp(o.since / PHOTO))), rx = place.rx * grown, ry = place.ry * grown;
    if (o.phase === 'gather')
      for (const p of list) {
        const go = clamp((o.t - p.late) / 0.62), hold = 4 + go * go * 74, swirl = (1 - go) * 4.8;
        let ax = (place.x + p.hx * rx - p.x) * hold * go - (p.y - place.y) * swirl, ay = (place.y + p.hy * ry - p.y) * hold * go + (p.x - place.x) * swirl;
        if (o.mouse) {
          const dx = p.x - o.mouse.x, dy = p.y - o.mouse.y, far = Math.hypot(dx, dy) || 1, reach = rx * 0.36;
          if (far < reach) {
            const shove = (1 - far / reach) * 12000;
            ax += (dx / far) * shove;
            ay += (dy / far) * shove;
          }
        }
        const slow = Math.exp(-dt * (3 + go * 10));
        p.vx = (p.vx + ax * dt) * slow;
        p.vy = (p.vy + ay * dt) * slow;
        if (!small && p.x < from[0]) p.vx += (from[0] - p.x) * 40 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    const gone = o.phase === 'gather' ? 0 : clamp(o.since / (PHOTO * 0.8));
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = 1 - gone;
    ctx.fillStyle = '#15161C';
    ctx.beginPath();
    for (const p of list) {
      const go = clamp((o.t - p.late * 0.7) / 0.85), size = mix(p.r0, p.hr * rx, smooth(go));
      if (size < 0.25) continue;
      const x = place.x + ((p.x - place.x) * grown) / o.big, y = place.y + ((p.y - place.y) * grown) / o.big;
      ctx.moveTo(x + size, y);
      ctx.arc(x, y, size, 0, 6.2832);
    }
    ctx.fill();
    sticker.style.opacity = gone;
    put(sticker, `scale(${grown.toFixed(3)})`);
  };
  const arrive = (dt) => {
    const o = opening;
    if (!o) return;
    o.t += dt;
    o.since += dt;
    if (o.phase === 'gather' || o.phase === 'photo') gather(dt);
    if (o.phase === 'gather' && o.since > GATHER + HOLD) (o.phase = 'photo'), (o.since = 0);
    else if (o.phase === 'photo' && o.since > PHOTO) {
      o.canvas.remove();
      sticker.style.opacity = '';
      put(sticker, 'none');
      root.classList.remove('arriving');
      const at = { x: small ? 46 : 58, d: small ? 90 : 46, h: 2.2 };
      Object.assign(pos, at, { legs: 0, size: 0.2 });
      dot.style.visibility = 'visible';
      o.phase = 'out';
      o.since = 0;
      o.from = at;
    } else if (o.phase === 'out') {
      const t = clamp(o.since / OUT), rest = clamp((o.since - OUT) / 0.16);
      pos.x = mix(o.from.x, I.x, smooth(t));
      pos.d = mix(o.from.d, D + 7, smooth(t));
      pos.h = mix(o.from.h, 0, t) + Math.sin(t * Math.PI) * 16;
      pos.size = mix(0.3, big(), smooth(clamp(t * 2)));
      if (rest >= 1) {
        // Off goes the cover.
        lid.goal = 97;
        lid.speed = 60;
        o.skip.remove();
        popping = true;
        o.phase = 'wait';
        o.since = 0;
        fly.vy = 0;
      }
    } else if (o.phase === 'wait') {
      const t = clamp(o.since / 0.5);
      pos.h = Math.abs(Math.sin(t * Math.PI)) * 5;
      if (t >= 1) {
        o.phase = 'in';
        leap({ long: 0.6, high: small ? 30 : 22, land: opened });
      }
    }
  };
  const opened = () => {
    opening = null;
    rate = 1;
    for (const type of hurriers) removeEventListener(type, rush, true);
    removeEventListener('pointermove', nudge);
    sessionStorage.setItem('opened', '1');
    wake();
  };
  const hurriers = ['pointerdown', 'keydown', 'wheel', 'scroll'];
  const rush = () => (rate = 7);
  const nudge = (e) => opening && e.pointerType === 'mouse' && (opening.mouse = { x: e.clientX, y: e.clientY });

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
    time += dt;
    const closed = lid.angle < 1.5;
    arrive(dt);
    let busy = !!opening;
    const [k, part] = where();
    along = part;
    if (!opening && k !== cur) turn(k);
    for (const [hinge, stiff, loose] of [[lid, 30, 7.8], ...order.map((s) => [s, 62, 14.5])]) {
      hinge.speed += ((hinge.goal - hinge.angle) * stiff - hinge.speed * loose) * dt;
      hinge.angle = Math.max(0, hinge.angle + hinge.speed * dt);
      if (Math.abs(hinge.goal - hinge.angle) < 0.05 && Math.abs(hinge.speed) < 0.4) (hinge.angle = hinge.goal), (hinge.speed = 0);
      else busy = true;
    }
    if (closed !== lid.angle < 1.5) show();
    if (popping && lid.angle > 42) {
      popped = Math.min(1.1, popped + dt * 1.25);
      popping = popped < 1.1;
      ringing = true;
    }
    if (ringing) {
      swing(dt);
      busy = true;
    }
    if (!opening || opening.phase === 'in') busy = moveDot(dt) || busy;
    if (was >= 0 && !hop && (turning += dt) > 0.12) {
      was = -1;
      show();
    }
    if (was >= 0) busy = true;
    const s = order[cur];
    if (s.key === 'experience') {
      if (held !== null && Math.abs(along - held) > 0.05) held = null;
      if (held === null) pull(Math.min(folders.length - 1, Math.floor(along * folders.length)));
    }
    if (s.key === 'leaseguard' && !game && !hop && was < 0) raise(who === 'hiring' ? 100 : pos.x + 4);
    if (paint) {
      if (ringing || popping || !cam.set) ink();
      busy = pose(dt) || busy;
      if (dot.style.visibility === 'visible') drawDot();
    }
    return busy;
  };
  function wake() {
    if (frame) return;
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

  addEventListener('scroll', wake, { passive: true });
  let seen = 0;
  addEventListener('resize', () => {
    // On a phone the address bar coming and going isn't a new layout.
    if (innerWidth === seen && small) return (room = scroller.offsetHeight - stage.offsetHeight), wake();
    seen = innerWidth;
    measure();
    cam.set = false;
    wake();
  });
  // Links to a page of the book turn to it, whichever order the pages are in.
  const target = (hash) => ({ '#top': 'name', '#experience': 'experience', '#leaseguard': 'leaseguard' })[hash];
  document.addEventListener('click', (e) => {
    const key = target(e.target.closest('a[href^="#"]')?.getAttribute('href'));
    if (!key) return;
    e.preventDefault();
    go(key);
  });
  // Tabbing into words that belong to another page turns to that page.
  say.addEventListener('focusin', (e) => {
    const key = e.target.closest('[data-spread]')?.dataset.spread;
    if (key && !opening && key !== order[cur].key) go(key);
  });

  route();
  measure();
  seen = innerWidth;
  ink();
  if (scrollY > 40) root.classList.remove('arriving');
  if (!root.classList.contains('arriving')) {
    // Straight to the open book.
    lid.goal = lid.angle = 97;
    popped = 1.1;
    if (target(location.hash)) go(target(location.hash));
    [cur, along] = where();
    order.forEach((s, i) => ((s.goal = s.angle = i < cur ? 95 : 0), s.say.classList.toggle('on', i === cur)));
    dress();
    show();
    ink();
    pose(0);
    Object.assign(pos, home());
    dot.style.visibility = 'visible';
    wake();
  } else {
    show();
    pose(0);
    Promise.race([Promise.allSettled([document.fonts.load('700 40px Figtree'), $('img', sticker).decode()]), new Promise((done) => setTimeout(done, 1500))]).then(() => {
      begin();
      for (const type of hurriers) addEventListener(type, rush, true);
      addEventListener('pointermove', nudge);
      wake();
    });
  }
  window.where = () => ({ cur, along, pos: { ...pos }, opening: opening?.phase, who, route: order.map((s) => s.key) });
}
