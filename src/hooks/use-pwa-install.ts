import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt(): Promise<void>;
}

declare global {
  interface Window {
    __pwaInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

const PWA_INSTALLED_KEY = "vyavast_pwa_installed";

function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const standaloneMql = window.matchMedia?.("(display-mode: standalone)").matches;
  const navStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(standaloneMql || navStandalone);
}

function isIosDevice(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent || "";
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1)
  );
}

export function usePwaInstall() {
  const [, setTick] = useState(0);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  useEffect(() => {
    const sync = () => setTick((t) => t + 1);
    window.addEventListener("vyavast-pwa-update", sync);
    window.addEventListener("beforeinstallprompt", sync);
    window.addEventListener("appinstalled", sync);

    const mql = window.matchMedia?.("(display-mode: standalone)");
    const onDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        window.__pwaInstallPrompt = null;
        try {
          localStorage.setItem(PWA_INSTALLED_KEY, "1");
        } catch {
          // ignore
        }
        sync();
      }
    };
    mql?.addEventListener?.("change", onDisplayModeChange);

    return () => {
      window.removeEventListener("vyavast-pwa-update", sync);
      window.removeEventListener("beforeinstallprompt", sync);
      window.removeEventListener("appinstalled", sync);
      mql?.removeEventListener?.("change", onDisplayModeChange);
    };
  }, []);

  const isStandalone = isRunningStandalone();
  const hasNativePrompt = typeof window !== "undefined" && Boolean(window.__pwaInstallPrompt);
  const isIos = isIosDevice() && !isStandalone;

  let isPersistedInstalled = false;
  if (typeof window !== "undefined") {
    try {
      isPersistedInstalled = localStorage.getItem(PWA_INSTALLED_KEY) === "1";
    } catch {
      isPersistedInstalled = false;
    }
  }

  const isInstalled = isStandalone || (isPersistedInstalled && !hasNativePrompt);
  const showInstallButton = !isInstalled && (hasNativePrompt || isIos);

  const promptInstall = useCallback(async () => {
    const promptEvent = typeof window !== "undefined" ? window.__pwaInstallPrompt : null;
    if (promptEvent) {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice.catch(() => null);
      if (choice?.outcome === "accepted") {
        window.__pwaInstallPrompt = null;
        try {
          localStorage.setItem(PWA_INSTALLED_KEY, "1");
        } catch {
          // ignore
        }
        setTick((t) => t + 1);
      }
      return;
    }

    if (isIosDevice()) {
      setIosGuideOpen(true);
    }
  }, []);

  return {
    showInstallButton,
    isInstalled,
    iosGuideOpen,
    setIosGuideOpen,
    promptInstall,
  };
}
