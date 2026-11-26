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

export function useCreditNotes(initialParams?: CreditNoteListParams) {
  const [creditNotes, setCreditNotes] = useState<CreditNoteRecord[]>([]);
  const [stats, setStats] = useState<CreditNoteStats>(EMPTY_STATS);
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

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [listRes, statsRes] = await Promise.all([
        creditNoteService.list({
          page: page ?? 1,
          limit: limit ?? 100,
          search,
          status,
          tab,
          customerId,
          issueDateFrom,
          issueDateTo,
        }),
        creditNoteService.getStats(),
      ]);
      setCreditNotes(listRes.data);
      setStats(statsRes);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load credit notes";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, status, tab, customerId, issueDateFrom, issueDateTo]);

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
    stats,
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
