import { useEffect, useState } from "react";
import { BellRing, CheckCircle2, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  enableErpPushNotifications,
  getPlatformPushGuidance,
  isCurrentDeviceSubscribed,
  supportsWebPush,
} from "@/lib/push-notifications";

const DISMISS_KEY = "vyavast_push_banner_dismissed";

export function BackgroundPushPromptBanner() {
  const [visible, setVisible] = useState(false);
  const [enabling, setEnabling] = useState(false);
  const [enabledNow, setEnabledNow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(DISMISS_KEY) === "1") return;
    if (!supportsWebPush()) return;
    if (Notification.permission === "denied") return;

    void isCurrentDeviceSubscribed().then((subscribed) => {
      if (!subscribed) {
        setVisible(true);
      }
    });
  }, []);

  if (!visible) return null;

  const guidance = getPlatformPushGuidance();

  const handleEnable = async () => {
    try {
      setEnabling(true);
      await enableErpPushNotifications();
      setEnabledNow(true);
      toast.success("Background push notifications enabled for this device!");
      setTimeout(() => setVisible(false), 1800);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not enable push notifications");
    } finally {
      setEnabling(false);
    }
  };

  return (
    <div className="rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
          {enabledNow ? <CheckCircle2 className="h-4 w-4" /> : <BellRing className="h-4 w-4" />}
        </div>
        <div className="min-w-0 space-y-0.5">
          <div className="text-xs font-bold text-foreground">
            {enabledNow
              ? "Background Push Enabled!"
              : "Enable Real-Time Background Push Notifications"}
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {!guidance.supported && guidance.reason
              ? guidance.reason
              : "Receive service, payment due (10:00 AM), and support alerts even when this tab is closed or your phone is locked."}
          </p>
        </div>
      </div>

      {!enabledNow && (
        <div className="flex items-center gap-2 shrink-0">
          {guidance.supported && (
            <Button
              type="button"
              size="sm"
              disabled={enabling}
              onClick={() => void handleEnable()}
              className="h-8 text-xs gap-1.5 cursor-pointer"
            >
              {enabling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BellRing className="h-3.5 w-3.5" />}
              {enabling ? "Enabling..." : "Enable Notifications"}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Dismiss"
            className="h-8 w-8 cursor-pointer"
            onClick={() => {
              sessionStorage.setItem(DISMISS_KEY, "1");
              setVisible(false);
            }}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  );
}
