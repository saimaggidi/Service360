import { Link, useRouter, useParams } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { toast } from "sonner";
import {
  Phone,
  Mail,
  MapPin,
  Calendar,
  Building2,
  FileText,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Plus,
  Minus,
  Loader2,
  Trash2,
  Tag,
  Filter,
  Send,
  UserCheck,
  Ban,
  ArrowLeft,
  DollarSign,
  User,
  Clock,
  ExternalLink,
  Edit2,
  X,
  Check,
  TrendingUp,
  TrendingDown,
  PhoneCall,
  CheckCircle,
  History,
  SlidersHorizontal,
  Coins,
  RotateCcw,
  Percent,
  RefreshCw,
  Share2,
  UserPlus,
  Search,
  ChevronDown,
} from "lucide-react";
import { useLeadDetail } from "../hooks/useLeadDetail";
import { leadService } from "../services/lead.service";
import { cn } from "@/lib/utils";
import type {
  LeadDetailApiResponse,
  LeadProductDetail,
  CreateLeadInput,
  LeadQuotationItem,
} from "@/types/lead.types";

const toDate = (v?: number | string | null) => {
  if (!v) return null;
  const n = Number(v);
  const d = new Date(!isNaN(n) && n > 0 ? (n < 1e10 ? n * 1000 : n) : v);
  return isNaN(d.getTime()) ? null : d;
};
const formatLeadDate = (v?: number | string | null) => toDate(v)?.toLocaleDateString("en-IN") || "—";
const formatLeadDateTime = (v?: number | string | null) =>
  toDate(v)?.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) || "—";

function getStatusTone(statusName?: string): StatusTone {
  if (!statusName) return "info";
  const lower = statusName.toLowerCase();
  if (lower.includes("convert") || lower.includes("won")) return "success";
  if (lower.includes("quotation") || lower.includes("quote")) return "warning";
  if (lower.includes("not") || lower.includes("lost") || lower.includes("reject")) return "destructive";
  if (lower.includes("follow")) return "primary";
  return "info";
}

