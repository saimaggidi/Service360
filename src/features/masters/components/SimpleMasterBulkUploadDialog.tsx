import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  MinusCircle,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { mastersService } from "@/features/masters/services/masters.service";
import type { CreateMasterInput, MasterRecord, MasterResourceKey } from "@/types/masters.types";

export type BulkMasterKey =
  | "cust-cat"
  | "cust-type"
  | "cust-tag"
  | "lead-src"
  | "amc"
  | "warranty"
  | "brand"
  | "prod-cat";

interface BulkMasterConfig {
  key: BulkMasterKey;
  resource: MasterResourceKey;
  title: string;
  filename: string;
  includeHsn: boolean;
  headers: string[];
  sampleRows: string[][];
}

export const SIMPLE_MASTER_BULK_CONFIGS: Record<BulkMasterKey, BulkMasterConfig> = {
  "cust-cat": {
    key: "cust-cat",
    resource: "customer-categories",
    title: "Customer Category",
    filename: "customer_category_bulk_upload_template.csv",
    includeHsn: false,
    headers: ["Name", "Description"],
    sampleRows: [
      ["Residential", "Individual home customers"],
      ["Commercial", "Offices, shops and small businesses"],
    ],
  },
  "cust-type": {
    key: "cust-type",
    resource: "customer-types",
    title: "Customer Type",
    filename: "customer_type_bulk_upload_template.csv",
    includeHsn: false,
    headers: ["Name", "Description"],
    sampleRows: [
      ["Individual", "B2C walk-in customer"],
      ["Business", "B2B / GST-registered customer"],
    ],
  },
  "cust-tag": {
    key: "cust-tag",
    resource: "customer-tags",
    title: "Customer Tag",
    filename: "customer_tag_bulk_upload_template.csv",
    includeHsn: false,
    headers: ["Name", "Description"],
    sampleRows: [
      ["VIP", "High-value / priority customer"],
      ["Legacy-Servewell", "Migrated from Servewell CRM"],
    ],
  },
  "lead-src": {
    key: "lead-src",
    resource: "lead-sources",
    title: "Lead Source",
    filename: "lead_source_bulk_upload_template.csv",
    includeHsn: false,
    headers: ["Name", "Reference Person", "Reference Phone", "Description"],
    sampleRows: [
      ["Direct Call", "", "", "Direct inbound customer call"],
      ["Referral", "Ramesh", "9876543210", "Existing customer referral"],
    ],
  },
  amc: {
    key: "amc",
    resource: "amc-plans",
    title: "AMC Plan",
    filename: "amc_plan_bulk_upload_template.csv",
    includeHsn: false,
    headers: [
      "Name",
      "Validity Months",
      "Visits",
      "Price",
      "Coverage",
      "Include Under Warranty",
      "Description",
    ],
    sampleRows: [
      ["1 Year AMC", "12", "3", "2500", "Both", "No", "Standard 1-year maintenance contract"],
      ["2 Years AMC", "24", "6", "4500", "Spare Parts", "No", "Extended 2-year AMC plan"],
    ],
  },
  warranty: {
    key: "warranty",
    resource: "warranties",
    title: "Warranty",
    filename: "warranty_bulk_upload_template.csv",
    includeHsn: false,
    headers: ["Name", "Duration", "Coverage", "Visits", "Description"],
    sampleRows: [
      ["1 Year Warranty", "12 Months", "Full product & defects", "2", "Standard 1-year warranty"],
      ["2 Year Warranty", "24 Months", "Parts and labor coverage", "4", "Extended 2-year warranty"],
    ],
  },
  brand: {
    key: "brand",
    resource: "brands",
    title: "Brand",
    filename: "brand_bulk_upload_template.csv",
    includeHsn: false,
    headers: ["Name", "Description"],
    sampleRows: [
      ["Kent", "Water purifiers and kitchen appliances"],
      ["Aquaguard", "RO and UV purification systems"],
    ],
  },
  "prod-cat": {
    key: "prod-cat",
    resource: "product-categories",
    title: "Product Category",
    filename: "product_category_bulk_upload_template.csv",
    includeHsn: true,
    headers: ["Name", "HSN", "Description"],
    sampleRows: [
      ["Water Purifier", "8421", "RO, UV and UF water purifiers"],
      ["Spare Filters", "842199", "Replacement sediment and carbon filters"],
    ],
  },
};

