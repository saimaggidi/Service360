import { useCallback, useEffect, useState } from "react";
import { creditNoteService } from "../services/credit-note.service";
import type {
  ApplyCreditNotePayload,
  ConvertCreditNotePayload,
  CreateCreditNotePayload,
  CreditNoteListParams,
  CreditNoteRecord,
  CreditNoteStats,
  UpdateCreditNotePayload,
} from "@/types/credit-note.types";

const EMPTY_STATS: CreditNoteStats = {
  totalNotes: 0,
  draftCount: 0,
  issuedCount: 0,
  adjustedCount: 0,
  partiallyRefundedCount: 0,
  refundedCount: 0,
  partiallySettledCount: 0,
  invoicedCount: 0,
  cancelledCount: 0,
  pendingConversionCount: 0,
  invoicedOrAdjustedCount: 0,
  totalOrderValue: 0,
  totalAdvanceHeld: 0,
  totalAdjustedToInvoice: 0,
  totalRefundedAmount: 0,
  totalUnsettledAmount: 0,
};

// Safety cap for auto-paging (MAX_AUTO_PAGES × limit rows).
const MAX_AUTO_PAGES = 50;

export function useCreditNotes(initialParams?: CreditNoteListParams) {
  const [creditNotes, setCreditNotes] = useState<CreditNoteRecord[]>([]);
  const [overview, setOverview] = useState<{
    totalNotes: number;
    totalAdvanceHeld: number;
    totalAdjustedToInvoice: number;
    pendingConversion: number;
  }>({
    totalNotes: 0,
    totalAdvanceHeld: 0,
    totalAdjustedToInvoice: 0,
    pendingConversion: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const search = initialParams?.search;
  const status = initialParams?.status;
  const tab = initialParams?.tab;
  const customerId = initialParams?.customerId;
  const issueDateFrom = initialParams?.issueDateFrom;
  const issueDateTo = initialParams?.issueDateTo;
  const page = initialParams?.page;
  const limit = initialParams?.limit;
  const sortBy = initialParams?.sortBy;
  const sortOrder = initialParams?.sortOrder;

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const baseParams: CreditNoteListParams = {
        limit: limit ?? 100,
        search,
        status,
        tab,
        customerId,
        issueDateFrom,
        issueDateTo,
        sortBy,
        sortOrder,
      };
      const [listRes, overviewRes] = await Promise.all([
        creditNoteService.list({ ...baseParams, page: page ?? 1 }),
        creditNoteService.getOverview(),
      ]);

      const rows = [...listRes.data];
      // When no explicit page was requested, load every page so callers that
      // search / filter / count client-side see the full data set.
      if (page === undefined && listRes.totalPages > 1) {
        const remainingPages = Math.min(listRes.totalPages, MAX_AUTO_PAGES);
        const rest = await Promise.all(
          Array.from({ length: remainingPages - 1 }, (_, i) =>
            creditNoteService.list({ ...baseParams, page: i + 2 })
          )
        );
        const seen = new Set(rows.map((r) => r.creditNoteId));
        for (const res of rest) {
          for (const r of res.data) {
            if (!seen.has(r.creditNoteId)) {
              seen.add(r.creditNoteId);
              rows.push(r);
            }
          }
        }
      }

      setCreditNotes(rows);
      setOverview(overviewRes);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load credit notes";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, status, tab, customerId, issueDateFrom, issueDateTo, sortBy, sortOrder]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createCreditNote = useCallback(
    async (payload: CreateCreditNotePayload): Promise<CreditNoteRecord> => {
      const created = await creditNoteService.create(payload);
      await refresh();
      return created;
    },
    [refresh]
  );

  const updateCreditNote = useCallback(
    async (idOrCode: string, payload: UpdateCreditNotePayload): Promise<CreditNoteRecord> => {
      const updated = await creditNoteService.update(idOrCode, payload);
      await refresh();
      return updated;
    },
    [refresh]
  );

  const convertToInvoice = useCallback(
    async (idOrCode: string, payload?: ConvertCreditNotePayload) => {
      const result = await creditNoteService.convertToInvoice(idOrCode, payload);
      await refresh();
      return result;
    },
    [refresh]
  );

  const applyToInvoice = useCallback(
    async (idOrCode: string, payload: ApplyCreditNotePayload) => {
      const result = await creditNoteService.applyToInvoice(idOrCode, payload);
      await refresh();
      return result;
    },
    [refresh]
  );

  const removeCreditNote = useCallback(
    async (idOrCode: string): Promise<boolean> => {
      const deleted = await creditNoteService.remove(idOrCode);
      await refresh();
      return deleted;
    },
    [refresh]
  );

  return {
    creditNotes,
    overview,
    loading,
    error,
    refresh,
    createCreditNote,
    updateCreditNote,
    convertToInvoice,
    applyToInvoice,
    removeCreditNote,
  };
}
