import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge, AddDrawer, Field, type StatusTone } from "@/components/data-primitives";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  UserPlus,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  ChevronDown,
  LayoutGrid,
  List,
  Download,
  Upload,
  FileSpreadsheet,
  MoreVertical,
  RotateCcw,
  X,
  RefreshCw,
  AlertCircle,
  Clock,
  PhoneCall,
  CheckCircle2,
  Copy,
  ExternalLink,
  Kanban,
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
} from "@/components/shared";
import { BulkUploadValidationDialog } from "./BulkUploadValidationDialog";
import { LeadFunnelView } from "./LeadFunnelView";
import { useLeads } from "../hooks/useLeads";
import { leadService } from "../services/lead.service";
import { cn } from "@/lib/utils";
import type { LeadApiItem, CreateLeadInput } from "@/types/lead.types";

function StatBlock({
  label,
  value,
  icon: Icon = UserPlus,
  colorClass = "text-muted-foreground",
}: {
  label: string;
  value: string | number;
  icon?: any;
  colorClass?: string;
}) {
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm text-muted-foreground font-medium">{label}</div>
            <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">{value}</div>
          </div>
          <div className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted", colorClass)}>
            <Icon className="h-4 w-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function MultiSelectProducts({
  selectedIds,
  onChange,
  options,
}: {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  options: Array<{ id: string; name: string; mrp?: number; price?: number; code?: string }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const toggleOption = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    const q = searchQuery.toLowerCase().trim();
    return options.filter(
      (o) =>
        o.name.toLowerCase().includes(q) ||
        (o.code && o.code.toLowerCase().includes(q))
    );
  }, [options, searchQuery]);

  const selectedNames = options
    .filter((o) => selectedIds.includes(o.id))
    .map((o) => o.name);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (isOpen) setSearchQuery("");
        }}
        className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 text-left cursor-pointer"
      >
        <span className="truncate">
          {selectedNames.length === 0
            ? "Select Products"
            : selectedNames.length <= 2
            ? selectedNames.join(", ")
            : `${selectedNames.length} Products Selected`}
        </span>
        <ChevronDown className={cn("h-4 w-4 opacity-50 shrink-0 transition-transform duration-200", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => {
              setIsOpen(false);
              setSearchQuery("");
            }}
          />
          <div className="absolute z-40 mt-1 max-h-72 w-full rounded-md border bg-popover text-popover-foreground shadow-lg animate-in fade-in-50 slide-in-from-top-1 duration-100 flex flex-col overflow-hidden">
            {/* Search input placed directly at the top of the dropdown list */}
            <div className="p-2 border-b bg-popover shrink-0">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  autoFocus
                  type="text"
                  placeholder="Type to search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-7 h-8 text-xs bg-background"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-2 text-muted-foreground hover:text-foreground p-0.5 cursor-pointer"
                    title="Clear search"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            {selectedIds.length > 0 && (
              <div className="flex items-center justify-between px-2.5 py-1 text-[11px] bg-muted/60 border-b text-muted-foreground shrink-0">
                <span>{selectedIds.length} selected</span>
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="text-primary hover:underline font-semibold cursor-pointer"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Scrollable list */}
            <div className="max-h-52 overflow-y-auto p-1 space-y-0.5">
              {filteredOptions.length === 0 ? (
                <div className="py-4 text-center text-xs text-muted-foreground italic">
                  No products found matching &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                filteredOptions.map((option) => {
                  const isChecked = selectedIds.includes(option.id);
                  return (
                    <div
                      key={option.id}
                      onClick={() => toggleOption(option.id)}
                      className={cn(
                        "relative flex w-full cursor-pointer select-none items-center justify-between rounded-sm py-2 pl-8 pr-3 text-xs outline-none transition-colors",
                        isChecked
                          ? "bg-primary/10 text-primary font-medium"
                          : "hover:bg-accent hover:text-accent-foreground text-foreground"
                      )}
                    >
                      <span className="absolute left-2.5 flex h-3.5 w-3.5 items-center justify-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          readOnly
                          className="h-3.5 w-3.5 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                        />
                      </span>
                      <div className="flex items-center gap-1.5 min-w-0 pr-2">
                        <span className="font-medium truncate">{option.name}</span>
                        {option.code && (
                          <span className="text-[9px] px-1 py-0.2 rounded bg-muted text-muted-foreground font-mono shrink-0">
                            {option.code}
                          </span>
                        )}
                      </div>
                      {(option.mrp || option.price) && (
                        <span className="text-[11px] text-muted-foreground font-semibold font-mono shrink-0">
                          ₹{(option.mrp || option.price || 0).toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// Fallback status tone resolver
function getStatusTone(statusName?: string): StatusTone {
  if (!statusName) return "info";
  const lower = statusName.toLowerCase();
  if (lower.includes("convert") || lower.includes("won")) return "success";
  if (lower.includes("quotation") || lower.includes("quote")) return "warning";
  if (lower.includes("not") || lower.includes("lost") || lower.includes("reject")) return "destructive";
  if (lower.includes("follow")) return "primary";
  return "info";
}

export function LeadsPage() {
  const {
    leads,
    stats,
    loading,
    refreshing,
    error,
    page,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    totalElements,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    sourceFilter,
    setSourceFilter,
    productFilter,
    setProductFilter,
    datePreset,
    setDatePreset,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    sources,
    statuses,
    products,
    loadMasters,
    refetch,
    createLead,
    updateLeadStatus,
  } = useLeads({ limit: 50 });

  const [showFilters, setShowFilters] = useState(false);
  // Default to Pipeline Funnel View as requested
  const [viewMode, setViewMode] = useState<"table" | "grid" | "funnel">(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("service360_leads_view_mode");
      if (saved === "table" || saved === "grid" || saved === "funnel") {
        return saved;
      }
    }
    return "funnel";
  });

  const handleViewModeChange = (mode: "table" | "grid" | "funnel") => {
    setViewMode(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem("service360_leads_view_mode", mode);
    }
    if (mode === "funnel" && pageSize < 50) {
      setPageSize(50);
    }
  };

  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [leadFormDialogOpen, setLeadFormDialogOpen] = useState(false);
  const [publicFormUrl, setPublicFormUrl] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setPublicFormUrl(`${window.location.origin}/leads/public-form`);
    }
  }, []);

  const handleCopyUrl = () => {
    if (publicFormUrl) {
      navigator.clipboard.writeText(publicFormUrl);
      toast.success("Public lead form link copied to clipboard!");
    }
  };

  // Lazy load master options when Add Lead drawer or Bulk Upload or Filters is opened
  const handleOpenAddDrawer = () => {
    loadMasters();
    setIsDrawerOpen(true);
  };

  const handleOpenBulkUpload = () => {
    loadMasters();
    setBulkUploadOpen(true);
  };

  const handleToggleFilters = () => {
    if (!showFilters) {
      loadMasters();
    }
    setShowFilters(!showFilters);
  };

  // Drawer Form States for Add Lead (POST /api/leads)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [formSourceId, setFormSourceId] = useState<string>("");
  const [formRefName, setFormRefName] = useState("");
  const [formRefPhone, setFormRefPhone] = useState("");
  const [formStatusId, setFormStatusId] = useState<string>("");
  const [formProductIds, setFormProductIds] = useState<string[]>([]);
  const [formEstimatedValue, setFormEstimatedValue] = useState<string>("");
  const [formFollowUp, setFormFollowUp] = useState<string>(new Date().toISOString().split("T")[0]);
  const [formNote, setFormNote] = useState("");

  // Default fallback products if master API is loading
  const effectiveProducts = useMemo(() => {
    if (products.length > 0) return products;
    return [
      { id: "prd-1", name: "Aqua Peral Copper RO+CAA", mrp: 24000 },
      { id: "prd-2", name: "Aqua Grand+ RO UV UF", mrp: 18500 },
      { id: "prd-3", name: "Aqua Bliss RO+UV", mrp: 15000 },
      { id: "prd-4", name: "Commercial RO Plant 250 LPH", mrp: 185000 },
    ];
  }, [products]);

  // Default fallback sources if master API is loading
  const effectiveSources = useMemo(() => {
    if (sources.length > 0) return sources;
    return [
      { id: "src-1", name: "WhatsApp" },
      { id: "src-2", name: "LinkedIn" },
      { id: "src-3", name: "Instagram" },
      { id: "src-4", name: "Meta Ads" },
      { id: "src-5", name: "Reference Person" },
      { id: "src-6", name: "Website Form" },
      { id: "src-7", name: "Walk-in" },
    ];
  }, [sources]);

  // Default fallback statuses if master API is loading
  const effectiveStatuses = useMemo(() => {
    if (statuses.length > 0) return statuses;
    return [
      { id: "st-1", name: "Interested", color: "#3B82F6" },
      { id: "st-2", name: "Quotation Shared", color: "#F59E0B" },
      { id: "st-3", name: "Follow-up", color: "#6366F1" },
      { id: "st-4", name: "Converted", color: "#10B981" },
      { id: "st-5", name: "Not Interested", color: "#EF4444" },
    ];
  }, [statuses]);

  // Map for Bulk Upload Dialog
  const productCatalogNames = useMemo(() => {
    return effectiveProducts.map((p) => p.name);
  }, [effectiveProducts]);

  const productMrpMap = useMemo(() => {
    const map: Record<string, number> = {};
    effectiveProducts.forEach((p) => {
      map[p.name] = p.mrp || p.price || 24000;
    });
    return map;
  }, [effectiveProducts]);

  // Dynamic Catalog MRP calculation for Add Lead Drawer
  const calculatedCatalogMrp = useMemo(() => {
    return formProductIds.reduce((sum, pId) => {
      const found = effectiveProducts.find((p) => p.id === pId);
      return sum + (found?.mrp || found?.price || 20000);
    }, 0);
  }, [formProductIds, effectiveProducts]);

  // When selected products change in drawer, auto calculate target deal value if empty
  const handleProductSelectionChange = (newIds: string[]) => {
    setFormProductIds(newIds);
    const newMrp = newIds.reduce((sum, pId) => {
      const found = effectiveProducts.find((p) => p.id === pId);
      return sum + (found?.mrp || found?.price || 20000);
    }, 0);
    setFormEstimatedValue(String(newMrp));
  };

  // Check if current selected source is Reference Person
  const isReferencePersonSource = useMemo(() => {
    const selected = effectiveSources.find((s) => s.id === formSourceId);
    return selected?.name?.toLowerCase().includes("reference");
  }, [formSourceId, effectiveSources]);

  // Calculate Metrics from GET /api/leads/stats with fallback to current records
  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (sourceFilter !== "all" ? 1 : 0) +
    (productFilter !== "all" ? 1 : 0) +
    (datePreset !== "all" ? 1 : 0);

  const totalLeadsCount = stats?.total ?? totalElements;

  const quotationCount = useMemo(() => {
    if (stats?.byStatus && Array.isArray(stats.byStatus)) {
      const match = stats.byStatus.find(
        (s) =>
          s.name?.toLowerCase().includes("quotation") ||
          s.name?.toLowerCase().includes("quote")
      );
      if (match) return match.count;
    }
    return leads.filter(
      (l) =>
        l.status?.name?.toLowerCase().includes("quotation") ||
        l.status?.name?.toLowerCase().includes("quote")
    ).length;
  }, [stats, leads]);

  const todayMidnight = new Date().setHours(0, 0, 0, 0);

  const missedFollowUpCount = useMemo(() => {
    if (stats && typeof stats.missedFollowUps === "number") {
      return stats.missedFollowUps;
    }
    return leads.filter((l) => {
      if (!l.nextFollowUpAt) return false;
      const statusName = l.status?.name?.toLowerCase() || "";
      if (statusName.includes("convert") || statusName.includes("not") || statusName.includes("lost")) return false;
      return l.nextFollowUpAt < todayMidnight;
    }).length;
  }, [stats, leads, todayMidnight]);

  // Handle Add Lead Submission -> POST /api/leads
  const handleSaveLead = async () => {
    if (!formName.trim()) {
      toast.error("Customer Name is required");
      return;
    }
    if (!formPhone.trim()) {
      toast.error("Phone number is required");
      return;
    }
    if (!formAddress.trim()) {
      toast.error("Address is required");
      return;
    }

    if (isReferencePersonSource && (!formRefName.trim() || !formRefPhone.trim())) {
      toast.error("Referrer Name and Phone are required when Source is Reference Person");
      return;
    }

    setIsSubmitting(true);

    try {
      const nextFollowUpTimestamp = formFollowUp
        ? new Date(formFollowUp).getTime()
        : undefined;

      const finalEstimatedValue = formEstimatedValue && !isNaN(Number(formEstimatedValue))
        ? Number(formEstimatedValue)
        : calculatedCatalogMrp;

      const productsPayload = formProductIds.map((pId) => ({
        productId: pId,
        quantity: 1,
      }));

      const payload: CreateLeadInput = {
        customerName: formName.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim() || undefined,
        address: formAddress.trim(),
        leadSourceId: formSourceId || effectiveSources[0]?.id,
        referrerName: formRefName.trim() || undefined,
        referrerPhone: formRefPhone.trim() || undefined,
        leadStatusId: formStatusId || effectiveStatuses[0]?.id,
        products: productsPayload.length > 0 ? productsPayload : undefined,
        estimatedValue: finalEstimatedValue,
        nextFollowUpAt: nextFollowUpTimestamp,
        initialNote: formNote.trim() || undefined,
      };

      await createLead(payload);

      // Reset form
      setFormName("");
      setFormPhone("");
      setFormEmail("");
      setFormAddress("");
      setFormSourceId("");
      setFormRefName("");
      setFormRefPhone("");
      setFormStatusId("");
      setFormProductIds([]);
      setFormEstimatedValue("");
      setFormFollowUp(new Date().toISOString().split("T")[0]);
      setFormNote("");
      setIsDrawerOpen(false);
    } catch (err: any) {
      console.error("[LeadsPage] Create lead failed:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Bulk Import Handler using live API
  const handleImportBulkLeads = async (
    imported: {
      customer: string;
      phone: string;
      address: string;
      product: string;
      status: "Interested" | "Quotation Shared" | "Converted" | "Not Interested" | "Follow-up";
      followUp: string;
      source: string;
      dealValue: number;
      notes: string;
    }[]
  ) => {
    let successCount = 0;
    let failCount = 0;

    for (const lead of imported) {
      try {
        const matchedSource = effectiveSources.find(
          (s) => s.name.toLowerCase() === lead.source?.toLowerCase()
        );
        const matchedStatus = effectiveStatuses.find(
          (st) => st.name.toLowerCase() === lead.status?.toLowerCase()
        );
        const matchedProduct = effectiveProducts.find(
          (p) => p.name.toLowerCase() === lead.product?.toLowerCase()
        );

        const payload: CreateLeadInput = {
          customerName: lead.customer,
          phone: lead.phone,
          address: lead.address,
          leadSourceId: matchedSource?.id || effectiveSources[0]?.id,
          leadStatusId: matchedStatus?.id || effectiveStatuses[0]?.id,
          products: matchedProduct ? [{ productId: matchedProduct.id, quantity: 1 }] : undefined,
          estimatedValue: lead.dealValue,
          nextFollowUpAt: lead.followUp ? new Date(lead.followUp).getTime() : undefined,
          initialNote: lead.notes,
        };

        await leadService.createLead(payload);
        successCount++;
      } catch (e) {
        failCount++;
      }
    }

    refetch();
    if (successCount > 0) {
      toast.success(`Successfully imported ${successCount} leads into backend CRM!`);
    }
    if (failCount > 0) {
      toast.error(`${failCount} leads failed to import.`);
    }
  };

  // Export CSV Handler
  const handleExportCSV = () => {
    if (leads.length === 0) {
      toast.info("No leads to export");
      return;
    }

    const headers = [
      "Lead Code",
      "Customer Name",
      "Phone",
      "Lead Source",
      "Product Interest",
      "Estimated Value (₹)",
      "Next Follow-up",
      "Status",
    ];

    const csvRows = [
      headers.join(","),
      ...leads.map((r) => [
        `"${r.code || r.id}"`,
        `"${(r.customerName || "").replace(/"/g, '""')}"`,
        `"${r.phone}"`,
        `"${(r.source?.name || "WhatsApp").replace(/"/g, '""')}"`,
        `"${(r.productsSummary || "").replace(/"/g, '""')}"`,
        `"${r.estimatedValue || 0}"`,
        `"${r.nextFollowUpAt ? new Date(r.nextFollowUpAt).toLocaleDateString() : "—"}"`,
        `"${r.status?.name || "Interested"}"`,
      ].join(",")),
    ];

    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `leads_export_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Leads exported successfully as CSV!");
  };

  const handleDownloadTemplate = () => {
    const headers = ["Customer Name", "Phone", "Address", "Product", "Follow-up Date", "Status"];
    const row = ["John Doe", "9876543210", "123 Main St, Hyderabad", "Aqua Peral Copper RO+CAA", "2026-08-10", "Interested"];
    const csvContent = [headers.join(","), row.join(",")].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "leads_bulk_upload_template.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Bulk Upload CSV template downloaded!");
  };

  const startIndex = (page - 1) * pageSize;
  const endIndex = Math.min(startIndex + leads.length, totalElements);

  // Prepare existing leads array for duplicate detection in bulk upload
  const existingLeadsForBulk = useMemo(() => {
    return leads.map((l) => ({
      id: l.id,
      customer: l.customerName,
      phone: l.phone,
      product: l.productsSummary,
      status: l.status?.name,
    }));
  }, [leads]);

  return (
    <AppShell
      title="Leads Management"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={refreshing}
            className="h-8 gap-1.5 cursor-pointer bg-background hover:bg-accent border-border"
            title="Refresh Leads Data"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin text-primary")} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setLeadFormDialogOpen(true)}
            className="h-8 gap-1.5 cursor-pointer bg-background hover:bg-accent border-border font-bold text-xs"
            title="Share Public Lead Form Link"
          >
            <ExternalLink className="h-3.5 w-3.5 text-primary" />
            <span>Lead Form</span>
          </Button>

          <AddDrawer
            title="Add New Lead"
            open={isDrawerOpen}
            onOpenChange={(open) => {
              if (open) loadMasters();
              setIsDrawerOpen(open);
            }}
            onSave={handleSaveLead}
            onCancel={() => setIsDrawerOpen(false)}
            trigger={
              <Button size="sm" onClick={handleOpenAddDrawer} className="gap-1.5 font-semibold shadow-sm cursor-pointer">
                <Plus className="h-4 w-4" />
                Add Lead
              </Button>
            }
          >
            <Field label="Customer Name" required>
              <Input
                placeholder="Full customer name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Phone" required>
                <Input
                  placeholder="10-digit mobile number"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                />
              </Field>

              <Field label="Email">
                <Input
                  type="email"
                  placeholder="customer@example.com"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Lead Source" required>
                <Select value={formSourceId} onValueChange={setFormSourceId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Source" />
                  </SelectTrigger>
                  <SelectContent>
                    {effectiveSources.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Lead Status" required>
                <Select value={formStatusId} onValueChange={setFormStatusId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Status" />
                  </SelectTrigger>
                  <SelectContent>
                    {effectiveStatuses.map((st) => (
                      <SelectItem key={st.id} value={st.id}>
                        {st.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            {/* Conditional Referrer Inputs if Source is Reference Person */}
            {isReferencePersonSource && (
              <div className="grid grid-cols-2 gap-3 border p-3 rounded-lg bg-muted/40 animate-in fade-in slide-in-from-top-2 duration-200">
                <Field label="Referrer Name" required>
                  <Input
                    placeholder="Enter referrer name"
                    value={formRefName}
                    onChange={(e) => setFormRefName(e.target.value)}
                  />
                </Field>
                <Field label="Referrer Phone" required>
                  <Input
                    placeholder="Enter referrer phone"
                    value={formRefPhone}
                    onChange={(e) => setFormRefPhone(e.target.value)}
                  />
                </Field>
              </div>
            )}

            <Field label="Address / Location" required>
              <Input
                placeholder="Door no, street, locality, city"
                value={formAddress}
                onChange={(e) => setFormAddress(e.target.value)}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Product Interest">
                <MultiSelectProducts
                  selectedIds={formProductIds}
                  onChange={handleProductSelectionChange}
                  options={effectiveProducts}
                />
              </Field>

              <Field label="Next Follow-up Date">
                <Input
                  type="date"
                  value={formFollowUp}
                  onChange={(e) => setFormFollowUp(e.target.value)}
                />
              </Field>
            </div>

            {/* Commercial Valuation Box in Drawer */}
            <div className="rounded-lg border border-border/80 bg-muted/30 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Catalog Total MRP</span>
                  <div className="text-base font-bold text-foreground">
                    ₹{calculatedCatalogMrp.toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                    {formProductIds.length} Product{formProductIds.length > 1 ? "s" : ""} Selected
                  </span>
                </div>
              </div>

              <Field label="Estimated Deal Value (Customer Budget / Target ₹)">
                <div className="space-y-2">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">₹</span>
                    <Input
                      type="number"
                      value={formEstimatedValue}
                      onChange={(e) => setFormEstimatedValue(e.target.value)}
                      placeholder="Enter target deal value"
                      className="pl-7 font-bold text-emerald-600 dark:text-emerald-400 text-sm"
                    />
                  </div>

                  {/* Quick Presets */}
                  {calculatedCatalogMrp > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      <span className="text-[10px] uppercase font-bold text-muted-foreground mr-0.5">Presets:</span>
                      {[
                        { label: "0% MRP", factor: 1 },
                        { label: "-5%", factor: 0.95 },
                        { label: "-10%", factor: 0.90 },
                        { label: "-15%", factor: 0.85 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setFormEstimatedValue(String(Math.round(calculatedCatalogMrp * preset.factor)))}
                          className="rounded border border-border/60 bg-background hover:bg-accent px-1.5 py-0.5 text-[10px] font-medium transition-colors cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </Field>
            </div>

            <Field label="Initial Note / Remarks">
              <Textarea
                placeholder="Enter customer requirements, inquiry notes, or special instructions..."
                value={formNote}
                onChange={(e) => setFormNote(e.target.value)}
                rows={2}
                className="resize-none text-xs"
              />
            </Field>
          </AddDrawer>
        </div>
      }
    >
      {/* Stat KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatBlock label="Total Leads" value={totalLeadsCount} icon={UserPlus} colorClass="text-primary" />
        <StatBlock
          label="Quotation Shared"
          value={quotationCount}
          icon={CheckCircle2}
          colorClass="text-amber-600 dark:text-amber-400"
        />
        <StatBlock
          label="Missed Follow-ups"
          value={missedFollowUpCount}
          icon={Clock}
          colorClass="text-rose-600 dark:text-rose-400"
        />
      </div>

      {/* Filter Toolbar & Actions Section */}
      <div className="mt-4 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Search input */}
          <div className="relative w-full lg:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search customer, phone, code..."
              className="h-10 rounded-full border-border/70 pl-9 bg-background"
            />
          </div>

          {/* Right Toolbar Actions */}
          <div className="flex items-center gap-2 flex-1 justify-end flex-wrap">
            {/* Expandable Filter Toggle Button */}
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={handleToggleFilters}
              activeCount={activeFilterCount}
            />

            {/* Grid & Table & Funnel View Switcher */}
            <div className="flex items-center gap-0.5 rounded-lg border bg-muted/45 p-0.5 shrink-0">
              <Button
                variant={viewMode === "table" ? "secondary" : "ghost"}
                size="icon"
                className={cn(
                  "h-8 w-8 cursor-pointer p-0 transition-colors",
                  viewMode === "table" && "text-primary font-bold shadow-xs bg-background"
                )}
                onClick={() => handleViewModeChange("table")}
                title="Table View"
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="icon"
                className={cn(
                  "h-8 w-8 cursor-pointer p-0 transition-colors",
                  viewMode === "grid" && "text-primary font-bold shadow-xs bg-background"
                )}
                onClick={() => handleViewModeChange("grid")}
                title="Grid / Card View"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "funnel" ? "secondary" : "ghost"}
                size="icon"
                className={cn(
                  "h-8 w-8 cursor-pointer p-0 transition-colors",
                  viewMode === "funnel" && "text-primary font-bold shadow-xs bg-background"
                )}
                onClick={() => handleViewModeChange("funnel")}
                title="Pipeline Funnel Board (Drag & Drop)"
              >
                <Kanban className="h-4 w-4" />
              </Button>
            </div>

            {/* More Actions Dropdown Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-10 px-3 flex items-center gap-1.5 cursor-pointer font-bold shrink-0 bg-background hover:bg-accent"
                  title="More Actions"
                >
                  <MoreVertical className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs">More</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 bg-card border-border shadow-md">
                <DropdownMenuLabel className="text-xs text-muted-foreground font-semibold">Lead Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleExportCSV}
                  className="cursor-pointer gap-2 text-xs font-medium hover:bg-accent"
                >
                  <Download className="h-4 w-4 text-muted-foreground" />
                  <span>Export CSV</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleOpenBulkUpload}
                  className="cursor-pointer gap-2 text-xs font-medium hover:bg-accent"
                >
                  <Upload className="h-4 w-4 text-primary" />
                  <span>Bulk Upload</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleDownloadTemplate}
                  className="cursor-pointer gap-2 text-xs font-medium hover:bg-accent"
                >
                  <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                  <span>Download Template</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Bottom Expandable Filter Panel */}
        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          cols={4}
          onReset={() => {
            setStatusFilter("all");
            setSourceFilter("all");
            setProductFilter("all");
            setDatePreset("all");
            setStartDate("");
            setEndDate("");
            setPage(1);
          }}
          customDateRange={
            datePreset === "custom" && (
              <>
                <div className="flex-1 min-w-[140px]">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Start Date</label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 w-full bg-background text-xs"
                  />
                </div>
                <span className="text-xs text-muted-foreground font-semibold self-end pb-2">to</span>
                <div className="flex-1 min-w-[140px]">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">End Date</label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 w-full bg-background text-xs"
                  />
                </div>
              </>
            )
          }
        >
          <FilterField label="Follow-up Date">
            <Select
              value={datePreset}
              onValueChange={(val) => {
                setDatePreset(val);
                setPage(1);
                if (val !== "custom") {
                  setStartDate("");
                  setEndDate("");
                }
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Follow-up Date" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Follow-up Dates</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="last_7">Last 7 Days (Week)</SelectItem>
                <SelectItem value="custom">Custom Date Range</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Lead Status">
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {effectiveStatuses.map((st) => (
                  <SelectItem key={st.id} value={st.id}>
                    {st.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Lead Source">
            <Select
              value={sourceFilter}
              onValueChange={(val) => {
                setSourceFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Sources" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                {effectiveSources.map((src) => (
                  <SelectItem key={src.id} value={src.id}>
                    {src.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Product Interest">
            <Select
              value={productFilter}
              onValueChange={(val) => {
                setProductFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="All Products" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Products</SelectItem>
                {effectiveProducts.map((prod) => (
                  <SelectItem key={prod.id} value={prod.id}>
                    {prod.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      {/* Error Banner with Retry */}
      {error && (
        <div className="mt-4 p-4 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="h-7 text-xs border-rose-300 text-rose-700 hover:bg-rose-100 dark:hover:bg-rose-950"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Leads List Container (Funnel, Table, or Grid) */}
      {viewMode === "funnel" ? (
        <LeadFunnelView
          leads={leads}
          statuses={effectiveStatuses}
          onStatusChange={updateLeadStatus}
          loading={loading || refreshing}
          onRefresh={() => refetch()}
          searchQuery={search}
          onSearchChange={(q) => {
            setSearch(q);
            setPage(1);
          }}
        />
      ) : (
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
        {loading ? (
          <div className="p-12 text-center space-y-3">
            <RefreshCw className="h-6 w-6 animate-spin text-primary mx-auto" />
            <p className="text-xs text-muted-foreground font-medium">Fetching leads from server...</p>
          </div>
        ) : viewMode === "table" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">Code / ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Product Info & Est. Value</th>
                  <th className="px-4 py-3">Next Follow-up</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((r, idx) => (
                  <tr key={r.id || idx} className="border-b last:border-0 align-top hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-4 font-mono text-xs text-muted-foreground">
                      {r.code || r.id || `#${idx + 1}`}
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-foreground">{r.customerName}</div>
                      <div className="text-xs text-muted-foreground font-mono mt-0.5">{r.phone}</div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-foreground border border-border/60">
                        {r.source?.name || "Direct"}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-foreground">
                        {r.productsSummary || (r.products && r.products.length > 0 ? r.products.map(p => p.productName || p.productId).join(", ") : "—")}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="inline-flex items-center text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                          Est: ₹{(r.estimatedValue || r.catalogMrp || 0).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4 tabular-nums text-xs font-medium text-muted-foreground">
                      {r.nextFollowUpAt ? (
                        <span className={cn(r.nextFollowUpAt < todayMidnight ? "text-rose-600 dark:text-rose-400 font-bold" : "text-foreground")}>
                          {new Date(r.nextFollowUpAt).toLocaleDateString()}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge tone={getStatusTone(r.status?.name)}>
                        {r.status?.name || "Interested"}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link to="/leads/$id" params={{ id: r.id }} className="flex items-center gap-1 cursor-pointer">
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
                {leads.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-12 text-center text-muted-foreground text-xs italic">
                      No leads found matching current query or filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 bg-muted/5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {leads.map((r, idx) => (
                <Card key={r.id || idx} className="border border-border/60 hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col justify-between h-full bg-card">
                  <div className="p-4 space-y-3">
                    {/* Top bar info */}
                    <div className="flex items-start justify-between gap-2 border-b pb-2 border-border/50">
                      <div>
                        <span className="text-[10px] font-mono text-muted-foreground">{r.code || r.id}</span>
                        <h4 className="font-bold text-sm text-foreground mt-0.5">{r.customerName}</h4>
                        <p className="text-xs text-muted-foreground font-mono">{r.phone}</p>
                      </div>
                      <StatusBadge tone={getStatusTone(r.status?.name)}>
                        {r.status?.name || "Interested"}
                      </StatusBadge>
                    </div>

                    {/* Product & Followup info */}
                    <div className="space-y-1.5 text-xs text-muted-foreground">
                      <div>
                        <span className="font-bold text-muted-foreground block text-[9px] uppercase tracking-wider">Product Interest</span>
                        <span className="font-medium text-foreground">{r.productsSummary || "—"}</span>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-dashed border-border/60">
                        <div>
                          <span className="font-bold text-muted-foreground block text-[9px] uppercase tracking-wider">Est. Deal Value</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                            ₹{(r.estimatedValue || r.catalogMrp || 0).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-muted-foreground block text-[9px] uppercase tracking-wider">Lead Source</span>
                          <span className="font-semibold text-foreground">{r.source?.name || "WhatsApp"}</span>
                        </div>
                      </div>
                      <div>
                        <span className="font-bold text-muted-foreground block text-[9px] uppercase tracking-wider">Next Follow-up</span>
                        <span className="font-semibold text-primary">
                          {r.nextFollowUpAt ? new Date(r.nextFollowUpAt).toLocaleDateString() : "—"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions footer of Card */}
                  <div className="px-4 py-3 bg-muted/20 border-t flex justify-end">
                    <Button variant="outline" size="sm" className="w-full sm:w-auto hover:bg-primary/10 hover:text-primary cursor-pointer" asChild>
                      <Link to="/leads/$id" params={{ id: r.id }} className="flex items-center justify-center gap-1">
                        <Eye className="h-3.5 w-3.5" />
                        View Details
                      </Link>
                    </Button>
                  </div>
                </Card>
              ))}
              {leads.length === 0 && (
                <div className="col-span-full py-12 text-center text-muted-foreground italic text-xs">
                  No matching leads found for current filters.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Server-Side Pagination Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground rounded-b-lg">
          <div className="flex items-center gap-2">
            <span>Show</span>
            <Select
              value={String(pageSize)}
              onValueChange={(val) => {
                setPageSize(Number(val));
                setPage(1);
              }}
            >
              <SelectTrigger className="h-7 w-[70px] bg-background border-border">
                <SelectValue placeholder={String(pageSize)} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5</SelectItem>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
            <span>entries</span>
          </div>

          <span>
            Showing {totalElements === 0 ? 0 : startIndex + 1} to {endIndex} of {totalElements} entries
          </span>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page <= 1 || loading}
              className="h-8 px-2 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </Button>

            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = i + 1;
              return (
                <Button
                  key={p}
                  variant={p === page ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setPage(p)}
                  disabled={loading}
                  className={cn("h-8 w-8 p-0 cursor-pointer", p === page && "bg-primary text-primary-foreground font-bold")}
                >
                  {p}
                </Button>
              );
            })}

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages || loading}
              className="h-8 px-2 cursor-pointer"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
      )}

      {/* Bulk Upload Preview & Validation Dialog */}
      <BulkUploadValidationDialog
        open={bulkUploadOpen}
        onClose={() => setBulkUploadOpen(false)}
        existingLeads={existingLeadsForBulk}
        productCatalog={productCatalogNames}
        productMrpMap={productMrpMap}
        onImportLeads={handleImportBulkLeads}
      />

      {/* Public Lead Form Link Dialog */}
      <Dialog open={leadFormDialogOpen} onOpenChange={setLeadFormDialogOpen}>
        <DialogContent className="max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground font-bold">
              <FileSpreadsheet className="h-5 w-5 text-primary animate-pulse" />
              Public Lead Form Link
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-sm">
              Share this link with customers so they can request product quotes or demos directly. Submissions will automatically register as new leads.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 my-3">
            <div className="flex items-center gap-2 border bg-muted/40 p-2.5 rounded-lg border-border">
              <span className="text-xs font-mono text-muted-foreground break-all select-all flex-1">
                {publicFormUrl}
              </span>
              <Button
                size="sm"
                variant="secondary"
                onClick={handleCopyUrl}
                className="shrink-0 flex items-center gap-1 font-semibold cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </Button>
            </div>
          </div>

          <DialogFooter className="sm:justify-between flex gap-2">
            <Button
              variant="ghost"
              onClick={() => setLeadFormDialogOpen(false)}
              className="cursor-pointer"
            >
              Close
            </Button>
            <Button asChild className="cursor-pointer font-bold">
              <a
                href="/leads/public-form"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5"
              >
                <ExternalLink className="h-4 w-4" />
                Open Form
              </a>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
