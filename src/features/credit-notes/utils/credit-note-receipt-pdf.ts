import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { CreditNoteRecord, RefundCreditNoteResponse } from "@/types/credit-note.types";
import { formatDisplayDate } from "@/lib/date-utils";

export interface ReceiptCompanyInfo {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  gstin?: string;
}

const fmtInr = (n: number | undefined | null) =>
  `Rs ${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function drawBrandHeader(
  doc: jsPDF,
  title: string,
  subtitle: string,
  docNumber: string,
  dateLabel: string,
  statusLabel: string,
  company?: ReceiptCompanyInfo,
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const brandColor: [number, number, number] = [30, 58, 95];

  doc.setFillColor(...brandColor);
  doc.rect(0, 0, pageWidth, 6, "F");

  const headerBottomY = company?.name || company?.phone ? 44 : 38;
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 6, pageWidth, headerBottomY - 6, "F");
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(0, headerBottomY, pageWidth, headerBottomY);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text(title, marginX, 18);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...brandColor);
  doc.text(subtitle, marginX, 23);

  if (company?.name) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(company.name, marginX, 29.5);
  }
  const contactLine = [
    company?.phone ? `Phone: ${company.phone}` : null,
    company?.email || null,
  ]
    .filter(Boolean)
    .join("  |  ");
  if (contactLine) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(contactLine, marginX, 34.5);
  }
  if (company?.address) {
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    const addr = doc.splitTextToSize(company.address, (pageWidth - marginX * 2) * 0.6)[0] as string;
    doc.text(addr, marginX, 39.5);
  }

  // Right meta
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...brandColor);
  doc.text(docNumber, pageWidth - marginX, 18.5, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(dateLabel, pageWidth - marginX, 24, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  const pillW = Math.max(22, doc.getTextWidth(statusLabel) + 8);
  const pillX = pageWidth - marginX - pillW;
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(167, 243, 208);
  doc.roundedRect(pillX, 27.5, pillW, 6, 2, 2, "FD");
  doc.setTextColor(4, 120, 87);
  doc.text(statusLabel, pillX + pillW / 2, 31.6, { align: "center" });

  return headerBottomY + 8;
}

function drawFooter(doc: jsPDF): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.25);
  doc.line(marginX, pageHeight - 14, pageWidth - marginX, pageHeight - 14);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text("This is a computer-generated receipt.", marginX, pageHeight - 9);
  doc.text("Page 1 of 1", pageWidth - marginX, pageHeight - 9, { align: "right" });
}

export function exportCreditNoteReceiptPdf(
  note: CreditNoteRecord,
  company?: ReceiptCompanyInfo,
): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const marginX = 14;
  const isDirect = note.noteType === "direct";
  const topY = drawBrandHeader(
    doc,
    isDirect ? "ADVANCE PAYMENT RECEIPT" : "CREDIT NOTE RECEIPT",
    isDirect ? "STANDALONE CUSTOMER ADVANCE" : "PRODUCT BOOKING DEPOSIT RECEIPT",
    note.code,
    `Issue Date: ${formatDisplayDate(note.issueDate)}`,
    note.status || "Issued",
    company,
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Customer: ${note.customerName}`, marginX, topY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  if (note.customerPhone) {
    doc.text(`Phone: ${note.customerPhone}`, marginX, topY + 5);
  }
  doc.text(`Payment Mode: ${note.paymentMode || "—"}`, marginX, topY + (note.customerPhone ? 10 : 5));

  const tableStartY = topY + (note.customerPhone ? 16 : 11);

  if (!isDirect && note.items && note.items.length > 0) {
    autoTable(doc, {
      startY: tableStartY,
      margin: { left: marginX, right: marginX },
      head: [["#", "ITEM", "QTY", "RATE", "LINE TOTAL"]],
      body: note.items.map((it, idx) => [
        String(idx + 1),
        it.itemName || "Item",
        String(it.quantity ?? 1),
        fmtInr((it as { unitPrice?: number; unitMrp?: number; rate?: number }).unitPrice ?? (it as { unitMrp?: number }).unitMrp ?? (it as { rate?: number }).rate ?? 0),
        fmtInr(it.lineTotal),
      ]),
      headStyles: { fillColor: [30, 58, 95], textColor: [255, 255, 255], fontSize: 8 },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        2: { cellWidth: 16, halign: "center" },
        3: { cellWidth: 28, halign: "right" },
        4: { cellWidth: 30, halign: "right", fontStyle: "bold" },
      },
    });
  }

  const afterTableY =
    ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ??
      tableStartY) + 8;

  const summaryRows: Array<[string, string]> = [];
  if (!isDirect) {
    summaryRows.push(["Total Booked Amount", fmtInr(note.grandTotal)]);
  }
  summaryRows.push(["Amount Received (Credit)", fmtInr(note.creditAmount)]);
  if (Number(note.refundedAmount || 0) > 0) {
    summaryRows.push(["Amount Refunded", fmtInr(note.refundedAmount)]);
  }
  if (Number(note.retainedAdvanceAmount || 0) > 0) {
    summaryRows.push(["Moved to Advance Balance", fmtInr(note.retainedAdvanceAmount)]);
  }
  summaryRows.push(["Remaining Credit Balance", fmtInr(note.remainingCredit)]);
  if (!isDirect) {
    summaryRows.push(["Unsettled Product Balance", fmtInr(Math.max(0, Number(note.grandTotal || 0) - Number(note.creditAmount || 0)))]);
  }
  if (note.convertedInvoiceNumber) {
    summaryRows.push(["Linked Invoice #", note.convertedInvoiceNumber]);
  }

  autoTable(doc, {
    startY: afterTableY,
    margin: { left: marginX, right: marginX },
    head: [["SUMMARY", "VALUE"]],
    body: summaryRows,
    headStyles: { fillColor: [241, 245, 249], textColor: [71, 85, 105], fontSize: 8 },
    bodyStyles: { fontSize: 9, textColor: [15, 23, 42] },
    columnStyles: {
      1: { halign: "right", fontStyle: "bold" },
    },
  });

  drawFooter(doc);
  doc.save(`${(note.code || "Credit-Note").replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`);
}

