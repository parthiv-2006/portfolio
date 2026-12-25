// A job's file. The folder comes up out of the drawer, its cover swings open, and the paper inside slides up.
// Closing runs the same moves backwards, into whichever folder is up by then.
const LONG = 900;
const out = 'cubic-bezier(.2,.8,.25,1)', swing = 'cubic-bezier(.5,.02,.2,1)';

export const jobFiles = ({ $, folders, words, pick }) => {
  const box = document.createElement('dialog');
  box.className = 'file';
  document.body.append(box);
  let moves = [], away = null, n = 0, opened = 0;
  const small = matchMedia('(max-width: 64em)');
  const paper = (i) => ['white', 'blue', 'green', 'dark'].find((c) => folders[i].classList.contains(c)) ?? 'pink';

  const fill = (i) => {
    const title = $('.who-when', words[i]).innerHTML, big = $('em', folders[i]).textContent, pic = $('.pic', words[i]).outerHTML, logo = $('.who-when .logo', words[i])?.outerHTML ?? '', name = $('h3', words[i]).textContent;
    box.setAttribute('aria-label', `${name}, job file`);
    box.innerHTML = `<div class="folio" data-paper="${paper(i)}"><div class="rear"><b>${name}</b></div>
      <div class="flap"><div class="front" aria-hidden="true"><em>${big}</em>${logo}${pic}</div><div class="inner">${pic}<p class="big">${big}</p><div>${title}</div></div></div>
      <div class="paper"><div class="top">${pic}<div>${title}</div></div><div class="body" tabindex="-1">${$('.story', words[i]).outerHTML}</div>
      <p class="answers"><button data-turn="-1">Back</button><button data-turn="1">Next job</button><button data-turn="0">Close</button></p></div></div>`;
    // The drawing does its bit once the cover has swung out of the way.
    for (const el of box.querySelectorAll('.inner .pic, .top .pic')) (el.style.setProperty('--wait', box.open ? '.15s' : '.85s'), el.classList.add('moves'));
    $('[data-turn="-1"]', box).disabled = !i;
    $('[data-turn="1"]', box).disabled = i === words.length - 1;
  };

  // Where the folder is in the drawer, as a move away from where the open file ends up. Everything shares one length, so it all runs backwards together.
  const plan = () => {
    const folio = $('.folio', box), flap = $('.flap', box), sheet = $('.paper', box);
    const from = $('.pull i', folders[n]).getBoundingClientRect(), to = $('.rear', box).getBoundingClientRect(), all = folio.getBoundingClientRect(), size = from.width / to.width;
    const shut = small.matches ? 0 : -to.width / 2, seen = Math.max(0, 100 - (from.height / size / to.height) * 100);
    const move = (el, frames, options) => el.animate(frames, { duration: LONG, fill: 'both', ...options });
    return [
      move(folio, [
        { transform: `translate(${(from.left - all.left - (to.left - all.left) * size).toFixed(1)}px,${(from.top - to.top).toFixed(1)}px) scale(${size.toFixed(4)})`, clipPath: `inset(-200px -120% ${seen.toFixed(1)}% -120%)`, easing: out },
        { transform: `translate(${shut}px,0) scale(1)`, clipPath: 'inset(-200px -120% -40% -120%)', offset: 0.42, easing: swing },
        { transform: 'none', clipPath: 'inset(-200px -120% -40% -120%)', offset: 0.92 },
        { transform: 'none', clipPath: 'inset(-200px -120% -40% -120%)' },
      ]),
      move(flap, [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(0deg)', offset: 0.36, easing: swing }, { transform: 'rotateY(-180deg)', offset: 0.92 }, { transform: 'rotateY(-180deg)' }]),
      move(sheet, [{ transform: 'translateY(12px) scale(.985)' }, { transform: 'translateY(12px) scale(.985)', offset: 0.6, easing: 'cubic-bezier(.3,1.5,.5,1)' }, { transform: 'none' }]),
    ];
  };
  const drop = () => {
    for (const m of moves) m.cancel();
    moves = [];
    away?.classList.remove('out');
    away = null;
    box.classList.remove('leaving');
  };
  const show = (i) => {
    const turning = box.open;
    n = i;
    pick(i);
    drop();
    fill(i);
    if (!turning) (box.showModal(), (opened = performance.now()));
    away = folders[i];
    if (turning) $('.paper', box).animate([{ transform: 'translateY(60px) rotate(2deg)' }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    else moves = plan();
    away.classList.add('out');
    $('.body', box).focus({ preventScroll: true });
  };
  const hide = () => {
    if (!box.open || box.classList.contains('leaving')) return;
    // From wherever it had got to, if someone closes it halfway open.
    const at = moves[0]?.playState === 'running' ? moves[0].currentTime : LONG;
    for (const m of moves) m.cancel();
    moves = plan();
    box.classList.add('leaving');
    for (const m of moves) {
      m.pause();
      m.currentTime = at;
      m.playbackRate = -1.9;
      m.play();
    }
    moves[0].onfinish = () => box.close();
  };
  box.addEventListener('close', drop);
  box.addEventListener('cancel', (e) => (e.preventDefault(), hide()));
  box.addEventListener('click', (e) => {
    // The raised folder opens on the first click, so the second half of a double click lands here.
    if (e.detail && performance.now() - opened < 500) return;
    const by = e.target.closest('[data-turn]')?.dataset.turn;
    if (by === '0' || e.target === box || e.target.matches('.folio')) hide();
    else if (by) show(n + Number(by));
  });
  // Scrolling beside the file, or on one too short to scroll, would turn pages behind it.
  const still = (e) => {
    const body = e.target.closest('.body');
    if (!body || body.scrollHeight <= body.clientHeight) e.preventDefault();
  };
  box.addEventListener('wheel', still, { passive: false });
  box.addEventListener('touchmove', still, { passive: false });

  return { show, open: () => box.open, turn: (by) => words[n + by] && show(n + by) };
};
