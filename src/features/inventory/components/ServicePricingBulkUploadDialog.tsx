import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  FileDown,
  FileSpreadsheet,
  Info,
  Layers,
  Loader2,
  MinusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { mastersService } from "@/features/masters/services/masters.service";
import type { CreateMasterInput, MasterRecord } from "@/types/masters.types";

const MASTER_PAGE_LIMIT = 100;

export const SERVICE_PRICING_TEMPLATE_FILENAME = "service_pricing_bulk_upload_template.csv";

export const SERVICE_PRICING_HEADERS = [
  "Service Name",
  "Standard Price",
  "Description",
  "Display Order",
  "Active",
] as const;

async function fetchAllServiceTypes(): Promise<MasterRecord[]> {
  const first = await mastersService.list("service-types", { page: 1, limit: MASTER_PAGE_LIMIT });
  const rows: MasterRecord[] = Array.isArray(first?.data) ? [...first.data] : [];
  const totalPages = Math.min(Number(first?.totalPages ?? 1), 10);
  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        mastersService.list("service-types", { page: i + 2, limit: MASTER_PAGE_LIMIT }),
      ),
    );
    for (const pageRes of rest) {
      if (Array.isArray(pageRes?.data)) rows.push(...pageRes.data);
    }
  }
  return rows;
}

