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
  CalendarClock,
  Check,
  CheckCircle2,
  Download,
  FileDown,
  FileSpreadsheet,
  History,
  Loader2,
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

export type ServiceImportMode = "reminder" | "history";

export const SERVICE_REMINDER_HEADERS = [
  "External Customer Key",
  "Customer Name",
  "Phone Number",
  "Area",
  "Product",
  "Contract Type",
  "Start Date",
  "End Date",
  "Next Due Date",
  "Service Count",
  "Followup",
  "Remark",
  "Address",
] as const;

export const SERVICE_HISTORY_HEADERS = [
  "External Customer Key",
  "Sr No.",
  "Calls Ref.",
  "Call Reg. Date",
  "Appointment Date",
  "Customer Name",
  "Phone Number",
  "Main Area",
  "Job Category",
  "Job Status",
  "Job Complete",
  "Technician",
  "Machine Details",
  "Customer Complaint",
  "Technician Comment",
  "Spares/Chemicals Used",
  "Total Amt",
  "Amount Received",
  "Balance Amt",
  "Payment Mode",
  "Date-Time (IN)",
  "Date-Time (OUT)",
  "Address",
] as const;

interface ServiceImportRowPayload {
  rowNum: number;
  externalCustomerRef: string | null;
  externalRef: string | null;
  customerName: string | null;
  phone: string | null;
  area: string | null;
  productName: string | null;
  contractType: string | null;
  scheduledDate: string | null;
  callRegDate: string | null;
  serviceCount: string | null;
  technician: string | null;
  complaint: string | null;
  notes: string | null;
  address: string | null;
  totalAmt: string | null;
  amountReceived: string | null;
  balanceAmt: string | null;
  paymentMode: string | null;
  jobComplete: string | null;
}

interface ServiceImportError {
  rowNum: number;
  externalRef: string | null;
  customerName: string | null;
  reason: string;
}

interface ServiceBulkImportResult {
  mode: "dry_run" | "commit";
  importMode: ServiceImportMode;
  total: number;
  toInsert: number;
  toUpdate: number;
  inserted: number;
  updated: number;
  skipped: number;
  errors: ServiceImportError[];
}

export function downloadServiceTemplate(importMode: ServiceImportMode): void {
  if (importMode === "reminder") {
    const sample = [
      "EXT-0001",
      "Ramesh Kumar",
      "9876543210",
      "Secunderabad",
      "RO Purifier Pro",
      "AMC",
      "2026-01-15",
      "2027-01-14",
      "2027-02-15",
      "1",
      "Routine service due",
      "Check membrane TDS",
      "12-3-45, Main Road",
    ];
    triggerCsvDownload(
      [SERVICE_REMINDER_HEADERS.map(csvEscape).join(","), sample.map(csvEscape).join(",")].join("\n"),
      "service_reminders_import_template.csv",
    );
    toast.success("Service Reminders CSV sample template downloaded!");
  } else {
    const sample = [
      "EXT-0001",
      "1",
      "CALL-1001",
      "2025-08-10",
      "2025-08-12",
      "Ramesh Kumar",
      "9876543210",
      "Secunderabad",
      "Service",
      "Closed",
      "Yes",
      "Ravi",
      "RO Purifier Pro",
      "Low water flow",
      "Replaced sediment filter",
      "Sediment Filter x1",
      "1200",
      "1200",
      "0",
      "Cash",
      "2025-08-12 10:00",
      "2025-08-12 10:45",
      "12-3-45, Main Road",
    ];
    triggerCsvDownload(
      [SERVICE_HISTORY_HEADERS.map(csvEscape).join(","), sample.map(csvEscape).join(",")].join("\n"),
      "service_history_import_template.csv",
    );
    toast.success("Service History CSV sample template downloaded!");
  }
}

