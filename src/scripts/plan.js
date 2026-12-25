// Seven trees and a truck. The visitor picks an order, the dot goes there, and the shortest round trip is worked out by trying every one.
const TRUCK = [50, 0.13];

export const planDay = ({ $, $$, page, view, leap, toss }) => {
  const stops = $$('.stop', page.el).sort((a, b) => a.dataset.i - b.dataset.i), lines = $$('.route path', page.el), route = $('.route', page.el);
  const told = $('.told', page.say), ask = told.textContent, show = $('.planner', page.say), again = $('.replan', page.say);
  const at = stops.map((el) => [parseFloat(el.style.left), parseFloat(el.style.getPropertyValue('--at'))]);
  let order = [], last = null, showing = false, longer = null;

  const point = (i) => {
    const [x, back] = i < 0 ? TRUCK : at[i];
    return [x, view().D * (1 - back)];
  };
  const far = (a, b) => Math.hypot(point(a)[0] - point(b)[0], point(a)[1] - point(b)[1]);
  const round = (list) => [...list, -1].reduce(([sum, from], to) => [sum + far(from, to), to], [0, -1])[0];
  const shortest = () => {
    let best = null, least = Infinity;
    const walk = (done, left, sum) => {
      if (sum >= least) return;
      if (!left.length) {
        const all = sum + far(done.at(-1), -1);
        if (all < least) (least = all), (best = done);
        return;
      }
      for (const i of left) walk([...done, i], left.filter((n) => n !== i), sum + far(done.at(-1) ?? -1, i));
    };
    walk([], at.map((_, i) => i), 0);
    return best;
  };
  const draw = (n, from, to) => {
    route.setAttribute('viewBox', `0 0 100 ${view().D}`);
    lines[n].setAttribute('d', `M${point(from).map((v) => v.toFixed(1)).join(' ')}L${point(to).map((v) => v.toFixed(1)).join(' ')}`);
    lines[n].classList.add('on');
  };
  const wipe = () => {
    for (const el of lines) el.classList.remove('on');
    for (const el of stops) el.classList.remove('done');
    order = [];
    last = longer = null;
    showing = false;
  };
  const number = (i, n) => {
    $('b', stops[i]).textContent = n;
    stops[i].classList.add('done');
  };
  const reset = () => {
    wipe();
    again.hidden = true;
    show.hidden = false;
    told.textContent = ask;
  };

  const visit = (i) => {
    if (showing || order.includes(i) || order.length === at.length) return;
    draw(order.length, order.at(-1) ?? -1, i);
    order.push(i);
    last = i;
    number(i, order.length);
    again.hidden = false;
    const left = at.length - order.length;
    if (left) {
      told.textContent = left === 1 ? 'One tree to go.' : `${left} trees to go.`;
      return leap({ long: 0.45, high: 9 });
    }
    longer = Math.round((round(order) / round(shortest()) - 1) * 100);
    told.textContent = longer ? `Done. Your trip is ${longer}% longer than the shortest one.` : 'That’s the shortest trip there is. Nicely planned.';
    show.hidden = !longer;
    leap({ long: 0.45, high: 9, land: () => {
      draw(at.length, i, -1);
      last = -1;
      leap({ long: 0.5, high: 9, land: () => longer || toss(90) });
    } });
  };

  const demo = () => {
    const mine = longer, best = shortest();
    wipe();
    showing = true;
    // The button is about to go, so whoever pressed it with a key waits on the page itself.
    page.say.tabIndex = -1;
    if (page.say.contains(document.activeElement)) page.say.focus({ preventScroll: true });
    show.hidden = again.hidden = true;
    told.textContent = 'Watch the dot.';
    const next = (n) => {
      if (!showing) return;
      draw(at.length + 1 + n, best[n - 1] ?? -1, best[n] ?? -1);
      last = best[n] ?? -1;
      if (n < best.length) number(best[n], n + 1);
      leap({ long: 0.32, high: 7, land: () => {
        if (n < best.length) return next(n + 1);
        told.textContent = mine ? `That’s the shortest trip. Yours was ${mine}% longer.` : 'That’s the shortest trip.';
        again.hidden = false;
      } });
    };
    next(0);
  };

  stops.forEach((el, i) => el.addEventListener('click', () => visit(i)));
  $$('[data-stop]', page.say).forEach((el, i) => {
    el.addEventListener('click', () => visit(i));
    el.addEventListener('focus', () => stops[i].classList.toggle('focus', el.matches(':focus-visible')));
    el.addEventListener('blur', () => stops[i].classList.remove('focus'));
  });
  show.addEventListener('click', demo);
  again.addEventListener('click', () => {
    reset();
    show.focus({ preventScroll: true });
    leap({ long: 0.45, high: 9 });
  });

  return {
    // Where the dot stands once it has left the thread. Back at the truck, it waits beside it.
    stand: () => (last === null ? null : { x: point(last)[0] + (last < 0 ? (view().small ? 14 : 11) : 0), d: point(last)[1] + 2.4 }),
    // Turning the page in the middle of the demonstration ends it.
    leave: () => showing && again.hidden && reset(),
  };
};
