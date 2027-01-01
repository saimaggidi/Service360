import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import "../styles.css";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  const router = useRouter();

  return (
    <div className="min-h-dvh w-full bg-gradient-to-b from-slate-50 via-white to-sky-50/50 text-slate-900 flex flex-col items-center justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-sm shadow-xl shadow-slate-200/50 p-6 sm:p-10 text-center">
        {/* Brand Lockup */}
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1 mb-5">
          <img
            src="/brand/vyavast-icon.png"
            alt="VYAVAST"
            className="h-4 w-4 object-contain"
          />
          <span className="text-[11px] font-bold tracking-wider uppercase text-slate-700">
            VYAVAST ERP
          </span>
        </div>

        {/* Custom 3D Isometric 404 Illustration */}
        <div className="mx-auto mb-6 max-w-[300px] sm:max-w-[340px] overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/80 shadow-xs">
          <img
            src="/brand/404-illustration.jpg"
            alt="404 Page Not Found"
            className="w-full h-auto object-cover"
          />
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200/80 px-3 py-0.5 text-xs font-bold text-sky-700">
          Error 404
        </div>
        <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Page not found
        </h1>
        <p className="mt-2 mx-auto max-w-md text-sm text-slate-600 leading-relaxed">
          The page or record you&apos;re looking for doesn&apos;t exist, was moved, or the link may be outdated.
        </p>

        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                router.history.back();
              } else {
                void router.navigate({ to: "/" });
              }
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 cursor-pointer"
          >
            Go Back
          </button>
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            Go to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

function isTransientNavigationError(err: Error): boolean {
  const msg = (err.message || "").toLowerCase();
  return (
    err.name === "AbortError" ||
    msg.includes("aborted") ||
    msg.includes("signal is aborted")
  );
}

function isChunkLoadError(err: Error): boolean {
  const msg = (err.message || "").toLowerCase();
  return (
    msg.includes("failed to fetch dynamically imported module") ||
    msg.includes("importing a module script failed") ||
    msg.includes("loading chunk") ||
    msg.includes("chunkloaderror")
  );
}

