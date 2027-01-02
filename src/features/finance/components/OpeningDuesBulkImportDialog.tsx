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

export const OPENING_DUES_HEADERS = [
  "External Customer Key",
  "Sr No.",
  "Calls Ref.",
  "Call Reg. Date",
  "Appointment Date",
  "Customer Name",
  "Phone Number",
  "Main Area",
  "Job Category",
  "Technician",
  "Machine Details",
  "Customer Complaint",
  "Total Amt",
  "Amount Received",
  "Balance Amt",
  "Payment Mode",
  "Address",
] as const;

interface OpeningDueRowPayload {
  rowNum: number;
  externalCustomerRef: string | null;
  srNo: string | null;
  callsRef: string | null;
  callRegDate: string | null;
  appointmentDate: string | null;
  customerName: string | null;
  phone: string | null;
  mainArea: string | null;
  jobCategory: string | null;
  technician: string | null;
  machineDetails: string | null;
  complaint: string | null;
  totalAmt: string | null;
  amountReceived: string | null;
  balanceAmt: string | null;
  paymentMode: string | null;
  address: string | null;
}

interface OpeningDueError {
  rowNum: number;
  externalRef: string | null;
  customerName: string | null;
  reason: string;
}

interface OpeningDueBulkImportResult {
  mode: "dry_run" | "commit";
  total: number;
  toInsert: number;
  toUpdate: number;
  inserted: number;
  updated: number;
  totalBalanceSum: number;
  skipped: number;
  errors: OpeningDueError[];
}

export function downloadOpeningDuesTemplate(): void {
  const sample = [
    "EXT-0001",
    "1",
    "CALL-1001",
    "2026-08-10",
    "2026-08-12",
    "Ramesh Kumar",
    "9876543210",
    "Secunderabad",
    "Service",
    "Ravi",
    "RO Purifier Pro",
    "Filter change",
    "2500",
    "1000",
    "1500",
    "Cash",
    "12-3-45, Main Road",
  ];
  triggerCsvDownload(
    [OPENING_DUES_HEADERS.map(csvEscape).join(","), sample.map(csvEscape).join(",")].join("\n"),
    "opening_dues_import_template.csv",
  );
  toast.success("Opening Dues CSV sample template downloaded!");
}

