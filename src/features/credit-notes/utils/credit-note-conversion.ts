import type { CreditNoteRecord } from "../../../types/credit-note.types.ts";

const toPaise = (amount: number | undefined | null): number =>
  Math.round((Number(amount) || 0) * 100);

const fromPaise = (paise: number): number => Math.round(paise) / 100;

export interface CreditNoteConversionPreview {
  grandTotal: number;
  appliedCredit: number;
  remainingBeforeCollection: number;
  requestedCollectAmount: number;
  collectedNow: number;
  excessAmount: number;
  totalSettledOnInvoice: number;
  finalBalanceDue: number;
  requiresDueDate: boolean;
  isOverCollecting: boolean;
}

/**
 * Calculates live credit application, additional payment collected, and remaining due
 * in integer paise when converting a Credit Note into a Tax Invoice.
 */
export function computeConversionPreview(
  creditNote: Pick<CreditNoteRecord, "status" | "grandTotal" | "creditAmount" | "remainingCredit">,
  additionalCollectAmount: number
): CreditNoteConversionPreview {
  const grandTotalPaise = Math.max(0, toPaise(creditNote.grandTotal));
  const availableCreditPaise =
    creditNote.status === "Draft"
      ? Math.max(0, toPaise(creditNote.creditAmount))
      : Math.max(0, toPaise(creditNote.remainingCredit));

  const appliedCreditPaise = Math.min(grandTotalPaise, availableCreditPaise);
  const remainingBeforeCollectionPaise = Math.max(0, grandTotalPaise - appliedCreditPaise);

  const safeRawAdditionalPaise = Math.max(0, toPaise(additionalCollectAmount));
  const isOverCollecting = safeRawAdditionalPaise > remainingBeforeCollectionPaise;
  const clampedAdditionalPaise = Math.min(safeRawAdditionalPaise, remainingBeforeCollectionPaise);
  const excessPaise = Math.max(0, safeRawAdditionalPaise - remainingBeforeCollectionPaise);

  const totalSettledOnInvoicePaise = appliedCreditPaise + clampedAdditionalPaise;
  const finalBalanceDuePaise = Math.max(0, grandTotalPaise - totalSettledOnInvoicePaise);

  return {
    grandTotal: fromPaise(grandTotalPaise),
    appliedCredit: fromPaise(appliedCreditPaise),
    remainingBeforeCollection: fromPaise(remainingBeforeCollectionPaise),
    requestedCollectAmount: fromPaise(safeRawAdditionalPaise),
    collectedNow: fromPaise(clampedAdditionalPaise),
    excessAmount: fromPaise(excessPaise),
    totalSettledOnInvoice: fromPaise(totalSettledOnInvoicePaise),
    finalBalanceDue: fromPaise(finalBalanceDuePaise),
    requiresDueDate: finalBalanceDuePaise > 0,
    isOverCollecting,
  };
}
