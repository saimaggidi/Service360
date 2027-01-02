import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  FileDown,
  FileSpreadsheet,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { apiClient, unwrapApiData } from "@/services/api/api-client";
import { mastersService } from "@/features/masters/services/masters.service";
import type { MasterRecord, MasterResourceKey } from "@/types/masters.types";
import {
  chunkList,
  createHeaderGetter,
  csvEscape,
  parseCsvLines,
  triggerCsvDownload,
} from "@/lib/csv-utils";

const COMMIT_CHUNK_SIZE = 250;
const MASTER_PAGE_LIMIT = 100;

export const AMC_IMPORT_HEADERS = [
  "External Customer Key",
  "External Contract Key",
  "Customer Name",
  "Phone Number",
  "Product Name",
  "Serial ID",
  "Start Date",
  "End Date",
  "Duration (Yr)",
  "Service Frequency",
  "Amount",
  "Contract Status",
  "Module Type",
  "Recommended Plan",
  "Addl Remark",
] as const;

interface AmcImportRowPayload {
  rowNum: number;
  externalCustomerRef: string | null;
  externalSr: string | null;
  customerName: string | null;
  phone: string | null;
  productName: string | null;
  serialId: string | null;
  startDate: string | null;
  endDate: string | null;
  durationYears: string | null;
  serviceFrequency: string | null;
  amount: string | null;
  contractStatus: string | null;
  moduleType: string | null;
  recommendedPlan: string | null;
  notes: string | null;
}

interface AmcImportError {
  rowNum: number;
  externalRef: string | null;
  customerName: string | null;
  productName: string | null;
  reason: string;
}

interface AmcBulkImportResult {
  mode: "dry_run" | "commit";
  total: number;
  toInsert: number;
  toUpdate: number;
  inserted: number;
  updated: number;
  activeCount: number;
  expiredCount: number;
  warrantyCount: number;
  paidServiceCount: number;
  skipped: number;
  errors: AmcImportError[];
}

async function fetchAllMasterRecords(resource: MasterResourceKey): Promise<MasterRecord[]> {
  const first = await mastersService.list(resource, { page: 1, limit: MASTER_PAGE_LIMIT });
  const rows: MasterRecord[] = Array.isArray(first?.data) ? [...first.data] : [];
  const totalPages = Math.min(Number(first?.totalPages ?? 1), 10);
  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        mastersService.list(resource, { page: i + 2, limit: MASTER_PAGE_LIMIT }),
      ),
    );
    for (const pageRes of rest) {
      if (Array.isArray(pageRes?.data)) rows.push(...pageRes.data);
    }
  }
  return rows;
}

export function downloadAmcImportTemplate(): void {
  const sample = [
    "EXT-0001",
    "CONT-1001",
    "Ramesh Kumar",
    "9876543210",
    "RO Purifier Pro",
    "SN-123456",
    "2025-01-15",
    "2026-01-15",
    "1",
    "4",
    "3500",
    "Active",
    "AMC",
    "1 Year AMC",
    "Legacy imported contract",
  ];
  triggerCsvDownload(
    [AMC_IMPORT_HEADERS.map(csvEscape).join(","), sample.map(csvEscape).join(",")].join("\n"),
    "amc_warranty_contracts_import_template.csv",
  );
  toast.success("Contracts / AMC / Warranty CSV sample template downloaded!");
}

export async function downloadAmcMasterValues(): Promise<void> {
  try {
    const [products, plans] = await Promise.all([
      fetchAllMasterRecords("products"),
      fetchAllMasterRecords("amc-plans"),
    ]);
    const cols = [
      products.map((r) => r.name),
      plans.map((r) => r.name),
      ["AMC", "Warranty", "Paid Service"],
      ["Active", "Expired"],
    ];
    const maxLen = Math.max(1, ...cols.map((c) => c.length));
    const lines = [["Products", "AMC Plans", "Module Types", "Statuses"].join(",")];
    for (let i = 0; i < maxLen; i++) {
      lines.push(cols.map((c) => csvEscape(c[i] ?? "")).join(","));
    }
    triggerCsvDownload(lines.join("\n"), "amc_import_master_values.csv");
    toast.success("AMC master values CSV downloaded!");
  } catch {
    toast.error("Could not load master values.");
  }
}

