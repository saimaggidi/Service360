import { useEffect, useState } from "react";
import { authService } from "@/features/auth/services/auth.service";
import { serviceWorkQueueService } from "@/features/services/services/service-work-queue.service";
import { hasPermission } from "@/lib/permissions";

export type NavBadgeMap = Record<string, number>;

/**
 * Fetches live operational badge counts for navigation items when permitted.
 * Never returns hardcoded or dummy numbers; hides badges when counts are 0 or unavailable.
 */
export function useNavBadges(enabled: boolean): NavBadgeMap {
  const [badges, setBadges] = useState<NavBadgeMap>({});

  useEffect(() => {
    if (!enabled || !hasPermission("services:view")) {
      setBadges({});
      return;
    }

    let cancelled = false;

    const loadBadges = async () => {
      try {
        const summary = await serviceWorkQueueService.getSummary();
        if (cancelled) return;
        const actionableServices =
          (summary.tabs.pendingList ?? 0) + (summary.tabs.pendingPayment ?? 0);
        const next: NavBadgeMap = {};
        if (actionableServices > 0) {
          next["/services"] = actionableServices;
        }
        setBadges(next);
      } catch {
        // Silently omit badge if summary endpoint is temporarily unavailable
      }
    };

    void loadBadges();
    const interval = window.setInterval(() => {
      if (authService.canPoll()) void loadBadges();
    }, 120_000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [enabled]);

  return badges;
}