function parseServiceCsv(text: string, importMode: ServiceImportMode): ServiceImportRowPayload[] {
  const lines = parseCsvLines(text);
  if (lines.length < 2) return [];
  const col = createHeaderGetter(lines[0]);
  const rows: ServiceImportRowPayload[] = [];

  for (let i = 1; i < lines.length; i++) {
    const r = lines[i];
    if (r.every((c) => !String(c || "").trim())) continue;

    if (importMode === "reminder") {
      const followup = col(r, "followup") || null;
      const remark = col(r, "remark", "notes", "addl remark") || null;
      const mergedNotes = [followup, remark].filter(Boolean).join(" | ") || null;
      rows.push({
        rowNum: i + 1,
        externalCustomerRef:
          col(r, "external customer key", "servewell_customer_key", "customer key", "external ref") || null,
        externalRef: col(r, "external ref", "reminder ref", "calls ref.") || null,
        customerName: col(r, "customer name", "customer full name", "name") || null,
        phone: col(r, "phone number", "phone", "mobile") || null,
        area: col(r, "area", "main area") || null,
        productName: col(r, "product", "product name", "machine details") || null,
        contractType: col(r, "contract type", "service type", "coverage type") || null,
        scheduledDate: col(r, "next due date", "scheduled date", "appointment date") || null,
        callRegDate: col(r, "start date", "call reg. date") || null,
        serviceCount: col(r, "service count") || null,
        technician: col(r, "technician", "assigned technician") || null,
        complaint: followup,
        notes: mergedNotes,
        address: col(r, "address", "full address") || null,
        totalAmt: null,
        amountReceived: null,
        balanceAmt: null,
        paymentMode: null,
        jobComplete: null,
      });
    } else {
      const techComment = col(r, "technician comment", "tech comment") || null;
      const sparesUsed = col(r, "spares/chemicals used", "spares used") || null;
      const jobCat = col(r, "job category", "category") || null;
      const jobStatus = col(r, "job status") || null;
      const dtIn = col(r, "date-time (in)", "in time") || null;
      const dtOut = col(r, "date-time (out)", "out time") || null;
      const mergedNotes = [
        jobCat ? `Job: ${jobCat}` : null,
        jobStatus ? `Status: ${jobStatus}` : null,
        techComment ? `Tech Note: ${techComment}` : null,
        sparesUsed ? `Spares: ${sparesUsed}` : null,
        dtIn ? `IN: ${dtIn}` : null,
        dtOut ? `OUT: ${dtOut}` : null,
      ]
        .filter(Boolean)
        .join(" | ") || null;

      rows.push({
        rowNum: i + 1,
        externalCustomerRef:
          col(r, "external customer key", "servewell_customer_key", "customer key", "external ref") || null,
        externalRef: col(r, "calls ref.", "calls ref", "call ref", "sr no.", "sr no", "external ref") || null,
        customerName: col(r, "customer name", "customer full name", "name") || null,
        phone: col(r, "phone number", "phone", "mobile") || null,
        area: col(r, "main area", "area") || null,
        productName: col(r, "machine details", "product", "product name") || null,
        contractType: col(r, "job category", "contract type") || null,
        scheduledDate: col(r, "appointment date", "call reg. date", "scheduled date") || null,
        callRegDate: col(r, "call reg. date", "call reg date") || null,
        serviceCount: col(r, "sr no.", "sr no") || null,
        technician: col(r, "technician", "staff", "assigned technician") || null,
        complaint: col(r, "customer complaint", "complaint") || null,
        notes: mergedNotes,
        address: col(r, "address", "full address") || null,
        totalAmt: col(r, "total amt", "total amount") || null,
        amountReceived: col(r, "amount received", "paid amount") || null,
        balanceAmt: col(r, "balance amt", "balance due") || null,
        paymentMode: col(r, "payment mode") || null,
        jobComplete: col(r, "job complete", "completed") || null,
      });
    }
  }
  return rows;
}

interface ServiceBulkImportDialogProps {
  open: boolean;
  importMode: ServiceImportMode;
  onOpenChange: (open: boolean) => void;
  onImported: () => void;
}

