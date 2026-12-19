import { apiClient } from "@/services/api/api-client";
import { superAdminAuthStorage } from "@/app/modules/superadmin/shared-components/superadmin-api";
import { APP_CONFIG } from "@/app/config/app.config";

export interface PushPreferences {
  pushEnabled: boolean;
  customerAlerts: boolean;
  purchaseAlerts: boolean;
  salesAlerts: boolean;
  paymentAlerts: boolean;
  inventoryAlerts: boolean;
  serviceAlerts: boolean;
  systemAlerts: boolean;
}

export interface PushDeviceInfo {
  id: string;
  endpoint: string;
  deviceType?: string | null;
  browserName?: string | null;
  platform?: string | null;
  installedPwa?: boolean;
  lastSuccessfulDelivery?: number | null;
  updatedAt?: number;
}

export interface PushStatusResponse {
  configured: boolean;
  vapidPublicKey: string | null;
  activeDeviceCount: number;
  devices: PushDeviceInfo[];
  preferences: PushPreferences;
}

export function isIosDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function isStandalonePwa(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)")?.matches === true ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function supportsWebPush(): boolean {
  if (typeof window === "undefined") return false;
  return (
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

export function getPlatformPushGuidance(): {
  supported: boolean;
  reason?: string;
} {
  if (typeof window === "undefined") return { supported: false };
  if (isIosDevice() && !isStandalonePwa()) {
    return {
      supported: false,
      reason:
        "On iPhone/iPad (iOS 16.4+), tap Share → 'Add to Home Screen' and open the installed VYAVAST app to enable background lock-screen notifications.",
    };
  }
  if (!supportsWebPush()) {
    return {
      supported: false,
      reason:
        "This browser does not support Web Push / PushManager. Use Chrome, Edge, or Safari 16.4+ over HTTPS.",
    };
  }
  if (Notification.permission === "denied") {
    return {
      supported: true,
      reason:
        "Notifications are blocked in your browser site settings. Click the lock/info icon in the address bar and allow Notifications.",
    };
  }
  return { supported: true };
}

function detectDeviceMeta() {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const deviceType = /Mobile|Android|iPhone|iPad/i.test(ua)
    ? /iPad|Tablet/i.test(ua)
      ? "tablet"
      : "mobile"
    : "desktop";
  const browserName = /Edg\//i.test(ua)
    ? "Microsoft Edge"
    : /Chrome\//i.test(ua)
      ? "Google Chrome"
      : /Safari\//i.test(ua) && !/Chrome\//i.test(ua)
        ? "Safari"
        : /Firefox\//i.test(ua)
          ? "Firefox"
          : "Browser";
  const platform = typeof navigator !== "undefined" ? navigator.platform || "Unknown" : "Unknown";
  return {
    deviceType,
    browserName,
    platform,
    installedPwa: isStandalonePwa(),
  };
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function getReadyRegistration(): Promise<ServiceWorkerRegistration> {
  if (!("serviceWorker" in navigator)) {
    throw new Error("Service Workers are not supported in this browser.");
  }
  const existing = await navigator.serviceWorker.getRegistration("/sw.js");
  if (!existing) {
    await navigator.serviceWorker.register("/sw.js");
  }
  return navigator.serviceWorker.ready;
}

export async function isCurrentDeviceSubscribed(): Promise<boolean> {
  if (!supportsWebPush()) return false;
  try {
    const reg = await navigator.serviceWorker.getRegistration("/sw.js");
    if (!reg) return false;
    const sub = await reg.pushManager.getSubscription();
    return Boolean(sub) && Notification.permission === "granted";
  } catch {
    return false;
  }
}

export async function getErpPushStatus(): Promise<PushStatusResponse> {
  const res = await apiClient.get<{ success?: boolean; data?: PushStatusResponse } & PushStatusResponse>(
    "/api/push/status",
  );
  return (res && "data" in res && res.data ? res.data : res) as PushStatusResponse;
}

export async function enableErpPushNotifications(): Promise<{ subscribed: boolean }> {
  const guidance = getPlatformPushGuidance();
  if (!guidance.supported) {
    throw new Error(guidance.reason || "Web Push is not supported on this device.");
  }

  const permission =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error("Notification permission was not granted.");
  }

  const keyRes = await apiClient.get<{
    success?: boolean;
    data?: { configured: boolean; publicKey: string | null };
    configured?: boolean;
    publicKey?: string | null;
  }>("/api/push/vapid-public-key");
  const keyData = (keyRes && "data" in keyRes && keyRes.data ? keyRes.data : keyRes) as {
    configured?: boolean;
    publicKey?: string | null;
  };
  if (!keyData?.publicKey) {
    throw new Error("Push server VAPID public key is not configured.");
  }

  const reg = await getReadyRegistration();
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
    });
  }

  const json = sub.toJSON();
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!sub.endpoint || !p256dh || !auth) {
    throw new Error("Browser returned an incomplete push subscription.");
  }

  const meta = detectDeviceMeta();
  await apiClient.post("/api/push/subscribe", {
    endpoint: sub.endpoint,
    keys: { p256dh, auth },
    ...meta,
    notificationPermission: permission,
  });

  return { subscribed: true };
}

export async function disableErpPushNotifications(): Promise<void> {
  let endpoint: string | null = null;
  if (supportsWebPush()) {
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        endpoint = sub.endpoint;
        await sub.unsubscribe();
      }
    } catch {
      // ignore local unsubscribe failure
    }
  }
  await apiClient.post("/api/push/unsubscribe", { endpoint });
}

export async function updateErpPushPreferences(
  patch: Partial<PushPreferences>,
): Promise<PushPreferences> {
  const res = await apiClient.put<{ success?: boolean; data?: PushPreferences } & PushPreferences>(
    "/api/push/preferences",
    patch,
  );
  return (res && "data" in res && res.data ? res.data : res) as PushPreferences;
}

export async function sendErpTestPush(): Promise<void> {
  await apiClient.post("/api/push/test", {});
}

async function saFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = superAdminAuthStorage.getToken();
  const res = await fetch(`${APP_CONFIG.apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.errors?.message || json?.message || "Super Admin push request failed");
  }
  return (json.data ?? json) as T;
}

export async function enableSuperAdminPushNotifications(): Promise<void> {
  const guidance = getPlatformPushGuidance();
  if (!guidance.supported) {
    throw new Error(guidance.reason || "Web Push is not supported on this device.");
  }
  const permission =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error("Notification permission was not granted.");
  }

  const keyData = await saFetch<{ configured: boolean; publicKey: string | null }>(
    "/api/superadmin/push/vapid-public-key",
  );
  if (!keyData?.publicKey) {
    throw new Error("Push server VAPID public key is not configured.");
  }

  const reg = await getReadyRegistration();
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
    });
  }
  const json = sub.toJSON();
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!sub.endpoint || !p256dh || !auth) {
    throw new Error("Browser returned an incomplete push subscription.");
  }
  const meta = detectDeviceMeta();
  await saFetch("/api/superadmin/push/subscribe", {
    method: "POST",
    body: JSON.stringify({
      endpoint: sub.endpoint,
      keys: { p256dh, auth },
      ...meta,
      notificationPermission: permission,
    }),
  });
}

export async function sendSuperAdminTestPush(): Promise<void> {
  await saFetch("/api/superadmin/push/test", { method: "POST", body: JSON.stringify({}) });
}
