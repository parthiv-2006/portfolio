// The welcome. A crowd of ink dots gathers into a face, the face becomes the photo in the corner,
// and one dot slips out, hops onto the i and carries on as the lens (src/scripts/lens.js).
// The page underneath is finished and usable the whole time. Any click, key or scroll hurries it along.
const opening = window.portrait;
if (opening) {
  const { dots, FACE, ACROSS, done } = opening;
  const root = document.documentElement;
  const $ = (selector) => document.querySelector(selector);
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const box = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect();
  };

  const photo = $('.intro img'), letter = $('.i');
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  canvas.className = 'arrival';
  canvas.setAttribute('aria-hidden', 'true');
  const skip = document.createElement('button');
  skip.className = 'skip-arrival';
  skip.textContent = 'Skip';

  const GATHER = 1.25, HOLD = 0.6, SHRINK = 0.62, REST = 0.16, HOP = 0.5;
  let W, H, wide, place, crowd = [], t = 0, phase = 'gather', since = 0, last = 0, hurry = 1, held = 0, mouse = null, press = null;

  const measure = () => {
    W = root.clientWidth;
    H = innerHeight;
    const scale = Math.min(2, devicePixelRatio || 1);
    canvas.width = W * scale;
    canvas.height = H * scale;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const name = box($('.intro h1')), goal = box($('.goal')), links = $('.intro .links').getBoundingClientRect();
    const left = Math.max(name.right, goal.right) + 20;
    wide = W - left > 330;
    if (wide) {
      const r = Math.min(H * 0.42, ((W - left) / 2) * 1.08);
      place = { x: W - r * 0.97, y: clamp(H * 0.5, r + 20, H - r), r, from: [left, 0, W, H] };
    } else {
      // On a phone or tablet it takes whichever is bigger: the space above the name or below the links.
      const above = [70, name.top + 6], below = [links.bottom + 4, H - 8];
      const [a, b] = below[1] - below[0] > above[1] - above[0] ? below : above;
      place = { x: W / 2, y: (a + b) / 2, r: Math.min((b - a) / 2, W / 2 - 14, 250), from: [0, a, W, b] };
    }
  };

  const scatter = () => {
    const gap = 2 / ACROSS, rise = gap * Math.sqrt(0.75), [x0, y0, x1, y1] = place.from;
    let n = 0;
    // The same crowd on a small screen would be a wall of ink.
    const thin = clamp(((x1 - x0) * (y1 - y0)) / 520000, 0.12, 1);
    for (let row = 0, y = -1 + rise / 2; y < 1; row++, y += rise)
      for (let x = -1 + (row % 2 ? gap : gap / 2); x < 1; x += gap) {
        if (Math.hypot(x, y) > 0.985) continue;
        const weight = (dots.charCodeAt(n++) - 48) / 40, big = n % 9 === 0 && Math.random() < thin * 1.6;
        crowd.push({
          hx: x, hy: y, hr: weight * gap * 0.56,
          x: mix(x0, x1, Math.random()), y: mix(y0, y1, Math.random()), vx: 0, vy: 0,
          r0: big ? (6 + Math.random() * 17) * mix(0.72, 1, thin) : Math.random() * mix(1.3, 2.4, thin),
          late: Math.random() * 0.32,
        });
      }
  };

  // Where the photo is, and which part of it the circle shows.
  const frame = () => {
    const p = photo.getBoundingClientRect(), k = p.width / 960, up = (1200 * k - p.height) * 0.22;
    return { x: p.left + FACE.x * k, y: p.top + FACE.y * k - up, r: FACE.r * k, k, left: p.left, top: p.top - up, cx: p.left + p.width / 2, cy: p.top + p.height / 2, half: p.width / 2 };
  };

  const move = (dt) => {
    const reach = place.r * 0.34;
    for (const d of crowd) {
      const go = clamp((t - d.late) / 0.62), pull = 4 + go * go * 74;
      const gx = place.x + d.hx * place.r, gy = place.y + d.hy * place.r;
      let ax = (gx - d.x) * pull * go, ay = (gy - d.y) * pull * go;
      // Before they settle they circle the place they are heading for.
      const swirl = (1 - go) * 2.4;
      ax += -(d.y - place.y) * swirl * 2;
      ay += (d.x - place.x) * swirl * 2;
      if (mouse) {
        const dx = d.x - mouse.x, dy = d.y - mouse.y, far = Math.hypot(dx, dy) || 1;
        if (far < reach) {
          const shove = (1 - far / reach) * (press ? 26000 : 11000);
          ax += (dx / far) * shove;
          ay += (dy / far) * shove;
        }
      }
      const drag = Math.exp(-dt * (3 + go * 10));
      d.vx = (d.vx + ax * dt) * drag;
      d.vy = (d.vy + ay * dt) * drag;
      d.x += d.vx * dt;
      d.y = Math.max(place.from[1], d.y + d.vy * dt);
      // They never run over the name.
      if (wide && d.x < place.from[0]) d.vx += (place.from[0] - d.x) * 40 * dt;
    }
  };

  const ink = '#14181F';
  const drawCrowd = (map, grow = 1) => {
    ctx.fillStyle = ink;
    ctx.beginPath();
    for (const d of crowd) {
      const go = clamp((t - d.late * 0.7) / 0.85), r = mix(d.r0, d.hr * place.r, go * go * (3 - 2 * go)) * grow;
      if (r < 0.25) continue;
      const [x, y] = map ? map(d) : [d.x, d.y];
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, 6.2832);
    }
    ctx.fill();
  };

  const spot = () => {
    const i = letter.firstElementChild.getBoundingClientRect(), size = parseFloat(getComputedStyle(letter).fontSize);
    return { x: i.left + i.width / 2, y: i.top + size * 0.293, r: size * 0.076 };
  };

  const finish = () => {
    letter.classList.remove('gone');
    root.classList.remove('arriving');
    canvas.remove();
    skip.remove();
    for (const [type, fn] of listeners) removeEventListener(type, fn, true);
    opening.over = true;
    done();
  };

  const step = (now) => {
    const dt = Math.min(0.034, (now - last) / 1000 || 0.016);
    last = now;
    t += dt * hurry;
    since += dt * hurry;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    // The page may scroll underneath.
    if (phase === 'gather') {
      for (let i = 0; i < Math.min(4, hurry); i++) move(dt);
      drawCrowd();
      // Holding on to the dots keeps them here a little longer.
      if (press?.moved && hurry === 1) held += dt;
      if (since > GATHER + HOLD && (!press?.moved || held > 6)) [phase, since] = ['shrink', 0];
    } else if (phase === 'shrink') {
      const e = inOut(clamp(since / SHRINK)), f = frame();
      const x = mix(place.x, f.x, e), y = mix(place.y, f.y, e) - Math.sin(e * Math.PI) * 30, r = mix(place.r, f.r, e), s = r / place.r;
      // The dots hand over to the real photo while it is still big enough to see.
      const real = clamp((e - 0.12) / 0.5);
      if (real < 1) {
        ctx.globalAlpha = 1 - real;
        drawCrowd((d) => [x + (d.x - place.x) * s, y + (d.y - place.y) * s], s);
      }
      const k = r / FACE.r, wide = mix(FACE.r, f.half / f.k, e), cx = x + mix(0, (f.cx - f.x) / f.k, e) * k, cy = y + mix(0, (f.cy - f.y) / f.k, e) * k;
      ctx.globalAlpha = real;
      ctx.beginPath();
      ctx.arc(cx, cy, wide * k, 0, 6.2832);
      ctx.clip();
      if (photo.complete && photo.naturalWidth) ctx.drawImage(photo, x - FACE.x * k, y - FACE.y * k, 960 * k, 1200 * k);
      if (since >= SHRINK) {
        root.classList.remove('arriving');
        [phase, since] = ['hop', 0];
      }
    } else {
      const f = frame(), to = spot(), h = clamp((since - REST) / HOP), e = h * h * (3 - 2 * h);
      const from = { x: f.cx + f.half * 0.72, y: f.cy + f.half * 0.6 };
      const peek = clamp(since / REST), x = mix(from.x, to.x, e), y = mix(from.y, to.y, e) - Math.sin(h * Math.PI) * Math.max(70, to.r * 5);
      const land = clamp((since - REST - HOP) / 0.12), squash = Math.sin(land * Math.PI) * 0.35;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(x, y + to.r * squash, to.r * peek * (1 + squash), to.r * peek * (1 - squash), 0, 0, 6.2832);
      ctx.fill();
      if (land >= 1) {
        ctx.restore();
        return finish();
      }
    }
    ctx.restore();
    requestAnimationFrame(step);
  };

  const rush = () => (hurry = 9);
  const listeners = [
    ['pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      mouse = { x: e.clientX, y: e.clientY };
      if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) press.moved = true;
    }],
    ['pointerdown', (e) => {
      if (e.pointerType === 'mouse' && Math.hypot(e.clientX - place.x, e.clientY - place.y) < place.r * 1.2) {
        e.preventDefault();
        press = { x: e.clientX, y: e.clientY };
      }
    }],
    ['pointerup', (e) => {
      // Dragging the dots is playing. Anything else means "get on with it", and the click still does its job.
      if (e.pointerType === 'mouse' && press?.moved) since = Math.max(since, GATHER);
      else rush();
      press = null;
    }],
    ['keydown', rush],
    ['wheel', rush],
    ['scroll', rush],
    ['resize', rush],
  ];

  Promise.allSettled([document.fonts.load('700 40px Figtree'), photo.decode?.()]).then(() => {
    measure();
    if (place.r < 60) return finish();
    scatter();
    document.body.append(canvas, skip);
    for (const [type, fn] of listeners) addEventListener(type, fn, true);
    last = performance.now();
    requestAnimationFrame(step);
  });
}