export function OpeningDuesBulkImportDialog({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported: () => void | Promise<unknown>;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<"upload" | "preview">("upload");
  const [fileName, setFileName] = useState("");
  const [parsedRows, setParsedRows] = useState<OpeningDueRowPayload[]>([]);
  const [dryRun, setDryRun] = useState<OpeningDueBulkImportResult | null>(null);
  const [validating, setValidating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    if (!open) {
      setStep("upload");
      setFileName("");
      setParsedRows([]);
      setDryRun(null);
      setValidating(false);
      setImporting(false);
      setProgressText("");
      setDragActive(false);
    }
  }, [open]);

  const errorByRow = useMemo(() => {
    const map = new Map<number, OpeningDueError>();
    for (const e of dryRun?.errors ?? []) map.set(e.rowNum, e);
    return map;
  }, [dryRun]);

  const handleCsvText = async (text: string, uploadedName: string) => {
    const csvRows = parseCsvLines(text);
    if (csvRows.length < 2) {
      toast.error("CSV must contain a header row and at least one due row.");
      return;
    }
    const col = createHeaderGetter(csvRows[0]);
    const rows: OpeningDueRowPayload[] = [];
    for (let i = 1; i < csvRows.length; i++) {
      const r = csvRows[i];
      rows.push({
        rowNum: i + 1,
        externalCustomerRef:
          col(r, "External Customer Key", "Servewell_Customer_Key", "Customer Key") || null,
        srNo: col(r, "Sr No.", "Sr No") || null,
        callsRef: col(r, "Calls Ref.", "Calls Ref", "Reference", "Invoice No") || null,
        callRegDate: col(r, "Call Reg. Date", "Call Reg Date", "Invoice Date") || null,
        appointmentDate: col(r, "Appointment Date") || null,
        customerName: col(r, "Customer Name", "Customer Full Name") || null,
        phone: col(r, "Phone Number", "Phone", "Mobile") || null,
        mainArea: col(r, "Main Area", "Area") || null,
        jobCategory: col(r, "Job Category", "Category") || null,
        technician: col(r, "Technician") || null,
        machineDetails: col(r, "Machine Details", "Product") || null,
        complaint: col(r, "Customer Complaint", "Complaint") || null,
        totalAmt: col(r, "Total Amt", "Total Amount", "Total") || null,
        amountReceived: col(r, "Amount Received", "Paid Amount", "Paid") || null,
        balanceAmt: col(r, "Balance Amt", "Balance Amount", "Balance", "Due Amount") || null,
        paymentMode: col(r, "Payment Mode") || null,
        address: col(r, "Address") || null,
      });
    }
    setFileName(uploadedName);
    setParsedRows(rows);
    setValidating(true);
    setStep("preview");
    try {
      const res = await apiClient.post<
        { data?: OpeningDueBulkImportResult } | OpeningDueBulkImportResult
      >("/api/payments/dues/bulk-import", {
        mode: "dry_run",
        importSource: "csv_bulk_import",
        rows,
      });
      setDryRun(unwrapApiData<OpeningDueBulkImportResult>(res));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Validation preview failed.");
      setStep("upload");
    } finally {
      setValidating(false);
    }
  };

  const handleFile = (file?: File | null) => {
    if (!file || !file.name.toLowerCase().endsWith(".csv")) {
      if (file) toast.error("Please upload a .csv file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => void handleCsvText(String(ev.target?.result ?? ""), file.name);
    reader.readAsText(file, "UTF-8");
  };

  const handleDownloadErrors = () => {
    if (!dryRun?.errors.length) return;
    const lines = [["Row #", "Calls Ref.", "Customer Name", "Error Reason"].join(",")];
    for (const e of dryRun.errors) {
      lines.push(
        [e.rowNum, e.externalRef ?? "", e.customerName ?? "", e.reason].map(csvEscape).join(","),
      );
    }
    triggerCsvDownload(lines.join("\n"), "opening_dues_import_errors.csv");
  };

  const handleCommit = async () => {
    if (!dryRun) return;
    const validRows = parsedRows.filter((r) => !errorByRow.has(r.rowNum));
    if (!validRows.length) return;
    setImporting(true);
    let inserted = 0;
    let updated = 0;
    try {
      const chunks = chunkList(validRows, COMMIT_CHUNK_SIZE);
      for (let i = 0; i < chunks.length; i++) {
        const start = i * COMMIT_CHUNK_SIZE + 1;
        const end = Math.min(validRows.length, (i + 1) * COMMIT_CHUNK_SIZE);
        setProgressText(`Importing ${start}–${end} of ${validRows.length}…`);
        const res = await apiClient.post<
          { data?: OpeningDueBulkImportResult } | OpeningDueBulkImportResult
        >("/api/payments/dues/bulk-import", {
          mode: "commit",
          importSource: "csv_bulk_import",
          rows: chunks[i],
        });
        const data = unwrapApiData<OpeningDueBulkImportResult>(res);
        inserted += data.inserted;
        updated += data.updated;
      }
      await Promise.resolve(onImported());
      toast.success(`Opening Dues import complete: ${inserted} created, ${updated} updated.`);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Opening dues import failed.");
    } finally {
      setImporting(false);
      setProgressText("");
    }
  };

  const validCount = (dryRun?.toInsert ?? 0) + (dryRun?.toUpdate ?? 0);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !importing && onClose()}>
      <DialogContent className="sm:max-w-[95vw] sm:max-w-5xl max-h-[90dvh] flex flex-col p-0 overflow-hidden bg-card">
        <div className="flex items-center justify-between border-b px-6 py-4 bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">Import Opening Dues CSV</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {fileName || "Creates linked legacy Opening Balance invoices & due payment entries only for rows where Balance Amt > 0."}
              </DialogDescription>
            </div>
          </div>
          {step === "preview" && (
            <Button variant="outline" size="sm" disabled={importing || validating} onClick={() => { setStep("upload"); setDryRun(null); setParsedRows([]); }} className="h-8 text-xs gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" /> Upload Different File
            </Button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {step === "upload" ? (
            <div className="max-w-2xl mx-auto py-6 space-y-5">
              <div
                onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => { e.preventDefault(); setDragActive(false); handleFile(e.dataTransfer.files?.[0]); }}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-all",
                  dragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/60",
                )}
              >
                <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }} />
                <Upload className="h-10 w-10 text-primary mx-auto mb-3" />
                <p className="text-sm font-bold">Drop your Opening Dues CSV here</p>
                <p className="text-xs text-muted-foreground mt-1">Deduplicated idempotently by Calls Ref. / Sr No.</p>
              </div>
              <div className="flex justify-center">
                <Button variant="outline" size="sm" onClick={downloadOpeningDuesTemplate} className="gap-1.5">
                  <FileDown className="h-4 w-4" /> Download Sample Template
                </Button>
              </div>
              <div className="flex items-start gap-2 text-xs text-muted-foreground bg-primary/5 p-3 rounded-lg border border-primary/10">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>Double-check the Total Balance Sum shown in preview against your legacy payment report before importing.</span>
              </div>
            </div>
          ) : validating ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
              <p className="text-sm font-semibold">Validating opening dues and summing balances…</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl border bg-background">
                  <span className="text-xs text-muted-foreground block">Total Rows</span>
                  <span className="text-2xl font-bold">{dryRun?.total ?? 0}</span>
                </div>
                <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                  <span className="text-xs text-emerald-700 block">Valid (Insert / Update)</span>
                  <span className="text-2xl font-bold text-emerald-600">{dryRun?.toInsert ?? 0} / {dryRun?.toUpdate ?? 0}</span>
                </div>
                <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10">
                  <span className="text-xs text-amber-800 block flex items-center gap-1"><IndianRupee className="h-3.5 w-3.5" /> Total Balance Sum</span>
                  <span className="text-xl font-bold text-amber-800">
                    ₹{(dryRun?.totalBalanceSum ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5">
                  <span className="text-xs text-rose-700 block">Errors (Skipped)</span>
                  <span className="text-2xl font-bold text-rose-600">{dryRun?.errors.length ?? 0}</span>
                </div>
              </div>

              {(dryRun?.errors.length ?? 0) > 0 && (
                <div className="space-y-2">
                  <div className="flex justify-end">
                    <Button variant="outline" size="sm" onClick={handleDownloadErrors} className="h-7 text-xs gap-1 border-rose-300 text-rose-700">
                      <Download className="h-3.5 w-3.5" /> Download Error CSV
                    </Button>
                  </div>
                  <div className="rounded-xl border overflow-hidden max-h-[260px] overflow-y-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead className="sticky top-0 bg-muted/90 border-b font-semibold text-muted-foreground">
                        <tr>
                          <th className="p-2.5 w-14">Row</th>
                          <th className="p-2.5">Calls Ref.</th>
                          <th className="p-2.5">Customer</th>
                          <th className="p-2.5">Reason</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {dryRun!.errors.map((e) => (
                          <tr key={e.rowNum} className="bg-rose-500/5">
                            <td className="p-2.5 font-mono">{e.rowNum}</td>
                            <td className="p-2.5 font-mono">{e.externalRef || "—"}</td>
                            <td className="p-2.5">{e.customerName || "—"}</td>
                            <td className="p-2.5 text-rose-700"><AlertCircle className="h-3.5 w-3.5 inline mr-1" />{e.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {(dryRun?.errors.length ?? 0) === 0 && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-sm text-emerald-800 font-semibold text-center">
                  <CheckCircle2 className="h-5 w-5 inline mr-1.5" />
                  All {validCount} rows validated cleanly — total opening balance ₹{(dryRun?.totalBalanceSum ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border-t px-6 py-3.5 bg-muted/20 flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">
            {dryRun ? `${validCount} valid due rows ready to import.` : "Upload a CSV to preview balances and errors."}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose} disabled={importing}>Cancel</Button>
            {step === "preview" && !validating && (
              <Button size="sm" onClick={() => void handleCommit()} disabled={importing || validCount === 0} className="gap-1.5">
                {importing ? <><Loader2 className="h-4 w-4 animate-spin" /> {progressText}</> : <><Check className="h-4 w-4" /> Import {validCount} Dues</>}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
