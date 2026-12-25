// A tune that gets one chord longer every time you play it back.
export const copycat = ({ $, page, press, toss }) => {
  const told = $('.told', page.say), start = $('.copycat', page.say), names = ['G', 'D', 'Em', 'C'];
  let tune = [], heard = 0, mode = null, timer = 0;
  const later = (go, wait) => (timer = setTimeout(go, wait));

  const more = () => {
    const last = tune.at(-1), rest = names.filter((n) => n !== last);
    tune.push(rest[Math.floor(Math.random() * rest.length)]);
    mode = 'listen';
    press(null);
    told.textContent = tune.length === 1 ? 'Listen, then play it back.' : `Listen. ${tune.length} chords this time.`;
    const say = (n) => {
      if (n < tune.length) {
        press(tune[n]);
        // Letting go in between, so the same chord twice still looks like two.
        return later(() => (press(null), later(() => say(n + 1), 130)), 510);
      }
      mode = 'answer';
      heard = 0;
      press(null);
      told.textContent = 'Your turn.';
    };
    later(() => say(0), 700);
  };
  const stop = (words) => {
    clearTimeout(timer);
    mode = null;
    start.hidden = false;
    if (words) told.textContent = words;
  };
  start.addEventListener('click', () => {
    clearTimeout(timer);
    tune = [];
    start.hidden = true;
    start.textContent = 'Go again';
    page.say.querySelector('[data-chord]').focus({ preventScroll: true });
    more();
  });

  return {
    // Chords pressed while it's still playing don't count, and don't sound.
    busy: () => mode === 'listen',
    hear: (name) => {
      if (mode !== 'answer') return;
      if (name !== tune[heard]) return stop(tune.length === 1 ? `Not that one, it was ${tune[0]}.` : `That was meant to be ${tune[heard]}. You got ${tune.length - 1} in a row.`);
      if (++heard < tune.length) return;
      if (tune.length === 8) {
        toss(120);
        return stop('Eight in a row. We should start a band.');
      }
      mode = 'listen';
      told.textContent = ['Yes.', 'That’s it.', 'Good ear.', 'Still with me.'][tune.length % 4];
      later(more, 900);
    },
    leave: () => mode && (press(null), stop('Pick a chord, or strum the strings yourself.')),
  };
};
