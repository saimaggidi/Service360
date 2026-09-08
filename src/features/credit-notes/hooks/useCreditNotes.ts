import { useState, useEffect, useMemo } from "react";
import { creditNoteService } from "../services/credit-note.service";
import type { CreditNoteItem } from "@/types/credit-note.types";

export function useCreditNotes() {
  const [creditNotes, setCreditNotes] = useState<CreditNoteItem[]>(() => creditNoteService.getCreditNotes());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  useEffect(() => {
    return creditNoteService.subscribe((updated) => {
      setCreditNotes(updated);
    });
  }, []);

  const filteredCreditNotes = useMemo(() => {
    return creditNotes.filter((cn) => {
      const matchSearch =
        search === "" ||
        cn.id.toLowerCase().includes(search.toLowerCase()) ||
        cn.customer.toLowerCase().includes(search.toLowerCase()) ||
        cn.product.toLowerCase().includes(search.toLowerCase());

      const matchStatus = statusFilter === "ALL" || cn.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [creditNotes, search, statusFilter]);

  const stats = useMemo(() => {
    const total = creditNotes.length;
    const totalIssuedValue = creditNotes.reduce((acc, c) => acc + c.amount, 0);
    const totalAdvanceCollected = creditNotes.reduce((acc, c) => acc + c.advance, 0);
    const activeCNs = creditNotes.filter((c) => c.status === "Issued" || c.status === "Draft").length;
    return { total, totalIssuedValue, totalAdvanceCollected, activeCNs };
  }, [creditNotes]);

  return {
    creditNotes: filteredCreditNotes,
    allCreditNotes: creditNotes,
    stats,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    createCreditNote: creditNoteService.createCreditNote.bind(creditNoteService),
    updateCreditNote: creditNoteService.updateCreditNote.bind(creditNoteService),
    deleteCreditNote: creditNoteService.deleteCreditNote.bind(creditNoteService),
  };
}
