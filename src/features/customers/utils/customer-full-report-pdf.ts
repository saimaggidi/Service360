import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { CustomerFullReportDto } from "../services/customer-full-report.service";

const NAVY: [number, number, number] = [30, 58, 95];
const SLATE_DARK: [number, number, number] = [15, 23, 42];
const SLATE_MUTED: [number, number, number] = [100, 116, 139];
const BORDER: [number, number, number] = [203, 213, 225];
const BG_LIGHT: [number, number, number] = [248, 250, 252];
const EMERALD: [number, number, number] = [5, 150, 105];
const ROSE: [number, number, number] = [190, 18, 60];
const AMBER: [number, number, number] = [180, 83, 9];
const BLUE: [number, number, number] = [29, 78, 216];

function money(val: number | null | undefined): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return "Rs. 0.00";
  return `Rs. ${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return `${fmtDate(iso)} ${d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  })}`;
}

function lastTableY(doc: jsPDF, fallback: number): number {
  const anyDoc = doc as jsPDF & { lastAutoTable?: { finalY?: number } };
  return anyDoc.lastAutoTable?.finalY ?? fallback;
}

export function downloadCustomerFullReportPdf(report: CustomerFullReportDto): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;

  const ensureSpace = (needed: number, currentY: number): number => {
    if (currentY + needed > pageHeight - 16) {
      doc.addPage();
      return 14;
    }
    return currentY;
  };

  const sectionHeader = (title: string, yPos: number): number => {
    const y = ensureSpace(16, yPos);
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(...NAVY);
    doc.rect(margin, y, contentWidth, 6.5, "F");
    doc.setLineWidth(0.7);
    doc.line(margin, y, margin, y + 6.5);
    doc.setLineWidth(0.2);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...NAVY);
    doc.text(title.toUpperCase(), margin + 3, y + 4.4);
    return y + 8;
  };

  // --- Header Banner ---
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 24, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(report.organization.name.toUpperCase(), margin, 10);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  if (report.organization.tagline) {
    doc.text(report.organization.tagline, margin, 15);
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("CUSTOMER FULL REPORT", pageWidth - margin, 10, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(`Generated: ${fmtDateTime(report.generatedAt)}`, pageWidth - margin, 15, {
    align: "right",
  });
  doc.text(`Scope: Full Lifetime History`, pageWidth - margin, 19.5, { align: "right" });

  let y = 28;

  // --- BILLED BY / BILLED TO ---
  const boxH = 27;
  const halfW = (contentWidth - 4) / 2;
  doc.setDrawColor(...BORDER);
  doc.setFillColor(...BG_LIGHT);
  doc.roundedRect(margin, y, halfW, boxH, 1.5, 1.5, "FD");
  doc.roundedRect(margin + halfW + 4, y, halfW, boxH, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...NAVY);
  doc.text("BILLED BY", margin + 3, y + 4.5);
  doc.text("BILLED TO (CUSTOMER)", margin + halfW + 7, y + 4.5);

  doc.setFontSize(8.5);
  doc.setTextColor(...SLATE_DARK);
  doc.text(report.organization.name, margin + 3, y + 9);
  doc.text(`${report.customer.name} (${report.customer.code})`, margin + halfW + 7, y + 9);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...SLATE_MUTED);
  const orgLines = [
    report.organization.address || "",
    `Mobile: ${report.organization.phone || "—"} | Email: ${report.organization.email || "—"}`,
    `GSTIN: ${report.organization.gstin || "—"}${report.organization.pan ? ` | PAN: ${report.organization.pan}` : ""}`,
  ].filter(Boolean);
  doc.text(doc.splitTextToSize(orgLines.join("\n"), halfW - 6), margin + 3, y + 13);

  const custLines = [
    `Created: ${fmtDate(report.customer.createdDate)} | Status: ${report.customer.status}`,
    report.customer.address || "Address: —",
    `Mobile: ${report.customer.phone || "—"} | Email: ${report.customer.email || "—"}`,
    `GSTIN: ${report.customer.gstin || "—"}`,
  ];
  doc.text(doc.splitTextToSize(custLines.join("\n"), halfW - 6), margin + halfW + 7, y + 13);

  y += boxH + 4;

  // --- Executive KPI Cards (Row 1: 6 cards) ---
  const s = report.summary;
  const kpis: Array<{ label: string; value: string; color: [number, number, number] }> = [
    { label: "PRODUCTS OWNED", value: String(s.totalProducts), color: NAVY },
    { label: "TOTAL BILLED", value: money(s.totalBilled), color: SLATE_DARK },
    { label: "TOTAL PAID", value: money(s.totalPaid), color: EMERALD },
    { label: "OUTSTANDING DUE", value: money(s.totalDue), color: s.totalDue > 0 ? ROSE : EMERALD },
    { label: "SERVICES DONE", value: String(s.totalServices), color: BLUE },
    { label: "COMPLAINTS", value: `${s.totalComplaints} (${s.openComplaints} Open)`, color: s.openComplaints > 0 ? AMBER : EMERALD },
  ];
  const cardGap = 2;
  const cardW = (contentWidth - cardGap * 5) / 6;
  const cardH = 14;
  kpis.forEach((kpi, idx) => {
    const cx = margin + idx * (cardW + cardGap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...BORDER);
    doc.roundedRect(cx, y, cardW, cardH, 1.2, 1.2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.5);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(kpi.label, cx + 2, y + 4.3);
    doc.setFontSize(7.5);
    doc.setTextColor(...kpi.color);
    doc.text(kpi.value, cx + 2, y + 10.2, { maxWidth: cardW - 4 });
  });
  y += cardH + 2.5;

  // --- Coverage & Balance Strip ---
  const stripItems = [
    `Paid Services: ${s.paidServicesCount} (${money(s.paidCoveredAmount)})`,
    `Under Warranty: ${s.warrantyServicesCount} (${money(s.warrantyCoveredAmount)})`,
    `Under AMC: ${s.amcServicesCount} (${money(s.amcCoveredAmount)})`,
    `Spares Used: ${s.totalSparesCount} (${money(s.totalSparesValue)})`,
    `Advance Bal: ${money(s.advanceBalance)}`,
    `Credit Note Bal: ${money(s.creditNoteBalance)}`,
  ];
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(margin, y, contentWidth, 8, 1, 1, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.2);
  doc.setTextColor(...NAVY);
  doc.text(stripItems.join("   |   "), margin + contentWidth / 2, y + 5, {
    align: "center",
    maxWidth: contentWidth - 4,
  });
  y += 12;

  const commonHeadStyles = {
    fillColor: NAVY,
    textColor: [255, 255, 255] as [number, number, number],
    fontSize: 6.5,
    fontStyle: "bold" as const,
    cellPadding: 1.8,
  };
  const commonBodyStyles = {
    fontSize: 6.2,
    textColor: SLATE_DARK,
    cellPadding: 1.6,
    lineColor: BORDER,
    lineWidth: 0.15,
  };

  // --- Section 1: Product Details ---
  y = sectionHeader(`1. Product Details (${report.products.length})`, y);
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["#", "Product / Model", "Serial No", "Purchase", "Warranty End", "Freq.", "AMC / Status", "Amount"]],
    body:
      report.products.length === 0
        ? [["—", "No products registered for this customer.", "", "", "", "", "", ""]]
        : report.products.map((p, i) => [
            String(i + 1),
            [p.productName, p.brand, p.modelName].filter(Boolean).join(" / "),
            p.serialNumber,
            fmtDate(p.purchaseDate),
            fmtDate(p.warrantyEndDate),
            p.serviceIntervalMonths ? `${p.serviceIntervalMonths}M` : "—",
            p.amcContractNumber ? `AMC (${p.amcStatus || "Active"})` : p.status,
            p.amount > 0 ? money(p.amount) : "—",
          ]),
    headStyles: commonHeadStyles,
    bodyStyles: commonBodyStyles,
    alternateRowStyles: { fillColor: BG_LIGHT },
    columnStyles: { 0: { cellWidth: 7 }, 7: { halign: "right" } },
  });
  y = lastTableY(doc, y) + 5;

  // --- Section 2: Service Schedule ---
  y = sectionHeader(`2. Service Schedule (${report.schedule.length})`, y);
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["#", "Product", "Visit #", "Service Type", "Coverage", "Next / Scheduled Date", "Technician", "Status"]],
    body:
      report.schedule.length === 0
        ? [["—", "No AMC / scheduled visits recorded.", "", "", "", "", "", ""]]
        : report.schedule.map((sc, i) => [
            String(i + 1),
            sc.productName,
            sc.visitNumber,
            sc.serviceType,
            sc.coverage,
            fmtDate(sc.scheduledDate),
            sc.technicianName || "—",
            sc.status,
          ]),
    headStyles: commonHeadStyles,
    bodyStyles: commonBodyStyles,
    alternateRowStyles: { fillColor: BG_LIGHT },
    columnStyles: { 0: { cellWidth: 7 } },
  });
  y = lastTableY(doc, y) + 5;

  // --- Section 3: Services & Resolutions ---
  y = sectionHeader(`3. Services & Complaint Resolutions (${report.services.length})`, y);
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["#", "Service #", "Coverage / Type", "Date", "Technician", "Status & Notes", "Spares Used", "In / Out", "Total", "Due"]],
    body:
      report.services.length === 0
        ? [["—", "No services performed yet.", "", "", "", "", "", "", "", ""]]
        : report.services.map((sr, i) => [
            String(i + 1),
            sr.requestNumber,
            `${sr.coverage}\n${sr.serviceType}`,
            fmtDate(sr.scheduledDate),
            sr.technicianName,
            `${sr.status}${sr.completionNotes ? `\n${sr.completionNotes}` : sr.complaintRemarks ? `\n${sr.complaintRemarks}` : ""}`,
            sr.sparesUsed || "—",
            `${fmtDateTime(sr.checkInAt)}\n${fmtDateTime(sr.checkOutAt)}`,
            sr.totalAmount > 0 ? money(sr.totalAmount) : sr.waiverAmount > 0 ? `Covered\n${money(sr.waiverAmount)}` : "Rs. 0.00",
            money(sr.balanceDue),
          ]),
    headStyles: commonHeadStyles,
    bodyStyles: { ...commonBodyStyles, fontSize: 5.8 },
    alternateRowStyles: { fillColor: BG_LIGHT },
    columnStyles: { 0: { cellWidth: 6 }, 8: { halign: "right" }, 9: { halign: "right" } },
  });
  y = lastTableY(doc, y) + 5;

  // --- Section 4: Spare Parts Used / Consumed ---
  y = sectionHeader(`4. Spare Parts Used / Consumed (${report.spares.length})`, y);
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["#", "Date", "Spare Part", "Qty", "Product / Service", "Technician", "Coverage", "Total", "Remarks"]],
    body:
      report.spares.length === 0
        ? [["—", "No spare parts recorded.", "", "", "", "", "", "", ""]]
        : report.spares.map((sp, i) => [
            String(i + 1),
            fmtDate(sp.saleDate),
            sp.partCode ? `${sp.partName}\n(${sp.partCode})` : sp.partName,
            String(sp.quantity),
            sp.serviceRequestNumber || sp.parentProductName || "—",
            sp.technicianName,
            sp.coverage,
            money(sp.totalPrice),
            sp.notes || "—",
          ]),
    headStyles: commonHeadStyles,
    bodyStyles: commonBodyStyles,
    alternateRowStyles: { fillColor: BG_LIGHT },
    columnStyles: { 0: { cellWidth: 6 }, 3: { halign: "center" }, 7: { halign: "right" } },
  });
  y = lastTableY(doc, y) + 5;

  // --- Section 5: Complaints Received ---
  y = sectionHeader(`5. Complaints & Remarks Received (${report.complaints.length})`, y);
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["#", "Complaint #", "Date", "Subject / Issue", "Priority", "Assigned To", "Status", "Resolution Notes"]],
    body:
      report.complaints.length === 0
        ? [["—", "No complaints received.", "", "", "", "", "", ""]]
        : report.complaints.map((c, i) => [
            String(i + 1),
            c.complaintNumber,
            fmtDate(c.createdDate),
            `${c.subject}${c.isRemark ? " (Remark)" : ""}`,
            c.priority,
            c.assignedAgentName,
            c.status,
            c.resolutionNotes || c.remarks || "—",
          ]),
    headStyles: commonHeadStyles,
    bodyStyles: commonBodyStyles,
    alternateRowStyles: { fillColor: BG_LIGHT },
    columnStyles: { 0: { cellWidth: 6 } },
  });
  y = lastTableY(doc, y) + 5;

  // --- Section 6: Complete Transaction Ledger ---
  y = sectionHeader(`6. Complete Financial Transaction Ledger (${report.transactions.length})`, y);
  const ledgerTotalBilled = report.transactions.reduce((sum, t) => sum + Number(t.debit || 0), 0);
  const ledgerTotalPaid = report.transactions.reduce((sum, t) => sum + Number(t.credit || 0), 0);
  const closingBalance = Math.round((ledgerTotalBilled - ledgerTotalPaid) * 100) / 100;
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["Date", "Ref #", "Type", "Description", "Mode", "Billed (Dr)", "Paid (Cr)", "Running Balance", "Invoice Status"]],
    body:
      report.transactions.length === 0
        ? [["—", "No financial transactions recorded.", "", "", "", "", "", "", ""]]
        : report.transactions.map((t) => [
            fmtDate(t.date),
            t.refNumber,
            t.type,
            t.description,
            t.mode,
            t.debit > 0 ? money(t.debit) : "—",
            t.credit > 0 ? money(t.credit) : "—",
            money(t.runningBalance),
            t.status,
          ]),
    foot:
      report.transactions.length === 0
        ? undefined
        : [[
            "",
            "",
            "",
            "TOTAL",
            "",
            money(ledgerTotalBilled),
            money(ledgerTotalPaid),
            closingBalance > 0 ? `${money(closingBalance)} Due` : money(closingBalance),
            "",
          ]],
    headStyles: commonHeadStyles,
    bodyStyles: commonBodyStyles,
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: "bold",
      fontSize: 7.5,
      halign: "right",
    },
    alternateRowStyles: { fillColor: BG_LIGHT },
    columnStyles: {
      5: { halign: "right", textColor: ROSE },
      6: { halign: "right", textColor: EMERALD },
      7: { halign: "right", fontStyle: "bold" },
    },
  });
  y = lastTableY(doc, y) + 6;

  // --- Bank Details & Terms ---
  y = ensureSpace(34, y);
  const footerBoxW = (contentWidth - 4) / 2;
  doc.setDrawColor(...BORDER);
  doc.setFillColor(...BG_LIGHT);
  doc.roundedRect(margin, y, footerBoxW, 28, 1.5, 1.5, "FD");
  doc.roundedRect(margin + footerBoxW + 4, y, footerBoxW, 28, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...NAVY);
  doc.text("BANK & PAYMENT DETAILS", margin + 3, y + 4.5);
  doc.text("TERMS & CONDITIONS", margin + footerBoxW + 7, y + 4.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(...SLATE_DARK);
  const bankText = [
    `Account Name: ${report.organization.upiPayeeName || report.organization.name}`,
    `Bank Name: ${report.organization.bankName || "—"}`,
    `Account No: ${report.organization.accountNumber || "—"}`,
    `IFSC Code: ${report.organization.ifscCode || "—"}`,
    report.organization.upiId ? `UPI ID: ${report.organization.upiId}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  doc.text(doc.splitTextToSize(bankText, footerBoxW - 6), margin + 3, y + 9);

  const termsText =
    report.organization.termsAndConditions?.trim() ||
    "1) Goods once sold will not be taken back.\n2) Report any service quality concern within 24 hours.\n3) Please verify work completion before technician leaves.\n4) For GST invoice, provide valid GSTIN in advance.";
  doc.text(doc.splitTextToSize(termsText, footerBoxW - 6), margin + footerBoxW + 7, y + 9);

  // --- Footer with Page Numbers ---
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...BORDER);
    doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(
      report.organization.footerText || `${report.organization.name} · Generated by VYAVAST ERP`,
      margin,
      pageHeight - 6,
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 6, {
      align: "right",
    });
  }

  const safeName = report.customer.name
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40);
  const dateStamp = new Date().toISOString().slice(0, 10);
  doc.save(`${safeName || "Customer"}_Full_Report_${dateStamp}.pdf`);
}

