import { useState, useEffect, useMemo } from "react";
import { financeService } from "../services/finance.service";
import type { PaymentItem } from "@/types/finance.types";

export function useFinance() {
  const [payments, setPayments] = useState<PaymentItem[]>(() => financeService.getPayments());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  useEffect(() => {
    return financeService.subscribe((updated) => {
      setPayments(updated);
    });
  }, []);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const matchSearch =
        search === "" ||
        p.paymentNo.toLowerCase().includes(search.toLowerCase()) ||
        p.customerName.toLowerCase().includes(search.toLowerCase()) ||
        (p.referenceNo && p.referenceNo.toLowerCase().includes(search.toLowerCase()));

      const matchStatus = statusFilter === "ALL" || p.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [payments, search, statusFilter]);

  const stats = useMemo(() => {
    const totalCount = payments.length;
    const totalCollected = payments.reduce((acc, p) => acc + (p.status === "Completed" ? p.amount : 0), 0);
    const pendingAmount = payments.reduce((acc, p) => acc + (p.status === "Pending" ? p.amount : 0), 0);
    return { totalCount, totalCollected, pendingAmount };
  }, [payments]);

  return {
    payments: filteredPayments,
    allPayments: payments,
    stats,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    createPayment: financeService.createPayment.bind(financeService),
    updatePayment: financeService.updatePayment.bind(financeService),
    deletePayment: financeService.deletePayment.bind(financeService),
  };
}
