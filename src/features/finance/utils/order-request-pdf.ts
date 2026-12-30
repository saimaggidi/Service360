import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export interface OrderRequestPdfCompany {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  gstin?: string;
}

export interface OrderRequestPdfInput {
  requestNo: string;
  createdDate: string;
  status: string;
  supplierName: string;
  supplierType: string;
  guestPhone?: string;
  orderDate: string;
  expectedDeliveryDate: string;
  notes?: string;
  company?: OrderRequestPdfCompany;
  items: Array<{
    productName: string;
    sku?: string;
    qty: number;
  }>;
}

function getStatusColors(status: string): {
  bg: [number, number, number];
  border: [number, number, number];
  text: [number, number, number];
} {
  const s = (status || "").toLowerCase();
  if (s.includes("converted") || s.includes("approved") || s.includes("completed")) {
    return { bg: [236, 253, 245], border: [167, 243, 208], text: [4, 120, 87] };
  }
  if (s.includes("cancel")) {
    return { bg: [255, 241, 242], border: [254, 205, 211], text: [190, 18, 60] };
  }
  return { bg: [255, 251, 235], border: [253, 230, 138], text: [180, 83, 9] };
}

/**
 * Generates and directly downloads an A4 portrait PDF for an Order Request Invoice.
 * Purely client-side — never uploads or persists the PDF to the server.
 */
