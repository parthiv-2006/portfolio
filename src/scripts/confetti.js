// A handful of cut paper, thrown once. The canvas is gone when the last piece has fallen.
const colours = ['#F6BFCB', '#1D3FC0', '#FFFDF8', '#0D5A4C', '#15161C'];

export const toss = (x, y, count) => {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), scale = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, force = count > 60 ? 1.7 : 1;
  canvas.className = 'crowd';
  canvas.width = W * scale;
  canvas.height = H * scale;
  canvas.style.cssText = `position:fixed;z-index:20;width:${W}px;height:${H}px`;
  ctx.scale(scale, scale);
  document.body.append(canvas);
  const bits = Array.from({ length: count }, (_, i) => {
    const way = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, fast = (180 + Math.random() * 380) * force;
    return { x, y, vx: Math.cos(way) * fast, vy: Math.sin(way) * fast, size: 4 + Math.random() * 6, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 14, round: i % 3 === 0, colour: colours[i % colours.length] };
  });
  let last = performance.now(), age = 0;
  const step = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    age += dt;
    ctx.clearRect(0, 0, W, H);
    let left = 0;
    for (const b of bits) {
      b.vx *= Math.exp(-dt * 1.3);
      b.vy = b.vy * Math.exp(-dt * 1.3) + 900 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += b.spin * dt;
      if (b.y > H + 20) continue;
      left++;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.turn);
      ctx.fillStyle = b.colour;
      ctx.beginPath();
      b.round ? ctx.arc(0, 0, b.size * 0.6, 0, 7) : ctx.rect(-b.size / 2, (-b.size * Math.abs(Math.cos(b.turn))) / 2, b.size, b.size * Math.abs(Math.cos(b.turn)) + 1);
      ctx.fill();
      ctx.restore();
    }
    if (left && age < 5) requestAnimationFrame(step);
    else canvas.remove();
  };
  requestAnimationFrame(step);
};
