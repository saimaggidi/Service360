import { useEffect, useRef, useCallback } from "react";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { authService } from "../services/auth.service";

const CHECK_INTERVAL_MS = 10 * 1000; // Check every 10 seconds
const THROTTLE_MS = 5 * 1000; // Throttle activity updates to once every 5 seconds

/**
 * Records user activity and signs the user out after 7 days without any, or when
 * the server ends the session. Mounted once in `RoutePermissionGuard`, so it covers
 * both the ERP and the staff portal.
 *
 * @param pathname current route; navigating counts as activity
 * @param enabled false on public and super admin routes
 */
export function useSessionTimeout(pathname: string, enabled: boolean) {
  const router = useRouter();
  const lastRecordedRef = useRef<number>(Date.now());

  const handleTimeout = useCallback((reason: "inactivity" | "unauthorized" | "token_expired") => {
    authService.logout();
    
    if (reason === "inactivity") {
      toast.warning("Session timed out after 7 days of inactivity. Please sign in again.", {
        id: "session-timeout",
      });
    } else if (reason === "unauthorized") {
      toast.error("Session authorization expired. Please sign in again.", {
        id: "session-unauthorized",
      });
    } else if (reason === "token_expired") {
      toast.warning("Your session has expired. Please sign in again.", {
        id: "session-expired",
      });
    }

    router.navigate({ to: "/login" });
  }, [router]);

  useEffect(() => {
    if (!enabled || !authService.isAuthenticated()) return;

    // Record initial activity
    authService.recordActivity();

    // Activity tracker with throttling
    const onUserActivity = () => {
      const now = Date.now();
      if (now - lastRecordedRef.current > THROTTLE_MS) {
        lastRecordedRef.current = now;
        authService.recordActivity();
      }
    };

    const events = ["mousedown", "keydown", "scroll", "touchstart", "click"];
    events.forEach((event) => {
      window.addEventListener(event, onUserActivity, { passive: true });
    });

    // Inactivity interval check
    const intervalId = setInterval(() => {
      if (!authService.isMarkedLoggedIn()) return;

      if (authService.isSessionTimedOut()) {
        handleTimeout("inactivity");
      } else if (authService.isSessionExpired()) {
        handleTimeout("token_expired");
      }
    }, CHECK_INTERVAL_MS);

    // Global 401 unauthorized listener
    const handleUnauthorizedEvent = () => {
      handleTimeout("unauthorized");
    };
    window.addEventListener("auth:unauthorized", handleUnauthorizedEvent);

    return () => {
      events.forEach((event) => {
        window.removeEventListener(event, onUserActivity);
      });
      clearInterval(intervalId);
      window.removeEventListener("auth:unauthorized", handleUnauthorizedEvent);
    };
  }, [handleTimeout, enabled, pathname]);
}
