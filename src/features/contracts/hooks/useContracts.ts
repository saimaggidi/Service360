import { useState, useEffect, useMemo } from "react";
import { contractService } from "../services/contract.service";
import type { AmcContractItem } from "@/types/contract.types";

export function useContracts() {
  const [contracts, setContracts] = useState<AmcContractItem[]>(() => contractService.getContracts());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  useEffect(() => {
    return contractService.subscribe((updated) => {
      setContracts(updated);
    });
  }, []);

  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      const matchSearch =
        search === "" ||
        c.contractNo.toLowerCase().includes(search.toLowerCase()) ||
        c.customerName.toLowerCase().includes(search.toLowerCase()) ||
        c.planName.toLowerCase().includes(search.toLowerCase());

      const matchStatus = statusFilter === "ALL" || c.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [contracts, search, statusFilter]);

  const stats = useMemo(() => {
    const total = contracts.length;
    const active = contracts.filter((c) => c.status === "Active").length;
    const expiringSoon = contracts.filter((c) => c.status === "Expiring Soon").length;
    const totalValue = contracts.reduce((acc, c) => acc + c.amount, 0);
    return { total, active, expiringSoon, totalValue };
  }, [contracts]);

  return {
    contracts: filteredContracts,
    allContracts: contracts,
    stats,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    createContract: contractService.createContract.bind(contractService),
    updateContract: contractService.updateContract.bind(contractService),
    deleteContract: contractService.deleteContract.bind(contractService),
  };
}
