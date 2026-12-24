// Words written in one stroke. Every letter stands on the same line.
const arc = (a, b, c, d) => ['c', a, b, c, d];
const letters = {
  P: [48, [10, 0], [10, -66], arc([10, -66], [54, -70], [54, -26], [10, -30]), [10, 0]],
  a: [52, [6, 0], arc([8, -18], [8, 6], [8, 6], [8, -18]), arc([8, -18], [8, -46], [44, -46], [44, -18]), arc([44, -18], [44, 6], [8, 6], [8, -18]), arc([8, -18], [8, -46], [44, -46], [44, -18]), [44, -42], [44, 0]],
  r: [34, [8, 0], [8, -38], [8, -20], arc([8, -20], [10, -36], [20, -42], [31, -36]), arc([31, -36], [20, -42], [10, -36], [8, -20]), [8, 0]],
  t: [34, [15, 0], [15, -38], [3, -38], [28, -38], [15, -38], [15, -62], [15, 0]],
  h: [50, [8, 0], [8, -70], [8, -18], arc([8, -18], [8, -46], [42, -46], [42, -18]), [42, 0]],
  i: [20, [9, 0], [9, -38], [9, 0]],
  v: [42, [20, 0], [4, -38], [20, 0], [36, -38], [20, 0]],
  u: [52, [25, 0], arc([25, 0], [10, 0], [8, -8], [8, -20]), [8, -38], [8, -20], arc([8, -20], [8, -8], [10, 0], [25, 0]), arc([25, 0], [38, 0], [42, -8], [42, -20]), [42, -38], [42, 0]],
  l: [20, [8, 0], [8, -70], [8, 0]],
  ' ': [30],
};

/** The points of a word between `from` and `to`, and where the dot on its i goes. Up is negative. */
export const write = (text, from, to) => {
  const points = [];
  let wide = 0, onI = 0;
  for (const ch of text) {
    const [width, ...parts] = letters[ch];
    if (ch === 'i') onI = wide + 9;
    for (const part of parts) {
      if (part[0] !== 'c') points.push([wide + part[0], part[1]]);
      else
        for (let k = 1; k <= 12; k++) {
          const t = k / 12, u = 1 - t, [, a, b, c, d] = part;
          points.push([0, 1].map((n) => (n ? 0 : wide) + u ** 3 * a[n] + 3 * u * u * t * b[n] + 3 * u * t * t * c[n] + t ** 3 * d[n]));
        }
    }
    wide += width + 6;
  }
  const size = (to - from) / wide, tall = size * 1.2;
  return { points: points.map(([x, y]) => [from + x * size, y * tall]), i: { x: from + onI * size, h: 50 * tall } };
};
