import { useState, useEffect, useMemo } from "react";
import { serviceCallService } from "../services/service-call.service";
import type { ServiceCallItem } from "@/types/service.types";

export function useServices() {
  const [calls, setCalls] = useState<ServiceCallItem[]>(() => serviceCallService.getCalls());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  useEffect(() => {
    return serviceCallService.subscribe((updated) => {
      setCalls(updated);
    });
  }, []);

  const filteredCalls = useMemo(() => {
    return calls.filter((c) => {
      const matchSearch =
        search === "" ||
        c.callNo.toLowerCase().includes(search.toLowerCase()) ||
        c.customerName.toLowerCase().includes(search.toLowerCase()) ||
        c.technician.toLowerCase().includes(search.toLowerCase());

      const matchStatus = statusFilter === "ALL" || c.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [calls, search, statusFilter]);

  const stats = useMemo(() => {
    const total = calls.length;
    const completed = calls.filter((c) => c.status === "Completed").length;
    const inProgress = calls.filter((c) => c.status === "In Progress").length;
    const scheduled = calls.filter((c) => c.status === "Scheduled").length;
    return { total, completed, inProgress, scheduled };
  }, [calls]);

  return {
    calls: filteredCalls,
    allCalls: calls,
    stats,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    createCall: serviceCallService.createCall.bind(serviceCallService),
    updateCall: serviceCallService.updateCall.bind(serviceCallService),
    deleteCall: serviceCallService.deleteCall.bind(serviceCallService),
  };
}
