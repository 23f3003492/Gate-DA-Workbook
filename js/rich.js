/* Turns the text of a question into HTML. Used for subjects whose questions are text, not images.
   A line is a paragraph. Inline: `code`, _{subscript}, ^{superscript}.
   Table:  |= Name: column, column      then one line per row:  | value, value
   Code:   a line with ``` before and after
   Tree:   {tree root|node;node|leaf;leaf}   keys separated by commas, levels by |
   ER:     {er Entity*key,attribute | =M= | Relation | -N- | Entity*key}   = is total participation */
(() => {
  'use strict';
  const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const inline = s => esc(s).split('`').map((t, i) => i % 2 ? `<code>${t}</code>`
    : t.replace(/_\{([^}]*)\}/g, '<sub>$1</sub>').replace(/\^\{([^}]*)\}/g, '<sup>$1</sup>')).join('');
  const svg = (w, h, body, label) => `<svg class="fig" viewBox="0 0 ${w} ${h}" style="max-width:${w}px" role="img" aria-label="${esc(label)}">${body}</svg>`;
  const text = (x, y, t, more = '') => `<text x="${x}" y="${y}" ${more}>${esc(t)}</text>`;

  function tree(src) {
    const levels = src.split('|').map(l => l.split(';').map(n => n.trim().split(','))), K = 34, H = 30, GAP = 16, UP = 74;
    const wide = n => n.length * K, last = levels[levels.length - 1], W = last.reduce((s, n) => s + wide(n) + GAP, GAP);
    const pos = []; let x = GAP; pos[levels.length - 1] = last.map(n => { const p = x + wide(n) / 2; x += wide(n) + GAP; return p; });
    for (let l = levels.length - 2; l >= 0; l--) { let k = 0; pos[l] = levels[l].map(n => { const c = pos[l + 1].slice(k, k + n.length + 1); k += n.length + 1; return (c[0] + c[c.length - 1]) / 2; }); }
    let out = '';
    levels.forEach((nodes, l) => { let k = 0; const y = 6 + l * UP; nodes.forEach((n, i) => {
      const left = pos[l][i] - wide(n) / 2;
      if (levels[l + 1]) for (let c = 0; c <= n.length; c++, k++) out += `<path d="M${left + c * K} ${y + H}L${pos[l + 1][k]} ${y + UP}"/>`;
      else if (i) out += `<path class="next" d="M${pos[l][i - 1] + wide(nodes[i - 1]) / 2} ${y + H / 2}L${left - 1} ${y + H / 2}"/>`;
      n.forEach((v, c) => { out += `<rect x="${left + c * K}" y="${y}" width="${K}" height="${H}"/>${text(left + c * K + K / 2, y + 20, v)}`; });
    }); });
    return svg(W, (levels.length - 1) * UP + H + 12, out, 'Tree. ' + levels.map((l, i) => `Level ${i + 1}: ` + l.map(n => `[${n.join(', ')}]`).join(' ')).join('. '));
  }
  function er(src) {
    const p = src.split('|').map(s => s.trim()), Y = 118, C = [95, 310, 525]; let out = '';
    [[0, 1], [2, 1]].forEach(([e, r]) => { const c = p[e ? 3 : 1], a = C[e], b = C[r], x1 = a + (e ? -62 : 62), x2 = b + (e ? 66 : -66), total = c[0] === '=';
      (total ? [-3, 3] : [0]).forEach(d => { out += `<path d="M${x1} ${Y + d}L${x2} ${Y + d}"/>`; }); out += text((x1 + x2) / 2, Y - 10, c.replace(/[-=]/g, '')); });
    [[0, p[0]], [2, p[4]]].forEach(([i, s]) => { const [name, at] = s.split('*'), A = (at || '').split(',').filter(Boolean);
      A.forEach((t, k) => { const x = C[i] + (k - (A.length - 1) / 2) * 92; out += `<path d="M${C[i]} ${Y - 22}L${x} 48"/><ellipse cx="${x}" cy="32" rx="42" ry="17"/>${text(x, 37, t, k ? '' : 'text-decoration="underline"')}`; });
      out += `<rect x="${C[i] - 62}" y="${Y - 22}" width="124" height="44"/>${text(C[i], Y + 5, name)}`; });
    out += `<path class="node" d="M${C[1] - 66} ${Y}L${C[1]} ${Y - 36}L${C[1] + 66} ${Y}L${C[1]} ${Y + 36}Z"/>${text(C[1], Y + 5, p[2])}`;
    return svg(620, 160, out, `ER diagram: ${p[0].split('*')[0]} ${p[1]} ${p[2]} ${p[3]} ${p[4].split('*')[0]}`);
  }
  function rich(src) {
    const L = src.split('\n'); let out = '', tabs = [], code = null;
    const flush = () => { if (tabs.length) out += `<div class="tbls">${tabs.map(t => `<table class="rt"><caption>${esc(t.name)}</caption><thead><tr>${t.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(v => v === 'NULL' ? '<td class="nul">NULL</td>' : `<td>${inline(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`).join('')}</div>`; tabs = []; };
    for (const l of L) {
      if (l === '```') { if (code) { flush(); out += `<pre><code>${esc(code.join('\n'))}</code></pre>`; code = null; } else code = []; continue; }
      if (code) { code.push(l); continue; }
      if (l.startsWith('|= ')) { const [name, cols] = l.slice(3).split(':'); tabs.push({ name, cols: cols.split(',').map(s => s.trim()), rows: [] }); continue; }
      if (l.startsWith('| ')) { tabs[tabs.length - 1].rows.push(l.slice(2).split(',').map(s => s.trim())); continue; }
      flush(); if (!l.trim()) continue;
      out += l.startsWith('{tree ') ? tree(l.slice(6, -1)) : l.startsWith('{er ') ? er(l.slice(4, -1)) : `<p>${inline(l)}</p>`;
    }
    flush(); return out;
  }
  /* Plain words for search and screen readers. */
  const plain = src => src.replace(/```|`|\{tree[^}]*\}|\{er[^}]*\}/g, '').replace(/[_^]\{([^}]*)\}/g, '$1').replace(/^\|=? /gm, '').replace(/\s+/g, ' ').trim();
  window.RICH = { rich, inline, plain };
})();
