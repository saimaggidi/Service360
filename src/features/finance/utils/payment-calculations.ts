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

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

export function getCanonicalInvoiceId(inv: Pick<DueAllocationTarget, 'id' | 'rawInvoiceId'>): string {
  return inv.rawInvoiceId || inv.id;
}

/**
 * Allocate a collected lump-sum across selected pending invoices in FIFO order using integer paise.
 */
export function distributePaymentFIFO(
  totalAmount: number,
  invoices: DueAllocationTarget[],
  activeIds: string[]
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
  mode: 'single' | 'consolidated';
  totalAmountInput: number;
  pendingInvoices: DueAllocationTarget[];
  selectedInvoiceId: string;
  allocations: Record<string, number>;
  allowUnallocatedAdvance: boolean;
}): AllocationSummary {
  const parsedTotalPaise = Math.max(0, toPaise(params.totalAmountInput));
  const totalAllocatedPaise = Object.values(params.allocations).reduce(
    (sum, v) => sum + Math.max(0, toPaise(v || 0)),
    0
  );

  const isAllocationOverTotal = totalAllocatedPaise > parsedTotalPaise;
  const unallocatedPaise = Math.max(0, parsedTotalPaise - totalAllocatedPaise);
  const hasBlockedUnallocated = unallocatedPaise > 0 && !params.allowUnallocatedAdvance;

  let remainingDuePaise = 0;
  if (params.mode === 'single') {
    const match = params.pendingInvoices.find(
      (inv) => getCanonicalInvoiceId(inv) === params.selectedInvoiceId
    );
    if (match) {
      const invBalancePaise = Math.max(0, toPaise(match.balanceDue));
      const allocPaise = Math.max(0, toPaise(params.allocations[params.selectedInvoiceId] || 0));
      remainingDuePaise = Math.max(0, invBalancePaise - allocPaise);
    }
  } else {
    const totalDuePaise = params.pendingInvoices.reduce(
      (sum, inv) => sum + Math.max(0, toPaise(inv.balanceDue)),
      0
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
  explicitBalanceDue?: number | null
): InvoiceBalanceStatusResult {
  const balancePaise =
    explicitBalanceDue !== undefined && explicitBalanceDue !== null && Number.isFinite(explicitBalanceDue)
      ? Math.max(0, toPaise(explicitBalanceDue))
      : Math.max(0, toPaise(amount || 0) - toPaise(paid || 0));
  const balance = fromPaise(balancePaise);

  const normalizedStatus = rawStatus || 'Pending';
  const isVoided = normalizedStatus === 'Cancelled' || normalizedStatus === 'Void';
  const isCleared = !isVoided && balancePaise <= 0;

  let displayStatus = normalizedStatus;
  if (isCleared) {
    displayStatus = 'Received';
  } else if (normalizedStatus === 'Overdue') {
    displayStatus = 'Overdue';
  } else if (balancePaise > 0 && toPaise(paid || 0) > 0) {
    displayStatus = 'Partially Paid';
  } else if (balancePaise > 0 && (normalizedStatus === 'Paid' || normalizedStatus === 'Settled')) {
    displayStatus = 'Pending';
  }

  return { balance, balancePaise, isCleared, displayStatus };
}
