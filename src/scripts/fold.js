// Two hours of planning on one long strip of paper, and three folds make it short.
// Only the start and the end have a time on them, because those are the two that are known.
const FOLDS = 3;

export const foldUp = ({ $, page, wall, done, jump }) => {
  const strip = $('.strip', wall), flap = $('.turnover', strip), hint = $('span', flap), button = $('[data-fold]', page.say);
  const first = hint.textContent;
  let n = 0, busy = false, more = false;
  const draw = () => {
    strip.style.width = `calc(var(--wide) / ${2 ** n})`;
    strip.classList.toggle('folded-over', n > 0);
    strip.classList.toggle('done', n === FOLDS);
    hint.textContent = n ? 'Again' : first;
    button.textContent = n === FOLDS ? 'Under 20 minutes. Unfold it' : n ? 'Fold it again' : 'Fold up the two hours';
  };
  const fold = async () => {
    // A quick second tap waits for the first fold.
    if (busy) return (more = true);
    if (n === FOLDS) return (n = 0), draw();
    busy = true;
    strip.classList.add('busy');
    jump();
    // The far half turns over onto the near one and shows its red side, and the strip slides back to the middle.
    const how = { duration: 400, easing: 'cubic-bezier(.5,.05,.3,1)', fill: 'forwards' }, moves = [
      flap.animate([{ transform: 'none' }, { transform: 'scaleX(-1)' }], how),
      flap.animate([{ background: n ? 'var(--red)' : 'var(--blue)' }, { background: 'var(--red)' }], { ...how, easing: 'steps(2,jump-none)' }),
      strip.animate([{ transform: 'none' }, { transform: 'translateX(25%)' }], how),
    ];
    await Promise.allSettled(moves.map((m) => m.finished));
    n++;
    draw();
    for (const m of moves) m.cancel();
    strip.classList.remove('busy');
    busy = false;
    const next = more;
    more = false;
    if (n === FOLDS) done();
    else if (next) fold();
  };
  for (const el of [strip, button]) el.addEventListener('click', fold);
  button.addEventListener('focus', () => strip.classList.toggle('focus', button.matches(':focus-visible')));
  button.addEventListener('blur', () => strip.classList.remove('focus'));
  draw();

  return { leave: () => (more = false) };
};
