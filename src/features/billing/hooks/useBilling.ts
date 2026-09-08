import { useState, useEffect, useMemo } from "react";
import { billingService } from "../services/billing.service";
import type { InvoiceItem } from "@/types/billing.types";

export function useBilling() {
  const [invoices, setInvoices] = useState<InvoiceItem[]>(() => billingService.getInvoices());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  useEffect(() => {
    return billingService.subscribe((updated) => {
      setInvoices(updated);
    });
  }, []);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const matchSearch =
        search === "" ||
        inv.invoiceNo.toLowerCase().includes(search.toLowerCase()) ||
        inv.customerName.toLowerCase().includes(search.toLowerCase());

      const matchStatus = statusFilter === "ALL" || inv.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [invoices, search, statusFilter]);

  const stats = useMemo(() => {
    const total = invoices.length;
    const totalBilled = invoices.reduce((acc, i) => acc + i.amount, 0);
    const totalCollected = invoices.reduce((acc, i) => acc + i.paidAmount, 0);
    const totalDue = invoices.reduce((acc, i) => acc + i.dueAmount, 0);
    return { total, totalBilled, totalCollected, totalDue };
  }, [invoices]);

  return {
    invoices: filteredInvoices,
    allInvoices: invoices,
    stats,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    createInvoice: billingService.createInvoice.bind(billingService),
    updateInvoice: billingService.updateInvoice.bind(billingService),
    deleteInvoice: billingService.deleteInvoice.bind(billingService),
  };
}