export interface StatementPeriodFilter {
  label: string;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
}

export function downloadCustomerStatementPdf(
  report: CustomerFullReportDto,
  period?: StatementPeriodFilter,
): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;

  const ensureSpace = (needed: number, currentY: number): number => {
    if (currentY + needed > pageHeight - 16) {
      doc.addPage();
      return 14;
    }
    return currentY;
  };

  const periodLabel = period?.label || "All Time";
  const startIso = period?.startDate?.trim() || "";
  const endIso = period?.endDate?.trim() || "";

  // Compute Opening Balance (transactions strictly before startDate) and filtered rows
  let openingBalance = 0;
  const filteredRows: CustomerFullReportDto["transactions"] = [];
  for (const tx of report.transactions) {
    const txDay = tx.date ? tx.date.slice(0, 10) : "";
    if (startIso && txDay && txDay < startIso) {
      openingBalance = Math.round((openingBalance + tx.debit - tx.credit) * 100) / 100;
      continue;
    }
    if (endIso && txDay && txDay > endIso) {
      continue;
    }
    filteredRows.push(tx);
  }

  let running = openingBalance;
  let totalDebit = 0;
  let totalCredit = 0;
  const computedRows = filteredRows.map((tx) => {
    totalDebit = Math.round((totalDebit + tx.debit) * 100) / 100;
    totalCredit = Math.round((totalCredit + tx.credit) * 100) / 100;
    running = Math.round((running + tx.debit - tx.credit) * 100) / 100;
    return { ...tx, runningBalance: running };
  });
  const closingBalance = running;

  // --- Header Banner ---
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 24, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(report.organization.name.toUpperCase(), margin, 10);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  if (report.organization.tagline) {
    doc.text(report.organization.tagline, margin, 15);
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("ACCOUNT STATEMENT", pageWidth - margin, 10, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(`Generated: ${fmtDateTime(report.generatedAt)}`, pageWidth - margin, 15, {
    align: "right",
  });
  doc.text(`Period: ${periodLabel}`, pageWidth - margin, 19.5, { align: "right" });

  let y = 28;

  // --- BILLED BY / BILLED TO ---
  const boxH = 27;
  const halfW = (contentWidth - 4) / 2;
  doc.setDrawColor(...BORDER);
  doc.setFillColor(...BG_LIGHT);
  doc.roundedRect(margin, y, halfW, boxH, 1.5, 1.5, "FD");
  doc.roundedRect(margin + halfW + 4, y, halfW, boxH, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...NAVY);
  doc.text("BILLED BY", margin + 3, y + 4.5);
  doc.text("STATEMENT FOR (CUSTOMER)", margin + halfW + 7, y + 4.5);

  doc.setFontSize(8.5);
  doc.setTextColor(...SLATE_DARK);
  doc.text(report.organization.name, margin + 3, y + 9);
  doc.text(`${report.customer.name} (${report.customer.code})`, margin + halfW + 7, y + 9);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...SLATE_MUTED);
  const orgLines = [
    report.organization.address || "",
    `Mobile: ${report.organization.phone || "—"} | Email: ${report.organization.email || "—"}`,
    `GSTIN: ${report.organization.gstin || "—"}${report.organization.pan ? ` | PAN: ${report.organization.pan}` : ""}`,
  ].filter(Boolean);
  doc.text(doc.splitTextToSize(orgLines.join("\n"), halfW - 6), margin + 3, y + 13);

  const custLines = [
    `Created: ${fmtDate(report.customer.createdDate)} | Status: ${report.customer.status}`,
    report.customer.address || "Address: —",
    `Mobile: ${report.customer.phone || "—"} | Email: ${report.customer.email || "—"}`,
    `GSTIN: ${report.customer.gstin || "—"}`,
  ];
  doc.text(doc.splitTextToSize(custLines.join("\n"), halfW - 6), margin + halfW + 7, y + 13);

  y += boxH + 4;

  // --- 5-Card Statement KPI Strip ---
  const kpis: Array<{ label: string; value: string; color: [number, number, number] }> = [
    { label: "OPENING BALANCE", value: money(openingBalance), color: SLATE_DARK },
    { label: "PERIOD BILLED (DR)", value: money(totalDebit), color: ROSE },
    { label: "PERIOD PAID (CR)", value: money(totalCredit), color: EMERALD },
    {
      label: "CLOSING BALANCE",
      value: money(closingBalance),
      color: closingBalance > 0 ? ROSE : EMERALD,
    },
    {
      label: "ADV / CREDIT NOTE BAL",
      value: money(report.summary.advanceBalance + report.summary.creditNoteBalance),
      color: BLUE,
    },
  ];
  const cardGap = 2.5;
  const cardW = (contentWidth - cardGap * 4) / 5;
  const cardH = 14;
  kpis.forEach((kpi, idx) => {
    const cx = margin + idx * (cardW + cardGap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...BORDER);
    doc.roundedRect(cx, y, cardW, cardH, 1.2, 1.2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.5);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(kpi.label, cx + 2.2, y + 4.3);
    doc.setFontSize(7.6);
    doc.setTextColor(...kpi.color);
    doc.text(kpi.value, cx + 2.2, y + 10.2, { maxWidth: cardW - 4.4 });
  });
  y += cardH + 5;

  // --- Section Header ---
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(...NAVY);
  doc.rect(margin, y, contentWidth, 6.5, "F");
  doc.setLineWidth(0.7);
  doc.line(margin, y, margin, y + 6.5);
  doc.setLineWidth(0.2);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...NAVY);
  doc.text(`ACCOUNT LEDGER STATEMENT (${computedRows.length} TRANSACTIONS)`, margin + 3, y + 4.4);
  y += 8;

  // Build table body with optional Opening Balance row + Closing Balance totals row
  const tableBody: Array<string[]> = [];
  if (startIso) {
    tableBody.push([
      fmtDate(startIso),
      "—",
      "Opening",
      "Opening Balance brought forward",
      "—",
      "—",
      "—",
      money(openingBalance),
      "—",
    ]);
  }
  if (computedRows.length === 0) {
    tableBody.push(["—", "No transactions found for the selected period.", "", "", "", "", "", "", ""]);
  } else {
    for (const t of computedRows) {
      tableBody.push([
        fmtDate(t.date),
        t.refNumber,
        t.type,
        t.description,
        t.mode,
        t.debit > 0 ? money(t.debit) : "—",
        t.credit > 0 ? money(t.credit) : "—",
        money(t.runningBalance),
        t.status,
      ]);
    }
  }
  tableBody.push([
    "",
    "",
    "TOTAL",
    `Closing Balance (${periodLabel})`,
    "",
    money(totalDebit),
    money(totalCredit),
    money(closingBalance),
    closingBalance > 0 ? "Due" : "Settled",
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["Date", "Ref #", "Type", "Description", "Mode", "Debit (Billed)", "Credit (Paid)", "Balance", "Status"]],
    body: tableBody,
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontSize: 6.5,
      fontStyle: "bold",
      cellPadding: 1.8,
    },
    bodyStyles: {
      fontSize: 6.3,
      textColor: SLATE_DARK,
      cellPadding: 1.7,
      lineColor: BORDER,
      lineWidth: 0.15,
    },
    alternateRowStyles: { fillColor: BG_LIGHT },
    columnStyles: {
      5: { halign: "right", textColor: ROSE },
      6: { halign: "right", textColor: EMERALD },
      7: { halign: "right", fontStyle: "bold" },
    },
    didParseCell: (data) => {
      if (data.section === "body" && data.row.index === tableBody.length - 1) {
        data.cell.styles.fillColor = [239, 246, 255];
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.textColor = NAVY;
      }
    },
  });
  y = lastTableY(doc, y) + 6;

  // --- Bank Details & Terms ---
  y = ensureSpace(34, y);
  const footerBoxW = (contentWidth - 4) / 2;
  doc.setDrawColor(...BORDER);
  doc.setFillColor(...BG_LIGHT);
  doc.roundedRect(margin, y, footerBoxW, 28, 1.5, 1.5, "FD");
  doc.roundedRect(margin + footerBoxW + 4, y, footerBoxW, 28, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...NAVY);
  doc.text("BANK & PAYMENT DETAILS", margin + 3, y + 4.5);
  doc.text("TERMS & CONDITIONS", margin + footerBoxW + 7, y + 4.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(...SLATE_DARK);
  const bankText = [
    `Account Name: ${report.organization.upiPayeeName || report.organization.name}`,
    `Bank Name: ${report.organization.bankName || "—"}`,
    `Account No: ${report.organization.accountNumber || "—"}`,
    `IFSC Code: ${report.organization.ifscCode || "—"}`,
    report.organization.upiId ? `UPI ID: ${report.organization.upiId}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  doc.text(doc.splitTextToSize(bankText, footerBoxW - 6), margin + 3, y + 9);

  const termsText =
    report.organization.termsAndConditions?.trim() ||
    "1) Goods once sold will not be taken back.\n2) Report any discrepancy in this statement within 7 days.\n3) Please mention Reference # when making bank/UPI payments.\n4) For GST invoice, provide valid GSTIN in advance.";
  doc.text(doc.splitTextToSize(termsText, footerBoxW - 6), margin + footerBoxW + 7, y + 9);

  // --- Footer with Page Numbers ---
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...BORDER);
    doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(
      report.organization.footerText || `${report.organization.name} · Generated by VYAVAST ERP`,
      margin,
      pageHeight - 6,
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 6, {
      align: "right",
    });
  }

  const safeName = report.customer.name
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40);
  const dateStamp = new Date().toISOString().slice(0, 10);
  doc.save(`${safeName || "Customer"}_Statement_${dateStamp}.pdf`);
}
