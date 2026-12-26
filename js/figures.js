/* Interactive lesson diagrams. Each figure has one slider (or step button)
   and a draw(v) that returns [svg content, caption]. */
(() => {
  const W = 440, H = 270, f1 = v => (Math.round(v * 10) / 10).toString().replace('-', '−'), f2 = v => v.toFixed(2).replace('-', '−');
  /* Plot area with its own coordinates */
  function plot(x0, x1, y0, y1, pad = 26) {
    const X = x => pad + (x - x0) / (x1 - x0) * (W - 2 * pad), Y = y => H - pad - (y - y0) / (y1 - y0) * (H - 2 * pad);
    const pts = (fn, a, b, n = 120) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return `${X(x).toFixed(1)},${Y(Math.max(y0 - 9, Math.min(y1 + 9, fn(x)))).toFixed(1)}`; });
    return {
      X, Y,
      axes: (lx = '', ly = '') => `<path class="ax" d="M${pad} ${Y(Math.max(y0, 0))}H${W - pad}M${X(Math.max(x0, 0))} ${pad / 2}V${H - pad}"/><text x="${W - pad}" y="${Y(Math.max(y0, 0)) + 17}" text-anchor="end">${lx}</text><text x="${X(Math.max(x0, 0)) + 7}" y="${pad - 6}">${ly}</text>`,
      curve: (fn, a = x0, b = x1, c = 'a') => `<polyline class="ln-${c}" points="${pts(fn, a, b).join(' ')}"/>`,
      area: (fn, a, b, c = 'a') => `<polygon class="ar-${c}" points="${X(a)},${Y(0)} ${pts(fn, a, b).join(' ')} ${X(b)},${Y(0)}"/>`,
      seg: (a, b, c, d, k = 'a', dash) => `<line class="ln-${k}"${dash ? ' stroke-dasharray="5 5"' : ''} x1="${X(a)}" y1="${Y(b)}" x2="${X(c)}" y2="${Y(d)}"/>`,
      arrow: (x, y, k = 'a', ox = 0, oy = 0) => { const a = X(ox), b = Y(oy), c = X(x), d = Y(y), t = Math.atan2(d - b, c - a); return Math.hypot(c - a, d - b) < 3 ? '' : `<line class="ln-${k}" x1="${a}" y1="${b}" x2="${c - 8 * Math.cos(t)}" y2="${d - 8 * Math.sin(t)}"/><path class="fl-${k}" d="M${c} ${d}L${c - 13 * Math.cos(t - .4)} ${d - 13 * Math.sin(t - .4)}L${c - 13 * Math.cos(t + .4)} ${d - 13 * Math.sin(t + .4)}Z"/>`; },
      dot: (x, y, k = 'a', r = 5.5) => `<circle class="fl-${k}" cx="${X(x)}" cy="${Y(y)}" r="${r}"/>`,
      bar: (x, h, w, k = 'a') => `<rect class="ar-${k}" x="${X(x - w / 2)}" y="${Y(h)}" width="${X(x + w / 2) - X(x - w / 2)}" height="${Math.max(0, Y(0) - Y(h))}"/>`,
      text: (x, y, t, anchor = 'middle', k = '') => `<text class="${k}" x="${X(x)}" y="${Y(y)}" text-anchor="${anchor}">${t}</text>`,
    };
  }
  const rad = d => d * Math.PI / 180, phi = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
  const Phi = z => { let s = 0; const n = 400, a = -6; for (let i = 0; i < n; i++) s += phi(a + (z - a) * (i + .5) / n); return z <= a ? 0 : s * (z - a) / n; };
  const fact = n => n < 2 ? 1 : n * fact(n - 1);
  const plane = () => plot(-5.2, 5.2, -3, 3, 10);
  const PTS = [[-2.4, -1.5], [-1.9, -.7], [-1.2, -1], [-.7, -.1], [-.2, -.5], [.3, .5], [.8, .1], [1.3, 1.1], [1.9, .7], [2.1, 1.4]];
  const KM = [[1, 1.2], [1.6, 2], [2.2, 1.1], [2, 2.7], [6, 4.4], [6.8, 3.6], [7.4, 4.8], [7.9, 3.9]];
  const KN = [[1, 1, 0], [2, 3, 0], [2.6, 1.6, 0], [3.7, 2.7, 1], [4.4, 1.1, 0], [5, 3.4, 1], [6, 2.2, 1], [6.6, 3.9, 1], [3.1, 4.2, 1], [5.6, .8, 0]];

  window.FIGURES = {
    span: { title: 'Turn the second vector', min: 0, max: 180, step: 5, value: 60, label: 'Angle between the vectors', unit: '°', draw(v) {
      const p = plane(), dep = v % 180 === 0, a = [2.6, 0], b = [2 * Math.cos(rad(v)), 2 * Math.sin(rad(v))];
      let g = dep ? p.seg(-5, 0, 5, 0, 'c') : ''; if (!dep) for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) { const x = i * a[0] / 2 + j * b[0] / 1.4, y = j * b[1] / 1.4; if (Math.abs(x) < 5 && Math.abs(y) < 2.9) g += p.dot(x, y, 'c', 2.5); }
      return [g + p.axes() + p.arrow(...a, 'a') + p.arrow(...b, 'b'), dep ? 'Dependent: both vectors lie on one line, so they reach only that line.' : 'Independent: scaling and adding them reaches the whole plane.'];
    } },
    det: { title: 'Area after the transformation', min: -2, max: 2, step: .1, value: 1.2, label: 'Entry d in the matrix with rows (2, 1) and (0, d)', draw(d) {
      const p = plot(-1, 5, -2.4, 2.4), q = [[0, 0], [2, 0], [3, d], [1, d]].map(([x, y]) => `${p.X(x)},${p.Y(y)}`).join(' ');
      return [p.axes() + `<polygon class="ar-${d < 0 ? 'b' : 'a'}" points="${q}"/>` + p.arrow(2, 0, 'a') + p.arrow(1, d, 'b'), `Determinant = 2·${f1(d)} = ${f1(2 * d)}. ${Math.abs(d) < .05 ? 'The square is flattened to a line, so there is no inverse.' : d < 0 ? 'A negative sign means the shape was flipped over.' : `The unit square now has area ${f1(2 * d)}.`}`];
    } },
    proj: { title: 'Drop a perpendicular onto the line', min: 0, max: 180, step: 5, value: 20, label: 'Direction of the line', unit: '°', draw(v) {
      const p = plane(), u = [Math.cos(rad(v)), Math.sin(rad(v))], b = [2.4, 2.1], k = b[0] * u[0] + b[1] * u[1], e = Math.hypot(b[0] - k * u[0], b[1] - k * u[1]);
      return [p.axes() + p.seg(-5 * u[0], -5 * u[1], 5 * u[0], 5 * u[1], 'c') + p.seg(...b, k * u[0], k * u[1], 'b', true) + p.arrow(...b, 'a') + p.arrow(k * u[0], k * u[1], 'b'), `Length of the projection: ${f2(Math.abs(k))}. Length of the leftover (dashed): ${f2(e)}. They always meet at a right angle.`];
    } },
    eigen: { title: 'Find the directions that do not turn', min: 0, max: 180, step: 5, value: 20, label: 'Direction of v', unit: '°', draw(v) {
      const p = plane(), x = [Math.cos(rad(v)), Math.sin(rad(v))], y = [1.5 * x[0] + .7 * x[1], .7 * x[0] + 1.5 * x[1]], hit = Math.abs(x[0] * y[1] - x[1] * y[0]) < .02;
      return [p.axes() + (hit ? p.seg(-5 * x[0], -5 * x[1], 5 * x[0], 5 * x[1], 'c') : '') + p.arrow(1.3 * y[0], 1.3 * y[1], 'b') + p.arrow(1.3 * x[0], 1.3 * x[1], 'a'), hit ? `Eigenvector found. Av stays on the same line, and the stretch is λ = ${f1(x[0] * y[0] + x[1] * y[1])}.` : 'Blue is v and orange is Av. Here Av turns away from v, so v is not an eigenvector. Try 45° and 135°.'];
    } },
    venn: { title: 'P(A) = 0.5 and P(B) = 0.4', min: 0, max: .4, step: .05, value: .2, label: 'P(A ∩ B)', draw(v) {
      const d = 176 - 105 * Math.sqrt(v / .4) - v * 90, r1 = 88, r2 = 79, x1 = 220 - d / 2, x2 = 220 + d / 2;
      return [`<circle class="ar-a" cx="${x1}" cy="135" r="${r1}"/><circle class="ar-b" cx="${x2}" cy="135" r="${r2}"/><text x="${x1 - r1 + 18}" y="140">A</text><text x="${x2 + r2 - 18}" y="140" text-anchor="end">B</text>`, `P(A ∪ B) = 0.5 + 0.4 − ${f2(v)} = ${f2(.9 - v)}. ${v === 0 ? 'No overlap: mutually exclusive.' : Math.abs(v - .2) < .01 ? 'Here P(A ∩ B) = P(A)P(B), so they are independent.' : ''}`];
    } },
    bayes: { title: 'A 90% accurate test on 100 people', min: 2, max: 50, step: 2, value: 10, label: 'Sick people out of 100', draw(v) {
      const tp = v * .9, fp = (100 - v) * .1; let s = ''; for (let i = 0; i < 100; i++) { const sick = i < v, pos = sick ? i < Math.round(tp) : i - v < Math.round(fp); s += `<circle class="${pos ? (sick ? 'fl-b' : 'fl-a') : 'dim'}" cx="${50 + (i % 20) * 18}" cy="${60 + Math.floor(i / 20) * 34}" r="6.5"/>`; }
      return [s + '<text x="50" y="34">Orange: sick, tests positive. Blue: healthy, tests positive.</text>', `P(sick | positive) = ${f1(tp)} / (${f1(tp)} + ${f1(fp)}) = ${f2(tp / (tp + fp))}. When few people are sick, most positives are false alarms.`];
    } },
    pdf: { title: 'Area under f(x) = 2x', min: 0, max: 1, step: .05, value: .5, label: 'x', draw(v) {
      const p = plot(0, 1.1, 0, 2.2), g = x => 2 * x; return [p.area(g, 0, v) + p.axes('x', 'f(x)') + p.curve(g, 0, 1), `P(X ≤ ${f2(v)}) = shaded area = ${f2(v * v)}. The height there is ${f2(2 * v)}, which is not a probability.`];
    } },
    binom: { title: 'Binomial with n = 10', min: .05, max: .95, step: .05, value: .3, label: 'p', draw(v) {
      const p = plot(-.7, 10.7, 0, .65); let s = ''; for (let k = 0; k <= 10; k++) s += p.bar(k, fact(10) / fact(k) / fact(10 - k) * v ** k * (1 - v) ** (10 - k), .8) + `<text x="${p.X(k)}" y="${H - 9}" text-anchor="middle">${k}</text>`;
      return [s, `Mean = 10·${f2(v)} = ${f1(10 * v)}. Variance = ${f2(10 * v * (1 - v))}, which is largest at p = 0.5.`];
    } },
    poisson: { title: 'Poisson', min: .5, max: 9, step: .5, value: 2, label: 'λ', draw(v) {
      const p = plot(-.7, 16.7, 0, .65); let s = ''; for (let k = 0; k <= 16; k++) s += p.bar(k, Math.exp(-v) * v ** k / fact(k), .8) + (k % 2 ? '' : `<text x="${p.X(k)}" y="${H - 9}" text-anchor="middle">${k}</text>`);
      return [s, `Mean = variance = ${f1(v)}. P(0) = ${f2(Math.exp(-v))}. For larger λ, the shape starts to look like a bell.`];
    } },
    expo: { title: 'Waiting time with mean 1/λ', min: .2, max: 2, step: .1, value: .6, label: 'λ', draw(v) {
      const p = plot(0, 6, 0, 2.1), g = x => v * Math.exp(-v * x); return [p.area(g, 2, 6) + p.axes('t', 'f(t)') + p.curve(g), `Mean wait = ${f2(1 / v)}. P(wait > 2) = ${f2(Math.exp(-2 * v))}, the shaded tail.`];
    } },
    normal: { title: 'Area within z standard deviations', min: .1, max: 3, step: .1, value: 1, label: 'z', draw(v) {
      const p = plot(-3.6, 3.6, 0, .43); return [p.area(phi, -v, v) + p.axes('z') + p.curve(phi), `P(−${f1(v)} < Z < ${f1(v)}) = ${f2(2 * Phi(v) - 1)}. Remember 0.68, 0.95 and 0.997 for z = 1, 2 and 3.`];
    } },
    ptest: { title: 'Two-sided test at 5%', min: 0, max: 3.2, step: .1, value: 1.4, label: 'Your z value', draw(v) {
      const p = plot(-3.6, 3.6, 0, .43), pv = 2 * (1 - Phi(v)); return [p.area(phi, v, 3.6, 'b') + p.area(phi, -3.6, -v, 'b') + p.axes('z') + p.curve(phi) + p.seg(1.96, 0, 1.96, .3, 'c', true) + p.seg(-1.96, 0, -1.96, .3, 'c', true), `p-value = shaded area = ${pv < .001 ? 'below 0.001' : pv.toFixed(3)}. ${v >= 1.96 ? 'It is below 0.05: reject H₀.' : 'It is above 0.05: fail to reject H₀.'}`];
    } },
    corr: { title: 'What a correlation looks like', min: -1, max: 1, step: .1, value: .7, label: 'ρ', draw(v) {
      const p = plot(-3, 3, -3, 3); let s = p.axes('x', 'y'), a = 7; const r = () => (a = a * 16807 % 2147483647) / 2147483647, n = () => Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r());
      for (let i = 0; i < 90; i++) { const x = n(), e = n(), y = v * x + Math.sqrt(1 - v * v) * e; if (Math.abs(x) < 2.9 && Math.abs(y) < 2.9) s += p.dot(x, y, 'a', 3.5); }
      return [s, Math.abs(v) < .05 ? 'No linear link between x and y.' : `${v > 0 ? 'They rise together' : 'One rises as the other falls'}. ${Math.abs(v) > .95 ? 'The points lie on a line.' : ''}`];
    } },
    clt: { title: 'Average of n dice', min: 1, max: 12, step: 1, value: 1, label: 'n', draw(n) {
      let d = [1]; for (let i = 0; i < n; i++) { const e = Array(d.length + 5).fill(0); d.forEach((q, j) => { for (let k = 0; k < 6; k++) e[j + k] += q / 6; }); d = e; }
      const p = plot(.6, 6.4, 0, 1.08), m = Math.max(...d); let s = ''; d.forEach((q, j) => { s += p.bar((n + j) / n, q / m, .86 / n); }); for (let k = 1; k < 7; k++) s += `<text x="${p.X(k)}" y="${H - 9}" text-anchor="middle">${k}</text>`;
      return [s, `Standard deviation of the average = 1.71/√${n} = ${f2(1.708 / Math.sqrt(n))}. ${n === 1 ? 'One die is flat. Add more dice and watch the shape.' : n > 4 ? 'It is already close to a bell curve.' : ''}`];
    } },
    ci: { title: '95% intervals from 14 samples', min: 5, max: 100, step: 5, value: 20, label: 'Sample size n', draw(n) {
      const p = plot(-1.1, 1.1, 0, 15), z = [.3, -1.1, .8, -.2, 1.4, -2.2, .1, -.6, 1, -1.5, .5, -.4, 1.7, -.9], se = 1 / Math.sqrt(n); let miss = 0;
      const s = z.map((q, i) => { const c = q * se, h = 1.96 * se, bad = Math.abs(q) > 1.96; miss += bad; return p.seg(c - h, i + 1, c + h, i + 1, bad ? 'b' : 'a') + p.dot(c, i + 1, bad ? 'b' : 'a', 3.5); }).join('');
      return [p.seg(0, 0, 0, 15, 'c', true) + s, `Margin = 1.96σ/√n = ${f2(1.96 * se)}σ. The dashed line is the true mean, and ${miss} interval misses it. About 1 in 20 does.`];
    } },
    gd: { title: 'Ten steps downhill on L(w) = w²', min: .05, max: 1.05, step: .05, value: .1, label: 'Learning rate η', draw(v) {
      const p = plot(-4, 4, 0, 14), g = x => x * x; let w = 3.4, s = p.axes('w', 'L') + p.curve(g), t = p.dot(w, g(w), 'b'); for (let i = 0; i < 10; i++) { const n = w - v * 2 * w; if (Math.abs(n) < 4.2) t += p.seg(w, g(w), n, g(n), 'b') + p.dot(n, g(n), 'b', 4); w = n; }
      return [s + t, v < .3 ? 'Small steps: safe, but slow.' : Math.abs(v - .5) < .01 ? 'Just right for this curve: one step to the minimum.' : v < .98 ? 'Larger steps jump from side to side, but still settle.' : v < 1.02 ? 'It bounces between two points and never settles.' : 'Too large: every step ends up higher than before.'];
    } },
    fit: { title: 'Tilt the line to shrink the errors', min: -.2, max: 1.4, step: .05, value: .2, label: 'Slope w', draw(v) {
      const p = plot(-3, 3, -2.2, 2.2); let s = p.axes('x', 'y'), e = 0, a = 0, b = 0; for (const [x, y] of PTS) { s += p.seg(x, y, x, v * x, 'b'); e += (y - v * x) ** 2; a += x * y; b += x * x; }
      return [s + p.seg(-3, -3 * v, 3, 3 * v, 'a') + PTS.map(q => p.dot(...q, 'd', 4.5)).join(''), `Sum of squared errors = ${f2(e)}. ${Math.abs(v - a / b) < .03 ? 'This is the best slope.' : `The best slope is Σxy/Σx² = ${f2(a / b)}.`}`];
    } },
    ridge: { title: 'What the penalty does to one weight', min: 0, max: 3, step: .1, value: .8, label: 'λ', draw(v) {
      const p = plot(-3, 3, -3, 3), r = x => x / (1 + v), l = x => Math.sign(x) * Math.max(0, Math.abs(x) - v / 2); return [p.axes('least squares w', 'new w') + p.curve(x => x, -3, 3, 'c') + p.curve(r) + p.curve(l, -3, 3, 'b'), `Blue is ridge: every weight shrinks. Orange is lasso: weights between −${f2(v / 2)} and ${f2(v / 2)} become exactly zero.`];
    } },
    bias: { title: 'Model complexity', min: .3, max: 9.5, step: .1, value: 2, label: 'Complexity', draw(v) {
      const p = plot(0, 10, 0, 6), a = x => 5 * Math.exp(-.45 * x) + .15, b = x => 5 * Math.exp(-.45 * x) + .5 + .035 * x * x; return [p.axes('complexity', 'error') + p.curve(a) + p.curve(b, 0, 10, 'b') + p.seg(v, 0, v, 5.8, 'c', true) + p.dot(v, a(v)) + p.dot(v, b(v), 'b'), v < 3 ? 'Too simple: both errors are high. Underfitting.' : v < 5.6 ? 'About right: the validation error (orange) is near its lowest point.' : 'Too complex: the training error (blue) keeps falling, but validation rises. Overfitting.'];
    } },
    knn: { title: 'Who votes for the star?', min: 1, max: 9, step: 2, value: 1, label: 'k', draw(k) {
      const p = plot(0, 7.6, 0, 5), q = [3.6, 2], n = KN.map(a => [...a, Math.hypot(p.X(a[0]) - p.X(q[0]), p.Y(a[1]) - p.Y(q[1]))]).sort((a, b) => a[3] - b[3]), near = n.slice(0, k), o = near.filter(a => a[2]).length;
      return [`<circle class="ar-c" cx="${p.X(q[0])}" cy="${p.Y(q[1])}" r="${near[k - 1][3] + 7}"/>` + n.map((a, i) => p.dot(a[0], a[1], a[2] ? 'b' : 'a', i < k ? 8 : 5)).join('') + `<text class="star" x="${p.X(q[0])}" y="${p.Y(q[1]) + 8}" text-anchor="middle">★</text>`, `${k - o} blue and ${o} orange. Predict ${o > k - o ? 'orange' : 'blue'}.`];
    } },
    beta: { title: 'Belief about a coin after 10 flips', min: 0, max: 10, step: 1, value: 7, label: 'Heads out of 10', draw(h) {
      const p = plot(0, 1, 0, 1.1), g = (a, b) => { const m = (a - 1) / (a + b - 2), k = m ** (a - 1) * (1 - m) ** (b - 1); return x => x ** (a - 1) * (1 - x) ** (b - 1) / k; }; return [p.axes('p') + p.curve(g(4, 4), 0, 1, 'c') + p.area(g(4 + h, 14 - h), 0, 1) + p.curve(g(4 + h, 14 - h), 0, 1), `Prior Beta(4, 4) in grey. Posterior Beta(${4 + h}, ${14 - h}): MAP = ${f2((3 + h) / 16)}, mean = ${f2((4 + h) / 18)}. The data alone says ${f1(h / 10)}.`];
    } },
    sigmoid: { title: 'From score to probability', min: .2, max: 5, step: .2, value: 1, label: 'Weight w', draw(v) {
      const p = plot(-5, 5, 0, 1.1); return [p.axes('x', 'p') + p.seg(-5, .5, 5, .5, 'c', true) + p.curve(x => 1 / (1 + Math.exp(-v * x))), `At x = 1, p = ${f2(1 / (1 + Math.exp(-v)))}. A larger weight makes the curve steeper, but it still crosses 0.5 at x = 0.`];
    } },
    losses: { title: 'Loss against the margin z', min: -2, max: 3, step: .1, value: 0, label: 'z', draw(v) {
      const p = plot(-2.2, 3.2, 0, 4), h = z => Math.max(0, 1 - z), l = z => Math.log(1 + Math.exp(-z)), q = z => Math.max(0, -z); return [p.axes('z', 'loss') + p.curve(h) + p.curve(l, -2.2, 3.2, 'b') + p.curve(q, -2.2, 3.2, 'c') + p.dot(v, h(v)) + p.dot(v, l(v), 'b') + p.dot(v, q(v), 'd', 4), `Hinge (blue) ${f2(h(v))}, logistic (orange) ${f2(l(v))}, perceptron (grey) ${f2(q(v))}.`];
    } },
    svm: { title: 'Move the closest orange point', min: 3.4, max: 6.4, step: .1, value: 5, label: 'Position of that point', draw(v) {
      const p = plot(0, 8, 0, 5), m = (2.4 + v) / 2, w = v - 2.4; return [`<rect class="ar-c" x="${p.X(2.4)}" y="14" width="${p.X(v) - p.X(2.4)}" height="${H - 40}"/>` + p.seg(m, 0, m, 5, 'a') + p.seg(2.4, 0, 2.4, 5, 'c', true) + p.seg(v, 0, v, 5, 'c', true) + [[.7, 1], [1.3, 3.6], [2.4, 2.4], [1.7, 1.6]].map(a => p.dot(...a, 'a', a[0] === 2.4 ? 8 : 5.5)).join('') + [[v, 2.8], [7.1, 1.2], [6.9, 4], [7.5, 2.7]].map((a, i) => p.dot(...a, 'b', i ? 5.5 : 8)).join(''), `Margin width = ${f1(w)}, so ‖w‖ = 2/${f1(w)} = ${f2(2 / w)}. Only the two large points (support vectors) decide the line.`];
    } },
    entropy: { title: 'How mixed is the node?', min: 0, max: 1, step: .05, value: .25, label: 'Share of class 1', draw(v) {
      const p = plot(0, 1, 0, 1.1), g = x => x <= 0 || x >= 1 ? 0 : -x * Math.log2(x) - (1 - x) * Math.log2(1 - x); return [p.axes('p', 'entropy') + p.curve(g) + p.seg(v, 0, v, g(v), 'c', true) + p.dot(v, g(v), 'b', 7), `H = ${f2(g(v))}. ${v < .01 || v > .99 ? 'Pure: only one class is left.' : Math.abs(v - .5) < .01 ? 'Half and half: as mixed as possible.' : ''}`];
    } },
    kmeans: { title: 'Run k-means one step at a time', min: 0, max: 5, step: 1, value: 0, label: 'Step', button: 'Next step', draw(n) {
      const p = plot(0, 9, 0, 6); let c = [[1.2, 4.6], [3, .8]], as = KM.map(() => -1); for (let i = 0; i < n; i++) { if (i % 2 === 0) as = KM.map(a => Math.hypot(a[0] - c[0][0], a[1] - c[0][1]) < Math.hypot(a[0] - c[1][0], a[1] - c[1][1]) ? 0 : 1); else c = c.map((o, k) => { const m = KM.filter((_, j) => as[j] === k); return m.length ? [0, 1].map(d => m.reduce((s, a) => s + a[d], 0) / m.length) : o; }); }
      const say = ['Two centres (crosses) start at arbitrary places.', 'Assign: each point takes the colour of its nearest centre.', 'Move: each centre goes to the average of its points.', 'Assign again. Some points change colour.', 'Move again.', 'Assign again.'];
      const same = n === 5 ? ' Compare with the step before: when nothing changes, the algorithm stops.' : '';
      return [KM.map((a, i) => p.dot(...a, as[i] < 0 ? 'd' : as[i] ? 'b' : 'a', 6)).join('') + c.map((a, k) => `<path class="ln-${k ? 'b' : 'a'}" stroke-width="4" d="M${p.X(a[0]) - 9} ${p.Y(a[1]) - 9}l18 18m0 -18l-18 18"/>`).join(''), say[n] + same];
    } },
    pca: { title: 'Turn the axis to catch the most spread', min: 0, max: 180, step: 5, value: 100, label: 'Direction', unit: '°', draw(v) {
      const p = plane(), u = [Math.cos(rad(v)), Math.sin(rad(v))]; let s = p.seg(-5 * u[0], -5 * u[1], 5 * u[0], 5 * u[1], 'a'), q = 0, best = 0; const at = d => PTS.reduce((t, a) => t + (a[0] * Math.cos(rad(d)) + a[1] * Math.sin(rad(d))) ** 2, 0) / PTS.length; for (let d = 0; d < 180; d += 5) best = Math.max(best, at(d));
      for (const a of PTS) { const k = a[0] * u[0] + a[1] * u[1]; s += p.seg(...a, k * u[0], k * u[1], 'c') + p.dot(k * u[0], k * u[1], 'b', 4) + p.dot(...a, 'd', 4.5); } q = at(v);
      return [s, `Variance along this direction = ${f2(q)}. ${q > best - .005 ? 'This is the first principal component.' : `The best possible is about ${f2(best)}.`}`];
    } },
  };
})();
