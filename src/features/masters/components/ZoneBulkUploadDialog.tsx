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
  Merge,
  MinusCircle,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { mastersService } from "@/features/masters/services/masters.service";
import type { MasterRecord } from "@/types/masters.types";

export const ZONE_BULK_TEMPLATE_FILENAME = "zone_main_area_bulk_upload_template.csv";

export function downloadZoneBulkTemplate(): void {
  const headers = ["Zone", "Main Areas", "Description"];
  const sampleRows = [
    ["North Zone", '"Secunderabad, Begumpet, Ameerpet"', "Covers North Hyderabad areas"],
    ["South Zone", '"Banjara Hills, Jubilee Hills, Mehdipatnam"', "Covers South Hyderabad areas"],
  ];
  const csvContent = [headers.join(","), ...sampleRows.map((r) => r.join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", ZONE_BULK_TEMPLATE_FILENAME);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  toast.success("Zone & Main Area CSV template downloaded!");
}

/** RFC-4180 compliant single-line CSV parser supporting quoted fields and escaped quotes. */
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

function splitMainAreas(raw: string): string[] {
  if (!raw) return [];
  const parts = raw
    .split(/[,+;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    const key = p.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(p);
    }
  }
  return out;
}

type ZoneRowStatus = "new" | "merge" | "skip" | "error";

interface ParsedZoneItem {
  id: string;
  zoneName: string;
  mainAreas: string[];
  newAreasToAdd: string[];
  mergedAreas: string[];
  description: string;
  existingId?: string;
  existingAreas: string[];
  status: ZoneRowStatus;
  error?: string;
  include: boolean;
}

interface ZoneBulkUploadDialogProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void | Promise<unknown>;
}

export function ZoneBulkUploadDialog({
  open,
  onClose,
  onImported,
}: ZoneBulkUploadDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>("");
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [existingZones, setExistingZones] = useState<MasterRecord[]>([]);
  const [items, setItems] = useState<ParsedZoneItem[]>([]);
  const [importing, setImporting] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [dragActive, setDragActive] = useState(false);

  // Load full active/inactive locations list when opened so duplicate/merge detection works across all pages
  useEffect(() => {
    if (!open) {
      setFileName("");
      setItems([]);
      setProgressText("");
      setDragActive(false);
      return;
    }
    let active = true;
    setLoadingExisting(true);
    mastersService
      .list("locations", { page: 1, limit: 100 })
      .then(async (res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? [...res.data] : [];
        const totalPages = Math.min(Number(res?.totalPages ?? 1), 10);
        if (totalPages > 1) {
          const rest = await Promise.all(
            Array.from({ length: totalPages - 1 }, (_, i) =>
              mastersService.list("locations", { page: i + 2, limit: 100 }),
            ),
          );
          for (const pageRes of rest) {
            if (Array.isArray(pageRes?.data)) rows.push(...pageRes.data);
          }
        }
        if (active) setExistingZones(rows);
      })
      .catch(() => {
        if (active) setExistingZones([]);
      })
      .finally(() => {
        if (active) setLoadingExisting(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  const existingByName = useMemo(() => {
    const map = new Map<string, MasterRecord>();
    for (const z of existingZones) {
      if (z.name) map.set(z.name.trim().toLowerCase(), z);
    }
    return map;
  }, [existingZones]);

  const processCsvText = (text: string, uploadedName: string) => {
    const rows = parseCsvLines(text);
    if (rows.length < 2) {
      toast.error("CSV file must contain a header row and at least one data row.");
      return;
    }

    const header = rows[0].map((h) => h.trim().toLowerCase().replace(/[^a-z0-9]/g, ""));
    const zoneIdx = header.findIndex((h) => h === "zone" || h === "zonename" || h === "name");
    const areaIdx = header.findIndex(
      (h) => h === "mainareas" || h === "mainarea" || h === "areas" || h === "area",
    );
    const descIdx = header.findIndex((h) => h === "description" || h === "desc" || h === "notes");

    if (zoneIdx === -1) {
      toast.error('CSV must include a "Zone" column header.');
      return;
    }

    // Group multiple rows belonging to the same Zone (case-insensitive)
    const grouped = new Map<
      string,
      { zoneName: string; areas: string[]; areaKeys: Set<string>; description: string }
    >();
    const errorItems: ParsedZoneItem[] = [];

    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i];
      const rawZone = (cols[zoneIdx] ?? "").trim();
      const rawAreas = areaIdx >= 0 ? (cols[areaIdx] ?? "").trim() : "";
      const rawDesc = descIdx >= 0 ? (cols[descIdx] ?? "").trim() : "";

      if (!rawZone) {
        errorItems.push({
          id: `err-${i}`,
          zoneName: "(Empty Zone)",
          mainAreas: splitMainAreas(rawAreas),
          newAreasToAdd: [],
          mergedAreas: [],
          description: rawDesc,
          existingAreas: [],
          status: "error",
          error: `Row ${i + 1}: Zone name is required`,
          include: false,
        });
        continue;
      }

      const key = rawZone.toLowerCase();
      const entry = grouped.get(key) ?? {
        zoneName: rawZone,
        areas: [],
        areaKeys: new Set<string>(),
        description: "",
      };

      for (const area of splitMainAreas(rawAreas)) {
        const ak = area.toLowerCase();
        if (!entry.areaKeys.has(ak)) {
          entry.areaKeys.add(ak);
          entry.areas.push(area);
        }
      }
      if (!entry.description && rawDesc) {
        entry.description = rawDesc;
      }
      grouped.set(key, entry);
    }

    const parsed: ParsedZoneItem[] = [];
    let idx = 0;
    for (const [key, entry] of grouped.entries()) {
      const existing = existingByName.get(key);
      if (!existing) {
        const desc =
          entry.description ||
          (entry.areas.length > 0 ? `Covers: ${entry.areas.join(", ")}` : "");
        parsed.push({
          id: `zone-${idx++}`,
          zoneName: entry.zoneName,
          mainAreas: entry.areas,
          newAreasToAdd: entry.areas,
          mergedAreas: entry.areas,
          description: desc,
          existingAreas: [],
          status: "new",
          include: true,
        });
      } else {
        const existingMainAreas = (existing as MasterRecord & { mainAreas?: string[]; meta?: { mainAreas?: string[] } }).mainAreas
          ?? (existing as MasterRecord & { meta?: { mainAreas?: string[] } }).meta?.mainAreas;
        const existingMetaAreas: string[] = Array.isArray(existingMainAreas)
          ? existingMainAreas.map((s) => String(s).trim()).filter(Boolean)
          : existing.description
            ? existing.description
                .replace(/^Covers:\s*/i, "")
                .split(/\s*[+,]\s*/)
                .map((s) => s.trim())
                .filter(Boolean)
            : [];
        const existingKeys = new Set(existingMetaAreas.map((a) => a.trim().toLowerCase()));
        const newAreasToAdd = entry.areas.filter((a) => !existingKeys.has(a.toLowerCase()));
        const mergedAreas = [...existingMetaAreas, ...newAreasToAdd];
        const status: ZoneRowStatus = newAreasToAdd.length > 0 ? "merge" : "skip";
        parsed.push({
          id: `zone-${idx++}`,
          zoneName: existing.name || entry.zoneName,
          mainAreas: entry.areas,
          newAreasToAdd,
          mergedAreas,
          description:
            entry.description ||
            (mergedAreas.length > 0 ? `Covers: ${mergedAreas.join(", ")}` : existing.description || ""),
          existingId: existing.id,
          existingAreas: existingMetaAreas,
          status,
          include: status === "merge",
        });
      }
    }

    setFileName(uploadedName);
    setItems([...parsed, ...errorItems]);
  };

  const handleFile = (file?: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please upload a .csv file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result ?? "");
      processCsvText(content, file.name);
    };
    reader.onerror = () => toast.error("Failed to read CSV file.");
    reader.readAsText(file);
  };

  const counts = useMemo(() => {
    let created = 0;
    let merged = 0;
    let skipped = 0;
    let errors = 0;
    let selected = 0;
    for (const item of items) {
      if (item.status === "new") created++;
      else if (item.status === "merge") merged++;
      else if (item.status === "skip") skipped++;
      else errors++;
      if (item.include && (item.status === "new" || item.status === "merge")) selected++;
    }
    return { total: items.length, created, merged, skipped, errors, selected };
  }, [items]);

  const handleImport = async () => {
    const toImport = items.filter(
      (item) => item.include && (item.status === "new" || item.status === "merge"),
    );
    if (toImport.length === 0) {
      toast.error("No valid zones selected to import.");
      return;
    }

    setImporting(true);
    let createdCount = 0;
    let updatedCount = 0;
    let failedCount = 0;
    let firstError = "";

    try {
      for (let i = 0; i < toImport.length; i++) {
        const item = toImport[i];
        setProgressText(`Importing ${i + 1} of ${toImport.length}…`);
        try {
          const payload = {
            name: item.zoneName,
            description: item.description || null,
            isActive: true,
            mainAreas: item.mergedAreas,
          };
          if (item.status === "new") {
            await mastersService.create("locations", payload);
            createdCount++;
          } else if (item.status === "merge" && item.existingId) {
            await mastersService.update("locations", item.existingId, payload);
            updatedCount++;
          }
        } catch (err) {
          failedCount++;
          if (!firstError) {
            firstError = err instanceof Error ? err.message : String(err);
          }
        }
      }

      await Promise.resolve(onImported());

      const parts: string[] = [];
      if (createdCount > 0) parts.push(`${createdCount} created`);
      if (updatedCount > 0) parts.push(`${updatedCount} updated`);
      if (failedCount > 0) parts.push(`${failedCount} failed`);

      if (failedCount > 0 && createdCount === 0 && updatedCount === 0) {
        toast.error(
          firstError
            ? `Bulk upload failed: ${firstError}`
            : `Bulk upload failed (${failedCount} error${failedCount > 1 ? "s" : ""}).`,
        );
      } else {
        toast.success(`Zone Bulk Upload complete: ${parts.join(", ")}.`);
        onClose();
      }
    } finally {
      setImporting(false);
      setProgressText("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !importing && onClose()}>
      <DialogContent className="max-w-3xl max-h-[88vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            Bulk Upload — Zone &amp; Main Areas
          </DialogTitle>
          <DialogDescription>
            Upload a CSV with <strong>Zone</strong>, <strong>Main Areas</strong> (comma / + separated), and optional <strong>Description</strong>. Existing zones automatically merge only new main areas.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 py-2">
          {/* Upload Dropzone */}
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
                ? "Loading existing zones for duplicate check…"
                : "Columns: Zone, Main Areas, Description (multiple rows for the same Zone auto-merge)"}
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
                onClick={downloadZoneBulkTemplate}
                className="gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Download Template
              </Button>
            </div>
          </div>

          {/* Summary KPI Strip */}
          {items.length > 0 && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="rounded-lg border bg-card px-3 py-2">
                  <div className="text-muted-foreground">Total Zones</div>
                  <div className="text-base font-bold">{counts.total}</div>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2">
                  <div className="text-emerald-700 dark:text-emerald-300">New Zones</div>
                  <div className="text-base font-bold text-emerald-700 dark:text-emerald-300">
                    {counts.created}
                  </div>
                </div>
                <div className="rounded-lg border border-blue-200 bg-blue-50/70 dark:bg-blue-950/30 px-3 py-2">
                  <div className="text-blue-700 dark:text-blue-300">Merge Existing</div>
                  <div className="text-base font-bold text-blue-700 dark:text-blue-300">
                    {counts.merged}
                  </div>
                </div>
                <div className="rounded-lg border border-rose-200 bg-rose-50/70 dark:bg-rose-950/30 px-3 py-2">
                  <div className="text-rose-700 dark:text-rose-300">Skipped / Errors</div>
                  <div className="text-base font-bold text-rose-700 dark:text-rose-300">
                    {counts.skipped + counts.errors}
                  </div>
                </div>
              </div>

              {/* Preview Table */}
              <div className="rounded-lg border overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-muted/60 text-muted-foreground">
                    <tr>
                      <th className="w-9 px-3 py-2 text-left"></th>
                      <th className="px-3 py-2 text-left font-semibold">Zone</th>
                      <th className="px-3 py-2 text-left font-semibold">Main Areas</th>
                      <th className="px-3 py-2 text-left font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {items.map((item) => {
                      const selectable = item.status === "new" || item.status === "merge";
                      return (
                        <tr
                          key={item.id}
                          className={cn(
                            "bg-card",
                            item.status === "error" && "bg-rose-50/40 dark:bg-rose-950/20",
                            item.status === "skip" && "opacity-60",
                          )}
                        >
                          <td className="px-3 py-2 align-top">
                            <Checkbox
                              checked={item.include}
                              disabled={!selectable || importing}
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
                            {item.zoneName}
                            {item.error && (
                              <div className="text-[11px] font-normal text-rose-600 mt-0.5">
                                {item.error}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2 align-top">
                            <div className="flex flex-wrap gap-1">
                              {(item.status === "merge" ? item.newAreasToAdd : item.mainAreas).map(
                                (area) => (
                                  <Badge
                                    key={area}
                                    variant="secondary"
                                    className="text-[10px] font-medium"
                                  >
                                    {item.status === "merge" ? `+ ${area}` : area}
                                  </Badge>
                                ),
                              )}
                              {item.status === "merge" && item.existingAreas.length > 0 && (
                                <span className="text-[10px] text-muted-foreground self-center ml-1">
                                  ({item.existingAreas.length} existing kept)
                                </span>
                              )}
                              {item.mainAreas.length === 0 && (
                                <span className="text-[11px] text-muted-foreground italic">
                                  No main areas
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2 align-top whitespace-nowrap">
                            {item.status === "new" && (
                              <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0 gap-1 text-[10px]">
                                <CheckCircle2 className="h-3 w-3" /> New
                              </Badge>
                            )}
                            {item.status === "merge" && (
                              <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-0 gap-1 text-[10px]">
                                <Merge className="h-3 w-3" /> Merge Areas
                              </Badge>
                            )}
                            {item.status === "skip" && (
                              <Badge variant="outline" className="gap-1 text-[10px]">
                                <MinusCircle className="h-3 w-3" /> No New Areas
                              </Badge>
                            )}
                            {item.status === "error" && (
                              <Badge className="bg-rose-100 text-rose-700 hover:bg-rose-100 border-0 gap-1 text-[10px]">
                                <AlertCircle className="h-3 w-3" /> Error
                              </Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })}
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
              : `Import ${counts.selected} Zone${counts.selected === 1 ? "" : "s"}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
