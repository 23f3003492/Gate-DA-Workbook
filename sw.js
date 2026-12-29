/* Makes the site work offline. Pages and scripts: newest version first, saved
   copy if there is no connection. GitHub Pages lets browsers reuse a file for 10
   minutes, so "latest" always asks the server and tells the tab not to reuse it either.
   Question images: saved copy first.
   So a changed image needs a new file name: set it as "f" on that question in
   js/data.js, for example "f":"90-2". */
const SHELL = 'gda-shell-2', QUESTIONS = 'gda-questions';
const FILES = ['./', 'index.html', 'css/style.css', 'js/data.js', 'js/topics.js', 'js/solutions.js', 'js/rich.js', 'js/dbms.js', 'js/app.js', 'manifest.webmanifest', 'assets/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
/* Copies saved by an earlier version: delete them and reload the pages that still show
   them. The saved question images stay. To force this again, raise the number in SHELL. */
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k.startsWith('gda-shell') && k !== SHELL);
  await Promise.all(old.map(k => caches.delete(k)));
  await self.clients.claim();
  if (old.length) for (const c of await self.clients.matchAll({ type: 'window' })) { const u = new URL(c.url); u.search = '?updated'; c.navigate(u.href).catch(() => {}); }
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.endsWith('.pdf')) return; // the browser loads PDFs itself
  const keep = (box, res) => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(box).then(c => c.put(e.request, copy))); } return res; };
  const latest = () => fetch(e.request.url, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(SHELL).then(c => c.put(u.origin + u.pathname, copy))); }
    const h = new Headers(r.headers); h.set('Cache-Control', 'no-cache');
    return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
  });
  if (u.pathname.includes('/assets/q/')) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(r => keep(QUESTIONS, r))));
  else if (u.origin === location.origin) e.respondWith(latest().catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('index.html'))));
  else if (u.host.startsWith('fonts.')) e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => keep(SHELL, r))));
});
