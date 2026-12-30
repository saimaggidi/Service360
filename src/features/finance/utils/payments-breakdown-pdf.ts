import { jsPDF } from "jspdf";
import type { OrgTodayBreakdownDto, StaffCashHoldingSummary } from "@/types/payment.types";

const inr = (n: number | undefined | null) =>
  `Rs. ${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

type RGB = [number, number, number];

interface KpiCardSpec {
  label: string;
  value: string;
  sub?: string;
  color: RGB;
  bg?: RGB;
  border?: RGB;
}

export interface PaymentsBreakdownPdfCompany {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  gstin?: string;
}

export function exportPaymentsBreakdownPdf(
  breakdown: OrgTodayBreakdownDto,
  company: PaymentsBreakdownPdfCompany,
  opts?: {
    openingCash?: number;
    closingCash?: number;
    staffCashHoldingList?: StaffCashHoldingSummary[];
  }
): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 36;
  const contentW = pageW - margin * 2;
  let y = 38;

  const isSingleDay = breakdown.fromDateKey === breakdown.toDateKey;
  const periodLabel = isSingleDay
    ? breakdown.fromDateKey
    : `${breakdown.fromDateKey} to ${breakdown.toDateKey}`;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageH - 42) {
      doc.addPage();
      y = 38;
    }
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(34);
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y, contentW, 20, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(title.toUpperCase(), margin + 8, y + 13.5);
    y += 28;
  };

  const drawKpiCards = (cards: KpiCardSpec[], height = 46) => {
    if (cards.length === 0) return;
    ensureSpace(height + 10);
    const gap = 6;
    const boxW = (contentW - gap * (cards.length - 1)) / cards.length;
    cards.forEach((k, idx) => {
      const bx = margin + idx * (boxW + gap);
      doc.setDrawColor(...(k.border ?? [226, 232, 240]));
      doc.setFillColor(...(k.bg ?? [248, 250, 252]));
      doc.roundedRect(bx, y, boxW, height, 4, 4, "FD");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.8);
      doc.setTextColor(100, 116, 139);
      doc.text(k.label, bx + 7, y + 13);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(cards.length >= 5 ? 8.5 : 9.5);
      doc.setTextColor(...k.color);
      doc.text(k.value, bx + 7, y + 27);
      if (k.sub) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.5);
        doc.setTextColor(100, 116, 139);
        doc.text(k.sub, bx + 7, y + 39);
      }
    });
    y += height + 10;
  };

  const drawKeyRow = (
    cols: Array<{ text: string; x: number; align?: "left" | "right"; bold?: boolean; color?: RGB }>,
    height = 17,
    isHeader = false,
    isTotal = false
  ) => {
    ensureSpace(height + 4);
    if (isHeader) {
      doc.setFillColor(226, 232, 240);
      doc.rect(margin, y - 2, contentW, height, "F");
    } else if (isTotal) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y - 2, contentW, height, "F");
      doc.setDrawColor(148, 163, 184);
      doc.line(margin, y - 2, margin + contentW, y - 2);
    }
    doc.setFontSize(isHeader ? 7.5 : 8);
    for (const c of cols) {
      doc.setFont("helvetica", isHeader || isTotal || c.bold ? "bold" : "normal");
      doc.setTextColor(...(c.color ?? (isHeader ? [51, 65, 85] : [15, 23, 42])));
      doc.text(c.text, c.x, y + 10, { align: c.align ?? "left" });
    }
    if (!isHeader) {
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + height - 2, margin + contentW, y + height - 2);
    }
    y += height;
  };

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 74, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text(company.name || "Vyavastha ERP", margin, 29);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  const subParts = [company.phone, company.email, company.gstin ? `GSTIN: ${company.gstin}` : ""].filter(Boolean);
  if (subParts.length > 0) doc.text(subParts.join("  |  "), margin, 44);
  if (company.address) doc.text(company.address, margin, 57);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text("FINANCIAL BREAKDOWN REPORT", pageW - margin, 29, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(`Period: ${periodLabel}`, pageW - margin, 44, { align: "right" });
  doc.text(`Generated: ${new Date().toLocaleString("en-IN")}`, pageW - margin, 57, { align: "right" });

  y = 92;

  // SECTION 1: Overview & Payment Modes
  const overallDue =
    breakdown.salesBySegment.b2b.dueAmount +
    breakdown.salesBySegment.b2c.dueAmount +
    breakdown.services.customerDueAmount;
  drawSectionTitle("1. Overview & Payment Modes");
  drawKpiCards([
    { label: "Received (+)", value: `+${inr(breakdown.receivedToday)}`, color: [5, 150, 105], bg: [236, 253, 245], border: [167, 243, 208] },
    { label: "Paid Out (-)", value: `-${inr(breakdown.paidOutToday)}`, color: [220, 38, 38], bg: [254, 242, 242], border: [254, 202, 202] },
    { label: "Net Period Value", value: inr(breakdown.netToday), color: [15, 23, 42] },
    { label: "Office Collected", value: inr(breakdown.officeCollectedToday), color: [3, 105, 161], bg: [240, 249, 255], border: [186, 230, 253] },
    { label: "Due (Overall)", value: inr(overallDue), color: [180, 83, 9], bg: [255, 251, 235], border: [253, 230, 138] },
  ], 40);

  if (opts?.openingCash !== undefined && opts?.closingCash !== undefined) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Opening Balance: ${inr(opts.openingCash)}    |    Staff Held: ${inr(breakdown.services.staffHeldAmount)}    |    Closing Balance: ${inr(opts.closingCash)}`,
      margin,
      y
    );
    y += 14;
  }

  drawKeyRow([
    { text: "PAYMENT MODE", x: margin + 6 },
    { text: "COUNT", x: margin + 210, align: "right" },
    { text: "RECEIVED (+)", x: margin + 320, align: "right" },
    { text: "PAID OUT (-)", x: margin + 425, align: "right" },
    { text: "NET", x: pageW - margin - 6, align: "right" },
  ], 18, true);

  let totCnt = 0;
  let totCr = 0;
  let totDr = 0;
  for (const ch of breakdown.channels) {
    totCnt += ch.count;
    totCr += ch.creditAmount;
    totDr += ch.debitAmount;
    drawKeyRow([
      { text: ch.channel, x: margin + 6, bold: true },
      { text: String(ch.count), x: margin + 210, align: "right" },
      { text: `+${inr(ch.creditAmount)}`, x: margin + 320, align: "right", color: [5, 150, 105] },
      { text: `-${inr(ch.debitAmount)}`, x: margin + 425, align: "right", color: [220, 38, 38] },
      { text: inr(ch.netAmount), x: pageW - margin - 6, align: "right", bold: true },
    ]);
  }
  drawKeyRow([
    { text: "Total", x: margin + 6 },
    { text: String(totCnt), x: margin + 210, align: "right" },
    { text: `+${inr(totCr)}`, x: margin + 320, align: "right", color: [5, 150, 105] },
    { text: `-${inr(totDr)}`, x: margin + 425, align: "right", color: [220, 38, 38] },
    { text: inr(totCr - totDr), x: pageW - margin - 6, align: "right" },
  ], 18, false, true);
  y += 8;

  // Quick summary cards matching UI bottom row of Tab 1
  drawKpiCards([
    { label: "DUE CLEARED", value: `+${inr(breakdown.advancesAndDues.dueClearedAmount)}`, sub: `${breakdown.advancesAndDues.dueClearedCount} invoice(s)`, color: [5, 150, 105] },
    { label: "EXPENSES", value: `-${inr(breakdown.outflows.expenseAmount)}`, sub: `${breakdown.outflows.expenseCount} expense(s)`, color: [220, 38, 38] },
    { label: "STOCK PO PAID", value: `-${inr(breakdown.outflows.purchaseOrderAmount)}`, sub: `${breakdown.outflows.purchaseOrderCount} payment(s)`, color: [220, 38, 38] },
    { label: "REFUNDS GIVEN", value: `-${inr(breakdown.advancesAndDues.refundReturnAmount)}`, sub: `${breakdown.advancesAndDues.refundReturnCount} refund(s)`, color: [220, 38, 38] },
  ], 44);
  y += 6;

  // SECTION 2: Services & Warranty / AMC Coverage (matching UI 5 KPI cards + Complaints/Remarks)
  drawSectionTitle("2. Services & Warranty / AMC Coverage");
  const s = breakdown.services;
  drawKpiCards([
    { label: "Completed & Billed", value: String(s.completedCount), sub: `Billed: ${inr(s.billedAmount)}`, color: [15, 23, 42] },
    { label: "Customer Paid", value: inr(s.customerPaidAmount), sub: `${s.paidServiceCount} paid · ${s.zeroBillingCount} zero`, color: [5, 150, 105], bg: [236, 253, 245], border: [167, 243, 208] },
    { label: "Customer Due (Open)", value: inr(s.customerDueAmount), sub: `${s.openInvoiceCount ?? 0} open invoice(s)`, color: [220, 38, 38], bg: [254, 242, 242], border: [254, 202, 202] },
    { label: "Held with Staff", value: inr(s.staffHeldAmount), sub: "Pending handover", color: [180, 83, 9], bg: [255, 251, 235], border: [253, 230, 138] },
    { label: "Office Collected", value: inr(s.officeCollectedAmount), sub: "Paid - Staff Held", color: [3, 105, 161], bg: [240, 249, 255], border: [186, 230, 253] },
  ]);

  drawKpiCards([
    { label: "Complaints Raised", value: String(s.complaintsCount ?? 0), sub: "Complaints created in selected period", color: [220, 38, 38], bg: [254, 242, 242], border: [254, 202, 202] },
    { label: "Remarks (Recall)", value: String(s.remarksCount ?? 0), sub: "Repeat complaints within recycle window", color: [126, 34, 206], bg: [250, 245, 255], border: [233, 213, 255] },
  ], 44);

  // Warranty & AMC Coverage Value Table
  drawKeyRow([
    { text: "COVERAGE TYPE", x: margin + 6 },
    { text: "SERVICES COUNT", x: margin + 320, align: "right" },
    { text: "VALUE / WORTH GIVEN (WAIVED)", x: pageW - margin - 6, align: "right" },
  ], 17, true);
  drawKeyRow([
    { text: "Warranty Covered", x: margin + 6, bold: true },
    { text: String(s.warrantyCount), x: margin + 320, align: "right" },
    { text: inr(s.warrantyValueGiven), x: pageW - margin - 6, align: "right", bold: true, color: [180, 83, 9] },
  ]);
  drawKeyRow([
    { text: "AMC Covered", x: margin + 6, bold: true },
    { text: String(s.amcCount), x: margin + 320, align: "right" },
    { text: inr(s.amcValueGiven), x: pageW - margin - 6, align: "right", bold: true, color: [3, 105, 161] },
  ]);
  drawKeyRow([
    { text: "Total Covered Value", x: margin + 6 },
    { text: String(s.warrantyCount + s.amcCount), x: margin + 320, align: "right" },
    { text: inr(s.warrantyValueGiven + s.amcValueGiven), x: pageW - margin - 6, align: "right" },
  ], 17, false, true);

  if ((s.byProductCategory?.length ?? 0) > 0) {
    y += 10;
    drawKeyRow([
      { text: "PRODUCT CATEGORY", x: margin + 6 },
      { text: "CALLS", x: margin + 175, align: "right" },
      { text: "PAID/ZERO", x: margin + 235, align: "right" },
      { text: "BILLING", x: margin + 315, align: "right" },
      { text: "COLLECTED", x: margin + 390, align: "right" },
      { text: "DUE", x: margin + 455, align: "right" },
      { text: "COVERED", x: pageW - margin - 6, align: "right" },
    ], 17, true);
    for (const pc of s.byProductCategory ?? []) {
      drawKeyRow([
        { text: pc.category, x: margin + 6, bold: true },
        { text: String(pc.callCount), x: margin + 175, align: "right" },
        { text: `${pc.paidCount}/${pc.zeroBillingCount}`, x: margin + 235, align: "right" },
        { text: inr(pc.billedAmount), x: margin + 315, align: "right" },
        { text: inr(pc.collectedAmount), x: margin + 390, align: "right", color: [5, 150, 105] },
        { text: inr(pc.dueAmount), x: margin + 455, align: "right", color: [220, 38, 38] },
        { text: inr(pc.coveredValue), x: pageW - margin - 6, align: "right", color: [180, 83, 9] },
      ]);
    }
  }

  if ((s.byCategory?.length ?? 0) > 0) {
    y += 10;
    drawKeyRow([
      { text: "SERVICE CATEGORY", x: margin + 6 },
      { text: "CALLS", x: margin + 175, align: "right" },
      { text: "PAID/ZERO", x: margin + 235, align: "right" },
      { text: "BILLING", x: margin + 315, align: "right" },
      { text: "COLLECTED", x: margin + 390, align: "right" },
      { text: "DUE", x: margin + 455, align: "right" },
      { text: "COVERED", x: pageW - margin - 6, align: "right" },
    ], 17, true);
    for (const sc of s.byCategory ?? []) {
      drawKeyRow([
        { text: sc.category, x: margin + 6, bold: true },
        { text: String(sc.callCount), x: margin + 175, align: "right" },
        { text: `${sc.paidCount}/${sc.zeroBillingCount}`, x: margin + 235, align: "right" },
        { text: inr(sc.billedAmount), x: margin + 315, align: "right" },
        { text: inr(sc.collectedAmount), x: margin + 390, align: "right", color: [5, 150, 105] },
        { text: inr(sc.dueAmount), x: margin + 455, align: "right", color: [220, 38, 38] },
        { text: inr(sc.coveredValue), x: pageW - margin - 6, align: "right", color: [180, 83, 9] },
      ]);
    }
  }

  if ((s.items?.length ?? 0) > 0) {
    y += 10;
    drawKeyRow([
      { text: "SR / INVOICE", x: margin + 6 },
      { text: "CUSTOMER", x: margin + 100 },
      { text: "CATEGORY", x: margin + 205 },
      { text: "TYPE", x: margin + 305 },
      { text: "BILLING", x: margin + 380, align: "right" },
      { text: "PAID", x: margin + 435, align: "right" },
      { text: "DUE / COV", x: pageW - margin - 6, align: "right" },
    ], 17, true);
    for (const it of s.items ?? []) {
      drawKeyRow([
        { text: it.requestNumber || it.invoiceNumber, x: margin + 6, bold: true },
        { text: it.customerName.slice(0, 18), x: margin + 100 },
        { text: it.category.slice(0, 16), x: margin + 205 },
        { text: it.serviceType, x: margin + 305 },
        { text: inr(it.billedAmount), x: margin + 380, align: "right" },
        { text: inr(it.paidAmount), x: margin + 435, align: "right", color: [5, 150, 105] },
        {
          text: it.coveredValue > 0 ? inr(it.coveredValue) : inr(it.dueAmount),
          x: pageW - margin - 6,
          align: "right",
          color: it.coveredValue > 0 ? [180, 83, 9] : [220, 38, 38],
        },
      ]);
    }
  }
  y += 14;

  // SECTION 3: Sales (B2B / B2C & Categories) with matching KPI cards
  drawSectionTitle("3. Sales Breakdown (B2B / B2C & Categories)");
  const { b2b, b2c } = breakdown.salesBySegment;
  drawKpiCards([
    { label: "B2B Sales", value: inr(b2b.billedAmount), sub: `${b2b.count} inv · Paid: ${inr(b2b.collectedAmount)} · Due: ${inr(b2b.dueAmount)}`, color: [3, 105, 161], bg: [240, 249, 255], border: [186, 230, 253] },
    { label: "B2C Sales", value: inr(b2c.billedAmount), sub: `${b2c.count} inv · Paid: ${inr(b2c.collectedAmount)} · Due: ${inr(b2c.dueAmount)}`, color: [5, 150, 105], bg: [236, 253, 245], border: [167, 243, 208] },
    { label: "Total Sales", value: inr(b2b.billedAmount + b2c.billedAmount), sub: `${b2b.count + b2c.count} inv · Due: ${inr(b2b.dueAmount + b2c.dueAmount)}`, color: [15, 23, 42] },
  ], 46);

  drawKeyRow([
    { text: "SEGMENT", x: margin + 6 },
    { text: "INVOICES", x: margin + 210, align: "right" },
    { text: "BILLED", x: margin + 320, align: "right" },
    { text: "COLLECTED", x: margin + 425, align: "right" },
    { text: "DUE", x: pageW - margin - 6, align: "right" },
  ], 17, true);
  for (const [label, seg] of [
    ["B2B Sales", b2b],
    ["B2C Sales", b2c],
  ] as const) {
    drawKeyRow([
      { text: label, x: margin + 6, bold: true },
      { text: String(seg.count), x: margin + 210, align: "right" },
      { text: inr(seg.billedAmount), x: margin + 320, align: "right" },
      { text: inr(seg.collectedAmount), x: margin + 425, align: "right", color: [5, 150, 105] },
      { text: inr(seg.dueAmount), x: pageW - margin - 6, align: "right", color: [220, 38, 38] },
    ]);
  }
  drawKeyRow([
    { text: "Total Sales", x: margin + 6 },
    { text: String(b2b.count + b2c.count), x: margin + 210, align: "right" },
    { text: inr(b2b.billedAmount + b2c.billedAmount), x: margin + 320, align: "right" },
    { text: inr(b2b.collectedAmount + b2c.collectedAmount), x: margin + 425, align: "right", color: [5, 150, 105] },
    { text: inr(b2b.dueAmount + b2c.dueAmount), x: pageW - margin - 6, align: "right", color: [220, 38, 38] },
  ], 17, false, true);

  if ((breakdown.salesByProductCategory?.length ?? 0) > 0) {
    y += 10;
    drawKeyRow([
      { text: "PRODUCT CATEGORY", x: margin + 6 },
      { text: "COUNT", x: margin + 210, align: "right" },
      { text: "SALE", x: margin + 320, align: "right" },
      { text: "COLLECTED", x: margin + 425, align: "right" },
      { text: "DUE", x: pageW - margin - 6, align: "right" },
    ], 17, true);
    for (const pc of breakdown.salesByProductCategory ?? []) {
      drawKeyRow([
        { text: pc.category, x: margin + 6, bold: true },
        { text: String(pc.count), x: margin + 210, align: "right" },
        { text: inr(pc.billedAmount), x: margin + 320, align: "right" },
        { text: inr(pc.collectedAmount), x: margin + 425, align: "right", color: [5, 150, 105] },
        { text: inr(pc.dueAmount), x: pageW - margin - 6, align: "right", color: [220, 38, 38] },
      ]);
    }
  }

  if (breakdown.salesByCategory.length > 0) {
    y += 10;
    drawKeyRow([
      { text: "CATEGORY", x: margin + 6 },
      { text: "COUNT", x: margin + 210, align: "right" },
      { text: "SALE", x: margin + 320, align: "right" },
      { text: "COLLECTED", x: margin + 425, align: "right" },
      { text: "DUE", x: pageW - margin - 6, align: "right" },
    ], 17, true);
    for (const cat of breakdown.salesByCategory) {
      drawKeyRow([
        { text: cat.category, x: margin + 6, bold: true },
        { text: String(cat.count), x: margin + 210, align: "right" },
        { text: inr(cat.billedAmount), x: margin + 320, align: "right" },
        { text: inr(cat.collectedAmount), x: margin + 425, align: "right", color: [5, 150, 105] },
        { text: inr(cat.dueAmount), x: pageW - margin - 6, align: "right", color: [220, 38, 38] },
      ]);
    }
  }
  y += 14;

  // SECTION 4: Advances, Credit Notes, Dues & Outflows (matching UI 4 KPI cards)
  drawSectionTitle("4. Advances, Credit Notes, Dues & Outflows");
  const a = breakdown.advancesAndDues;
  const o = breakdown.outflows;
  drawKpiCards([
    { label: "Product Credit Notes", value: `+${inr(a.productCreditNoteAmount)}`, sub: `${a.productCreditNoteCount} deposit(s)`, color: [5, 150, 105], bg: [236, 253, 245], border: [167, 243, 208] },
    { label: "Direct Advances", value: `+${inr(a.directAdvanceAmount)}`, sub: `${a.directAdvanceCount} advance(s)`, color: [3, 105, 161], bg: [240, 249, 255], border: [186, 230, 253] },
    { label: "Refunds Returned", value: `-${inr(a.refundReturnAmount)}`, sub: `${a.refundReturnCount} refund(s)`, color: [220, 38, 38], bg: [254, 242, 242], border: [254, 202, 202] },
    { label: "Due Cleared", value: `+${inr(a.dueClearedAmount)}`, sub: `${a.dueClearedCount} cleared · ${a.dueCollectionCount} partial`, color: [5, 150, 105] },
  ], 46);

  drawKeyRow([
    { text: "OUTFLOW TYPE", x: margin + 6 },
    { text: "COUNT", x: margin + 320, align: "right" },
    { text: "WORTH (RS.)", x: pageW - margin - 6, align: "right" },
  ], 17, true);
  const finRows: Array<[string, number | string, string]> = [
    ["Operating Expenses", o.expenseCount, `-${inr(o.expenseAmount)}`],
    ["Stock Purchase (PO) Payments", o.purchaseOrderCount, `-${inr(o.purchaseOrderAmount)}`],
    ["Customer Refunds", a.refundReturnCount, `-${inr(o.refundAmount)}`],
    ["Sales Return Refunds", "-", `-${inr(o.salesReturnRefundAmount)}`],
    ["Referral Payouts", "-", `-${inr(o.referralPayoutAmount)}`],
  ];
  for (const [label, cnt, amt] of finRows) {
    drawKeyRow([
      { text: label, x: margin + 6, bold: true },
      { text: String(cnt), x: margin + 320, align: "right" },
      { text: amt, x: pageW - margin - 6, align: "right", bold: true, color: [220, 38, 38] },
    ]);
  }
  drawKeyRow([
    { text: "Total Outflows", x: margin + 6 },
    { text: "-", x: margin + 320, align: "right" },
    { text: `-${inr(o.totalOutflowAmount)}`, x: pageW - margin - 6, align: "right", color: [220, 38, 38] },
  ], 17, false, true);

  if ((o.items?.length ?? 0) > 0) {
    y += 14;
    drawSectionTitle("5. Expenses, Product Purchases & All Outflows");
    drawKeyRow([
      { text: "REF / DOC", x: margin + 6 },
      { text: "TYPE", x: margin + 92 },
      { text: "PARTY / PAYEE", x: margin + 195 },
      { text: "MODE", x: margin + 305 },
      { text: "REMARKS", x: margin + 365 },
      { text: "AMOUNT", x: pageW - margin - 6, align: "right" },
    ], 17, true);
    for (const item of o.items ?? []) {
      drawKeyRow([
        { text: item.documentNumber.slice(0, 14), x: margin + 6, bold: true },
        { text: item.category.slice(0, 18), x: margin + 92 },
        { text: item.partyName.slice(0, 18), x: margin + 195 },
        { text: item.paymentMode.slice(0, 10), x: margin + 305 },
        { text: (item.remarks || "-").slice(0, 20), x: margin + 365 },
        { text: `-${inr(item.amount)}`, x: pageW - margin - 6, align: "right", bold: true, color: [220, 38, 38] },
      ]);
    }
  }

  const fileName = isSingleDay
    ? `Financial-Breakdown-${breakdown.fromDateKey}.pdf`
    : `Financial-Breakdown-${breakdown.fromDateKey}_to_${breakdown.toDateKey}.pdf`;
  doc.save(fileName);
}
