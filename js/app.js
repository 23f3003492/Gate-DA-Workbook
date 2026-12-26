/* GATE DA Workbook. Plain JavaScript, no build step. Questions come from js/data.js, lessons from
   js/course.js and js/extras.js, diagrams from js/figures.js, solutions from js/solutions.js. */
(() => {
  'use strict';

  const BOOKS = {
    la: { name: 'Linear Algebra', scale: 0.47, why: 'Start here. Vectors and matrices are the language that data and models are written in.' },
    ps: { name: 'Probability & Statistics', scale: 0.5, why: 'Next, learn to reason about uncertainty. You need school-level calculus for the continuous topics.' },
    ml: { name: 'Machine Learning', scale: 0.5, why: 'Finish here. Most topics use matrices, probability or both, so do the first two subjects before this one.' },
  };
  const TYPES = { MCQ: 'One correct option', MSQ: 'One or more correct options', NAT: 'Numerical answer' };
  const LEVELS = ['Basics', 'Standard', 'Challenge'];
  const STATUS = { new: 'Not attempted', c: 'Correct', w: 'Incorrect', r: 'Answer viewed', f: 'Bookmarked' };

  const ALL = [], BY_ID = {};
  for (const b in BOOKS) for (const q of window.QUESTIONS[b]) {
    q.b = b; q.id = `${b}-${q.n}`; q.find = `${q.p} ${q.x}`.toLowerCase();
    ALL.push(q); BY_ID[q.id] = q;
  }

  /* Every question belongs to one lesson and one level. */
  const LESSONS = [], LESSON = {};
  for (const b in BOOKS) window.COURSE[b].forEach((m, i) => m.lessons.forEach((l, j) => {
    Object.assign(l, { b, i, j, module: m, key: `${b}.${i + 1}.${j + 1}`, href: `#/learn/${b}/${i + 1}/${j + 1}`, ids: [] });
    l.levels.forEach((ns, v) => ns.forEach(n => { const q = BY_ID[`${b}-${n}`]; q.lesson = l; q.lv = v; q.p = m.title; q.find += ` ${m.title} ${l.title}`.toLowerCase(); l.ids.push(q.id); }));
    LESSON[l.key] = l; LESSONS.push(l);
  }));

  ALL.sort((x, y) => LESSONS.indexOf(x.lesson) - LESSONS.indexOf(y.lesson) || x.lesson.ids.indexOf(x.id) - y.lesson.ids.indexOf(y.id));

  /* ---------- storage ---------- */
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
  const P = Object.assign({ done: {}, flag: {}, last: null, tests: [] }, load('gda-progress', {}));
  let T = load('gda-test', null);
  const keep = () => save('gda-progress', P);
  const keepTest = () => T ? save('gda-test', T) : localStorage.removeItem('gda-test');

  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const main = $('#main'), dlg = $('#dlg');
  let installer = null;
  const esc = s => String(s).replace(/[&<>"'`]/g, c => `&#${c.charCodeAt(0)};`);
  const say = s => { $('#live').textContent = s; };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const cls = id => [P.done[id]?.s, P.flag[id] && 'f'].filter(Boolean).join(' ');
  const describe = id => [STATUS[P.done[id]?.s || 'new'], P.flag[id] && 'bookmarked'].filter(Boolean).join(', ');
  const tally = qs => qs.reduce((t, q) => { const s = P.done[q.id]?.s; if (s) t[s]++; return t; }, { c: 0, w: 0, r: 0 });
  const topicsOf = b => window.COURSE[b].map(m => m.title);
  const doneIn = ids => ids.filter(id => P.done[id]).length;
  const nextLesson = b => LESSONS.find(l => (!b || l.b === b) && doneIn(l.ids) < l.ids.length);
  const qhref = (id, test) => `#/q/${id}${test == null ? '' : '?test=' + test}`;
  /* Lesson text: _x and ^x become sub/superscripts, [a b; c d] a matrix, `…` maths. */
  const maths = s => esc(s).replace(/\[([^\[\]]*; [^\[\]]*)\]/g, (_, t) => { const r = t.split('; ').map(x => x.trim().split(/\s+/)); return `<span class="mat" style="grid-template-columns:repeat(${r[0].length},auto)">${r.flat().map(c => `<span>${c}</span>`).join('')}</span>`; })
    .replace(/_\{([^}]*)\}|_([^\s])/g, (_, a, b) => `<sub>${a || b}</sub>`).replace(/\^\{([^}]*)\}|\^([^\s])/g, (_, a, b) => `<sup>${a || b}</sup>`)
    .replace(/&#96;([^&]*(?:&(?!#96;)[^&]*)*)&#96;/g, '<span class="m">$1</span>');
  const link = o => '#/browse?' + new URLSearchParams(Object.entries(o).filter(([, v]) => v));

  function crop(q, w, h, y, lazy) {
    return `<span class="crop" style="--w:${w};--h:${h};--y:${y};--iw:${q.w};--ih:${q.h}"><img src="assets/q/${q.b}/${q.n}.webp" alt=""${lazy ? ' loading="lazy"' : ''}></span>`;
  }
  const stemU = q => `min(${BOOKS[q.b].scale}px, 100cqw / ${q.s[0]})`;
  const optU = q => { const w = Math.max(...q.o.map(o => o[2])); return `min(${BOOKS[q.b].scale}px, (100cqw - 92px) / ${w})`; };

  /* Accept one unit in the last printed decimal, or a little more so that
     an answer rounded to two decimals still matches a three-decimal key. */
  function num(s) {
    s = String(s).trim().replace(/[−–]/g, '-').replace(/,/g, '');
    const f = s.match(/^(-?[\d.]+)\s*\/\s*([\d.]+)$/);
    if (f) return +f[2] ? f[1] / f[2] : NaN;
    return s === '' ? NaN : Number(s);
  }
  function correct(q, r) {
    if (q.t !== 'NAT') return [...r].sort().join('') === q.a;
    const key = num(q.a), v = num(r), dec = (q.a.split('.')[1] || '').length;
    const tol = Math.max(dec ? 10 ** -dec : 0, Math.min(0.006, Math.abs(key) * 0.02));
    return Math.abs(v - key) <= tol + 1e-9;
  }
  for (const id in P.done) { const d = P.done[id], q = BY_ID[id]; if (q && d.a) d.s = correct(q, d.a) ? 'c' : 'w'; }
  const valid = (q, r) => q.t === 'NAT' ? Number.isFinite(num(r || '')) : !!r;
  const answerText = q => q.t === 'NAT' ? q.a : [...q.a].join(', ');

  /* ---------- phone layout ----------
     Questions are images of typeset lines. On a narrow screen, split each text
     line into words and let them wrap at a readable size. Figures, tables,
     matrices and centred equations stay whole and are scaled to fit. */
  const pics = {};
  const picture = src => pics[src] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  function segment(img, y0, w, h) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, -y0);
    const px = cx.getImageData(0, 0, w, h).data, ink = (x, y) => px[(y * w + x) * 4 + 1] < 190;
    const rows = Array.from({ length: h }, (_, y) => { let n = 0; for (let x = 0; x < w; x++) if (ink(x, y)) n++; return n; });
    const bands = [];
    for (let y = 0; y < h; y++) if (rows[y]) {
      const l = bands[bands.length - 1];
      if (l && y - l.b < 5) l.b = y + 1; else bands.push({ a: y, b: y + 1 });
    }
    for (const b of bands) {
      const cols = []; for (let x = 0; x < w; x++) { let v = false; for (let y = b.a; y < b.b && !v; y++) v = ink(x, y); cols.push(v); }
      b.words = [];
      for (let x = 0; x < w; x++) if (cols[x]) { const l = b.words[b.words.length - 1]; if (l && x - l.b < 7) l.b = x + 1; else b.words.push({ a: x, b: x + 1 }); }
      b.l = b.words[0].a; b.r = b.words[b.words.length - 1].b;
      let best = -1; for (let y = b.a + 2; y < b.b; y++) { const d = rows[y] + rows[y - 1] - (rows[y + 1] || 0) - (rows[y + 2] || 0); if (d > best && y + 3 <= h) { best = d; b.base = y + 1; } }
      b.text = b.b - b.a <= 62 && b.l < 75;
    }
    // Keep neighbouring non-text parts (a plot and its axis labels) together.
    return bands.reduce((out, b) => {
      const l = out[out.length - 1];
      if (l && !l.text && !b.text && b.a - l.b < 45) { l.b = b.b; l.l = Math.min(l.l, b.l); l.r = Math.max(l.r, b.r); } else out.push(b);
      return out;
    }, []);
  }
  async function reflow(el, q, y0, w, h) {
    const box = el.parentElement, room = box.classList.contains('opt') ? box.clientWidth - 72 : box.clientWidth, u = 0.42;
    if (!room || (box.closest('.fit') || box).clientWidth / q.s[0] >= 0.36) return;
    const src = `assets/q/${q.b}/${q.n}.webp`; let bands;
    try { bands = segment(await picture(src), y0, w, h); } catch { return; } // e.g. opened as a local file
    if (!el.isConnected) return;
    const piece = (a, t, bw, bh, k, extra) => `<span class="pc" style="width:${bw * k}px;height:${bh * k}px;background-image:url(${src});background-size:${q.w * k}px ${q.h * k}px;background-position:${-a * k}px ${-(y0 + t) * k}px;${extra}"></span>`;
    const right = Math.max(...bands.map(b => b.r)); let html = '', open = false, prev = null;
    for (const b of bands) {
      const fits = b.text && Math.max(...b.words.map(o => o.b - o.a)) * u <= room;
      if (!fits) {
        if (open) html += '</span>'; open = false; prev = null;
        const bw = b.r - b.l, k = Math.min(u, room / bw);
        html += `<span class="ln${b.l > 75 ? ' mid' : ''}">${piece(b.l, b.a, bw, b.b - b.a, k, '')}</span>`; continue;
      }
      if (!(open && prev && prev.r > right * 0.86 && b.a - prev.b < 26 && Math.abs(b.l - prev.l) < 40)) { if (open) html += '</span>'; html += '<span class="ln">'; open = true; }
      b.words.forEach((o, i) => {
        const gap = Math.min(14, i + 1 < b.words.length ? b.words[i + 1].a - o.b : 10);
        html += piece(o.a, b.a, o.b - o.a, b.b - b.a, u, `margin-right:${gap * u}px;vertical-align:${-(b.b - b.base) * u}px`);
      });
      prev = b;
    }
    el.innerHTML = html + (open ? '</span>' : ''); el.classList.add('flow');
  }
  function fitText() {
    if (!cur) return; const q = cur, stem = $('.stem .crop');
    if (stem) { stem.parentElement.style.width = '100%'; reflow(stem, q, 0, ...q.s); }
    document.querySelectorAll('.opt').forEach(o => { const [, y, w, h] = q.o.find(x => x[0] === o.dataset.opt); reflow($('.crop', o), q, y, w, h); });
  }

  /* ---------- question markup shared by practice and test ---------- */
  function questionBody(q, resp, shown) {
    const refer = q.r ? `<p class="refer">This question builds on <a href="#/q/${q.b}-${q.r}">an earlier question</a> (no. ${q.r} in the workbook).</p>` : '';
    const stem = `<div class="stem" role="img" aria-label="${esc(q.x)}" style="--u:${stemU(q)}">${crop(q, q.s[0], q.s[1], 0)}</div>`;
    let ans;
    if (q.t === 'NAT') {
      ans = `<div class="nat"><label for="nat">Your answer</label><input id="nat" type="text" inputmode="text" autocomplete="off" placeholder="Type a number" value="${esc(resp || '')}"${shown ? ' disabled' : ''}></div>`;
    } else {
      const multi = q.t === 'MSQ';
      ans = `<div class="opts" role="${multi ? 'group' : 'radiogroup'}" aria-label="Options" style="--u:${optU(q)}">` +
        (multi ? '<p class="hint">Select every option that applies.</p>' : '') +
        q.o.map(([L, y, w, h]) => {
          const on = (resp || '').includes(L), ok = !q.bad && q.a.includes(L);
          const c = shown ? (ok ? ' right' : on ? ' wrong' : '') : '';
          const tag = shown ? (ok ? (on ? 'Correct' : 'Correct answer') : on ? 'Your answer' : '') : '';
          return `<button type="button" class="opt${c}" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${on}" data-opt="${L}" aria-label="Option ${L}${tag ? ', ' + tag : ''}"${shown ? ' disabled' : ''}><span class="bub">${L}</span>${crop(q, w, h, y)}${tag ? `<span class="tag">${tag}</span>` : ''}</button>`;
        }).join('') + '</div>';
    }
    return `<div class="fit">${refer}${stem}${ans}</div>`;
  }
  const marksInfo = q => `${q.t}, ${TYPES[q.t].toLowerCase()}. ${plural(q.m, 'mark')}${q.t === 'MCQ' ? `, −${q.m}/3 if wrong` : ', no negative marking'}`;
  function choose(q, cur, L) {
    if (q.t === 'MCQ') return cur === L ? '' : L;
    return cur.includes(L) ? cur.replace(L, '') : [...cur, L].sort().join('');
  }
  function ask(title, text, yes, fn) {
    dlg.className = '';
    dlg.innerHTML = `<h2>${title}</h2><p>${text}</p><div class="acts"><button class="btn main" data-act="yes">${yes}</button><button class="btn" data-act="close">Cancel</button></div>`;
    dlg.onYes = fn; dlg.showModal();
  }

  const steps = t => t.split('\n').map(x => `<li>${maths(x)}</li>`).join('');
  /* Line art for each subject, drawn in white on its colour */
  const ART = {
    la: () => { let s = ''; for (let i = -6; i < 14; i++) s += `<path d="M${i * 34} 200L${i * 34 + 90} 0M0 ${i * 26 + 20}L320 ${i * 26 - 20}"/>`; return `<g opacity=".28">${s}</g><g stroke-width="5"><path d="M110 150L236 58M218 58h19v19M110 150l104 -13M200 126l15 11l-12 13"/></g>`; },
    ps: () => { const c = (m, w, h) => `<path d="M0 170${Array.from({ length: 41 }, (_, i) => `L${i * 8} ${(170 - h * Math.exp(-(((i * 8 - m) / w) ** 2))).toFixed(1)}`).join('')}"/>`; return `<g opacity=".4">${c(105, 70, 60)}${c(150, 58, 84)}${c(235, 40, 105)}</g><g stroke-width="5">${c(195, 48, 130)}</g>`; },
    ml: () => { const L = [[60, [50, 100, 150]], [160, [44, 81, 119, 156]], [260, [75, 125]]]; let s = '', d = ''; L.forEach(([x, ys], i) => ys.forEach(y => { d += `<circle cx="${x}" cy="${y}" r="11"/>`; if (L[i + 1]) L[i + 1][1].forEach(z => { s += `<path d="M${x + 11} ${y}L${L[i + 1][0] - 11} ${z}"/>`; }); })); return `<g opacity=".4">${s}</g><g stroke-width="5">${d}</g>`; },
  };
  const art = b => `<svg class="art" viewBox="0 0 320 200" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${ART[b]()}</svg>`;

  /* ---------- learn: home, subject, lesson ----------
     One path: Home > subject > lesson > questions. Every page below Home
     starts with a trail that shows where you are and leads back up. */
  const trail = (...steps) => `<nav class="crumb" aria-label="You are here">${steps.map(([t, h]) => h ? `<a href="${h}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`).join('<i aria-hidden="true">›</i>')}</nav>`;
  const meter = (d, n) => `<span class="meter" aria-hidden="true"><i style="width:${100 * d / n}%"></i></span>`;
  function home() {
    const started = Object.keys(P.done).length > 0, next = (started && nextLesson(BY_ID[P.last]?.b)) || nextLesson() || LESSONS[0];
    main.innerHTML = `<div class="wrap"><section class="hello"><h1>Learn GATE DA step by step</h1>
        <p>Pick a subject, read a short lesson, then solve its questions from easy to hard.</p></section>
      <section class="card resume"><div><p class="muted">${started ? 'Continue where you left off' : 'New here? Begin with this lesson'}</p><h2>${esc(next.title)}</h2><p class="muted">${BOOKS[next.b].name}</p></div><a class="btn main" href="${next.href}">${started ? 'Continue lesson' : 'Start lesson'}</a></section>
      <h2 class="sec">Subjects</h2>
      <div class="subjects">${Object.keys(BOOKS).map((b, i) => {
        const ids = ALL.filter(q => q.b === b).map(q => q.id), d = doneIn(ids);
        return `<section class="subject" data-sub="${b}">${art(b)}<h3>${i + 1}. ${BOOKS[b].name}</h3><p>${BOOKS[b].why}</p>
          <div class="foot-row">${meter(d, ids.length)}<p>${d} of ${ids.length} questions done</p><a class="btn" href="#/learn/${b}">See ${LESSONS.filter(l => l.b === b).length} lessons</a></div></section>`;
      }).join('')}</div>
      <section class="card take"><div><h2>Study without internet</h2><p class="muted" id="offmsg">Save every question on this device. It needs about 16 MB.</p></div><div class="acts"><button class="btn" data-act="install" id="install"${installer ? '' : ' hidden'}>Install as an app</button><button class="btn" data-act="offline" id="offline">Save for offline</button></div></section></div>`;
  }
  function subject(b) {
    const next = nextLesson(b);
    main.innerHTML = `<div class="wrap">${trail(['Home', '#/'], [BOOKS[b].name])}<section class="banner">${art(b)}<h1>${BOOKS[b].name}</h1><p>Do the topics from top to bottom. Choose a lesson to open it.</p>${meter(doneIn(ALL.filter(q => q.b === b).map(q => q.id)), ALL.filter(q => q.b === b).length)}</section>
      <ol class="path">${window.COURSE[b].map((m, i) => `<li class="card mod"><div><span class="step">${i + 1}</span><h2>${esc(m.title)}</h2><p class="muted">${esc(m.about)}</p></div>
        <ol>${m.lessons.map(l => { const d = doneIn(l.ids), n = l.ids.length; return `<li><a href="${l.href}"${l === next ? ' class="now"' : ''}><span class="tick${d === n ? ' full' : ''}" style="--p:${100 * d / n}%" aria-hidden="true"></span><span>${esc(l.title)}${l === next ? '<em>Up next</em>' : ''}</span><span class="muted">${d ? `${d} of ${n} done` : plural(n, 'question')}</span></a></li>`; }).join('')}</ol></li>`).join('')}</ol></div>`;
  }
  function lesson(l) {
    const n = l.ids.length, d = doneIn(l.ids), go = l.ids.find(x => !P.done[x]) || l.ids[0];
    const x = window.EXTRAS[l.key], fig = x.fig && window.FIGURES[x.fig];
    const label = !d ? `Solve the ${plural(n, 'question')}` : d < n ? `Continue at question ${l.ids.indexOf(go) + 1}` : 'Review the questions';
    main.innerHTML = `<div class="wrap">${trail(['Home', '#/'], [BOOKS[l.b].name, '#/learn/' + l.b], [l.title])}<div class="play"><article class="card note-card">
      <h1>${esc(l.title)}</h1><p class="idea">${maths(l.idea)}</p>
      ${fig ? `<figure class="fig" data-fig="${x.fig}"><h2>${fig.title}</h2><svg viewBox="0 0 440 270" role="img" aria-label="${esc(fig.title)}"></svg>
        <label><span>${fig.label}</span>${fig.button ? `<button class="btn" type="button" data-act="figstep">${fig.button}</button><input type="hidden" value="${fig.value}">` : `<input type="range" min="${fig.min}" max="${fig.max}" step="${fig.step}" value="${fig.value}">`}<output></output></label><figcaption aria-live="polite"></figcaption></figure>` : ''}
      <h2>Key facts</h2><ul class="rules">${l.rules.map(r => `<li>${maths(r)}</li>`).join('')}</ul>
      <h2>How to solve these questions</h2><ol class="how">${x.steps.map(t => `<li>${maths(t)}</li>`).join('')}</ol>
      <h2>Worked example</h2><p class="eg">${maths(l.example)}</p>
      <h2>Common mistake</h2><p>${maths(l.trap)}</p>
      <section class="quick"><h2>Quick check</h2><p>${maths(x.q)}</p><div class="acts">${x.opts.map((o, i) => `<button class="btn" type="button" data-qc="${i}">${maths(o)}</button>`).join('')}</div><p class="why" role="status"></p></section>
      <div class="then"><p>Finished reading?</p><a class="btn main" href="#/q/${go}">${label}</a></div></article>
      <aside class="card rail"><h2>Questions in this lesson</h2><p class="muted">${d} of ${n} done</p>
        ${LEVELS.map((name, v) => { const ids = l.ids.filter(x => BY_ID[x].lv === v); return ids.length ? `<h3>${name}</h3><div class="rev">${ids.map(x => `<a class="bub ${cls(x)}" href="#/q/${x}" aria-label="Question ${l.ids.indexOf(x) + 1}, ${describe(x)}">${l.ids.indexOf(x) + 1}</a>`).join('')}</div>` : ''; }).join('')}</aside></div></div>`;
    drawFig();
  }

  function drawFig() {
    const el = $('.fig'); if (!el) return;
    const g = window.FIGURES[el.dataset.fig], v = +$('input', el).value, [svg, cap] = g.draw(v);
    $('svg', el).innerHTML = svg; $('figcaption', el).textContent = cap; $('output', el).textContent = g.button ? `${v} of ${g.max}` : String(v).replace('-', '−') + (g.unit || '');
    if (g.button) $('button', el).textContent = v === g.max ? 'Start again' : g.button;
  }
  function quick(i) {
    const x = window.EXTRAS[location.hash.replace('#/learn/', '').split('/').join('.')], right = i === x.ok;
    document.querySelectorAll('[data-qc]').forEach((b, k) => { b.classList.toggle('yes', right && k === i); if (k === i && !right) b.classList.add('no'); });
    const w = $('.why'); w.className = 'why ' + (right ? 'c' : 'w'); w.innerHTML = right ? `Right. ${maths(x.why)}` : 'Not quite. Look at the key facts and try another answer.';
  }

  /* ---------- all questions ----------
     Topics on the left, that topic's questions on the right, in lesson order.
     f: b subject, p topic number, l level, t type, s status, q search words */
  const anyFilter = f => f.q || f.l || f.t || f.s;
  function matches(f) {
    const term = (f.q || '').trim().toLowerCase();
    return ALL.filter(q => (!f.t || q.t === f.t) && (!f.l || q.lv + 1 === +f.l) &&
      (!f.s || (f.s === 'f' ? P.flag[q.id] : f.s === 'new' ? !P.done[q.id] : P.done[q.id]?.s === f.s)) &&
      (!term || (/^\d+$/.test(term) ? q.n === +term : term.split(/\s+/).every(w => q.find.includes(w)))));
  }
  function browse(f) {
    if (!f.b && !anyFilter(f)) { f.b = 'la'; f.p = '1'; }
    const opt = (v, l, cur) => `<option value="${esc(v)}"${v === (cur || '') ? ' selected' : ''}>${esc(l)}</option>`;
    main.innerHTML = `<div class="wrap"><div class="head"><h1>All questions</h1></div><div class="lib">
      <div class="pickbar"><button class="btn" type="button" id="pick" aria-expanded="false" aria-controls="panel"><span id="picked"></span><span class="chg">Change topic</span></button></div>
      <nav class="card panel-nav" id="panel" aria-label="Topics"></nav>
      <div><form class="filters" id="filters" role="search">
        <input name="q" type="search" placeholder="Search all questions" aria-label="Search all questions by word or workbook number" value="${esc(f.q || '')}">
        <select name="l" aria-label="Level">${opt('', 'Any level', f.l)}${LEVELS.map((l, i) => opt(String(i + 1), l, f.l)).join('')}</select>
        <select name="t" aria-label="Question type">${opt('', 'Any type', f.t)}${Object.keys(TYPES).map(t => opt(t, t, f.t)).join('')}</select>
        <select name="s" aria-label="Status">${opt('', 'Any status', f.s)}${Object.keys(STATUS).map(s => opt(s, STATUS[s], f.s)).join('')}</select>
      </form><div id="results"></div></div></div></div>`;
    $('#pick').onclick = () => { const o = $('#panel').classList.toggle('open'); $('#pick').setAttribute('aria-expanded', o); if (o) scrollTo(0, $('.lib').getBoundingClientRect().top + scrollY - ($('.top').offsetHeight < 80 ? 70 : 0)); };
    results(f);
  }
  let peeks;
  function results(f, shown = f.p ? ALL.length : 40) {
    const pool = matches(f), inTopic = q => (!f.b || q.b === f.b) && (!f.p || q.lesson.i + 1 === +f.p), hits = pool.filter(inTopic);
    const topic = f.b && f.p && window.COURSE[f.b][f.p - 1], here = topic ? topic.title : f.b ? BOOKS[f.b].name : 'All topics';
    const item = (o, label, n, on) => `<a href="${esc(link({ ...f, b: '', p: '', ...o }))}"${on ? ' aria-current="true"' : ''}${n ? '' : ' class="none"'}><span>${esc(label)}</span><span class="num">${n}</span></a>`;
    $('#picked').textContent = here;
    $('#panel').innerHTML = (anyFilter(f) ? item({}, 'All topics', pool.length, !f.b) : '') + Object.keys(BOOKS).map(b => {
      const mine = pool.filter(q => q.b === b);
      return `<details${!f.b || f.b === b ? ' open' : ''}><summary>${BOOKS[b].name}<span class="num">${mine.length}</span></summary>${window.COURSE[b].map((m, i) => item({ b, p: i + 1 }, `${i + 1}. ${m.title}`, mine.filter(q => q.lesson.i === i).length, f.b === b && +f.p === i + 1)).join('')}</details>`;
    }).join('');
    const groups = []; for (const q of hits.slice(0, shown)) { const g = groups[groups.length - 1]; g && g.l === q.lesson ? g.qs.push(q) : groups.push({ l: q.lesson, qs: [q] }); }
    const row = q => `<a class="row" href="#/q/${q.id}" aria-label="Question ${q.lesson.ids.indexOf(q.id) + 1}, ${LEVELS[q.lv]}, ${describe(q.id)}. ${esc(q.x.slice(0, 160))}">
        <span class="bub ${cls(q.id)}">${q.lesson.ids.indexOf(q.id) + 1}</span><span class="peek" data-id="${q.id}" style="--u:min(.4px, 100cqw / ${q.s[0]})">${crop(q, q.s[0], Math.min(q.s[1], 260), 0, true)}</span>
        <span class="side"><b>${LEVELS[q.lv]}</b>${q.t}</span></a>`;
    const at = topic && window.COURSE[f.b].indexOf(topic), next = topic && window.COURSE[f.b][at + 1];
    $('#results').innerHTML = `<div class="topic-head"><div><h2>${esc(here)}</h2><p class="muted" role="status">${plural(hits.length, 'question')}${topic ? `, ${doneIn(hits.map(q => q.id))} done` : ''}</p></div>${anyFilter(f) ? `<a class="btn" href="${esc(link({ b: f.b, p: f.p }))}">Clear filters</a>` : ''}</div>` +
      (hits.length ? groups.map(g => `<section class="card group"><div class="ghead"><h3>${topic ? '' : `<span class="muted">${esc(g.l.module.title)}</span>`}${esc(g.l.title)}</h3><a href="${g.l.href}">Read lesson</a></div>${g.qs.map(row).join('')}</section>`).join('')
        : `<div class="card empty"><p>No questions here match your filters.</p></div>`) +
      (hits.length > shown ? '<button class="btn more" type="button">Show more questions</button>' : next ? `<a class="btn more" href="${esc(link({ ...f, p: at + 2 }))}">Next topic: ${esc(next.title)}</a>` : '');
    const more = $('button.more'); if (more) more.onclick = () => results(f, shown + 60);
    peeks?.disconnect();
    peeks = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; peeks.unobserve(e.target); const q = BY_ID[e.target.dataset.id]; reflow($('.crop', e.target), q, 0, q.s[0], Math.min(q.s[1], 260)); }), { rootMargin: '300px' });
    document.querySelectorAll('.peek').forEach(e => peeks.observe(e));
  }

  /* ---------- practice ----------
     A question always opens inside its lesson, wherever the link was.
     The one exception is reviewing a mock test (?test=n). */
  let cur = null, draft = '', set = [], test = null;
  function practice(id, t) {
    const q = BY_ID[id]; if (!q) return missing();
    test = P.tests[t]?.ids.includes(id) ? +t : null;
    set = test === null ? q.lesson.ids : P.tests[test].ids;
    cur = q; draft = P.done[id]?.a || ''; P.last = id; keep();
    drawPractice();
  }
  function drawPractice() {
    const q = cur, d = P.done[q.id], i = set.indexOf(q.id), L = q.lesson, n = i + 1, last = n === set.length, after = LESSONS[LESSONS.indexOf(L) + 1];
    const top = $('.pal')?.scrollTop, inTestReview = test !== null;
    const sol = window.SOLUTIONS[q.b][q.n], all = d && !inTestReview && doneIn(set) === set.length;
    const verdict = !d ? (q.bad ? '<p class="verdict r">This question has a printing mistake in the workbook, so it is not marked. You can still work it out and look at the answer.</p>' : '') : q.bad ? `<p class="verdict r">${q.bad}</p>` : d.s === 'c' ? `<p class="verdict c">Correct. The answer is ${answerText(q)}.</p>`
      : d.s === 'w' ? `<p class="verdict w">Incorrect. The answer is ${answerText(q)}.</p>` : `<p class="verdict r">The answer is ${answerText(q)}.</p>`;
    const bubble = x => `<a class="bub ${cls(x)}" href="${qhref(x, test)}"${x === q.id ? ' aria-current="true"' : ''} aria-label="Question ${set.indexOf(x) + 1}, ${describe(x)}">${set.indexOf(x) + 1}</a>`;
    const pal = inTestReview ? set.map(bubble).join('') : LEVELS.map((name, v) => { const ids = set.filter(x => BY_ID[x].lv === v); return ids.length ? `<p class="lv">${name}</p>${ids.map(bubble).join('')}` : ''; }).join('');
    const back = inTestReview ? ['Test result', '#/test/result/' + test] : [L.title, L.href];
    const fwd = !last ? [qhref(set[n], test), d ? 'Next question' : 'Skip'] : inTestReview ? [back[1], 'Back to result'] : after ? [after.href, 'Next lesson'] : ['#/', 'Back to Home'];
    main.innerHTML = `<div class="wrap">${inTestReview ? trail(['Mock test', '#/test'], back, [`Question ${n}`]) : trail(['Home', '#/'], [BOOKS[q.b].name, '#/learn/' + q.b], back, [`Question ${n}`])}
      <div class="play"><article class="card">
      <div class="qhead"><h1>Question ${n} of ${set.length}</h1><span class="info">${LEVELS[q.lv]} level<br>${marksInfo(q)}</span><button class="btn${P.flag[q.id] ? ' flagged' : ''}" data-act="flag" aria-pressed="${!!P.flag[q.id]}">${P.flag[q.id] ? 'Bookmarked' : 'Bookmark'}</button></div>
      <div class="qbody">${questionBody(q, draft, !!d)}${verdict}${!d ? '' : sol ? `<section class="sol"><h2>Solution</h2><ol>${steps(sol)}</ol></section>` : `<p class="nosol">There is no written solution for this question yet. The <a href="${L.href}">lesson notes</a> show the method.</p>`}
        ${all ? `<section class="done-all"><h2>Lesson complete</h2><p>You got ${tally(set.map(x => BY_ID[x])).c} of ${set.length} right in ${esc(L.title)}.</p>${after ? `<a class="btn" href="${after.href}">Go to ${esc(after.title)}</a>` : ''}</section>` : ''}</div>
      <div class="qfoot">${i ? `<a class="btn" href="${qhref(set[i - 1], test)}">Previous</a>` : ''}<span class="gap"></span>
        ${d ? '<button class="btn" data-act="retry">Try again</button>' : '<button class="btn" data-act="show">Show answer</button>' + (q.bad ? '' : '<button class="btn main" data-act="check">Check answer</button>')}
        <a class="btn${d ? ' main' : ''}" href="${fwd[0]}">${fwd[1]}</a></div></article>
      <aside class="card rail"><h2>${esc(back[0])}</h2><p class="muted">${doneIn(set)} of ${set.length} done</p>
        <div class="pal">${pal}</div><a class="btn" href="${back[1]}">${inTestReview ? 'Back to result' : 'Back to lesson notes'}</a>
        <p class="keys">Keyboard: <kbd>A</kbd> to <kbd>D</kbd> choose, <kbd>Enter</kbd> check, <kbd>←</kbd> <kbd>→</kbd> move</p>
        <p class="muted src">${BOOKS[q.b].name} workbook, no. ${q.n}</p></aside></div></div>`;
    const el = $('.pal'), c = $('[aria-current]', el);
    if (top != null) el.scrollTop = top;
    const y = c.offsetTop - el.offsetTop; if (y < el.scrollTop || y > el.scrollTop + el.clientHeight - 44) el.scrollTop = y - el.clientHeight / 2;
    check.sync(); fitText();
  }
  function check() {
    if (P.done[cur.id] || cur.bad || !valid(cur, draft)) return;
    const ok = correct(cur, draft);
    P.done[cur.id] = { s: ok ? 'c' : 'w', a: draft }; keep(); drawPractice();
    say(`${ok ? 'Correct' : 'Incorrect'}. The answer is ${answerText(cur)}.`);
  }
  check.sync = () => { const b = $('[data-act=check]'); if (b) b.disabled = !valid(cur, draft); };

  /* ---------- mock test ---------- */
  function setup() {
    if (T) return location.replace('#/test/run');
    const hist = P.tests.length ? `<section class="card"><div class="scroll"><table><thead><tr><th>Past tests</th><th>Questions</th><th>Correct</th><th>Score</th></tr></thead><tbody>${P.tests.map((t, i) => `<tr><th><a href="#/test/result/${i}">${new Date(t.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</a></th><td>${t.ids.length}</td><td>${t.correct}</td><td>${t.score} / ${t.max}</td></tr>`).join('')}</tbody></table></div></section>` : '';
    const radio = (name, vals, on, f) => vals.map(v => `<label><input type="radio" name="${name}" value="${v}"${v === on ? ' checked' : ''}><span>${f(v)}</span></label>`).join('');
    main.innerHTML = `<div class="wrap stack"><div class="head"><h1>Mock test</h1></div><form class="card panel" id="setup" style="margin-top:0">
      <fieldset><legend>Workbooks</legend><div class="picks">${Object.keys(BOOKS).map(b => `<label><input type="checkbox" name="b" value="${b}" checked><span>${BOOKS[b].name}</span></label>`).join('')}</div></fieldset>
      <fieldset><legend>Questions</legend><div class="picks">${radio('n', [10, 20, 30, 65], 20, v => v)}</div></fieldset>
      <fieldset><legend>Time limit</legend><div class="picks">${radio('m', [20, 45, 60, 180], 45, v => `${v} min`)}</div></fieldset>
      <p class="note">Questions are drawn at random. A wrong MCQ loses a third of its marks; MSQ and NAT have no negative marking. The Linear Algebra and Probability workbooks don’t list marks, so those questions count for 1 mark each.</p>
      <p class="err" id="err" role="alert" hidden>Choose at least one workbook.</p><button class="btn main">Start test</button></form>${hist}</div>`;
  }
  function startTest(fd) {
    const bs = fd.getAll('b'); if (!bs.length) { $('#err').hidden = false; return; }
    const n = +fd.get('n');
    const shuffle = a => { for (let i = a.length; i > 1;) { const j = Math.floor(Math.random() * i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const pools = bs.map(b => shuffle(ALL.filter(q => q.b === b && !q.r && !q.bad))); // q.bad: misprinted in the source PDF
    const ids = []; for (let i = 0; ids.length < n; i++) ids.push(pools[i % pools.length].pop().id);
    ids.sort((a, b) => bs.indexOf(BY_ID[a].b) - bs.indexOf(BY_ID[b].b));
    T = { ids, i: 0, resp: {}, flag: {}, end: Date.now() + fd.get('m') * 6e4 }; keepTest(); location.hash = '#/test/run';
  }
  let timer;
  function run() {
    if (!T) return location.replace('#/test');
    if (Date.now() >= T.end) return finish();
    const q = BY_ID[T.ids[T.i]], answered = T.ids.filter(x => valid(BY_ID[x], T.resp[x])).length;
    cur = q;
    main.innerHTML = `<div class="wrap play running"><article class="card">
      <div class="qhead"><h1>Question ${T.i + 1} of ${T.ids.length}</h1><span class="info">${BOOKS[q.b].name}<br>${marksInfo(q)}</span><button class="btn${T.flag[q.id] ? ' flagged' : ''}" data-act="tflag" aria-pressed="${!!T.flag[q.id]}">${T.flag[q.id] ? 'Marked for review' : 'Mark for review'}</button></div>
      <div class="qbody">${questionBody(q, T.resp[q.id], false)}</div>
      <div class="qfoot"><button class="btn" data-go="${T.i - 1}"${T.i ? '' : ' disabled'}>Previous</button><button class="btn" data-act="clear">Clear answer</button><span class="gap"></span><button class="btn main" ${T.i < T.ids.length - 1 ? `data-go="${T.i + 1}">Next question` : 'data-act="submit">Submit test'}</button></div></article>
      <aside class="card rail"><h2>Time left</h2><p class="clock" id="clock" role="timer"></p><p class="muted num" id="answered">${answered} of ${T.ids.length} answered</p>
        <div class="pal">${T.ids.map((x, i) => `<button type="button" class="bub ${valid(BY_ID[x], T.resp[x]) ? 'a' : ''} ${T.flag[x] ? 'f' : ''}" data-go="${i}"${i === T.i ? ' aria-current="true"' : ''} aria-label="Question ${i + 1}${valid(BY_ID[x], T.resp[x]) ? ', answered' : ''}${T.flag[x] ? ', marked for review' : ''}">${i + 1}</button>`).join('')}</div>
        <button class="btn" data-act="submit">Submit test</button></aside></div>`;
    const now = $('.pal [aria-current]'); $('.pal').scrollLeft = now.offsetLeft - $('.pal').offsetLeft - $('.pal').clientWidth / 2;
    fitText(); tick(); clearInterval(timer); timer = setInterval(tick, 500);
  }
  function tick() {
    const el = $('#clock'); if (!el || !T) return clearInterval(timer);
    const s = Math.max(0, Math.ceil((T.end - Date.now()) / 1000)), p = n => String(n).padStart(2, '0');
    el.textContent = `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
    el.classList.toggle('low', s < 120);
    if (!s) finish();
  }
  function finish() {
    clearInterval(timer); if (dlg.open) dlg.close();
    let got = 0, max = 0, right = 0;
    for (const id of T.ids) {
      const q = BY_ID[id], r = T.resp[id]; max += q.m;
      if (!valid(q, r)) continue;
      const ok = correct(q, r); if (ok) { got += q.m; right++; } else if (q.t === 'MCQ') got -= q.m / 3;
      P.done[id] = { s: ok ? 'c' : 'w', a: r };
    }
    P.tests.unshift({ at: Date.now(), ids: T.ids, resp: T.resp, score: +got.toFixed(2), max, correct: right }); P.tests.length = Math.min(P.tests.length, 20);
    T = null; keepTest(); keep(); location.hash = '#/test/result/0';
  }
  function result(i) {
    const t = P.tests[i]; if (!t) return missing();
    const st = id => !valid(BY_ID[id], t.resp[id]) ? '' : correct(BY_ID[id], t.resp[id]) ? 'c' : 'w';
    const tried = t.ids.filter(st).length;
    main.innerHTML = `<div class="wrap stack">${trail(['Mock test', '#/test'], ['Test result'])}<div class="head" style="margin-top:0"><h1>Test result</h1><a class="btn" href="#/test">Take another test</a></div>
      <dl class="card score" style="margin-top:0"><div><dt>Score</dt><dd>${t.score} <small>/ ${t.max}</small></dd></div><div><dt>Correct</dt><dd>${t.correct}</dd></div><div><dt>Incorrect</dt><dd>${tried - t.correct}</dd></div><div><dt>Not answered</dt><dd>${t.ids.length - tried}</dd></div><div><dt>Accuracy</dt><dd>${tried ? Math.round(100 * t.correct / tried) + '%' : 'None'}</dd></div></dl>
      ${Object.keys(BOOKS).filter(b => t.ids.some(id => BY_ID[id].b === b)).map(b => `<section class="card"><div class="qhead"><h2 style="font-size:1.1rem">${BOOKS[b].name}</h2></div><div class="rev">${t.ids.map((id, k) => BY_ID[id].b === b ? `<a class="bub big ${st(id)}" href="${qhref(id, i)}" aria-label="Test question ${k + 1}, ${STATUS[st(id) || 'new']}">${k + 1}</a>` : '').join('')}</div></section>`).join('')}
      <p class="muted">Green is correct, red is incorrect, empty is not answered. Choose a number to review that question.</p></div>`;
  }

  /* ---------- progress ---------- */
  function progress() {
    const t = tally(ALL), tried = t.c + t.w, flags = Object.keys(P.flag).length;
    main.innerHTML = `<div class="wrap stack"><div class="head"><h1>Progress</h1><button class="link" data-act="reset">Reset progress</button></div>
      <dl class="card score" style="margin-top:0"><div><dt>Answered</dt><dd>${tried} <small>/ ${ALL.length}</small></dd></div><div><dt>Accuracy</dt><dd>${tried ? Math.round(100 * t.c / tried) + '%' : 'None yet'}</dd></div><div><dt>Incorrect</dt><dd>${t.w}</dd></div><div><dt>Bookmarked</dt><dd>${flags}</dd></div></dl>
      ${t.w || flags ? `<div class="acts">${t.w ? '<a class="btn" href="#/browse?s=w">See incorrect questions</a>' : ''}${flags ? '<a class="btn" href="#/browse?s=f">See bookmarked questions</a>' : ''}</div>` : ''}
      ${Object.keys(BOOKS).map(b => `<section class="card scroll"><table><thead><tr><th>${BOOKS[b].name}</th><th>Answered</th><th>Accuracy</th><th class="wide">Correct and incorrect</th></tr></thead><tbody>${topicsOf(b).map(p => {
        const qs = ALL.filter(q => q.b === b && q.p === p), s = tally(qs), n = s.c + s.w;
        return `<tr><th>${esc(p)}</th><td>${n} / ${qs.length}</td><td>${n ? Math.round(100 * s.c / n) + '%' : '–'}</td><td class="wide"><span class="bar" role="img" aria-label="${s.c} correct, ${s.w} incorrect"><i class="c" style="width:${100 * s.c / qs.length}%"></i><i class="w" style="width:${100 * s.w / qs.length}%"></i></span></td></tr>`;
      }).join('')}</tbody></table></section>`).join('')}
      <p class="muted">Progress is saved in this browser only.</p></div>`;
  }
  function missing() { main.innerHTML = '<div class="wrap"><div class="head"><h1>Page not found</h1></div><a class="btn" href="#/">Go to Home</a></div>'; }

  /* ---------- routing ---------- */
  let first = true;
  function route() {
    clearInterval(timer); if (dlg.open) dlg.close(); cur = null;
    const [path, qs] = location.hash.replace(/^#\/?/, '').split('?'), seg = path.split('/');
    const f = Object.fromEntries(new URLSearchParams(qs || ''));
    if (!BOOKS[f.b]) delete f.b; if (!STATUS[f.s]) delete f.s;
    if (!LEVELS[f.l - 1]) delete f.l; if (!f.b || !window.COURSE[f.b][f.p - 1]) delete f.p;
    const colour = seg[0] === 'learn' ? seg[1] : seg[0] === 'q' ? BY_ID[seg[1]]?.b : f.b;
    document.documentElement.dataset.sub = BOOKS[colour] ? colour : 'home'; document.body.classList.toggle('testing', location.hash.startsWith('#/test/run'));
    const nav = !seg[0] ? 'learn' : seg[0] === 'q' ? (f.test ? 'test' : 'learn') : seg[0];
    document.querySelectorAll('[data-nav]').forEach(a => a.dataset.nav === nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    let title = '';
    if (!seg[0]) home();
    else if (seg[0] === 'browse') { title = 'All questions'; browse(f); }
    else if (seg[0] === 'q') { practice(seg[1], f.test); title = cur ? `Question ${set.indexOf(cur.id) + 1}, ${cur.lesson.title}` : ''; }
    else if (seg[0] === 'learn') { const l = LESSON[seg.slice(1).join('.')]; if (l) { title = l.title; lesson(l); } else if (BOOKS[seg[1]] && !seg[2]) { title = BOOKS[seg[1]].name; subject(seg[1]); } else if (!seg[1]) location.replace('#/'); else missing(); }
    else if (seg[0] === 'test') { title = 'Mock test'; seg[1] === 'run' ? run() : seg[1] === 'result' ? result(+seg[2]) : setup(); }
    else if (seg[0] === 'progress') { title = 'Progress'; progress(); }
    else missing();
    document.title = (title ? title + ' | ' : '') + 'GATE DA Workbook';
    scrollTo(0, 0); if (!first) main.focus({ preventScroll: true }); first = false;
  }

  /* ---------- offline and install ---------- */
  async function saveOffline() {
    const msg = $('#offmsg'), btn = $('#offline');
    btn.disabled = true; msg.textContent = 'Getting ready';
    // The first visit may still be setting up the offline copy, so wait for it.
    const ready = 'caches' in window && 'serviceWorker' in navigator && location.protocol.startsWith('http') &&
      await Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(r, 20000))]);
    if (!ready) { msg.textContent = 'This browser cannot save the site. Try Chrome, Edge or Safari, outside a private window.'; btn.disabled = false; return; }
    let n = 0, failed = 0; const box = await caches.open('gda-questions'), have = new Set((await box.keys()).map(r => new URL(r.url).pathname));
    const todo = ALL.map(q => new URL(`assets/q/${q.b}/${q.n}.webp`, location.href.split('#')[0])).filter(u => !have.has(u.pathname)), total = todo.length;
    const worker = async () => { while (todo.length) { const u = todo.pop(); try { const res = await fetch(u); if (!res.ok) throw 0; if (!navigator.serviceWorker.controller) await box.put(u, res); } catch { failed++; } n++; if (n % 20 === 0) msg.textContent = `Saving question ${n} of ${total}`; } };
    await Promise.all(Array.from({ length: 6 }, worker));
    if (!msg.isConnected) return; btn.disabled = false;
    msg.textContent = failed ? `${plural(failed, 'question')} could not be saved. Check your connection and try again.` : 'Saved. You can now open every lesson and question without internet.';
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; const b = $('#install'); if (b) b.hidden = false; });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

  /* ---------- events ---------- */
  const inTest = () => location.hash.startsWith('#/test/run');
  function pick(L) {
    if (!cur || cur.t === 'NAT' || !cur.o.some(o => o[0] === L)) return;
    if (inTest()) { T.resp[cur.id] = choose(cur, T.resp[cur.id] || '', L); keepTest(); marks(T.resp[cur.id]); }
    else if (!P.done[cur.id]) { draft = choose(cur, draft, L); marks(draft); check.sync(); }
  }
  function marks(r) {
    document.querySelectorAll('.opt').forEach(o => o.setAttribute('aria-checked', r.includes(o.dataset.opt)));
    if (inTest()) testBubble();
  }
  function testBubble() {
    $('.pal [aria-current]')?.classList.toggle('a', valid(cur, T.resp[cur.id]));
    $('#answered').textContent = `${T.ids.filter(x => valid(BY_ID[x], T.resp[x])).length} of ${T.ids.length} answered`;
  }
  function flag() { P.flag[cur.id] ? delete P.flag[cur.id] : P.flag[cur.id] = 1; keep(); drawPractice(); say(P.flag[cur.id] ? 'Bookmarked' : 'Bookmark removed'); }
  const ACT = {
    close: () => dlg.close(), yes: () => { const f = dlg.onYes; dlg.close(); f(); },
    check, flag,
    figstep: () => { const i = $('.fig input'), g = window.FIGURES[$('.fig').dataset.fig]; i.value = +i.value >= g.max ? 0 : +i.value + 1; drawFig(); },
    install: async () => { if (!installer) return; installer.prompt(); await installer.userChoice; installer = null; $('#install').hidden = true; },
    offline: saveOffline,
    show: () => { P.done[cur.id] = { s: 'r', a: '' }; keep(); drawPractice(); say(cur.bad || `The answer is ${answerText(cur)}.`); },
    retry: () => { delete P.done[cur.id]; draft = ''; keep(); drawPractice(); },
    tflag: () => { T.flag[cur.id] ? delete T.flag[cur.id] : T.flag[cur.id] = 1; keepTest(); run(); },
    clear: () => { delete T.resp[cur.id]; keepTest(); run(); },
    submit: () => { const left = T.ids.filter(x => !valid(BY_ID[x], T.resp[x])).length; ask('Submit this test?', left ? `${plural(left, 'question')} not answered. You can’t change answers after submitting.` : 'You can’t change answers after submitting.', 'Submit test', finish); },
    reset: () => ask('Reset all progress?', 'This clears every answer, bookmark and past test saved in this browser. It can’t be undone.', 'Reset progress', () => { Object.assign(P, { done: {}, flag: {}, last: null, tests: [] }); keep(); progress(); }),
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act],[data-opt],[data-go],[data-qc]'); if (!el) { if (e.target === dlg) dlg.close(); return; }
    if (el.dataset.qc) quick(+el.dataset.qc);
    else if (el.dataset.opt) pick(el.dataset.opt);
    else if (el.dataset.go) { T.i = +el.dataset.go; keepTest(); run(); scrollTo(0, 0); }
    else ACT[el.dataset.act]();
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'nat') { if (inTest()) { T.resp[cur.id] = e.target.value; keepTest(); testBubble(); } else { draft = e.target.value; check.sync(); } }
    if (e.target.closest('.fig')) drawFig();
    const form = e.target.closest('#filters');
    if (form) {
      const f = Object.fromEntries(new FormData(form)), now = Object.fromEntries(new URLSearchParams(location.hash.split('?')[1] || ''));
      // Searching looks everywhere. Other filters stay inside the chosen topic.
      if (e.target.name !== 'q' || !f.q) { f.b = now.b || (now.q || anyFilter(now) ? '' : 'la'); f.p = now.p || (now.b || now.q || anyFilter(now) ? '' : '1'); }
      if (!f.b && !anyFilter(f)) { f.b = 'la'; f.p = '1'; }
      history.replaceState(null, '', link(f)); results(f);
    }
  });
  document.addEventListener('submit', e => { if (e.target.id === 'setup') { e.preventDefault(); startTest(new FormData(e.target)); } else if (e.target.id === 'filters') e.preventDefault(); });
  document.addEventListener('keydown', e => {
    if (!cur || dlg.open || e.ctrlKey || e.metaKey || e.altKey) return;
    const typing = e.target.matches('input,select');
    if (e.key === 'Enter') { if (!inTest() && (typing || !e.target.closest('a,button:not(.opt)'))) { if (!P.done[cur.id] && valid(cur, draft)) { e.preventDefault(); check(); } } return; }
    if (typing) return;
    const L = e.key.toUpperCase();
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const d = e.key === 'ArrowRight' ? 1 : -1;
      if (inTest()) { if (T.ids[T.i + d]) { T.i += d; keepTest(); run(); } }
      else { const n = set[set.indexOf(cur.id) + d]; if (n) location.hash = qhref(n, test); }
    } else if (/^[A-F]$/.test(L)) pick(L);
  });
  $('#theme').onclick = () => {
    const r = document.documentElement, dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    r.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('gda-theme', r.dataset.theme); } catch { /* storage unavailable */ }
  };
  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lastW && cur) { lastW = innerWidth; inTest() ? run() : drawPractice(); } });
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  addEventListener('hashchange', () => { if (document.startViewTransition && !calm.matches && !document.hidden) { const t = document.startViewTransition(route); t.ready.catch(() => {}); t.finished.catch(() => {}); } else route(); });
  route();
})();
