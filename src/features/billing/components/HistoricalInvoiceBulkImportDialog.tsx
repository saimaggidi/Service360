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
  createHeaderGetter,
  csvEscape,
  parseCsvLines,
  triggerCsvDownload,
} from "@/lib/csv-utils";

const COMMIT_CHUNK_SIZE = 500;

export const HISTORICAL_INVOICE_HEADERS = [
  "External Customer Key",
  "Sr No.",
  "Company Name",
  "Invoice No.",
  "Invoice Date",
  "Customer Name",
  "Phone Number",
  "GSTIN",
  "Product",
  "HSN/SAC",
  "Proposed Rate",
  "Discount",
  "Rate",
  "Qty",
  "Total",
  "GST(%)",
  "GST Amount",
  "NET Total",
] as const;

interface HistoricalInvoiceRowPayload {
  rowNum: number;
  externalCustomerRef: string | null;
  invoiceNo: string | null;
  invoiceDate: string | null;
  customerName: string | null;
  phone: string | null;
  gstin: string | null;
  companyName: string | null;
  productName: string | null;
  hsn: string | null;
  proposedRate: string | null;
  rate: string | null;
  qty: string | null;
  total: string | null;
  discount: string | null;
  gstRate: string | null;
  taxAmount: string | null;
  netTotal: string | null;
}

interface HistoricalInvoiceError {
  rowNum: number;
  invoiceNo: string | null;
  customerName: string | null;
  reason: string;
}

interface HistoricalInvoiceBulkImportResult {
  mode: "dry_run" | "commit";
  totalLineItems: number;
  groupedInvoices: number;
  toInsert: number;
  toUpdate: number;
  inserted: number;
  updated: number;
  totalNetSum: number;
  skipped: number;
  errors: HistoricalInvoiceError[];
}

export function downloadHistoricalInvoiceTemplate(): void {
  const sample = [
    "EXT-0001",
    "1",
    "Servewell",
    "INV-2025-001",
    "2025-05-10",
    "Ramesh Kumar",
    "9876543210",
    "",
    "RO Purifier Pro",
    "842121",
    "15000",
    "500",
    "14500",
    "1",
    "14500",
    "18",
    "2610",
    "17110",
  ];
  triggerCsvDownload(
    [HISTORICAL_INVOICE_HEADERS.map(csvEscape).join(","), sample.map(csvEscape).join(",")].join("\n"),
    "historical_invoices_import_template.csv",
  );
  toast.success("Historical Invoices CSV sample template downloaded!");
}

function parseHistoricalInvoiceCsv(text: string): HistoricalInvoiceRowPayload[] {
  const lines = parseCsvLines(text);
  if (lines.length < 2) return [];
  const col = createHeaderGetter(lines[0]);
  const rows: HistoricalInvoiceRowPayload[] = [];

  for (let i = 1; i < lines.length; i++) {
    const r = lines[i];
    if (r.every((c) => !String(c || "").trim())) continue;

    rows.push({
      rowNum: i + 1,
      externalCustomerRef:
        col(r, "external customer key", "servewell_customer_key", "customer key", "external ref") || null,
      invoiceNo: col(r, "invoice no.", "invoice no", "invoice number") || null,
      invoiceDate: col(r, "invoice date", "bill date", "date") || null,
      customerName: col(r, "customer name", "customer full name", "name") || null,
      phone: col(r, "phone number", "phone", "mobile") || null,
      gstin: col(r, "gstin", "gst number") || null,
      companyName: col(r, "company name") || null,
      productName: col(r, "product", "product name", "item") || null,
      hsn: col(r, "hsn/sac", "hsn", "sac") || null,
      proposedRate: col(r, "proposed rate") || null,
      rate: col(r, "rate", "unit price", "price") || null,
      qty: col(r, "qty", "quantity") || null,
      total: col(r, "total", "subtotal", "taxable amount") || null,
      discount: col(r, "discount", "discount amount") || null,
      gstRate: col(r, "gst(%)", "gst %", "gst rate", "tax %") || null,
      taxAmount: col(r, "gst amount", "tax amount", "gst") || null,
      netTotal: col(r, "net total", "grand total", "invoice total") || null,
    });
  }
  return rows;
}

