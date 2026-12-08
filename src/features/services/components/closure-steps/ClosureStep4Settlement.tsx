import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CheckCircle2, AlertTriangle, CreditCard } from "lucide-react";

export interface ClosureStep4SettlementProps {
  isFullCoverage: boolean;
  isCashMode: boolean;
  customerPaidAmount: number;
  cashHandedOver: number;
  setCashHandedOver: (v: number) => void;
  officeVerifiedCash: number;
  setOfficeVerifiedCash: (v: number) => void;
  customerPaymentMode: string;
  useHandoverCash: boolean;
  onToggleHandoverCash: (checked: boolean) => void;
  useHandoverUpi: boolean;
  onToggleHandoverUpi: (checked: boolean) => void;
  handoverCashAmount: number;
  setHandoverCashAmount: (v: number) => void;
  handoverUpiAmount: number;
  setHandoverUpiAmount: (v: number) => void;
  technicianShortfall: number;
  officeShortfall: number;
  officeDiscrepancy: number;
  hasCashShortfall: boolean;
  shortfallReason: string;
  setShortfallReason: (v: string) => void;
  settlementRemarks: string;
  setSettlementRemarks: (v: string) => void;
  officeStaffName: string;
  setOfficeStaffName: (v: string) => void;
  finalOfficeNotes: string;
  setFinalOfficeNotes: (v: string) => void;
}

