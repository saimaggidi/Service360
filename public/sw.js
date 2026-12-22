const CACHE_NAME = "vyavast-erp-shell-v2";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Network-first strategy so ERP data and deployments always stay fresh
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});

// ---------------------------------------------------------------------------
// Web Push: show OS notifications even when no app tab is open.
// Payload (from the API's PushService): { title, body, url, tag, eventType, referenceId }
// ---------------------------------------------------------------------------

/** Only same-origin, relative app routes may be opened from a notification. */
function safeAppUrl(raw) {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  try {
    const url = new URL(raw, self.location.origin);
    return url.origin === self.location.origin ? url.pathname + url.search + url.hash : "/";
  } catch {
    return "/";
  }
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }

  const title = typeof data.title === "string" && data.title ? data.title : "VYAVAST";
  const options = {
    body: typeof data.body === "string" ? data.body : "",
    icon: "/brand/pwa-icon-192.png",
    badge: "/brand/pwa-icon-192.png",
    data: { url: safeAppUrl(data.url), eventType: data.eventType || null },
  };
  if (typeof data.tag === "string" && data.tag) {
    options.tag = data.tag;
    options.renotify = true; // alert again when a same-tag notification is replaced
  }

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(title, options),
      // Let open tabs refresh their notification bells right away.
      self.clients
        .matchAll({ type: "window", includeUncontrolled: true })
        .then((clients) => {
          clients.forEach((client) =>
            client.postMessage({ type: "push-received", eventType: data.eventType || null }),
          );
        })
        .catch(() => {}),
    ]),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = safeAppUrl(event.notification.data && event.notification.data.url);
  const targetUrl = new URL(target, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clients) => {
      const sameOrigin = clients.filter((c) => new URL(c.url).origin === self.location.origin);
      const exact = sameOrigin.find((c) => c.url === targetUrl);
      if (exact) return exact.focus();
      const existing = sameOrigin[0];
      if (existing) {
        try {
          const navigated = "navigate" in existing ? await existing.navigate(targetUrl) : null;
          return (navigated || existing).focus();
        } catch {
          return existing.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    }),
  );
});
