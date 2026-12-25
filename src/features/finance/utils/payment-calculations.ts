export interface DueAllocationTarget {
  id: string;
  rawInvoiceId?: string;
  balanceDue: number;
}

export interface AllocationSummary {
  parsedTotalPaise: number;
  normalizedTotalAmount: number;
  totalAllocatedPaise: number;
  totalAllocated: number;
  unallocatedPaise: number;
  unallocatedAmount: number;
  isAllocationOverTotal: boolean;
  hasBlockedUnallocated: boolean;
  remainingDuePaise: number;
  requiresNextPromisedDate: boolean;
}

export interface InvoiceBalanceStatusResult {
  balance: number;
  balancePaise: number;
  isCleared: boolean;
  displayStatus: string;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value?: string | null): boolean {
  return Boolean(value && UUID_PATTERN.test(value.trim()));
}

export function toPaise(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100);
}

export function fromPaise(paise: number): number {
  return Math.round(paise) / 100;
}

export function getCanonicalInvoiceId(
  inv: Pick<DueAllocationTarget, "id" | "rawInvoiceId">,
): string {
  return inv.rawInvoiceId || inv.id;
}

/**
 * Allocate a collected lump-sum across selected pending invoices in FIFO order using integer paise.
 */
export function distributePaymentFIFO(
  totalAmount: number,
  invoices: DueAllocationTarget[],
  activeIds: string[],
): Record<string, number> {
  let remainingPaise = Math.max(0, toPaise(totalAmount));
  const result: Record<string, number> = {};

  for (const inv of invoices) {
    const id = getCanonicalInvoiceId(inv);
    if (!activeIds.includes(id) || remainingPaise <= 0) {
      result[id] = 0;
      continue;
    }

    const duePaise = Math.max(0, toPaise(inv.balanceDue));
    const allocPaise = Math.min(duePaise, remainingPaise);
    result[id] = fromPaise(allocPaise);
    remainingPaise -= allocPaise;
  }

  return result;
}

/**
 * Compute paise-exact allocation totals, advance credit flags, and remaining due balance.
 */
export function computeAllocationSummary(params: {
  mode: "single" | "consolidated";
  totalAmountInput: number;
  pendingInvoices: DueAllocationTarget[];
  selectedInvoiceId: string;
  allocations: Record<string, number>;
  allowUnallocatedAdvance: boolean;
}): AllocationSummary {
  const parsedTotalPaise = Math.max(0, toPaise(params.totalAmountInput));
  const totalAllocatedPaise =
    params.mode === "single"
      ? Math.max(0, toPaise(params.allocations[params.selectedInvoiceId] || 0))
      : Object.values(params.allocations).reduce(
          (sum, v) => sum + Math.max(0, toPaise(v || 0)),
          0,
        );

  const isAllocationOverTotal = totalAllocatedPaise > parsedTotalPaise;
  const unallocatedPaise = Math.max(0, parsedTotalPaise - totalAllocatedPaise);
  const hasBlockedUnallocated =
    unallocatedPaise > 0 && !params.allowUnallocatedAdvance;

  let remainingDuePaise = 0;
  if (params.mode === "single") {
    const match = params.pendingInvoices.find(
      (inv) => getCanonicalInvoiceId(inv) === params.selectedInvoiceId,
    );
    if (match) {
      const invBalancePaise = Math.max(0, toPaise(match.balanceDue));
      const allocPaise = Math.max(
        0,
        toPaise(params.allocations[params.selectedInvoiceId] || 0),
      );
      remainingDuePaise = Math.max(0, invBalancePaise - allocPaise);
    }
  } else {
    const totalDuePaise = params.pendingInvoices.reduce(
      (sum, inv) => sum + Math.max(0, toPaise(inv.balanceDue)),
      0,
    );
    remainingDuePaise = Math.max(0, totalDuePaise - totalAllocatedPaise);
  }

  return {
    parsedTotalPaise,
    normalizedTotalAmount: fromPaise(parsedTotalPaise),
    totalAllocatedPaise,
    totalAllocated: fromPaise(totalAllocatedPaise),
    unallocatedPaise,
    unallocatedAmount: fromPaise(unallocatedPaise),
    isAllocationOverTotal,
    hasBlockedUnallocated,
    remainingDuePaise,
    requiresNextPromisedDate: remainingDuePaise > 0,
  };
}

/**
 * Normalize outstanding invoice balance and customer-facing status badge label.
 * Derives cleared state from integer-paise balance rather than trusting stale raw statuses.
 */
