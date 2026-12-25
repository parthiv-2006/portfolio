// Where would you draw the line? The 45 test clauses stand in stacks, one for each risk score, and the scissors say which score a flag starts at.
export const drawLine = ({ $, $$, page, clauses, wake, kick }) => {
  const stacks = $$('.pile', page.el), cutters = [$('.cutter', page.el), $('.snips', page.el)], slide = $('input', page.say), told = $('.told', page.say), why = $('.why', page.say);
  const reasons = JSON.parse(why.dataset.why), problems = clauses.filter((c) => c.problem), fair = clauses.filter((c) => !c.problem);
  const left = stacks.map((el) => parseFloat(el.style.left)), wide = left[1] - left[0];
  let cut = Number(slide.value), held = null;
  const x = () => left[cut - 1] - (wide - parseFloat(stacks[0].style.width)) / 2;

  const say = () => {
    const missed = problems.filter((c) => c.score < cut), wrong = fair.filter((c) => c.score >= cut);
    const alarms = wrong.length ? `${wrong.length} false alarm${wrong.length > 1 ? 's' : ''}` : 'no false alarms';
    const names = missed.length && missed.length < 5 ? ` It misses ${missed.map((c) => `“${c.name}”`).join(', ').replace(/, (?=[^,]*$)/, ' and ')}.` : '';
    told.textContent = `Flag ${cut === 10 ? 'only the 10s' : `everything from ${cut} up`}: ${problems.length - missed.length} of ${problems.length} problems caught, ${alarms}.${names}`;
    why.textContent = reasons[cut] ?? '';
    slide.setAttribute('aria-valuetext', `${cut} and up`);
  };
  const set = (next) => {
    next = Math.min(10, Math.max(1, next));
    if (next === cut) return;
    cut = next;
    slide.value = cut;
    draw();
    kick(x(), 50);
    wake();
  };
  const draw = () => {
    for (const el of cutters) el.style.left = `${x()}em`;
    stacks.forEach((el, i) => el.classList.toggle('in', i + 1 >= cut));
    say();
  };

  // The paper is tilted, so the nearest gap is found from where the stacks are on the screen.
  const gaps = () => stacks.map((el) => el.getBoundingClientRect().left);
  const nearest = (at) => {
    const edges = gaps();
    return 1 + edges.reduce((best, edge, i) => (Math.abs(edge - at) < Math.abs(edges[best] - at) ? i : best), 0);
  };
  const grip = (hold) => {
    held = hold;
    for (const el of cutters) el.classList.toggle('held', !!hold);
  };
  for (const el of cutters) {
    el.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      // The scissors stay the same distance from the finger, so picking them up doesn't move them.
      grip({ x: e.clientX, y: e.clientY, off: e.clientX - gaps()[cut - 1] });
      try { el.setPointerCapture(e.pointerId); } catch {}
    });
    el.addEventListener('pointermove', (e) => {
      if (!held) return;
      // Nothing moves until it's clearly sideways. Up and down is scrolling.
      const far = Math.abs(e.clientX - held.x);
      if (!held.going && (far < 6 || far < Math.abs(e.clientY - held.y))) return;
      held.going = true;
      set(nearest(e.clientX - held.off));
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, () => grip(null));
  }
  // Tapping a stack brings the scissors to it.
  stacks.forEach((el, i) => el.addEventListener('click', () => set(i + 1)));
  slide.addEventListener('input', () => set(Number(slide.value)));
  draw();

  return { x, leave: () => grip(null) };
};
