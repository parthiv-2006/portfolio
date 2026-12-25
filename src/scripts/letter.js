// Write to me without leaving the page. The letter folds itself into a paper plane while it's being sent, and only flies once it's really gone.
// If it can't be sent it unfolds again, with every word still on it.
const box = document.querySelector('.letter');
if (box?.showModal) {
  const $ = (s) => box.querySelector(s);
  const post = $('.desk'), form = $('.writing'), words = $('textarea'), from = $('[type=email]'), note = $('.reply'), aloud = $('[role=status]'), dart = $('.darted'), { service, template, key, to } = box.dataset;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const keep = {
    get: () => { try { return JSON.parse(sessionStorage.getItem('letter')) ?? {}; } catch { return {}; } },
    set: (value) => { try { sessionStorage.setItem('letter', JSON.stringify(value)); } catch {} },
  };
  let opener = null, sending = false, down = 0, tall = 0, pressed = null;
  // The note is on the letter, so it's folded away with it. Screen readers get the same words from a line that never is.
  const say = (...words) => (note.replaceChildren(...words), (aloud.textContent = note.textContent));

  const open = (link) => {
    opener = link;
    down = scrollY;
    tall = document.documentElement.scrollHeight;
    const draft = keep.get();
    words.value ||= draft.words || link.dataset.letter || '';
    from.value ||= draft.from || '';
    box.showModal();
    say(draft.going && words.value ? 'This one may have sent already.' : '');
    fit();
    words.focus({ preventScroll: true });
    words.setSelectionRange(words.value.length, words.value.length);
  };
  // A phone may have scrolled the page to make room for its keyboard. In the book that would have turned pages.
  const shut = () => {
    // A starter nobody added to shouldn't turn up in the next letter.
    if (words.value === opener.dataset.letter) keep.set({ from: from.value }), (words.value = '');
    box.close();
    if (Math.abs(scrollY - down) > 1) scrollTo({ top: down, behavior: 'instant' });
  };
  // Turning a phone or resizing the window lays the book out again, so there's a new place to go back to.
  addEventListener('resize', () => requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!box.open || document.documentElement.scrollHeight === tall) return;
    tall = document.documentElement.scrollHeight;
    down = scrollY;
  })));
  // A phone's keyboard covers the page without resizing it, so the letter keeps to the part that still shows.
  const view = window.visualViewport;
  const fit = () => {
    if (!view || !box.open || view.scale > 1.01) return;
    box.style.setProperty('--tall', `${view.height}px`);
    box.style.top = `${view.offsetTop}px`;
  };
  view?.addEventListener('resize', fit);
  view?.addEventListener('scroll', fit);

  for (const link of document.querySelectorAll('[data-letter]')) {
    const label = link.textContent;
    link.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      link.textContent = label;
      open(link);
    });
  }
  $('[data-shut]').addEventListener('click', shut);
  // Selecting words and letting go beside the letter isn't a click beside it.
  box.addEventListener('pointerdown', (e) => (pressed = e.target));
  box.addEventListener('click', (e) => e.target === box && pressed === box && !sending && shut());
  box.addEventListener('cancel', (e) => (e.preventDefault(), sending || shut()));
  // Some browsers let a few presses of Escape through whatever the page says. A letter on its way has to come back with an answer.
  box.addEventListener('close', () => {
    if (sending) return box.showModal(), post.focus({ preventScroll: true });
    box.style.removeProperty('--tall');
    box.style.top = '';
  });
  box.addEventListener('input', () => keep.set({ words: words.value, from: from.value }));
  // Arrow keys and space belong to the letter here, and scrolling beside it would turn pages behind it.
  addEventListener('keydown', (e) => {
    if (!box.open) return;
    e.stopPropagation();
    if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab') return;
    if (sending || (e.key !== 'Escape' && !box.contains(e.target))) return e.preventDefault();
    // Away from the words these keys would scroll the book, so they scroll the letter.
    const by = { ArrowUp: -40, ArrowDown: 40, ArrowLeft: 0, ArrowRight: 0, PageUp: -300, PageDown: 300, Home: -1e4, End: 1e4, ' ': 300 }[e.key];
    if (by === undefined || e.target === words || e.target === from || (e.key === ' ' && e.target.closest('button'))) return;
    e.preventDefault();
    form.scrollBy(0, by);
  }, true);
  const still = (e) => {
    if (e.ctrlKey || e.touches?.length > 1) return;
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
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), 20000);
    try {
      const answer = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        signal: stop.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service_id: service, template_id: template, user_id: key, template_params: { from_email: from.value.trim(), reply_to: from.value.trim(), message: words.value.trim() } }),
      });
      return answer.ok ? 'sent' : 'lost';
    } catch {
      return stop.signal.aborted ? 'late' : 'lost';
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
    const lock = (on) => {
      sending = on;
      words.readOnly = from.readOnly = on;
      for (const b of form.querySelectorAll('button')) b.disabled = on;
    };
    lock(true);
    say('Sending');
    keep.set({ words: words.value, from: from.value, going: true });
    post.focus({ preventScroll: true });
    // Only a robot fills in the box nobody can see. A person whose browser did it for them still gets told.
    const going = $('.trap').value ? wait(600).then(() => 'lost') : send();
    if (!calm.matches) {
      // The paper changes size as a keyboard goes away, and the creases are measured from it.
      if (view && innerHeight - view.height > 100) await wait(400);
      await fold();
    }
    const slow = setTimeout(() => (box.classList.add('slow'), say('Still sending')), 4500), answer = await going;
    clearTimeout(slow);
    box.classList.remove('slow');
    if (answer !== 'sent') {
      unfold();
      lock(false);
      $('.trap').value = '';
      keep.set({ words: words.value, from: from.value, going: answer === 'late' });
      // Email apps can cut off a very long link, so a long letter gets the address instead.
      const body = encodeURIComponent(words.value), long = body.length > 1800;
      const mail = Object.assign(document.createElement('a'), { href: `mailto:${to}${long ? '' : `?body=${body}`}`, textContent: long ? to : 'open it in your email app' });
      say(answer === 'late' ? 'That took too long, so it may not have sent. Try again, or ' : 'That didn’t send. Try again, or ', long ? 'copy it into an email to ' : '', mail, '.');
      return $('.button').focus({ preventScroll: true });
    }
    const seated = !calm.matches && (await fly());
    words.value = '';
    keep.set({ from: from.value });
    opener.textContent = 'On its way. Thank you!';
    lock(false);
    shut();
    for (const a of dart.getAnimations()) a.cancel();
    unfold();
    if (seated) document.dispatchEvent(new Event('letter'));
  });
}
