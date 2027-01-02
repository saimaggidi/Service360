import type {
  WorkQueueFilters,
  WorkQueueItemDto,
  WorkQueueTab,
  WorkQueueViewMode,
} from "@/types/service-work-queue.types";

export const DEFAULT_WORK_QUEUE_FILTERS: WorkQueueFilters = {
  search: "",
  priority: [],
  technicianId: [],
  serviceType: [],
  productCategoryId: [],
  warrantyType: [],
  customerKind: "all",
  datePreset: "all",
  fromDate: "",
  toDate: "",
  area: "",
  dueWindow: "all",
  overdueAgeBucket: "all",
  paymentSubStatus: "all",
  paymentMode: "all",
  settlementDelayOverLimit: false,
  settledFrom: "",
  settledTo: "",
  receivedBy: "",
  cancelReason: "",
  cancelledBy: "",
};

export interface WorkQueueTabMeta {
  key: WorkQueueTab;
  label: string;
  description: string;
  allowedViews: WorkQueueViewMode[];
}

export const WORK_QUEUE_TABS: WorkQueueTabMeta[] = [
  {
    key: "all",
    label: "All",
    description: "Every service call",
    allowedViews: ["list", "cards", "tech"],
  },
  {
    key: "assigned",
    label: "Assigned",
    description: "On-time assigned calls",
    allowedViews: ["list", "cards", "tech"],
  },
  {
    key: "pending_list",
    label: "Pending List",
    description: "Crossed scheduled date & time or unassigned",
    allowedViews: ["list", "cards", "tech"],
  },
  {
    key: "pending_payment",
    label: "Pending Approval",
    description: "Completed by technician, awaiting office verification & settlement",
    allowedViews: ["list", "cards", "tech"],
  },
  {
    key: "work_complete",
    label: "Work Complete",
    description: "Settled & closed",
    allowedViews: ["list", "cards", "tech"],
  },
  {
    key: "cancelled",
    label: "Cancelled",
    description: "Cancelled requests",
    allowedViews: ["list", "cards", "tech"],
  },
];

export function getAllowedViewsForTab(tab: WorkQueueTab): WorkQueueViewMode[] {
  return WORK_QUEUE_TABS.find((t) => t.key === tab)?.allowedViews ?? ["list"];
}

/**
 * Keeps common filters and resets tab-specific filters that do not apply to `nextTab`.
 */
export function sanitizeFiltersForTab(
  filters: WorkQueueFilters,
  nextTab: WorkQueueTab,
): WorkQueueFilters {
  return {
    ...filters,
    dueWindow: nextTab === "assigned" ? filters.dueWindow : "all",
    overdueAgeBucket: nextTab === "pending_list" ? filters.overdueAgeBucket : "all",
    paymentSubStatus:
      nextTab === "pending_payment" ? filters.paymentSubStatus : "all",
    paymentMode: nextTab === "pending_payment" ? filters.paymentMode : "all",
    settlementDelayOverLimit:
      nextTab === "pending_payment" ? filters.settlementDelayOverLimit : false,
    settledFrom: nextTab === "work_complete" ? filters.settledFrom : "",
    settledTo: nextTab === "work_complete" ? filters.settledTo : "",
    receivedBy: nextTab === "work_complete" ? filters.receivedBy : "",
    cancelReason: nextTab === "cancelled" ? filters.cancelReason : "",
    cancelledBy: nextTab === "cancelled" ? filters.cancelledBy : "",
  };
}

export interface ActiveFilterChip {
  key: string;
  label: string;
  onRemove: (prev: WorkQueueFilters) => WorkQueueFilters;
}

