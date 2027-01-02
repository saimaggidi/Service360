import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  FileDown,
  FileSpreadsheet,
  IndianRupee,
  Loader2,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { apiClient, unwrapApiData } from "@/services/api/api-client";
import {
  chunkList,
  createHeaderGetter,
  csvEscape,
  parseCsvLines,
  triggerCsvDownload,
} from "@/lib/csv-utils";

const COMMIT_CHUNK_SIZE = 250;

export const PAYMENT_RECEIPTS_HEADERS = [
  "External Customer Key",
  "Sr No.",
  "Paid Date",
  "Card No.",
  "Customer Name",
  "Phone Number",
  "Receipt No.",
  "Paid Amount",
  "Pending Amount",
  "GST Amt.",
  "Pay Mode",
  "Cheque Details",
  "Comment",
] as const;

interface PaymentReceiptRowPayload {
  rowNum: number;
  externalCustomerRef: string | null;
  srNo: string | null;
  paidDate: string | null;
  cardNo: string | null;
  customerName: string | null;
  phone: string | null;
  receiptNo: string | null;
  paidAmount: string | null;
  pendingAmount: string | null;
  gstAmount: string | null;
  paymentMode: string | null;
  chequeDetails: string | null;
  comment: string | null;
}

interface PaymentReceiptImportError {
  rowNum: number;
  externalRef: string | null;
  customerName: string | null;
  receiptNo: string | null;
  reason: string;
}

interface PaymentReceiptsBulkImportResult {
  mode: "dry_run" | "commit";
  total: number;
  toInsert: number;
  toUpdate: number;
  inserted: number;
  updated: number;
  totalPaidSum: number;
  skipped: number;
  errors: PaymentReceiptImportError[];
}

export function downloadPaymentReceiptsTemplate(): void {
  const sample = [
    "EXT-0001",
    "1",
    "2025-08-12",
    "",
    "Ramesh Kumar",
    "9876543210",
    "3105",
    "1175.00",
    "",
    "0.00",
    "Cash",
    "",
    "Sample receipt",
  ];
  triggerCsvDownload(
    [
      PAYMENT_RECEIPTS_HEADERS.map(csvEscape).join(","),
      sample.map(csvEscape).join(","),
    ].join("\n"),
    "payment_receipts_import_template.csv",
  );
  toast.success("Payment Receipts CSV sample template downloaded!");
}

function parsePaymentReceiptsCsv(text: string): PaymentReceiptRowPayload[] {
  const lines = parseCsvLines(text);
  if (lines.length < 2) return [];
  const col = createHeaderGetter(lines[0]);
  const rows: PaymentReceiptRowPayload[] = [];

  for (let i = 1; i < lines.length; i++) {
    const r = lines[i];
    if (r.every((c) => !String(c || "").trim())) continue;
    rows.push({
      rowNum: i + 1,
      externalCustomerRef:
        col(r, "External Customer Key", "Servewell_Customer_Key", "Customer Key", "External Key") || null,
      srNo: col(r, "Sr No.", "Sr No") || null,
      paidDate: col(r, "Paid Date", "Payment Date", "Date") || null,
      cardNo: col(r, "Card No.", "Card No") || null,
      customerName: col(r, "Customer Name", "Customer Full Name", "Name") || null,
      phone: col(r, "Phone Number", "Phone", "Mobile") || null,
      receiptNo: col(r, "Receipt No.", "Receipt No", "Receipt Number") || null,
      paidAmount: col(r, "Paid Amount", "Amount Paid", "Amount") || null,
      pendingAmount: col(r, "Pending Amount", "Balance Amount", "Pending") || null,
      gstAmount: col(r, "GST Amt.", "GST Amt", "GST Amount") || null,
      paymentMode: col(r, "Pay Mode", "Payment Mode", "Mode") || null,
      chequeDetails: col(r, "Cheque Details", "Cheque No", "Reference") || null,
      comment: col(r, "Comment", "Notes", "Remark") || null,
    });
  }
  return rows;
}

interface PaymentReceiptsBulkImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: () => void;
}

