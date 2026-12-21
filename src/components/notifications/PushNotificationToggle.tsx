import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  BellOff,
  BellRing,
  CheckCircle2,
  Loader2,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  PUSH_STATE_EVENT,
  disablePush,
  enablePush,
  getPushState,
  sendTestPush,
  type PushState,
} from "@/lib/push-notifications";
import { cn } from "@/lib/utils";

function errorMessage(err: unknown, fallback: string): string {
  if (
    err &&
    typeof err === "object" &&
    "message" in err &&
    typeof err.message === "string" &&
    err.message
  ) {
    return err.message;
  }
  return fallback;
}

function isWindows(): boolean {
  return (
    typeof navigator !== "undefined" && /Windows/i.test(navigator.userAgent)
  );
}

/**
 * Lets the user turn on push notifications for this device, so alerts arrive
 * even when the app is closed. Renders nothing where push can never work.
 */
export function PushNotificationToggle({
  description,
  className,
}: {
  /** What this person will be alerted about, e.g. "staff punch in / punch out". */
  description: string;
  className?: string;
}) {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState<"enable" | "disable" | "test" | null>(null);

  const refresh = useCallback(async () => {
    try {
      setState(await getPushState());
    } catch {
      setState("unsupported");
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onChange = () => void refresh();
    window.addEventListener(PUSH_STATE_EVENT, onChange);
    window.addEventListener("focus", onChange);
    return () => {
      window.removeEventListener(PUSH_STATE_EVENT, onChange);
      window.removeEventListener("focus", onChange);
    };
  }, [refresh]);

  const handleEnable = async () => {
    setBusy("enable");
    try {
      const next = await enablePush();
      setState(next);
      if (next === "subscribed") {
        toast.success("Push notifications enabled on this device");
      } else if (next === "denied") {
        toast.error(
          "Notifications are blocked for this site in your browser settings",
        );
      } else if (next === "server-disabled") {
        toast.error("Push notifications are not set up on the server yet");
      }
    } catch (err) {
      toast.error(errorMessage(err, "Could not enable push notifications"));
      void refresh();
    } finally {
      setBusy(null);
    }
  };

  const handleDisable = async () => {
    setBusy("disable");
    try {
      setState(await disablePush());
      toast.success("Push notifications turned off on this device");
    } catch (err) {
      toast.error(errorMessage(err, "Could not turn off push notifications"));
    } finally {
      setBusy(null);
    }
  };

  const handleTest = async () => {
    setBusy("test");
    try {
      const res = await sendTestPush();
      if (res.delivered > 0) {
        toast.success("Test sent. It should appear as a system notification.");
      } else {
        toast.error(
          "The test could not be delivered. Try turning push off and on again.",
        );
        void refresh();
      }
    } catch (err) {
      toast.error(errorMessage(err, "Could not send a test notification"));
    } finally {
      setBusy(null);
    }
  };

  // Nothing useful to offer: no push in this browser, or the server has it switched off.
  if (state === null || state === "unsupported" || state === "server-disabled")
    return null;

  const shell = (tone: "info" | "ok" | "warn", children: ReactNode) => (
    <div
      className={cn(
        "rounded-xl border p-3 text-xs space-y-2",
        tone === "ok" && "border-emerald-500/30 bg-emerald-500/5",
        tone === "info" && "border-primary/25 bg-primary/5",
        tone === "warn" && "border-amber-500/30 bg-amber-500/5",
        className,
      )}
    >
      {children}
    </div>
  );

  if (state === "ios-install-required") {
    return shell(
      "info",
      <div className="flex items-start gap-2">
        <Smartphone className="h-4 w-4 shrink-0 text-primary mt-0.5" />
        <span className="text-muted-foreground leading-snug">
          To get alerts on iPhone or iPad when the app is closed, tap{" "}
          <b>Share</b> → <b>Add to Home Screen</b>, open the app from the Home
          Screen, and turn on notifications here.
        </span>
      </div>,
    );
  }

  if (state === "denied") {
    return shell(
      "warn",
      <div className="flex items-start gap-2">
        <BellOff className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
        <span className="text-muted-foreground leading-snug">
          Notifications are blocked for this site. Click the lock icon next to
          the address bar → <b>Site settings</b> → allow <b>Notifications</b>,
          then reload the page.
        </span>
      </div>,
    );
  }

  if (state === "subscribed") {
    return shell(
      "ok",
      <>
        <div className="flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
          <span className="text-muted-foreground leading-snug">
            Push notifications are on for this device. You will be alerted about{" "}
            {description} even when the app is closed.
            {isWindows() && (
              <>
                {" "}
                To also get them with the browser fully closed, enable “Continue
                running background apps” in your browser’s system settings.
              </>
            )}
          </span>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 text-[11px] cursor-pointer"
            disabled={busy !== null}
            onClick={() => void handleTest()}
          >
            {busy === "test" && <Loader2 className="h-3 w-3 animate-spin" />}
            Send test
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 text-[11px] cursor-pointer"
            disabled={busy !== null}
            onClick={() => void handleDisable()}
          >
            {busy === "disable" && <Loader2 className="h-3 w-3 animate-spin" />}
            Turn off
          </Button>
        </div>
      </>,
    );
  }

  // "default" (never asked) or "unsubscribed" (allowed before, but not subscribed now)
  return shell(
    "info",
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-start gap-2">
        <BellRing className="h-4 w-4 shrink-0 text-primary mt-0.5" />
        <span className="text-muted-foreground leading-snug">
          Get alerts about {description} even when the app is closed.
        </span>
      </div>
      <Button
        type="button"
        size="sm"
        className="h-7 text-[11px] shrink-0 cursor-pointer"
        disabled={busy !== null}
        onClick={() => void handleEnable()}
      >
        {busy === "enable" && <Loader2 className="h-3 w-3 animate-spin" />}
        Enable
      </Button>
    </div>,
  );
}