export function LeadDetailPage({ id }: { id?: string }) {
  const params = useParams({ strict: false });
  const leadId = id || (params as Record<string, string>)?.id;
  const router = useRouter();

  const {
    lead,
    setLead,
    loading,
    refreshing,
    error,
    refetch,
    updateLead,
    changeStatus,
    adjustValue,
    addProduct,
    updateProductQuantity,
    removeProduct,
    scheduleFollowUp,
    rescheduleFollowUp,
    completeFollowUp,
    cancelFollowUp,
    addNote,
    fetchLogs,
    timelineLogs,
    logsLoading,
    sources,
    statuses,
    products,
    loadingMasters,
    loadMasters,
  } = useLeadDetail(leadId);

  // Workspace Tab selection
  const [workspaceTab, setWorkspaceTab] = useState<"actions" | "history">("actions");

  // Note Form State
  const [newNote, setNewNote] = useState("");
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);

  // Lead Details Editing States
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editSourceId, setEditSourceId] = useState("");
  const [editStatusId, setEditStatusId] = useState("");
  const [editRefName, setEditRefName] = useState("");
  const [editRefPhone, setEditRefPhone] = useState("");
  const [editDealValue, setEditDealValue] = useState("");
  const [editNote, setEditNote] = useState("");

  // Deal Value & Offer Negotiator States
  const [isAdjustingValue, setIsAdjustingValue] = useState(false);
  const [isSavingNegotiation, setIsSavingNegotiation] = useState(false);
  const [adjustTargetValue, setAdjustTargetValue] = useState("");
  const [adjustDiscountPercent, setAdjustDiscountPercent] = useState("");
  const [adjustReasonTag, setAdjustReasonTag] = useState("Customer Budget Request");
  const [adjustCustomNote, setAdjustCustomNote] = useState("");

  // Follow-up Scheduler States
  const [schedulerDate, setSchedulerDate] = useState("");
  const [schedulerTime, setSchedulerTime] = useState("");
  const [isEditingFollowUp, setIsEditingFollowUp] = useState(false);
  const [editFollowUpDate, setEditFollowUpDate] = useState("");
  const [editFollowUpTime, setEditFollowUpTime] = useState("");

  // Call Outcome Update States
  const [callOutcomeFeedback, setCallOutcomeFeedback] = useState("");
  const [callHappened, setCallHappened] = useState(true);
  const [isSubmittingOutcome, setIsSubmittingOutcome] = useState(false);

  // Product addition dropdown & count state
  const [selectedCatalogProductId, setSelectedCatalogProductId] = useState("");
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);
  const [productCount, setProductCount] = useState<number>(1);
  const [updatingLineId, setUpdatingLineId] = useState<string | null>(null);
  const [editingQtyMap, setEditingQtyMap] = useState<Record<string, number>>({});
  const [isSchedulingCall, setIsSchedulingCall] = useState(false);
  const [isReschedulingFollowUp, setIsReschedulingFollowUp] = useState(false);
  const [selectedLogType, setSelectedLogType] = useState<string>("all");
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  // Collapsible cards state: Commercial Valuation open by default; Profile & Products closed by default
  const [isValuationOpen, setIsValuationOpen] = useState(true);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isProductsOpen, setIsProductsOpen] = useState(false);

  // Fallback master lists if API has not returned them yet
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

  const effectiveStatuses = useMemo(() => {
    const list =
      statuses.length > 0
        ? [...statuses]
        : [
            { id: "st-1", name: "Interested", color: "#3B82F6" },
            { id: "st-2", name: "Quotation Shared", color: "#F59E0B" },
            { id: "st-3", name: "Follow-up", color: "#6366F1" },
            { id: "st-4", name: "Converted", color: "#10B981" },
            { id: "st-5", name: "Not Interested", color: "#EF4444" },
          ];
    if (lead?.status?.id && !list.some((s) => s.id === lead.status?.id)) {
      list.unshift({
        id: lead.status.id,
        name: lead.status.name || "Current Status",
        color: lead.status.color || "#3B82F6",
      });
    }
    return list;
  }, [statuses, lead?.status]);

  const currentStatusObj = useMemo(() => {
    if (!lead?.status) return null;
    return (
      effectiveStatuses.find((s) => s.id === lead.status?.id || s.name === lead.status?.name) ||
      lead.status
    );
  }, [effectiveStatuses, lead?.status]);

  const effectiveProducts = useMemo(() => {
    if (products.length > 0) return products;
    return [
      { id: "prd-1", name: "Aqua Peral Copper RO+CAA", mrp: 24000, price: 24000 },
      { id: "prd-2", name: "Aqua Grand+ RO UV UF", mrp: 18500, price: 18500 },
      { id: "prd-3", name: "Aqua Bliss RO+UV", mrp: 15000, price: 15000 },
      { id: "prd-4", name: "Commercial RO Plant 250 LPH", mrp: 185000, price: 185000 },
    ];
  }, [products]);

  // Set of identifiers for products already attached to this lead
  const attachedProductIdentifiers = useMemo(() => {
    const ids = new Set<string>();
    (lead?.products || []).forEach((item) => {
      if (item.productId) ids.add(String(item.productId).trim().toLowerCase());
      if (item.id) ids.add(String(item.id).trim().toLowerCase());
      if (item.productCode) ids.add(String(item.productCode).trim().toLowerCase());
      if (item.productName) ids.add(String(item.productName).trim().toLowerCase());
    });
    return ids;
  }, [lead?.products]);

  // Catalog products that have NOT yet been added to the lead
  const availableCatalogProducts = useMemo(() => {
    return effectiveProducts.filter((p) => {
      if (p.id && attachedProductIdentifiers.has(String(p.id).trim().toLowerCase())) return false;
      if (p.code && attachedProductIdentifiers.has(String(p.code).trim().toLowerCase())) return false;
      if (p.name && attachedProductIdentifiers.has(String(p.name).trim().toLowerCase())) return false;
      return true;
    });
  }, [effectiveProducts, attachedProductIdentifiers]);

  // Real-time search filter for products inside the dropdown
  const filteredProducts = useMemo(() => {
    if (!productSearchQuery.trim()) return availableCatalogProducts;
    const query = productSearchQuery.toLowerCase().trim();
    return availableCatalogProducts.filter((p) =>
      p.name.toLowerCase().includes(query) || (p.code && p.code.toLowerCase().includes(query))
    );
  }, [availableCatalogProducts, productSearchQuery]);

  const selectedProduct = useMemo(() => {
    if (availableCatalogProducts.length === 0) return null;
    return availableCatalogProducts.find((p) => p.id === selectedCatalogProductId) || availableCatalogProducts[0];
  }, [availableCatalogProducts, selectedCatalogProductId]);

  // Ensure default selected product updates whenever availableCatalogProducts changes
  useEffect(() => {
    if (availableCatalogProducts.length > 0) {
      const exists = availableCatalogProducts.some((p) => p.id === selectedCatalogProductId);
      if (!exists) {
        setSelectedCatalogProductId(availableCatalogProducts[0].id);
      }
    } else {
      setSelectedCatalogProductId("");
    }
  }, [availableCatalogProducts, selectedCatalogProductId]);

  // Calculate Total Catalog MRP strictly from products array
  const totalCatalogMrp = useMemo(() => {
    if (!lead || !lead.products || lead.products.length === 0) return 0;
    return lead.products.reduce((sum, p) => {
      const line = p.lineMrp || (p.unitMrp ? p.unitMrp * (p.quantity || 1) : 0);
      return sum + (line || 0);
    }, 0);
  }, [lead]);

  const currentDealValue = useMemo(() => {
    if (!lead || !lead.products || lead.products.length === 0) return 0;
    if (lead.estimatedValue !== undefined && lead.estimatedValue !== null && lead.estimatedValue > 0) {
      return lead.estimatedValue;
    }
    return totalCatalogMrp;
  }, [lead, totalCatalogMrp]);

  // Active scheduled follow-up
  const activeFollowUp = useMemo(() => {
    if (!lead) return null;
    if (lead.openFollowUp && (lead.openFollowUp.status === "Scheduled" || !lead.openFollowUp.completedAt)) {
      return lead.openFollowUp;
    }
    const found = lead.followUps?.find(
      (f) => f.status === "Scheduled" || (!f.completedAt && f.scheduledAt)
    );
    if (found) return found;
    if (lead.nextFollowUpAt && lead.nextFollowUpAt > 0) {
      return {
        id: lead.openFollowUp?.id || "",
        scheduledAt: lead.nextFollowUpAt,
        status: "Scheduled",
      };
    }
    return null;
  }, [lead]);

  const activeFollowUpTimestamp = activeFollowUp?.scheduledAt || lead?.nextFollowUpAt;
  const isFollowUpScheduled = Boolean(activeFollowUp && activeFollowUpTimestamp && activeFollowUpTimestamp > 0);
  const activeFollowUpDateStr = useMemo(() => {
    if (!activeFollowUpTimestamp) return "—";
    const ms = activeFollowUpTimestamp < 10000000000 ? activeFollowUpTimestamp * 1000 : activeFollowUpTimestamp;
    return new Date(ms).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }, [activeFollowUpTimestamp]);

  // Load logs on switching to history tab or changing filter
  useEffect(() => {
    if (workspaceTab === "history" && leadId) {
      fetchLogs({
        logType: selectedLogType === "all" ? undefined : selectedLogType,
        limit: 50,
      });
    }
  }, [workspaceTab, selectedLogType, leadId, fetchLogs]);

  // Loading State
  if (loading && !lead) {
    return (
      <AppShell title="Loading Lead Profile...">
        <div className="flex flex-col items-center justify-center py-28 space-y-4">
          <RefreshCw className="h-8 w-8 text-primary animate-spin" />
          <p className="text-sm font-semibold text-muted-foreground animate-pulse">
            Loading lead profile from server...
          </p>
        </div>
      </AppShell>
    );
  }

  // Error State
  if (error && !lead) {
    return (
      <AppShell title="Lead Profile">
        <div className="max-w-md mx-auto my-16 text-center space-y-4 p-6 rounded-xl border border-destructive/20 bg-destructive/5">
          <AlertCircle className="h-10 w-10 text-destructive mx-auto" />
          <h2 className="text-lg font-bold text-foreground">Failed to load Lead</h2>
          <p className="text-xs text-muted-foreground">{error}</p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/leads">
                <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to Leads
              </Link>
            </Button>
            <Button size="sm" onClick={() => refetch()} className="gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  if (!lead) return null;

  // Action: Start Editing Lead Details
  const handleStartEditing = () => {
    loadMasters();
    setEditName(lead.customerName || "");
    setEditPhone(lead.phone || "");
    setEditEmail(lead.email || "");
    setEditAddress(lead.address || "");
    setEditSourceId(lead.source?.id || effectiveSources[0]?.id || "");
    setEditStatusId(lead.status?.id || effectiveStatuses[0]?.id || "");
    setEditRefName(lead.referrerName || "");
    setEditRefPhone(lead.referrerPhone || "");
    setEditDealValue(String(currentDealValue || ""));
    setEditNote(lead.initialNote || "");
    setIsEditingDetails(true);
  };

  // Action: Save Edited Lead Details
  const handleSaveDetails = async () => {
    if (!editName.trim()) {
      toast.error("Customer Name is required");
      return;
    }
    if (!editPhone.trim()) {
      toast.error("Phone number is required");
      return;
    }

    setIsSavingDetails(true);
    try {
      const payload: Partial<CreateLeadInput> = {
        customerName: editName.trim(),
        phone: editPhone.trim(),
        email: editEmail.trim() || undefined,
        address: editAddress.trim(),
        leadSourceId: editSourceId || undefined,
        leadStatusId: editStatusId || undefined,
        referrerName: editRefName.trim() || undefined,
        referrerPhone: editRefPhone.trim() || undefined,
        estimatedValue: editDealValue ? Number(editDealValue) : undefined,
        initialNote: editNote.trim() || undefined,
      };

      await updateLead(payload);
      setIsEditingDetails(false);
    } catch (e) {
      // toast shown in hook
    } finally {
      setIsSavingDetails(false);
    }
  };

  // Action: Open Negotiator Modal
  const handleOpenNegotiator = () => {
    setAdjustTargetValue(String(currentDealValue));
    if (totalCatalogMrp > 0) {
      const discount = Math.max(0, ((totalCatalogMrp - currentDealValue) / totalCatalogMrp) * 100);
      setAdjustDiscountPercent(discount > 0 ? discount.toFixed(1) : "0");
    } else {
      setAdjustDiscountPercent("0");
    }
    setAdjustReasonTag("Customer Budget Request");
    setAdjustCustomNote("");
    setIsAdjustingValue(true);
  };

  const handleTargetValueChange = (valStr: string) => {
    setAdjustTargetValue(valStr);
    const num = Number(valStr);
    if (!isNaN(num) && totalCatalogMrp > 0) {
      const diff = totalCatalogMrp - num;
      const pct = (diff / totalCatalogMrp) * 100;
      setAdjustDiscountPercent(pct.toFixed(1));
    }
  };

  const handleDiscountPercentChange = (pctStr: string) => {
    setAdjustDiscountPercent(pctStr);
    const pct = Number(pctStr);
    if (!isNaN(pct) && totalCatalogMrp > 0) {
      const discountedVal = Math.round(totalCatalogMrp * (1 - pct / 100));
      setAdjustTargetValue(String(Math.max(0, discountedVal)));
    }
  };

  const handleApplyPresetDiscount = (pct: number) => {
    setAdjustDiscountPercent(String(pct));
    const discountedVal = Math.round(totalCatalogMrp * (1 - pct / 100));
    setAdjustTargetValue(String(Math.max(0, discountedVal)));
  };

  const handleSaveNegotiatedValue = async (andQuote = false) => {
    const numVal = Number(adjustTargetValue);
    if (isNaN(numVal) || numVal < 0) {
      toast.error("Please enter a valid estimated deal value");
      return;
    }

    setIsSavingNegotiation(true);
    try {
      await adjustValue({
        newValue: numVal,
        reason: adjustReasonTag || undefined,
        note: adjustCustomNote.trim() || undefined,
      });

      setIsAdjustingValue(false);

      if (andQuote) {
        router.navigate({
          to: "/quotations/new",
          search: {
            leadId: lead.id,
            customer: lead.customerName,
            phone: lead.phone,
            address: lead.address,
            source: lead.source?.name,
            product: lead.products?.map((p) => p.productName).join(", ") || "",
            dealValue: String(numVal),
          },
        });
      }
    } catch (e) {
      // toast shown in hook
    } finally {
      setIsSavingNegotiation(false);
    }
  };

  const handleResetToCatalogMrp = async () => {
    try {
      await adjustValue({
        newValue: totalCatalogMrp,
        reason: "Match MRP (0%)",
        note: "Reset deal value to match catalog total MRP",
      });
    } catch (e) {}
  };

  // Quick Status Update
  const updateStatusById = async (newStatusId: string, newStatusName: string) => {
    if (updatingStatusId || lead.status?.id === newStatusId) return;
    setUpdatingStatusId(newStatusId);
    try {
      if (changeStatus) {
        await changeStatus(newStatusId);
      } else {
        await updateLead({ leadStatusId: newStatusId });
      }
      toast.success(`Status updated to "${newStatusName}"`);
    } catch {
      // toast shown in hook
    } finally {
      setUpdatingStatusId(null);
    }
  };

  // Action: Add Product to Lead (POST /api/leads/{id}/products)
  const handleAddProduct = async () => {
    if (!selectedCatalogProductId) return;
    const found =
      availableCatalogProducts.find((p) => p.id === selectedCatalogProductId) ||
      effectiveProducts.find((p) => p.id === selectedCatalogProductId);
    if (!found) return;

    try {
      await addProduct({
        productId: selectedCatalogProductId,
        quantity: productCount,
      });
      setProductCount(1);
      toast.success(`Added ${found.name} (Qty: ${productCount})`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to add product to lead";
      toast.error(msg);
    }
  };

  // Action: Update Product Quantity (PUT /api/leads/{id}/products/{lineId})
  const handleUpdateProductQuantity = async (lineId: string, newQuantity: number) => {
    if (!lineId || newQuantity < 1) return;
    setUpdatingLineId(lineId);
    try {
      await updateProductQuantity(lineId, newQuantity);
      toast.success("Product quantity updated");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update quantity";
      toast.error(msg);
    } finally {
      setUpdatingLineId(null);
    }
  };

  // Action: Remove Product from Lead (DELETE /api/leads/{id}/products/{lineId})
  const handleRemoveProduct = async (prodId: string) => {
    try {
      await removeProduct(prodId);
      toast.info("Product removed from lead");
    } catch {
      // Fallback: update lead products array directly if line delete fails
      try {
        const existingProducts = lead.products || [];
        const updatedList = existingProducts.filter(
          (p) => p.id !== prodId && p.productId !== prodId
        );
        await updateLead({ products: updatedList });
        toast.info("Product removed from lead");
      } catch (fallbackErr: unknown) {
        const msg = fallbackErr instanceof Error ? fallbackErr.message : "Failed to remove product";
        toast.error(msg);
      }
    }
  };

  // Action: Schedule Follow-up Call (POST /api/leads/{id}/follow-ups)
  const handleScheduleCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulerDate) {
      toast.error("Please pick a follow-up date");
      return;
    }

    const scheduledDateObj = new Date(
      schedulerTime ? `${schedulerDate}T${schedulerTime}` : `${schedulerDate}T10:00:00`
    );
    const unixSeconds = Math.floor(scheduledDateObj.getTime() / 1000);

    setIsSchedulingCall(true);
    try {
      await scheduleFollowUp({
        scheduledAt: unixSeconds,
      });
      setSchedulerDate("");
      setSchedulerTime("");
      toast.success(`Follow-up scheduled for ${scheduledDateObj.toLocaleString()}`);
    } catch (e) {
      // toast shown in hook
    } finally {
      setIsSchedulingCall(false);
    }
  };

  // Action: Reschedule Follow-up (PUT /api/leads/{id}/follow-ups/{followUpId})
  const handleStartFollowUpEdit = () => {
    if (activeFollowUpTimestamp) {
      const ms = activeFollowUpTimestamp < 10000000000 ? activeFollowUpTimestamp * 1000 : activeFollowUpTimestamp;
      const d = new Date(ms);
      setEditFollowUpDate(d.toISOString().split("T")[0]);
      setEditFollowUpTime(d.toTimeString().slice(0, 5));
    } else {
      setEditFollowUpDate(new Date().toISOString().split("T")[0]);
      setEditFollowUpTime("10:00");
    }
    setIsEditingFollowUp(true);
  };

  const handleSaveFollowUpEdit = async () => {
    if (!editFollowUpDate) {
      toast.error("Please pick a valid follow-up date");
      return;
    }

    const scheduledDateObj = new Date(
      editFollowUpTime ? `${editFollowUpDate}T${editFollowUpTime}` : `${editFollowUpDate}T10:00:00`
    );
    const unixSeconds = Math.floor(scheduledDateObj.getTime() / 1000);

    setIsReschedulingFollowUp(true);
    try {
      const followUpId = activeFollowUp?.id || lead.openFollowUp?.id;
      if (followUpId) {
        await rescheduleFollowUp(followUpId, {
          scheduledAt: unixSeconds,
        });
      } else {
        await scheduleFollowUp({
          scheduledAt: unixSeconds,
        });
      }
      setIsEditingFollowUp(false);
      toast.success(`Follow-up rescheduled to ${scheduledDateObj.toLocaleString()}`);
    } catch (e) {
      // toast shown in hook
    } finally {
      setIsReschedulingFollowUp(false);
    }
  };

  const handleCancelScheduledFollowUp = async (followUpId: string) => {
    if (!followUpId) return;
    try {
      await cancelFollowUp(followUpId);
      toast.info("Follow-up callback cancelled");
    } catch (e) {
      // toast shown in hook
    }
  };

  // Action: Submit Call Outcome (POST /api/leads/{id}/follow-ups/{followUpId}/outcome)
  const handleSubmitCallOutcome = async (outcomeType: "submit" | "reject") => {
    if (!callOutcomeFeedback.trim()) {
      toast.error("Please fill in conversation notes / feedback");
      return;
    }

    setIsSubmittingOutcome(true);
    try {
      const notInterestedStatus = effectiveStatuses.find((s) =>
        s.name.toLowerCase().includes("not") || s.name.toLowerCase().includes("lost")
      );
      const followUpStatus = effectiveStatuses.find((s) =>
        s.name.toLowerCase().includes("follow")
      );

      const targetStatusId =
        outcomeType === "reject"
          ? notInterestedStatus?.id || lead.status?.id
          : followUpStatus?.id || lead.status?.id;

      const followUpId = activeFollowUp?.id || lead.openFollowUp?.id;

      if (followUpId) {
        await completeFollowUp(followUpId, {
          callHappened,
          outcomeNotes: callOutcomeFeedback.trim(),
          newStatusId: targetStatusId,
          lostReasonId: outcomeType === "reject" ? "Customer Not Interested" : undefined,
        });
      } else {
        // Fallback for leads without an open followUp row
        await addNote({
          note: `[Call Outcome - Call Happened: ${callHappened ? "YES" : "NO"}]: ${callOutcomeFeedback.trim()}`,
        });
        await updateLead({
          leadStatusId: targetStatusId,
          nextFollowUpAt: undefined,
        });
      }

      setCallOutcomeFeedback("");
      toast.success(
        outcomeType === "submit"
          ? "Call outcome notes logged successfully"
          : "Lead marked as Rejected / Not Interested"
      );
    } catch (e) {
      // handled
    } finally {
      setIsSubmittingOutcome(false);
    }
  };

  // Action: Add General Note (POST /api/leads/{id}/notes)
  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    setIsSubmittingNote(true);
    try {
      await addNote({ note: newNote.trim() });
      setNewNote("");
      toast.success("Note saved successfully");
    } catch (e) {
      // toast shown in hook
    } finally {
      setIsSubmittingNote(false);
    }
  };

  // Action: Convert to Customer
  const handleConvertToCustomer = () => {
    router.navigate({
      to: "/customers/new",
      search: {
        name: lead.customerName,
        phone: lead.phone,
        address: lead.address,
        source: lead.source?.name,
        leadId: lead.id,
        value: String(currentDealValue),
      },
    });
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-6 max-w-6xl mx-auto px-4 py-4">

        {/* Navigation & Header */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-card p-4 rounded-xl border border-border/80 shadow-xs">
          <div className="flex items-center gap-3">
            <Link
              to="/leads"
              className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border shadow-xs bg-background cursor-pointer"
              title="Back to Leads list"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-black tracking-tight text-foreground">{lead.customerName}</h1>
                <StatusBadge tone={getStatusTone(lead.status?.name)}>
                  {lead.status?.name || "Interested"}
                </StatusBadge>
                {lead.origin && (
                  <Badge variant="outline" className="text-[10px] font-semibold text-muted-foreground uppercase">
                    {lead.origin}
                  </Badge>
                )}
                {lead.convertedCustomerId && (
                  <Badge className="bg-emerald-600 text-white text-[10px] font-bold gap-1">
                    <UserCheck className="h-3 w-3" /> Converted Customer
                  </Badge>
                )}
              </div>
              <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                <span className="flex items-center gap-1">
                  <TrendingUp className="h-3.5 w-3.5 text-primary" /> Lead Code:{" "}
                  <strong className="font-mono text-foreground">{lead.code || lead.id}</strong>
                </span>
                {lead.source?.name && (
                  <span className="text-muted-foreground">• Source: <strong className="text-foreground">{lead.source.name}</strong></span>
                )}
                {lead.createdAt && (
                  <span className="text-muted-foreground">• Created: <strong className="text-foreground">{formatLeadDate(lead.createdAt)}</strong></span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={refreshing}
              className="gap-1.5 h-9 font-semibold cursor-pointer"
              title="Refresh Lead Data"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin text-primary")} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleStartEditing}
              className="gap-1.5 h-9 font-bold cursor-pointer"
            >
              <Edit2 className="h-4 w-4 text-primary" />
              Edit details
            </Button>
          </div>
        </div>

        {/* Quick status workflows */}
        <div className="rounded-xl border bg-card p-3 flex flex-wrap gap-3 items-center justify-between shadow-xs border-border/70">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
              Quick Status:
            </span>

            {/* Status Change Dropdown */}
            <Select
              value={currentStatusObj?.id || lead.status?.id || ""}
              onValueChange={(newId) => {
                const found = effectiveStatuses.find((s) => s.id === newId);
                if (found) {
                  updateStatusById(found.id, found.name);
                }
              }}
              disabled={updatingStatusId !== null}
            >
              <SelectTrigger className="w-[200px] sm:w-[220px] h-8 text-xs font-semibold bg-background border-border shadow-xs">
                {updatingStatusId ? (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    <span>Updating status...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: currentStatusObj?.color || "#3B82F6" }}
                    />
                    <span className="truncate font-bold text-foreground">
                      {currentStatusObj?.name || lead.status?.name || "Select Status"}
                    </span>
                  </div>
                )}
              </SelectTrigger>
              <SelectContent className="max-h-[300px]">
                {effectiveStatuses.map((st) => {
                  const isSelected =
                    currentStatusObj?.id === st.id || lead.status?.id === st.id || lead.status?.name === st.name;
                  return (
                    <SelectItem
                      key={st.id}
                      value={st.id}
                      className={cn(
                        "cursor-pointer text-xs font-medium py-1.5",
                        isSelected && "font-bold bg-muted/50"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: st.color || "#3B82F6" }}
                        />
                        <span className={cn(isSelected ? "text-primary font-bold" : "text-foreground")}>
                          {st.name}
                        </span>
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              asChild
              className="h-8 text-xs font-semibold border-amber-500/30 hover:bg-amber-500/10 text-amber-700 dark:text-amber-400 cursor-pointer"
            >
              <Link
                to="/quotations/new"
                search={{
                  leadId: lead.id,
                  customer: lead.customerName,
                  phone: lead.phone,
                  address: lead.address,
                  source: lead.source?.name || "",
                  product: lead.products?.map((p) => p.productName).join(", ") || "",
                  dealValue: String(currentDealValue),
                  value: String(currentDealValue),
                }}
              >
                <Share2 className="h-3 w-3 mr-1" />
                Share Quotation
              </Link>
            </Button>

            {!lead.convertedCustomerId && (
              <Button
                size="sm"
                onClick={handleConvertToCustomer}
                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 font-bold px-3 h-8 text-xs shadow-xs cursor-pointer"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Convert Lead to Customer
              </Button>
            )}
          </div>
        </div>

        {/* 2-Column Grid Layout */}
        <div className="grid gap-6 md:grid-cols-3">

          {/* LEFT COLUMN: Overview Profiles, Products & Valuation */}
          <div className="md:col-span-1 space-y-6">

            {/* Commercial Valuation Highlight Card */}
            <Card className="border border-border/80 shadow-xs relative overflow-hidden bg-card">
              <CardHeader
                onClick={() => setIsValuationOpen((prev) => !prev)}
                className="bg-muted/40 border-b py-3 px-4 flex flex-row items-center justify-between cursor-pointer select-none hover:bg-muted/60 transition-colors"
              >
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Coins className="h-4 w-4 text-primary" />
                  Commercial Valuation
                </CardTitle>
                <div className="p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors">
                  <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", isValuationOpen && "rotate-180")} />
                </div>
              </CardHeader>

              {isValuationOpen && (
                <CardContent className="p-4 space-y-3.5">
                  <div className="rounded-xl border border-border/80 bg-gradient-to-br from-slate-50 to-muted/40 dark:from-slate-900/50 dark:to-muted/20 p-3.5 space-y-2.5 shadow-xs">
                    <div className="space-y-1.5">
                      {totalCatalogMrp > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground font-medium">Catalog Total MRP:</span>
                          <span className="text-xs font-bold text-foreground">
                            ₹ {totalCatalogMrp.toLocaleString("en-IN")}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground">Estimated Deal Value:</span>
                        <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                          ₹ {currentDealValue > 0 ? currentDealValue.toLocaleString("en-IN") : "00"}
                        </span>
                      </div>
                    </div>

                    {/* Live Variance Badge */}
                    {totalCatalogMrp > 0 && (
                      <div className="pt-1.5 border-t border-border/60">
                        {(() => {
                          const diff = totalCatalogMrp - currentDealValue;
                          const pct = (diff / totalCatalogMrp) * 100;
                          if (diff > 0) {
                            return (
                              <div className="flex items-center justify-between text-[11px] bg-amber-500/10 text-amber-700 dark:text-amber-400 font-semibold px-2 py-1 rounded-md">
                                <span>₹{diff.toLocaleString("en-IN")} Discount</span>
                                <span className="font-bold">(-{pct.toFixed(1)}% off MRP)</span>
                              </div>
                            );
                          }
                          if (diff < 0) {
                            return (
                              <div className="flex items-center justify-between text-[11px] bg-blue-500/10 text-blue-700 dark:text-blue-300 font-semibold px-2 py-1 rounded-md">
                                <span>+₹{Math.abs(diff).toLocaleString("en-IN")} Premium</span>
                                <span className="font-bold">(+{Math.abs(pct).toFixed(1)}% over MRP)</span>
                              </div>
                            );
                          }
                          return (
                            <div className="text-center text-[11px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold px-2 py-1 rounded-md">
                              Matches Exact Catalog MRP (0% discount)
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleOpenNegotiator}
                      className="w-full h-8 text-xs font-bold gap-1.5 mt-1 border-primary/30 hover:bg-primary/10 text-primary cursor-pointer"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Adjust / Negotiate Offer
                    </Button>
                  </div>
                </CardContent>
              )}
            </Card>

            {/* Lead Profile Details Card */}
            <Card className="border border-border/80 shadow-xs relative overflow-hidden bg-card">
              <CardHeader
                onClick={() => setIsProfileOpen((prev) => !prev)}
                className="bg-muted/40 border-b py-3 px-4 flex flex-row items-center justify-between cursor-pointer select-none hover:bg-muted/60 transition-colors"
              >
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  Lead Profile Details
                </CardTitle>
                <div className="p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors">
                  <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", isProfileOpen && "rotate-180")} />
                </div>
              </CardHeader>

              {isProfileOpen && (
                <CardContent className="p-4 space-y-4">
                  <div className="flex items-start gap-3">
                    <Phone className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Phone Number</span>
                      <a href={`tel:${lead.phone}`} className="text-xs font-bold text-foreground hover:underline">
                        {lead.phone}
                      </a>
                    </div>
                  </div>

                  {lead.email && (
                    <div className="flex items-start gap-3 border-t pt-3">
                      <Mail className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div className="space-y-0.5 min-w-0">
                        <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Email Address</span>
                        <a href={`mailto:${lead.email}`} className="text-xs font-bold text-foreground hover:underline break-all">
                          {lead.email}
                        </a>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-3 border-t pt-3">
                    <Building2 className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Lead Source</span>
                      <span className="text-xs font-bold text-foreground">{lead.source?.name || "Direct"}</span>
                    </div>
                  </div>

                  {(lead.referrerName || lead.referrerPhone) && (
                    <div className="flex items-start gap-3 border-t pt-3">
                      <UserPlus className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Referred By</span>
                        <span className="text-xs font-bold text-foreground">
                          {lead.referrerName || "Referrer"} {lead.referrerPhone ? `(${lead.referrerPhone})` : ""}
                        </span>
                      </div>
                    </div>
                  )}

                  {lead.assignedTo && (
                    <div className="flex items-start gap-3 border-t pt-3">
                      <User className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Assigned Staff</span>
                        <span className="text-xs font-bold text-foreground">{lead.assignedTo}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-3 border-t pt-3">
                    <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Location Address</span>
                      <p className="text-xs text-muted-foreground leading-relaxed font-medium">{lead.address}</p>
                    </div>
                  </div>

                  {lead.initialNote && (
                    <div className="flex items-start gap-3 border-t pt-3">
                      <MessageSquare className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <div className="space-y-1 w-full">
                        <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Initial Notes & Remarks</span>
                        <p className="text-xs text-foreground bg-muted/40 p-2.5 rounded-lg border border-border/70 leading-relaxed font-medium whitespace-pre-line">
                          {lead.initialNote}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between items-center text-[10px] text-muted-foreground border-t pt-2 px-1">
                    <span>Last Updated</span>
                    <span className="font-mono font-bold text-foreground">
                      {lead.updatedAt ? formatLeadDate(lead.updatedAt) : (lead.createdAt ? formatLeadDate(lead.createdAt) : "—")}
                    </span>
                  </div>
                </CardContent>
              )}
            </Card>

            {/* Product Interest & MRP Breakdown Card */}
            <Card className="border border-border/80 shadow-xs bg-card">
              <CardHeader
                onClick={() => setIsProductsOpen((prev) => !prev)}
                className="bg-muted/40 border-b py-3 px-4 flex flex-row items-center justify-between cursor-pointer select-none hover:bg-muted/60 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    Product Interest & MRP
                  </CardTitle>
                  {lead.products && lead.products.length > 0 && (
                    <span className="text-[10px] font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                      {lead.products.reduce((sum, p) => sum + (p.quantity || 1), 0)} Units
                    </span>
                  )}
                </div>
                <div className="p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors">
                  <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", isProductsOpen && "rotate-180")} />
                </div>
              </CardHeader>

              {isProductsOpen && (
                <CardContent className="p-4 space-y-4">
                {/* Itemized List */}
                <div className="space-y-2">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide block">
                    Selected Catalog Items:
                  </span>
                  <div className="space-y-2">
                    {lead.products && lead.products.length > 0 ? (
                      lead.products.map((item, idx) => {
                        const lineId = item.id || item.productId;
                        const lineTotal = item.lineMrp || ((item.unitMrp || 0) * (item.quantity || 1));
                        const currentQty = item.quantity || 1;
                        const isUpdating = updatingLineId === lineId;
                        const displayQty = editingQtyMap[lineId] !== undefined ? editingQtyMap[lineId] : currentQty;

                        return (
                          <div
                            key={lineId || idx}
                            className="rounded-lg border border-border/70 bg-card p-2.5 flex items-center justify-between gap-3 shadow-xs hover:border-border transition-colors"
                          >
                            <div className="min-w-0 space-y-0.5 flex-1 pr-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-bold text-foreground truncate" title={item.productName || item.productCode || "Product"}>
                                  {item.productName || item.productCode || "Product"}
                                </span>
                              </div>
                              <div className="text-[10px] text-muted-foreground flex items-center gap-2 font-medium flex-wrap">
                                {item.unitMrp && (
                                  <span>₹{item.unitMrp.toLocaleString("en-IN")}/unit</span>
                                )}
                                {lineTotal > 0 && (
                                  <span className="font-semibold text-foreground">
                                    Total: ₹{lineTotal.toLocaleString("en-IN")}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {/* Quantity Stepper: [-] [Count/Input] [+] */}
                              <div className="flex items-center rounded-lg border border-border/80 bg-muted/40 p-0.5 shadow-2xs">
                                <button
                                  type="button"
                                  disabled={currentQty <= 1 || isUpdating}
                                  onClick={() => handleUpdateProductQuantity(lineId, currentQty - 1)}
                                  title={currentQty <= 1 ? "Minimum count is 1 (use trash to remove)" : "Decrease count"}
                                  className={cn(
                                    "h-6 w-6 rounded-md flex items-center justify-center text-foreground hover:bg-background transition-colors cursor-pointer",
                                    (currentQty <= 1 || isUpdating) && "opacity-40 cursor-not-allowed hover:bg-transparent"
                                  )}
                                >
                                  <Minus className="h-3 w-3" />
                                </button>

                                <div className="min-w-[32px] px-1 flex items-center justify-center">
                                  {isUpdating ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                                  ) : (
                                    <input
                                      type="number"
                                      min={1}
                                      max={999}
                                      value={displayQty}
                                      onChange={(e) => {
                                        const parsed = parseInt(e.target.value);
                                        setEditingQtyMap((prev) => ({
                                          ...prev,
                                          [lineId]: isNaN(parsed) ? 0 : parsed,
                                        }));
                                      }}
                                      onBlur={() => {
                                        const edited = editingQtyMap[lineId];
                                        if (edited !== undefined && edited >= 1 && edited !== currentQty) {
                                          handleUpdateProductQuantity(lineId, edited);
                                        }
                                        setEditingQtyMap((prev) => {
                                          const next = { ...prev };
                                          delete next[lineId];
                                          return next;
                                        });
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          (e.target as HTMLInputElement).blur();
                                        }
                                      }}
                                      className="w-8 text-center text-xs font-bold bg-transparent text-foreground focus:outline-none focus:bg-background focus:ring-1 focus:ring-primary rounded p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                      title="Edit count"
                                    />
                                  )}
                                </div>

                                <button
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() => handleUpdateProductQuantity(lineId, currentQty + 1)}
                                  title="Increase count"
                                  className={cn(
                                    "h-6 w-6 rounded-md flex items-center justify-center text-foreground hover:bg-background transition-colors cursor-pointer",
                                    isUpdating && "opacity-40 cursor-not-allowed hover:bg-transparent"
                                  )}
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>

                              {/* Remove Button */}
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => handleRemoveProduct(lineId)}
                                title="Remove item from lead"
                                className="p-1 rounded-md hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-colors cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="py-4 text-center border border-dashed rounded-lg text-xs text-muted-foreground italic">
                        No products attached to this lead.
                      </div>
                    )}
                  </div>
                </div>

                {/* Total Catalog MRP Bar */}
                {lead.products && lead.products.length > 0 && totalCatalogMrp > 0 && (
                  <div className="rounded-lg bg-muted/40 p-2.5 border border-border/60 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-muted-foreground block">Total Catalog MRP</span>
                      <span className="font-black text-foreground text-sm">
                        ₹ {totalCatalogMrp.toLocaleString("en-IN")}
                      </span>
                    </div>
                    {currentDealValue !== totalCatalogMrp && (
                      <button
                        type="button"
                        onClick={handleResetToCatalogMrp}
                        className="text-[10px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" /> Reset to MRP
                      </button>
                    )}
                  </div>
                )}

                {/* Add Product Selector with In-Dropdown Search */}
                <div className="border-t pt-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide block">
                      Add Product to Lead:
                    </span>
                    {availableCatalogProducts.length > 0 && selectedProduct && (
                      <span className="text-[10px] text-muted-foreground font-semibold">
                        MRP: <strong className="text-foreground">₹{(((selectedProduct?.mrp || selectedProduct?.price || 24000)) * productCount).toLocaleString("en-IN")}</strong>
                      </span>
                    )}
                  </div>

                  <div className="flex gap-2 items-center">
                    <Popover
                      open={isProductDropdownOpen}
                      onOpenChange={(open) => {
                        if (availableCatalogProducts.length > 0) {
                          setIsProductDropdownOpen(open);
                        } else {
                          setIsProductDropdownOpen(false);
                        }
                      }}
                    >
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          disabled={availableCatalogProducts.length === 0}
                          className="flex h-9 flex-1 items-center justify-between rounded-md border border-input bg-background px-2.5 py-1 text-xs shadow-xs transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer min-w-0 text-left disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          <span className="truncate">
                            {availableCatalogProducts.length === 0 ? (
                              <span className="text-muted-foreground italic">All catalog products added</span>
                            ) : selectedProduct ? (
                              <>
                                <span className="font-semibold text-foreground">
                                  {selectedProduct.name}
                                </span>
                                {selectedProduct.mrp ? (
                                  <span className="text-muted-foreground font-mono ml-1.5 font-normal">
                                    (₹{Number(selectedProduct.mrp).toLocaleString("en-IN")})
                                  </span>
                                ) : null}
                              </>
                            ) : (
                              <span className="text-muted-foreground">Select a product...</span>
                            )}
                          </span>
                          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0 ml-1.5 opacity-60" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-[300px] sm:w-[360px] p-2 bg-popover text-popover-foreground border shadow-lg rounded-md z-50"
                        align="start"
                        sideOffset={4}
                      >
                        {/* Search input placed directly at the top of the dropdown list */}
                        <div className="relative mb-2">
                          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                          <Input
                            autoFocus
                            type="text"
                            placeholder="Type to search products..."
                            value={productSearchQuery}
                            onChange={(e) => setProductSearchQuery(e.target.value)}
                            className="pl-8 pr-7 h-8 text-xs bg-background"
                          />
                          {productSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setProductSearchQuery("")}
                              className="absolute right-2 top-2 text-muted-foreground hover:text-foreground p-0.5 cursor-pointer"
                              title="Clear search"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </div>

                        {/* Dropdown Options List */}
                        <div className="max-h-56 overflow-y-auto space-y-0.5 pr-0.5">
                          {filteredProducts.length === 0 ? (
                            <div className="py-4 text-center text-xs text-muted-foreground italic">
                              {productSearchQuery.trim()
                                ? `No products found matching "${productSearchQuery}"`
                                : "All catalog products have already been added to this lead."}
                            </div>
                          ) : (
                            filteredProducts.map((p) => {
                              const isSelected = p.id === (selectedProduct?.id || selectedCatalogProductId);
                              return (
                                <div
                                  key={p.id}
                                  onClick={() => {
                                    setSelectedCatalogProductId(p.id);
                                    setIsProductDropdownOpen(false);
                                    setProductSearchQuery("");
                                  }}
                                  className={cn(
                                    "flex items-center justify-between px-2.5 py-2 rounded-md text-xs cursor-pointer transition-colors",
                                    isSelected
                                      ? "bg-primary/10 text-primary font-bold"
                                      : "hover:bg-muted text-foreground"
                                  )}
                                >
                                  <div className="min-w-0 pr-2">
                                    <div className="flex items-center gap-1.5">
                                      <span className="truncate">{p.name}</span>
                                      {p.code && (
                                        <span className="text-[9px] px-1 py-0.2 rounded bg-muted text-muted-foreground font-mono shrink-0">
                                          {p.code}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span className="text-[11px] font-mono text-muted-foreground font-semibold">
                                      ₹{(Number(p.mrp || p.price) || 0).toLocaleString("en-IN")}
                                    </span>
                                    {isSelected && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </PopoverContent>
                    </Popover>

                    <div className="flex items-center gap-1 shrink-0">
                      <Input
                        type="number"
                        min={1}
                        max={99}
                        disabled={availableCatalogProducts.length === 0}
                        value={productCount}
                        onChange={(e) => setProductCount(Math.max(1, parseInt(e.target.value) || 1))}
                        className="h-9 w-14 text-xs text-center font-bold px-1 bg-background disabled:opacity-60 disabled:cursor-not-allowed"
                        title="Quantity"
                      />
                    </div>
                    <Button
                      size="sm"
                      onClick={handleAddProduct}
                      disabled={availableCatalogProducts.length === 0 || !selectedProduct}
                      className="h-9 shrink-0 gap-1 font-bold px-3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </Button>
                  </div>
                </div>
              </CardContent>
              )}
            </Card>

          </div>

          {/* RIGHT COLUMN: Redesigned Tabbed Workspace */}
          <div className="md:col-span-2 space-y-6">

            {/* Two-Tab Selection Bar */}
            <div className="inline-flex rounded-lg border bg-muted p-1 text-sm font-medium w-full shadow-xs">
              <button
                type="button"
                onClick={() => setWorkspaceTab("actions")}
                className={`rounded-md py-2.5 flex-1 text-center transition-all cursor-pointer text-xs flex items-center justify-center gap-2 ${
                  workspaceTab === "actions"
                    ? "bg-card text-foreground shadow-xs font-extrabold"
                    : "text-muted-foreground hover:text-foreground font-semibold"
                }`}
              >
                <Calendar className="h-4 w-4 text-primary" />
                Follow-up & Actions
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab("history")}
                className={`rounded-md py-2.5 flex-1 text-center transition-all cursor-pointer text-xs flex items-center justify-center gap-2 ${
                  workspaceTab === "history"
                    ? "bg-card text-foreground shadow-xs font-extrabold"
                    : "text-muted-foreground hover:text-foreground font-semibold"
                }`}
              >
                <History className="h-4 w-4 text-primary" />
                Activity History & Logs ({lead.logs?.length || 0})
              </button>
            </div>

            {/* TAB 1: Follow-up Actions */}
            {workspaceTab === "actions" && (
              <div className="space-y-6 animate-in fade-in duration-200">

                {/* Follow-up Call Outcome Logger (If followUp is active/scheduled) */}
                {isFollowUpScheduled && (
                  <Card className="border border-border shadow-xs bg-slate-50/50 dark:bg-slate-900/40">
                    <CardHeader className="bg-slate-100 dark:bg-slate-800/60 border-b py-3 px-4 flex flex-row items-center justify-between">
                      <CardTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
                        <PhoneCall className="h-4 w-4 text-primary" />
                        Follow-up Call Outcome Logger
                      </CardTitle>
                      <Badge variant="default" className="text-[10px] font-bold">
                        {lead.openFollowUp?.followUpTypeName || "Callback Scheduled"}
                      </Badge>
                    </CardHeader>

                    <CardContent className="p-4 space-y-4">

                      {/* Schedule info block with Reschedule & Cancel support */}
                      {isEditingFollowUp ? (
                        <div className="bg-card border border-primary/40 rounded-lg p-3 shadow-xs space-y-3 animate-in fade-in duration-150">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] uppercase font-bold text-primary tracking-wider flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5" /> Reschedule Callback Target
                            </span>
                            <button
                              type="button"
                              onClick={() => setIsEditingFollowUp(false)}
                              className="text-muted-foreground hover:text-foreground text-xs cursor-pointer p-0.5"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="flex flex-wrap items-end gap-2.5">
                            <div className="flex-1 min-w-[130px] space-y-1">
                              <label className="text-[9px] font-bold uppercase text-muted-foreground">Pick Date</label>
                              <Input
                                type="date"
                                value={editFollowUpDate}
                                onChange={(e) => setEditFollowUpDate(e.target.value)}
                                className="h-8 text-xs bg-background"
                                required
                              />
                            </div>
                            <div className="flex-1 min-w-[110px] space-y-1">
                              <label className="text-[9px] font-bold uppercase text-muted-foreground">Time (Optional)</label>
                              <Input
                                type="time"
                                value={editFollowUpTime}
                                onChange={(e) => setEditFollowUpTime(e.target.value)}
                                className="h-8 text-xs bg-background"
                              />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                onClick={handleSaveFollowUpEdit}
                                disabled={isReschedulingFollowUp}
                                className="h-8 text-xs font-bold gap-1 px-3 cursor-pointer"
                              >
                                {isReschedulingFollowUp ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Check className="h-3.5 w-3.5" />
                                )}
                                Save
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setIsEditingFollowUp(false)}
                                className="h-8 text-xs font-semibold px-2 cursor-pointer"
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-card border rounded-lg p-3 shadow-xs flex items-center justify-between text-xs flex-wrap gap-2">
                          <div className="space-y-0.5">
                            <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Scheduled Target</span>
                            <span className="font-extrabold text-foreground flex items-center gap-1.5">
                              <Clock className="h-4 w-4 text-primary" /> {activeFollowUpDateStr}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={handleStartFollowUpEdit}
                              className="h-7 px-2.5 text-xs font-semibold gap-1.5 text-foreground hover:text-primary hover:border-primary cursor-pointer"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                              Reschedule
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Call Outcome form */}
                      <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-3">
                          <label className="text-xs font-bold text-foreground">Did the call happen successfully?</label>
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              id="callHappenedCheck"
                              checked={callHappened}
                              onChange={(e) => setCallHappened(e.target.checked)}
                              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                            />
                            <span className="text-xs font-semibold text-foreground">Yes, spoke to customer</span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-bold text-foreground">Customer Conversation Notes / What was said *</label>
                          <Textarea
                            placeholder="Enter the callback summary, what did they say on call..."
                            value={callOutcomeFeedback}
                            onChange={(e) => setCallOutcomeFeedback(e.target.value)}
                            rows={2}
                            className="text-xs leading-relaxed bg-background"
                          />
                        </div>

                        <div className="flex gap-2 justify-end border-t pt-3">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleSubmitCallOutcome("submit")}
                            disabled={!callOutcomeFeedback.trim() || isSubmittingOutcome}
                            className="bg-primary hover:bg-primary/90 font-bold h-8 text-xs gap-1.5 cursor-pointer"
                          >
                            {isSubmittingOutcome ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle className="h-3.5 w-3.5" />
                            )}
                            Submit Call outcome
                          </Button>
                        </div>
                      </div>

                    </CardContent>
                  </Card>
                )}

                {/* Follow-up Scheduler Form (When no follow-up is scheduled) */}
                {!isFollowUpScheduled && (
                  <Card className="border border-border/80 shadow-xs bg-primary/5">
                    <CardHeader className="bg-primary/10 border-b py-3 px-4">
                      <CardTitle className="text-sm font-bold flex items-center gap-2 text-primary">
                        <Calendar className="h-4 w-4" />
                        Schedule Call / Callback
                      </CardTitle>
                    </CardHeader>

                    <CardContent className="p-4">
                      <form onSubmit={handleScheduleCall} className="flex flex-wrap items-end gap-3">
                        <div className="flex-1 min-w-[140px] space-y-1">
                          <label className="text-[9px] font-bold uppercase text-muted-foreground">Pick Date</label>
                          <Input
                            type="date"
                            value={schedulerDate}
                            onChange={(e) => setSchedulerDate(e.target.value)}
                            className="h-9 text-xs bg-background"
                            required
                          />
                        </div>

                        <div className="flex-1 min-w-[120px] space-y-1">
                          <label className="text-[9px] font-bold uppercase text-muted-foreground">Time (Optional)</label>
                          <Input
                            type="time"
                            value={schedulerTime}
                            onChange={(e) => setSchedulerTime(e.target.value)}
                            className="h-9 text-xs bg-background"
                          />
                        </div>

                        <Button type="submit" size="sm" disabled={isSchedulingCall} className="h-9 font-bold gap-1 cursor-pointer">
                          {isSchedulingCall ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Clock className="h-3.5 w-3.5" />
                          )}
                          Schedule Call
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                )}

                {/* Add General Note Card */}
                <Card className="border border-border/80 shadow-xs bg-card">
                  <CardHeader className="bg-muted/40 border-b py-3 px-4">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-primary" />
                      Add General Note
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="p-4">
                    <form onSubmit={handleAddNote} className="space-y-3">
                      <Textarea
                        placeholder="Log customer inquiry notes, internal reminders, or general updates..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        rows={2}
                        className="resize-none text-xs leading-relaxed"
                        required
                      />

                      <div className="flex items-center justify-end pt-2 border-t">
                        <Button type="submit" size="sm" disabled={isSubmittingNote} className="gap-1.5 font-bold h-8 cursor-pointer text-xs">
                          <Send className="h-3 w-3" />
                          Save Note
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>

                {/* Quotation Proposals Manager */}
                <Card className="border border-border/80 shadow-xs bg-card">
                  <CardHeader className="bg-muted/40 border-b py-3 px-4 flex flex-row items-center justify-between">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      Quotation Proposals
                    </CardTitle>
                    <Link
                      to="/quotations/new"
                      search={{
                        leadId: lead.id,
                        customer: lead.customerName,
                        phone: lead.phone,
                        address: lead.address,
                        source: lead.source?.name || "",
                        product: lead.products?.map((p) => p.productName).join(", ") || "",
                        dealValue: String(currentDealValue),
                        value: String(currentDealValue),
                      }}
                      className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 h-7 px-3 text-xs font-bold gap-1 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      New Quote
                    </Link>
                  </CardHeader>

                  <CardContent className="p-4 space-y-4">
                    <div className="space-y-2.5">
                      {lead.quotations && lead.quotations.length > 0 ? (
                        lead.quotations.map((qt: LeadQuotationItem | string, idx: number) => {
                          const quoteObj = typeof qt === "object" && qt !== null ? qt : null;
                          const quoteId = typeof qt === "string" ? qt : (quoteObj?.quotationNumber || quoteObj?.id || `QT-${idx + 1}`);
                          const quoteAmount = quoteObj ? (quoteObj.amount ?? quoteObj.totalAmount ?? currentDealValue) : currentDealValue;
                          const quoteDate = quoteObj?.date || (quoteObj?.createdAt ? String(quoteObj.createdAt) : "Recent");
                          const quoteStatus = quoteObj?.status || "Shared";

                          return (
                            <div key={quoteId} className="rounded-lg border p-3 flex justify-between items-center bg-card shadow-xs hover:bg-muted/5 transition-colors">
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-bold text-foreground">{quoteId}</span>
                                  <Badge variant="secondary" className="text-[9px] font-bold bg-muted text-muted-foreground py-0">
                                    {quoteStatus}
                                  </Badge>
                                </div>
                                <span className="text-[9px] text-muted-foreground font-mono">Date: {quoteDate}</span>
                              </div>

                              <div className="text-right">
                                <div className="text-xs font-extrabold text-foreground">₹ {Number(quoteAmount).toLocaleString("en-IN")}</div>
                                <Link to="/quotations/$id" params={{ id: quoteId }} className="text-[9px] text-primary font-semibold hover:underline flex items-center gap-0.5 justify-end mt-0.5">
                                  View Quote
                                  <ExternalLink className="h-2.5 w-2.5" />
                                </Link>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="py-6 text-center border border-dashed rounded-lg text-muted-foreground text-xs italic">
                          No quotations created yet for this lead.
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

              </div>
            )}

            {/* TAB 2: History & Logs */}
            {workspaceTab === "history" && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <Card className="border border-border/80 shadow-xs bg-card">
                  <CardHeader className="bg-muted/40 border-b py-3 px-4 flex flex-row items-center justify-between">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Clock className="h-4 w-4 text-primary" />
                      Activity Logs & Timeline History
                    </CardTitle>
                    <button
                      type="button"
                      onClick={() =>
                        fetchLogs({
                          logType: selectedLogType === "all" ? undefined : selectedLogType,
                          limit: 50,
                        })
                      }
                      disabled={logsLoading}
                      className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={cn("h-3 w-3", logsLoading && "animate-spin")} />
                      Refresh
                    </button>
                  </CardHeader>

                  <CardContent className="p-4 space-y-4">
                    {/* Log Filters */}
                    <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b">
                      {[
                        { label: "All Logs", value: "all" },
                        { label: "Notes", value: "note" },
                        { label: "Calls", value: "call" },
                        { label: "Follow-ups", value: "follow_up" },
                        { label: "Status Changes", value: "status_change" },
                        { label: "Commercial", value: "deal_value_change" },
                        { label: "Products", value: "product_change" },
                        { label: "System", value: "system" },
                      ].map((flt) => (
                        <button
                          key={flt.value}
                          type="button"
                          onClick={() => setSelectedLogType(flt.value)}
                          className={cn(
                            "px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer",
                            selectedLogType === flt.value
                              ? "bg-primary text-primary-foreground shadow-2xs"
                              : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                          )}
                        >
                          {flt.label}
                        </button>
                      ))}
                    </div>

                    {/* Timeline List */}
                    {logsLoading ? (
                      <div className="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground text-xs">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span>Loading timeline activity...</span>
                      </div>
                    ) : (() => {
                      const displayLogs = (timelineLogs && timelineLogs.length > 0) ? timelineLogs : (lead.logs || []);
                      if (displayLogs.length === 0) {
                        return (
                          <div className="py-10 text-center border border-dashed rounded-lg text-muted-foreground text-xs italic space-y-2">
                            <p>No activity logs found for this filter.</p>
                            {selectedLogType !== "all" && (
                              <button
                                type="button"
                                onClick={() => setSelectedLogType("all")}
                                className="text-primary hover:underline font-semibold text-xs cursor-pointer"
                              >
                                View all logs
                              </button>
                            )}
                          </div>
                        );
                      }

                      return (
                        <div className="space-y-4 relative before:absolute before:left-5 before:top-2 before:bottom-2 before:w-[2px] before:bg-border/60">
                          {displayLogs.map((item) => {
                            const typeLower = (item.logType || "").toLowerCase();
                            const isCall = typeLower.includes("call");
                            const isNote = typeLower.includes("note");
                            const isFollowUp = typeLower.includes("follow");
                            const isStatus = typeLower.includes("status");
                            const isProductOrDeal =
                              typeLower.includes("product") ||
                              typeLower.includes("deal") ||
                              typeLower.includes("value");

                            const meta = item.metadata && typeof item.metadata === "object" ? item.metadata : null;
                            const metaReason =
                              meta && typeof meta.reason === "string" && meta.reason.trim()
                                ? meta.reason.trim()
                                : null;
                            const metaNote =
                              meta && typeof meta.note === "string" && meta.note.trim()
                                ? meta.note.trim()
                                : null;

                            return (
                              <div
                                key={item.id}
                                className="flex gap-3.5 items-start relative animate-in fade-in slide-in-from-top-1 duration-150"
                              >
                                <div
                                  className={cn(
                                    "h-7 w-7 rounded-full border shrink-0 flex items-center justify-center bg-card shadow-xs z-10",
                                    isCall && "border-blue-500/30 text-blue-600 bg-blue-50/50 dark:bg-blue-950/30",
                                    isNote && "border-amber-500/30 text-amber-600 bg-amber-50/50 dark:bg-amber-950/30",
                                    isFollowUp && "border-purple-500/30 text-purple-600 bg-purple-50/50 dark:bg-purple-950/30",
                                    isStatus && "border-emerald-500/30 text-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30",
                                    isProductOrDeal && "border-indigo-500/30 text-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30",
                                    !isCall && !isNote && !isFollowUp && !isStatus && !isProductOrDeal && "border-primary/20 text-primary"
                                  )}
                                >
                                  {isCall ? (
                                    <Phone className="h-3 w-3" />
                                  ) : isNote ? (
                                    <MessageSquare className="h-3 w-3" />
                                  ) : isFollowUp ? (
                                    <Calendar className="h-3 w-3" />
                                  ) : isStatus ? (
                                    <UserCheck className="h-3 w-3" />
                                  ) : isProductOrDeal ? (
                                    <Coins className="h-3 w-3" />
                                  ) : (
                                    <Clock className="h-3 w-3" />
                                  )}
                                </div>

                                <div className="rounded-lg border bg-card p-3 shadow-xs flex-1 space-y-1.5">
                                  <div className="flex items-center justify-between text-[9px] font-bold">
                                    <span
                                      className={cn(
                                        "uppercase tracking-wider px-1.5 py-0.5 rounded text-[9px]",
                                        isCall && "bg-blue-500/10 text-blue-600 dark:text-blue-400",
                                        isNote && "bg-amber-500/10 text-amber-600 dark:text-amber-400",
                                        isFollowUp && "bg-purple-500/10 text-purple-600 dark:text-purple-400",
                                        isStatus && "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                                        isProductOrDeal && "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
                                        !isCall && !isNote && !isFollowUp && !isStatus && !isProductOrDeal && "bg-muted text-muted-foreground"
                                      )}
                                    >
                                      {item.logType || "AUDIT LOG"}
                                    </span>
                                    <span className="text-muted-foreground font-mono font-medium">
                                      {formatLeadDateTime(item.createdAt)}
                                    </span>
                                  </div>
                                  <p className="text-xs text-foreground leading-relaxed mt-0.5 font-medium whitespace-pre-line">
                                    {item.message}
                                  </p>

                                  {(metaReason || metaNote) && (
                                    <div className="pt-1.5 space-y-1.5 border-t border-border/50 text-xs">
                                      {metaReason && (
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide">
                                            Reason:
                                          </span>
                                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                                            {metaReason}
                                          </span>
                                        </div>
                                      )}
                                      {metaNote && (
                                        <div className="bg-muted/40 border border-border/60 rounded-md p-2 text-foreground font-normal leading-relaxed whitespace-pre-line text-xs">
                                          <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-0.5">
                                            Note:
                                          </span>
                                          {metaNote}
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {item.performedBy && (
                                    <div className="text-[10px] text-muted-foreground pt-0.5">
                                      Logged by: <strong className="text-foreground">{item.performedBy}</strong>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </CardContent>
                </Card>
              </div>
            )}

          </div>
        </div>

        {/* Edit Lead Profile Details Dialog */}
        <Dialog open={isEditingDetails} onOpenChange={setIsEditingDetails}>
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold flex items-center gap-2">
                <Edit2 className="h-4 w-4 text-primary" />
                Edit Lead Profile
              </DialogTitle>
              <DialogDescription className="text-xs">
                Update customer contact info, source, and estimated commercial value.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-2">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Customer Name *</label>
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="h-9 text-xs"
                  placeholder="Full customer name"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Phone Number *</label>
                  <Input
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="h-9 text-xs"
                    placeholder="10-digit mobile"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Email</label>
                  <Input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="h-9 text-xs"
                    placeholder="email@example.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Lead Source</label>
                  <Select value={editSourceId} onValueChange={setEditSourceId}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Select Source" />
                    </SelectTrigger>
                    <SelectContent>
                      {effectiveSources.map((s) => (
                        <SelectItem key={s.id} value={s.id} className="text-xs">
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Lead Status</label>
                  <Select value={editStatusId} onValueChange={setEditStatusId}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Select Status" />
                    </SelectTrigger>
                    <SelectContent>
                      {effectiveStatuses.map((st) => (
                        <SelectItem key={st.id} value={st.id} className="text-xs">
                          {st.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Estimated Deal Value (₹)</label>
                <Input
                  type="number"
                  value={editDealValue}
                  onChange={(e) => setEditDealValue(e.target.value)}
                  className="h-9 text-xs font-bold text-emerald-600 dark:text-emerald-400"
                  placeholder="Target amount in ₹"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Location Address</label>
                <Textarea
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  rows={2}
                  className="text-xs resize-none"
                  placeholder="Full address details..."
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Notes / Remarks</label>
                <Textarea
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  rows={2}
                  className="text-xs resize-none"
                  placeholder="Additional customer requirements or notes..."
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t">
              <Button variant="outline" size="sm" onClick={() => setIsEditingDetails(false)} className="h-9 text-xs">
                Cancel
              </Button>
              <Button size="sm" onClick={handleSaveDetails} disabled={isSavingDetails} className="h-9 text-xs font-bold gap-1">
                <Check className="h-3.5 w-3.5" />
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Deal Value & Offer Negotiator Modal */}
        <Dialog open={isAdjustingValue} onOpenChange={setIsAdjustingValue}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                Deal Value & Offer Negotiator
              </DialogTitle>
              <DialogDescription className="text-xs">
                Update customer budget, negotiate deal value, and apply discount offers for <strong className="text-foreground">{lead.customerName}</strong>.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              {/* Dynamic Comparison Card */}
              <div className="rounded-xl border bg-slate-50 dark:bg-slate-900/50 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-muted-foreground border-b pb-2">
                  <span>CATALOG BENCHMARK</span>
                  <span>ESTIMATED OFFER VALUE</span>
                </div>
                
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div>
                    <div className="text-[10px] text-muted-foreground font-semibold uppercase">Total Catalog MRP</div>
                    <div className="text-lg font-black text-foreground">
                      {totalCatalogMrp > 0 ? `₹ ${totalCatalogMrp.toLocaleString("en-IN")}` : "—"}
                    </div>
                  </div>

                  <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <TrendingDown className="h-4 w-4" />
                  </div>

                  <div className="text-right">
                    <div className="text-[10px] text-primary font-bold uppercase">Estimated Deal Target</div>
                    <div className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                      ₹ {Number(adjustTargetValue || 0).toLocaleString("en-IN")}
                    </div>
                    <div className="text-[9px] font-bold text-emerald-700 dark:text-emerald-400">
                      {(() => {
                        if (totalCatalogMrp <= 0) return "Custom deal target";
                        const num = Number(adjustTargetValue) || 0;
                        const diff = totalCatalogMrp - num;
                        const pct = (diff / totalCatalogMrp) * 100;
                        if (diff > 0) return `Savings: ₹${diff.toLocaleString("en-IN")} (${pct.toFixed(1)}% Off)`;
                        if (diff < 0) return `+₹${Math.abs(diff).toLocaleString("en-IN")} Above MRP`;
                        return "100% Full List Price";
                      })()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Synchronized Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground flex items-center gap-1">
                    <DollarSign className="h-3.5 w-3.5 text-emerald-600" /> Target Deal Value (₹) *
                  </label>
                  <Input
                    type="number"
                    value={adjustTargetValue}
                    onChange={(e) => handleTargetValueChange(e.target.value)}
                    placeholder="e.g. 24000"
                    className="font-bold text-sm h-9"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground flex items-center gap-1">
                    <Percent className="h-3.5 w-3.5 text-primary" /> Discount Percentage (%)
                  </label>
                  <Input
                    type="number"
                    step="0.1"
                    value={adjustDiscountPercent}
                    onChange={(e) => handleDiscountPercentChange(e.target.value)}
                    placeholder="e.g. 10"
                    className="font-bold text-sm h-9"
                  />
                </div>
              </div>

              {/* Quick Discount Presets */}
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">
                  Quick Discount Presets:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "Match MRP (0%)", pct: 0 },
                    { label: "5% Off", pct: 5 },
                    { label: "10% Off", pct: 10 },
                    { label: "15% Off", pct: 15 },
                    { label: "20% Off", pct: 20 },
                    { label: "25% Off", pct: 25 },
                  ].map((preset) => {
                    const isSelected = Math.abs(Number(adjustDiscountPercent) - preset.pct) < 0.1;
                    return (
                      <button
                        key={preset.pct}
                        type="button"
                        onClick={() => handleApplyPresetDiscount(preset.pct)}
                        className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer border ${
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary shadow-xs"
                            : "bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground border-border"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Negotiation Reason Tags */}
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">
                  Negotiation Context / Tag:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Customer Budget Request",
                    "Bulk Quantity Offer",
                    "Festive / Promo Discount",
                    "Competitor Price Match",
                    "Referral Special",
                    "Executive Discretion",
                  ].map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setAdjustReasonTag(reason)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer border ${
                        adjustReasonTag === reason
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                          : "bg-background hover:bg-muted text-muted-foreground border-border"
                      }`}
                    >
                      {reason}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Note */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">
                  Staff Negotiation Notes (Optional)
                </label>
                <Textarea
                  value={adjustCustomNote}
                  onChange={(e) => setAdjustCustomNote(e.target.value)}
                  placeholder="e.g. Customer stated maximum ceiling budget..."
                  rows={2}
                  className="text-xs resize-none"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t">
              <Button variant="outline" size="sm" onClick={() => setIsAdjustingValue(false)} className="h-9 text-xs">
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => handleSaveNegotiatedValue(false)}
                disabled={isSavingNegotiation}
                className="h-9 text-xs font-bold gap-1 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                Save Value
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

      </div>
    </AppShell>
  );
}
