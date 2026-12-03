import { useCallback, useEffect, useState } from "react";
import { referralsService } from "../services/referrals.service";
import type {
  CreateReferralInput,
  ReferralDto,
  UpdateReferralInput,
} from "@/types/referral.types";

export interface ReferralFilterParams {
  search?: string;
  status?: "all" | "Active" | "Inactive";
  category?: string;
}

export function useReferrals(initialFilters?: ReferralFilterParams) {
  const [referrals, setReferrals] = useState<ReferralDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ReferralFilterParams>(
    initialFilters ?? { status: "all" },
  );

  const fetchReferrals = useCallback(
    async (overrideFilters?: ReferralFilterParams) => {
      const activeFilters = overrideFilters ?? filters;
      setLoading(true);
      setError(null);
      try {
        const list = await referralsService.list(activeFilters);
        setReferrals(list);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to load referrals";
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [filters],
  );

  useEffect(() => {
    fetchReferrals();
  }, [fetchReferrals]);

  const createReferral = useCallback(
    async (input: CreateReferralInput): Promise<ReferralDto> => {
      const created = await referralsService.create(input);
      await fetchReferrals();
      return created;
    },
    [fetchReferrals],
  );

  const updateReferral = useCallback(
    async (id: string, input: UpdateReferralInput): Promise<ReferralDto> => {
      const updated = await referralsService.update(id, input);
      await fetchReferrals();
      return updated;
    },
    [fetchReferrals],
  );

  const toggleStatus = useCallback(
    async (
      id: string,
      nextStatus: "Active" | "Inactive",
    ): Promise<ReferralDto> => {
      const updated = await referralsService.updateStatus(id, nextStatus);
      await fetchReferrals();
      return updated;
    },
    [fetchReferrals],
  );

  return {
    referrals,
    loading,
    error,
    filters,
    setFilters,
    refresh: fetchReferrals,
    createReferral,
    updateReferral,
    toggleStatus,
  };
}
