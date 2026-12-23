// The bar at the top: a dot hops to the section you're in, and a small magnifying glass follows the mouse.
const nav = document.querySelector('.bar-links');
const links = [...nav.querySelectorAll('a')];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- the dot
const dot = document.createElement('span');
dot.className = 'here';
nav.append(dot);
const places = links
  .filter((link) => !link.classList.contains('name'))
  .map((link) => ({ link, section: link.hash && link.pathname === location.pathname && document.querySelector(link.hash) }))
  .filter(({ section }) => section);
const dock = document.querySelector('.dock'), dark = document.querySelector('.exp');
let before = scrollY;
const title = document.querySelector('.intro h1');
let current = null;
const mark = () => {
  const line = innerHeight * 0.45;
  const atEnd = scrollY + innerHeight > document.documentElement.scrollHeight - 80;
  const passed = places.filter(({ section }) => section.getBoundingClientRect().top < line);
  const next = atEnd ? places.at(-1) : passed.at(-1);
  if (title) nav.classList.toggle('named', title.getBoundingClientRect().bottom < 60);
  if (dark) {
    const { top, bottom } = dark.getBoundingClientRect();
    nav.classList.toggle('light', top < 38 && bottom > 38);
  }
  // On phones it steps aside on the way down and comes back on the way up.
  if (Math.abs(scrollY - before) > 6) {
    dock.classList.toggle('away', scrollY > before && scrollY > 200);
    before = scrollY;
  }
  if ((next?.link ?? null) === current) return;
  current?.removeAttribute('aria-current');
  const jump = current && next && !calm;
  current = next?.link ?? null;
  current?.setAttribute('aria-current', 'location');
  settle();
  if (jump) dot.animate([{ marginTop: 0 }, { marginTop: '-15px', easing: 'ease-in' }, { marginTop: 0 }], { duration: 420, easing: 'ease-out' });
};
const settle = () => {
  dot.classList.toggle('on', !!current);
  if (current) dot.style.transform = `translate(${current.offsetLeft + current.offsetWidth / 2}px,${current.offsetTop + current.offsetHeight - nav.offsetHeight}px)`;
};
let waiting = false;
addEventListener('scroll', () => {
  if (waiting) return;
  waiting = true;
  requestAnimationFrame(() => {
    waiting = false;
    mark();
  });
}, { passive: true });
// The bar widens when the name joins it, which moves the links along.
new ResizeObserver(settle).observe(nav);
mark();

// ---- the magnifying glass
if (!calm && matchMedia('(hover: hover)').matches) {
  const ZOOM = 1.55, HALF = 33;
  const glass = document.createElement('span');
  const twin = nav.cloneNode(true);
  glass.className = 'nav-glass';
  glass.setAttribute('aria-hidden', 'true');
  glass.inert = true;
  twin.removeAttribute('aria-label');
  twin.querySelector('.here')?.remove();
  glass.append(twin);
  nav.after(glass);
  const goal = { x: 0, y: 0 }, spot = { x: 0, y: 0 };
  let frame = 0;
  const follow = () => {
    frame = 0;
    spot.x += (goal.x - spot.x) * 0.35;
    spot.y += (goal.y - spot.y) * 0.35;
    glass.style.translate = `${spot.x - HALF}px ${spot.y - HALF}px`;
    twin.style.transform = `translate(${HALF - spot.x * ZOOM}px,${HALF - spot.y * ZOOM}px) scale(${ZOOM})`;
    if (Math.abs(goal.x - spot.x) + Math.abs(goal.y - spot.y) > 0.2) frame ||= requestAnimationFrame(follow);
  };
  let mouse = null;
  const aim = () => {
    const { clientX, clientY } = mouse, box = nav.getBoundingClientRect();
    goal.x = clientX - box.left;
    goal.y = box.height / 2 + (clientY - box.top - box.height / 2) * 0.35;
    twin.className = 'bar-links' + (nav.classList.contains('named') ? ' named' : '');
    twin.style.width = `${box.width}px`;
    if (!glass.classList.contains('on')) {
      Object.assign(spot, goal);
      glass.classList.add('on');
    }
    frame ||= requestAnimationFrame(follow);
  };
  nav.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    mouse = event;
    aim();
  });
  nav.addEventListener('pointerleave', () => {
    mouse = null;
    glass.classList.remove('on');
  });
  // The bar can change width under a mouse that isn't moving.
  new ResizeObserver(() => mouse && aim()).observe(nav);
}
