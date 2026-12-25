// The opening. Loose dots gather into a face, and the face becomes the photo on the cover of the book.
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const spring = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const GATHER = 1.65, PHOTO = 0.42;

/** Call `step` once a frame. It answers true when the photo is in place and the dots are gone. `stop` clears it all away at once. */
export const gather = ({ stage, sticker, words, small, W, H }) => {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), scale = Math.min(2, devicePixelRatio || 1);
  canvas.className = 'crowd';
  canvas.width = W * scale;
  canvas.height = H * scale;
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.scale(scale, scale);
  stage.append(canvas);
  const r = sticker.getBoundingClientRect(), t = words.getBoundingClientRect();
  const place = { x: r.left + r.width / 2, y: r.top + r.height / 2, rx: r.width / 2, ry: r.height / 2 };
  const from = small ? [0, 0, W, t.top - 6] : [t.right + 10, 0, W, H], big = small ? 1.16 : 1.24;
  const { dots, ACROSS } = window.crowd, gap = 2 / ACROSS, rise = gap * Math.sqrt(0.75), thin = clamp(((from[2] - from[0]) * (from[3] - from[1])) / 520000, 0.12, 1), list = [];
  let n = 0, age = 0, mouse = null;
  for (let row = 0, y = -1 + rise / 2; y < 1; row++, y += rise)
    for (let x = -1 + (row % 2 ? gap : gap / 2); x < 1; x += gap) {
      if (Math.hypot(x, y) > 0.985) continue;
      const weight = (dots.charCodeAt(n++) - 48) / 40, large = n % 9 === 0 && Math.random() < thin * 1.6;
      list.push({ hx: x, hy: y, hr: weight * gap * 0.56, x: mix(from[0], from[2], Math.random()), y: mix(from[1], from[3], Math.random()), vx: 0, vy: 0, late: Math.random() * 0.32, r0: large ? (6 + Math.random() * 17) * mix(0.72, 1, thin) : Math.random() * mix(1.3, 2.4, thin) });
    }
  const nudge = (e) => e.pointerType === 'mouse' && (mouse = { x: e.clientX, y: e.clientY });
  addEventListener('pointermove', nudge);

  const stop = () => {
    canvas.remove();
    removeEventListener('pointermove', nudge);
    sticker.style.opacity = sticker.style.transform = '';
    return true;
  };
  const step = (dt) => {
    age += dt;
    const gathering = age < GATHER, since = clamp((age - GATHER) / PHOTO), grown = gathering ? big : mix(big, 1, spring(since)), rx = place.rx * grown, ry = place.ry * grown;
    if (since >= 1) return stop();
    if (gathering)
      for (const p of list) {
        const go = clamp((age - p.late) / 0.62), hold = 4 + go * go * 74, swirl = (1 - go) * 4.8;
        let ax = (place.x + p.hx * rx - p.x) * hold * go - (p.y - place.y) * swirl, ay = (place.y + p.hy * ry - p.y) * hold * go + (p.x - place.x) * swirl;
        if (mouse) {
          const dx = p.x - mouse.x, dy = p.y - mouse.y, far = Math.hypot(dx, dy) || 1, reach = rx * 0.36;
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
    const gone = gathering ? 0 : clamp(since / 0.8);
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = 1 - gone;
    ctx.fillStyle = '#15161C';
    ctx.beginPath();
    for (const p of list) {
      const size = mix(p.r0, p.hr * rx, smooth(clamp((age - p.late * 0.7) / 0.85)));
      if (size < 0.25) continue;
      const x = place.x + ((p.x - place.x) * grown) / big, y = place.y + ((p.y - place.y) * grown) / big;
      ctx.moveTo(x + size, y);
      ctx.arc(x, y, size, 0, 6.2832);
    }
    ctx.fill();
    sticker.style.opacity = gone;
    sticker.style.transform = `scale(${grown.toFixed(3)})`;
    return false;
  };
  return { step, stop };
};
