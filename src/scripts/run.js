// A giant pair of scissors comes after the dot. Pins and things trip it, which lets the scissors catch up, and buttons hold them off.
// Nothing moves until someone presses start, and it all stops when they're caught.
const DOT = 36, REST = 17;
// How wide and tall each thing is, and how many stitches in before it turns up.
const KINDS = [
  { id: 'pins', wide: 6, tall: 5.4, from: 0 },
  { id: 'cushion', wide: 9.4, tall: 6, from: 22 },
  { id: 'reel', wide: 8, tall: 12, from: 55 },
];
// The cloth changes every hundred stitches.
const CLOTH = ['', 'dots', 'stripes', 'checks'];

export const runner = ({ $, $$, page, view, wake, stumble, trip, best }) => {
  const things = $$('.hazards .snag', page.el).map((el) => ({ el, use: $('use', el), x: 200 })), buttons = $$('.hazards .btn', page.el).map((el) => ({ el, x: 200, h: 0 }));
  const shears = $('.shears', page.el), blade = $('.blade', shears), far = $$('.far', page.el), seam = $('.seam', page.el), cloths = $$('.cloth', page.el);
  const score = $('.score', page.el), told = $('.told', page.say), start = $('.dash', page.say), ask = told.textContent;
  let on = false, over = 0, speed = 0, gone = 0, got = 0, tip = -40, chase = -40, safe = 0, slow = 1, bite = 0, bolt = 0;

  const move = (el, x, y = 0) => (el.style.transform = `translate(${x.toFixed(2)}em,${y.toFixed(2)}em)`);
  const stitches = () => Math.floor(gone / 6), total = () => stitches() + got * 5;
  const farthest = () => Math.max(100, ...things.map((t) => t.x));
  const place = () => {
    for (const t of things) move(t.el, t.x);
    for (const b of buttons) move(b.el, b.x, -b.h);
    // The two reels at the back go by more slowly than the cloth they're standing on.
    far.forEach((el, i) => move(el.firstElementChild, ((((i ? 74 : 8) - gone * (i ? 0.45 : 0.6) + 20) % 130) + 130) % 130 - 20));
    move(seam, -(gone % 8));
    move(shears, tip);
    blade.setAttribute('transform', `rotate(${(-5 - 19 * Math.abs(Math.sin(bite))).toFixed(1)} 4 26)`);
    // A new piece of cloth comes in from the right, on top of the last one.
    const n = Math.floor(stitches() / 100), into = Math.min(1, (gone / 6 - n * 100) / 14);
    cloths.forEach((el, i) => {
      const mine = n - ((n - i) % 2 + 2) % 2, under = mine === n ? n && into : 1;
      el.className = `cloth ${CLOTH[Math.max(0, mine) % 4]}`;
      el.style.zIndex = mine === n ? 1 : 0;
      el.style.transform = `translateX(${mine < 1 ? 100 : (100 - under * 100).toFixed(2)}%)`;
    });
  };
  // Something new to jump, far enough away that there's room to land. Sometimes there are buttons over it.
  const fresh = (t, x = farthest() + speed * 0.74 + 22 + Math.random() * 30) => {
    const pick = KINDS.filter((k) => k.from <= stitches()), kind = pick[Math.floor(Math.random() * pick.length)];
    t.x = x;
    t.kind = kind;
    t.use.setAttribute('href', `#${kind.id}`);
    t.el.classList.remove('hit');
    if (Math.random() < 0.6) {
      const spare = buttons.filter((b) => b.x < -10).slice(0, 3), arc = Math.random() < 0.65, big = view().small ? 1.3 : 1;
      spare.forEach((b, i) => {
        b.x = t.x + (arc ? (i - 1) * 7 : -speed * 0.36 - 11 + i * 6);
        b.h = (arc ? kind.tall + (i === 1 ? 7 : 4) : 5) * big;
        b.el.classList.remove('hit');
      });
    }
  };
  const begin = () => {
    on = true;
    over = 0;
    [speed, gone, got, bolt, safe, slow, bite] = [52, 0, 0, 0, 0, 1, 0];
    tip = -10;
    chase = REST;
    for (const x of [...things, ...buttons]) x.x = -200;
    things.forEach((t, i) => fresh(t, i ? undefined : 112));
    start.textContent = 'Jump';
    told.textContent = ask;
    score.textContent = 0;
    page.el.classList.add('running');
    place();
    wake();
  };
  const stop = (words) => {
    on = false;
    page.el.classList.remove('running');
    start.textContent = 'Run again';
    told.textContent = words;
  };
  const caught = () => {
    const n = total(), before = best.get();
    if (n > before) best.set(n);
    stop(`Snip. You got ${n}, with ${got} ${got === 1 ? 'button' : 'buttons'}.${n > before && before ? ' That’s your best so far.' : before > n ? ` Your best is ${before}.` : ''}`);
    over = 1;
    bite = 0;
    stumble();
  };
  // Someone still tapping to jump when they're caught gets to read their score first.
  start.addEventListener('click', () => on || over > 0.4 || begin());

  return {
    on: () => on,
    // Just caught, with the score still to be read.
    ending: () => over > 0.4,
    speed: () => (on ? speed * slow : 0),
    x: DOT,
    // The part of the thread that's been cut: everything behind the scissors, then a gap where they caught the dot.
    cut: () => (on ? [-1, tip - 1] : over > 0.25 ? [DOT - 6, DOT - 1] : null),
    // Answers true while there's something to animate.
    tick: (dt, dot) => {
      if (over > 0) {
        // They back off, and the thread mends itself.
        over = Math.max(0, over - dt / 1.6);
        if (over < 0.7) tip = Math.max(-40, tip - 90 * dt);
        place();
        return true;
      }
      if (!on) return false;
      const { small } = view(), big = small ? 1.35 : 1;
      slow = Math.min(1, slow + dt * 1.1);
      safe = Math.max(0, safe - dt);
      speed = Math.min(94, 52 + gone * 0.045);
      const by = speed * slow * dt;
      gone += by;
      bite += dt * (5 + speed * 0.05);
      for (const t of things) {
        t.x -= by;
        if (t.x < -16) fresh(t);
        else if (!safe && !t.el.classList.contains('hit') && Math.abs(t.x - dot.x) < (t.kind.wide * 0.34 * big + dot.wide * 0.3) && dot.h < t.kind.tall * big * 0.74) {
          t.el.classList.add('hit');
          chase += 7;
          slow = 0.45;
          safe = 0.75;
          trip();
        }
      }
      for (const b of buttons) {
        if (b.x > -16) b.x -= by;
        if (b.x > -16 && !b.el.classList.contains('hit') && Math.abs(b.x - dot.x) < 3.4 * big + dot.wide * 0.3 && Math.abs(b.h - dot.h - dot.wide * 0.9) < 3 * big + dot.wide * 0.5) {
          b.el.classList.add('hit');
          got++;
          bolt = 1;
          chase -= 1.2;
        }
      }
      // They're always a little closer the further you get.
      const rest = REST + Math.min(6, gone / 420);
      chase = Math.max(rest, chase - dt * 0.7);
      tip += (chase - tip) * Math.min(1, dt * 5);
      bolt = Math.max(0, bolt - dt * 5);
      score.textContent = total();
      score.style.scale = 1 + bolt * 0.12;
      place();
      if (tip > DOT - dot.wide * 0.5 - 1.5) caught();
      return true;
    },
    leave: () => {
      if (on) stop(ask);
      over = 0;
      tip = -40;
      gone = 0;
      for (const t of things) t.x = 200;
      for (const b of buttons) b.x = -200;
      place();
    },
  };
};
