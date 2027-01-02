import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import JSZip from "jszip";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { apiClient, unwrapApiData } from "@/services/api/api-client";
import {
  AlertCircle,
  CheckCircle2,
  FileArchive,
  FileSpreadsheet,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import {
  MIGRATION_MODULE_SPECS,
  chunkRowsForModule,
  generateMigrationBatchTag,
  parseCsvFile,
  type DetectedMigrationFile,
  type MigrationModuleKey,
} from "./zip-migration.utils";

interface StepState {
  status: "idle" | "validating" | "validated" | "running" | "done" | "error" | "skipped";
  progressText?: string;
  toInsert?: number;
  toUpdate?: number;
  inserted?: number;
  updated?: number;
  errorCount?: number;
  message?: string;
}

interface BatchRow {
  importSource: string;
  customers: number;
  customerProducts: number;
  amcContracts: number;
  invoices: number;
  serviceRequests: number;
  paymentReceipts?: number;
  total: number;
  lastUpdated: number;
}

export function DataMigrationPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [archiveName, setArchiveName] = useState("");
  const [detectedFiles, setDetectedFiles] = useState<DetectedMigrationFile[]>([]);
  const [isReading, setIsReading] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [stepStates, setStepStates] = useState<Record<string, StepState>>({});
  const [lastBatchTag, setLastBatchTag] = useState<string | null>(null);

  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [loadingBatches, setLoadingBatches] = useState(false);
  const [rollbackTarget, setRollbackTarget] = useState<BatchRow | null>(null);
  const [rollingBack, setRollingBack] = useState(false);

  const loadBatches = useCallback(async () => {
    setLoadingBatches(true);
    try {
      const raw = await apiClient.get<{ data?: BatchRow[] } | BatchRow[]>("/api/migration/batches");
      const data = unwrapApiData<BatchRow[]>(raw);
      setBatches(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load import batches.");
    } finally {
      setLoadingBatches(false);
    }
  }, []);

  useEffect(() => {
    void loadBatches();
  }, [loadBatches]);

  const runnableFiles = useMemo(() => {
    return detectedFiles
      .filter((f): f is DetectedMigrationFile & { moduleKey: MigrationModuleKey } => f.moduleKey !== null)
      .sort((a, b) => MIGRATION_MODULE_SPECS[a.moduleKey].order - MIGRATION_MODULE_SPECS[b.moduleKey].order);
  }, [detectedFiles]);

  const ignoredFiles = useMemo(
    () => detectedFiles.filter((f) => f.moduleKey === null),
    [detectedFiles],
  );

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setIsReading(true);
    setStepStates({});
    setLastBatchTag(null);
    const parsed: DetectedMigrationFile[] = [];

    try {
      const names: string[] = [];
      for (const file of Array.from(fileList)) {
        names.push(file.name);
        if (file.name.toLowerCase().endsWith(".zip")) {
          const zip = await JSZip.loadAsync(file);
          const csvEntries = Object.values(zip.files).filter(
            (e) =>
              !e.dir &&
              e.name.toLowerCase().endsWith(".csv") &&
              !e.name.includes("__MACOSX"),
          );
          for (const entry of csvEntries) {
            const text = await entry.async("string");
            const baseName = entry.name.split("/").pop() || entry.name;
            parsed.push(parseCsvFile(baseName, text));
          }
        } else if (file.name.toLowerCase().endsWith(".csv")) {
          const text = await file.text();
          parsed.push(parseCsvFile(file.name, text));
        }
      }
      setArchiveName(names.join(", "));
      setDetectedFiles(parsed);
      if (!parsed.length) {
        toast.error("No CSV files found in the selected file(s).");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not read ZIP/CSV file.");
    } finally {
      setIsReading(false);
    }
  };

  const handleDryRun = async () => {
    if (!runnableFiles.length) return;
    setIsValidating(true);
    try {
      for (const file of runnableFiles) {
        const spec = MIGRATION_MODULE_SPECS[file.moduleKey];
        setStepStates((prev) => ({
          ...prev,
          [file.fileName]: { status: "validating", progressText: "Validating..." },
        }));

        let toInsert = 0;
        let toUpdate = 0;
        let errorCount = 0;
        try {
          const chunks = chunkRowsForModule(file.moduleKey, file.rows, Math.max(spec.chunkSize, 2000));
          for (let i = 0; i < chunks.length; i++) {
            const raw = await apiClient.post<
              { data?: { toInsert?: number; toUpdate?: number; errors?: unknown[] } } | Record<string, unknown>
            >(spec.endpoint, {
              mode: "dry_run",
              ...(spec.extraBody ?? {}),
              rows: chunks[i],
            });
            const data = unwrapApiData<{ toInsert?: number; toUpdate?: number; errors?: unknown[] }>(raw);
            toInsert += Number(data?.toInsert ?? 0);
            toUpdate += Number(data?.toUpdate ?? 0);
            errorCount += Array.isArray(data?.errors) ? data.errors.length : 0;
          }
          setStepStates((prev) => ({
            ...prev,
            [file.fileName]: { status: "validated", toInsert, toUpdate, errorCount },
          }));
        } catch (err) {
          setStepStates((prev) => ({
            ...prev,
            [file.fileName]: {
              status: "error",
              message: err instanceof Error ? err.message : "Validation failed",
            },
          }));
        }
      }
      toast.success("Dry-run validation finished. Review results before starting import.");
    } finally {
      setIsValidating(false);
    }
  };

  const handleRunImport = async () => {
    if (!runnableFiles.length) return;
    const batchTag = generateMigrationBatchTag();
    setLastBatchTag(batchTag);
    setIsRunning(true);
    let customersFailed = false;

    try {
      for (const file of runnableFiles) {
        if (customersFailed && file.moduleKey !== "historical_invoices") {
          setStepStates((prev) => ({
            ...prev,
            [file.fileName]: {
              status: "skipped",
              message: "Skipped because Customers step failed",
            },
          }));
          continue;
        }

        const spec = MIGRATION_MODULE_SPECS[file.moduleKey];
        setStepStates((prev) => ({
          ...prev,
          [file.fileName]: { status: "running", progressText: "Starting..." },
        }));

        let totalInserted = 0;
        let totalUpdated = 0;
        let totalErrors = 0;

        try {
          const chunks = chunkRowsForModule(file.moduleKey, file.rows, spec.chunkSize);
          for (let i = 0; i < chunks.length; i++) {
            setStepStates((prev) => ({
              ...prev,
              [file.fileName]: {
                status: "running",
                progressText: `Batch ${i + 1} / ${chunks.length}`,
              },
            }));

            const raw = await apiClient.post<
              {
                data?: {
                  inserted?: number;
                  updated?: number;
                  errors?: unknown[];
                };
              } | Record<string, unknown>
            >(spec.endpoint, {
              mode: "commit",
              importSource: batchTag,
              ...(spec.extraBody ?? {}),
              rows: chunks[i],
            });
            const data = unwrapApiData<{
              inserted?: number;
              updated?: number;
              errors?: unknown[];
            }>(raw);
            totalInserted += Number(data?.inserted ?? 0);
            totalUpdated += Number(data?.updated ?? 0);
            totalErrors += Array.isArray(data?.errors) ? data.errors.length : 0;
          }

          setStepStates((prev) => ({
            ...prev,
            [file.fileName]: {
              status: "done",
              inserted: totalInserted,
              updated: totalUpdated,
              errorCount: totalErrors,
            },
          }));
        } catch (err) {
          setStepStates((prev) => ({
            ...prev,
            [file.fileName]: {
              status: "error",
              message: err instanceof Error ? err.message : "Step failed",
            },
          }));
          if (file.moduleKey === "customers") {
            customersFailed = true;
            toast.error("Customers import failed — stopped dependent steps to prevent broken links.");
          }
        }
      }
      if (!customersFailed) {
        toast.success(`Global import finished with batch tag "${batchTag}".`);
      }
      void loadBatches();
    } finally {
      setIsRunning(false);
    }
  };

  const handleConfirmRollback = async () => {
    if (!rollbackTarget) return;
    setRollingBack(true);
    try {
      const raw = await apiClient.post<{
        success?: boolean;
        message?: string;
        data?: { deleted?: Record<string, number> };
      }>("/api/migration/rollback", {
        importSource: rollbackTarget.importSource,
      });
      const res = raw as {
        success?: boolean;
        message?: string;
        data?: { deleted?: Record<string, number> };
      };
      if (res?.success === false) {
        throw new Error(res.message || "Rollback failed.");
      }
      const deleted = res?.data?.deleted;
      const totalRemoved = deleted
        ? Object.values(deleted).reduce((sum, n) => sum + Number(n || 0), 0)
        : rollbackTarget.total;
      toast.success(
        `Rolled back "${rollbackTarget.importSource}" (${totalRemoved} record(s) removed).`,
      );
      setRollbackTarget(null);
      void loadBatches();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Rollback failed.");
    } finally {
      setRollingBack(false);
    }
  };

  return (
    <AppShell
      title="Data Migration Center"
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadBatches()}
          disabled={loadingBatches}
          className="cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 mr-1.5 ${loadingBatches ? "animate-spin" : ""}`} />
          Refresh Batches
        </Button>
      }
    >
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileArchive className="h-5 w-5 text-primary" />
              Global ZIP / Multi-CSV Import
            </CardTitle>
            <CardDescription>
              Drop one <strong>.zip</strong> archive (or multiple CSV files). The system auto-detects each file from its headers, orders them automatically (Customers → AMC → Opening Dues → Reminders → History → Invoices), and tags the whole run with one batch ID for <strong>one-click rollback</strong>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept=".zip,.csv,application/zip,text/csv"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleFilesSelected(e.target.files);
                e.target.value = "";
              }}
            />
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border-2 border-dashed bg-muted/20 p-6">
              <div className="flex items-center gap-3">
                <Upload className="h-8 w-8 text-primary/70 shrink-0" />
                <div>
                  <p className="text-sm font-medium">
                    {archiveName || "Select a .zip archive or multiple .csv files"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Upload Masters &amp; Inventory CSVs first before running Customers / AMC / Services / Invoices.
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={isReading || isRunning}
                className="cursor-pointer shrink-0"
              >
                {isReading ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                ) : (
                  <FileArchive className="h-4 w-4 mr-1.5" />
                )}
                {archiveName ? "Change File(s)" : "Choose ZIP / CSVs"}
              </Button>
            </div>

            {runnableFiles.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">
                    Execution Queue ({runnableFiles.length} file{runnableFiles.length > 1 ? "s" : ""} in dependency order)
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleDryRun()}
                      disabled={isRunning || isValidating}
                      className="cursor-pointer"
                    >
                      {isValidating ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                          Validating...
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-4 w-4 mr-1.5" />
                          Validate (Dry Run)
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => void handleRunImport()}
                      disabled={isRunning || isValidating}
                      className="cursor-pointer"
                    >
                      {isRunning ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                          Running Import...
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 mr-1.5" />
                          Start Global Import
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                <div className="divide-y rounded-xl border bg-card">
                  {runnableFiles.map((f, idx) => {
                    const spec = MIGRATION_MODULE_SPECS[f.moduleKey];
                    const st = stepStates[f.fileName];
                    return (
                      <div key={`${f.fileName}-${idx}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <Badge variant="secondary" className="font-mono text-xs shrink-0">
                            {idx + 1}
                          </Badge>
                          <FileSpreadsheet className="h-4 w-4 text-primary shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">
                              {spec.label}{" "}
                              <span className="text-xs font-normal text-muted-foreground">({f.fileName})</span>
                            </p>
                            <p className="text-xs text-muted-foreground">{f.rowCount.toLocaleString("en-IN")} rows</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          {!st && <Badge variant="outline">Ready</Badge>}
                          {st?.status === "validating" && (
                            <Badge variant="secondary" className="gap-1">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              {st.progressText || "Validating..."}
                            </Badge>
                          )}
                          {st?.status === "validated" && (
                            <Badge variant="outline" className="border-sky-300 text-sky-700 gap-1">
                              <ShieldCheck className="h-3 w-3" />
                              {st.toInsert} new · {st.toUpdate} upd
                              {st.errorCount ? ` · ${st.errorCount} err` : ""}
                            </Badge>
                          )}
                          {st?.status === "skipped" && (
                            <Badge variant="outline" className="border-amber-300 text-amber-700 gap-1">
                              {st.message || "Skipped"}
                            </Badge>
                          )}
                          {st?.status === "running" && (
                            <Badge variant="secondary" className="gap-1">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              {st.progressText || "Running..."}
                            </Badge>
                          )}
                          {st?.status === "done" && (
                            <Badge className="bg-emerald-600 hover:bg-emerald-600 gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              +{st.inserted} new · {st.updated} upd
                              {st.errorCount ? ` · ${st.errorCount} skipped` : ""}
                            </Badge>
                          )}
                          {st?.status === "error" && (
                            <Badge variant="destructive" className="gap-1">
                              <AlertCircle className="h-3 w-3" />
                              {st.message || "Error"}
                            </Badge>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {lastBatchTag && (
                  <p className="text-xs text-muted-foreground">
                    Batch Tag: <span className="font-mono font-medium text-foreground">{lastBatchTag}</span> — you can roll back this entire upload below if needed.
                  </p>
                )}
              </div>
            )}

            {ignoredFiles.length > 0 && (
              <div className="rounded-xl border bg-muted/20 p-4 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">
                  Skipped / Manual Steps ({ignoredFiles.length})
                </p>
                <div className="space-y-1.5 text-xs">
                  {ignoredFiles.map((f, i) => (
                    <div key={`${f.fileName}-${i}`} className="flex items-center justify-between gap-3">
                      <span className="font-mono truncate">{f.fileName}</span>
                      <span className="text-muted-foreground shrink-0">{f.ignoredReason}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Import Batches & One-Click Rollback */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <RotateCcw className="h-4 w-4 text-rose-600" />
              Import History &amp; One-Click Rollback
            </CardTitle>
            <CardDescription>
              Every bulk upload (single module or ZIP) is grouped by its batch tag. Rolling back soft-deletes rows in reverse dependency order without touching manually created records.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingBatches ? (
              <div className="flex items-center justify-center py-8 text-sm text-muted-foreground gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading import batches...
              </div>
            ) : batches.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                No bulk-imported batches found for this organization.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="py-2 pr-4 font-medium">Batch Tag</th>
                      <th className="py-2 px-3 font-medium text-right">Customers</th>
                      <th className="py-2 px-3 font-medium text-right">Equipment</th>
                      <th className="py-2 px-3 font-medium text-right">AMC</th>
                      <th className="py-2 px-3 font-medium text-right">Invoices / Dues</th>
                      <th className="py-2 px-3 font-medium text-right">Services</th>
                      <th className="py-2 px-3 font-medium text-right">Receipts</th>
                      <th className="py-2 px-3 font-medium text-right">Total</th>
                      <th className="py-2 pl-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {batches.map((b) => (
                      <tr key={b.importSource}>
                        <td className="py-2.5 pr-4 font-mono text-xs">{b.importSource}</td>
                        <td className="py-2.5 px-3 text-right">{b.customers}</td>
                        <td className="py-2.5 px-3 text-right">{b.customerProducts}</td>
                        <td className="py-2.5 px-3 text-right">{b.amcContracts}</td>
                        <td className="py-2.5 px-3 text-right">{b.invoices}</td>
                        <td className="py-2.5 px-3 text-right">{b.serviceRequests}</td>
                        <td className="py-2.5 px-3 text-right">{b.paymentReceipts ?? 0}</td>
                        <td className="py-2.5 px-3 text-right font-semibold">{b.total}</td>
                        <td className="py-2.5 pl-3 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setRollbackTarget(b)}
                            className="h-8 text-xs text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5 mr-1" />
                            Rollback
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={Boolean(rollbackTarget)} onOpenChange={(o) => !o && setRollbackTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-rose-600">
              <ShieldAlert className="h-5 w-5" />
              Roll Back Batch &ldquo;{rollbackTarget?.importSource}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will safely remove <strong>{rollbackTarget?.total}</strong> imported record(s)
              across Customers, Equipment, AMC, Invoices/Dues, and Service Calls tagged with{" "}
              <code className="font-mono">{rollbackTarget?.importSource}</code>. Manually created
              records will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={rollingBack}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={rollingBack}
              onClick={(e) => {
                e.preventDefault();
                void handleConfirmRollback();
              }}
              className="bg-rose-600 hover:bg-rose-700"
            >
              {rollingBack ? "Rolling back..." : "Yes, Roll Back Batch"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