export function buildActiveFilterChips(filters: WorkQueueFilters): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  if (filters.search.trim()) {
    chips.push({
      key: "search",
      label: `Search: ${filters.search.trim()}`,
      onRemove: (p) => ({ ...p, search: "" }),
    });
  }
  if (filters.priority.length > 0) {
    chips.push({
      key: "priority",
      label: `Priority: ${filters.priority.join(", ")}`,
      onRemove: (p) => ({ ...p, priority: [] }),
    });
  }
  if (filters.technicianId.length > 0) {
    chips.push({
      key: "technicianId",
      label: `Technician (${filters.technicianId.length})`,
      onRemove: (p) => ({ ...p, technicianId: [] }),
    });
  }
  if (filters.serviceType.length > 0) {
    chips.push({
      key: "serviceType",
      label: `Service: ${filters.serviceType.join(", ")}`,
      onRemove: (p) => ({ ...p, serviceType: [] }),
    });
  }
  if (filters.productCategoryId.length > 0) {
    chips.push({
      key: "productCategoryId",
      label: `Product Category (${filters.productCategoryId.length})`,
      onRemove: (p) => ({ ...p, productCategoryId: [] }),
    });
  }
  if (filters.warrantyType.length > 0) {
    chips.push({
      key: "warrantyType",
      label: `Warranty: ${filters.warrantyType.join(", ")}`,
      onRemove: (p) => ({ ...p, warrantyType: [] }),
    });
  }
  if (filters.customerKind !== "all") {
    chips.push({
      key: "customerKind",
      label: filters.customerKind === "guest" ? "Customer: Guest" : "Customer: Existing",
      onRemove: (p) => ({ ...p, customerKind: "all" }),
    });
  }
  if (filters.datePreset !== "all") {
    chips.push({
      key: "datePreset",
      label:
        filters.datePreset === "custom"
          ? `Dates: ${filters.fromDate || "…"} → ${filters.toDate || "…"}`
          : `Date: ${filters.datePreset.replace(/_/g, " ")}`,
      onRemove: (p) => ({ ...p, datePreset: "all", fromDate: "", toDate: "" }),
    });
  }
  if (filters.area.trim()) {
    chips.push({
      key: "area",
      label: `Area: ${filters.area.trim()}`,
      onRemove: (p) => ({ ...p, area: "" }),
    });
  }
  if (filters.dueWindow !== "all") {
    chips.push({
      key: "dueWindow",
      label: `Due: ${filters.dueWindow.replace(/_/g, " ")}`,
      onRemove: (p) => ({ ...p, dueWindow: "all" }),
    });
  }
  if (filters.overdueAgeBucket !== "all") {
    chips.push({
      key: "overdueAgeBucket",
      label: `Overdue: ${filters.overdueAgeBucket.replace(/_/g, " ")}`,
      onRemove: (p) => ({ ...p, overdueAgeBucket: "all" }),
    });
  }
  if (filters.paymentSubStatus !== "all") {
    chips.push({
      key: "paymentSubStatus",
      label:
        filters.paymentSubStatus === "with_technician"
          ? "With Technician"
          : "Customer Unpaid",
      onRemove: (p) => ({ ...p, paymentSubStatus: "all" }),
    });
  }
  if (filters.paymentMode !== "all") {
    chips.push({
      key: "paymentMode",
      label: `Mode: ${filters.paymentMode}`,
      onRemove: (p) => ({ ...p, paymentMode: "all" }),
    });
  }
  if (filters.settlementDelayOverLimit) {
    chips.push({
      key: "settlementDelayOverLimit",
      label: "Settlement Delay > 2d",
      onRemove: (p) => ({ ...p, settlementDelayOverLimit: false }),
    });
  }
  if (filters.receivedBy.trim()) {
    chips.push({
      key: "receivedBy",
      label: `Received by: ${filters.receivedBy}`,
      onRemove: (p) => ({ ...p, receivedBy: "" }),
    });
  }
  if (filters.cancelReason.trim()) {
    chips.push({
      key: "cancelReason",
      label: `Reason: ${filters.cancelReason}`,
      onRemove: (p) => ({ ...p, cancelReason: "" }),
    });
  }
  if (filters.cancelledBy.trim()) {
    chips.push({
      key: "cancelledBy",
      label: `Cancelled by: ${filters.cancelledBy}`,
      onRemove: (p) => ({ ...p, cancelledBy: "" }),
    });
  }

  return chips;
}

export function canSettleOrReopenRole(roleName: string | undefined): boolean {
  const r = (roleName ?? "").toLowerCase();
  if (!r) return true;
  return (
    r.includes("admin") ||
    r.includes("owner") ||
    r.includes("account") ||
    r.includes("finance") ||
    r.includes("manager")
  );
}

export function exportWorkQueueCsv(items: WorkQueueItemDto[], tab: WorkQueueTab): void {
  const headers = [
    "SR#",
    "Customer",
    "Phone",
    "Service Type",
    "Equipment",
    "Warranty Type",
    "Scheduled Date",
    "Slot",
    "Status",
    "Payment Status",
    "Overdue",
    "Priority",
    "Technician",
    "Amount Due",
    "Amount Collected",
  ];
  const esc = (v: string | number | null | undefined) =>
    `"${String(v ?? "").replace(/"/g, '""')}"`;

  const lines = [
    headers.map(esc).join(","),
    ...items.map((i) =>
      [
        i.srNumber,
        i.customerName,
        i.customerPhone,
        i.serviceCategory,
        i.equipment,
        i.warrantyType,
        i.scheduledDate,
        i.scheduledSlot,
        i.workStatus,
        i.paymentStatus,
        i.overdueLabel ?? (i.dueToday ? "Due today" : "On time"),
        i.priority,
        i.technicianName ?? "Unassigned",
        i.amountDue,
        i.amountCollected,
      ]
        .map(esc)
        .join(","),
    ),
  ];

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `service-calls-${tab}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
