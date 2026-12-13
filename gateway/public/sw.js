// Takes the place of the service worker of the old Balilla web app (FrontEndBalilla #25): the pilot website is no
// longer public. A browser that still has the web app installed picks this up at its next update check: it deletes the
// caches, unregisters itself and sends open pages to the project website.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) await caches.delete(key);
  await self.registration.unregister();
  for (const client of await self.clients.matchAll({type: 'window'})) client.navigate('https://matiz311.github.io/FrontEndBalilla/').catch(() => undefined);
})()));