export function ClosureStep4Settlement({
  isFullCoverage,
  isCashMode,
  customerPaidAmount,
  cashHandedOver,
  setCashHandedOver,
  officeVerifiedCash,
  setOfficeVerifiedCash,
  customerPaymentMode,
  useHandoverCash,
  onToggleHandoverCash,
  useHandoverUpi,
  onToggleHandoverUpi,
  handoverCashAmount,
  setHandoverCashAmount,
  handoverUpiAmount,
  setHandoverUpiAmount,
  technicianShortfall,
  officeShortfall,
  officeDiscrepancy,
  hasCashShortfall,
  shortfallReason,
  setShortfallReason,
  settlementRemarks,
  setSettlementRemarks,
  officeStaffName,
  setOfficeStaffName,
  finalOfficeNotes,
  setFinalOfficeNotes,
}: ClosureStep4SettlementProps) {
  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Cash Reconciliation Card */}
      <div className="p-4 rounded-xl border bg-card space-y-4">
        <span className="font-bold text-xs text-foreground block">
          1. Technician Payment Handover to Office
        </span>

        {isFullCoverage ? (
          <div className="p-3.5 rounded-lg border border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 flex items-center gap-2.5 text-emerald-950 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="text-xs font-semibold">
              Zero cash collected on-site (100% AMC / Warranty waiver). Technician cash handover is reconciled at <strong>₹0.00</strong>.
            </span>
          </div>
        ) : isCashMode ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3 rounded-lg border bg-muted/20 items-start">
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  Customer Paid to Tech
                </span>
                <div className="font-bold text-sm text-foreground mt-0.5">
                  ₹{customerPaidAmount.toLocaleString("en-IN")}
                </div>
                <span className="text-[10px] text-muted-foreground">Mode: Physical Cash</span>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label className="text-[11px] font-bold text-foreground block">
                  Select Handover Mode (Cash / UPI) *
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-md border bg-background p-2 space-y-1.5">
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <Checkbox
                        checked={useHandoverCash}
                        onCheckedChange={(c) => onToggleHandoverCash(Boolean(c))}
                      />
                      <span>Cash (₹)</span>
                    </label>
                    <Input
                      type="number"
                      min={0}
                      disabled={!useHandoverCash}
                      value={useHandoverCash ? handoverCashAmount : 0}
                      onChange={(e) =>
                        setHandoverCashAmount(Math.max(0, Number(e.target.value)))
                      }
                      className="h-8 font-bold text-xs"
                    />
                  </div>

                  <div className="rounded-md border bg-background p-2 space-y-1.5">
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <Checkbox
                        checked={useHandoverUpi}
                        onCheckedChange={(c) => onToggleHandoverUpi(Boolean(c))}
                      />
                      <span>UPI (₹)</span>
                    </label>
                    <Input
                      type="number"
                      min={0}
                      disabled={!useHandoverUpi}
                      value={useHandoverUpi ? handoverUpiAmount : 0}
                      onChange={(e) =>
                        setHandoverUpiAmount(Math.max(0, Number(e.target.value)))
                      }
                      className="h-8 font-bold text-xs"
                    />
                  </div>
                </div>
                <div className="text-[10px] text-muted-foreground font-semibold">
                  Total Handed Over: ₹{cashHandedOver.toLocaleString("en-IN")}
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] font-bold text-foreground">
                  Office Verified Received (₹) *
                </Label>
                <Input
                  type="number"
                  min={0}
                  value={officeVerifiedCash}
                  onChange={(e) => setOfficeVerifiedCash(Math.max(0, Number(e.target.value)))}
                  className="h-8 font-bold text-xs bg-background"
                />
              </div>
            </div>

            {(cashHandedOver > customerPaidAmount || officeVerifiedCash > cashHandedOver) && (
              <div className="p-3 rounded-lg border border-destructive/60 bg-destructive/10 space-y-1">
                {cashHandedOver > customerPaidAmount && (
                  <div className="flex items-center gap-2 text-destructive font-bold text-xs">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Total handed over (₹{cashHandedOver.toLocaleString("en-IN")}) exceeds customer paid amount (₹
                    {customerPaidAmount.toLocaleString("en-IN")}).
                  </div>
                )}
                {officeVerifiedCash > cashHandedOver && (
                  <div className="flex items-center gap-2 text-destructive font-bold text-xs">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Office verified cash (₹{officeVerifiedCash.toLocaleString("en-IN")}) exceeds total handed over (₹
                    {cashHandedOver.toLocaleString("en-IN")}).
                  </div>
                )}
              </div>
            )}

            {/* Discrepancy Callouts */}
            {hasCashShortfall ? (
              <div className="p-4 rounded-lg border border-destructive/40 bg-destructive/5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-1">
                    {technicianShortfall > 0 && (
                      <div className="flex items-center gap-2 text-destructive font-bold text-xs">
                        <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
                        Technician Cash Shortfall: ₹{technicianShortfall.toLocaleString("en-IN")}
                      </div>
                    )}
                    {officeDiscrepancy > 0 && (
                      <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-xs">
                        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        Office Verification Difference: ₹{officeDiscrepancy.toLocaleString("en-IN")} less than handed over
                      </div>
                    )}
                    {officeShortfall > 0 && technicianShortfall === 0 && officeDiscrepancy === 0 && (
                      <div className="flex items-center gap-2 text-destructive font-bold text-xs">
                        <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
                        Total Office Cash Shortfall: ₹{officeShortfall.toLocaleString("en-IN")}
                      </div>
                    )}
                  </div>
                  <Badge variant="destructive" className="font-bold text-[10px] w-fit">
                    Pending Settlement
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold text-destructive">
                      Shortfall Reason Category *
                    </Label>
                    <Select value={shortfallReason} onValueChange={setShortfallReason}>
                      <SelectTrigger className="h-8 text-xs bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Emergency Fuel & Travel Advance">
                          Emergency Fuel & Travel Advance
                        </SelectItem>
                        <SelectItem value="Pending Next-Day Office Deposit">
                          Pending Next-Day Office Deposit
                        </SelectItem>
                        <SelectItem value="Cash Handover Discrepancy">
                          Cash Handover Discrepancy
                        </SelectItem>
                        <SelectItem value="Office Cash Counting Shortage">
                          Office Cash Counting Shortage
                        </SelectItem>
                        <SelectItem value="Staff Deductible IOU">Staff Deductible IOU</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold text-destructive">
                      Settlement Remarks *
                    </Label>
                    <Input
                      placeholder="e.g. Used ₹200 for emergency petrol, receipt to be submitted…"
                      value={settlementRemarks}
                      onChange={(e) => setSettlementRemarks(e.target.value)}
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                </div>

                <div className="text-[11px] text-muted-foreground space-y-0.5 pt-1">
                  <p>
                    • <strong>Customer Ledger Protection</strong>: Customer paid ₹{customerPaidAmount.toLocaleString("en-IN")}, so customer owes <strong>₹0</strong> for this payment.
                  </p>
                  <p>
                    • <strong>Technician Ledger</strong>: The ₹{technicianShortfall.toLocaleString("en-IN")} shortage is logged under technician settlement receivables.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-lg border border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Technician Handover is 100% Balanced (₹{cashHandedOver.toLocaleString("en-IN")} Verified & Deposited).
              </div>
            )}
          </div>
        ) : (
          <div className="p-3.5 rounded-lg border border-blue-200 bg-blue-50/50 dark:bg-blue-950/20 text-blue-900 dark:text-blue-300 space-y-1">
            <div className="flex items-center gap-2 font-bold text-xs">
              <CreditCard className="h-4 w-4 text-blue-600" />
              Direct Digital Payment ({customerPaymentMode})
            </div>
            <p className="text-[11px] text-muted-foreground">
              The customer paid directly to the company bank account / QR code.
              The field technician carried ₹0.00 cash, so physical cash handover is bypassed.
            </p>
          </div>
        )}
      </div>

      {/* Office Closure Audit Trail */}
      <div className="p-4 rounded-xl border bg-card space-y-3">
        <span className="font-bold text-xs text-foreground block">
          2. Office Verification & Closure Sign-Off
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Verified & Closed By *</Label>
            <Input
              value={officeStaffName}
              onChange={(e) => setOfficeStaffName(e.target.value)}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Verification Date & Time</Label>
            <Input
              disabled
              value={new Date().toLocaleString("en-IN")}
              className="h-8 text-xs bg-muted/30"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">Office Closure Remarks (Optional)</Label>
          <Textarea
            placeholder="Enter any additional office notes, warranty card stamp verification, or customer feedback remarks…"
            value={finalOfficeNotes}
            onChange={(e) => setFinalOfficeNotes(e.target.value)}
            rows={2}
            className="text-xs"
          />
        </div>
      </div>
    </div>
  );
}
