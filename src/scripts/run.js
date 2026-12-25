// The dot runs, the scissors come, and a tap jumps them. Nothing moves until someone presses start.
const DOT = 20;

export const runner = ({ $, $$, page, view, wake, stumble, best }) => {
  const blades = $$('.hazards svg', page.el), score = $('.score', page.el), told = $('.told', page.say), start = $('.dash', page.say), ask = told.textContent;
  let on = false, at = [], speed = 0, gone = 0;

  const place = () => blades.forEach((el, i) => (el.style.transform = `translateX(${(at[i] ?? 200).toFixed(1)}em)`));
  const count = () => Math.floor(gone / 6);
  // There's always room to land between two pairs.
  const next = (after) => after + speed * 0.72 + 20 + Math.random() * 34;
  const begin = () => {
    on = true;
    speed = 52;
    gone = 0;
    at = [];
    for (let i = 0; i < blades.length; i++) at.push(i ? next(at[i - 1]) : 112);
    start.textContent = 'Jump';
    told.textContent = ask;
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
  start.addEventListener('click', () => on || begin());

  return {
    on: () => on,
    speed: () => (on ? speed : 0),
    x: DOT,
    // Answers true while there's something to animate.
    tick: (dt, dot) => {
      if (!on) return false;
      speed = Math.min(104, 52 + gone * 0.055);
      gone += speed * dt;
      at = at.map((x) => x - speed * dt);
      at.forEach((x, i) => x < -14 && (at[i] = next(Math.max(...at))));
      place();
      score.textContent = count();
      // The first few pairs are forgiving.
      const tall = view().small ? 13.5 : 10, near = (tall * 0.3 + dot.wide * 0.6) * Math.min(1, 0.65 + gone * 0.0007);
      if (at.some((x) => Math.abs(x - dot.x) < near && dot.h < tall * 0.56)) {
        const n = count(), before = best.get();
        if (n > before) best.set(n);
        stop(n > before && before ? `Snip. ${n} stitches, your best yet.` : `Snip. You lasted ${n} ${n === 1 ? 'stitch' : 'stitches'}.${before > n ? ` Your best is ${before}.` : ''}`);
        stumble();
      }
      return true;
    },
    leave: () => {
      if (on) stop(ask);
      at = [];
      place();
    },
  };
};
