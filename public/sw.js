// Empfängt Benachrichtigungen, auch wenn die App zu ist. Speichert nichts zwischen und
// fängt keine Anfragen ab: Die App lädt immer die neueste Version.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let message = {};
  try {
    message = event.data.json();
  } catch {
    // Am iPhone muss jede Meldung etwas anzeigen, sonst sperrt Apple die Benachrichtigungen
  }
  event.waitUntil(
    self.registration.showNotification(message.title || 'PINGKONG League', {
      body: message.body || 'Es gibt etwas Neues.',
      icon: '/icons/icon-192.png',
      // Neues zur selben Partie ersetzt die ältere Meldung
      ...(message.tag ? { tag: message.tag, renotify: true } : {}),
      data: { tab: message.tab === 'admin' ? 'admin' : 'matches' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const tab = event.notification.data?.tab || 'matches';
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (windows.length === 0) return self.clients.openWindow(`/?tab=${tab}`);
      windows[0].postMessage({ type: 'open-tab', tab });
      return windows[0].focus();
    })(),
  );
});