export function AmcBulkImportDialog({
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
  const [parsedRows, setParsedRows] = useState<AmcImportRowPayload[]>([]);
  const [dryRun, setDryRun] = useState<AmcBulkImportResult | null>(null);
  const [validating, setValidating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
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
      setSearchQuery("");
      setDragActive(false);
    }
  }, [open]);

  const errorByRow = useMemo(() => {
    const map = new Map<number, AmcImportError>();
    for (const e of dryRun?.errors ?? []) map.set(e.rowNum, e);
    return map;
  }, [dryRun]);

  const handleCsvText = async (text: string, uploadedName: string) => {
    const csvRows = parseCsvLines(text);
    if (csvRows.length < 2) {
      toast.error("CSV must contain a header row and at least one contract row.");
      return;
    }
    const col = createHeaderGetter(csvRows[0]);
    const rows: AmcImportRowPayload[] = [];
    for (let i = 1; i < csvRows.length; i++) {
      const r = csvRows[i];
      rows.push({
        rowNum: i + 1,
        externalCustomerRef:
          col(r, "External Customer Key", "Servewell_Customer_Key", "Customer Key") || null,
        externalSr:
          col(r, "External Contract Key", "Servewell_Sr", "Contract Key", "Sr No") || null,
        customerName: col(r, "Customer Name", "Customer Full Name") || null,
        phone: col(r, "Phone Number", "Phone", "Mobile") || null,
        productName: col(r, "Product Name", "Product") || null,
        serialId: col(r, "Serial ID", "Serial No", "Serial Number") || null,
        startDate: col(r, "Start Date") || null,
        endDate: col(r, "End Date") || null,
        durationYears: col(r, "Duration (Yr)", "Duration") || null,
        serviceFrequency: col(r, "Service Frequency", "Visits") || null,
        amount: col(r, "Amount", "Contract Amount", "Price") || null,
        contractStatus:
          col(r, "Contract Status", "Contract Status (vs 2027-01-01)", "Status") || null,
        moduleType: col(r, "Module Type", "Vyavastha Module Type", "Type") || null,
        recommendedPlan: col(r, "Recommended Plan", "AMC Plan", "Plan") || null,
        notes: col(r, "Addl Remark", "Remark", "Notes") || null,
      });
    }
    setFileName(uploadedName);
    setParsedRows(rows);
    setValidating(true);
    setStep("preview");
    try {
      const res = await apiClient.post<{ data?: AmcBulkImportResult } | AmcBulkImportResult>(
        "/api/amc-contracts/bulk-import",
        { mode: "dry_run", importSource: "csv_bulk_import", rows },
      );
      setDryRun(unwrapApiData<AmcBulkImportResult>(res));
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
    const lines = [["Row #", "External Key", "Customer Name", "Product Name", "Error Reason"].join(",")];
    for (const e of dryRun.errors) {
      lines.push(
        [e.rowNum, e.externalRef ?? "", e.customerName ?? "", e.productName ?? "", e.reason]
          .map(csvEscape)
          .join(","),
      );
    }
    triggerCsvDownload(lines.join("\n"), "amc_import_errors.csv");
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
        const res = await apiClient.post<{ data?: AmcBulkImportResult } | AmcBulkImportResult>(
          "/api/amc-contracts/bulk-import",
          { mode: "commit", importSource: "csv_bulk_import", rows: chunks[i] },
        );
        const data = unwrapApiData<AmcBulkImportResult>(res);
        inserted += data.inserted;
        updated += data.updated;
      }
      await Promise.resolve(onImported());
      toast.success(`Contracts Import complete: ${inserted} created, ${updated} updated.`);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Contracts bulk import failed.");
    } finally {
      setImporting(false);
      setProgressText("");
    }
  };

  const visibleErrors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (dryRun?.errors ?? []).filter(
      (e) =>
        !q ||
        (e.customerName ?? "").toLowerCase().includes(q) ||
        (e.productName ?? "").toLowerCase().includes(q) ||
        e.reason.toLowerCase().includes(q),
    );
  }, [dryRun, searchQuery]);

  const validCount = (dryRun?.toInsert ?? 0) + (dryRun?.toUpdate ?? 0);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !importing && onClose()}>
      <DialogContent className="sm:max-w-[95vw] sm:max-w-6xl max-h-[90dvh] flex flex-col p-0 overflow-hidden bg-card">
        <div className="flex items-center justify-between border-b px-6 py-4 bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                Import Contracts / AMC / Warranty CSV
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {fileName || "Links customer equipment, warranty dates, and historical AMC agreements without touching inventory stock."}
              </DialogDescription>
            </div>
          </div>
          {step === "preview" && (
            <Button
              variant="outline"
              size="sm"
              disabled={importing || validating}
              onClick={() => {
                setStep("upload");
                setDryRun(null);
                setParsedRows([]);
              }}
              className="h-8 text-xs gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Upload Different File
            </Button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {step === "upload" ? (
            <div className="max-w-2xl mx-auto py-6 space-y-5">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-all",
                  dragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/60",
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <Upload className="h-10 w-10 text-primary mx-auto mb-3" />
                <p className="text-sm font-bold">Drop your Contracts / AMC / Warranty CSV here</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Run Customers Import first so customer records match cleanly.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button variant="outline" size="sm" onClick={downloadAmcImportTemplate} className="gap-1.5">
                  <FileDown className="h-4 w-4" /> Download Sample Template
                </Button>
                <Button variant="outline" size="sm" onClick={() => void downloadAmcMasterValues()} className="gap-1.5">
                  <Download className="h-4 w-4" /> Download Master Values
                </Button>
              </div>
              <div className="flex items-start gap-2 text-xs text-muted-foreground bg-primary/5 p-3 rounded-lg border border-primary/10">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>Historical contracts are tagged <code>is_historical = true</code> — zero stock deduction and zero WhatsApp/SMS/push alerts.</span>
              </div>
            </div>
          ) : validating ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
              <p className="text-sm font-semibold">Validating {parsedRows.length} rows against Customers, Products &amp; AMC Plans…</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3 rounded-xl border bg-background">
                  <span className="text-[11px] font-semibold text-muted-foreground block">Total</span>
                  <span className="text-xl font-bold">{dryRun?.total ?? 0}</span>
                </div>
                <div className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                  <span className="text-[11px] font-semibold text-emerald-700 block">ACTIVE AMC</span>
                  <span className="text-xl font-bold text-emerald-600">{dryRun?.activeCount ?? 0}</span>
                </div>
                <div className="p-3 rounded-xl border border-amber-500/20 bg-amber-500/5">
                  <span className="text-[11px] font-semibold text-amber-700 block">EXPIRED AMC</span>
                  <span className="text-xl font-bold text-amber-600">{dryRun?.expiredCount ?? 0}</span>
                </div>
                <div className="p-3 rounded-xl border border-sky-500/20 bg-sky-500/5">
                  <span className="text-[11px] font-semibold text-sky-700 block">Warranty / Paid</span>
                  <span className="text-xl font-bold text-sky-600">
                    {(dryRun?.warrantyCount ?? 0) + (dryRun?.paidServiceCount ?? 0)}
                  </span>
                </div>
                <div className="p-3 rounded-xl border border-rose-500/20 bg-rose-500/5">
                  <span className="text-[11px] font-semibold text-rose-700 block">Errors</span>
                  <span className="text-xl font-bold text-rose-600">{dryRun?.errors.length ?? 0}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Layers className="h-4 w-4" />
                  <span>{dryRun?.toInsert ?? 0} insert · {dryRun?.toUpdate ?? 0} update</span>
                  {(dryRun?.errors.length ?? 0) > 0 && (
                    <Button variant="outline" size="sm" onClick={handleDownloadErrors} className="h-7 text-xs gap-1 border-rose-300 text-rose-700">
                      <Download className="h-3.5 w-3.5" /> Download Error CSV
                    </Button>
                  )}
                </div>
                <div className="relative w-60">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search errors..." className="h-8 pl-8 text-xs" />
                  {searchQuery && (
                    <button type="button" onClick={() => setSearchQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2">
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-xl border overflow-hidden bg-background">
                <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="sticky top-0 bg-muted/90 border-b text-muted-foreground font-semibold">
                      <tr>
                        <th className="p-2.5 w-14">Row</th>
                        <th className="p-2.5">Customer</th>
                        <th className="p-2.5">Product</th>
                        <th className="p-2.5">Error Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {visibleErrors.map((e) => (
                        <tr key={e.rowNum} className="bg-rose-500/5">
                          <td className="p-2.5 font-mono">{e.rowNum}</td>
                          <td className="p-2.5">{e.customerName || "—"}</td>
                          <td className="p-2.5">{e.productName || "—"}</td>
                          <td className="p-2.5 text-rose-700">
                            <span className="inline-flex items-start gap-1">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                              {e.reason}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {visibleErrors.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-10 text-center text-emerald-700 font-semibold">
                            <CheckCircle2 className="h-5 w-5 inline mr-1.5" />
                            Zero validation errors — ready to import!
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="border-t px-6 py-3.5 bg-muted/20 flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">
            {dryRun ? `${validCount} valid rows ready to import.` : "Upload a CSV to preview reconciliation counts."}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose} disabled={importing}>Cancel</Button>
            {step === "preview" && !validating && (
              <Button size="sm" onClick={() => void handleCommit()} disabled={importing || validCount === 0} className="gap-1.5">
                {importing ? <><Loader2 className="h-4 w-4 animate-spin" /> {progressText}</> : <><Check className="h-4 w-4" /> Import {validCount.toLocaleString("en-IN")} Rows</>}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
