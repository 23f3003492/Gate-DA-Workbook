/* GATE DA Workbook. Plain JavaScript, no build step. Questions: js/data.js, topics and
   levels: js/topics.js, worked solutions: js/solutions.js. */
(() => {
  'use strict';
  // An old saved page with new scripts: load the page again, once.
  if (!window.RICH || !QUESTIONS.db) { if (!sessionStorage.again) { sessionStorage.again = 1; location.reload(); } return; }
  sessionStorage.removeItem('again');

  const BOOKS = {
    la: { name: 'Linear Algebra', short: 'Algebra', scale: 0.036, file: 'linear-algebra', pages: 67, size: '0.4 MB' },
    ps: { name: 'Probability & Statistics', short: 'Probability', scale: 0.036, file: 'probability-statistics', pages: 69, size: '0.5 MB' },
    ml: { name: 'Machine Learning', short: 'ML', scale: 0.034, file: 'machine-learning', pages: 84, size: '5 MB' },
    db: { name: 'Databases & Warehousing', short: 'DBMS', scale: 0.034, file: 'databases-warehousing', pages: 97, size: '1.1 MB' },
  };
  const { rich, inline, plain } = window.RICH;
  const TYPES = { MCQ: 'One correct option', MSQ: 'One or more correct options', NAT: 'Numerical answer' };
  const LEVELS = ['Basics', 'Standard', 'Challenge'];
  const STATUS = { new: 'Not attempted', c: 'Correct', w: 'Incorrect', r: 'Answer viewed', f: 'Bookmarked' };

  const ALL = [], BY_ID = {};
  for (const b in BOOKS) for (const q of window.QUESTIONS[b]) {
    q.b = b; q.id = `${b}-${q.n}`; q.find = `${q.p} ${q.x} ${q.text ? q.o.map(o => plain(o[1])).join(' ') + ' ' + (q.src || '') : ''}`.toLowerCase();
    ALL.push(q); BY_ID[q.id] = q;
  }

  /* Topics in study order. Inside a topic: Basics first, then Standard, then Challenge. */
  const TOPS = [];
  for (const b in BOOKS) window.TOPICS[b].forEach(([title, parts], i) => {
    const t = { b, i, title, key: `${b}.${i + 1}`, ids: [] };
    LEVELS.forEach((_, v) => parts.forEach(p => p[v + 1].forEach(n => {
      const q = BY_ID[`${b}-${n}`]; q.topic = t; q.part = p[0]; q.lv = v; q.no = t.ids.push(q.id); q.find += ` ${title} ${p[0]}`.toLowerCase();
    })));
    TOPS.push(t);
  });
  ALL.sort((x, y) => TOPS.indexOf(x.topic) - TOPS.indexOf(y.topic) || x.no - y.no);

  /* ---------- storage ---------- */
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
  const P = Object.assign({ done: {}, flag: {}, last: null, tests: [] }, load('gda-progress', {}));
  let T = load('gda-test', null);
  // Questions can be taken out of a workbook: drop them from saved tests and bookmarks.
  const known = id => BY_ID[id];
  P.tests = P.tests.map(t => ({ ...t, ids: t.ids.filter(known) })).filter(t => t.ids.length);
  for (const id in P.flag) if (!known(id)) delete P.flag[id];
  if (T && !T.ids.every(known)) T = null;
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
  const topicsOf = b => TOPS.filter(t => t.b === b);
  const doneIn = ids => ids.filter(id => P.done[id]).length;
  const nextIn = ids => ids.find(id => !P.done[id]);
  const qhref = (id, test) => `#/q/${id}${test == null ? '' : '?test=' + test}`;
  /* Solution text: _x and ^x become sub/superscripts, [a b; c d] a matrix, `…` maths. */
  const maths = s => esc(s).replace(/\[([^\[\]]*; [^\[\]]*)\]/g, (_, t) => { const r = t.split('; ').map(x => x.trim().split(/\s+/)); return `<span class="mat" style="grid-template-columns:repeat(${r[0].length},auto)">${r.flat().map(c => `<span>${c}</span>`).join('')}</span>`; })
    .replace(/_\{([^}]*)\}|_([^\s])/g, (_, a, b) => `<sub>${a || b}</sub>`).replace(/\^\{([^}]*)\}|\^([^\s])/g, (_, a, b) => `<sup>${a || b}</sup>`)
    .replace(/&#96;([^&]*(?:&(?!#96;)[^&]*)*)&#96;/g, '<span class="m">$1</span>');
  const link = o => '#/browse?' + new URLSearchParams(Object.entries(o).filter(([, v]) => v));

  const pdf = (b, page) => `workbooks/${BOOKS[b].file}-workbook.pdf${page ? '#page=' + page : ''}`;
  const pic = q => `assets/q/${q.b}/${q.f || q.n}.webp`;
  function crop(q, w, h, y, lazy) {
    return `<span class="crop" style="--w:${w};--h:${h};--y:${y};--iw:${q.w};--ih:${q.h}"><img src="${pic(q)}" alt=""${lazy ? ' loading="lazy"' : ''}></span>`;
  }
  const stemU = q => `min(${BOOKS[q.b].scale}rem, 100cqw / ${q.s[0]})`;
  /* Short options sit two by two: "duo" where there is room, "tiny" on phones as well. */
  const optW = q => Math.max(...q.o.map(o => o[2]));
  const optLen = q => Math.max(...q.o.map(o => plain(o[1]).length));
  const pairs = q => q.text ? (optLen(q) <= 11 ? ' duo tiny' : optLen(q) <= 26 ? ' duo' : '') : q.o.length % 2 ? '' : optW(q) <= 185 ? ' duo tiny' : optW(q) * BOOKS[q.b].scale * 16 <= 280 ? ' duo' : '';
  const optU = q => `--u1:min(${BOOKS[q.b].scale}rem, (100cqw - 92px) / ${optW(q)});--u2:min(${BOOKS[q.b].scale}rem, (50cqw - 98px) / ${optW(q)})`;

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
    /* Words of one line. "above" and "below" are the cuts to its neighbours, if it was cut out. */
    const line = (a, b, above, below) => {
      const on = (x, y) => ink(x, y) && (!above || y > above[x]) && (!below || y < below[x]), words = [], count = new Array(h + 3).fill(0);
      for (let x = 0; x < w; x++) {
        let t = -1, e = 0; for (let y = a; y < b; y++) if (on(x, y)) { if (t < 0) t = y; e = y + 1; count[y]++; }
        if (t < 0) continue;
        const l = words[words.length - 1]; if (l && x - l.b < 7) { l.b = x + 1; l.t = Math.min(l.t, t); l.e = Math.max(l.e, e); } else words.push({ a: x, b: x + 1, t, e });
      }
      if (!words.length) return null;
      const o = { a: Math.min(...words.map(q => q.t)), b: Math.max(...words.map(q => q.e)), l: words[0].a, r: words[words.length - 1].b, words };
      let best = -1; for (let y = o.a + 2; y < o.b; y++) { const d = count[y] + count[y - 1] - count[y + 1] - count[y + 2]; if (d > best && y + 3 <= h) { best = d; o.base = y + 1; } }
      const tall = o.b - o.a > 62;
      if (tall) { // a matrix or fraction inside a sentence: keep everything between two brackets in one piece
        const full = (q, x) => { let n = 0; for (let y = q.t; y < q.e; y++) if (on(x, y)) n++; return n >= (q.e - q.t) * 0.7; };
        const edge = (q, x) => { for (let k = 0; k < 9; k++) if (full(q, x + k)) return true; return false; };
        const big = q => q.e - q.t > 62, slim = q => q.b - q.a < 20, opens = q => big(q) && (slim(q) || (edge(q, q.a) && !edge(q, q.b - 9))), shuts = q => big(q) && (slim(q) || edge(q, q.b - 9));
        const out = [];
        for (let k = 0; k < words.length; k++) {
          let q = words[k], end = opens(q) ? words.findIndex((z, m) => m > k && shuts(z)) : -1;
          if (end > 0) { q = { a: q.a, b: words[end].b, t: Math.min(...words.slice(k, end + 1).map(z => z.t)), e: Math.max(...words.slice(k, end + 1).map(z => z.e)) }; k = end; }
          out.push(q);
        }
        o.words = out;
      }
      o.tight = tall || !!above || !!below;
      o.text = o.l < 75 && (!tall || (o.words.length > 3 && o.words.filter(q => q.e - q.t <= 50).length >= o.words.length * 0.6));
      return o;
    };
    /* Two lines can touch the same rows when one holds a fraction. Find a path between them
       from left to right that crosses no ink, starting in the gap at the left margin. */
    const cuts = (a, b) => {
      let l = w; for (let x = 0; x < w && l === w; x++) for (let y = a; y < b; y++) if (ink(x, y)) { l = x; break; }
      if (l >= 75) return [];
      const gaps = []; let run = -1, seen = false;
      for (let y = a; y < b; y++) { let any = false; for (let x = l; x < l + 48 && !any; x++) any = ink(x, y); if (any) { if (seen && run >= 0 && y - run >= 4) gaps.push((y + run) >> 1); run = -1; seen = true; } else if (run < 0) run = y; }
      return gaps.map(y0 => {
        const H = b - a, from = []; let cost = new Array(H).fill(1e9); cost[y0 - a] = 0;
        for (let x = l; x < w; x++) {
          const c = cost.map((v, k) => ink(x, a + k) ? 1e9 : v), src = c.map((_, k) => k);
          for (let k = 1; k < H; k++) if (!ink(x, a + k) && c[k - 1] + 1 < c[k]) { c[k] = c[k - 1] + 1; src[k] = src[k - 1]; }
          for (let k = H - 2; k >= 0; k--) if (!ink(x, a + k) && c[k + 1] + 1 < c[k]) { c[k] = c[k + 1] + 1; src[k] = src[k + 1]; }
          from.push(src); cost = c;
        }
        let k = cost.indexOf(Math.min(...cost)); if (cost[k] >= 1e9) return null;
        const path = new Array(w).fill(y0); for (let x = w - 1; x >= l; x--) { path[x] = a + k; k = from[x - l][k]; } return path;
      }).filter(Boolean);
    };
    const lines = bands.flatMap(b => {
      const c = b.b - b.a > 62 ? cuts(b.a, b.b) : [], parts = [];
      for (let k = 0; k <= c.length; k++) parts.push(line(b.a, b.b, c[k - 1], c[k]));
      return parts.every(p => p && (p.text || !c.length)) ? parts : [line(b.a, b.b)];
    });
    // Keep neighbouring non-text parts (a plot and its axis labels) together.
    return lines.reduce((out, b) => {
      const l = out[out.length - 1];
      if (l && !l.text && !b.text && b.a - l.b < 45) { l.b = b.b; l.l = Math.min(l.l, b.l); l.r = Math.max(l.r, b.r); } else out.push(b);
      return out;
    }, []);
  }
  async function reflow(el, q, y0, w, h) {
    const box = el.parentElement, room = box.classList.contains('opt') ? box.clientWidth - 72 : box.clientWidth, u = 0.42;
    if (!room || (box.closest('.fit') || box).clientWidth / q.s[0] >= 0.36) return;
    const src = pic(q); let bands;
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
        const t = b.tight ? o.t : b.a, e = b.tight ? o.e : b.b;
        html += piece(o.a, t, o.b - o.a, e - t, u, `margin-right:${gap * u}px;vertical-align:${-(e - b.base) * u}px`);
      });
      prev = b;
    }
    el.innerHTML = html + (open ? '</span>' : ''); el.classList.add('flow');
  }
  function fitText() {
    if (!cur || cur.text) return; const q = cur, stem = $('.stem .crop');
    if (stem) { stem.parentElement.style.width = '100%'; reflow(stem, q, 0, ...q.s); }
    document.querySelectorAll('.opt').forEach(o => { const [, y, w, h] = q.o.find(x => x[0] === o.dataset.opt); reflow($('.crop', o), q, y, w, h); });
  }

  /* ---------- question markup shared by practice and test ---------- */
  function questionBody(q, resp, shown) {
    const refer = q.r ? `<p class="refer">This question builds on <a href="#/q/${q.b}-${q.r}">an earlier question</a> (no. ${q.r} in the workbook).</p>` : '';
    const stem = q.text ? `<div class="stem txt">${rich(q.text)}</div>` : `<div class="stem" role="img" aria-label="${esc(q.x)}" style="--u:${stemU(q)}">${crop(q, q.s[0], q.s[1], 0)}</div>`;
    let ans;
    if (q.t === 'NAT') {
      ans = `<div class="nat"><label for="nat">Your answer</label><input id="nat" type="text" inputmode="text" autocomplete="off" placeholder="Type a number" value="${esc(resp || '')}"${shown ? ' disabled' : ''}>${shown && !q.bad ? `<p>Answer: <b>${esc(q.a)}</b></p>` : ''}</div>`;
    } else {
      const multi = q.t === 'MSQ';
      ans = `<div class="opts${pairs(q)}${shown ? ' done' : ''}" role="${multi ? 'group' : 'radiogroup'}" aria-label="Options" style="${optU(q)}">` +
        `<p class="hint">${multi ? 'Select every option that applies.' : 'Choose one option.'}</p>` +
        q.o.map(([L, y, w, h]) => { // y is the text of the option in text questions
          const on = (resp || '').includes(L), ok = !q.bad && q.a.includes(L);
          const c = shown ? (ok ? ' right' : on ? ' wrong' : '') : '';
          const tag = shown ? (ok ? (on ? 'Correct' : 'Correct answer') : on ? 'Your answer' : '') : '';
          return `<button type="button" class="opt${c}" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${on}" data-opt="${L}" aria-label="Option ${L}${q.text ? ', ' + esc(plain(y)) : ''}${tag ? ', ' + tag : ''}"${shown ? ' disabled' : ''}><span class="bub">${L}</span>${q.text ? `<span class="otx">${inline(y)}</span>` : crop(q, w, h, y)}${tag ? `<span class="tag">${tag}</span>` : ''}</button>`;
        }).join('') + '</div>';
    }
    return `<div class="fit">${refer}${stem}${ans}</div>`;
  }
  const tags = q => `<p class="tags">${q.src ? `<span class="src">${q.src}</span>` : ''}${[LEVELS[q.lv], q.t, plural(q.m, 'mark'), q.t === 'MCQ' ? `−${q.m}/3 if wrong` : 'No negative marking'].map(t => `<span>${t}</span>`).join('')}</p>`;
  const markBtn = (act, on, yes, no) => `<button class="mark${on ? ' on' : ''}" data-act="${act}" aria-pressed="${on}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v16l-5-4-5 4z"/></svg><span>${on ? yes : no}</span></button>`;
  const step = (way, attrs, label) => `<${attrs.startsWith('href') ? 'a' : 'button'} class="btn step" ${attrs} aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${way < 0 ? 'M19 12H5M11 6l-6 6 6 6' : 'M5 12h14M13 6l6 6-6 6'}"/></svg></${attrs.startsWith('href') ? 'a' : 'button'}>`;
  function choose(q, cur, L) {
    if (q.t === 'MCQ') return cur === L ? '' : L;
    return cur.includes(L) ? cur.replace(L, '') : [...cur, L].sort().join('');
  }
  function ask(title, text, yes, fn) {
    dlg.className = '';
    dlg.innerHTML = `<h2>${title}</h2><p>${text}</p><div class="acts"><button class="btn main" data-act="yes">${yes}</button><button class="btn" data-act="close">Cancel</button></div>`;
    dlg.onYes = fn; dlg.showModal();
  }

  const steps = (t, q) => t.split('\n').map(x => `<li>${q.text ? inline(x) : maths(x)}</li>`).join('');
  /* Line art for each subject, drawn in white on its colour */
  const ART = {
    la: () => { let s = ''; for (let i = -16; i < 14; i++) s += `<path d="M${i * 34} 200L${i * 34 + 90} 0M-320 ${i * 26 + 60}L320 ${i * 26 - 20}"/>`; return `<g opacity=".28">${s}</g><g stroke-width="5"><path d="M110 150L236 58M218 58h19v19M110 150l104 -13M200 126l15 11l-12 13"/></g>`; },
    ps: () => { const c = (m, w, h) => `<path d="M0 170${Array.from({ length: 41 }, (_, i) => `L${i * 8} ${(170 - h * Math.exp(-(((i * 8 - m) / w) ** 2))).toFixed(1)}`).join('')}"/>`; return `<g opacity=".4">${c(105, 70, 60)}${c(150, 58, 84)}${c(235, 40, 105)}</g><g stroke-width="5">${c(195, 48, 130)}</g>`; },
    ml: () => { const L = [[60, [50, 100, 150]], [160, [44, 81, 119, 156]], [260, [75, 125]]]; let s = '', d = ''; L.forEach(([x, ys], i) => ys.forEach(y => { d += `<circle cx="${x}" cy="${y}" r="11"/>`; if (L[i + 1]) L[i + 1][1].forEach(z => { s += `<path d="M${x + 11} ${y}L${L[i + 1][0] - 11} ${z}"/>`; }); })); return `<g opacity=".4">${s}</g><g stroke-width="5">${d}</g>`; },
  };
  ART.db = () => { const cyl = (x, y, k) => `<path d="M${x} ${y}v${k}a42 13 0 0 0 84 0v${-k}"/><ellipse cx="${x + 42}" cy="${y}" rx="42" ry="13"/>`; let g = ''; for (let i = 1; i < 5; i++) g += `<path d="M44 ${56 + i * 24}h112"/>`; return `<g opacity=".5">${g}<path d="M82 56v120M120 56v120"/><rect x="44" y="56" width="112" height="120" rx="5"/><path d="M156 104h34M156 128h34"/></g><g stroke-width="5">${cyl(192, 60, 38)}<path d="M192 98v38a42 13 0 0 0 84 0v-38"/><path d="M192 136v30a42 13 0 0 0 84 0v-30"/></g>`; };
  const art = b => `<svg class="art" viewBox="0 0 320 200" preserveAspectRatio="${b === 'ps' ? 'none' : 'xMaxYMid meet'}" aria-hidden="true">${ART[b]()}</svg>`;

  /* ---------- home ---------- */
  const trail = (...steps) => `<nav class="crumb" aria-label="You are here">${steps.map(([t, h]) => h ? `<a href="${h}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`).join('<i aria-hidden="true">›</i>')}</nav>`;
  const meter = (d, n) => `<span class="meter" aria-hidden="true"><i style="width:${100 * d / n}%"></i></span>`;
  /* One bar split into correct, incorrect and viewed; the rest is still to do. */
  const split = (t, n) => `<span class="split" aria-hidden="true">${['c', 'w', 'r'].map(k => t[k] ? `<i class="${k}" style="width:${100 * t[k] / n}%"></i>` : '').join('')}</span>`;
  /* One dot per question, 20 to a column, in study order. Answered questions are bright. */
  function dots() {
    const d = {}; ALL.forEach((q, i) => { const k = q.b + (P.done[q.id] ? ' on' : ''); d[k] = (d[k] || '') + `M${Math.floor(i / 20) * 14 + 7} ${i % 20 * 14 + 7}h0`; });
    return `<figure class="dots${first ? ' wave' : ''}"><svg viewBox="0 0 ${Math.ceil(ALL.length / 20) * 14} 280" aria-hidden="true">${Object.keys(d).map(k => `<path class="${k}" d="${d[k]}"/>`).join('')}</svg><figcaption>Every dot is a question. It lights up when you answer it.</figcaption></figure>`;
  }
  function home() {
    // On phones only one subject starts open: the one used last.
    const last = BY_ID[P.last]?.b || 'la', count = b => ALL.filter(x => x.b === b);
    main.innerHTML = `<section class="hello"><div class="wrap"><div><h1>GATE DA practice workbook</h1>
        <p>${ALL.length} questions in topic order, from easy to hard. Every one has a step-by-step solution.</p>
        <button class="btn main" data-act="books">Get the PDF workbooks</button></div>${dots()}</div></section>
      <div class="wrap"><h2 class="sec">Pick a topic</h2>
      <div class="subjects">${Object.keys(BOOKS).map(b => {
        const n = count(b).length, d = doneIn(count(b).map(x => x.id)), open = b === last;
        return `<section class="subject${open ? ' open' : ''}" data-sub="${b}"><div class="shead">${art(b)}<h3>${BOOKS[b].name}</h3><p>${d} of ${n} done</p>${meter(d, n)}<button class="fold" data-act="fold" aria-expanded="${open}" aria-label="Topics in ${BOOKS[b].name}"></button></div>
          <ol>${topicsOf(b).map(t => { const k = doneIn(t.ids), m = t.ids.length; return `<li><a href="#/q/${nextIn(t.ids) || t.ids[0]}"><span class="tno">${t.i + 1}</span><span class="tname">${esc(t.title)}</span><span class="num${k === m ? ' full' : k ? ' some' : ''}">${k}/${m}</span>${meter(k, m)}</a></li>`; }).join('')}</ol></section>`;
      }).join('')}</div>
      <section id="workbooks"><h2 class="sec">The PDF workbooks</h2>
        <p class="muted lead">The same questions as printable PDFs, with an answer key at the end. Some answers have been corrected since, so if the two differ, trust this site.</p>
        <ul class="books">${Object.keys(BOOKS).map(b => `<li data-sub="${b}"><a class="cover" href="${pdf(b)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="assets/books/${b}-back.webp" alt="" loading="lazy"><img src="assets/books/${b}-front.webp" alt="" loading="lazy"></a>
          <div><h3>${BOOKS[b].name}</h3><p class="muted">${count(b).length} questions, ${BOOKS[b].pages} pages, ${BOOKS[b].size}</p><div class="acts"><a class="btn" href="${pdf(b)}" target="_blank" rel="noopener" aria-label="Open the ${BOOKS[b].name} PDF">Open PDF</a><a class="btn quiet" href="${pdf(b)}" download aria-label="Download the ${BOOKS[b].name} PDF">Download</a></div></div></li>`).join('')}</ul></section>
      <section class="card take"><div><h2>Practise without internet</h2><p class="muted" id="offmsg">Save every question on this device. It needs about 16 MB.</p></div><div class="acts"><button class="btn" data-act="install" id="install"${installer ? '' : ' hidden'}>Install as an app</button><button class="btn" data-act="offline" id="offline">Save for offline</button></div></section></div>`;
  }

  /* ---------- all questions ----------
     Topics on the left, that topic's questions on the right, from easy to hard.
     f: b subject, p topic number, l level, t type, s status, q search words */
  const anyFilter = f => f.q || f.l || f.t || f.s;
  function matches(f) {
    const term = (f.q || '').trim().toLowerCase();
    return ALL.filter(q => (!f.t || (f.t === 'GATE' ? q.src : q.t === f.t)) && (!f.l || q.lv + 1 === +f.l) &&
      (!f.s || (f.s === 'f' ? P.flag[q.id] : f.s === 'new' ? !P.done[q.id] : P.done[q.id]?.s === f.s)) &&
      (!term || (/^\d+(\.\d+)?$/.test(term) ? `${q.text ? `${q.topic.i + 1}.${q.no}` : q.n}` === term : (/^gate /.test(term) ? [term] : term.split(/\s+/)).every(w => q.find.includes(w)))));
  }
  function browse(f) {
    if (!f.b && !anyFilter(f)) { f.b = 'la'; f.p = '1'; }
    const opt = (v, l, cur) => `<option value="${esc(v)}"${v === (cur || '') ? ' selected' : ''}>${esc(l)}</option>`;
    main.innerHTML = `<div class="shell">
      <div class="pickbar"><button class="btn" type="button" id="pick" aria-expanded="false" aria-controls="panel"><span id="picked"></span><span class="chg">Change topic</span></button></div>
      <nav class="side" id="panel" aria-label="Topics"></nav>
      <div class="stage list-stage"><div id="lhead"></div><form class="filters" id="filters" role="search">
        <label class="find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input name="q" type="search" placeholder="Search all questions" aria-label="Search all questions by word or workbook number" value="${esc(f.q || '')}"></label>
        <fieldset class="lpick"><legend class="sr">Level</legend>${['All', ...LEVELS].map((l, i) => `<label><input type="radio" name="l" value="${i || ''}"${String(i || '') === (f.l || '') ? ' checked' : ''}><span>${l}<i data-lv="${i}"></i></span></label>`).join('')}</fieldset>
        <select name="t" aria-label="Question type">${opt('', 'Any type', f.t)}${Object.keys(TYPES).map(t => opt(t, t, f.t)).join('')}${opt('GATE', 'Past GATE', f.t)}</select>
        <select name="s" aria-label="Status">${opt('', 'Any status', f.s)}${Object.keys(STATUS).map(s => opt(s, STATUS[s], f.s)).join('')}</select>
      </form><div id="results"></div></div></div>`;
    $('#pick').onclick = () => { const o = $('#panel').classList.toggle('open'); $('#pick').setAttribute('aria-expanded', o); if (o) scrollTo(0, $('.shell').getBoundingClientRect().top + scrollY - ($('.top').offsetHeight < 80 ? 70 : 0)); };
    results(f);
  }
  let peeks;
  function results(f, shown = f.p ? ALL.length : 40) {
    const pool = matches(f), mine = b => pool.filter(q => q.b === b), inTopic = q => (!f.b || q.b === f.b) && (!f.p || q.topic.i + 1 === +f.p), hits = pool.filter(inTopic);
    const topic = f.b && f.p && topicsOf(f.b)[f.p - 1], term = (f.q || '').trim(), here = topic ? topic.title : f.b ? BOOKS[f.b].name : term ? `“${term}”` : 'All subjects';
    const item = (o, label, n, on) => `<a href="${esc(link({ ...f, b: '', p: '', ...o }))}"${on ? ' aria-current="true"' : ''}${n ? '' : ' class="none"'}><span>${esc(label)}</span><span class="num">${n}</span></a>`;
    $('#picked').textContent = topic ? `${BOOKS[f.b].short}, topic ${topic.i + 1}` : term ? 'Search' : here;
    const rows = b => topicsOf(b).map((m, i) => [m, mine(b).filter(q => q.topic === m).length, i]).filter(([, n]) => f.b || n).map(([m, n, i]) => item({ b, p: i + 1 }, `${i + 1}. ${m.title}`, n, f.b === b && +f.p === i + 1)).join('');
    $('#panel').innerHTML = `<div class="side-top"><h2>All questions</h2><div class="seg">${Object.keys(BOOKS).map(b => `<a href="${esc(link({ ...f, b, p: anyFilter(f) ? '' : 1 }))}"${f.b === b ? ' aria-current="true"' : ''}>${BOOKS[b].short}</a>`).join('')}</div></div><div class="tlist">${f.b ? (anyFilter(f) ? item({ b: f.b }, 'All topics', mine(f.b).length, !f.p) : '') + rows(f.b)
      : Object.keys(BOOKS).filter(b => mine(b).length).map(b => `<h3>${BOOKS[b].name}</h3>${rows(b)}`).join('')}</div>`;
    const groups = []; for (const q of hits.slice(0, shown)) { const g = groups[groups.length - 1]; const k = topic ? LEVELS[q.lv] : q.topic; g && g.k === k ? g.qs.push(q) : groups.push({ k, qs: [q] }); }
    const row = q => `<a class="row${q.src ? ' past' : ''}" href="#/q/${q.id}" aria-label="Question ${q.no}, ${LEVELS[q.lv]}, ${describe(q.id)}. ${esc(q.x.slice(0, 160))}">
        <span class="bub ${cls(q.id)}">${q.no}</span>${q.text ? `<span class="peek txt" data-id="${q.id}">${rich(q.text.replace(/^\|.*\n?/gm, ''))}</span>` : `<span class="peek" data-id="${q.id}" style="--u:min(.029rem, 100cqw / ${q.s[0]})">${crop(q, q.s[0], Math.min(q.s[1], 260), 0, true)}</span>`}
        <span class="kind">${q.src ? `<span class="tag2 src">${q.src}</span>` : ''}<span class="tag2">${q.t}</span>${topic ? '' : `<span class="tag2">${LEVELS[q.lv]}</span>`}${P.done[q.id] ? `<span class="did ${P.done[q.id].s}">${{ c: 'Correct', w: 'Incorrect', r: 'Viewed' }[P.done[q.id].s]}</span>` : ''}</span></a>`;
    const next = topic && topicsOf(f.b)[topic.i + 1], ids = hits.map(q => q.id), todo = nextIn(ids), d = doneIn(ids);
    const wide = matches({ ...f, l: '' }).filter(inTopic); document.querySelectorAll('[data-lv]').forEach(e => { e.textContent = +e.dataset.lv ? wide.filter(q => q.lv + 1 === +e.dataset.lv).length : wide.length; });
    $('#lhead').innerHTML = `<div class="topic-head"><div><p class="where">${topic ? `${BOOKS[f.b].name}<span> / Topic ${topic.i + 1}</span>` : term && f.b ? `Search<span> / “${esc(term)}”</span>` : term ? 'Search' : 'Filtered questions'}</p><h1>${esc(here)}</h1></div>
        <div class="acts">${anyFilter(f) ? `<a class="btn" href="${esc(link({ b: f.b, p: f.p }))}">${term ? 'Clear search' : 'Clear filters'}</a>` : ''}${topic && todo ? `<a class="btn main" href="#/q/${todo}">${d ? 'Continue' : 'Start practising'}</a>` : ''}</div>
        <div class="tprog"><span role="status">${plural(hits.length, 'question')}, ${d} done</span>${hits.length ? split(tally(hits), hits.length) : ''}</div></div>`;
    $('#results').innerHTML =
      (hits.length ? groups.map(g => `<section class="card group"><div class="ghead"><h3>${topic ? g.k : `<span class="muted">${BOOKS[g.k.b].name}</span>${esc(g.k.title)}`}</h3>${topic ? `<span class="num">${doneIn(g.qs.map(q => q.id))} of ${g.qs.length} done</span>` : ``}</div>${g.qs.map(row).join('')}</section>`).join('')
        : `<div class="card empty"><h2>No questions found</h2><p class="muted">Try another word, or remove a filter.</p></div>`) +
      (hits.length > shown ? '<button class="btn more" type="button">Show more questions</button>' : next ? `<a class="card nextt" href="${esc(link({ ...f, p: topic.i + 2 }))}"><span class="muted">Next topic</span><strong>${esc(next.title)}</strong><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>` : '');
    const more = $('button.more'); if (more) more.onclick = () => results(f, shown + 60);
    watch();
  }
  /* Question previews: on narrow screens, re-wrap the text once a preview comes into view. */
  function watch() {
    peeks?.disconnect();
    peeks = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; peeks.unobserve(e.target); const q = BY_ID[e.target.dataset.id]; if (q.text) return e.target.classList.toggle('long', e.target.scrollHeight > e.target.clientHeight + 4); const h = Math.min(q.s[1], 260); reflow($('.crop', e.target), q, 0, q.s[0], h).then(() => e.target.classList.toggle('long', e.target.scrollHeight > e.target.clientHeight + 4 || q.s[1] > h)); }), { rootMargin: '300px' });
    document.querySelectorAll('.peek').forEach(e => peeks.observe(e));
  }

  /* ---------- practice ----------
     The panel lists every topic and question of the current subject, and stays put while the
     question next to it changes. Reviewing a mock test (?test=n) lists that test instead. */
  let cur = null, draft = '', set = [], test = null;
  const dotFor = (id, n) => `<a class="bub ${cls(id)}" data-id="${id}" href="${qhref(id, test)}" aria-label="Question ${n}, ${describe(id)}">${n}</a>`;
  function practice(id, t) {
    const q = BY_ID[id]; if (!q) return missing();
    test = P.tests[t]?.ids.includes(id) ? +t : null;
    set = test === null ? q.topic.ids : P.tests[test].ids;
    cur = q; draft = P.done[id]?.a || ''; P.last = id; keep();
    const want = test === null ? q.b : 'test' + test;
    if ($('.book')?.dataset.list !== want) {
      main.innerHTML = `<div class="shell book" data-list="${want}"><div class="pickbar"><button class="btn" type="button" id="pick" aria-expanded="false" aria-controls="panel"><span id="picked"></span><span class="chg">See topics</span></button></div>
        <nav class="side" id="panel" aria-label="Questions">${test === null ? fullPanel(q.b) : `<div class="side-top"><h2>Mock test review</h2><a href="#/test/result/${test}">Back to result</a></div><div class="pgrid">${set.map((x, k) => dotFor(x, k + 1)).join('')}</div>`}</nav><div class="stage" id="qmain"></div></div>`;
      $('#pick').onclick = () => { const o = $('#panel').classList.toggle('open'); $('#pick').setAttribute('aria-expanded', o); if (o) { scrollTo(0, $('.pickbar').offsetTop - 60); findHere(); } };
    }
    $('#panel').classList.remove('open'); $('#pick').setAttribute('aria-expanded', false);
    drawPractice(); findHere();
  }
  function fullPanel(b) {
    return `<div class="side-top"><h2>${BOOKS[b].name}</h2><a href="#/">Change subject</a><span data-bar="${b}">${meter(0, 1)}</span><p class="tallies"><span data-count="${b}"></span><span class="k c" id="kc"></span><span class="k w" id="kw"></span></p></div>` + topicsOf(b).map(t =>
      `<details data-topic="${t.key}"><summary><span>${t.i + 1}. ${esc(t.title)}</span><span class="num" data-count="${t.key}"></span></summary>
        ${LEVELS.map((name, v) => { const ids = t.ids.filter(x => BY_ID[x].lv === v); return ids.length ? `<p class="lv">${name}</p><div class="pgrid">${ids.map(x => dotFor(x, BY_ID[x].no)).join('')}</div>` : ''; }).join('')}</details>`).join('');
  }
  function paintPanel() {
    document.querySelectorAll('#panel .bub').forEach((a, k) => {
      const id = a.dataset.id; a.className = 'bub ' + cls(id); a.setAttribute('aria-label', `Question ${a.textContent}, ${describe(id)}`);
      id === cur.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
    });
    $('#picked').textContent = test === null ? `${doneIn(set)} of ${set.length} done in this topic` : 'Test result';
    if (test !== null) return;
    const b = cur.b, mine = ALL.filter(q => q.b === b), t = tally(mine);
    const d = t.c + t.w + t.r;
    $(`[data-bar="${b}"] i`).style.width = `${100 * d / mine.length}%`; $(`[data-count="${b}"]`).textContent = `${d} of ${mine.length} done`; $('#kc').textContent = `${t.c} correct`; $('#kw').textContent = `${t.w} incorrect`;
    topicsOf(b).forEach(x => { const n = doneIn(x.ids), el = $(`[data-count="${x.key}"]`); el.textContent = `${n}/${x.ids.length}`; el.classList.toggle('full', n === x.ids.length); });
  }
  /* Open the current topic in the panel and bring the current question into view. */
  function findHere() {
    const p = $('#panel'), d = $(`[data-topic="${cur.topic.key}"]`, p), a = $('[aria-current]', p); if (d) d.open = true; if (!a || !p.clientHeight) return;
    const box = p.getBoundingClientRect(), y = a.getBoundingClientRect(), inside = getComputedStyle(p).overflowY !== 'visible';
    if (inside) { if (y.top < box.top + 40 || y.bottom > box.bottom - 40) p.scrollTop += (d || a).getBoundingClientRect().top - box.top - 60; }
    else if (p.classList.contains('open')) scrollBy(0, d.getBoundingClientRect().top - 90);
  }
  function drawPractice() {
    const q = cur, d = P.done[q.id], i = set.indexOf(q.id), n = i + 1, last = n === set.length, after = topicsOf(q.b)[q.topic.i + 1], review = test !== null;
    const sol = window.SOLUTIONS[q.b][q.n], all = d && !review && doneIn(set) === set.length;
    const note = q.bad ? `<p class="verdict">${d ? q.bad : 'This question has a printing mistake in the workbook, so it is not marked. You can still work it out and look at the answer.'}</p>` : '';
    const fwd = !last ? [qhref(set[n], test), 'Next question'] : review ? ['#/test/result/' + test, 'Back to result'] : after ? ['#/q/' + (nextIn(after.ids) || after.ids[0]), 'Next topic'] : ['#/', 'Back to Home'];
    $('#qmain').innerHTML = `<article class="sheet-q">
      <header class="qhead"><p class="where">${esc(q.topic.title)}<span> / ${esc(q.part)}</span></p><h1>Question ${n} <span>of ${set.length}</span></h1>${tags(q)}<div class="tools"><a class="mark" href="${pdf(q.b, q.pg)}" target="_blank" rel="noopener" aria-label="See question ${q.n} in the PDF, page ${q.pg}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6zM14 3v4h4"/></svg><span>PDF page ${q.pg}</span></a>${markBtn('flag', !!P.flag[q.id], 'Bookmarked', 'Bookmark')}</div></header>
      <div class="qbody">${questionBody(q, draft, !!d)}${note}${!d ? '' : sol ? `<section class="sol"><h2>Solution</h2><ol>${steps(sol, q)}</ol>${q.idea ? `<p class="idea"><b>Key idea</b>${inline(q.idea)}</p>` : ''}</section>` : '<p class="nosol">There is no written solution for this question yet.</p>'}
        ${all ? `<section class="done-all"><h2>Topic complete</h2><p>You got ${tally(set.map(x => BY_ID[x])).c} of ${set.length} right in ${esc(q.topic.title)}.</p></section>` : ''}</div>
      <div class="qfoot"><div>${i ? step(-1, `href="${qhref(set[i - 1], test)}"`, 'Previous question') : step(-1, 'disabled', 'Previous question')}${d ? '' : step(1, `href="${fwd[0]}"`, last ? fwd[1] : 'Next question')}<span class="gap"></span>
        ${d ? '<button class="btn" data-act="retry">Try again</button>' : `<button class="btn${q.bad ? ' main' : ''}" data-act="show">Show answer</button>`}
        ${d ? `<a class="btn main" href="${fwd[0]}">${fwd[1]}</a>` : q.bad ? '' : '<button class="btn main" data-act="check" aria-label="Check answer">Check<span class="more-words">&nbsp;answer</span></button>'}</div></div></article>`;
    paintPanel(); check.sync(); fitText();
  }
  function check() {
    if (P.done[cur.id] || cur.bad || !valid(cur, draft)) return;
    const ok = correct(cur, draft);
    P.done[cur.id] = { s: ok ? 'c' : 'w', a: draft }; keep(); drawPractice();
    $('.qfoot .main').focus({ preventScroll: true }); // so Enter goes on to the next question
    say(`${ok ? 'Correct' : 'Incorrect'}. The answer is ${answerText(cur)}.`);
  }
  check.sync = () => { const b = $('[data-act=check]'); if (b) b.disabled = !valid(cur, draft); };

  /* ---------- mock test ---------- */
  const SIZES = [[10, 20, 'Quick'], [20, 45, 'Short'], [30, 60, 'Half length'], [65, 180, 'Full length']]; // questions, minutes, name
  const testRows = list => list.map((x, k) => { const pc = Math.max(0, Math.round(100 * x.score / x.max)); return `<a href="#/test/result/${k}"><span class="tname">${new Date(x.at).toLocaleDateString([], { day: 'numeric', month: 'short' })}</span><span class="split" aria-hidden="true"><i class="t" style="width:${pc}%"></i></span><span class="num">${x.score} of ${x.max} marks</span><span class="num pc">${pc}%</span></a>`; }).join('');
  function setup() {
    if (T) return location.replace('#/test/run');
    main.innerHTML = `<div class="wrap prog"><h1>Mock test</h1>
      <form id="setup" class="build"><div class="card pad">
        <fieldset><legend>Questions</legend><div class="sizes">${SIZES.map(([n, m, name]) => `<label><input type="radio" name="n" value="${n}"${n === 20 ? ' checked' : ''}><span><i>${name}</i><b>${n}</b></span></label>`).join('')}</div></fieldset>
        <fieldset><legend>Time limit</legend><div class="picks">${SIZES.map(([, m]) => `<label><input type="radio" name="m" value="${m}"${m === 45 ? ' checked' : ''}><span>${m} min</span></label>`).join('')}</div></fieldset>
        <fieldset><legend>Subjects</legend><div class="subs">${Object.keys(BOOKS).map(b => `<label data-sub="${b}"><input type="checkbox" name="b" value="${b}" checked><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4.5 4.5L19 7.5"/></svg>${BOOKS[b].name}</span></label>`).join('')}</div></fieldset></div>
        <div class="ticket"><h2>Your test</h2><p class="tline"><b id="tn"></b> questions in <b id="tm"></b> min</p><p id="pace"></p><ul id="mix"></ul><button class="btn main" id="go">Start test</button></div></form>
      <section><h2 class="sub">How marking works</h2><div class="marks">
        <div class="card"><b>MCQ</b><p>One option is correct.</p><p class="k w">Wrong answer: −⅓ of the marks</p></div>
        <div class="card"><b>MSQ</b><p>One or more options are correct, and you need all of them.</p><p class="k c">Wrong answer: nothing lost</p></div>
        <div class="card"><b>NAT</b><p>You type a number.</p><p class="k c">Wrong answer: nothing lost</p></div></div>
        <p class="muted note">Questions are picked at random. Linear Algebra and Probability questions count for 1 mark each, because their workbooks don’t list marks.</p></section>
      ${P.tests.length ? `<section><h2 class="sub">Past tests</h2><div class="card tops tests">${testRows(P.tests)}</div></section>` : ''}</div>`;
    sizeUp();
  }
  /* Show what will start. Changing the number of questions also suggests a time. */
  function sizeUp(changed) {
    const e = $('#setup').elements; if (changed === 'n') e.m.value = SIZES.find(x => x[0] === +e.n.value)[1];
    const n = +e.n.value, m = +e.m.value, bs = [...e.b].filter(x => x.checked).map(x => x.value), sec = Math.round(m * 60 / n);
    $('#tn').textContent = n; $('#tm').textContent = m; $('#pace').textContent = `About ${Math.floor(sec / 60)} min${sec % 60 ? ` ${sec % 60} s` : ''} for each question`;
    $('#mix').innerHTML = bs.map((b, i) => `<li data-sub="${b}"><span>${BOOKS[b].name}</span><b>${Math.floor(n / bs.length) + (i < n % bs.length)}</b></li>`).join('');
    $('#go').disabled = !bs.length; $('#go').textContent = bs.length ? 'Start test' : 'Choose a subject';
  }
  function startTest(fd) {
    const bs = fd.getAll('b'); if (!bs.length) return;
    const n = +fd.get('n');
    const shuffle = a => { for (let i = a.length; i > 1;) { const j = Math.floor(Math.random() * i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const pools = bs.map(b => shuffle(ALL.filter(q => q.b === b && !q.r && !q.bad))); // q.bad: misprinted in the source PDF
    const ids = []; for (let i = 0; ids.length < n; i++) ids.push(pools[i % pools.length].pop().id);
    ids.sort((a, b) => bs.indexOf(BY_ID[a].b) - bs.indexOf(BY_ID[b].b));
    T = { ids, i: 0, resp: {}, flag: {}, start: Date.now(), end: Date.now() + fd.get('m') * 6e4 }; keepTest(); location.hash = '#/test/run';
  }
  let timer;
  function run() {
    if (!T) return location.replace('#/test');
    if (Date.now() >= T.end) return finish();
    const q = BY_ID[T.ids[T.i]], answered = T.ids.filter(x => valid(BY_ID[x], T.resp[x])).length;
    cur = q;
    main.innerHTML = `<div class="shell running"><aside class="side rail"><div class="side-top"><h2>Time left</h2><p class="clock" id="clock" role="timer"></p><p class="muted" id="answered">${answered} of ${T.ids.length} answered</p></div>
        <div class="pal pgrid">${T.ids.map((x, i) => `<button type="button" class="bub ${valid(BY_ID[x], T.resp[x]) ? 'a' : ''} ${T.flag[x] ? 'f' : ''}" data-go="${i}"${i === T.i ? ' aria-current="true"' : ''} aria-label="Question ${i + 1}${valid(BY_ID[x], T.resp[x]) ? ', answered' : ''}${T.flag[x] ? ', marked for review' : ''}">${i + 1}</button>`).join('')}</div>
        <button class="btn" data-act="submit">Submit test</button></aside>
      <div class="stage"><article class="sheet-q"><header class="qhead"><p class="where">${BOOKS[q.b].name}</p><h1>Question ${T.i + 1} <span>of ${T.ids.length}</span></h1>${tags(q)}<div class="tools">${markBtn('tflag', !!T.flag[q.id], 'Marked for review', 'Mark for review')}</div></header>
      <div class="qbody">${questionBody(q, T.resp[q.id], false)}</div>
      <div class="qfoot"><div>${step(-1, `data-go="${T.i - 1}"${T.i ? '' : ' disabled'}`, 'Previous question')}<span class="gap"></span><button class="btn" data-act="clear">Clear answer</button><button class="btn main" ${T.i < T.ids.length - 1 ? `data-go="${T.i + 1}">Next question` : 'data-act="submit">Submit test'}</button></div></div></article></div></div>`;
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
    P.tests.unshift({ at: Date.now(), ids: T.ids, resp: T.resp, score: +got.toFixed(2), max, correct: right, took: T.start && Math.min(Date.now(), T.end) - T.start }); P.tests.length = Math.min(P.tests.length, 20);
    T = null; keepTest(); keep(); location.hash = '#/test/result/0';
  }
  function result(i) {
    const t = P.tests[i]; if (!t) return missing();
    const st = id => !valid(BY_ID[id], t.resp[id]) ? '' : correct(BY_ID[id], t.resp[id]) ? 'c' : 'w';
    const wrong = t.ids.filter(id => st(id) === 'w'), right = t.ids.filter(id => st(id) === 'c').length, n = t.ids.length, tried = right + wrong.length;
    const pc = Math.max(0, Math.round(100 * t.score / t.max)), mins = Math.round(t.took / 6e4);
    main.innerHTML = `<div class="wrap prog">${trail(['Mock test', '#/test'], ['Test result'])}<h1>Your result</h1>
      <section class="card over">${ring({ c: right, w: wrong.length, r: 0 }, n, t.score, `of ${t.max} marks`)}
        <div class="facts"><p class="lead2">${tried ? `<b>${Math.round(100 * right / tried)}%</b> of your answers were correct` : 'You did not answer any question.'}</p>
          <div class="frow">${fact('c', right, 'correct')}${fact('w', wrong.length, 'incorrect')}${fact('n', n - tried, 'not answered')}${t.took ? fact('t', mins ? `${mins} min` : '&lt; 1 min', 'time used') : fact('t', `${pc}%`, 'of all marks')}</div>
          <div class="acts">${wrong.length ? `<a class="btn main" href="${qhref(wrong[0], i)}">Review mistakes</a>` : ''}<a class="btn" href="#/test">New test</a></div></div>
        <div class="lvls"><h2>By subject</h2>${Object.keys(BOOKS).map(b => { const mine = t.ids.filter(id => BY_ID[id].b === b), k = { c: mine.filter(id => st(id) === 'c').length, w: mine.filter(id => st(id) === 'w').length }; return mine.length ? `<div><p><b>${BOOKS[b].name}</b><span>${k.c} of ${mine.length} correct</span></p>${split(k, mine.length)}</div>` : ''; }).join('')}</div></section>
      <section><h2 class="sub">Go through your answers</h2><div class="card">${Object.keys(BOOKS).filter(b => t.ids.some(id => BY_ID[id].b === b)).map(b => `<div class="rsub"><h3>${BOOKS[b].name}</h3><div class="rev">${t.ids.map((id, k) => BY_ID[id].b === b ? `<a class="bub big ${st(id)}" href="${qhref(id, i)}" aria-label="Test question ${k + 1}, ${st(id) ? STATUS[st(id)] : 'Not answered'}">${k + 1}</a>` : '').join('')}</div></div>`).join('')}</div></section></div>`;
  }

  /* ---------- progress ---------- */
  /* Ring with the same colours as the bars: correct, incorrect, answer viewed. */
  function ring(t, n, big = t.c + t.w + t.r, small = `of ${n} done`) {
    let at = 0; const seg = ['c', 'w', 'r'].map(k => { const p = 100 * t[k] / n, x = p ? `<circle class="${k}" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="${p} 100" stroke-dashoffset="${-at}"/>` : ''; at += p; return x; }).join('');
    return `<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/>${seg}</svg><p><b>${big}</b>${small}</p></div>`;
  }
  const fact = (k, n, w, href) => `<${href ? `a href="${href}"` : 'div'} class="fact"><b>${n}</b><span class="k ${k}">${w}</span></${href ? 'a' : 'div'}>`;
  let ptab = '';
  function progress() {
    const acc = s => Math.round(100 * s.c / (s.c + s.w)), all = s => s.c + s.w + s.r, of = b => ALL.filter(q => q.b === b);
    const t = tally(ALL), tried = t.c + t.w, flags = Object.keys(P.flag).length, start = BY_ID[nextIn(ALL.map(q => q.id)) || ALL[0].id];
    const stats = TOPS.map(p => ({ p, s: tally(p.ids.map(x => BY_ID[x])) }));
    const weak = stats.filter(({ s }) => s.c + s.w >= 4 && acc(s) < 75).sort((a, b) => acc(a.s) - acc(b.s)).slice(0, 3);
    const tab = ptab || BY_ID[P.last]?.b || Object.keys(BOOKS).find(b => all(tally(of(b)))) || 'la';
    main.innerHTML = `<div class="wrap prog"><h1>Progress</h1>
      <section class="card over">${ring(t, ALL.length)}
        <div class="facts"><p class="lead2">${tried ? `<b>${acc(t)}%</b> of your answers were correct` : 'Answer a few questions and your results will show here.'}</p>
          <div class="frow">${fact('c', t.c, 'correct', t.c ? '#/browse?s=c' : '')}${fact('w', t.w, 'incorrect', t.w ? '#/browse?s=w' : '')}${fact('r', t.r, 'answer viewed', t.r ? '#/browse?s=r' : '')}${fact('f', flags, flags === 1 ? 'bookmark' : 'bookmarks', flags ? '#/browse?s=f' : '')}</div>
          ${t.w ? '<a class="btn main" href="#/browse?s=w">Redo incorrect questions</a>' : `<a class="btn main" href="#/q/${start.id}">${all(t) ? 'Keep practising' : 'Start practising'}</a>`}</div>
        <div class="lvls"><h2>By level</h2>${LEVELS.map((l, v) => { const qs = ALL.filter(q => q.lv === v), k = tally(qs); return `<div><p><b>${l}</b><span>${all(k)} of ${qs.length}</span></p>${split(k, qs.length)}</div>`; }).join('')}</div></section>
      ${weak.length ? `<section><h2 class="sub">Work on these next</h2><div class="weak">${weak.map(({ p, s }) => `<a data-sub="${p.b}" href="${esc(link({ b: p.b, p: p.i + 1, s: 'w' }))}"><span>${BOOKS[p.b].name}</span><strong>${esc(p.title)}</strong><span class="wk"><b>${acc(s)}%</b> correct<i>${s.w} to redo</i></span></a>`).join('')}</div></section>` : ''}
      <section><div class="phead"><h2 class="sub">Topics</h2><div class="seg" role="group" aria-label="Subject">${Object.keys(BOOKS).map(b => `<button type="button" data-act="ptab" data-b="${b}" aria-pressed="${b === tab}">${BOOKS[b].short}</button>`).join('')}</div></div>
        <div class="card tops" data-sub="${tab}">${stats.filter(x => x.p.b === tab).map(({ p, s }) => `<a href="#/q/${nextIn(p.ids) || p.ids[0]}"><span class="tno">${p.i + 1}</span><span class="tname">${esc(p.title)}</span>${split(s, p.ids.length)}<span class="num">${all(s)} of ${p.ids.length}</span><span class="num pc${s.c + s.w ? '' : ' idle'}">${s.c + s.w ? `${acc(s)}% correct` : all(s) ? 'Only viewed' : 'Not started'}</span></a>`).join('')}</div></section>
      ${P.tests.length ? `<section><h2 class="sub">Mock tests</h2><div class="card tops tests">${testRows(P.tests.slice(0, 5))}</div></section>` : ''}
      <p class="muted">Progress is saved in this browser only. <button class="link" data-act="reset">Reset progress</button></p></div>`;
  }
  function missing() { main.innerHTML = '<div class="wrap"><div class="head"><h1>Page not found</h1></div><a class="btn" href="#/">Go to Home</a></div>'; }

  /* ---------- routing ---------- */
  let first = true;
  function route() {
    clearInterval(timer); if (dlg.open) dlg.close(); cur = null;
    const [path, qs] = location.hash.replace(/^#\/?/, '').split('?'), seg = path.split('/');
    const f = Object.fromEntries(new URLSearchParams(qs || ''));
    if (!BOOKS[f.b]) delete f.b; if (!STATUS[f.s]) delete f.s;
    if (!LEVELS[f.l - 1]) delete f.l; if (!f.b || !topicsOf(f.b)[f.p - 1]) delete f.p;
    document.body.classList.toggle('work', ['q', 'browse'].includes(seg[0]) || location.hash.startsWith('#/test/run'));
    const colour = seg[0] === 'q' ? BY_ID[seg[1]]?.b : f.b;
    document.documentElement.dataset.sub = BOOKS[colour] ? colour : 'home'; document.body.classList.toggle('testing', location.hash.startsWith('#/test/run'));
    const nav = !seg[0] ? 'home' : seg[0] === 'q' ? (f.test ? 'test' : 'home') : seg[0];
    document.querySelectorAll('[data-nav]').forEach(a => a.dataset.nav === nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    let title = '';
    if (!seg[0]) home();
    else if (seg[0] === 'browse') { title = 'All questions'; browse(f); }
    else if (seg[0] === 'q') { practice(seg[1], f.test); title = cur ? `Question ${set.indexOf(cur.id) + 1}, ${cur.topic.title}` : ''; }
    else if (seg[0] === 'learn') location.replace('#/'); // old links
    else if (seg[0] === 'test') { title = 'Mock test'; seg[1] === 'run' ? run() : seg[1] === 'result' ? result(+seg[2]) : setup(); }
    else if (seg[0] === 'progress') { title = 'Progress'; progress(); }
    else missing();
    document.title = (title ? title + ' | ' : '') + 'GATE DA Workbook';
    scrollTo(0, 0); if (!first) main.focus({ preventScroll: true }); first = false;
  }

  /* ---------- offline and install ---------- */
  if (location.search === '?updated') history.replaceState(null, '', location.pathname + location.hash); // added by sw.js
  async function saveOffline() {
    const msg = $('#offmsg'), btn = $('#offline');
    btn.disabled = true; msg.textContent = 'Getting ready';
    // The first visit may still be setting up the offline copy, so wait for it.
    const ready = 'caches' in window && 'serviceWorker' in navigator && location.protocol.startsWith('http') &&
      await Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(r, 20000))]);
    if (!ready) { msg.textContent = 'This browser cannot save the site. Try Chrome, Edge or Safari, outside a private window.'; btn.disabled = false; return; }
    let n = 0, failed = 0; const box = await caches.open('gda-questions'), have = new Set((await box.keys()).map(r => new URL(r.url).pathname));
    const todo = ALL.filter(q => !q.text).map(q => new URL(pic(q), location.href.split('#')[0])).filter(u => !have.has(u.pathname)), total = todo.length;
    const worker = async () => { while (todo.length) { const u = todo.pop(); try { const res = await fetch(u); if (!res.ok) throw 0; if (!navigator.serviceWorker.controller) await box.put(u, res); } catch { failed++; } n++; if (n % 20 === 0) msg.textContent = `Saving question ${n} of ${total}`; } };
    await Promise.all(Array.from({ length: 6 }, worker));
    if (!msg.isConnected) return; btn.disabled = false;
    msg.textContent = failed ? `${plural(failed, 'question')} could not be saved. Check your connection and try again.` : 'Saved. You can now open every question without internet.';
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
    check: () => check(), flag,
    fold: el => { const o = el.closest('.subject').classList.toggle('open'); el.setAttribute('aria-expanded', o); },
    books: () => { const w = $('#workbooks'); w.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); $('.books .btn', w).focus({ preventScroll: true }); },
    install: async () => { if (!installer) return; installer.prompt(); await installer.userChoice; installer = null; $('#install').hidden = true; },
    offline: saveOffline,
    ptab: el => { ptab = el.dataset.b; const y = scrollY; progress(); scrollTo(0, y); $(`[data-b=${ptab}]`).focus({ preventScroll: true }); },
    show: () => { P.done[cur.id] = { s: 'r', a: '' }; keep(); drawPractice(); say(cur.bad || `The answer is ${answerText(cur)}.`); },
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
    else ACT[el.dataset.act](el);
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'nat') { if (inTest()) { T.resp[cur.id] = e.target.value; keepTest(); testBubble(); } else { draft = e.target.value; check.sync(); } }
    if (e.target.closest('#setup')) { sizeUp(e.target.name); }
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
  addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; if (!cur) { if ($('.peek')) watch(); } else inTest() ? run() : drawPractice(); });
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  addEventListener('hashchange', () => { if (document.startViewTransition && !calm.matches && !document.hidden) { const t = document.startViewTransition(route); t.ready.catch(() => {}); t.finished.catch(() => {}); } else route(); });
  route();
})();
