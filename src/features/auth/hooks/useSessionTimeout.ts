import { useEffect, useRef, useCallback } from "react";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { authService } from "../services/auth.service";

const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes
const CHECK_INTERVAL_MS = 10 * 1000; // Check every 10 seconds
const THROTTLE_MS = 5 * 1000; // Throttle activity updates to once every 5 seconds

export function useSessionTimeout(timeoutMs: number = INACTIVITY_TIMEOUT_MS) {
  const router = useRouter();
  const lastRecordedRef = useRef<number>(Date.now());

  const handleTimeout = useCallback((reason: "inactivity" | "unauthorized" | "token_expired") => {
    authService.logout();
    
    if (reason === "inactivity") {
      toast.warning("Session timed out after 15 minutes of inactivity. Please sign in again.", {
        id: "session-timeout",
      });
    } else if (reason === "unauthorized") {
      toast.error("Session authorization expired. Please sign in again.", {
        id: "session-unauthorized",
      });
    } else if (reason === "token_expired") {
      toast.warning("Your authentication token has expired. Please sign in again.", {
        id: "session-expired",
      });
    }

    router.navigate({ to: "/login" });
  }, [router]);

  useEffect(() => {
    if (!authService.isAuthenticated()) return;

    // Record initial activity
    authService.recordActivity();

    // Check if current token or session is already expired
    if (authService.isTokenExpired()) {
      handleTimeout("token_expired");
      return;
    }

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
      if (!authService.isAuthenticated()) return;

      if (authService.isSessionTimedOut(timeoutMs)) {
        handleTimeout("inactivity");
      } else if (authService.isTokenExpired()) {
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
  }, [handleTimeout, timeoutMs]);
}
