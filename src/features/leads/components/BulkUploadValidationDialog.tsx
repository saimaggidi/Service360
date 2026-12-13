import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  XCircle,
  Trash2,
  Download,
  RefreshCw,
  Search,
  Check,
  X,
  Wand2,
  Info,
  Layers,
  ArrowRight,
  ShieldCheck,
  Filter,
  FileDown,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface ExistingLeadRef {
  id: string;
  customer: string;
  phone: string;
  product?: string;
  status?: string;
}

export interface ParsedLeadItem {
  id: string;
  rowNumber: number;
  customer: string;
  phone: string;
  address: string;
  product: string;
  status: "Interested" | "Quotation Shared" | "Converted" | "Not Interested" | "Follow-up";
  followUp: string;
  source: string;
  dealValue: number;
  notes: string;
  isValid: boolean;
  hasWarning: boolean;
  errors: string[];
  warnings: string[];
  isExcluded: boolean;
  isDuplicateInDB: boolean;
  duplicateDBLeadName?: string;
  isDuplicateInBatch: boolean;
}

interface BulkUploadValidationDialogProps {
  open: boolean;
  onClose: () => void;
  existingLeads: ExistingLeadRef[];
  productCatalog: string[];
  productMrpMap: Record<string, number>;
  onImportLeads: (leads: {
    customer: string;
    phone: string;
    address: string;
    product: string;
    status: "Interested" | "Quotation Shared" | "Converted" | "Not Interested" | "Follow-up";
    followUp: string;
    source: string;
    dealValue: number;
    notes: string;
  }[]) => void;
}

const DEFAULT_SOURCES = [
  "Bulk CSV Upload",
  "WhatsApp",
  "Meta Ads",
  "Google Ads",
  "LinkedIn",
  "Instagram",
  "Website Form",
  "Cold Call",
  "Walk-in",
  "Reference Person",
  "Exhibition",
];

const LEAD_STATUS_OPTIONS: Array<"Interested" | "Quotation Shared" | "Follow-up" | "Converted" | "Not Interested"> = [
  "Interested",
  "Quotation Shared",
  "Follow-up",
  "Converted",
  "Not Interested",
];

// Helper to normalize phone numbers (strip spaces, dashes, +91, leading 0s for 10-digit standard)
function cleanPhoneNumber(phone: string): string {
  if (!phone) return "";
  let digitsOnly = phone.replace(/[^\d+]/g, "");
  if (digitsOnly.startsWith("+91")) {
    digitsOnly = digitsOnly.substring(3);
  } else if (digitsOnly.startsWith("91") && digitsOnly.length === 12) {
    digitsOnly = digitsOnly.substring(2);
  } else if (digitsOnly.startsWith("0") && digitsOnly.length === 11) {
    digitsOnly = digitsOnly.substring(1);
  }
  return digitsOnly.replace(/[^\d]/g, "");
}

