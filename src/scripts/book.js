// Opens the cover and turns the page. Two numbers do everything: how far the cover is up, and how far page one is up.
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const book = $('.book'), scroller = $('.scroller'), cover = $('.outside'), OPEN = 97;
const says = Object.fromEntries($$('[data-say]').map((el) => [el.dataset.say, el]));

const now = { open: calm ? 1 : 0, turn: 0 }, speed = { open: 0, turn: 0 };
let goal = calm ? 1 : 0, drag = null, picked = null, frame = 0, last = 0, page = -1, lift = 0;

const draw = () => {
  const { open, turn } = now, small = innerWidth < 1024, o = smooth(clamp(open)), t = smooth(clamp(turn));
  const c = clamp(open, 0, 1.06) * OPEN + lift, f = clamp(turn, 0, 1.02) * (OPEN - 2);
  const H = innerHeight;
  book.style.setProperty('--c', `${c}deg`);
  book.style.setProperty('--f', `${f}deg`);
  book.style.setProperty('--rise', Math.max(0, Math.sin(((c - f) * Math.PI) / 180)));
  // From looking straight down at the cover to sitting at the table. The lease is read from a little higher up.
  book.style.setProperty('--tilt', `${mix(mix(small ? 6 : 14, small ? 56 : 56, o), small ? 44 : 48, t)}deg`);
  book.style.setProperty('--y', `${mix(mix(-0.03 * H, (small ? 0.12 : 0.155) * H, o), (small ? 0.09 : 0.11) * H, t)}px`);
  book.style.setProperty('--z', `${mix(small ? -60 : -260, small ? 0 : 60, o)}px`);
  book.classList.toggle('shut', c < 1.5);
  book.classList.toggle('leaving', turn > 0.01);
  book.classList.toggle('turned', turn > 0.985);
  const next = turn > 0.5 ? 2 : open > 0.4 ? 1 : 0;
  if (next !== page) {
    page = next;
    pick(null);
  }
};

const pick = (el, html) => {
  picked?.classList.remove('on');
  picked = el;
  el?.classList.add('on');
  says.pick.hidden = !el;
  says.pick.innerHTML = html ? `<button class="shut-it">Close</button>${html}` : '';
  for (const n of [0, 1, 2]) says[n].hidden = !!el || page !== n;
};

const step = (time) => {
  frame = 0;
  const dt = clamp((time - last) / 1000, 0.001, 0.033);
  last = time;
  const room = scroller.offsetHeight - innerHeight, turn = scrollY / room > 0.4 ? 1 : 0;
  // Scrolling opens it too. A page is always fully one side or the other, never left standing half turned.
  if (scrollY > 24) goal = 1;
  let busy = false;
  for (const [key, to, stiff, loose] of [['open', drag ? drag.at : goal, drag ? 260 : 26, drag ? 28 : 7.4], ['turn', turn, 34, 10.5]]) {
    if (calm) now[key] = to;
    else {
      speed[key] += ((to - now[key]) * stiff - speed[key] * loose) * dt;
      now[key] += speed[key] * dt;
      if (Math.abs(to - now[key]) > 0.0004 || Math.abs(speed[key]) > 0.002) busy = true;
      else now[key] = to;
    }
  }
  // The corner of the closed book lifts once, to show it can be opened.
  const since = (time - born) / 1000;
  lift = !goal && !drag && !calm ? Math.sin(clamp((since - 0.25) / 0.75) * Math.PI) * 9 : lift * Math.exp(-dt * 9);
  if (!goal && since < 1.2) busy = true;
  draw();
  if (busy) wake();
};
const wake = () => {
  if (frame) return;
  if (performance.now() - last > 100) last = performance.now() - 16;
  frame = requestAnimationFrame(step);
};
const open = () => {
  goal = 1;
  wake();
};

// Pull the cover up, or just press it.
cover.addEventListener('pointerdown', (e) => {
  if (goal) return;
  cover.setPointerCapture(e.pointerId);
  drag = { y: e.clientY, at: now.open, moved: false };
});
cover.addEventListener('pointermove', (e) => {
  if (!drag) return;
  drag.moved ||= Math.abs(e.clientY - drag.y) > 6;
  drag.at = clamp((drag.y - e.clientY) / (innerHeight * 0.55), 0, 1);
  wake();
});
for (const type of ['pointerup', 'pointercancel'])
  cover.addEventListener(type, () => {
    if (!drag) return;
    if (!drag.moved || drag.at > 0.12 || type === 'pointercancel') goal = 1;
    drag = null;
    wake();
  });
says.pick.addEventListener('click', (e) => {
  if (!e.target.closest('.shut-it')) return;
  const back = picked;
  pick(null);
  back?.focus({ preventScroll: true });
});
addEventListener('keydown', open, { once: true });
addEventListener('scroll', wake, { passive: true });
addEventListener('resize', wake);
$('.turn').addEventListener('click', () => scrollTo({ top: scroller.offsetHeight - innerHeight }));

const roles = JSON.parse($('#roles').textContent), clauses = JSON.parse($('#clauses').textContent);
for (const el of $$('button.ridge'))
  el.addEventListener('click', () => {
    if (picked === el) return pick(null);
    const r = roles[el.dataset.role];
    pick(el, `<p><b>${r.org}</b></p><p>${r.role}. ${r.dates}.</p><p>${r.detail}</p>`);
  });
for (const el of $$('.tab'))
  el.addEventListener('click', () => {
    if (picked === el) return pick(null);
    const c = clauses.find(({ id }) => id === Number(el.dataset.id));
    pick(el, `<p class="q">${c.mark ? c.text.replace(c.mark, `<mark>${c.mark}</mark>`) : c.text}</p><p><strong>Risk ${c.score} out of 10.</strong> ${c.note}</p>`);
  });
// A label that would run off the right side of the book hangs the other way.
for (const el of $$('button.ridge')) if (el.offsetLeft + el.lastElementChild.offsetWidth > book.offsetWidth * 0.98) el.classList.add('flip');

const born = performance.now();
draw();
document.documentElement.classList.remove('closed');
wake();
// Left alone, it opens itself.
if (!calm) setTimeout(() => drag || open(), 1500);
