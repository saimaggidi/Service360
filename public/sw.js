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

self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let payload = {
        title: "VYAVAST ERP",
        body: "You have a new notification.",
        category: "system_alerts",
        eventType: "general",
        url: "/dashboard",
        tag: `vyavast-${Date.now()}`,
      };

      if (event.data) {
        try {
          const parsed = event.data.json();
          payload = { ...payload, ...parsed };
        } catch {
          const text = event.data.text();
          if (text) payload.body = text;
        }
      }

      const allClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      const focusedClient = allClients.find(
        (c) => c.focused || c.visibilityState === "visible",
      );

      // If an ERP tab is actively visible & focused, let the in-app bell handle it
      // to avoid duplicate OS + in-app notifications.
      if (focusedClient) {
        focusedClient.postMessage({
          type: "PUSH_RECEIVED_FOREGROUND",
          payload,
        });
        return;
      }

      await self.registration.showNotification(payload.title || "VYAVAST ERP", {
        body: payload.body || "You have a new update.",
        icon: "/brand/pwa-icon-192.png",
        badge: "/favicon.png",
        tag: payload.tag || `vyavast-${payload.eventType || "alert"}`,
        renotify: true,
        requireInteraction: false,
        data: {
          url: payload.url || "/dashboard",
          category: payload.category || "system_alerts",
          eventType: payload.eventType || "general",
        },
      });
    })()
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && event.notification.data.url) || "/dashboard";
  const resolvedUrl = new URL(targetUrl, self.location.origin).href;

  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      const sameOriginClient = allClients.find((c) =>
        c.url.startsWith(self.location.origin),
      );

      if (sameOriginClient && "focus" in sameOriginClient) {
        await sameOriginClient.focus();
        sameOriginClient.postMessage({
          type: "PUSH_NAVIGATE",
          url: targetUrl,
        });
        return;
      }

      if (self.clients.openWindow) {
        await self.clients.openWindow(resolvedUrl);
      }
    })()
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of allClients) {
        client.postMessage({ type: "PUSH_SUBSCRIPTION_CHANGED" });
      }
    })()
  );
});