export function exportRefundReceiptPdf(
  result: RefundCreditNoteResponse,
  company?: ReceiptCompanyInfo,
): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const marginX = 14;
  const topY = drawBrandHeader(
    doc,
    "REFUND PAYOUT RECEIPT",
    `SETTLEMENT FOR ${result.creditNote.code}`,
    result.receiptNumber,
    `Refund Date: ${formatDisplayDate(result.refund.refundDate)}`,
    result.creditNote.status || "Refunded",
    company,
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Customer: ${result.creditNote.customerName}`, marginX, topY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Credit Note #: ${result.creditNote.code}`, marginX, topY + 5);
  doc.text(
    `Refund Mode: ${result.refund.paymentMode}${result.refund.referenceNo ? `  |  Ref: ${result.refund.referenceNo}` : ""}`,
    marginX,
    topY + 10,
  );

  const rows: Array<[string, string]> = [
    ["Amount Refunded Now", fmtInr(result.refund.refundAmount)],
  ];
  if (Number(result.refund.retainedToAdvanceAmount || 0) > 0) {
    rows.push(["Moved to Customer Advance Balance", fmtInr(result.refund.retainedToAdvanceAmount)]);
  }
  rows.push(["Remaining Credit Note Balance", fmtInr(result.creditNote.remainingCredit)]);
  if (Number(result.refund.unsettledBalanceSnapshot || 0) > 0) {
    rows.push(["Unsettled Product Balance", fmtInr(result.refund.unsettledBalanceSnapshot)]);
  }
  if (result.creditNote.convertedInvoiceNumber) {
    rows.push(["Linked Invoice #", result.creditNote.convertedInvoiceNumber]);
  }
  if (result.refund.notes) {
    rows.push(["Notes", result.refund.notes]);
  }

  autoTable(doc, {
    startY: topY + 18,
    margin: { left: marginX, right: marginX },
    head: [["REFUND SUMMARY", "DETAILS"]],
    body: rows,
    headStyles: { fillColor: [30, 58, 95], textColor: [255, 255, 255], fontSize: 8 },
    bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    columnStyles: {
      1: { halign: "right", fontStyle: "bold" },
    },
  });

  drawFooter(doc);
  doc.save(`${(result.receiptNumber || "Refund-Receipt").replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`);
}
