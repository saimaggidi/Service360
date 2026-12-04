import { useCallback, useEffect, useState } from "react";
import { followUpService } from "../services/follow-up.service";
import type {
  CreateFollowUpPayload,
  FollowUpRecord,
  FollowUpStats,
  LogFollowUpOutcomePayload,
} from "@/types/follow-up.types";

const EMPTY_STATS: FollowUpStats = {
  total: 0,
  scheduled: 0,
  missed: 0,
  completed: 0,
  pending: 0,
};

export function useFollowUps() {
  const [records, setRecords] = useState<FollowUpRecord[]>([]);
  const [stats, setStats] = useState<FollowUpStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, overview] = await Promise.all([
        followUpService.list(),
        followUpService.getOverview().catch(() => null),
      ]);
      setRecords(res.records);
      setStats(overview ?? res.stats);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to load follow-ups";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const createFollowUp = useCallback(
    async (payload: CreateFollowUpPayload): Promise<FollowUpRecord> => {
      const created = await followUpService.create(payload);
      await refetch();
      return created;
    },
    [refetch],
  );

  const logOutcome = useCallback(
    async (
      followUpId: string,
      payload: LogFollowUpOutcomePayload,
    ): Promise<FollowUpRecord> => {
      const updated = await followUpService.logOutcome(followUpId, payload);
      await refetch();
      return updated;
    },
    [refetch],
  );

  const convertToLead = useCallback(
    async (
      followUpId: string,
    ): Promise<{
      record: FollowUpRecord;
      leadId: string;
      leadCode: string;
    }> => {
      const result = await followUpService.convertToLead(followUpId);
      await refetch();
      return result;
    },
    [refetch],
  );

  return {
    records,
    stats,
    loading,
    error,
    refetch,
    createFollowUp,
    logOutcome,
    convertToLead,
  };
}
