import type { StaffCashSubmissionItem } from "../services/staff.service";

export interface StaffFifoAllocationPreviewItem extends StaffCashSubmissionItem {
  appliedAmount: number;
  afterPending: number;
}

export function computeStaffFifoAllocations(
  items: StaffCashSubmissionItem[],
  submitTotal: number,
): StaffFifoAllocationPreviewItem[] {
  const pendingSorted = items
    .filter((item) => item.pendingAmount > 0)
    .sort((a, b) => a.closureTimestamp - b.closureTimestamp);

  let remaining = Math.max(0, submitTotal);
  return pendingSorted.map((item) => {
    const applied = Math.min(item.pendingAmount, remaining);
    remaining = Math.max(0, remaining - applied);
    const afterPending = Math.max(0, item.pendingAmount - applied);
    return {
      ...item,
      appliedAmount: applied,
      afterPending,
    };
  });
}
