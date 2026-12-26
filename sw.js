/* Makes the site work offline. Pages and scripts: newest version first, saved
   copy if there is no connection. Question images: saved copy first.
   So a changed image needs a new file name: set it as "f" on that question in
   js/data.js, for example "f":"90-2". */
const SHELL = 'gda-shell', QUESTIONS = 'gda-questions';
const FILES = ['./', 'index.html', 'css/style.css', 'js/data.js', 'js/topics.js', 'js/solutions.js', 'js/app.js', 'manifest.webmanifest', 'assets/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.endsWith('.pdf')) return; // the browser loads PDFs itself
  const keep = (box, res) => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(box).then(c => c.put(e.request, copy))); } return res; };
  if (u.pathname.includes('/assets/q/')) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(r => keep(QUESTIONS, r))));
  else if (u.origin === location.origin) e.respondWith(fetch(e.request).then(r => u.search ? r : keep(SHELL, r)).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('index.html'))));
  else if (u.host.startsWith('fonts.')) e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => keep(SHELL, r))));
});
