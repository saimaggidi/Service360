import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CheckCircle2, AlertTriangle, Paperclip, Upload, X } from "lucide-react";
import type { ClosureCalculationOutput } from "../../utils/service-closure-calculations";

export interface ClosureStep3ManualBillProps {
  billType: "manual" | "system";
  setBillType: (t: "manual" | "system") => void;
  manualBillNo: string;
  setManualBillNo: (v: string) => void;
  manualBillDate: string;
  setManualBillDate: (v: string) => void;
  billFile: File | null;
  billFilePreview: string | null;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: () => void;
  isFullCoverage: boolean;
  billingSummary: ClosureCalculationOutput;
  customerPaidAmount: number;
  onCustomerPaidChange: (v: number) => void;
  customerPaymentMode:
    | "Cash"
    | "Direct Company UPI / QR"
    | "Card / POS"
    | "Bank Transfer";
  setCustomerPaymentMode: (
    mode: "Cash" | "Direct Company UPI / QR" | "Card / POS" | "Bank Transfer"
  ) => void;
  transactionRef: string;
  setTransactionRef: (v: string) => void;
  customerDueAmount: number;
  expectedClearanceDate: string;
  setExpectedClearanceDate: (v: string) => void;
  customerDueNotes: string;
  setCustomerDueNotes: (v: string) => void;
}