function chunkGroupedByInvoice(
  rows: HistoricalInvoiceRowPayload[],
  maxChunkRows: number,
): HistoricalInvoiceRowPayload[][] {
  const buckets = new Map<string, HistoricalInvoiceRowPayload[]>();
  for (const r of rows) {
    const key = `${(r.invoiceNo || "").trim().toLowerCase()}::${(r.invoiceDate || "").trim()}`;
    const list = buckets.get(key);
    if (list) list.push(r);
    else buckets.set(key, [r]);
  }
  const chunks: HistoricalInvoiceRowPayload[][] = [];
  let current: HistoricalInvoiceRowPayload[] = [];
  for (const group of buckets.values()) {
    if (current.length > 0 && current.length + group.length > maxChunkRows) {
      chunks.push(current);
      current = [];
    }
    current.push(...group);
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

interface HistoricalInvoiceBulkImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: () => void;
}

export function HistoricalInvoiceBulkImportDialog({
  open,
  onOpenChange,
  onImported,
}: HistoricalInvoiceBulkImportDialogProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState("");
  const [parsedRows, setParsedRows] = useState<HistoricalInvoiceRowPayload[]>([]);
  const [dryRunResult, setDryRunResult] = useState<HistoricalInvoiceBulkImportResult | null>(null);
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

  const runDryRun = async (rows: HistoricalInvoiceRowPayload[]) => {
    if (!rows.length) return;
    setIsValidating(true);
    setDryRunResult(null);
    try {
      const chunks = chunkGroupedByInvoice(rows, 5000);
      let combined: HistoricalInvoiceBulkImportResult = {
        mode: "dry_run",
        totalLineItems: 0,
        groupedInvoices: 0,
        toInsert: 0,
        toUpdate: 0,
        inserted: 0,
        updated: 0,
        totalNetSum: 0,
        skipped: 0,
        errors: [],
      };
      for (let i = 0; i < chunks.length; i++) {
        setProgressText(chunks.length > 1 ? `Validating batch ${i + 1}/${chunks.length}...` : "Grouping & validating invoices...");
        const raw = await apiClient.post<
          { data?: HistoricalInvoiceBulkImportResult } | HistoricalInvoiceBulkImportResult
        >("/api/invoices/bulk-import", {
          mode: "dry_run",
          rows: chunks[i],
        });
        const data = unwrapApiData<HistoricalInvoiceBulkImportResult>(raw);
        combined = {
          ...combined,
          totalLineItems: combined.totalLineItems + data.totalLineItems,
          groupedInvoices: combined.groupedInvoices + data.groupedInvoices,
          toInsert: combined.toInsert + data.toInsert,
          toUpdate: combined.toUpdate + data.toUpdate,
          totalNetSum: Math.round((combined.totalNetSum + data.totalNetSum) * 100) / 100,
          skipped: combined.skipped + data.skipped,
          errors: [...combined.errors, ...data.errors],
        };
      }
      setDryRunResult(combined);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to validate historical invoices CSV.");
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
      const text = String(reader.result || "");
      const rows = parseHistoricalInvoiceCsv(text);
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
    const header = ["Row", "Invoice No.", "Customer Name", "Reason"];
    const lines = dryRunResult.errors.map((e) =>
      [e.rowNum, e.invoiceNo ?? "", e.customerName ?? "", e.reason].map(csvEscape).join(","),
    );
    triggerCsvDownload(
      [header.map(csvEscape).join(","), ...lines].join("\n"),
      "historical_invoices_import_errors.csv",
    );
  };

  const handleCommit = async () => {
    if (!parsedRows.length || readyCount <= 0) return;
    setIsImporting(true);
    let totalInserted = 0;
    let totalUpdated = 0;
    let totalErrors = 0;
    try {
      const chunks = chunkGroupedByInvoice(parsedRows, COMMIT_CHUNK_SIZE);
      for (let i = 0; i < chunks.length; i++) {
        setProgressText(`Importing batch ${i + 1} of ${chunks.length}...`);
        const raw = await apiClient.post<
          { data?: HistoricalInvoiceBulkImportResult } | HistoricalInvoiceBulkImportResult
        >("/api/invoices/bulk-import", {
          mode: "commit",
          rows: chunks[i],
        });
        const data = unwrapApiData<HistoricalInvoiceBulkImportResult>(raw);
        totalInserted += data.inserted;
        totalUpdated += data.updated;
        totalErrors += data.errors?.length ?? 0;
      }
      toast.success(
        `Historical invoices import complete: ${totalInserted} inserted, ${totalUpdated} updated${totalErrors ? `, ${totalErrors} skipped` : ""}.`,
      );
      onImported();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Historical invoices import failed.");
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
                Import Historical Invoices CSV
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Groups line items by Invoice No. + Invoice Date as archive records. Zero stock deduction &amp; never overwrites Due Payments.
              </DialogDescription>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={downloadHistoricalInvoiceTemplate}
            className="shrink-0 cursor-pointer"
          >
            <Download className="h-4 w-4 mr-1.5" />
            Sample Template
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
                  {fileName || "Select a Historical Invoices CSV file"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Supports generic headers &amp; Servewell CSV exports (UTF-8, safe re-upload).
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
              {progressText || "Grouping and validating invoice lines..."}
            </div>
          )}

          {dryRunResult && !isValidating && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="rounded-xl border bg-card px-4 py-3">
                  <p className="text-xs text-muted-foreground">Line Items</p>
                  <p className="text-xl font-bold mt-0.5">{dryRunResult.totalLineItems}</p>
                </div>
                <div className="rounded-xl border bg-card px-4 py-3">
                  <p className="text-xs text-muted-foreground">Invoices</p>
                  <p className="text-xl font-bold mt-0.5">{dryRunResult.groupedInvoices}</p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20 px-4 py-3">
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">New (Insert)</p>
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
                    <IndianRupee className="h-3 w-3" /> Net Total
                  </p>
                  <p className="text-base font-bold text-amber-700 dark:text-amber-400 mt-1 truncate">
                    ₹{dryRunResult.totalNetSum.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50/60 dark:bg-sky-950/20 px-3.5 py-2.5 text-xs text-sky-900 dark:text-sky-200">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-sky-600" />
                <span>
                  Archive safety: Imported with is_historical = true and original Invoice Date preserved. Current stock and Opening Dues remain untouched.
                </span>
              </div>

              {errorCount > 0 && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/40 dark:bg-rose-950/10 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-rose-700 dark:text-rose-400">
                      <AlertCircle className="h-4 w-4" />
                      {errorCount} row(s) skipped during validation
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
                        <span className="truncate flex-1">{err.invoiceNo || err.customerName || "—"}</span>
                        <span className="text-rose-600 dark:text-rose-400 text-right">{err.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {errorCount === 0 && readyCount > 0 && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 dark:bg-emerald-950/20 px-3.5 py-2.5 text-sm text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  All {dryRunResult.groupedInvoices} grouped invoice(s) passed validation and are ready to import.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t bg-muted/20 px-6 py-3.5">
          <div className="text-xs text-muted-foreground">
            {isImporting && progressText ? progressText : readyCount > 0 ? `Ready to import ${readyCount} invoice(s)` : "Upload a CSV to preview"}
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
                  Import {readyCount} Invoice(s)
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