export function PaymentReceiptsBulkImportDialog({
  open,
  onOpenChange,
  onImported,
}: PaymentReceiptsBulkImportDialogProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState("");
  const [parsedRows, setParsedRows] = useState<PaymentReceiptRowPayload[]>([]);
  const [dryRunResult, setDryRunResult] = useState<PaymentReceiptsBulkImportResult | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [progressText, setProgressText] = useState("");

  useEffect(() => {
    if (!open) {
      setFileName("");
      setParsedRows([]);
      setDryRunResult(null);
      setIsValidating(false);
      setIsImporting(false);
      setProgressText("");
    }
  }, [open]);

  const errorCount = dryRunResult?.errors?.length ?? 0;
  const readyCount = useMemo(
    () => (dryRunResult ? dryRunResult.toInsert + dryRunResult.toUpdate : 0),
    [dryRunResult],
  );

  const runDryRun = async (rows: PaymentReceiptRowPayload[]) => {
    if (!rows.length) return;
    setIsValidating(true);
    setDryRunResult(null);
    try {
      const chunks = chunkList(rows, 2000);
      let combined: PaymentReceiptsBulkImportResult = {
        mode: "dry_run",
        total: 0,
        toInsert: 0,
        toUpdate: 0,
        inserted: 0,
        updated: 0,
        totalPaidSum: 0,
        skipped: 0,
        errors: [],
      };
      for (let i = 0; i < chunks.length; i++) {
        setProgressText(
          chunks.length > 1 ? `Validating batch ${i + 1}/${chunks.length}...` : "Validating receipts...",
        );
        const raw = await apiClient.post<
          { data?: PaymentReceiptsBulkImportResult } | PaymentReceiptsBulkImportResult
        >("/api/payments/receipts/bulk-import", {
          mode: "dry_run",
          importSource: "servewell_migration",
          rows: chunks[i],
        });
        const data = unwrapApiData<PaymentReceiptsBulkImportResult>(raw);
        combined = {
          ...combined,
          total: combined.total + data.total,
          toInsert: combined.toInsert + data.toInsert,
          toUpdate: combined.toUpdate + data.toUpdate,
          totalPaidSum: Math.round((combined.totalPaidSum + data.totalPaidSum) * 100) / 100,
          skipped: combined.skipped + data.skipped,
          errors: [...combined.errors, ...data.errors],
        };
      }
      setDryRunResult(combined);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to validate payment receipts CSV.");
    } finally {
      setIsValidating(false);
      setProgressText("");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parsePaymentReceiptsCsv(String(reader.result || ""));
      if (!rows.length) {
        toast.error("No data rows found in CSV file.");
        return;
      }
      setParsedRows(rows);
      void runDryRun(rows);
    };
    reader.readAsText(file, "UTF-8");
    e.target.value = "";
  };

  const handleDownloadErrors = () => {
    if (!dryRunResult?.errors?.length) return;
    const header = ["Row", "Customer Key", "Receipt No.", "Customer Name", "Reason"];
    const lines = dryRunResult.errors.map((e) =>
      [e.rowNum, e.externalRef ?? "", e.receiptNo ?? "", e.customerName ?? "", e.reason]
        .map(csvEscape)
        .join(","),
    );
    triggerCsvDownload(
      [header.map(csvEscape).join(","), ...lines].join("\n"),
      "payment_receipts_import_errors.csv",
    );
  };

  const handleCommit = async () => {
    if (!parsedRows.length || readyCount <= 0) return;
    setIsImporting(true);
    let totalInserted = 0;
    let totalUpdated = 0;
    let totalErrors = 0;
    try {
      const chunks = chunkList(parsedRows, COMMIT_CHUNK_SIZE);
      for (let i = 0; i < chunks.length; i++) {
        setProgressText(`Importing batch ${i + 1} of ${chunks.length}...`);
        const raw = await apiClient.post<
          { data?: PaymentReceiptsBulkImportResult } | PaymentReceiptsBulkImportResult
        >("/api/payments/receipts/bulk-import", {
          mode: "commit",
          importSource: "servewell_migration",
          rows: chunks[i],
        });
        const data = unwrapApiData<PaymentReceiptsBulkImportResult>(raw);
        totalInserted += data.inserted;
        totalUpdated += data.updated;
        totalErrors += data.errors?.length ?? 0;
      }
      toast.success(
        `Payment receipts import complete: ${totalInserted} inserted, ${totalUpdated} updated${totalErrors ? `, ${totalErrors} skipped` : ""}.`,
      );
      onImported();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Payment receipts import failed.");
    } finally {
      setIsImporting(false);
      setProgressText("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[96vw] max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
        <div className="flex items-start justify-between gap-4 border-b px-6 py-4 bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-semibold">
                Import Payment Receipts CSV
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Imports historical payment receipts into Payments &amp; Customer Ledger as read-only archive inflows. Does not alter live Due Payments balances.
              </DialogDescription>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={downloadPaymentReceiptsTemplate}
            className="shrink-0 cursor-pointer mr-6"
          >
            <Download className="h-4 w-4 mr-1.5" />
            Download Sample Template
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border border-dashed bg-muted/20 px-4 py-4">
            <div className="flex items-center gap-3 min-w-0">
              <FileSpreadsheet className="h-8 w-8 text-primary/70 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">
                  {fileName || "Select a Payment Receipts CSV file"}
                </p>
                <p className="text-xs text-muted-foreground">
                  UTF-8 CSV · Idempotent upsert by Customer + Receipt No. + Paid Date + Paid Amount.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {parsedRows.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void runDryRun(parsedRows)}
                  disabled={isValidating || isImporting}
                  className="cursor-pointer"
                >
                  <RefreshCw className={cn("h-4 w-4 mr-1", isValidating && "animate-spin")} />
                  Re-validate
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={isValidating || isImporting}
                className="cursor-pointer"
              >
                <Upload className="h-4 w-4 mr-1.5" />
                {fileName ? "Change File" : "Choose CSV"}
              </Button>
            </div>
          </div>

          {isValidating && (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              {progressText || "Validating receipt rows..."}
            </div>
          )}

          {dryRunResult && !isValidating && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="rounded-xl border bg-card px-4 py-3">
                  <p className="text-xs text-muted-foreground">Total Rows</p>
                  <p className="text-xl font-bold mt-0.5">{dryRunResult.total}</p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20 px-4 py-3">
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">Valid (Insert)</p>
                  <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {dryRunResult.toInsert}
                  </p>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50/50 dark:bg-blue-950/20 px-4 py-3">
                  <p className="text-xs text-blue-700 dark:text-blue-400">Existing (Update)</p>
                  <p className="text-xl font-bold text-blue-700 dark:text-blue-400 mt-0.5">
                    {dryRunResult.toUpdate}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 px-4 py-3">
                  <p className="text-xs text-amber-700 dark:text-amber-400 flex items-center gap-0.5">
                    <IndianRupee className="h-3 w-3" /> Total Paid
                  </p>
                  <p className="text-base font-bold text-amber-700 dark:text-amber-400 mt-1 truncate">
                    ₹{dryRunResult.totalPaidSum.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50/50 dark:bg-rose-950/20 px-4 py-3">
                  <p className="text-xs text-rose-700 dark:text-rose-400">Errors (Blocked)</p>
                  <p className="text-xl font-bold text-rose-700 dark:text-rose-400 mt-0.5">
                    {errorCount}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50/60 dark:bg-sky-950/20 px-3.5 py-2.5 text-xs text-sky-900 dark:text-sky-200">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-sky-600" />
                <span>
                  Historical safety: Saved with <code className="font-mono">is_historical = true</code>. Outbound SMS/WhatsApp/Email receipts are disabled, and live Due Payments balances are never deducted.
                </span>
              </div>

              {errorCount > 0 && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/40 dark:bg-rose-950/10 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-rose-700 dark:text-rose-400">
                      <AlertCircle className="h-4 w-4" />
                      {errorCount} row(s) blocked during validation
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDownloadErrors}
                      className="cursor-pointer h-8 text-xs"
                    >
                      <FileDown className="h-3.5 w-3.5 mr-1" />
                      Download Error CSV
                    </Button>
                  </div>
                  <div className="max-h-40 overflow-y-auto text-xs divide-y">
                    {dryRunResult.errors.slice(0, 20).map((err, idx) => (
                      <div key={idx} className="py-1.5 flex items-center justify-between gap-4">
                        <span className="font-mono text-muted-foreground shrink-0">Row {err.rowNum}</span>
                        <span className="truncate flex-1">{err.customerName || err.receiptNo || "—"}</span>
                        <span className="text-rose-600 dark:text-rose-400 text-right">{err.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {errorCount === 0 && readyCount > 0 && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 dark:bg-emerald-950/20 px-3.5 py-2.5 text-sm text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  All {readyCount} receipt(s) passed validation and are ready to import.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t bg-muted/20 px-6 py-3.5">
          <div className="text-xs text-muted-foreground">
            {isImporting && progressText
              ? progressText
              : readyCount > 0
                ? `Ready to import ${readyCount} receipt(s)`
                : "Upload a CSV to preview"}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={isImporting}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => void handleCommit()}
              disabled={isImporting || isValidating || readyCount <= 0}
              className="cursor-pointer"
            >
              {isImporting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4 mr-1.5" />
                  Import {readyCount} Receipt(s)
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
