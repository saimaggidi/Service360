import {
  chunkList,
  createHeaderGetter,
  normalizeCsvHeader,
  parseCsvLines,
} from "../../lib/csv-utils.ts";

export type MigrationModuleKey =
  | "customers"
  | "amc_contracts"
  | "opening_dues"
  | "service_reminders"
  | "service_history"
  | "historical_invoices"
  | "payment_receipts";

export interface MigrationModuleSpec {
  key: MigrationModuleKey;
  order: number;
  label: string;
  endpoint: string;
  chunkSize: number;
  extraBody?: Record<string, unknown>;
}

export const MIGRATION_MODULE_SPECS: Record<MigrationModuleKey, MigrationModuleSpec> = {
  customers: {
    key: "customers",
    order: 1,
    label: "Customers",
    endpoint: "/api/customers/bulk-import",
    chunkSize: 250,
  },
  amc_contracts: {
    key: "amc_contracts",
    order: 2,
    label: "AMC / Warranty / Equipment",
    endpoint: "/api/amc-contracts/bulk-import",
    chunkSize: 250,
  },
  opening_dues: {
    key: "opening_dues",
    order: 3,
    label: "Opening Dues",
    endpoint: "/api/payments/dues/bulk-import",
    chunkSize: 250,
  },
  service_reminders: {
    key: "service_reminders",
    order: 4,
    label: "Service Reminders",
    endpoint: "/api/customer-service-requests/bulk-import",
    chunkSize: 250,
    extraBody: { importMode: "reminder" },
  },
  service_history: {
    key: "service_history",
    order: 5,
    label: "Service History",
    endpoint: "/api/customer-service-requests/bulk-import",
    chunkSize: 250,
    extraBody: { importMode: "history" },
  },
  historical_invoices: {
    key: "historical_invoices",
    order: 6,
    label: "Historical Invoices",
    endpoint: "/api/invoices/bulk-import",
    chunkSize: 500,
  },
  payment_receipts: {
    key: "payment_receipts",
    order: 7,
    label: "Payment Receipts",
    endpoint: "/api/payments/receipts/bulk-import",
    chunkSize: 250,
  },
};

export interface DetectedMigrationFile {
  fileName: string;
  moduleKey: MigrationModuleKey | null;
  ignoredReason: string | null;
  rowCount: number;
  rows: Record<string, unknown>[];
}

export function generateMigrationBatchTag(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 6);
  return `zip_${y}${m}${day}_${rand}`;
}

export function detectMigrationModule(
  fileName: string,
  headerRow: string[],
): { key: MigrationModuleKey | null; reason: string | null } {
  const f = fileName.toLowerCase();
  const h = new Set(headerRow.map(normalizeCsvHeader));
  const hasAny = (...aliases: string[]) => aliases.some((a) => h.has(normalizeCsvHeader(a)));

  if (f.includes("quarantine") || f.includes("anomal") || f.includes("review_log")) {
    return { key: null, reason: "Review / anomaly log (skipped automatically)" };
  }

  // Master / inventory CSVs detected so user gets clear guidance instead of silent ignore
  if (hasAny("Main Areas") && hasAny("Zone") && !hasAny("Customer Full Name", "Customer Name")) {
    return { key: null, reason: "Upload in Masters → Zone & Main Area first" };
  }
  if (f.includes("product_categories") || f.includes("brands") || f.includes("02_") || f.includes("03_")) {
    return { key: null, reason: "Upload in Masters first" };
  }
  if (
    f.includes("04_products") ||
    f.includes("04_inventory_products") ||
    f.includes("05_spare_parts") ||
    f.includes("05_inventory_spare_parts") ||
    f.includes("06_services") ||
    f.includes("06_inventory_service_pricing")
  ) {
    return { key: null, reason: "Upload in Inventory → More → Bulk Upload first" };
  }

  if (f.includes("installment")) {
    return { key: null, reason: "Installment dues file (review / import separately)" };
  }

  // 0. Payment Receipts (14_payment_receipts)
  if (
    f.includes("receipt") ||
    f.includes("payment_receipt") ||
    (hasAny("Paid Date") && hasAny("Receipt No.", "Receipt No") && hasAny("Paid Amount"))
  ) {
    return { key: "payment_receipts", reason: null };
  }

  // 1. Historical Invoices
  if (hasAny("Invoice No.", "Invoice No", "Invoice Number") && hasAny("Invoice Date", "NET Total")) {
    return { key: "historical_invoices", reason: null };
  }

  // 2. Service Reminders
  if (hasAny("Next Due Date") && hasAny("Contract Type", "Service Count")) {
    return { key: "service_reminders", reason: null };
  }

  // 3. AMC / Warranty / Contracts
  if (
    hasAny("Module Type", "Vyavastha Module Type", "Recommended Plan") ||
    (hasAny("Serial ID") && hasAny("Start Date") && hasAny("End Date"))
  ) {
    return { key: "amc_contracts", reason: null };
  }

  // 4. Opening Dues vs Service History (both can share Servewell Calls Report headers)
  if (hasAny("Calls Ref.", "Calls Ref", "Call Reg. Date") && hasAny("Balance Amt", "Total Amt")) {
    if (f.includes("history") || f.includes("archive") || f.includes("10_calls") || f.includes("11_service")) {
      return { key: "service_history", reason: null };
    }
    if (f.includes("due") || f.includes("balance") || f.includes("09_due")) {
      return { key: "opening_dues", reason: null };
    }
    return { key: "service_history", reason: null };
  }

  // 5. Customers
  if (
    hasAny("Customer Full Name", "Servewell_Key", "External Key", "External Customer Key") &&
    hasAny("Phone Number", "Phone", "Mobile") &&
    hasAny("Zone", "Main Area", "Full Address")
  ) {
    return { key: "customers", reason: null };
  }

  return { key: null, reason: "Unrecognized CSV format (skipped)" };
}

