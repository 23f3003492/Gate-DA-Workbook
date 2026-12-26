/* GATE DA Workbook. Plain JavaScript, no build step. Questions come from js/data.js, lessons from js/course.js. */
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
  const esc = s => String(s).replace(/[&<>"'`]/g, c => `&#${c.charCodeAt(0)};`);
  const say = s => { $('#live').textContent = s; };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const cls = id => [P.done[id]?.s, P.flag[id] && 'f'].filter(Boolean).join(' ');
  const describe = id => [STATUS[P.done[id]?.s || 'new'], P.flag[id] && 'bookmarked'].filter(Boolean).join(', ');
  const tally = qs => qs.reduce((t, q) => { const s = P.done[q.id]?.s; if (s) t[s]++; return t; }, { c: 0, w: 0, r: 0 });
  const topicsOf = b => window.COURSE[b].map(m => m.title);
  const doneIn = ids => ids.filter(id => P.done[id]).length;
  const nextLesson = b => LESSONS.find(l => (!b || l.b === b) && doneIn(l.ids) < l.ids.length);
  const qhref = (id, key) => `#/q/${id}${key ? '?in=' + key : ''}`;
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
    if (!room || box.closest('.fit').clientWidth / q.s[0] >= 0.36) return;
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
    const refer = q.r ? `<p class="refer">This question builds on <a href="${qhref(`${q.b}-${q.r}`, BY_ID[`${q.b}-${q.r}`].lesson.key)}">Question ${q.r}</a>.</p>` : '';
    const stem = `<button class="stem" type="button" data-act="zoom" aria-label="Enlarge question. ${esc(q.x)}" style="--u:${stemU(q)}">${crop(q, q.s[0], q.s[1], 0)}</button>`;
    let ans;
    if (q.t === 'NAT') {
      ans = `<div class="nat"><label for="nat">Your answer</label><input id="nat" type="text" inputmode="text" autocomplete="off" placeholder="Type a number" value="${esc(resp || '')}"${shown ? ' disabled' : ''}></div>`;
    } else {
      const multi = q.t === 'MSQ';
      ans = `<div class="opts" role="${multi ? 'group' : 'radiogroup'}" aria-label="Options" style="--u:${optU(q)}">` +
        (multi ? '<p class="hint">Select every option that applies.</p>' : '') +
        q.o.map(([L, y, w, h]) => {
          const on = (resp || '').includes(L), ok = q.a.includes(L);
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
  function zoom(q) {
    dlg.className = 'zoom';
    dlg.innerHTML = `<div class="pan" style="--u:${Math.max(0.5, BOOKS[q.b].scale * 1.25)}px" tabindex="0">${crop(q, q.s[0], q.s[1], 0)}</div><button class="btn" data-act="close">Close</button>`;
    dlg.showModal();
  }
  function ask(title, text, yes, fn) {
    dlg.className = '';
    dlg.innerHTML = `<h2>${title}</h2><p>${text}</p><div class="acts"><button class="btn main" data-act="yes">${yes}</button><button class="btn" data-act="close">Cancel</button></div>`;
    dlg.onYes = fn; dlg.showModal();
  }

  /* ---------- home ---------- */
  function home() {
    const started = Object.keys(P.done).length > 0, next = nextLesson(BY_ID[P.last]?.b) || nextLesson() || LESSONS[0];
    main.innerHTML = `<div class="wrap">
      <section class="hero"><div><h1>Learn it.<br>Then solve it.</h1>
        <p>GATE Data Science &amp; AI 2027 from the basics: ${LESSONS.length} short lessons in order, and ${ALL.length} questions that go from easy to hard. You only need school maths to begin.</p></div>
        <div class="acts"><a class="btn main" href="${next.href}">${started ? `Continue: ${esc(next.title)}` : 'Start with lesson 1'}</a><a class="btn" href="#/test">${T ? 'Resume mock test' : 'Take a mock test'}</a></div></section>
      <section class="sheet" aria-label="Answer sheet"><div class="cols">${Object.keys(BOOKS).map(b => {
        const qs = ALL.filter(q => q.b === b), t = tally(qs), n = k => qs.filter(q => q.t === k).length, todo = qs.find(q => !P.done[q.id]) || qs[0];
        return `<div class="col"><h2>${BOOKS[b].name}</h2><p class="meta">${n('MCQ')} MCQ, ${n('MSQ')} MSQ, ${n('NAT')} NAT</p>
          <div class="dots">${qs.map(q => `<a href="#/q/${q.id}" class="${cls(q.id)}" title="Question ${q.n}, ${q.p}" aria-label="Question ${q.n}, ${describe(q.id)}"></a>`).join('')}</div>
          <div class="acts"><span class="muted num">${t.c + t.w + t.r} of ${qs.length} done</span><a class="btn" href="#/q/${todo.id}">${t.c + t.w + t.r ? 'Next unanswered' : 'Start'}</a></div></div>`;
      }).join('')}</div>
      <div class="key"><span>Not attempted</span><span class="c">Correct</span><span class="w">Incorrect</span><span class="r">Answer viewed</span><span class="f">Bookmarked</span></div></section>
      <h2 class="sec">Your learning path</h2>
      <div class="topics">${Object.keys(BOOKS).map(b => `<div><h3>${BOOKS[b].name}</h3><ol>${window.COURSE[b].map((m, i) => {
        const ids = m.lessons.flatMap(l => l.ids), d = doneIn(ids);
        return `<li><a href="${m.lessons[0].href}"><span>${i + 1}. ${esc(m.title)}</span><span class="num">${d ? `${d} / ` : ''}${ids.length}</span></a></li>`;
      }).join('')}</ol></div>`).join('')}</div></div>`;
  }

  /* ---------- learn ---------- */
  function learn(b) {
    if (!BOOKS[b]) b = BY_ID[P.last]?.b || 'la';
    const next = nextLesson(b);
    main.innerHTML = `<div class="wrap"><div class="head"><h1>Learn</h1></div>
      <nav class="tabs" aria-label="Subjects">${Object.keys(BOOKS).map((k, i) => `<a href="#/learn/${k}"${k === b ? ' aria-current="page"' : ''}>${i + 1}. ${BOOKS[k].name}</a>`).join('')}</nav>
      <p class="lead">${BOOKS[b].why}</p>
      <ol class="path">${window.COURSE[b].map((m, i) => `<li class="card mod"><div><span class="step">${i + 1}</span><h2>${esc(m.title)}</h2><p class="muted">${esc(m.about)}</p></div>
        <ol>${m.lessons.map(l => { const d = doneIn(l.ids), n = l.ids.length; return `<li><a href="${l.href}"${l === next ? ' class="now"' : ''}><span class="tick${d === n ? ' full' : ''}" style="--p:${100 * d / n}%" aria-hidden="true"></span><span>${esc(l.title)}${l === next ? '<em>Up next</em>' : ''}</span><span class="muted">${d ? `${d} of ${n} done` : plural(n, 'question')}</span></a></li>`; }).join('')}</ol></li>`).join('')}</ol></div>`;
  }
  function lesson(l) {
    const at = LESSONS.indexOf(l), prev = LESSONS[at - 1], next = LESSONS[at + 1], t = tally(l.ids.map(x => BY_ID[x])), d = t.c + t.w + t.r;
    const go = l.ids.find(x => !P.done[x]) || l.ids[0];
    main.innerHTML = `<div class="wrap play"><article class="card note-card"><p class="crumb"><a href="#/learn/${l.b}">${BOOKS[l.b].name}</a> / ${esc(l.module.title)}</p>
      <h1>${esc(l.title)}</h1><p class="idea">${maths(l.idea)}</p>
      <h2>Key facts</h2><ul class="rules">${l.rules.map(r => `<li>${maths(r)}</li>`).join('')}</ul>
      <h2>Worked example</h2><p class="eg">${maths(l.example)}</p>
      <h2>Common mistake</h2><p>${maths(l.trap)}</p>
      <div class="hop">${prev ? `<a href="${prev.href}"><span>Previous lesson</span>${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="${next.href}"><span>Next lesson</span>${esc(next.title)}</a>` : ''}</div></article>
      <aside class="card rail"><h2>Practice</h2><p class="muted">${d ? `${d} of ${l.ids.length} done, ${t.c} correct.` : `${plural(l.ids.length, 'question')}, from easy to hard.`}</p>
        ${LEVELS.map((n, v) => { const ids = l.ids.filter(x => BY_ID[x].lv === v); return ids.length ? `<h3>${n}</h3><div class="rev">${ids.map(x => `<a class="bub ${cls(x)}" href="${qhref(x, l.key)}" aria-label="Question ${l.ids.indexOf(x) + 1}, ${describe(x)}">${l.ids.indexOf(x) + 1}</a>`).join('')}</div>` : ''; }).join('')}
        <a class="btn main" href="${qhref(go, l.key)}">${!d ? 'Start practice' : d < l.ids.length ? 'Continue practice' : 'Review questions'}</a></aside></div>`;
  }

  /* ---------- browse ---------- */
  let set = null, setLabel = '', setHref = '', setLesson = null;
  function browse(f) {
    const opt = (v, l, cur) => `<option value="${esc(v)}"${v === (cur || '') ? ' selected' : ''}>${esc(l)}</option>`;
    const topics = (f.b ? [f.b] : Object.keys(BOOKS)).map(b => `<optgroup label="${esc(BOOKS[b].name)}">${topicsOf(b).map(p => opt(p, p, f.p)).join('')}</optgroup>`).join('');
    main.innerHTML = `<div class="wrap"><div class="head"><h1>Questions</h1><p class="muted" id="count" role="status"></p></div>
      <form class="filters" id="filters" role="search">
        <select name="b" aria-label="Workbook">${opt('', 'All workbooks', f.b)}${Object.keys(BOOKS).map(b => opt(b, BOOKS[b].name, f.b)).join('')}</select>
        <select name="t" aria-label="Question type">${opt('', 'All types', f.t)}${Object.keys(TYPES).map(t => opt(t, t, f.t)).join('')}</select>
        <select name="p" aria-label="Topic">${opt('', 'All topics', f.p)}${topics}</select>
        <select name="l" aria-label="Level">${opt('', 'Any level', f.l)}${LEVELS.map((l, i) => opt(String(i + 1), l, f.l)).join('')}</select>
        <select name="s" aria-label="Status">${opt('', 'Any status', f.s)}${Object.keys(STATUS).map(s => opt(s, STATUS[s], f.s)).join('')}</select>
        <input name="q" type="search" placeholder="Search words or a number" aria-label="Search questions" value="${esc(f.q || '')}">
      </form><div id="results"></div></div>`;
    results(f);
  }
  function results(f, shown = 50) {
    const term = (f.q || '').trim().toLowerCase();
    const hits = ALL.filter(q => (!f.b || q.b === f.b) && (!f.t || q.t === f.t) && (!f.p || q.p === f.p) && (!f.l || q.lv + 1 === +f.l) &&
      (!f.s || (f.s === 'f' ? P.flag[q.id] : f.s === 'new' ? !P.done[q.id] : P.done[q.id]?.s === f.s)) &&
      (!term || (/^\d+$/.test(term) ? q.n === +term : term.split(/\s+/).every(w => q.find.includes(w)))));
    set = hits.map(q => q.id);
    setLesson = null; setLabel = [f.p || (f.b && BOOKS[f.b].name), f.l && LEVELS[f.l - 1], f.t, f.s && STATUS[f.s], term && `“${f.q.trim()}”`].filter(Boolean).join(', ') || 'All questions';
    setHref = link(f);
    $('#count').textContent = plural(hits.length, 'question');
    const el = $('#results');
    el.innerHTML = hits.length ? `<div class="list">${hits.slice(0, shown).map(q => `<a class="row" href="#/q/${q.id}" aria-label="${BOOKS[q.b].name} question ${q.n}, ${describe(q.id)}. ${esc(q.x.slice(0, 160))}">
        <span class="bub ${cls(q.id)}">${q.n}</span><span class="peek" style="--u:min(.4px, 100cqw / ${q.s[0]})">${crop(q, q.s[0], Math.min(q.s[1], 260), 0, true)}</span>
        <span class="side"><b>${esc(q.p)}</b>${f.b ? '' : BOOKS[q.b].name + ', '}${LEVELS[q.lv]}, ${q.t}</span></a>`).join('')}</div>${hits.length > shown ? '<button class="btn more" type="button">Show more questions</button>' : ''}`
      : `<div class="card empty"><p>No questions match these filters.</p><a class="btn" href="#/browse">Clear filters</a></div>`;
    const more = $('.more', el); if (more) more.onclick = () => results(f, shown + 100);
  }

  const PREV = '<span class="long">Previous</span><span class="short" aria-hidden="true">←</span>', NEXT = '<span class="long">Next</span><span class="short" aria-hidden="true">→</span>';

  /* ---------- practice ---------- */
  let cur = null, draft = '';
  function practice(id, key) {
    const q = BY_ID[id]; if (!q) return missing();
    if (LESSON[key]?.ids.includes(id)) { setLesson = LESSON[key]; set = setLesson.ids; setLabel = setLesson.title; setHref = setLesson.href; }
    else if (setLesson) { setLesson = null; set = null; }
    if (!set || !set.includes(id)) { set = ALL.filter(x => x.b === q.b).map(x => x.id); setLabel = BOOKS[q.b].name; setHref = link({ b: q.b }); }
    cur = q; draft = P.done[id]?.a || ''; P.last = id; keep();
    drawPractice();
  }
  function drawPractice() {
    const q = cur, d = P.done[q.id], i = set.indexOf(q.id), t = tally(set.map(x => BY_ID[x]));
    const top = $('.pal')?.scrollTop, L = setLesson, key = L?.key, after = L && LESSONS[LESSONS.indexOf(L) + 1];
    const bubble = (x, k) => `<a class="bub ${cls(x)}" href="${qhref(x, key)}"${x === q.id ? ' aria-current="true"' : ''} aria-label="${L ? 'Question ' + (k + 1) : BOOKS[BY_ID[x].b].name + ' question ' + BY_ID[x].n}, ${describe(x)}">${L ? k + 1 : BY_ID[x].n}</a>`;
    const pal0 = L ? LEVELS.map((n, v) => { const ids = set.filter(x => BY_ID[x].lv === v); return ids.length ? `<p class="lv">${n}</p>` + ids.map(x => bubble(x, set.indexOf(x))).join('') : ''; }).join('') : set.map(bubble).join('');
    const verdict = !d ? '' : d.s === 'c' ? `<p class="verdict c">Correct. The answer is ${answerText(q)}.</p>`
      : d.s === 'w' ? `<p class="verdict w">Incorrect. The answer is ${answerText(q)}.</p>` : `<p class="verdict r">The answer is ${answerText(q)}.</p>`;
    main.innerHTML = `<div class="wrap play"><article class="card">
      <div class="qhead"><h1>${BOOKS[q.b].name} ${q.n}</h1><span class="info">${esc(q.p)}, ${LEVELS[q.lv].toLowerCase()} level<br>${marksInfo(q)}</span><button class="btn${P.flag[q.id] ? ' flagged' : ''}" data-act="flag" aria-pressed="${!!P.flag[q.id]}">${P.flag[q.id] ? 'Bookmarked' : 'Bookmark'}</button></div>
      <div class="qbody">${questionBody(q, draft, !!d)}${verdict}</div>
      <div class="qfoot"><a class="btn" ${i > 0 ? `href="${qhref(set[i - 1], key)}"` : 'aria-disabled="true" style="visibility:hidden"'} aria-label="Previous">${PREV}</a><span class="gap"></span>
        ${d ? '<button class="btn" data-act="retry">Try again</button>' : '<button class="btn" data-act="show" aria-label="Show answer">Show<span class="long">&nbsp;answer</span></button><button class="btn main" data-act="check" aria-label="Check answer">Check<span class="long">&nbsp;answer</span></button>'}
        ${i < set.length - 1 ? `<a class="btn${d ? ' main' : ''}" href="${qhref(set[i + 1], key)}" aria-label="Next">${NEXT}</a>` : after ? `<a class="btn${d ? ' main' : ''}" href="${after.href}">Next lesson</a>` : ''}</div></article>
      <aside class="card rail"><h2>${esc(setLabel)}</h2><p class="muted">${i + 1} of ${set.length}. ${t.c} correct, ${t.w} incorrect. <a href="${esc(setHref)}">${L ? 'Read the lesson' : 'View list'}</a></p>${L ? '' : `<p class="muted">Stuck? Read <a href="${q.lesson.href}">${esc(q.lesson.title)}</a>.</p>`}
        <div class="pal">${pal0}</div>
        <p class="keys"><kbd>A</kbd> to <kbd>D</kbd> choose, <kbd>Enter</kbd> check, <kbd>←</kbd> <kbd>→</kbd> move, <kbd>Shift</kbd> <kbd>B</kbd> bookmark</p></aside></div>`;
    const pal = $('.pal'), c = $('[aria-current]', pal);
    if (top != null) pal.scrollTop = top;
    if (c.offsetTop - pal.offsetTop < pal.scrollTop || c.offsetTop - pal.offsetTop > pal.scrollTop + pal.clientHeight - 44) pal.scrollTop = c.offsetTop - pal.offsetTop - pal.clientHeight / 2;
    check.sync(); fitText();
  }
  function check() {
    if (P.done[cur.id] || !valid(cur, draft)) return;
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
    const pools = bs.map(b => shuffle(ALL.filter(q => q.b === b && !q.r && q.id !== 'ps-46'))); // ps-46: its table is missing from the source PDF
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
      <div class="qfoot"><button class="btn" data-go="${T.i - 1}"${T.i ? '' : ' disabled'} aria-label="Previous">${PREV}</button><button class="btn" data-act="clear">Clear</button><span class="gap"></span><button class="btn main" ${T.i < T.ids.length - 1 ? `data-go="${T.i + 1}">Next` : 'data-act="submit">Submit test'}</button></div></article>
      <aside class="card rail"><h2>Time left</h2><p class="clock" id="clock" role="timer"></p><p class="muted num" id="answered">${answered} of ${T.ids.length} answered</p>
        <div class="pal">${T.ids.map((x, i) => `<button type="button" class="bub ${valid(BY_ID[x], T.resp[x]) ? 'a' : ''} ${T.flag[x] ? 'f' : ''}" data-go="${i}"${i === T.i ? ' aria-current="true"' : ''} aria-label="Question ${i + 1}${valid(BY_ID[x], T.resp[x]) ? ', answered' : ''}${T.flag[x] ? ', marked for review' : ''}">${i + 1}</button>`).join('')}</div>
        <button class="btn" data-act="submit">Submit test</button></aside></div>`;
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
    setLesson = null; set = t.ids; setLabel = 'Mock test review'; setHref = `#/test/result/${i}`;
    main.innerHTML = `<div class="wrap stack"><div class="head"><h1>Test result</h1><a class="btn" href="#/test">New test</a></div>
      <dl class="card score" style="margin-top:0"><div><dt>Score</dt><dd>${t.score} <small>/ ${t.max}</small></dd></div><div><dt>Correct</dt><dd>${t.correct}</dd></div><div><dt>Incorrect</dt><dd>${tried - t.correct}</dd></div><div><dt>Not answered</dt><dd>${t.ids.length - tried}</dd></div><div><dt>Accuracy</dt><dd>${tried ? Math.round(100 * t.correct / tried) + '%' : 'None'}</dd></div></dl>
      ${Object.keys(BOOKS).filter(b => t.ids.some(id => BY_ID[id].b === b)).map(b => `<section class="card"><div class="qhead"><h2 style="font-size:1.1rem">${BOOKS[b].name}</h2></div><div class="rev">${t.ids.map((id, k) => BY_ID[id].b === b ? `<a class="bub big ${st(id)}" href="#/q/${id}" aria-label="Test question ${k + 1}, ${STATUS[st(id) || 'new']}">${k + 1}</a>` : '').join('')}</div></section>`).join('')}
      <p class="muted">Green is correct, red is incorrect, empty is not answered. Select a bubble to review the question.</p></div>`;
  }

  /* ---------- progress ---------- */
  function progress() {
    const t = tally(ALL), tried = t.c + t.w, flags = Object.keys(P.flag).length;
    main.innerHTML = `<div class="wrap stack"><div class="head"><h1>Progress</h1><button class="link" data-act="reset">Reset progress</button></div>
      <dl class="card score" style="margin-top:0"><div><dt>Answered</dt><dd>${tried} <small>/ ${ALL.length}</small></dd></div><div><dt>Accuracy</dt><dd>${tried ? Math.round(100 * t.c / tried) + '%' : 'None yet'}</dd></div><div><dt>To retry</dt><dd>${t.w ? `<a href="#/browse?s=w">${t.w}</a>` : 0}</dd></div><div><dt>Bookmarked</dt><dd>${flags ? `<a href="#/browse?s=f">${flags}</a>` : 0}</dd></div></dl>
      ${Object.keys(BOOKS).map(b => `<section class="card scroll"><table><thead><tr><th>${BOOKS[b].name}</th><th>Answered</th><th>Accuracy</th><th>Correct and incorrect</th></tr></thead><tbody>${topicsOf(b).map(p => {
        const qs = ALL.filter(q => q.b === b && q.p === p), s = tally(qs), n = s.c + s.w;
        return `<tr><th><a href="${esc(link({ b, p }))}">${esc(p)}</a></th><td>${n} / ${qs.length}</td><td>${n ? Math.round(100 * s.c / n) + '%' : '–'}</td><td><span class="bar" role="img" aria-label="${s.c} correct, ${s.w} incorrect"><i class="c" style="width:${100 * s.c / qs.length}%"></i><i class="w" style="width:${100 * s.w / qs.length}%"></i></span></td></tr>`;
      }).join('')}</tbody></table></section>`).join('')}
      <p class="muted">Progress is saved in this browser only.</p></div>`;
  }
  function missing() { main.innerHTML = '<div class="wrap"><div class="head"><h1>Page not found</h1></div><a class="btn" href="#/">Go to the answer sheet</a></div>'; }

  /* ---------- routing ---------- */
  let first = true;
  function route() {
    clearInterval(timer); if (dlg.open) dlg.close(); cur = null;
    const [path, qs] = location.hash.replace(/^#\/?/, '').split('?'), seg = path.split('/');
    const f = Object.fromEntries(new URLSearchParams(qs || ''));
    if (!BOOKS[f.b]) delete f.b; if (!STATUS[f.s]) delete f.s;
    if (!LEVELS[f.l - 1]) delete f.l;
    const nav = seg[0] === 'q' ? (LESSON[f.in] ? 'learn' : 'browse') : seg[0];
    document.querySelectorAll('[data-nav]').forEach(a => a.dataset.nav === nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    let title = '';
    if (!seg[0]) home();
    else if (seg[0] === 'browse') { title = 'Questions'; browse(f); }
    else if (seg[0] === 'q') { practice(seg[1], f.in); title = cur ? `${BOOKS[cur.b].name} ${cur.n}` : ''; }
    else if (seg[0] === 'learn') { const l = LESSON[seg.slice(1).join('.')]; if (seg[2] && !l) missing(); else { title = l ? l.title : 'Learn'; l ? lesson(l) : learn(seg[1]); } }
    else if (seg[0] === 'test') { title = 'Mock test'; seg[1] === 'run' ? run() : seg[1] === 'result' ? result(+seg[2]) : setup(); }
    else if (seg[0] === 'progress') { title = 'Progress'; progress(); }
    else missing();
    document.title = (title ? title + ' | ' : '') + 'GATE DA Workbook';
    scrollTo(0, 0); if (!first) main.focus({ preventScroll: true }); first = false;
  }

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
    zoom: () => zoom(cur), close: () => dlg.close(), yes: () => { const f = dlg.onYes; dlg.close(); f(); },
    check, flag,
    show: () => { P.done[cur.id] = { s: 'r', a: '' }; keep(); drawPractice(); say(`The answer is ${answerText(cur)}.`); },
    retry: () => { delete P.done[cur.id]; draft = ''; keep(); drawPractice(); },
    tflag: () => { T.flag[cur.id] ? delete T.flag[cur.id] : T.flag[cur.id] = 1; keepTest(); run(); },
    clear: () => { delete T.resp[cur.id]; keepTest(); run(); },
    submit: () => { const left = T.ids.filter(x => !valid(BY_ID[x], T.resp[x])).length; ask('Submit this test?', left ? `${plural(left, 'question')} not answered. You can’t change answers after submitting.` : 'You can’t change answers after submitting.', 'Submit test', finish); },
    reset: () => ask('Reset all progress?', 'This clears every answer, bookmark and past test saved in this browser. It can’t be undone.', 'Reset progress', () => { Object.assign(P, { done: {}, flag: {}, last: null, tests: [] }); keep(); progress(); }),
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act],[data-opt],[data-go]'); if (!el) { if (e.target === dlg) dlg.close(); return; }
    if (el.dataset.opt) pick(el.dataset.opt);
    else if (el.dataset.go) { T.i = +el.dataset.go; keepTest(); run(); scrollTo(0, 0); }
    else ACT[el.dataset.act]();
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'nat') { if (inTest()) { T.resp[cur.id] = e.target.value; keepTest(); testBubble(); } else { draft = e.target.value; check.sync(); } }
    const form = e.target.closest('#filters');
    if (form) {
      const f = Object.fromEntries(new FormData(form));
      if (e.target.name === 'b' && f.p && f.b && !topicsOf(f.b).includes(f.p)) f.p = '';
      history.replaceState(null, '', link(f)); e.target.name === 'b' ? (browse(f), $('[name=b]').focus()) : results(f);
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
      else { const n = set[set.indexOf(cur.id) + d]; if (n) location.hash = qhref(n, setLesson?.key); }
    } else if (L === 'B' && e.shiftKey) { if (!inTest()) flag(); }
    else if (/^[A-F]$/.test(L)) pick(L);
  });
  $('#theme').onclick = () => {
    const r = document.documentElement, dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    r.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('gda-theme', r.dataset.theme); } catch { /* storage unavailable */ }
  };
  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lastW && cur) { lastW = innerWidth; inTest() ? run() : drawPractice(); } });
  addEventListener('hashchange', route);
  route();
})();