function purgeCachesAndReload(storageKey?: string) {
  if (typeof window === "undefined") return;
  try {
    if (storageKey) {
      sessionStorage.removeItem(storageKey);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }

  const purge =
    "caches" in window
      ? caches
          .keys()
          .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
          .catch(() => {})
      : Promise.resolve();

  void purge.finally(() => {
    window.location.reload();
  });
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const err = error instanceof Error ? error : new Error(String(error));
  const router = useRouter();
  const transient = isTransientNavigationError(err);
  const chunkErr = isChunkLoadError(err);
  const reloadKey =
    typeof window !== "undefined" ? `chunk_reload_${window.location.pathname}` : "";

  useEffect(() => {
    if (transient) {
      reset();
      void router.invalidate();
      return;
    }
    if (chunkErr && typeof window !== "undefined") {
      try {
        if (!sessionStorage.getItem(reloadKey)) {
          sessionStorage.setItem(reloadKey, "1");
          purgeCachesAndReload();
          return;
        }
      } catch {
        // Fall through to showing the styled error card
      }
    }
    console.error(err);
    reportLovableError(err, { boundary: "tanstack_root_error_component" });
  }, [err, transient, chunkErr, reloadKey, reset, router]);

  if (transient) {
    return null;
  }

  return (
    <div className="min-h-dvh w-full bg-gradient-to-b from-slate-50 via-white to-sky-50/50 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm shadow-xl shadow-slate-200/50 dark:shadow-black/40 p-6 sm:p-10 text-center">
        {/* Brand Lockup */}
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1 mb-5">
          <img
            src="/brand/vyavast-icon.png"
            alt="VYAVAST"
            className="h-4 w-4 object-contain"
          />
          <span className="text-[11px] font-bold tracking-wider uppercase text-slate-700 dark:text-slate-200">
            VYAVAST ERP
          </span>
        </div>

        {/* Cohesive 3D Isometric Illustration */}
        <div className="mx-auto mb-6 max-w-[300px] sm:max-w-[340px] overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 shadow-xs">
          <img
            src="/brand/404-illustration.jpg"
            alt={chunkErr ? "App update available" : "Page unavailable"}
            className="w-full h-auto object-cover"
          />
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 dark:bg-sky-950/60 border border-sky-200/80 dark:border-sky-800 px-3 py-0.5 text-xs font-bold text-sky-700 dark:text-sky-300">
          {chunkErr ? "Update Available" : "Error 404"}
        </div>
        <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
          {chunkErr ? "New version available" : "Something went wrong"}
        </h1>
        <p className="mt-2 mx-auto max-w-md text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          {chunkErr
            ? "A newer version of VYAVAST ERP was deployed while this tab was open. Refresh the page to load the latest version."
            : "This page couldn't be loaded right now. You can try refreshing or return to the home page."}
        </p>

        {import.meta.env.DEV && error ? (
          <details className="mt-5 mx-auto max-w-lg text-left">
            <summary className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 text-center">
              Technical details (dev only)
            </summary>
            <div className="mt-2 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 text-xs font-mono overflow-auto max-h-40 whitespace-pre-wrap">
              {err.message || String(error)}
              {err.stack && <div className="mt-2 opacity-70 text-[10px]">{err.stack}</div>}
            </div>
          </details>
        ) : null}

        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (chunkErr) {
                purgeCachesAndReload(reloadKey);
              } else {
                void router.invalidate();
                reset();
              }
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 cursor-pointer"
          >
            {chunkErr ? "Refresh Page" : "Try Again"}
          </button>
          <a
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 shadow-2xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            Go to Home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Service360 — Sales & Service Command Center" },
      {
        name: "description",
        content:
          "Enterprise-grade Sales & Service ERP for water purifiers, solar, HVAC, CCTV, medical equipment and multi-branch service companies.",
      },
      { name: "theme-color", content: "#0f2547" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: "VYAVAST" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/brand/pwa-icon-192.png" },
      { rel: "icon", href: "/favicon.png?v=2", type: "image/png" },
      { rel: "icon", href: "/favicon.svg?v=2", type: "image/svg+xml" },
      { rel: "shortcut icon", href: "/favicon.ico?v=2" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("service360_theme");if(t==="dark"){document.documentElement.classList.add("dark");}else{document.documentElement.classList.remove("dark");}}catch(e){}window.__pwaInstallPrompt=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__pwaInstallPrompt=e;try{localStorage.removeItem("vyavast_pwa_installed");}catch(err){}window.dispatchEvent(new Event("vyavast-pwa-update"));});window.addEventListener("appinstalled",function(){window.__pwaInstallPrompt=null;try{localStorage.setItem("vyavast_pwa_installed","1");}catch(err){}window.dispatchEvent(new Event("vyavast-pwa-update"));});})();`,
          }}
        />
        <style>{`
          html, body { font-family: system-ui, -apple-system, sans-serif; margin: 0; background-color: #f8fafc; color: #0f172a; }
          html.dark, html.dark body { background-color: #020617; color: #f8fafc; }
          img[alt="VYAVAST"] { max-height: 40px; max-width: 160px; object-fit: contain; }
        `}</style>
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

import { Toaster } from "@/components/ui/sonner";
import { NavigationHistoryProvider } from "@/lib/navigation-history";
import { RoutePermissionGuard } from "@/app/guards/RoutePermissionGuard";
import { syncPushSubscription } from "@/lib/push-notifications";

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    if (typeof window === "undefined") return;

    const recoverStylesheet = () => {
      try {
        const key = "css_reload_once";
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, "1");
      } catch {
        // Proceed without sessionStorage guard if restricted
      }

      const purge =
        "caches" in window
          ? caches
              .keys()
              .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
              .catch(() => {})
          : Promise.resolve();

      void purge.finally(() => {
        window.location.reload();
      });
    };

    const handleResourceError = (event: Event) => {
      const target = event.target as HTMLLinkElement | null;
      if (
        target &&
        target.tagName === "LINK" &&
        target.rel === "stylesheet" &&
        typeof target.href === "string" &&
        target.href.includes("/assets/")
      ) {
        recoverStylesheet();
      }
    };

    const handlePreloadError = (event: Event) => {
      event.preventDefault();
      try {
        const key = `chunk_reload_${window.location.pathname}`;
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, "1");
      } catch {
        // Proceed without sessionStorage guard if restricted
      }
      purgeCachesAndReload();
    };

    window.addEventListener("error", handleResourceError, true);
    window.addEventListener("vite:preloadError", handlePreloadError);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then(() => {
          // Keep this device's push subscription bound to the logged-in user (no prompt).
          if (localStorage.getItem("service360_is_logged_in") === "true") {
            void syncPushSubscription();
          }
        })
        .catch(() => {
          // Ignore registration errors in unsupported/restricted environments
        });
    }

    return () => {
      window.removeEventListener("error", handleResourceError, true);
      window.removeEventListener("vite:preloadError", handlePreloadError);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <NavigationHistoryProvider>
        <RoutePermissionGuard>
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <Outlet />
        </RoutePermissionGuard>
        <Toaster />
      </NavigationHistoryProvider>
    </QueryClientProvider>
  );
}
