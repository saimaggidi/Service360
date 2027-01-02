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

export const CUSTOMER_IMPORT_HEADERS = [
  "External Key",
  "Segment",
  "Customer Full Name",
  "Phone Number",
  "Alternative Contact",
  "Email ID",
  "GSTIN",
  "Customer Type",
  "Customer Category",
  "Customer Tag",
  "Zone",
  "Main Area",
  "Reference Source",
  "Full Address",
  "City",
  "Pincode",
  "Google Map Location",
  "Earliest Start Date",
  "Additional Servicing Notes",
] as const;

interface CustomerImportRowPayload {
  rowNum: number;
  externalRef: string | null;
  segment: string | null;
  name: string | null;
  phone: string | null;
  altPhone: string | null;
  email: string | null;
  gstin: string | null;
  customerType: string | null;
  customerCategory: string | null;
  customerTag: string | null;
  zone: string | null;
  mainArea: string | null;
  leadSource: string | null;
  address: string | null;
  city: string | null;
  pincode: string | null;
  mapLink: string | null;
  earliestStartDate: string | null;
  notes: string | null;
}

interface BulkImportRowError {
  rowNum: number;
  externalRef: string | null;
  name: string | null;
  phone: string | null;
  reason: string;
}

interface CustomerBulkImportResult {
  mode: "dry_run" | "commit";
  total: number;
  toInsert: number;
  toUpdate: number;
  inserted: number;
  updated: number;
  skipped: number;
  errors: BulkImportRowError[];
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

export function downloadCustomerImportTemplate(): void {
  const sample = [
    "EXT-0001",
    "B2C",
    "Ramesh Kumar",
    "9876543210",
    "9876543211",
    "ramesh@example.com",
    "",
    "Regular",
    "Domestic",
    "Legacy",
    "North Zone",
    "Secunderabad",
    "Direct Call",
    "12-3-45, Main Road",
    "Hyderabad",
    "500003",
    "",
    "2024-03-15",
    "Sample customer row — remove before importing real data",
  ];
  const csv = [
    CUSTOMER_IMPORT_HEADERS.map(csvEscape).join(","),
    sample.map(csvEscape).join(","),
  ].join("\n");
  triggerCsvDownload(csv, "customer_bulk_import_template.csv");
  toast.success("Customer CSV sample template downloaded!");
}

export async function downloadCustomerMasterValues(): Promise<void> {
  try {
    const [zones, types, categories, tags, sources] = await Promise.all([
      fetchAllMasterRecords("locations"),
      fetchAllMasterRecords("customer-types"),
      fetchAllMasterRecords("customer-categories"),
      fetchAllMasterRecords("customer-tags"),
      fetchAllMasterRecords("lead-sources"),
    ]);

    const zoneAreaPairs: string[] = [];
    for (const z of zones) {
      const areas = (z as MasterRecord & { mainAreas?: string[] }).mainAreas;
      if (Array.isArray(areas) && areas.length > 0) {
        for (const a of areas) {
          zoneAreaPairs.push(`${z.name} :: ${a}`);
        }
      } else if (z.name) {
        zoneAreaPairs.push(z.name);
      }
    }

    const cols = [
      zones.map((r) => r.name),
      zoneAreaPairs,
      types.map((r) => r.name),
      categories.map((r) => r.name),
      tags.map((r) => r.name),
      sources.map((r) => r.name),
    ];
    const maxLen = Math.max(1, ...cols.map((c) => c.length));
    const headers = [
      "Zones",
      "Zone :: Main Area",
      "Customer Types",
      "Customer Categories",
      "Customer Tags",
      "Reference / Lead Sources",
    ];
    const lines = [headers.join(",")];
    for (let i = 0; i < maxLen; i++) {
      lines.push(cols.map((c) => csvEscape(c[i] ?? "")).join(","));
    }
    triggerCsvDownload(lines.join("\n"), "customer_master_values_reference.csv");
    toast.success("Customer master values reference CSV downloaded!");
  } catch {
    toast.error("Could not load master values for reference sheet.");
  }
}

interface CustomerBulkImportDialogProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void | Promise<unknown>;
}

