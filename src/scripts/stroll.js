// On the project pages the dot walks along the bottom as you read, still wearing what you picked.
const dot = document.querySelector('.stroll svg'), legs = dot.querySelector('.legs');
let who = null, waiting = false, before = 0;
try {
  who = sessionStorage.getItem('outfit');
} catch {}
if (who === 'hiring' || who === 'looking') dot.querySelector('use').setAttribute('href', `#${who}`);
const walk = () => {
  waiting = false;
  const far = Math.min(1, Math.max(0, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight))), x = far * (dot.parentElement.clientWidth - dot.clientWidth), step = Math.sin(x / 7) * 5;
  dot.style.transform = `translateX(${x}px)${x < before - 0.5 ? ' scaleX(-1)' : ''}`;
  legs.setAttribute('d', `M-2.4 8Q${-3 - step / 2} 14 ${-3.6 - step} 20.6h2.6M2.4 8Q${3 + step / 2} 14 ${3.6 + step} 20.6h2.6`);
  before = x;
};
if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
  addEventListener('scroll', () => waiting || ((waiting = true), requestAnimationFrame(walk)), { passive: true });
walk();