function csvEscape(val: string): string {
  if (/[",\n\r]/.test(val)) return `"${val.replace(/"/g, '""')}"`;
  return val;
}

function triggerCsvDownload(content: string, filename: string): void {
  const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadServicePricingBulkTemplate(): void {
  const sampleRows = [
    ["RO General Service", "499", "Routine filter cleaning, TDS check, and sanitization", "10", "Yes"],
    ["RO Installation", "799", "Standard wall-mount installation and pressure test", "20", "Yes"],
  ];
  const csv = [
    SERVICE_PRICING_HEADERS.map(csvEscape).join(","),
    ...sampleRows.map((r) => r.map(csvEscape).join(",")),
  ].join("\n");
  triggerCsvDownload(csv, SERVICE_PRICING_TEMPLATE_FILENAME);
  toast.success("Service & Pricing Bulk Upload CSV template downloaded!");
}

function parseCsvLines(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && next === "\n") i++;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function normKey(v: string): string {
  return v.trim().toLowerCase().replace(/[^a-z0-9%]/g, "");
}

function parseBool(raw: string, fallback: boolean): boolean {
  const v = raw.trim().toLowerCase();
  if (!v) return fallback;
  if (["yes", "y", "true", "1", "active"].includes(v)) return true;
  if (["no", "n", "false", "0", "inactive"].includes(v)) return false;
  return fallback;
}

function parseNonNegNumber(raw: string): { valid: boolean; value: number } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, value: 0 };
  const n = Number(trimmed.replace(/[,₹\s]/g, ""));
  if (!Number.isFinite(n) || n < 0) return { valid: false, value: 0 };
  return { valid: true, value: n };
}

type ServiceRowStatus = "ready" | "duplicate" | "error";

interface ParsedServiceRow {
  id: string;
  rowNum: number;
  name: string;
  price: number;
  description: string;
  displayOrder: number;
  isActive: boolean;
  hardErrors: string[];
  isDuplicate: boolean;
  duplicateReason?: string;
  include: boolean;
}

function evaluateRowStatus(row: ParsedServiceRow): ServiceRowStatus {
  if (row.hardErrors.length > 0) return "error";
  if (row.isDuplicate) return "duplicate";
  return "ready";
}

interface ServicePricingBulkUploadDialogProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void | Promise<unknown>;
}

export function ServicePricingBulkUploadDialog({
  open,
  onClose,
  onImported,
}: ServicePricingBulkUploadDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState("");
  const [step, setStep] = useState<"upload" | "preview">("upload");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [existingRecords, setExistingRecords] = useState<MasterRecord[]>([]);
  const [rows, setRows] = useState<ParsedServiceRow[]>([]);
  const [filterTab, setFilterTab] = useState<"all" | "ready" | "duplicate" | "error">("all");
  const [importing, setImporting] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    if (!open) {
      setFileName("");
      setFileSize("");
      setStep("upload");
      setSearchQuery("");
      setRows([]);
      setFilterTab("all");
      setProgressText("");
      setDragActive(false);
      return;
    }
    let active = true;
    setLoadingExisting(true);
    fetchAllServiceTypes()
      .then((records) => {
        if (active) setExistingRecords(records);
      })
      .catch(() => {
        if (active) setExistingRecords([]);
      })
      .finally(() => {
        if (active) setLoadingExisting(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  const existingNames = useMemo(() => {
    const set = new Set<string>();
    for (const r of existingRecords) {
      if (r.name) set.add(r.name.trim().toLowerCase());
    }
    return set;
  }, [existingRecords]);

  const processCsvText = (text: string, uploadedName: string) => {
    const csvRows = parseCsvLines(text);
    if (csvRows.length < 2) {
      toast.error("CSV must contain a header row and at least one service row.");
      return;
    }

    const headerMap = new Map<string, number>();
    csvRows[0].forEach((h, i) => headerMap.set(normKey(h), i));
    const col = (r: string[], ...aliases: string[]): string => {
      for (const a of aliases) {
        const idx = headerMap.get(normKey(a));
        if (idx !== undefined && r[idx] !== undefined) return r[idx].trim();
      }
      return "";
    };

    const seenNames = new Set<string>();
    const parsed: ParsedServiceRow[] = [];

    for (let i = 1; i < csvRows.length; i++) {
      const r = csvRows[i];
      const name = col(r, "Service Name", "Service", "Name", "Service Type");
      const priceRes = parseNonNegNumber(
        col(r, "Standard Price", "Price", "Rate", "Charge", "Labor", "Service Charge"),
      );
      const description = col(r, "Description", "Scope", "Notes");
      const orderRes = parseNonNegNumber(col(r, "Display Order", "Order"));
      const isActive = parseBool(col(r, "Active", "Status"), true);

      const hardErrors: string[] = [];
      if (!name) hardErrors.push("Service name is required");
      if (!priceRes.valid) hardErrors.push("Invalid Standard Price");
      if (!orderRes.valid) hardErrors.push("Invalid Display Order");

      let isDuplicate = false;
      let duplicateReason: string | undefined;
      const nLow = name.toLowerCase();
      if (name && existingNames.has(nLow)) {
        isDuplicate = true;
        duplicateReason = "Name exists in DB";
      } else if (name && seenNames.has(nLow)) {
        isDuplicate = true;
        duplicateReason = "Duplicate name in CSV";
      }
      if (name) seenNames.add(nLow);

      const rowObj: ParsedServiceRow = {
        id: `svc-${i}`,
        rowNum: i + 1,
        name: name || "(Empty Name)",
        price: priceRes.value,
        description,
        displayOrder: Math.floor(orderRes.value || 50),
        isActive,
        hardErrors,
        isDuplicate,
        duplicateReason,
        include: false,
      };
      rowObj.include = evaluateRowStatus(rowObj) === "ready";
      parsed.push(rowObj);
    }

    setFileName(uploadedName);
    setRows(parsed);
    setStep("preview");
    setFilterTab("all");
    setSearchQuery("");
  };

  const handleFile = (file?: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please upload a .csv file.");
      return;
    }
    setFileSize(`${(file.size / 1024).toFixed(1)} KB`);
    const reader = new FileReader();
    reader.onload = (ev) => processCsvText(String(ev.target?.result ?? ""), file.name);
    reader.onerror = () => toast.error("Failed to read CSV file.");
    reader.readAsText(file);
  };

  const handleDeleteRow = (rowId: string) => {
    setRows((prev) => prev.filter((r) => r.id !== rowId));
  };

  const handleUpdateRow = (
    rowId: string,
    patch: Partial<Pick<ParsedServiceRow, "name" | "price" | "description" | "isActive">>,
  ) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        const next: ParsedServiceRow = { ...r, ...patch };
        if (patch.name !== undefined) {
          const hardErrors = r.hardErrors.filter((e) => e !== "Service name is required");
          if (!patch.name.trim()) hardErrors.unshift("Service name is required");
          next.hardErrors = hardErrors;
          const nLow = patch.name.trim().toLowerCase();
          next.isDuplicate = Boolean(nLow) && existingNames.has(nLow);
          next.duplicateReason = next.isDuplicate ? "Name exists in DB" : undefined;
        }
        next.include = evaluateRowStatus(next) === "ready";
        return next;
      }),
    );
  };

  const summary = useMemo(() => {
    let ready = 0;
    let duplicates = 0;
    let errors = 0;
    let selected = 0;
    for (const r of rows) {
      const st = evaluateRowStatus(r);
      if (st === "ready") ready++;
      else if (st === "duplicate") duplicates++;
      else errors++;
      if (r.include && st === "ready") selected++;
    }
    return { total: rows.length, ready, duplicates, errors, selected };
  }, [rows]);

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      const st = evaluateRowStatus(r);
      if (filterTab === "ready" && st !== "ready") return false;
      if (filterTab === "duplicate" && st !== "duplicate") return false;
      if (filterTab === "error" && st !== "error") return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.hardErrors.some((e) => e.toLowerCase().includes(q)) ||
        (r.duplicateReason?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [rows, filterTab, searchQuery]);

  const readyVisibleRows = useMemo(
    () => visibleRows.filter((r) => evaluateRowStatus(r) === "ready"),
    [visibleRows],
  );
  const allReadyVisibleSelected =
    readyVisibleRows.length > 0 && readyVisibleRows.every((r) => r.include);

  const handleImport = async () => {
    const toImport = rows.filter((r) => r.include && evaluateRowStatus(r) === "ready");
    if (toImport.length === 0) {
      toast.error("No ready services selected to import.");
      return;
    }

    setImporting(true);
    let createdCount = 0;
    let failedCount = 0;
    let firstError = "";

    try {
      for (let i = 0; i < toImport.length; i++) {
        const r = toImport[i];
        setProgressText(`Importing ${i + 1} of ${toImport.length}…`);
        try {
          const payload: Record<string, unknown> = {
            name: r.name.trim(),
            price: r.price,
            description: r.description || "",
            displayOrder: r.displayOrder,
            isActive: r.isActive,
          };
          await mastersService.create("service-types", payload as unknown as CreateMasterInput);
          createdCount++;
        } catch (err) {
          failedCount++;
          if (!firstError) {
            firstError = err instanceof Error ? err.message : String(err);
          }
        }
      }

      await Promise.resolve(onImported());

      if (failedCount > 0 && createdCount === 0) {
        toast.error(
          firstError ? `Bulk upload failed: ${firstError}` : `Bulk upload failed (${failedCount} errors).`,
        );
      } else {
        const parts = [`${createdCount} created`];
        if (failedCount > 0) parts.push(`${failedCount} failed`);
        toast.success(`Service & Pricing Bulk Upload complete: ${parts.join(", ")}.`);
        onClose();
      }
    } finally {
      setImporting(false);
      setProgressText("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !importing && onClose()}>
      <DialogContent className="sm:max-w-[95vw] sm:max-w-6xl max-h-[88dvh] sm:max-h-[92dvh] flex flex-col p-0 overflow-hidden border-border bg-card shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border/80 px-6 py-4 bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <DialogTitle className="text-lg font-bold tracking-tight text-foreground">
                  Bulk Service &amp; Pricing Import &amp; Preview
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
                  ? "Upload a CSV spreadsheet to bulk import services and standard pricing."
                  : "Review parsed services, check duplicates, edit prices or names inline, and import."}
              </DialogDescription>
            </div>
          </div>

          {step === "preview" && (
            <Button
              variant="outline"
              size="sm"
              disabled={importing}
              onClick={() => {
                setStep("upload");
                setFileName("");
                setFileSize("");
                setRows([]);
                setFilterTab("all");
                setSearchQuery("");
              }}
              className="h-8 text-xs cursor-pointer gap-1.5 border-border hover:bg-accent"
            >
              <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
              Upload Different File
            </Button>
          )}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === "upload" ? (
            <div className="max-w-2xl mx-auto py-6 space-y-6">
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
                onClick={() => !loadingExisting && !importing && fileInputRef.current?.click()}
                className={cn(
                  "relative flex flex-col items-center justify-center p-10 rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200 text-center",
                  dragActive
                    ? "border-primary bg-primary/5 scale-[1.01]"
                    : "border-border/80 hover:border-primary/60 hover:bg-muted/30 bg-muted/10",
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

                <div className="grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary mb-4 shadow-sm">
                  {loadingExisting ? (
                    <Loader2 className="h-8 w-8 animate-spin" />
                  ) : (
                    <Upload className="h-8 w-8" />
                  )}
                </div>

                <h3 className="text-base font-semibold text-foreground mb-1">
                  {loadingExisting
                    ? "Loading existing services…"
                    : "Click to browse or drag and drop your CSV file here"}
                </h3>
                <p className="text-xs text-muted-foreground max-w-sm mb-4">
                  Supports standard comma-separated .csv files. Existing service names are flagged automatically.
                </p>

                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-background border border-border text-xs font-medium text-foreground shadow-sm">
                  <FileSpreadsheet className="h-4 w-4 text-primary" />
                  <span>Accepts: .csv</span>
                </div>
              </div>

              <div className="rounded-xl border border-border/80 bg-muted/20 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Info className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold text-foreground">
                      Expected CSV Format &amp; Columns
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={downloadServicePricingBulkTemplate}
                    className="h-8 text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/10 font-semibold cursor-pointer"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Download Sample CSV Template
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-bold text-foreground flex items-center gap-1">
                      <span>Service Name</span>
                      <span className="text-red-500 font-bold">*</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">e.g. RO General Service</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">Standard Price (₹)</div>
                    <span className="text-[11px] text-muted-foreground">Optional (defaults 0)</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">Description</div>
                    <span className="text-[11px] text-muted-foreground">Scope of service</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">Display Order</div>
                    <span className="text-[11px] text-muted-foreground">Optional sort number</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">Active</div>
                    <span className="text-[11px] text-muted-foreground">Yes / No (default Yes)</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-muted-foreground bg-primary/5 p-2.5 rounded-lg border border-primary/10">
                  <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                  <span>
                    Duplicate service names are skipped automatically, and you can edit names, prices, or descriptions inline before importing.
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Top Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl border border-border bg-background shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-muted-foreground block">
                      Total Services
                    </span>
                    <span className="text-2xl font-bold text-foreground mt-0.5 block">
                      {summary.total}
                    </span>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-muted text-muted-foreground">
                    <Layers className="h-5 w-5" />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 block">
                      Ready &amp; Clean
                    </span>
                    <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                      {summary.ready}
                    </span>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-500/10 text-emerald-600">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-amber-500/20 bg-amber-500/5 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 block">
                      Duplicates
                    </span>
                    <span className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-0.5 block">
                      {summary.duplicates}
                    </span>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-amber-500/10 text-amber-600">
                    <MinusCircle className="h-5 w-5" />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-rose-700 dark:text-rose-400 block">
                      Validation Errors
                    </span>
                    <span className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-0.5 block">
                      {summary.errors}
                    </span>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-rose-500/10 text-rose-600">
                    <XCircle className="h-5 w-5" />
                  </div>
                </div>
              </div>

              {/* Filter Tabs & Search Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                  <button
                    type="button"
                    onClick={() => setFilterTab("all")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0",
                      filterTab === "all"
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    All Rows ({summary.total})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterTab("ready")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5",
                      filterTab === "ready"
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40",
                    )}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Ready ({summary.ready})
                  </button>
                  {summary.duplicates > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilterTab("duplicate")}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5",
                        filterTab === "duplicate"
                          ? "bg-amber-600 text-white shadow-sm"
                          : "text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40",
                      )}
                    >
                      <MinusCircle className="h-3.5 w-3.5" />
                      Duplicates ({summary.duplicates})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setFilterTab("error")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5",
                      filterTab === "error"
                        ? "bg-rose-600 text-white shadow-sm"
                        : "text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40",
                    )}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Errors ({summary.errors})
                  </button>
                </div>

                <div className="relative w-full sm:w-64 shrink-0">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search service, description..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-8 pl-8 text-xs bg-background"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Sticky-Header Editable Validation Table */}
              <div className="rounded-xl border border-border overflow-hidden bg-background shadow-sm">
                <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="sticky top-0 z-20 bg-muted/90 backdrop-blur border-b border-border text-muted-foreground font-semibold">
                      <tr>
                        <th className="p-3 w-10 text-center">
                          <Checkbox
                            checked={allReadyVisibleSelected}
                            disabled={readyVisibleRows.length === 0 || importing}
                            onCheckedChange={(checked) =>
                              setRows((prev) =>
                                prev.map((x) => {
                                  if (evaluateRowStatus(x) !== "ready") return x;
                                  const inView = readyVisibleRows.some((v) => v.id === x.id);
                                  return inView ? { ...x, include: Boolean(checked) } : x;
                                }),
                              )
                            }
                            aria-label="Select all ready"
                          />
                        </th>
                        <th className="p-3 w-10 text-center">#</th>
                        <th className="p-3 min-w-[130px]">Validation Status</th>
                        <th className="p-3 min-w-[200px]">Service Name *</th>
                        <th className="p-3 min-w-[125px]">Standard Price (₹)</th>
                        <th className="p-3 min-w-[240px]">Description</th>
                        <th className="p-3 w-20 text-center">Active</th>
                        <th className="p-3 w-12 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {visibleRows.map((row) => {
                        const st = evaluateRowStatus(row);
                        return (
                          <tr
                            key={row.id}
                            className={cn(
                              "transition-colors",
                              st === "error"
                                ? "bg-rose-500/5 hover:bg-rose-500/10"
                                : st === "duplicate"
                                  ? "opacity-60 bg-muted/20"
                                  : "hover:bg-muted/40",
                            )}
                          >
                            <td className="p-3 text-center align-top">
                              <Checkbox
                                checked={row.include}
                                disabled={st !== "ready" || importing}
                                onCheckedChange={(checked) =>
                                  setRows((prev) =>
                                    prev.map((x) =>
                                      x.id === row.id ? { ...x, include: Boolean(checked) } : x,
                                    ),
                                  )
                                }
                              />
                            </td>
                            <td className="p-3 text-center align-top font-mono text-[11px] text-muted-foreground">
                              {row.rowNum}
                            </td>
                            <td className="p-3 align-top">
                              {st === "ready" && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="h-3 w-3" /> Ready
                                </span>
                              )}
                              {st === "duplicate" && (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-muted border border-border px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                                    <MinusCircle className="h-3 w-3" /> Duplicate
                                  </span>
                                  {row.duplicateReason && (
                                    <div className="text-[10px] text-muted-foreground leading-tight">
                                      • {row.duplicateReason}
                                    </div>
                                  )}
                                </div>
                              )}
                              {st === "error" && (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                                    <AlertCircle className="h-3 w-3" /> Error ({row.hardErrors.length})
                                  </span>
                                  <div className="text-[10px] text-rose-600 dark:text-rose-400 leading-tight">
                                    {row.hardErrors.map((err, i) => (
                                      <div key={i}>• {err}</div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="p-3 align-top">
                              <Input
                                value={row.name === "(Empty Name)" ? "" : row.name}
                                disabled={importing}
                                onChange={(e) => handleUpdateRow(row.id, { name: e.target.value })}
                                placeholder="Service name"
                                className={cn(
                                  "h-8 text-xs bg-background font-medium",
                                  row.hardErrors.includes("Service name is required") &&
                                    "border-rose-500 focus-visible:ring-rose-500",
                                )}
                              />
                            </td>
                            <td className="p-3 align-top">
                              <div className="relative">
                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-muted-foreground">
                                  ₹
                                </span>
                                <Input
                                  type="number"
                                  min={0}
                                  value={row.price}
                                  disabled={importing}
                                  onChange={(e) =>
                                    handleUpdateRow(row.id, {
                                      price: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                  className="h-8 pl-6 text-xs bg-background font-medium"
                                />
                              </div>
                            </td>
                            <td className="p-3 align-top">
                              <Input
                                value={row.description}
                                disabled={importing}
                                onChange={(e) =>
                                  handleUpdateRow(row.id, { description: e.target.value })
                                }
                                placeholder="Scope of service"
                                className="h-8 text-xs bg-background"
                              />
                            </td>
                            <td className="p-3 text-center align-top pt-4">
                              <Checkbox
                                checked={row.isActive}
                                disabled={importing}
                                onCheckedChange={(checked) =>
                                  handleUpdateRow(row.id, { isActive: Boolean(checked) })
                                }
                              />
                            </td>
                            <td className="p-3 align-top text-center">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={importing}
                                onClick={() => handleDeleteRow(row.id)}
                                className="h-7 w-7 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                                title="Delete row"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </td>
                          </tr>
                        );
                      })}

                      {visibleRows.length === 0 && (
                        <tr>
                          <td
                            colSpan={8}
                            className="text-center py-10 text-muted-foreground text-xs italic"
                          >
                            No rows match current tab and search filters.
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

        {/* Modal Footer */}
        <div className="border-t border-border/80 px-6 py-3.5 bg-muted/20 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground">
            {step === "preview" ? (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-foreground">
                  {summary.selected} of {summary.total}
                </span>{" "}
                services ready for import.
                {summary.errors > 0 && (
                  <span className="text-rose-600 dark:text-rose-400 font-medium">
                    ({summary.errors} blocked by validation errors)
                  </span>
                )}
              </div>
            ) : (
              <span>Select or drop a CSV file to begin validation preview.</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={importing}
              className="cursor-pointer"
            >
              Cancel
            </Button>

            {step === "preview" && (
              <Button
                size="sm"
                onClick={() => void handleImport()}
                disabled={importing || summary.selected === 0}
                className="gap-2 font-semibold cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 shadow-md"
              >
                {importing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>{progressText || "Importing…"}</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>
                      Import {summary.selected} Service{summary.selected === 1 ? "" : "s"}
                    </span>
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
