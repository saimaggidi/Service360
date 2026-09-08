import { useState, useEffect, useMemo } from "react";
import { quotationService } from "../services/quotation.service";
import type { Quotation } from "@/types/quotation.types";

export function useQuotations() {
  const [quotations, setQuotations] = useState<Quotation[]>(() => quotationService.getQuotations());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  useEffect(() => {
    return quotationService.subscribe((updated) => {
      setQuotations(updated);
    });
  }, []);

  const filteredQuotations = useMemo(() => {
    return quotations.filter((q) => {
      const matchSearch =
        search === "" ||
        q.quotationNo.toLowerCase().includes(search.toLowerCase()) ||
        q.customerName.toLowerCase().includes(search.toLowerCase());

      const matchStatus = statusFilter === "ALL" || q.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [quotations, search, statusFilter]);

  const stats = useMemo(() => {
    const total = quotations.length;
    const sent = quotations.filter((q) => q.status === "Sent").length;
    const approved = quotations.filter((q) => q.status === "Approved").length;
    const totalValue = quotations.reduce((acc, q) => acc + q.totalAmount, 0);
    return { total, sent, approved, totalValue };
  }, [quotations]);

  return {
    quotations: filteredQuotations,
    allQuotations: quotations,
    stats,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    createQuotation: quotationService.createQuotation.bind(quotationService),
    updateQuotation: quotationService.updateQuotation.bind(quotationService),
    deleteQuotation: quotationService.deleteQuotation.bind(quotationService),
  };
}
