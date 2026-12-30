// Zoc service worker: shows phone notifications and opens the right screen when one is tapped.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
      for (const c of list) {
        if ("focus" in c) { c.postMessage({ open: url }); return c.focus(); }
      }
      return self.clients.openWindow(url);
    })
  );
});

// A push message from the Zoc server arrived (the app may be closed).
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: "Zoc", body: e.data ? e.data.text() : "" }; }
  const call = d.kind === "call";
  const opts = {
    body: d.body || "", icon: "logo.png", badge: "logo.png",
    tag: d.tag || undefined, renotify: !!d.tag,
    vibrate: call ? [500, 300, 500, 300, 500, 300, 500] : [200, 100, 200],
    data: { url: d.url || "./" }, requireInteraction: call, timestamp: Date.now()
  };
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    // the app is open in front: it already shows its own banner and ringtone
    if (list.some(c => c.visibilityState === "visible" && c.focused)) return;
    await self.registration.showNotification(d.title || "Zoc", opts);
  })());
});