export function ServiceBulkImportDialog({
  open,
  importMode,
  onOpenChange,
  onImported,
}: ServiceBulkImportDialogProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState("");
  const [parsedRows, setParsedRows] = useState<ServiceImportRowPayload[]>([]);
  const [dryRunResult, setDryRunResult] = useState<ServiceBulkImportResult | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [progressText, setProgressText] = useState("");

  const isHistory = importMode === "history";

  useEffect(() => {
    if (!open) {
      setFileName("");
      setParsedRows([]);
      setDryRunResult(null);
      setIsValidating(false);
      setIsImporting(false);
      setProgressText("");
    }
  }, [open, importMode]);

  const errorCount = dryRunResult?.errors?.length ?? 0;
  const readyCount = useMemo(
    () => (dryRunResult ? dryRunResult.toInsert + dryRunResult.toUpdate : 0),
    [dryRunResult],
  );

  const runDryRun = async (rows: ServiceImportRowPayload[]) => {
    if (!rows.length) return;
    setIsValidating(true);
    setDryRunResult(null);
    try {
      const chunks = chunkList(rows, 2000);
      let combined: ServiceBulkImportResult = {
        mode: "dry_run",
        importMode,
        total: 0,
        toInsert: 0,
        toUpdate: 0,
        inserted: 0,
        updated: 0,
        skipped: 0,
        errors: [],
      };
      for (let i = 0; i < chunks.length; i++) {
        setProgressText(chunks.length > 1 ? `Validating batch ${i + 1}/${chunks.length}...` : "Validating rows...");
        const raw = await apiClient.post<
          { data?: ServiceBulkImportResult } | ServiceBulkImportResult
        >("/api/customer-service-requests/bulk-import", {
          mode: "dry_run",
          importMode,
          rows: chunks[i],
        });
        const data = unwrapApiData<ServiceBulkImportResult>(raw);
        combined = {
          ...combined,
          total: combined.total + data.total,
          toInsert: combined.toInsert + data.toInsert,
          toUpdate: combined.toUpdate + data.toUpdate,
          skipped: combined.skipped + data.skipped,
          errors: [...combined.errors, ...data.errors],
        };
      }
      setDryRunResult(combined);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to validate service CSV.");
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
      const rows = parseServiceCsv(text, importMode);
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
    const header = ["Row", "External Ref", "Customer Name", "Reason"];
    const lines = dryRunResult.errors.map((e) =>
      [e.rowNum, e.externalRef ?? "", e.customerName ?? "", e.reason].map(csvEscape).join(","),
    );
    triggerCsvDownload(
      [header.map(csvEscape).join(","), ...lines].join("\n"),
      isHistory ? "service_history_import_errors.csv" : "service_reminders_import_errors.csv",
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
          { data?: ServiceBulkImportResult } | ServiceBulkImportResult
        >("/api/customer-service-requests/bulk-import", {
          mode: "commit",
          importMode,
          rows: chunks[i],
        });
        const data = unwrapApiData<ServiceBulkImportResult>(raw);
        totalInserted += data.inserted;
        totalUpdated += data.updated;
        totalErrors += data.errors?.length ?? 0;
      }
      toast.success(
        `${isHistory ? "Service history" : "Service reminders"} import complete: ${totalInserted} inserted, ${totalUpdated} updated${totalErrors ? `, ${totalErrors} skipped` : ""}.`,
      );
      onImported();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Service bulk import failed.");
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
              {isHistory ? <History className="h-5 w-5" /> : <CalendarClock className="h-5 w-5" />}
            </div>
            <div>
              <DialogTitle className="text-lg font-semibold">
                {isHistory ? "Import Service History CSV" : "Import Service Reminders CSV"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {isHistory
                  ? "Imports past service calls as Completed historical records. No notifications sent & no stock deducted."
                  : "Imports upcoming or overdue visits as Scheduled reminders. No WhatsApp/SMS alerts triggered."}
              </DialogDescription>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadServiceTemplate(importMode)}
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
                  {fileName || `Select a ${isHistory ? "Service History" : "Service Reminders"} CSV file`}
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
              {progressText || "Validating CSV rows against existing customers..."}
            </div>
          )}

          {dryRunResult && !isValidating && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border bg-card px-4 py-3">
                  <p className="text-xs text-muted-foreground">Total Rows</p>
                  <p className="text-xl font-bold mt-0.5">{dryRunResult.total}</p>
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
                  {isHistory
                    ? "Archive mode: All rows import as Completed with is_historical = true. No SMS/WhatsApp alerts and zero inventory deduction."
                    : "Reminder mode: All rows import as Scheduled with zero outbound customer notifications."}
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
                        <span className="truncate flex-1">{err.customerName || err.externalRef || "—"}</span>
                        <span className="text-rose-600 dark:text-rose-400 text-right">{err.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {errorCount === 0 && readyCount > 0 && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 dark:bg-emerald-950/20 px-3.5 py-2.5 text-sm text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  All {readyCount} rows passed validation and are ready to import.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t bg-muted/20 px-6 py-3.5">
          <div className="text-xs text-muted-foreground">
            {isImporting && progressText ? progressText : readyCount > 0 ? `Ready to import ${readyCount} record(s)` : "Upload a CSV to preview"}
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
                  Import {readyCount} {isHistory ? "History Call(s)" : "Reminder(s)"}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
