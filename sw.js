/* Grotta Marcello - service worker per le notifiche push */
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = {}; }
  const title = d.title || 'Grotta Marcello';
  const opts = {
    body: d.body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    data: { url: d.url || './' }
  };
  e.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
      for (const w of ws) { if ('focus' in w) { w.focus(); return; } }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});

/* Condividi -> Grotta: riceve i file condivisi dal sistema e li passa all'app */
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.pathname.endsWith('/share-target')) {
    e.respondWith((async () => {
      try {
        const form = await e.request.formData();
        const files = form.getAll('file').filter(f => f && f.size);
        const cache = await caches.open('shared-files');
        await cache.put('shared-meta', new Response(JSON.stringify(files.map(f => ({ name: f.name, type: f.type })))));
        for (let i = 0; i < files.length; i++) await cache.put('shared-file-' + i, new Response(files[i]));
      } catch (_) {}
      return Response.redirect('./?shared=1', 303);
    })());
  }
});