export function CustomerBulkImportDialog({
  open,
  onClose,
  onImported,
}: CustomerBulkImportDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<"upload" | "preview">("upload");
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [parsedRows, setParsedRows] = useState<CustomerImportRowPayload[]>([]);
  const [dryRun, setDryRun] = useState<CustomerBulkImportResult | null>(null);
  const [validating, setValidating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"errors" | "all">("errors");

  useEffect(() => {
    if (!open) {
      setStep("upload");
      setFileName("");
      setFileSize("");
      setDragActive(false);
      setParsedRows([]);
      setDryRun(null);
      setValidating(false);
      setImporting(false);
      setProgressText("");
      setSearchQuery("");
      setViewMode("errors");
    }
  }, [open]);

  const errorByRow = useMemo(() => {
    const map = new Map<number, BulkImportRowError>();
    for (const err of dryRun?.errors ?? []) {
      map.set(err.rowNum, err);
    }
    return map;
  }, [dryRun]);

  const handleCsvText = async (text: string, uploadedName: string) => {
    const csvRows = parseCsvLines(text);
    if (csvRows.length < 2) {
      toast.error("CSV must contain a header row and at least one customer row.");
      return;
    }

    const col = createHeaderGetter(csvRows[0]);
    const rows: CustomerImportRowPayload[] = [];
    for (let i = 1; i < csvRows.length; i++) {
      const r = csvRows[i];
      rows.push({
        rowNum: i + 1,
        externalRef: col(r, "External Key", "External ID", "Servewell_Key", "Servewell Key") || null,
        segment: col(r, "Segment", "Customer Segment") || null,
        name: col(r, "Customer Full Name", "Customer Name", "Full Name", "Name") || null,
        phone: col(r, "Phone Number", "Phone", "Mobile", "Contact1") || null,
        altPhone: col(r, "Alternative Contact", "Alt Phone", "WhatsApp", "Contact2") || null,
        email: col(r, "Email ID", "Email") || null,
        gstin: col(r, "GSTIN", "GST Number", "GST") || null,
        customerType: col(r, "Customer Type", "Type") || null,
        customerCategory: col(r, "Customer Category", "Category") || null,
        customerTag: col(r, "Customer Tag", "Tag") || null,
        zone: col(r, "Zone") || null,
        mainArea: col(r, "Main Area", "Area") || null,
        leadSource: col(r, "Reference Source", "Lead Source", "Reference", "Source") || null,
        address: col(r, "Full Address", "Address") || null,
        city: col(r, "City") || null,
        pincode: col(r, "Pincode", "Pin Code", "Postal Code") || null,
        mapLink: col(r, "Google Map Location", "Map Link", "Location Link") || null,
        earliestStartDate:
          col(r, "Earliest Start Date", "Registration Date", "Start Date", "Created Date") || null,
        notes: col(r, "Additional Servicing Notes", "Notes", "Remarks") || null,
      });
    }

    setFileName(uploadedName);
    setParsedRows(rows);
    setValidating(true);
    setStep("preview");

    try {
      const res = await apiClient.post<{ data?: CustomerBulkImportResult } | CustomerBulkImportResult>(
        "/api/customers/bulk-import",
        {
          mode: "dry_run",
          importSource: "csv_bulk_import",
          rows,
        },
      );
      const data = unwrapApiData<CustomerBulkImportResult>(res);
      setDryRun(data);
      setViewMode(data.errors.length > 0 ? "errors" : "all");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Validation preview failed.");
      setStep("upload");
    } finally {
      setValidating(false);
    }
  };

  const handleFile = (file?: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please upload a .csv file.");
      return;
    }
    setFileSize(`${(file.size / 1024).toFixed(1)} KB`);
    const reader = new FileReader();
    reader.onload = (ev) => void handleCsvText(String(ev.target?.result ?? ""), file.name);
    reader.onerror = () => toast.error("Failed to read CSV file.");
    reader.readAsText(file, "UTF-8");
  };

  const handleDownloadErrors = () => {
    if (!dryRun || dryRun.errors.length === 0) return;
    const headers = ["Row #", "External Key", "Customer Name", "Phone Number", "Error Reason"];
    const lines = [headers.join(",")];
    for (const err of dryRun.errors) {
      lines.push(
        [err.rowNum, err.externalRef ?? "", err.name ?? "", err.phone ?? "", err.reason]
          .map(csvEscape)
          .join(","),
      );
    }
    triggerCsvDownload(lines.join("\n"), "customer_import_errors.csv");
    toast.success("Error CSV downloaded.");
  };

  const handleCommit = async () => {
    if (!dryRun || parsedRows.length === 0) return;
    const validRows = parsedRows.filter((r) => !errorByRow.has(r.rowNum));
    if (validRows.length === 0) {
      toast.error("No valid customer rows to import.");
      return;
    }

    setImporting(true);
    let totalInserted = 0;
    let totalUpdated = 0;
    let totalFailed = 0;
    const allErrors: BulkImportRowError[] = [...(dryRun.errors ?? [])];

    try {
      const chunks = chunkList(validRows, COMMIT_CHUNK_SIZE);
      for (let i = 0; i < chunks.length; i++) {
        const start = i * COMMIT_CHUNK_SIZE + 1;
        const end = Math.min(validRows.length, (i + 1) * COMMIT_CHUNK_SIZE);
        setProgressText(`Importing ${start}–${end} of ${validRows.length}…`);
        const res = await apiClient.post<{ data?: CustomerBulkImportResult } | CustomerBulkImportResult>(
          "/api/customers/bulk-import",
          {
            mode: "commit",
            importSource: "csv_bulk_import",
            rows: chunks[i],
          },
        );
        const data = unwrapApiData<CustomerBulkImportResult>(res);
        totalInserted += data.inserted;
        totalUpdated += data.updated;
        totalFailed += data.errors.length;
        if (data.errors.length > 0) allErrors.push(...data.errors);
      }

      await Promise.resolve(onImported());
      const parts: string[] = [];
      if (totalInserted > 0) parts.push(`${totalInserted} created`);
      if (totalUpdated > 0) parts.push(`${totalUpdated} updated`);
      if (totalFailed > 0) parts.push(`${totalFailed} failed`);
      toast.success(`Customer Import complete: ${parts.join(", ")}.`);

      if (totalFailed > 0) {
        setDryRun({
          ...dryRun,
          inserted: totalInserted,
          updated: totalUpdated,
          errors: allErrors,
        });
        setViewMode("errors");
      } else {
        onClose();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Customer bulk import failed.");
    } finally {
      setImporting(false);
      setProgressText("");
    }
  };

  const displayRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base =
      viewMode === "errors"
        ? (dryRun?.errors ?? []).map((e) => ({
            rowNum: e.rowNum,
            externalRef: e.externalRef,
            name: e.name,
            phone: e.phone,
            zone: "",
            reason: e.reason,
            isError: true,
          }))
        : parsedRows.slice(0, 500).map((r) => {
            const err = errorByRow.get(r.rowNum);
            return {
              rowNum: r.rowNum,
              externalRef: r.externalRef,
              name: r.name,
              phone: r.phone,
              zone: [r.zone, r.mainArea].filter(Boolean).join(" / "),
              reason: err?.reason ?? "",
              isError: Boolean(err),
            };
          });
    if (!q) return base;
    return base.filter(
      (r) =>
        (r.name ?? "").toLowerCase().includes(q) ||
        (r.phone ?? "").toLowerCase().includes(q) ||
        (r.externalRef ?? "").toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q),
    );
  }, [viewMode, dryRun, parsedRows, errorByRow, searchQuery]);

  const validCount = (dryRun?.toInsert ?? 0) + (dryRun?.toUpdate ?? 0);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !importing && onClose()}>
      <DialogContent className="sm:max-w-[95vw] sm:max-w-6xl max-h-[90dvh] flex flex-col p-0 overflow-hidden border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border/80 px-6 py-4 bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <DialogTitle className="text-lg font-bold tracking-tight text-foreground">
                  Import Customers CSV
                </DialogTitle>
                {step === "preview" && fileName && (
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary border border-primary/20">
                    {fileName}
                    {fileSize ? ` (${fileSize})` : ""}
                  </span>
                )}
              </div>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {step === "upload"
                  ? "Works for any CRM/Excel export formatted to the sample template (including Servewell_Key). Re-uploading updates instead of duplicating."
                  : "Dry-run validation results against live masters before writing any customer records."}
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
                setParsedRows([]);
                setDryRun(null);
              }}
              className="h-8 text-xs cursor-pointer gap-1.5"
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
                  "rounded-2xl border-2 border-dashed p-10 text-center transition-all cursor-pointer",
                  dragActive
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/60 hover:bg-muted/30",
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
                <p className="text-sm font-bold text-foreground">
                  Drop your Customer CSV here, or click to browse
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  UTF-8 CSV · Supports up to 5,000 rows per upload · Preserves historical Earliest Start Date
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={downloadCustomerImportTemplate}
                  className="gap-1.5 cursor-pointer"
                >
                  <FileDown className="h-4 w-4" />
                  Download Sample Template
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void downloadCustomerMasterValues()}
                  className="gap-1.5 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  Download Master Values
                </Button>
              </div>

              <div className="flex items-start gap-2 text-xs text-muted-foreground bg-primary/5 p-3 rounded-lg border border-primary/10">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>
                  Every upload runs a safe <strong>dry-run check</strong> first. Shared phone numbers are allowed and deduplicated using <strong>External Key</strong> (or <strong>Servewell_Key</strong>), falling back to Phone + Name.
                </span>
              </div>
            </div>
          ) : validating ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
              <p className="text-sm font-semibold text-foreground">
                Validating {parsedRows.length.toLocaleString("en-IN")} rows against live masters…
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl border bg-background flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-muted-foreground block">Total Rows</span>
                    <span className="text-2xl font-bold block">{dryRun?.total ?? 0}</span>
                  </div>
                  <Layers className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-emerald-700 block">Valid (Insert)</span>
                    <span className="text-2xl font-bold text-emerald-600 block">{dryRun?.toInsert ?? 0}</span>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                </div>
                <div className="p-3.5 rounded-xl border border-sky-500/20 bg-sky-500/5 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-sky-700 block">Existing (Update)</span>
                    <span className="text-2xl font-bold text-sky-600 block">{dryRun?.toUpdate ?? 0}</span>
                  </div>
                  <RefreshCw className="h-5 w-5 text-sky-600" />
                </div>
                <div className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-rose-700 block">Errors (Blocked)</span>
                    <span className="text-2xl font-bold text-rose-600 block">{dryRun?.errors.length ?? 0}</span>
                  </div>
                  <XCircle className="h-5 w-5 text-rose-600" />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("errors")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer",
                      viewMode === "errors" ? "bg-rose-600 text-white" : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    Errors ({dryRun?.errors.length ?? 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("all")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer",
                      viewMode === "all" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    Preview Rows (first 500)
                  </button>
                  {(dryRun?.errors.length ?? 0) > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleDownloadErrors}
                      className="h-8 text-xs gap-1.5 border-rose-300 text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Error CSV
                    </Button>
                  )}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, phone, key..."
                    className="h-8 pl-8 text-xs"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-xl border overflow-hidden bg-background">
                <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="sticky top-0 bg-muted/90 backdrop-blur border-b text-muted-foreground font-semibold">
                      <tr>
                        <th className="p-2.5 w-14">Row</th>
                        <th className="p-2.5">External Key</th>
                        <th className="p-2.5">Customer Name</th>
                        <th className="p-2.5">Phone</th>
                        <th className="p-2.5">Status / Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {displayRows.map((row) => (
                        <tr key={row.rowNum} className={row.isError ? "bg-rose-500/5" : ""}>
                          <td className="p-2.5 font-mono text-muted-foreground">{row.rowNum}</td>
                          <td className="p-2.5 font-mono text-[11px]">{row.externalRef || "—"}</td>
                          <td className="p-2.5 font-medium">{row.name || "—"}</td>
                          <td className="p-2.5 font-mono">{row.phone || "—"}</td>
                          <td className="p-2.5">
                            {row.isError ? (
                              <span className="inline-flex items-start gap-1 text-rose-700">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                <span>{row.reason}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Valid
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                      {displayRows.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-muted-foreground italic">
                            {viewMode === "errors"
                              ? "Zero validation errors — all rows are ready to import."
                              : "No rows match your search."}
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

        <div className="border-t px-6 py-3.5 bg-muted/20 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground">
            {step === "preview" && dryRun ? (
              <span>
                <strong>{validCount}</strong> valid rows ready ({dryRun.toInsert} insert,{" "}
                {dryRun.toUpdate} update). Blocked error rows are skipped safely.
              </span>
            ) : (
              <span>Upload a CSV file to run a safe dry-run validation preview.</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose} disabled={importing}>
              Cancel
            </Button>
            {step === "preview" && !validating && (
              <Button
                size="sm"
                onClick={() => void handleCommit()}
                disabled={importing || validCount === 0}
                className="gap-1.5 cursor-pointer"
              >
                {importing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{progressText || "Importing…"}</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Import {validCount.toLocaleString("en-IN")} Customers</span>
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
