// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    server: {
      proxy: {
        "/api": {
          target: process.env.VITE_BACKEND_URL || "http://localhost:9000",
          changeOrigin: true,
          secure: false,
          configure: (proxy) => {
            proxy.on("error", (_err: unknown, _req: unknown, res: unknown) => {
              // Suppress noisy terminal proxy error dumps for client aborts and network resets
              if (
                res &&
                typeof res === "object" &&
                !("headersSent" in res && (res as { headersSent: boolean }).headersSent) &&
                "writeHead" in res &&
                typeof (res as { writeHead: (...args: unknown[]) => unknown }).writeHead === "function" &&
                "end" in res &&
                typeof (res as { end: (...args: unknown[]) => unknown }).end === "function"
              ) {
                try {
                  const httpRes = res as {
                    writeHead: (status: number, headers: Record<string, string>) => void;
                    end: (chunk?: string) => void;
                  };
                  httpRes.writeHead(502, { "Content-Type": "application/json" });
                  httpRes.end(
                    JSON.stringify({
                      success: false,
                      error: { message: "Service temporarily unavailable via proxy", code: "PROXY_ERROR" },
                    })
                  );
                } catch {
                  // ignore socket closing issues
                }
              }
            });
          },
        },
      },
    },
  },
});
