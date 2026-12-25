// Write to me without leaving the page. The letter folds itself into a paper plane while it's being sent, and only flies once it's really gone.
// If it can't be sent it unfolds again, with every word still on it.
const box = document.querySelector('.letter');
if (box?.showModal) {
  const $ = (s) => box.querySelector(s);
  const post = $('.desk'), form = $('.writing'), words = $('textarea'), from = $('[type=email]'), note = $('.reply'), dart = $('.darted'), { service, template, key, to } = box.dataset;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const keep = {
    get: () => { try { return JSON.parse(sessionStorage.getItem('letter')) ?? {}; } catch { return {}; } },
    set: (value) => { try { sessionStorage.setItem('letter', JSON.stringify(value)); } catch {} },
  };
  let opener = null, sending = false, down = 0;

  const open = (link) => {
    opener = link;
    down = scrollY;
    const draft = keep.get();
    words.value ||= draft.words || link.dataset.letter || '';
    from.value ||= draft.from || '';
    note.textContent = '';
    box.showModal();
    words.focus({ preventScroll: true });
    words.setSelectionRange(words.value.length, words.value.length);
  };
  // A phone may have scrolled the page to make room for its keyboard. In the book that would have turned pages.
  const shut = () => {
    box.close();
    if (Math.abs(scrollY - down) > 1) scrollTo({ top: down, behavior: 'instant' });
  };
  for (const link of document.querySelectorAll('[data-letter]'))
    link.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      open(link);
    });
  $('[data-shut]').addEventListener('click', shut);
  box.addEventListener('click', (e) => e.target === box && !sending && shut());
  box.addEventListener('cancel', (e) => (e.preventDefault(), sending || shut()));
  box.addEventListener('input', () => keep.set({ words: words.value, from: from.value }));
  // Arrow keys and space belong to the letter here, and scrolling beside it would turn pages behind it.
  box.addEventListener('keydown', (e) => e.stopPropagation());
  const still = (e) => {
    const inside = [e.target.closest('textarea'), e.target.closest('.writing')].some((el) => el && el.scrollHeight > el.clientHeight + 1);
    if (!inside) e.preventDefault();
  };
  box.addEventListener('wheel', still, { passive: false });
  box.addEventListener('touchmove', still, { passive: false });

  // ---- folding. The top corners come down, the sides come in, and it turns edge on and becomes the plane.
  let folds = [];
  const move = (el, frames, options) => {
    const a = el.animate(frames, { fill: 'both', easing: 'cubic-bezier(.5,.05,.3,1)', ...options });
    folds.push(a);
    return a;
  };
  const fold = async () => {
    const w = post.offsetWidth, h = post.offsetHeight, half = w / 2, far = 'perspective(1500px)', px = (...points) => `polygon(${points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
    const house = px([0, half], [half, 0], [w, half], [w, h], [0, h]), tip = w * 0.3, arrow = px([half, 0], [half, 0], [w - tip, h], [w - tip, h], [tip, h]);
    form.style.clipPath = house;
    for (const side of ['left', 'right']) {
      const l = side === 'left', x = (n) => (l ? n : w - n), corner = $(`.creased.${side}`), wing = $(`.flank.${side}`);
      // Each piece turns over along its crease, white on the way up and pink once its back is showing.
      corner.style.clipPath = px([x(0), 0], [x(half), 0], [x(0), half]);
      corner.style.transformOrigin = `${x(half / 2)}px ${half / 2}px`;
      const turn = `${l ? 1 : -1},-1,0`;
      move(corner, [{ transform: `${far} rotate3d(${turn},0deg)`, visibility: 'visible' }, { transform: `${far} rotate3d(${turn},180deg)`, visibility: 'visible' }], { duration: 360 });
      move(corner, [{ background: 'var(--white)' }, { background: 'var(--pink)' }], { duration: 360, easing: 'steps(2, jump-none)' });
      // A side is wider than the arrow it folds onto, so it's trimmed while it's edge on. This is where a point is before it's folded over.
      const dx = x(tip) - x(half), before = ([a, b]) => {
        const t = ((a - x(half)) * dx + b * h) / (dx * dx + h * h);
        return [2 * (x(half) + t * dx) - a, 2 * t * h - b];
      };
      move(wing, [{ clipPath: px([x(half), 0], [x(0), half], [x(0), h], [x(tip), h]) }, { clipPath: px(...[[x(half), 0], [x(half - 1), 0], [x(half - 1), h], [x(tip), h]].map(before)) }], { duration: 300, delay: 380, easing: 'steps(2, jump-none)' });
      wing.style.transformOrigin = `${x((half + tip) / 2)}px ${h / 2}px`;
      const crease = `${(x(tip) - x(half)).toFixed(1)},${h.toFixed(1)},0`, angle = l ? 180 : -180;
      move(wing, [{ transform: `${far} rotate3d(${crease},0deg)`, visibility: 'visible' }, { transform: `${far} rotate3d(${crease},${angle}deg)`, visibility: 'visible' }], { duration: 300, delay: 380, fill: 'forwards' });
      move(wing, [{ background: 'var(--white)' }, { background: 'var(--pink)' }], { duration: 300, delay: 380, easing: 'steps(2, jump-none)' });
    }
    await wait(380);
    form.style.clipPath = arrow;
    for (const corner of box.querySelectorAll('.creased')) corner.style.opacity = 0;
    await wait(320);
    await move(post, [{ transform: `${far} none` }, { transform: `${far} scale(.6) rotateZ(60deg) rotateY(88deg)` }], { duration: 200, easing: 'ease-in' }).finished;
    box.classList.add('folded');
    await move(dart, [{ transform: 'rotateZ(-24deg) rotateX(88deg)' }, { transform: 'rotateZ(-8deg)' }], { duration: 220, easing: 'cubic-bezier(.3,1.6,.5,1)' }).finished;
  };
  const unfold = () => {
    for (const a of folds) a.cancel();
    folds = [];
    box.classList.remove('folded', 'flying');
    for (const el of [form, ...box.querySelectorAll('i')]) el.removeAttribute('style');
  };

  const send = async () => {
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), 12000);
    try {
      const answer = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        signal: stop.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service_id: service, template_id: template, user_id: key, template_params: { from_email: from.value.trim(), reply_to: from.value.trim(), message: words.value.trim() } }),
      });
      return answer.ok;
    } catch {
      return false;
    } finally {
      clearTimeout(late);
    }
  };
  // In the book the dot climbs on. Anywhere else the plane leaves by the top corner.
  const fly = async () => {
    const seat = document.querySelector('.booked .stage[data-page=contact] .dot > svg > circle')?.getBoundingClientRect(), here = dart.getBoundingClientRect(), x = here.left + here.width / 2, y = here.top + here.height / 2;
    box.classList.add('flying');
    await dart.animate(
      seat
        ? [{ transform: 'rotateZ(-8deg)' }, { transform: `translate(${(seat.left + seat.width / 2 - x).toFixed(1)}px,${(seat.top + seat.height * 1.1 - y).toFixed(1)}px) scale(${((seat.width * 3.1) / here.width).toFixed(3)})` }]
        : [{ transform: 'rotateZ(-8deg)' }, { transform: 'translate(-40px,18px) rotateZ(-14deg)', offset: 0.25, easing: 'cubic-bezier(.5,0,.8,.6)' }, { transform: `translate(${innerWidth - x + here.width}px,${-y - here.height}px) rotateZ(-32deg) scale(.5)` }],
      { duration: seat ? 520 : 900, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' },
    ).finished;
    return !!seat;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    if (!words.value.trim()) return (words.value = ''), words.reportValidity();
    sending = true;
    note.textContent = 'Sending';
    document.activeElement?.blur();
    // Only a robot fills in the box nobody can see. A person whose browser did it for them still gets told.
    const going = $('.trap').value ? wait(600).then(() => false) : send();
    if (!calm.matches) await fold();
    const sent = await going;
    if (!sent) {
      unfold();
      sending = false;
      const mail = Object.assign(document.createElement('a'), { href: `mailto:${to}?body=${encodeURIComponent(words.value)}`, textContent: 'open it in your email app' });
      note.replaceChildren('That didn’t send. Try again, or ', mail, '.');
      return $('.button').focus({ preventScroll: true });
    }
    const seated = !calm.matches && (await fly());
    words.value = '';
    keep.set({ from: from.value });
    opener.textContent = 'On its way. Thank you!';
    shut();
    for (const a of dart.getAnimations()) a.cancel();
    unfold();
    sending = false;
    if (seated) document.dispatchEvent(new Event('letter'));
  });
}