export function parseRowsForModule(
  moduleKey: MigrationModuleKey,
  lines: string[][],
): Record<string, unknown>[] {
  if (lines.length < 2) return [];
  const col = createHeaderGetter(lines[0]);
  const out: Record<string, unknown>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const r = lines[i];
    if (r.every((c) => !String(c || "").trim())) continue;
    const rowNum = i + 1;

    if (moduleKey === "customers") {
      out.push({
        rowNum,
        externalRef: col(r, "External Key", "Servewell_Key", "External Customer Key", "Customer Key") || null,
        segment: col(r, "Segment") || null,
        name: col(r, "Customer Full Name", "Customer Name", "Name") || null,
        phone: col(r, "Phone Number", "Phone", "Mobile") || null,
        altPhone: col(r, "Alternative Contact", "Alt Phone", "Alternate Phone") || null,
        email: col(r, "Email ID", "Email") || null,
        gstin: col(r, "GSTIN", "GST Number") || null,
        customerType: col(r, "Customer Type") || null,
        customerCategory: col(r, "Customer Category", "Category") || null,
        customerTag: col(r, "Customer Tag", "Tag") || null,
        zone: col(r, "Zone") || null,
        mainArea: col(r, "Main Area", "Area") || null,
        referenceSource: col(r, "Reference Source", "Lead Source", "Source") || null,
        address: col(r, "Full Address", "Address") || null,
        city: col(r, "City") || null,
        pincode: col(r, "Pincode", "Pin Code", "ZIP") || null,
        mapLocation: col(r, "Google Map Location", "Map Location") || null,
        earliestStartDate: col(r, "Earliest Start Date", "Registration Date", "Created Date") || null,
        notes: col(r, "Additional Servicing Notes", "Notes", "Remark") || null,
      });
    } else if (moduleKey === "amc_contracts") {
      out.push({
        rowNum,
        externalCustomerRef: col(r, "External Customer Key", "Servewell_Customer_Key", "Customer Key") || null,
        externalSr: col(r, "External Contract Key", "Servewell_Sr", "Contract Key", "Sr No.") || null,
        customerName: col(r, "Customer Name", "Customer Full Name") || null,
        phone: col(r, "Phone Number", "Phone", "Mobile") || null,
        productName: col(r, "Product Name", "Product") || null,
        serialId: col(r, "Serial ID", "Serial Number", "Serial No") || null,
        startDate: col(r, "Start Date") || null,
        endDate: col(r, "End Date") || null,
        durationYears: col(r, "Duration (Yr)", "Duration", "Years") || null,
        serviceFrequency: col(r, "Service Frequency", "Frequency") || null,
        amount: col(r, "Amount", "Contract Amount", "Price") || null,
        contractStatus: col(r, "Contract Status", "Contract Status (vs 2027-01-01)", "Status") || null,
        moduleType: col(r, "Module Type", "Vyavastha Module Type", "Type") || null,
        recommendedPlan: col(r, "Recommended Plan", "AMC Plan", "Plan") || null,
        notes: col(r, "Addl Remark", "Notes", "Remark") || null,
      });
    } else if (moduleKey === "opening_dues") {
      out.push({
        rowNum,
        externalCustomerRef: col(r, "External Customer Key", "Servewell_Customer_Key", "Customer Key") || null,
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
    } else if (moduleKey === "service_reminders") {
      const followup = col(r, "Followup") || null;
      const remark = col(r, "Remark", "Notes", "Addl Remark") || null;
      out.push({
        rowNum,
        externalCustomerRef: col(r, "External Customer Key", "Servewell_Customer_Key", "Customer Key") || null,
        externalRef: col(r, "External Ref", "Reminder Ref", "Calls Ref.") || null,
        customerName: col(r, "Customer Name", "Customer Full Name", "Name") || null,
        phone: col(r, "Phone Number", "Phone", "Mobile") || null,
        area: col(r, "Area", "Main Area") || null,
        productName: col(r, "Product", "Product Name", "Machine Details") || null,
        contractType: col(r, "Contract Type", "Service Type", "Coverage Type") || null,
        scheduledDate: col(r, "Next Due Date", "Scheduled Date", "Appointment Date") || null,
        callRegDate: col(r, "Start Date", "Call Reg. Date") || null,
        serviceCount: col(r, "Service Count") || null,
        technician: col(r, "Technician", "Assigned Technician") || null,
        complaint: followup,
        notes: [followup, remark].filter(Boolean).join(" | ") || null,
        address: col(r, "Address", "Full Address") || null,
      });
    } else if (moduleKey === "service_history") {
      const techComment = col(r, "Technician Comment", "Tech Comment") || null;
      const sparesUsed = col(r, "Spares/Chemicals Used", "Spares Used") || null;
      const jobCat = col(r, "Job Category", "Category") || null;
      const dtIn = col(r, "Date-Time (IN)", "IN Time") || null;
      const dtOut = col(r, "Date-Time (OUT)", "OUT Time") || null;
      out.push({
        rowNum,
        externalCustomerRef: col(r, "External Customer Key", "Servewell_Customer_Key", "Customer Key") || null,
        externalRef: col(r, "Calls Ref.", "Calls Ref", "Sr No.", "Sr No", "External Ref") || null,
        customerName: col(r, "Customer Name", "Customer Full Name", "Name") || null,
        phone: col(r, "Phone Number", "Phone", "Mobile") || null,
        area: col(r, "Main Area", "Area") || null,
        productName: col(r, "Machine Details", "Product", "Product Name") || null,
        contractType: jobCat,
        scheduledDate: col(r, "Appointment Date", "Call Reg. Date", "Scheduled Date") || null,
        callRegDate: col(r, "Call Reg. Date", "Call Reg Date") || null,
        serviceCount: col(r, "Sr No.", "Sr No") || null,
        technician: col(r, "Technician", "Staff") || null,
        complaint: col(r, "Customer Complaint", "Complaint") || null,
        notes:
          [
            jobCat ? `Job: ${jobCat}` : null,
            techComment ? `Tech Note: ${techComment}` : null,
            sparesUsed ? `Spares: ${sparesUsed}` : null,
            dtIn ? `IN: ${dtIn}` : null,
            dtOut ? `OUT: ${dtOut}` : null,
          ]
            .filter(Boolean)
            .join(" | ") || null,
        address: col(r, "Address", "Full Address") || null,
        totalAmt: col(r, "Total Amt", "Total Amount") || null,
        amountReceived: col(r, "Amount Received", "Paid Amount") || null,
        balanceAmt: col(r, "Balance Amt", "Balance Due") || null,
        paymentMode: col(r, "Payment Mode") || null,
      });
    } else if (moduleKey === "historical_invoices") {
      out.push({
        rowNum,
        externalCustomerRef: col(r, "External Customer Key", "Servewell_Customer_Key", "Customer Key") || null,
        invoiceNo: col(r, "Invoice No.", "Invoice No", "Invoice Number") || null,
        invoiceDate: col(r, "Invoice Date", "Bill Date", "Date") || null,
        customerName: col(r, "Customer Name", "Customer Full Name", "Name") || null,
        phone: col(r, "Phone Number", "Phone", "Mobile") || null,
        gstin: col(r, "GSTIN", "GST Number") || null,
        companyName: col(r, "Company Name") || null,
        productName: col(r, "Product", "Product Name", "Item") || null,
        hsn: col(r, "HSN/SAC", "HSN", "SAC") || null,
        proposedRate: col(r, "Proposed Rate") || null,
        rate: col(r, "Rate", "Unit Price", "Price") || null,
        qty: col(r, "Qty", "Quantity") || null,
        total: col(r, "Total", "Subtotal", "Taxable Amount") || null,
        discount: col(r, "Discount", "Discount Amount") || null,
        gstRate: col(r, "GST(%)", "GST %", "GST Rate", "Tax %") || null,
        taxAmount: col(r, "GST Amount", "Tax Amount", "GST") || null,
        netTotal: col(r, "NET Total", "Grand Total", "Invoice Total") || null,
      });
    } else if (moduleKey === "payment_receipts") {
      out.push({
        rowNum,
        externalCustomerRef:
          col(r, "External Customer Key", "Servewell_Customer_Key", "Customer Key", "External Key") || null,
        srNo: col(r, "Sr No.", "Sr No") || null,
        paidDate: col(r, "Paid Date", "Payment Date", "Date") || null,
        cardNo: col(r, "Card No.", "Card No") || null,
        customerName: col(r, "Customer Name", "Customer Full Name", "Name") || null,
        phone: col(r, "Phone Number", "Phone", "Mobile") || null,
        receiptNo: col(r, "Receipt No.", "Receipt No", "Receipt Number") || null,
        paidAmount: col(r, "Paid Amount", "Amount Paid", "Amount") || null,
        pendingAmount: col(r, "Pending Amount", "Balance Amount", "Pending") || null,
        gstAmount: col(r, "GST Amt.", "GST Amt", "GST Amount") || null,
        paymentMode: col(r, "Pay Mode", "Payment Mode", "Mode") || null,
        chequeDetails: col(r, "Cheque Details", "Cheque No", "Reference") || null,
        comment: col(r, "Comment", "Notes", "Remark") || null,
      });
    }
  }
  return out;
}

export function chunkRowsForModule(
  moduleKey: MigrationModuleKey,
  rows: Record<string, unknown>[],
  chunkSize: number,
): Record<string, unknown>[][] {
  if (moduleKey !== "historical_invoices") {
    return chunkList(rows, chunkSize);
  }
  // Keep multi-line invoices intact inside a single request
  const buckets = new Map<string, Record<string, unknown>[]>();
  for (const r of rows) {
    const key = `${String(r.invoiceNo || "").trim().toLowerCase()}::${String(r.invoiceDate || "").trim()}`;
    const list = buckets.get(key);
    if (list) list.push(r);
    else buckets.set(key, [r]);
  }
  const chunks: Record<string, unknown>[][] = [];
  let current: Record<string, unknown>[] = [];
  for (const group of buckets.values()) {
    if (current.length > 0 && current.length + group.length > chunkSize) {
      chunks.push(current);
      current = [];
    }
    current.push(...group);
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

export function parseCsvFile(fileName: string, text: string): DetectedMigrationFile {
  const lines = parseCsvLines(text);
  if (lines.length < 2) {
    return {
      fileName,
      moduleKey: null,
      ignoredReason: "Empty or header-only CSV",
      rowCount: 0,
      rows: [],
    };
  }
  const { key, reason } = detectMigrationModule(fileName, lines[0]);
  if (!key) {
    return {
      fileName,
      moduleKey: null,
      ignoredReason: reason,
      rowCount: lines.length - 1,
      rows: [],
    };
  }
  const rows = parseRowsForModule(key, lines);
  return {
    fileName,
    moduleKey: key,
    ignoredReason: null,
    rowCount: rows.length,
    rows,
  };
}