export function isSimpleBulkMasterKey(key: string): key is BulkMasterKey {
  return (
    key === "cust-cat" ||
    key === "cust-type" ||
    key === "cust-tag" ||
    key === "lead-src" ||
    key === "amc" ||
    key === "warranty" ||
    key === "brand" ||
    key === "prod-cat"
  );
}

export function downloadSimpleMasterBulkTemplate(key: BulkMasterKey): void {
  const cfg = SIMPLE_MASTER_BULK_CONFIGS[key];
  const csvContent = [cfg.headers.join(","), ...cfg.sampleRows.map((r) => r.join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", cfg.filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  toast.success(`${cfg.title} CSV template downloaded!`);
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

type RowStatus = "new" | "duplicate" | "error";

interface ParsedMasterItem {
  id: string;
  name: string;
  hsn: string;
  description: string;
  referencePerson?: string;
  referencePhone?: string;
  validityMonths?: number;
  visits?: number;
  price?: number;
  amcCoverage?: "Spare Parts" | "Labor" | "Both" | null;
  includeUnderWarranty?: boolean;
  duration?: string;
  warrantyCoverage?: string;
  extraSummary?: string;
  status: RowStatus;
  error?: string;
  include: boolean;
}

function normalizeAmcCoverage(raw: string): "Spare Parts" | "Labor" | "Both" | null | undefined {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  if (s === "both" || s === "all" || s === "parts & labor" || s === "parts and labor") return "Both";
  if (s === "spare parts" || s === "spares" || s === "parts") return "Spare Parts";
  if (s === "labor" || s === "labour" || s === "service") return "Labor";
  return undefined;
}

function parseBoolYesNo(raw: string): boolean {
  const s = raw.trim().toLowerCase();
  return s === "yes" || s === "y" || s === "true" || s === "1";
}

interface SimpleMasterBulkUploadDialogProps {
  open: boolean;
  masterKey: BulkMasterKey | null;
  onClose: () => void;
  onImported: () => void | Promise<unknown>;
}

export function SimpleMasterBulkUploadDialog({
  open,
  masterKey,
  onClose,
  onImported,
}: SimpleMasterBulkUploadDialogProps) {
  const cfg = masterKey ? SIMPLE_MASTER_BULK_CONFIGS[masterKey] : null;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [existingRecords, setExistingRecords] = useState<MasterRecord[]>([]);
  const [items, setItems] = useState<ParsedMasterItem[]>([]);
  const [importing, setImporting] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    if (!open || !cfg) {
      setFileName("");
      setItems([]);
      setProgressText("");
      setDragActive(false);
      return;
    }
    let active = true;
    setLoadingExisting(true);
    mastersService
      .list(cfg.resource, { page: 1, limit: 100 })
      .then(async (res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? [...res.data] : [];
        const totalPages = Math.min(Number(res?.totalPages ?? 1), 10);
        if (totalPages > 1) {
          const rest = await Promise.all(
            Array.from({ length: totalPages - 1 }, (_, i) =>
              mastersService.list(cfg.resource, { page: i + 2, limit: 100 }),
            ),
          );
          for (const pageRes of rest) {
            if (Array.isArray(pageRes?.data)) rows.push(...pageRes.data);
          }
        }
        if (active) setExistingRecords(rows);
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
  }, [open, cfg?.resource]);

  const existingNames = useMemo(() => {
    const set = new Set<string>();
    for (const r of existingRecords) {
      if (r.name) set.add(r.name.trim().toLowerCase());
    }
    return set;
  }, [existingRecords]);

  const processCsvText = (text: string, uploadedName: string) => {
    if (!cfg) return;
    const rows = parseCsvLines(text);
    if (rows.length < 2) {
      toast.error("CSV file must contain a header row and at least one data row.");
      return;
    }

    const header = rows[0].map((h) => h.trim().toLowerCase().replace(/[^a-z0-9]/g, ""));
    const nameIdx = header.findIndex(
      (h) =>
        h === "name" ||
        h === "brand" ||
        h === "category" ||
        h === "customercategory" ||
        h === "customertype" ||
        h === "type" ||
        h === "customertag" ||
        h === "tag" ||
        h === "leadsource" ||
        h === "source" ||
        h === "reference" ||
        h === "amcplan" ||
        h === "planname" ||
        h === "plan" ||
        h === "warranty" ||
        h === "warrantyname" ||
        h === "productcategory",
    );
    const hsnIdx = header.findIndex((h) => h === "hsn" || h === "hsncode");
    const descIdx = header.findIndex((h) => h === "description" || h === "desc" || h === "notes");
    const refPersonIdx = header.findIndex((h) => h === "referenceperson" || h === "contactperson");
    const refPhoneIdx = header.findIndex((h) => h === "referencephone" || h === "phone" || h === "mobile");
    const validityIdx = header.findIndex((h) => h === "validitymonths" || h === "validity" || h === "months");
    const visitsIdx = header.findIndex((h) => h === "visits" || h === "servicevisits" || h === "freevisits");
    const priceIdx = header.findIndex((h) => h === "price" || h === "amount" || h === "rate");
    const coverageIdx = header.findIndex((h) => h === "coverage" || h === "scope");
    const underWarrIdx = header.findIndex(
      (h) => h === "includeunderwarranty" || h === "underwarranty" || h === "warrantyincluded",
    );
    const durationIdx = header.findIndex((h) => h === "duration" || h === "period");

    if (nameIdx === -1) {
      toast.error('CSV must include a "Name" column header.');
      return;
    }

    const seenInFile = new Set<string>();
    const parsed: ParsedMasterItem[] = [];

    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i];
      const name = (cols[nameIdx] ?? "").trim();
      const hsn = hsnIdx >= 0 ? (cols[hsnIdx] ?? "").trim() : "";
      const description = descIdx >= 0 ? (cols[descIdx] ?? "").trim() : "";

      if (!name) {
        parsed.push({
          id: `row-${i}`,
          name: "(Empty Name)",
          hsn,
          description,
          status: "error",
          error: `Row ${i + 1}: Name is required`,
          include: false,
        });
        continue;
      }

      const norm = name.toLowerCase();
      if (existingNames.has(norm) || seenInFile.has(norm)) {
        parsed.push({
          id: `row-${i}`,
          name,
          hsn,
          description,
          status: "duplicate",
          error: existingNames.has(norm) ? "Already exists" : "Duplicate row in CSV",
          include: false,
        });
        continue;
      }

      if (cfg.includeHsn && hsn.length > 15) {
        parsed.push({
          id: `row-${i}`,
          name,
          hsn,
          description,
          status: "error",
          error: `Row ${i + 1}: HSN max 15 characters`,
          include: false,
        });
        continue;
      }

      const item: ParsedMasterItem = {
        id: `row-${i}`,
        name,
        hsn,
        description,
        status: "new",
        include: true,
      };

      if (cfg.key === "lead-src") {
        const referencePerson = refPersonIdx >= 0 ? (cols[refPersonIdx] ?? "").trim() : "";
        const rawPhone = refPhoneIdx >= 0 ? (cols[refPhoneIdx] ?? "").replace(/\D/g, "") : "";
        const referencePhone = rawPhone.length > 10 ? rawPhone.slice(-10) : rawPhone;
        if (referencePhone && referencePhone.length !== 10) {
          item.status = "error";
          item.include = false;
          item.error = `Row ${i + 1}: Reference Phone must be 10 digits`;
        }
        item.referencePerson = referencePerson;
        item.referencePhone = referencePhone;
        item.extraSummary = [referencePerson, referencePhone].filter(Boolean).join(" · ") || "—";
      } else if (cfg.key === "amc") {
        const rawValidity = validityIdx >= 0 ? (cols[validityIdx] ?? "").trim() : "";
        const rawVisits = visitsIdx >= 0 ? (cols[visitsIdx] ?? "").trim() : "";
        const rawPrice = priceIdx >= 0 ? (cols[priceIdx] ?? "").replace(/[,₹\s]/g, "").trim() : "";
        const rawCov = coverageIdx >= 0 ? (cols[coverageIdx] ?? "").trim() : "";
        const rawUnderWarr = underWarrIdx >= 0 ? (cols[underWarrIdx] ?? "").trim() : "";

        const validityMonths = rawValidity ? Math.round(Number(rawValidity)) : 12;
        const visits = rawVisits ? Math.round(Number(rawVisits)) : 0;
        const price = rawPrice ? Number(rawPrice) : 0;
        const amcCoverage = normalizeAmcCoverage(rawCov);
        const includeUnderWarranty = parseBoolYesNo(rawUnderWarr);

        const errs: string[] = [];
        if (!Number.isFinite(validityMonths) || validityMonths < 1) errs.push("Validity Months >= 1");
        if (!Number.isFinite(visits) || visits < 0) errs.push("Visits >= 0");
        if (!Number.isFinite(price) || price < 0) errs.push("Price >= 0");
        if (amcCoverage === undefined) errs.push('Coverage must be "Spare Parts", "Labor", or "Both"');

        if (errs.length > 0) {
          item.status = "error";
          item.include = false;
          item.error = `Row ${i + 1}: ${errs.join("; ")}`;
        }
        item.validityMonths = validityMonths;
        item.visits = visits;
        item.price = price;
        item.amcCoverage = amcCoverage ?? null;
        item.includeUnderWarranty = includeUnderWarranty;
        item.extraSummary = `${validityMonths}m · ${visits} visits · ₹${price}${amcCoverage ? ` · ${amcCoverage}` : ""}`;
      } else if (cfg.key === "warranty") {
        const duration = durationIdx >= 0 ? (cols[durationIdx] ?? "").trim() : "";
        const warrantyCoverage = coverageIdx >= 0 ? (cols[coverageIdx] ?? "").trim() : "";
        const rawVisits = visitsIdx >= 0 ? (cols[visitsIdx] ?? "").trim() : "";
        const visits = rawVisits ? Math.round(Number(rawVisits)) : undefined;

        const errs: string[] = [];
        if (duration.length > 30) errs.push("Duration max 30 chars");
        if (warrantyCoverage.length > 50) errs.push("Coverage max 50 chars");
        if (visits !== undefined && (!Number.isFinite(visits) || visits < 0)) errs.push("Visits >= 0");

        if (errs.length > 0) {
          item.status = "error";
          item.include = false;
          item.error = `Row ${i + 1}: ${errs.join("; ")}`;
        }
        item.duration = duration;
        item.warrantyCoverage = warrantyCoverage;
        item.visits = visits;
        item.extraSummary =
          [duration, warrantyCoverage, visits !== undefined ? `${visits} visits` : ""]
            .filter(Boolean)
            .join(" · ") || "—";
      }

      if (item.status === "new") seenInFile.add(norm);
      parsed.push(item);
    }

    setFileName(uploadedName);
    setItems(parsed);
  };

  const handleFile = (file?: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please upload a .csv file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => processCsvText(String(ev.target?.result ?? ""), file.name);
    reader.onerror = () => toast.error("Failed to read CSV file.");
    reader.readAsText(file);
  };

  const counts = useMemo(() => {
    let created = 0;
    let duplicates = 0;
    let errors = 0;
    let selected = 0;
    for (const item of items) {
      if (item.status === "new") created++;
      else if (item.status === "duplicate") duplicates++;
      else errors++;
      if (item.include && item.status === "new") selected++;
    }
    return { total: items.length, created, duplicates, errors, selected };
  }, [items]);

  const handleImport = async () => {
    if (!cfg) return;
    const toImport = items.filter((item) => item.include && item.status === "new");
    if (toImport.length === 0) {
      toast.error("No valid rows selected to import.");
      return;
    }

    setImporting(true);
    let createdCount = 0;
    let failedCount = 0;
    let firstError = "";

    try {
      for (let i = 0; i < toImport.length; i++) {
        const item = toImport[i];
        setProgressText(`Importing ${i + 1} of ${toImport.length}…`);
        try {
          const payload: CreateMasterInput = {
            name: item.name,
            description: item.description || null,
            isActive: true,
            ...(cfg.includeHsn && item.hsn ? { hsn: item.hsn } : {}),
          };
          if (cfg.key === "lead-src") {
            if (item.referencePerson) payload.referencePerson = item.referencePerson;
            if (item.referencePhone) payload.referencePhone = item.referencePhone;
          } else if (cfg.key === "amc") {
            payload.validityMonths = item.validityMonths ?? 12;
            payload.visits = item.visits ?? 0;
            payload.price = item.price ?? 0;
            payload.coverage = item.amcCoverage ?? null;
            payload.includeUnderWarranty = Boolean(item.includeUnderWarranty);
          } else if (cfg.key === "warranty") {
            if (item.duration) payload.duration = item.duration;
            if (item.warrantyCoverage) payload.coverage = item.warrantyCoverage;
            if (item.visits !== undefined) payload.visits = item.visits;
          }
          await mastersService.create(cfg.resource, payload);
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
          firstError
            ? `Bulk upload failed: ${firstError}`
            : `Bulk upload failed (${failedCount} error${failedCount > 1 ? "s" : ""}).`,
        );
      } else {
        const parts = [`${createdCount} created`];
        if (failedCount > 0) parts.push(`${failedCount} failed`);
        toast.success(`${cfg.title} Bulk Upload complete: ${parts.join(", ")}.`);
        onClose();
      }
    } finally {
      setImporting(false);
      setProgressText("");
    }
  };

  if (!cfg) return null;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !importing && onClose()}>
      <DialogContent className="max-w-3xl max-h-[88vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            Bulk Upload — {cfg.title}
          </DialogTitle>
          <DialogDescription>
            Upload a CSV with <strong>{cfg.headers.join(", ")}</strong>. Existing records are automatically skipped.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 py-2">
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
            className={cn(
              "rounded-xl border-2 border-dashed p-5 text-center transition-colors",
              dragActive
                ? "border-primary bg-primary/5"
                : "border-border bg-muted/20 hover:bg-muted/35",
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
            <Upload className="h-7 w-7 mx-auto text-primary mb-2" />
            <div className="text-sm font-semibold text-foreground">
              {fileName ? `Loaded: ${fileName}` : "Drop your CSV file here, or click to browse"}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              {loadingExisting
                ? `Loading existing ${cfg.title.toLowerCase()} records…`
                : `Columns: ${cfg.headers.join(", ")}`}
            </div>
            <div className="flex items-center justify-center gap-2 mt-3">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={importing || loadingExisting}
                className="gap-1.5 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                {fileName ? "Choose Another CSV" : "Select CSV File"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => downloadSimpleMasterBulkTemplate(cfg.key)}
                className="gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Download Template
              </Button>
            </div>
          </div>

          {items.length > 0 && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="rounded-lg border bg-card px-3 py-2">
                  <div className="text-muted-foreground">Total Rows</div>
                  <div className="text-base font-bold">{counts.total}</div>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2">
                  <div className="text-emerald-700 dark:text-emerald-300">New</div>
                  <div className="text-base font-bold text-emerald-700 dark:text-emerald-300">
                    {counts.created}
                  </div>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 dark:bg-amber-950/30 px-3 py-2">
                  <div className="text-amber-700 dark:text-amber-300">Duplicates</div>
                  <div className="text-base font-bold text-amber-700 dark:text-amber-300">
                    {counts.duplicates}
                  </div>
                </div>
                <div className="rounded-lg border border-rose-200 bg-rose-50/70 dark:bg-rose-950/30 px-3 py-2">
                  <div className="text-rose-700 dark:text-rose-300">Errors</div>
                  <div className="text-base font-bold text-rose-700 dark:text-rose-300">
                    {counts.errors}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-muted/60 text-muted-foreground">
                    <tr>
                      <th className="w-9 px-3 py-2 text-left"></th>
                      <th className="px-3 py-2 text-left font-semibold">Name</th>
                      {cfg.includeHsn && (
                        <th className="px-3 py-2 text-left font-semibold">HSN</th>
                      )}
                      {(cfg.key === "lead-src" || cfg.key === "amc" || cfg.key === "warranty") && (
                        <th className="px-3 py-2 text-left font-semibold">Details</th>
                      )}
                      <th className="px-3 py-2 text-left font-semibold">Description</th>
                      <th className="px-3 py-2 text-left font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {items.map((item) => (
                      <tr
                        key={item.id}
                        className={cn(
                          "bg-card",
                          item.status === "error" && "bg-rose-50/40 dark:bg-rose-950/20",
                          item.status === "duplicate" && "opacity-65",
                        )}
                      >
                        <td className="px-3 py-2 align-top">
                          <Checkbox
                            checked={item.include}
                            disabled={item.status !== "new" || importing}
                            onCheckedChange={(checked) =>
                              setItems((prev) =>
                                prev.map((row) =>
                                  row.id === item.id ? { ...row, include: Boolean(checked) } : row,
                                ),
                              )
                            }
                          />
                        </td>
                        <td className="px-3 py-2 align-top font-semibold text-foreground">
                          {item.name}
                          {item.error && (
                            <div className="text-[11px] font-normal text-rose-600 mt-0.5">
                              {item.error}
                            </div>
                          )}
                        </td>
                        {cfg.includeHsn && (
                          <td className="px-3 py-2 align-top font-mono text-muted-foreground">
                            {item.hsn || "—"}
                          </td>
                        )}
                        {(cfg.key === "lead-src" || cfg.key === "amc" || cfg.key === "warranty") && (
                          <td className="px-3 py-2 align-top text-muted-foreground whitespace-nowrap">
                            {item.extraSummary || "—"}
                          </td>
                        )}
                        <td className="px-3 py-2 align-top text-muted-foreground">
                          {item.description || "—"}
                        </td>
                        <td className="px-3 py-2 align-top whitespace-nowrap">
                          {item.status === "new" && (
                            <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0 gap-1 text-[10px]">
                              <CheckCircle2 className="h-3 w-3" /> New
                            </Badge>
                          )}
                          {item.status === "duplicate" && (
                            <Badge variant="outline" className="gap-1 text-[10px]">
                              <MinusCircle className="h-3 w-3" /> Duplicate
                            </Badge>
                          )}
                          {item.status === "error" && (
                            <Badge className="bg-rose-100 text-rose-700 hover:bg-rose-100 border-0 gap-1 text-[10px]">
                              <AlertCircle className="h-3 w-3" /> Error
                            </Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <DialogFooter className="border-t pt-3 gap-2">
          <Button variant="outline" onClick={onClose} disabled={importing}>
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            disabled={importing || counts.selected === 0}
            className="gap-1.5"
          >
            {importing && <Loader2 className="h-4 w-4 animate-spin" />}
            {importing
              ? progressText || "Importing…"
              : `Import ${counts.selected} ${cfg.title}${counts.selected === 1 ? "" : "s"}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