export function computeInvoiceBalanceAndStatus(
  amount: number,
  paid: number,
  rawStatus: string,
  explicitBalanceDue?: number | null,
): InvoiceBalanceStatusResult {
  const balancePaise =
    explicitBalanceDue !== undefined &&
    explicitBalanceDue !== null &&
    Number.isFinite(explicitBalanceDue)
      ? Math.max(0, toPaise(explicitBalanceDue))
      : Math.max(0, toPaise(amount || 0) - toPaise(paid || 0));
  const balance = fromPaise(balancePaise);

  const normalizedStatus = rawStatus || "Pending";
  const isVoided =
    normalizedStatus === "Cancelled" || normalizedStatus === "Void";
  const isCleared = !isVoided && balancePaise <= 0;

  let displayStatus = normalizedStatus;
  if (isCleared) {
    displayStatus = "Received";
  } else if (normalizedStatus === "Overdue") {
    displayStatus = "Overdue";
  } else if (balancePaise > 0 && toPaise(paid || 0) > 0) {
    displayStatus = "Partially Paid";
  } else if (
    balancePaise > 0 &&
    (normalizedStatus === "Paid" || normalizedStatus === "Settled")
  ) {
    displayStatus = "Pending";
  }

  return { balance, balancePaise, isCleared, displayStatus };
}

export type PaymentsDatePreset =
  | "all"
  | "financial_year"
  | "today"
  | "this_week"
  | "this_month"
  | "last_month"
  | "custom";

function formatLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Resolve localized YYYY-MM-DD query bounds for a payments dashboard preset.
 */
export function resolveDatePresetBounds(
  preset: PaymentsDatePreset,
  customFrom?: string,
  customTo?: string,
  now: Date = new Date(),
): { fromDate?: string; toDate?: string } {
  const todayStr = formatLocalIsoDate(now);
  if (preset === "all") return {};
  if (preset === "financial_year") {
    const fyStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
    const start = new Date(fyStartYear, 3, 1);
    return { fromDate: formatLocalIsoDate(start), toDate: todayStr };
  }
  if (preset === "today") return { fromDate: todayStr, toDate: todayStr };
  if (preset === "this_week") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffToMonday = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - diffToMonday);
    return { fromDate: formatLocalIsoDate(start), toDate: todayStr };
  }
  if (preset === "this_month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { fromDate: formatLocalIsoDate(start), toDate: todayStr };
  }
  if (preset === "last_month") {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0);
    return {
      fromDate: formatLocalIsoDate(start),
      toDate: formatLocalIsoDate(end),
    };
  }
  return {
    fromDate: customFrom?.trim() || undefined,
    toDate: customTo?.trim() || undefined,
  };
}

/**
 * Format Indian Rupee amount with optional fractional paise precision.
 */
export function formatInrAmount(
  amount: number,
  includeDecimals = false,
): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const normalized = fromPaise(toPaise(safe));
  const absNormalized = Math.abs(normalized);
  const hasFraction = Math.abs(absNormalized % 1) > 0.001;
  const formatted = absNormalized.toLocaleString("en-IN", {
    minimumFractionDigits: includeDecimals || hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `${normalized < 0 ? "-" : ""}₹${formatted}`;
}

export interface CollectModalDueSource {
  partyId: string | null;
  partyKey: string;
  partyName: string;
  partyPhone: string | null;
  documentId: string;
  documentNumber: string;
  category: string;
  originalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  dueDate: number | null;
}

/**
 * Convert an OrgPendingDueItem customer_due row into CollectPaymentModal customer & invoice props.
 */
export function buildCollectModalTarget(item: CollectModalDueSource) {
  const dueDateIso =
    item.dueDate && item.dueDate > 0
      ? formatLocalIsoDate(
          new Date(item.dueDate < 1e10 ? item.dueDate * 1000 : item.dueDate),
        )
      : undefined;

  return {
    customer: {
      id: item.partyId,
      ledgerKey: item.partyKey,
      name: item.partyName,
      phone: item.partyPhone,
    },
    preselectedInvoiceId: item.documentId,
    invoices: [
      {
        id: item.documentNumber,
        rawInvoiceId: item.documentId,
        invoiceNumber: item.documentNumber,
        invoiceCategory: item.category,
        amount: item.originalAmount,
        paid: item.paidAmount,
        balanceDue: item.outstandingAmount,
        dueDate: dueDateIso,
      },
    ],
  };
}
