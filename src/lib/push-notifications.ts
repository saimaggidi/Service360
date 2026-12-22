/**
 * Web Push (browser push notifications) for this device.
 *
 * The server sends to the browser vendor's push service, which wakes our service
 * worker (`public/sw.js`) to show an OS notification, so alerts arrive even when the
 * app is not open. Every function here is safe to call during SSR and on browsers
 * without push support (it just reports "unsupported").
 */
import { apiClient } from "@/services/api/api-client";

export type PushState =
  | "unsupported"
  | "ios-install-required"
  | "server-disabled"
  | "denied"
  | "default"
  | "subscribed"
  | "unsubscribed";

interface PushConfig {
  enabled: boolean;
  publicKey: string | null;
}

/** Event fired on `window` whenever this device's push state may have changed. */
export const PUSH_STATE_EVENT = "push:state-changed";
/** Message type posted by the service worker when a push arrives while a tab is open. */
export const PUSH_RECEIVED_MESSAGE = "push-received";

function unwrap<T>(res: unknown): T {
  if (
    res &&
    typeof res === "object" &&
    "data" in res &&
    (res as { data?: unknown }).data !== undefined
  ) {
    return (res as { data: T }).data;
  }
  return res as T;
}

function notifyStateChanged(): void {
  if (typeof window !== "undefined")
    window.dispatchEvent(new Event(PUSH_STATE_EVENT));
}

export function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  // iPadOS 13+ reports itself as Macintosh; touch support gives it away.
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (ua.includes("Macintosh") && navigator.maxTouchPoints > 1)
  );
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** iOS/iPadOS only allows Web Push for apps added to the Home Screen (16.4+). */
export function isIosNeedsInstall(): boolean {
  return isIos() && !isStandalone();
}

let configPromise: Promise<PushConfig> | null = null;

export function getPushConfig(force = false): Promise<PushConfig> {
  if (!configPromise || force) {
    configPromise = apiClient
      .get<unknown>("/api/push/config")
      .then((res) => {
        const data = unwrap<Partial<PushConfig>>(res);
        return {
          enabled: Boolean(data?.enabled && data.publicKey),
          publicKey: data?.publicKey ?? null,
        };
      })
      .catch(() => {
        configPromise = null; // retry next time (e.g. API briefly unreachable)
        return { enabled: false, publicKey: null };
      });
  }
  return configPromise;
}

if (typeof window !== "undefined") {
  window.addEventListener("auth:logout", () => {
    configPromise = null;
  });
}

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

function sameKey(sub: PushSubscription, publicKey: string): boolean {
  const current = sub.options?.applicationServerKey;
  if (!current) return true; // browser does not expose it; assume unchanged
  const a = new Uint8Array(current);
  const b = urlBase64ToUint8Array(publicKey);
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

async function getRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!isPushSupported()) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration("/");
    if (existing) return existing;
    return await navigator.serviceWorker.register("/sw.js");
  } catch {
    return null;
  }
}

export async function getCurrentSubscription(): Promise<PushSubscription | null> {
  const reg = await getRegistration();
  if (!reg) return null;
  try {
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function getPushState(): Promise<PushState> {
  if (isIosNeedsInstall()) return "ios-install-required";
  if (!isPushSupported()) return "unsupported";
  const config = await getPushConfig();
  if (!config.enabled) return "server-disabled";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission === "default") return "default";
  const sub = await getCurrentSubscription();
  return sub ? "subscribed" : "unsubscribed";
}

/** True when this device will receive server pushes (so in-tab duplicates can be skipped). */
export async function isPushActiveOnThisDevice(): Promise<boolean> {
  if (!isPushSupported() || Notification.permission !== "granted") return false;
  return Boolean(await getCurrentSubscription());
}

async function postSubscription(sub: PushSubscription): Promise<void> {
  const json = sub.toJSON();
  await apiClient.post("/api/push/subscribe", {
    endpoint: json.endpoint,
    expirationTime: json.expirationTime ?? null,
    keys: json.keys,
  });
}

/**
 * Asks for permission (must run from a user gesture, e.g. a button click),
 * subscribes this browser and registers it with the server.
 */
export async function enablePush(): Promise<PushState> {
  if (isIosNeedsInstall()) return "ios-install-required";
  if (!isPushSupported()) return "unsupported";
  const config = await getPushConfig(true);
  if (!config.enabled || !config.publicKey) return "server-disabled";

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    notifyStateChanged();
    return permission === "denied" ? "denied" : "default";
  }

  const reg = await getRegistration();
  if (!reg) return "unsupported";
  await navigator.serviceWorker.ready;

  let sub = await reg.pushManager.getSubscription();
  if (sub && !sameKey(sub, config.publicKey)) {
    // Server VAPID keys were rotated: the old subscription can never receive again.
    await sub.unsubscribe().catch(() => false);
    sub = null;
  }
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(
        config.publicKey,
      ) as BufferSource,
    });
  }
  try {
    await postSubscription(sub);
  } catch (err) {
    // Server did not store it: undo locally so the UI does not claim we are subscribed.
    await sub.unsubscribe().catch(() => false);
    notifyStateChanged();
    throw err;
  }
  notifyStateChanged();
  return "subscribed";
}

/** Turns push off for this device: server first (so nothing more is sent), then the browser. */
export async function disablePush(): Promise<PushState> {
  const sub = await getCurrentSubscription();
  if (sub) {
    await apiClient
      .post("/api/push/unsubscribe", { endpoint: sub.endpoint })
      .catch(() => {});
    await sub.unsubscribe().catch(() => false);
  }
  notifyStateChanged();
  return getPushState();
}

/**
 * Re-registers this device's existing subscription for the logged-in user. Run on app load
 * and right after login: it re-binds a shared device to whoever is logged in now, picks up
 * endpoints the browser rotated, and re-subscribes after a server key rotation.
 * Never prompts for permission.
 */
export async function syncPushSubscription(): Promise<void> {
  try {
    if (!isPushSupported() || Notification.permission !== "granted") return;
    const config = await getPushConfig();
    if (!config.enabled || !config.publicKey) return;
    const reg = await getRegistration();
    if (!reg) return;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) return; // user never enabled push on this device (or disabled it)
    if (!sameKey(sub, config.publicKey)) {
      await sub.unsubscribe().catch(() => false);
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(
          config.publicKey,
        ) as BufferSource,
      });
    }
    await postSubscription(sub);
    notifyStateChanged();
  } catch {
    // best effort
  }
}

/**
 * On logout: detach this device from the user on the server so a shared device stops
 * receiving their alerts. The browser subscription is kept, and the next person to log in
 * on this device is re-attached by `syncPushSubscription`. Needs the token captured
 * before it is cleared.
 */
export function detachPushOnLogout(token: string, apiBase: string): void {
  if (!isPushSupported()) return;
  void (async () => {
    try {
      const sub = await getCurrentSubscription();
      if (!sub) return;
      await fetch(`${apiBase}/api/push/unsubscribe`, {
        method: "POST",
        keepalive: true,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      });
    } catch {
      // ignore: logout must never be blocked by push cleanup
    }
  })();
}

export async function sendTestPush(): Promise<{
  devices: number;
  delivered: number;
}> {
  const res = await apiClient.post<unknown>("/api/push/test", {});
  return unwrap<{ devices: number; delivered: number }>(res);
}
