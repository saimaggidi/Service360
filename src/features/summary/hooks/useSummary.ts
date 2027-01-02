import { useCallback, useEffect, useMemo, useState } from "react";
import {
  resolveGstPeriodBounds,
  type GstPeriodPreset,
} from "@/features/reports/utils/gst-period";
import type {
  SummaryOverviewCardDto,
  SummaryTabKey,
  SummaryTabResponseDto,
} from "@/types/summary.types";
import { summaryService } from "../services/summary.service";

function todayIstIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function useSummary() {
  const [activeTab, setActiveTab] = useState<SummaryTabKey>("customers");
  const [preset, setPreset] = useState<GstPeriodPreset>("all");
  const [customFrom, setCustomFrom] = useState<string>(() => todayIstIso());
  const [customTo, setCustomTo] = useState<string>(() => todayIstIso());
  const [search, setSearch] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [overview, setOverview] = useState<SummaryOverviewCardDto[]>([]);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [tabData, setTabData] = useState<SummaryTabResponseDto | null>(null);
  const [loadingTab, setLoadingTab] = useState(true);
  const [loadingSectionIds, setLoadingSectionIds] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  const bounds = useMemo(
    () => resolveGstPeriodBounds(preset, "", customFrom, customTo),
    [preset, customFrom, customTo],
  );

  const fetchOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const cards = await summaryService.getOverview({
        fromDate: bounds.fromSec,
        toDate: bounds.toSec,
      });
      setOverview(cards);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load summary overview");
    } finally {
      setLoadingOverview(false);
    }
  }, [bounds.fromSec, bounds.toSec]);

  const fetchTab = useCallback(async () => {
    setLoadingTab(true);
    setError(null);
    try {
      const detail = await summaryService.getTabDetail(activeTab, {
        fromDate: bounds.fromSec,
        toDate: bounds.toSec,
        search: search.trim() || undefined,
        page: 1,
        limit: 10,
      });
      setTabData(detail);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load summary details");
    } finally {
      setLoadingTab(false);
    }
  }, [activeTab, bounds.fromSec, bounds.toSec, search]);

  const fetchSectionPage = useCallback(
    async (sectionId: string, page: number, limit: number) => {
      setLoadingSectionIds((prev) => ({ ...prev, [sectionId]: true }));
      try {
        const res = await summaryService.getTabDetail(activeTab, {
          fromDate: bounds.fromSec,
          toDate: bounds.toSec,
          search: search.trim() || undefined,
          sectionId,
          page,
          limit,
        });
        const updatedSec = res.sections.find((s) => s.id === sectionId);
        if (!updatedSec) return;
        setTabData((prev) => {
          if (!prev || prev.tabKey !== activeTab) return prev;
          return {
            ...prev,
            sections: prev.sections.map((s) => (s.id === sectionId ? updatedSec : s)),
          };
        });
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load section page");
      } finally {
        setLoadingSectionIds((prev) => ({ ...prev, [sectionId]: false }));
      }
    },
    [activeTab, bounds.fromSec, bounds.toSec, search],
  );

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview, refreshTick]);

  useEffect(() => {
    void fetchTab();
  }, [fetchTab, refreshTick]);

  return {
    activeTab,
    setActiveTab: (next: SummaryTabKey) => {
      setActiveTab(next);
      setSearch("");
    },
    preset,
    setPreset,
    customFrom,
    setCustomFrom,
    customTo,
    setCustomTo,
    search,
    setSearch,
    overview,
    loadingOverview,
    tabData,
    loadingTab,
    loadingSectionIds,
    fetchSectionPage,
    error,
    refresh: () => setRefreshTick((n) => n + 1),
  };
}
