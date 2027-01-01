/* Workbox imports this script. No auth token, clinical payload or network reads in the worker. */
(() => {
  const ROOT = self.location.origin + '/__console_push_v1__/';
  const CACHE = 'ivisit-console-push-v1';
  const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  const validLease = l => l && UUID.test(l.id || '') && Number.isSafeInteger(l.expires) && l.expires > Date.now() && l.expires <= Date.now() + 7 * 86400000 + 60000;
  const current = async c => (await c.match(ROOT + 'lease'))?.json();
  const closeNotices = async () => {
    for (const n of await self.registration.getNotifications()) if (n.tag.startsWith('ivisit-console:')) n.close();
  };
  let queue = Promise.resolve();
  const enqueue = (event, job) => { queue = queue.catch(() => {}).then(job); event.waitUntil(queue); };
  self.addEventListener('message', event => {
    if (!event.source?.url || new URL(event.source.url).origin !== self.location.origin) return;
    const m = event.data;
    if (!['console-push-link', 'console-push-revoke'].includes(m?.type)) return;
    enqueue(event, async () => {
      const c = await caches.open(CACHE);
      if (m.type === 'console-push-link') {
        if (!validLease(m.lease)) { event.ports[0]?.postMessage({ok:false}); return; }
        if ((await current(c))?.id !== m.lease.id) await closeNotices();
        await c.put(ROOT + 'lease', new Response(JSON.stringify(m.lease)));
      } else if (!m.lease || (await current(c))?.id === m.lease.id) {
        await c.delete(ROOT + 'lease');
        await closeNotices();
      }
      event.ports[0]?.postMessage({ok:true});
    });
  });
  self.addEventListener('push', event => enqueue(event, async () => {
    const c = await caches.open(CACHE), lease = await current(c);
    let p; try { p = event.data?.json(); } catch { return; }
    if (!validLease(lease) || p?.kind !== 'ivisit-console-v1' || p.lease !== lease.id ||
        !UUID.test(p.id || '') || !Number.isSafeInteger(p.expires) || p.expires <= Date.now() || p.expires > Date.now() + 300000) return;
    const key = ROOT + 'event/' + lease.id + '/' + p.id;
    if (await c.match(key)) return;
    // Fixed, non-clinical copy only. An authenticated sender can supply a
    // coarse tracking hint, never free-form copy, location or record details.
    await self.registration.showNotification('iVisit Console', {
      body: p.hint === 'tracking' ? 'Ambulance update. Open Console.' : 'New update. Open Console.', icon: '/icon.png',
      tag: 'ivisit-console:' + p.id, renotify: false,
      data: { id: p.id, lease: lease.id }
    });
    await c.put(key, new Response(String(p.expires)));
    const keys = (await c.keys()).filter(k => k.url.startsWith(ROOT + 'event/'));
    for (const old of keys.slice(0, Math.max(0, keys.length - 150))) await c.delete(old);
  }));
  self.addEventListener('notificationclick', event => {
    const n = event.notification;
    if (!n.tag.startsWith('ivisit-console:')) return;
    n.close();
    enqueue(event, async () => {
      const lease = await current(await caches.open(CACHE));
      if (!validLease(lease) || n.data?.lease !== lease.id || !UUID.test(n.data?.id || '')) return;
      // The system alert only opens Console. The signed-in inbox owns record selection.
      const target = self.location.origin + '/';
      const windows = await self.clients.matchAll({type:'window', includeUncontrolled:true});
      const client = windows.find(c => new URL(c.url).origin === self.location.origin);
      if (client) { try { await client.focus(); return; } catch {} }
      await self.clients.openWindow(target);
    });
  });
  self.addEventListener('pushsubscriptionchange', event => enqueue(event, async () => {
    // Renewal is explicit via authenticated Settings: never use an anonymous worker token.
    await (await caches.open(CACHE)).delete(ROOT + 'lease');
    await closeNotices();
  }));
})();