export function exportOrderRequestPdf(req: OrderRequestPdfInput): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const brandColor: [number, number, number] = [30, 58, 95];

  // Top accent bar
  doc.setFillColor(...brandColor);
  doc.rect(0, 0, pageWidth, 6, "F");

  // Subtle header background band
  const hasCompanyMeta = Boolean(
    req.company?.name || req.company?.phone || req.company?.email || req.company?.address,
  );
  const headerBottomY = hasCompanyMeta ? 45 : 40;
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 6, pageWidth, headerBottomY - 6, "F");
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(0, headerBottomY, pageWidth, headerBottomY);

  // Title header (left)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16.5);
  doc.setTextColor(15, 23, 42);
  doc.text("ORDER REQUEST", marginX, 18.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...brandColor);
  doc.text("PROCUREMENT REQUISITION FORM", marginX, 23.5);

  if (req.company?.name) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(req.company.name, marginX, 30.5);
  }

  const companyContactLine = [
    req.company?.phone ? `Phone: ${req.company.phone}` : null,
    req.company?.email ? req.company.email : null,
  ]
    .filter(Boolean)
    .join("  |  ");
  if (companyContactLine) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(companyContactLine, marginX, req.company?.name ? 35.5 : 30.5);
  }

  const companySubLine = [
    req.company?.address ? req.company.address : null,
    req.company?.gstin ? `GSTIN: ${req.company.gstin}` : null,
  ]
    .filter(Boolean)
    .join("  |  ");
  if (companySubLine) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(doc.splitTextToSize(companySubLine, contentWidth * 0.62)[0] as string, marginX, 40.5);
  }

  // Meta (right)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...brandColor);
  doc.text(req.requestNo || "—", pageWidth - marginX, 18.5, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Created Date: ${req.createdDate || "—"}`, pageWidth - marginX, 24, { align: "right" });

  // Status pill badge (right)
  const statusLabel = req.status || "Pending";
  const pill = getStatusColors(statusLabel);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  const pillTextW = doc.getTextWidth(statusLabel);
  const pillW = Math.max(20, pillTextW + 8);
  const pillH = 6;
  const pillX = pageWidth - marginX - pillW;
  const pillY = 27.5;
  doc.setFillColor(...pill.bg);
  doc.setDrawColor(...pill.border);
  doc.setLineWidth(0.3);
  doc.roundedRect(pillX, pillY, pillW, pillH, 2.5, 2.5, "FD");
  doc.setTextColor(...pill.text);
  doc.text(statusLabel, pillX + pillW / 2, pillY + 4.1, { align: "center" });

  // Two side-by-side info cards: Supplier Info | Delivery Schedule
  const cardGap = 6;
  const cardW = (contentWidth - cardGap) / 2;
  const cardY = headerBottomY + 7;
  const cardH = req.guestPhone ? 28 : 24;

  // Left card: Supplier Info
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, cardY, cardW, cardH, 2, 2, "FD");
  doc.setFillColor(...brandColor);
  doc.rect(marginX, cardY, 1.5, cardH, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text("SUPPLIER DETAILS", marginX + 5.5, cardY + 6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(req.supplierName || "—", marginX + 5.5, cardY + 13);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(req.supplierType || "Registered Supplier", marginX + 5.5, cardY + 18.5);
  if (req.guestPhone) {
    doc.text(`Phone: ${req.guestPhone}`, marginX + 5.5, cardY + 23.5);
  }

  // Right card: Delivery Schedule
  const rightCardX = marginX + cardW + cardGap;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(rightCardX, cardY, cardW, cardH, 2, 2, "FD");
  doc.setFillColor(59, 130, 246);
  doc.rect(rightCardX, cardY, 1.5, cardH, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text("DELIVERY SCHEDULE", rightCardX + 5.5, cardY + 6);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text("Order Date:", rightCardX + 5.5, cardY + 13);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(req.orderDate || "—", rightCardX + cardW - 5, cardY + 13, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text("Expected Delivery:", rightCardX + 5.5, cardY + 19);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...brandColor);
  doc.text(req.expectedDeliveryDate || "—", rightCardX + cardW - 5, cardY + 19, { align: "right" });

  // Section heading
  const tableTitleY = cardY + cardH + 10;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text("REQUESTED ITEMS", marginX, tableTitleY);

  const totalQty = req.items.reduce((sum, it) => sum + Number(it.qty || 0), 0);

  autoTable(doc, {
    startY: tableTitleY + 3,
    margin: { left: marginX, right: marginX, bottom: 24 },
    head: [
      [
        { content: "#", styles: { halign: "center" } },
        { content: "PRODUCT NAME", styles: { halign: "left" } },
        { content: "SKU CODE", styles: { halign: "left" } },
        { content: "QTY REQUIRED", styles: { halign: "right" } },
      ],
    ],
    body: req.items.map((it, idx) => [
      String(idx + 1),
      it.productName || "—",
      it.sku || "—",
      String(it.qty ?? 0),
    ]),
    foot: [
      [
        { content: "", colSpan: 2 },
        { content: `Total Items: ${req.items.length}`, styles: { halign: "left", fontStyle: "bold", textColor: [71, 85, 105] } },
        { content: `Total Qty: ${totalQty}`, styles: { halign: "right", fontStyle: "bold", textColor: [15, 23, 42] } },
      ],
    ],
    theme: "plain",
    styles: {
      cellPadding: { top: 4, right: 4, bottom: 4, left: 4 },
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: brandColor,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
      cellPadding: { top: 3.5, right: 4, bottom: 3.5, left: 4 },
    },
    bodyStyles: {
      textColor: [30, 41, 59],
      fontSize: 9,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    footStyles: {
      fillColor: [241, 245, 249],
      fontSize: 8.5,
      cellPadding: { top: 3.5, right: 4, bottom: 3.5, left: 4 },
    },
    columnStyles: {
      0: { cellWidth: 12, halign: "center", textColor: [100, 116, 139] },
      1: { cellWidth: "auto", halign: "left", fontStyle: "bold" },
      2: { cellWidth: 42, halign: "left", font: "courier", fontSize: 8.5, textColor: [71, 85, 105] },
      3: { cellWidth: 34, halign: "right", fontStyle: "bold" },
    },
  });

  // Optional notes box
  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ??
    tableTitleY + 25;
  if (req.notes && req.notes.trim()) {
    const notesTitleY = finalY + 8;
    const wrapped = doc.splitTextToSize(req.notes.trim(), contentWidth - 10) as string[];
    const boxHeight = Math.max(14, wrapped.length * 4.5 + 10);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(marginX, notesTitleY, contentWidth, boxHeight, 2, 2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text("SPECIAL INSTRUCTIONS / NOTES", marginX + 5, notesTitleY + 5.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(wrapped, marginX + 5, notesTitleY + 11);
  }

  // Footer on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 14, pageWidth - marginX, pageHeight - 14);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      "This is a computer-generated procurement requisition document.",
      marginX,
      pageHeight - 9,
    );
    doc.text(
      `Page ${i} of ${pageCount}`,
      pageWidth - marginX,
      pageHeight - 9,
      { align: "right" },
    );
  }

  const safeName = (req.requestNo || "Order-Request").replace(/[^a-zA-Z0-9_-]/g, "_");
  doc.save(`${safeName}.pdf`);
}