// CSV Row Splitter supporting quoted values with commas
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let insideQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (insideQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === "," && !insideQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result.map((col) => col.replace(/^["']|["']$/g, "").trim());
}

export function BulkUploadValidationDialog({
  open,
  onClose,
  existingLeads,
  productCatalog,
  productMrpMap,
  onImportLeads,
}: BulkUploadValidationDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [fileSize, setFileSize] = useState<string>("");
  const [rows, setRows] = useState<ParsedLeadItem[]>([]);
  const [step, setStep] = useState<"upload" | "preview">("upload");
  const [activeTab, setActiveTab] = useState<"all" | "valid" | "warning" | "error" | "excluded">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [duplicateStrategy, setDuplicateStrategy] = useState<"skip" | "allow">("skip");
  const [defaultSource, setDefaultSource] = useState("Bulk CSV Upload");
  const [defaultProduct, setDefaultProduct] = useState(productCatalog[0] || "Aqua Peral Copper RO+CAA");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Reset when dialog opens/closes
  useEffect(() => {
    if (!open) {
      setFile(null);
      setFileName("");
      setFileSize("");
      setRows([]);
      setStep("upload");
      setActiveTab("all");
      setSearchQuery("");
      setIsProcessing(false);
    }
  }, [open]);

  // Download Sample CSV Template
  const handleDownloadSample = () => {
    const headers = [
      "Customer Name",
      "Phone",
      "Address",
      "Product Interest",
      "Status",
      "Follow-up Date",
      "Lead Source",
      "Deal Value",
      "Notes",
    ];
    const sampleRows = [
      [
        "Rajesh Varma",
        "9876543210",
        "Plot 42, Jubilee Hills, Hyderabad",
        productCatalog[0] || "Aqua Peral Copper RO+CAA",
        "Interested",
        new Date().toISOString().split("T")[0],
        "Bulk CSV Upload",
        "24000",
        "Looking for high TDS water purification",
      ],
      [
        "Pooja Sharma",
        "9848011223",
        "Flat 301, Lakeview Apts, Madhapur, Hyderabad",
        productCatalog[1] || "Aqua Grand+ RO UV UF",
        "Quotation Shared",
        new Date().toISOString().split("T")[0],
        "Meta Ads",
        "18500",
        "Requested quote for 2 units",
      ],
      [
        "Venkat Rao",
        "9701234567",
        "D.No 5-4-12, Gandhi Nagar, Warangal",
        productCatalog[2] || "Aqua Bliss RO+UV",
        "Follow-up",
        new Date().toISOString().split("T")[0],
        "WhatsApp",
        "15000",
        "Follow up on Saturday afternoon",
      ],
    ];

    const csvContent = [
      headers.join(","),
      ...sampleRows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "service360_leads_bulk_template.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Sample CSV template downloaded!");
  };

  // Re-run validation logic across all rows
  const validateRows = (
    inputRows: Omit<ParsedLeadItem, "isValid" | "hasWarning" | "errors" | "warnings" | "isDuplicateInDB" | "duplicateDBLeadName" | "isDuplicateInBatch">[]
  ): ParsedLeadItem[] => {
    // Map phone occurrences inside the batch
    const phoneBatchCounts = new Map<string, number>();
    inputRows.forEach((r) => {
      const cleanPhone = cleanPhoneNumber(r.phone);
      if (cleanPhone && cleanPhone.length >= 10) {
        phoneBatchCounts.set(cleanPhone, (phoneBatchCounts.get(cleanPhone) || 0) + 1);
      }
    });

    // Map existing CRM leads for instant duplicate lookup
    const existingPhoneMap = new Map<string, string>();
    existingLeads.forEach((l) => {
      const cleanP = cleanPhoneNumber(l.phone);
      if (cleanP) {
        existingPhoneMap.set(cleanP, l.customer);
      }
    });

    return inputRows.map((r) => {
      const errors: string[] = [];
      const warnings: string[] = [];

      const cleanCustomer = r.customer ? r.customer.trim() : "";
      if (!cleanCustomer) {
        errors.push("Customer Name is required");
      } else if (cleanCustomer.length < 2) {
        warnings.push("Customer Name is very short (< 2 chars)");
      }

      const rawPhone = r.phone ? r.phone.trim() : "";
      const cleanedP = cleanPhoneNumber(rawPhone);

      let isDuplicateInDB = false;
      let duplicateDBLeadName: string | undefined = undefined;
      let isDuplicateInBatch = false;

      if (!rawPhone) {
        errors.push("Phone number is required");
      } else if (cleanedP.length < 10 || cleanedP.length > 13) {
        errors.push("Invalid phone format (must be 10 digits)");
      } else {
        // Check batch duplicate
        if ((phoneBatchCounts.get(cleanedP) || 0) > 1) {
          isDuplicateInBatch = true;
          warnings.push("Duplicate phone number in this CSV file");
        }

        // Check CRM duplicate
        if (existingPhoneMap.has(cleanedP)) {
          isDuplicateInDB = true;
          duplicateDBLeadName = existingPhoneMap.get(cleanedP);
          warnings.push(`Already exists in CRM (Lead: ${duplicateDBLeadName})`);
        }
      }

      // Check product
      if (!r.product) {
        warnings.push("No product specified (will default)");
      }

      const isValid = errors.length === 0;
      const hasWarning = warnings.length > 0;

      return {
        ...r,
        customer: cleanCustomer,
        isValid,
        hasWarning,
        errors,
        warnings,
        isDuplicateInDB,
        duplicateDBLeadName,
        isDuplicateInBatch,
      };
    });
  };

  // Process selected file
  const processFile = (selectedFile: File) => {
    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please upload a valid CSV file (.csv)");
      return;
    }

    setFile(selectedFile);
    setFileName(selectedFile.name);
    setFileSize((selectedFile.size / 1024).toFixed(1) + " KB");

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text || !text.trim()) {
        toast.error("The selected file is empty");
        return;
      }

      const rawLines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      if (rawLines.length <= 1) {
        toast.error("CSV contains only headers or no data rows");
        return;
      }

      const headerCols = parseCSVLine(rawLines[0]).map((h) => h.toLowerCase());

      const customerIdx = headerCols.findIndex(
        (h) => h.includes("customer") || h.includes("client") || h.includes("name")
      );
      const phoneIdx = headerCols.findIndex(
        (h) => h.includes("phone") || h.includes("mobile") || h.includes("contact") || h.includes("cell")
      );
      const addressIdx = headerCols.findIndex(
        (h) => h.includes("address") || h.includes("location") || h.includes("city") || h.includes("area")
      );
      const productIdx = headerCols.findIndex(
        (h) => h.includes("product") || h.includes("model") || h.includes("interest") || h.includes("service")
      );
      const statusIdx = headerCols.findIndex((h) => h.includes("status") || h.includes("stage"));
      const followUpIdx = headerCols.findIndex(
        (h) => h.includes("follow") || h.includes("next") || h.includes("date")
      );
      const sourceIdx = headerCols.findIndex((h) => h.includes("source") || h.includes("channel"));
      const dealValueIdx = headerCols.findIndex(
        (h) => h.includes("deal") || h.includes("value") || h.includes("amount") || h.includes("budget") || h.includes("price")
      );
      const notesIdx = headerCols.findIndex(
        (h) => h.includes("note") || h.includes("remark") || h.includes("comment")
      );

      if (customerIdx === -1 && phoneIdx === -1) {
        toast.error("Could not find 'Customer Name' or 'Phone' column headers in CSV.");
        return;
      }

      const initialRows: Omit<
        ParsedLeadItem,
        "isValid" | "hasWarning" | "errors" | "warnings" | "isDuplicateInDB" | "duplicateDBLeadName" | "isDuplicateInBatch"
      >[] = [];

      for (let i = 1; i < rawLines.length; i++) {
        const cols = parseCSVLine(rawLines[i]);
        if (cols.length === 0 || (cols.length === 1 && cols[0] === "")) continue;

        const customer = customerIdx !== -1 ? cols[customerIdx] || "" : "";
        const phone = phoneIdx !== -1 ? cols[phoneIdx] || "" : "";
        const address = addressIdx !== -1 ? cols[addressIdx] || "Not provided" : "Not provided";
        const product = productIdx !== -1 ? cols[productIdx] || defaultProduct : defaultProduct;

        let status: ParsedLeadItem["status"] = "Interested";
        if (statusIdx !== -1 && cols[statusIdx]) {
          const rawSt = cols[statusIdx].toLowerCase();
          if (rawSt.includes("share") || rawSt.includes("quote") || rawSt.includes("quotation")) {
            status = "Quotation Shared";
          } else if (rawSt.includes("follow")) {
            status = "Follow-up";
          } else if (rawSt.includes("convert") || rawSt.includes("won")) {
            status = "Converted";
          } else if (rawSt.includes("not") || rawSt.includes("lost") || rawSt.includes("reject")) {
            status = "Not Interested";
          }
        }

        let followUp = new Date().toISOString().split("T")[0];
        if (followUpIdx !== -1 && cols[followUpIdx]) {
          const rawDate = cols[followUpIdx].trim();
          if (rawDate.includes("/")) {
            const parts = rawDate.split("/");
            if (parts.length === 3) {
              const y = parts[2].length === 4 ? parts[2] : `20${parts[2]}`;
              const m = parts[1].padStart(2, "0");
              const d = parts[0].padStart(2, "0");
              followUp = `${y}-${m}-${d}`;
            }
          } else if (rawDate.includes("-")) {
            followUp = rawDate;
          }
        }

        const source = sourceIdx !== -1 && cols[sourceIdx] ? cols[sourceIdx] : defaultSource;

        let dealValue = productMrpMap[product] || 24000;
        if (dealValueIdx !== -1 && cols[dealValueIdx]) {
          const parsedVal = Number(cols[dealValueIdx].replace(/[^\d.]/g, ""));
          if (!isNaN(parsedVal) && parsedVal > 0) {
            dealValue = parsedVal;
          }
        }

        const notes = notesIdx !== -1 && cols[notesIdx] ? cols[notesIdx] : `Imported via Bulk CSV (${selectedFile.name})`;

        initialRows.push({
          id: `preview_row_${i}_${Date.now()}`,
          rowNumber: i,
          customer,
          phone,
          address,
          product,
          status,
          followUp,
          source,
          dealValue,
          notes,
          isExcluded: false,
        });
      }

      if (initialRows.length === 0) {
        toast.error("No data rows found to process");
        return;
      }

      const validated = validateRows(initialRows);
      setRows(validated);
      setStep("preview");
      toast.success(`Parsed ${validated.length} rows from ${selectedFile.name}`);
    };

    reader.onerror = () => {
      toast.error("Failed to read CSV file");
    };

    reader.readAsText(selectedFile);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      processFile(selected);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      processFile(droppedFile);
    }
  };

  // Row field inline editor updater
  const handleUpdateRowField = <K extends keyof ParsedLeadItem>(id: string, field: K, value: ParsedLeadItem[K]) => {
    setRows((prev) => {
      const updated = prev.map((r) => (r.id === id ? { ...r, [field]: value } : r));
      return validateRows(updated);
    });
  };

  // Toggle single row exclusion
  const handleToggleExclude = (id: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, isExcluded: !r.isExcluded } : r))
    );
  };

  // Delete row from preview table
  const handleDeleteRow = (id: string) => {
    setRows((prev) => {
      const filtered = prev.filter((r) => r.id !== id);
      return validateRows(filtered);
    });
    toast.info("Row removed from import list");
  };

  // Quick Action: Auto-Format / Clean Phone Numbers
  const handleAutoCleanPhones = () => {
    let changedCount = 0;
    setRows((prev) => {
      const updated = prev.map((r) => {
        const cleaned = cleanPhoneNumber(r.phone);
        if (cleaned !== r.phone) {
          changedCount++;
          return { ...r, phone: cleaned };
        }
        return r;
      });
      return validateRows(updated);
    });
    if (changedCount > 0) {
      toast.success(`Standardized & cleaned ${changedCount} phone numbers`);
    } else {
      toast.info("All phone numbers are already formatted");
    }
  };

  // Quick Action: Apply batch default source
  const handleApplyDefaultSource = (source: string) => {
    setDefaultSource(source);
    setRows((prev) => {
      const updated = prev.map((r) => ({ ...r, source }));
      return validateRows(updated);
    });
    toast.success(`Applied source "${source}" to all rows`);
  };

  // Quick Action: Apply batch default product to empty/all
  const handleApplyDefaultProduct = (product: string) => {
    setDefaultProduct(product);
    const calculatedMrp = productMrpMap[product] || 24000;
    setRows((prev) => {
      const updated = prev.map((r) => ({
        ...r,
        product,
        dealValue: r.dealValue === 24000 || r.dealValue === 0 ? calculatedMrp : r.dealValue,
      }));
      return validateRows(updated);
    });
    toast.success(`Applied product "${product}" to all rows`);
  };

  // Select / Deselect in current view
  const handleToggleSelectAllInView = (checked: boolean) => {
    const targetIds = new Set(filteredRows.map((r) => r.id));
    setRows((prev) =>
      prev.map((r) => (targetIds.has(r.id) ? { ...r, isExcluded: !checked } : r))
    );
  };

  // Exclude all error rows
  const handleExcludeAllErrors = () => {
    setRows((prev) =>
      prev.map((r) => (!r.isValid ? { ...r, isExcluded: true } : r))
    );
    toast.info("Excluded all rows with validation errors");
  };

  // Export Error Report
  const handleDownloadErrorReport = () => {
    const errorRows = rows.filter((r) => !r.isValid || r.hasWarning);
    if (errorRows.length === 0) {
      toast.info("No errors or warnings found!");
      return;
    }

    const headers = [
      "Row Number",
      "Customer Name",
      "Phone",
      "Product",
      "Validation Status",
      "Errors",
      "Warnings",
    ];

    const reportLines = [
      headers.join(","),
      ...errorRows.map((r) => [
        `"Row #${r.rowNumber}"`,
        `"${(r.customer || "").replace(/"/g, '""')}"`,
        `"${(r.phone || "").replace(/"/g, '""')}"`,
        `"${(r.product || "").replace(/"/g, '""')}"`,
        `"${r.isValid ? "Warning" : "Error"}"`,
        `"${r.errors.join("; ").replace(/"/g, '""')}"`,
        `"${r.warnings.join("; ").replace(/"/g, '""')}"`,
      ].join(",")),
    ].join("\n");

    const blob = new Blob([reportLines], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `validation_errors_${fileName || "leads"}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Error & Warning report downloaded!");
  };

  // Metrics calculation
  const totalRowsCount = rows.length;
  const validRowsCount = rows.filter((r) => r.isValid && !r.hasWarning).length;
  const warningRowsCount = rows.filter((r) => r.isValid && r.hasWarning).length;
  const errorRowsCount = rows.filter((r) => !r.isValid).length;
  const excludedRowsCount = rows.filter((r) => r.isExcluded).length;

  // Filtered rows for active tab + search
  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      // Tab filter
      if (activeTab === "valid" && (!r.isValid || r.hasWarning || r.isExcluded)) return false;
      if (activeTab === "warning" && (!r.hasWarning || !r.isValid || r.isExcluded)) return false;
      if (activeTab === "error" && (r.isValid || r.isExcluded)) return false;
      if (activeTab === "excluded" && !r.isExcluded) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchCustomer = r.customer.toLowerCase().includes(q);
        const matchPhone = r.phone.includes(q);
        const matchProduct = r.product.toLowerCase().includes(q);
        const matchErrors = r.errors.some((e) => e.toLowerCase().includes(q));
        const matchWarnings = r.warnings.some((w) => w.toLowerCase().includes(q));
        return matchCustomer || matchPhone || matchProduct || matchErrors || matchWarnings;
      }

      return true;
    });
  }, [rows, activeTab, searchQuery]);

  // Leads ready to be imported
  const readyToImportLeads = useMemo(() => {
    return rows.filter((r) => {
      if (r.isExcluded) return false;
      if (!r.isValid) return false;
      if (duplicateStrategy === "skip" && (r.isDuplicateInDB || r.isDuplicateInBatch)) {
        // If batch duplicate, keep only the first occurrence
        const firstMatching = rows.find(
          (other) => cleanPhoneNumber(other.phone) === cleanPhoneNumber(r.phone) && other.isValid && !other.isExcluded
        );
        if (firstMatching && firstMatching.id !== r.id) {
          return false;
        }
        if (r.isDuplicateInDB) return false;
      }
      return true;
    });
  }, [rows, duplicateStrategy]);

  // Final Import Handler
  const handleFinalImport = () => {
    if (readyToImportLeads.length === 0) {
      toast.error("No valid leads available to import. Please resolve errors or uncheck exclusions.");
      return;
    }

    setIsProcessing(true);

    try {
      const payload = readyToImportLeads.map((r) => ({
        customer: r.customer.trim(),
        phone: cleanPhoneNumber(r.phone),
        address: r.address || "Not provided",
        product: r.product || defaultProduct,
        status: r.status,
        followUp: r.followUp,
        source: r.source || defaultSource,
        dealValue: r.dealValue || productMrpMap[r.product] || 24000,
        notes: r.notes || `Bulk uploaded via CSV (${fileName})`,
      }));

      onImportLeads(payload);

      const skippedCount = totalRowsCount - readyToImportLeads.length;
      toast.success(
        `Successfully imported ${readyToImportLeads.length} leads! ${
          skippedCount > 0 ? `(${skippedCount} skipped/excluded)` : ""
        }`
      );

      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Failed to import leads. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const isAllInViewSelected =
    filteredRows.length > 0 && filteredRows.every((r) => !r.isExcluded);

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-[95vw] sm:max-w-6xl max-h-[88dvh] sm:max-h-[92dvh] flex flex-col p-0 overflow-hidden border-border bg-card shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border/80 px-6 py-4 bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-lg font-bold tracking-tight text-foreground">
                  Bulk Lead Import & Validation Preview
                </DialogTitle>
                {step === "preview" && (
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary border border-primary/20">
                    {fileName} ({fileSize})
                  </span>
                )}
              </div>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {step === "upload"
                  ? "Upload a CSV spreadsheet to bulk import leads into your CRM database."
                  : "Review parsed leads, resolve validation errors, filter duplicates, and import with confidence."}
              </DialogDescription>
            </div>
          </div>

          {step === "preview" && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setStep("upload");
                  setFile(null);
                  setRows([]);
                }}
                className="h-8 text-xs cursor-pointer gap-1.5 border-border hover:bg-accent"
              >
                <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
                Upload Different File
              </Button>
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === "upload" ? (
            /* STEP 1: FILE DROPZONE & TEMPLATE INSTRUCTIONS */
            <div className="max-w-2xl mx-auto py-6 space-y-6">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "relative flex flex-col items-center justify-center p-10 rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200 text-center",
                  isDragging
                    ? "border-primary bg-primary/5 scale-[1.01]"
                    : "border-border/80 hover:border-primary/60 hover:bg-muted/30 bg-muted/10"
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={handleFileInputChange}
                />

                <div className="grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary mb-4 shadow-sm">
                  <Upload className="h-8 w-8" />
                </div>

                <h3 className="text-base font-semibold text-foreground mb-1">
                  Click to browse or drag and drop your CSV file here
                </h3>
                <p className="text-xs text-muted-foreground max-w-sm mb-4">
                  Supports standard comma-separated .csv files. Maximum 2,000 leads per upload.
                </p>

                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-background border border-border text-xs font-medium text-foreground shadow-sm">
                  <FileSpreadsheet className="h-4 w-4 text-primary" />
                  <span>Accepts: .csv</span>
                </div>
              </div>

              {/* Sample Template & Guidelines Card */}
              <div className="rounded-xl border border-border/80 bg-muted/20 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Info className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold text-foreground">
                      Expected CSV Format & Columns
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadSample}
                    className="h-8 text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/10 font-semibold cursor-pointer"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Download Sample CSV Template
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-bold text-foreground flex items-center gap-1">
                      <span>Customer Name</span>
                      <span className="text-red-500 font-bold">*</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">e.g. John Doe</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-bold text-foreground flex items-center gap-1">
                      <span>Phone / Mobile</span>
                      <span className="text-red-500 font-bold">*</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">10-digit number</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">Address</div>
                    <span className="text-[11px] text-muted-foreground">Door, Street, City</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">Product Interest</div>
                    <span className="text-[11px] text-muted-foreground">e.g. Aqua Peral Copper</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">Lead Status</div>
                    <span className="text-[11px] text-muted-foreground">Interested / Follow-up</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">Follow-up Date</div>
                    <span className="text-[11px] text-muted-foreground">YYYY-MM-DD</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">Lead Source</div>
                    <span className="text-[11px] text-muted-foreground">e.g. WhatsApp, Meta</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <div className="font-semibold text-foreground">Deal Value (â‚¹)</div>
                    <span className="text-[11px] text-muted-foreground">Target budget â‚¹</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-muted-foreground bg-primary/5 p-2.5 rounded-lg border border-primary/10">
                  <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                  <span>
                    Our validation engine will automatically inspect every row for duplicate phone numbers in your CRM database and allow inline editing to fix issues before saving!
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* STEP 2: PREVIEW & VALIDATION GRID */
            <div className="space-y-4">
              {/* Top Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl border border-border bg-background shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-muted-foreground block">Total Records</span>
                    <span className="text-2xl font-bold text-foreground mt-0.5 block">
                      {totalRowsCount}
                    </span>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-muted text-muted-foreground">
                    <Layers className="h-5 w-5" />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 block">
                      Valid & Clean
                    </span>
                    <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                      {validRowsCount}
                    </span>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-500/10 text-emerald-600">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-amber-500/20 bg-amber-500/5 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 block">
                      Warnings / Duplicates
                    </span>
                    <span className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-0.5 block">
                      {warningRowsCount}
                    </span>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-amber-500/10 text-amber-600">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-rose-700 dark:text-rose-400 block">
                      Validation Errors
                    </span>
                    <span className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-0.5 block">
                      {errorRowsCount}
                    </span>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-rose-500/10 text-rose-600">
                    <XCircle className="h-5 w-5" />
                  </div>
                </div>
              </div>

              {/* Batch Configuration & Quick Action Strip */}
              <div className="rounded-xl border border-border bg-muted/20 p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  {/* Duplicate Phone Policy */}
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-muted-foreground whitespace-nowrap">
                      Duplicate Phone Action:
                    </span>
                    <Select
                      value={duplicateStrategy}
                      onValueChange={(val) => setDuplicateStrategy(val as "skip" | "allow")}
                    >
                      <SelectTrigger className="h-8 text-xs bg-background border-border w-[175px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="skip">Skip Duplicates</SelectItem>
                        <SelectItem value="allow">Allow All (As New)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Batch Default Source */}
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-muted-foreground whitespace-nowrap">
                      Apply Source:
                    </span>
                    <Select
                      value={defaultSource}
                      onValueChange={handleApplyDefaultSource}
                    >
                      <SelectTrigger className="h-8 text-xs bg-background border-border w-[150px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DEFAULT_SOURCES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Batch Default Product */}
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-muted-foreground whitespace-nowrap">
                      Apply Product:
                    </span>
                    <Select
                      value={defaultProduct}
                      onValueChange={handleApplyDefaultProduct}
                    >
                      <SelectTrigger className="h-8 text-xs bg-background border-border w-[180px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {productCatalog.map((p) => (
                          <SelectItem key={p} value={p}>
                            {p}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAutoCleanPhones}
                    className="h-8 text-xs gap-1.5 cursor-pointer border-border hover:bg-accent"
                    title="Strip special characters and format to standard 10 digits"
                  >
                    <Wand2 className="h-3.5 w-3.5 text-primary" />
                    Auto-Clean Phones
                  </Button>

                  {errorRowsCount > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleExcludeAllErrors}
                      className="h-8 text-xs gap-1.5 cursor-pointer border-rose-200 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    >
                      <X className="h-3.5 w-3.5" />
                      Exclude {errorRowsCount} Error Rows
                    </Button>
                  )}

                  {(errorRowsCount > 0 || warningRowsCount > 0) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDownloadErrorReport}
                      className="h-8 text-xs gap-1.5 cursor-pointer border-border hover:bg-accent"
                    >
                      <Download className="h-3.5 w-3.5 text-muted-foreground" />
                      Export Error Log
                    </Button>
                  )}
                </div>
              </div>

              {/* Tabs and Search Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                {/* Filter Tabs */}
                <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab("all")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0",
                      activeTab === "all"
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-muted"
                    )}
                  >
                    All Rows ({totalRowsCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("valid")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5",
                      activeTab === "valid"
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                    )}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Valid ({validRowsCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("warning")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5",
                      activeTab === "warning"
                        ? "bg-amber-600 text-white shadow-sm"
                        : "text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                    )}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Warnings ({warningRowsCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("error")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5",
                      activeTab === "error"
                        ? "bg-rose-600 text-white shadow-sm"
                        : "text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    )}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Errors ({errorRowsCount})
                  </button>
                  {excludedRowsCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("excluded")}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0",
                        activeTab === "excluded"
                          ? "bg-muted-foreground text-background shadow-sm"
                          : "text-muted-foreground hover:bg-muted"
                      )}
                    >
                      Excluded ({excludedRowsCount})
                    </button>
                  )}
                </div>

                {/* Search in preview */}
                <div className="relative w-full sm:w-64 shrink-0">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search name, phone, error..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-8 pl-8 text-xs bg-background"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Editable Validation Table */}
              <div className="rounded-xl border border-border overflow-hidden bg-background shadow-sm">
                <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="sticky top-0 z-20 bg-muted/90 backdrop-blur border-b border-border text-muted-foreground font-semibold">
                      <tr>
                        <th className="p-3 w-10 text-center">
                          <Checkbox
                            checked={isAllInViewSelected}
                            onCheckedChange={(checked) =>
                              handleToggleSelectAllInView(Boolean(checked))
                            }
                            aria-label="Select all"
                          />
                        </th>
                        <th className="p-3 w-12 text-center">#</th>
                        <th className="p-3 w-36">Validation Status</th>
                        <th className="p-3 min-w-[160px]">Customer Name *</th>
                        <th className="p-3 min-w-[140px]">Phone Number *</th>
                        <th className="p-3 min-w-[180px]">Product Interest</th>
                        <th className="p-3 min-w-[130px]">Status</th>
                        <th className="p-3 min-w-[125px]">Follow-up Date</th>
                        <th className="p-3 min-w-[150px]">Address</th>
                        <th className="p-3 min-w-[100px]">Deal Value</th>
                        <th className="p-3 w-12 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {filteredRows.map((r) => {
                        const hasErrors = !r.isValid;
                        const hasWarnings = r.hasWarning;
                        const isExcluded = r.isExcluded;

                        return (
                          <tr
                            key={r.id}
                            className={cn(
                              "transition-colors group",
                              isExcluded
                                ? "opacity-50 bg-muted/20"
                                : hasErrors
                                ? "bg-rose-500/5 hover:bg-rose-500/10"
                                : hasWarnings
                                ? "bg-amber-500/5 hover:bg-amber-500/10"
                                : "hover:bg-muted/40"
                            )}
                          >
                            {/* Checkbox */}
                            <td className="p-3 text-center">
                              <Checkbox
                                checked={!isExcluded}
                                onCheckedChange={() => handleToggleExclude(r.id)}
                                aria-label="Toggle inclusion"
                              />
                            </td>

                            {/* Row # */}
                            <td className="p-3 text-center font-mono text-[11px] text-muted-foreground">
                              {r.rowNumber}
                            </td>

                            {/* Status Badge */}
                            <td className="p-3">
                              {hasErrors ? (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                                    <XCircle className="h-3 w-3" />
                                    Error ({r.errors.length})
                                  </span>
                                  <div className="text-[10px] text-rose-600 dark:text-rose-400 leading-tight">
                                    {r.errors.map((err, i) => (
                                      <div key={i}>â€¢ {err}</div>
                                    ))}
                                  </div>
                                </div>
                              ) : hasWarnings ? (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                    <AlertTriangle className="h-3 w-3" />
                                    Warning
                                  </span>
                                  <div className="text-[10px] text-amber-700 dark:text-amber-400 leading-tight">
                                    {r.warnings.map((warn, i) => (
                                      <div key={i}>â€¢ {warn}</div>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Ready
                                </span>
                              )}
                            </td>

                            {/* Customer Name */}
                            <td className="p-3">
                              <Input
                                value={r.customer}
                                onChange={(e) =>
                                  handleUpdateRowField(r.id, "customer", e.target.value)
                                }
                                placeholder="Customer Name"
                                className={cn(
                                  "h-8 text-xs bg-background font-medium",
                                  !r.customer.trim() && "border-rose-500 focus-visible:ring-rose-500"
                                )}
                              />
                            </td>

                            {/* Phone */}
                            <td className="p-3">
                              <Input
                                value={r.phone}
                                onChange={(e) =>
                                  handleUpdateRowField(r.id, "phone", e.target.value)
                                }
                                placeholder="10-digit phone"
                                className={cn(
                                  "h-8 text-xs font-mono bg-background",
                                  (cleanPhoneNumber(r.phone).length < 10 || cleanPhoneNumber(r.phone).length > 13) &&
                                    "border-rose-500 focus-visible:ring-rose-500",
                                  (r.isDuplicateInDB || r.isDuplicateInBatch) &&
                                    "border-amber-500 focus-visible:ring-amber-500"
                                )}
                              />
                            </td>

                            {/* Product */}
                            <td className="p-3">
                              <Select
                                value={r.product}
                                onValueChange={(val) => {
                                  handleUpdateRowField(r.id, "product", val);
                                  if (productMrpMap[val]) {
                                    handleUpdateRowField(r.id, "dealValue", productMrpMap[val]);
                                  }
                                }}
                              >
                                <SelectTrigger className="h-8 text-xs bg-background">
                                  <SelectValue placeholder="Select Product" />
                                </SelectTrigger>
                                <SelectContent>
                                  {productCatalog.map((p) => (
                                    <SelectItem key={p} value={p}>
                                      {p}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </td>

                            {/* Status */}
                            <td className="p-3">
                              <Select
                                value={r.status}
                                onValueChange={(val) =>
                                  handleUpdateRowField(r.id, "status", val as ParsedLeadItem["status"])
                                }
                              >
                                <SelectTrigger className="h-8 text-xs bg-background">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {LEAD_STATUS_OPTIONS.map((st) => (
                                    <SelectItem key={st} value={st}>
                                      {st}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </td>

                            {/* Follow-up Date */}
                            <td className="p-3">
                              <Input
                                type="date"
                                value={r.followUp}
                                onChange={(e) =>
                                  handleUpdateRowField(r.id, "followUp", e.target.value)
                                }
                                className="h-8 text-xs bg-background"
                              />
                            </td>

                            {/* Address */}
                            <td className="p-3">
                              <Input
                                value={r.address}
                                onChange={(e) =>
                                  handleUpdateRowField(r.id, "address", e.target.value)
                                }
                                placeholder="Address"
                                className="h-8 text-xs bg-background"
                              />
                            </td>

                            {/* Deal Value */}
                            <td className="p-3">
                              <div className="relative">
                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-muted-foreground">
                                  â‚¹
                                </span>
                                <Input
                                  type="number"
                                  value={r.dealValue}
                                  onChange={(e) =>
                                    handleUpdateRowField(
                                      r.id,
                                      "dealValue",
                                      Number(e.target.value) || 0
                                    )
                                  }
                                  className="h-8 pl-6 text-xs bg-background font-medium"
                                />
                              </div>
                            </td>

                            {/* Actions */}
                            <td className="p-3 text-center">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteRow(r.id)}
                                className="h-7 w-7 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                                title="Delete row"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </td>
                          </tr>
                        );
                      })}

                      {filteredRows.length === 0 && (
                        <tr>
                          <td
                            colSpan={11}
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
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">
                  {readyToImportLeads.length} of {totalRowsCount}
                </span>{" "}
                leads ready for import.
                {errorRowsCount > 0 && (
                  <span className="text-rose-600 dark:text-rose-400 font-medium">
                    ({errorRowsCount} blocked by validation errors)
                  </span>
                )}
                {duplicateStrategy === "skip" && (warningRowsCount > 0) && (
                  <span className="text-amber-600 dark:text-amber-400 font-medium">
                    â€¢ Duplicate phone numbers will be skipped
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
              className="cursor-pointer"
            >
              Cancel
            </Button>

            {step === "preview" && (
              <Button
                size="sm"
                onClick={handleFinalImport}
                disabled={readyToImportLeads.length === 0 || isProcessing}
                className="gap-2 font-semibold cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 shadow-md"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Importing...</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Import {readyToImportLeads.length} Leads</span>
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

