import { useCallback, useEffect, useMemo, useState } from "react";
import { useMasterOptions } from "@/features/masters";
import { referralsService } from "../services/referrals.service";
import type {
  CombinedLeadSourceType,
  ReferralOptionDto,
} from "@/types/referral.types";

export interface CombinedLeadSourceOption {
  key: string;
  sourceType: CombinedLeadSourceType;
  id: string;
  label: string;
  subtitle?: string;
  badge: "Lead Source" | "Referral";
}

export function encodeCombinedLeadSourceKey(
  sourceType: CombinedLeadSourceType,
  id: string,
): string {
  return `${sourceType}:${id}`;
}

export function decodeCombinedLeadSourceKey(
  key: string,
): { sourceType: CombinedLeadSourceType; id: string } | null {
  if (key.startsWith("lead_source:")) {
    const id = key.slice("lead_source:".length);
    return id ? { sourceType: "lead_source", id } : null;
  }
  if (key.startsWith("referral:")) {
    const id = key.slice("referral:".length);
    return id ? { sourceType: "referral", id } : null;
  }
  return null;
}

export function useCombinedLeadSources(enabled = true) {
  const {
    leadSources,
    loading: loadingLeadSources,
    refresh: refreshMasters,
  } = useMasterOptions(["lead-sources"], enabled);
  const [referrals, setReferrals] = useState<ReferralOptionDto[]>([]);
  const [loadingReferrals, setLoadingReferrals] = useState(false);

  const loadReferrals = useCallback(async () => {
    if (!enabled) return;
    setLoadingReferrals(true);
    try {
      const list = await referralsService.getOptions();
      setReferrals(list);
    } catch {
      setReferrals([]);
    } finally {
      setLoadingReferrals(false);
    }
  }, [enabled]);

  useEffect(() => {
    loadReferrals();
  }, [loadReferrals]);

  const refresh = useCallback(async () => {
    await Promise.all([refreshMasters(["lead-sources"]), loadReferrals()]);
  }, [refreshMasters, loadReferrals]);

  const leadSourceOptions = useMemo<CombinedLeadSourceOption[]>(
    () =>
      leadSources
        .filter((item) => item.isActive !== false)
        .map((item) => ({
          key: encodeCombinedLeadSourceKey("lead_source", item.id),
          sourceType: "lead_source" as const,
          id: item.id,
          label: item.name,
          badge: "Lead Source" as const,
        })),
    [leadSources],
  );

  const referralOptions = useMemo<CombinedLeadSourceOption[]>(
    () =>
      referrals.map((ref) => ({
        key: encodeCombinedLeadSourceKey("referral", ref.id),
        sourceType: "referral" as const,
        id: ref.id,
        label: ref.name,
        subtitle: ref.companyName || ref.referralCategory,
        badge: "Referral" as const,
      })),
    [referrals],
  );

  const options = useMemo<CombinedLeadSourceOption[]>(
    () => [...leadSourceOptions, ...referralOptions],
    [leadSourceOptions, referralOptions],
  );

  return {
    leadSources: leadSourceOptions,
    referrals: referralOptions,
    options,
    loading: loadingLeadSources || loadingReferrals,
    refresh,
  };
}