export function ClosureStep3ManualBill({
  billType,
  setBillType,
  manualBillNo,
  setManualBillNo,
  manualBillDate,
  setManualBillDate,
  billFile,
  billFilePreview,
  onFileChange,
  onRemoveFile,
  isFullCoverage,
  billingSummary,
  customerPaidAmount,
  onCustomerPaidChange,
  customerPaymentMode,
  setCustomerPaymentMode,
  transactionRef,
  setTransactionRef,
  customerDueAmount,
  expectedClearanceDate,
  setExpectedClearanceDate,
  customerDueNotes,
  setCustomerDueNotes,
}: ClosureStep3ManualBillProps) {
  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Manual Bill vs Digital Invoice Toggle */}
      <div className="p-4 rounded-xl border bg-card space-y-4">
        <div className="flex items-center justify-between pb-2 border-b">
          <span className="font-bold text-xs text-foreground">1. Bill Type Issued on Site</span>
          <div className="inline-flex rounded-lg border p-0.5 bg-muted">
            <button
              type="button"
              onClick={() => setBillType("manual")}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                billType === "manual"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Manual Paper Bill (Technician Book)
            </button>
            <button
              type="button"
              onClick={() => setBillType("system")}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                billType === "system"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Generate System Digital Invoice
            </button>
          </div>
        </div>

        {/* Manual Bill Number & Date Input */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">
              {billType === "manual" ? "Manual Bill / Receipt #" : "System Invoice Prefix"} *
            </Label>
            <Input
              value={manualBillNo}
              onChange={(e) => setManualBillNo(e.target.value)}
              placeholder={
                billType === "system"
                  ? "Auto-generated sequence (e.g. MB-10001)"
                  : "Enter paper receipt # or leave blank for next sequence (e.g. MB-10001)"
              }
              className="h-9 font-mono font-bold"
            />
            <p className="text-[10px] text-muted-foreground">
              {billType === "manual"
                ? "Enter physical receipt # from technician's bill book, or leave blank to auto-allocate sequence."
                : "The organization's transactional sequence will generate an invoice number."}
            </p>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-semibold">Bill Issue Date *</Label>
            <Input
              type="date"
              value={manualBillDate}
              onChange={(e) => setManualBillDate(e.target.value)}
              className="h-9"
            />
          </div>
        </div>

        {/* File Upload for Bill Scan */}
        <div className="space-y-2 border-t pt-3">
          <Label className="text-xs font-semibold flex items-center gap-1.5">
            <Paperclip className="h-3.5 w-3.5 text-primary" />
            Upload Photo / PDF Scan of Technician's Bill Receipt (Optional)
          </Label>
          <div className="flex items-center gap-3">
            <label className="border-2 border-dashed border-border/80 hover:border-primary/60 rounded-lg p-3 text-center cursor-pointer transition-colors flex-1 flex items-center justify-center gap-2">
              <Upload className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground font-medium">
                {billFile ? billFile.name : "Click to browse or drop bill scan (PNG, JPG, PDF)"}
              </span>
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={onFileChange}
                className="hidden"
              />
            </label>
            {billFile && (
              <Button
                size="icon"
                variant="ghost"
                onClick={onRemoveFile}
                className="h-9 w-9 text-destructive cursor-pointer"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          {billFilePreview && (
            <div className="p-2 border rounded-lg bg-muted/20 w-fit">
              <img
                src={billFilePreview}
                alt="Bill Preview"
                className="h-20 w-auto rounded object-contain border"
              />
            </div>
          )}
        </div>
      </div>

      {/* Customer Payment Collection on Site */}
      <div className="p-4 rounded-xl border bg-card space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-bold text-xs text-foreground block">
            2. Payment Collected from Customer on Site
          </span>
          {isFullCoverage && (
            <Badge className="bg-emerald-600 text-white font-bold text-[10px]">
              100% AMC / Warranty Covered (₹0 Bill)
            </Badge>
          )}
        </div>

        {isFullCoverage ? (
          <div className="p-3.5 rounded-lg border border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 flex items-center gap-2.5 text-emerald-950 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="text-xs font-semibold">
              This service is 100% covered under AMC / Warranty terms. The customer bill total is <strong>₹0.00</strong>. No customer payment or collection is required.
            </span>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Bill Grand Total</Label>
                <div className="text-base font-extrabold text-foreground">
                  ₹{billingSummary.grandTotal.toLocaleString("en-IN")}
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Amount Collected on Site (₹) *</Label>
                <Input
                  type="number"
                  min={0}
                  value={customerPaidAmount}
                  onChange={(e) => onCustomerPaidChange(Math.max(0, Number(e.target.value)))}
                  className="h-9 font-bold text-emerald-700 dark:text-emerald-400 text-sm"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Customer Payment Mode *</Label>
                <Select
                  value={customerPaymentMode}
                  onValueChange={(
                    val: "Cash" | "Direct Company UPI / QR" | "Card / POS" | "Bank Transfer"
                  ) => setCustomerPaymentMode(val)}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Cash">Cash (Collected by Technician)</SelectItem>
                    <SelectItem value="Direct Company UPI / QR">Direct Company UPI / QR Code</SelectItem>
                    <SelectItem value="Card / POS">Card / POS Terminal</SelectItem>
                    <SelectItem value="Bank Transfer">Bank Transfer / IMPS / NEFT</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {customerPaymentMode !== "Cash" && (
              <div className="space-y-1 pt-1">
                <Label className="text-xs font-semibold">Transaction Reference / UTR Number</Label>
                <Input
                  placeholder="e.g. UPI/20261123/9982481"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  className="h-8 font-mono text-xs"
                />
              </div>
            )}

            {/* Customer Due Alert Banner */}
            {customerDueAmount > 0 ? (
              <div className="p-3.5 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/20 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold text-xs">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    Outstanding Customer Due: ₹{customerDueAmount.toLocaleString("en-IN")}
                  </div>
                  <Badge
                    variant="outline"
                    className="text-amber-800 border-amber-400 bg-amber-100 font-bold text-[10px]"
                  >
                    Customer Balance
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold text-amber-900 dark:text-amber-300">
                      Expected Clearance Date *
                    </Label>
                    <Input
                      type="date"
                      value={expectedClearanceDate}
                      onChange={(e) => setExpectedClearanceDate(e.target.value)}
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold text-amber-900 dark:text-amber-300">
                      Due Notes / Promise to Pay
                    </Label>
                    <Input
                      placeholder="e.g. Will pay remaining balance on month-end…"
                      value={customerDueNotes}
                      onChange={(e) => setCustomerDueNotes(e.target.value)}
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-amber-800 dark:text-amber-400">
                  • This balance will be automatically tracked in Customer Due Payments.
                </p>
              </div>
            ) : (
              <div className="p-3 rounded-lg border border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Customer Bill is Paid in Full (₹0.00 Balance).
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
