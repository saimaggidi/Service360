import { useState, useEffect, useMemo } from "react";
import { leadService } from "../services/lead.service";
import type { LeadItem, LeadStatus, LeadSource } from "@/types/lead.types";

export function useLeads() {
  const [leads, setLeads] = useState<LeadItem[]>(() => leadService.getLeads());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sourceFilter, setSourceFilter] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"table" | "kanban">("table");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<LeadItem | null>(null);

  useEffect(() => {
    return leadService.subscribe((updatedLeads) => {
      setLeads(updatedLeads);
    });
  }, []);

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const matchSearch =
        search === "" ||
        lead.customerName.toLowerCase().includes(search.toLowerCase()) ||
        lead.phone.includes(search) ||
        lead.productInterest.toLowerCase().includes(search.toLowerCase()) ||
        lead.address.toLowerCase().includes(search.toLowerCase());

      const matchStatus = statusFilter === "ALL" || lead.status === statusFilter;
      const matchSource = sourceFilter === "ALL" || lead.source === sourceFilter;

      return matchSearch && matchStatus && matchSource;
    });
  }, [leads, search, statusFilter, sourceFilter]);

  const stats = useMemo(() => {
    const total = leads.length;
    const newLeads = leads.filter((l) => l.status === "New").length;
    const inProgress = leads.filter(
      (l) => l.status === "Follow-up" || l.status === "Interested" || l.status === "Quotation Shared"
    ).length;
    const converted = leads.filter((l) => l.status === "Converted").length;
    const lost = leads.filter((l) => l.status === "Lost" || l.status === "Not Interested").length;

    return { total, newLeads, inProgress, converted, lost };
  }, [leads]);

  const handleCreateLead = (data: Omit<LeadItem, "id">) => {
    leadService.createLead(data);
    setIsDrawerOpen(false);
  };

  const handleUpdateLead = (id: string, updates: Partial<LeadItem>) => {
    leadService.updateLead(id, updates);
  };

  const handleDeleteLead = (id: string) => {
    leadService.deleteLead(id);
  };

  const handleStatusChange = (id: string, status: LeadStatus) => {
    leadService.updateLeadStatus(id, status);
  };

  return {
    leads: filteredLeads,
    allLeads: leads,
    stats,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    sourceFilter,
    setSourceFilter,
    viewMode,
    setViewMode,
    isDrawerOpen,
    setIsDrawerOpen,
    selectedLead,
    setSelectedLead,
    handleCreateLead,
    handleUpdateLead,
    handleDeleteLead,
    handleStatusChange,
  };
}
