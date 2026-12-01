import type { CompanyBranding } from "@/types/branding.types";
import type {
  InvoiceTemplateData,
  InvoiceTemplateDefinition,
  InvoiceTemplateDocumentKind,
  InvoiceTemplateName,
} from "./invoice-template.types";

export const DEFAULT_INVOICE_TEMPLATE_NAME: InvoiceTemplateName = "professional-corporate";
export const DEFAULT_INVOICE_TEMPLATE_VERSION = "1.0.0";

export const INVOICE_TEMPLATES: readonly InvoiceTemplateDefinition[] = [
  {
    id: "professional-corporate",
    name: "Professional Corporate",
    version: "1.0.0",
    tagline: "Executive Navy Band & Structured B2B Ledger",
    description:
      "Authoritative corporate layout with an executive header band, dual seller/buyer cards, alternating line-item ledger, side-by-side Bank/UPI QR, and dual signatory blocks.",
    layout: "A4",
    accentLabel: "B2B Standard",
    features: [
      "Executive navy header",
      "Dual Seller & Buyer cards",
      "Side-by-side Bank & UPI QR",
      "Dual signature footer",
    ],
    supportedKinds: ["sales", "quotation", "purchase"],
  },
  {
    id: "modern-minimal",
    name: "Modern Minimal",
    version: "1.0.0",
    tagline: "Clean Editorial Typography & Airy Whitespace",
    description:
      "Contemporary Swiss-inspired A4 design with crisp hairline dividers, floating status pill, borderless line-item rows, and streamlined totals.",
    layout: "A4",
    accentLabel: "Minimalist",
    features: [
      "Generous A4 whitespace",
      "Hairline editorial grid",
      "Compact remittance strip",
      "Clean typographic hierarchy",
    ],
    supportedKinds: ["sales", "quotation", "purchase"],
  },
  {
    id: "gst-tax-invoice",
    name: "GST Tax Invoice",
    version: "1.0.0",
    tagline: "Full Indian GST Compliance & HSN/Tax Breakdown",
    description:
      "Formal double-bordered GST Tax Invoice featuring Seller/Buyer GSTIN & State Codes, Place of Supply, HSN/SAC columns, CGST/SGST/IGST split, and Amount in Words.",
    layout: "A4",
    accentLabel: "GST Compliant",
    features: [
      "HSN/SAC & Tax % columns",
      "CGST / SGST / IGST split",
      "Place of Supply & GSTIN",
      "Amount in INR Words",
    ],
    supportedKinds: ["sales", "quotation", "purchase"],
  },
  {
    id: "pos-thermal-receipt",
    name: "Supermarket POS Receipt",
    version: "1.0.0",
    tagline: "Compact 80mm / 58mm Retail Thermal Billing Slip",
    description:
      "Authentic supermarket & retail counter POS receipt with store GSTIN header, cashier & bill ref, item-wise discounts, GST summary, payment mode, UPI QR & barcode.",
    layout: "POS 80mm / 58mm",
    accentLabel: "Thermal POS",
    features: [
      "80mm & 58mm thermal widths",
      "Item-wise discount & GST",
      "Cash / UPI / Card & QR",
      "POS barcode & thank-you",
    ],
    supportedKinds: ["sales"],
  },
  {
    id: "service-classic",
    name: "Classic Field & AMC",
    version: "1.0.0",
    tagline: "Emerald Service Band, Ticket Strip & Parts vs Labour",
    description:
      "Purpose-built for field service, AMC visits, and spare-parts billing with a dedicated Equipment/Ticket & Warranty strip, parts vs labour rows, and customer sign-off.",
    layout: "A4",
    accentLabel: "Field & AMC",
    features: [
      "Equipment & Ticket strip",
      "Warranty / AMC badge",
      "Parts & Labour breakdown",
      "Customer sign-off block",
    ],
    supportedKinds: ["service_maintenance"],
  },
  {
    id: "service-modern",
    name: "Modern Service Executive",
    version: "1.0.0",
    tagline: "Indigo Split Header, Visit Timeline & Grouped Charges",
    description:
      "Contemporary service invoice separating Spare Parts & Labour Charges with technician dispatch card, service dates, GST breakdown, and digital remittance block.",
    layout: "A4",
    accentLabel: "Modern Service",
    features: [
      "Technician & dispatch card",
      "Spare vs Labour grouping",
      "Service date & visit type",
      "GST & UPI QR remittance",
    ],
    supportedKinds: ["service_maintenance"],
  },
  {
    id: "service-technical",
    name: "Technical Job Sheet & AMC",
    version: "1.0.0",
    tagline: "Formal Engineering Job Card & Tax Compliance Ledger",
    description:
      "Structured technical maintenance invoice with Asset/Serial specification matrix, HSN/SAC tax columns, coverage status, and dual technician/customer verification.",
    layout: "A4",
    accentLabel: "Job Sheet",
    features: [
      "Asset & Serial spec grid",
      "HSN/SAC & GST split",
      "Work performed summary",
      "Dual technician sign-off",
    ],
    supportedKinds: ["service_maintenance"],
  },
];

export function getTemplatesForKind(
  kind: InvoiceTemplateDocumentKind
): readonly InvoiceTemplateDefinition[] {
  return INVOICE_TEMPLATES.filter((t) => t.supportedKinds.includes(kind));
}

export function isValidInvoiceTemplateName(name: string | undefined | null): name is InvoiceTemplateName {
  return INVOICE_TEMPLATES.some((t) => t.id === name);
}

export function resolveInvoiceTemplateName(name: string | undefined | null): InvoiceTemplateName {
  if (name === "service-maintenance") return "service-classic";
  return isValidInvoiceTemplateName(name) ? name : DEFAULT_INVOICE_TEMPLATE_NAME;
}

export function resolveTemplateForKind(
  branding: Pick<
    CompanyBranding,
    | "selectedTemplateName"
    | "salesTemplateName"
    | "quotationTemplateName"
    | "purchaseTemplateName"
    | "serviceTemplateName"
  >,
  kind: InvoiceTemplateDocumentKind
): InvoiceTemplateName {
  const allowed = getTemplatesForKind(kind);
  const fallback = allowed[0]?.id || DEFAULT_INVOICE_TEMPLATE_NAME;
  const candidate = (() => {
    switch (kind) {
      case "quotation":
        return branding.quotationTemplateName;
      case "purchase":
        return branding.purchaseTemplateName;
      case "service_maintenance":
        return branding.serviceTemplateName;
      case "sales":
      default:
        return branding.salesTemplateName || branding.selectedTemplateName;
    }
  })();
  const normalized = candidate === "service-maintenance" ? "service-classic" : candidate;
  if (normalized && allowed.some((t) => t.id === normalized)) {
    return normalized as InvoiceTemplateName;
  }
  return fallback;
}

export function getSampleTemplateData(
  kind: InvoiceTemplateDocumentKind,
  branding: CompanyBranding
): InvoiceTemplateData {
  const prefix = branding.invoicePrefix || "INV-";
  const gstRate = Math.max(0, Number(branding.defaultGstRate) || 18);
  const stateLabel = branding.stateName
    ? `${branding.stateName}${branding.stateCode ? ` (${branding.stateCode})` : ""}`
    : "Telangana (36)";

  if (kind === "purchase") {
    const items = [
      {
        id: "po-1",
        name: "Commercial RO Membrane 4040 (High-Recovery)",
        description: "Industrial TFC membrane element — 2,400 GPD",
        hsn: "8421",
        itemType: "product",
        quantity: 4,
        unit: "Nos",
        unitPrice: 8500,
        discountAmount: 1000,
        gstRate,
        taxableAmount: 33000,
        taxAmount: Math.round((33000 * gstRate) / 100),
        lineTotal: Math.round(33000 * (1 + gstRate / 100)),
      },
      {
        id: "po-2",
        name: "SS-304 Multistage Booster Pump 2 HP",
        description: "3-Phase vertical multistage centrifugal pump",
        hsn: "8413",
        itemType: "product",
        quantity: 2,
        unit: "Nos",
        unitPrice: 14500,
        discountAmount: 0,
        gstRate,
        taxableAmount: 29000,
        taxAmount: Math.round((29000 * gstRate) / 100),
        lineTotal: Math.round(29000 * (1 + gstRate / 100)),
      },
    ];
    const taxableAmount = items.reduce((s, i) => s + i.taxableAmount, 0);
    const taxTotal = items.reduce((s, i) => s + i.taxAmount, 0);
    const discountTotal = items.reduce((s, i) => s + (i.discountAmount || 0), 0);
    const grandTotal = taxableAmount + taxTotal;
    return {
      kind,
      documentTitle: "PURCHASE INVOICE",
      documentNumber: "PO-2026-0148",
      issueDate: "28 Nov 2026",
      dueDate: "13 Dec 2026",
      status: "Approved",
      placeOfSupply: stateLabel,
      isInterState: false,
      partyLabel: "Supplier / Vendor",
      party: {
        name: "Aquatech Industrial Components Pvt. Ltd.",
        address: "Plot 88, IDA Jeedimetla, Hyderabad, Telangana - 500055",
        phone: "+91 40 2309 4412",
        email: "dispatch@aquatechcomponents.in",
        gstin: "36AABCA9182K1Z4",
        stateName: "Telangana",
        stateCode: "36",
      },
      items,
      subtotal: taxableAmount + discountTotal,
      discountTotal,
      taxableAmount,
      cgstAmount: Math.round(taxTotal / 2),
      sgstAmount: taxTotal - Math.round(taxTotal / 2),
      igstAmount: 0,
      taxTotal,
      grandTotal,
      paidAmount: 25000,
      balanceDue: grandTotal - 25000,
      notes: "Deliver consignment to Main Warehouse Dock #2 with test certificates.",
    };
  }

  if (kind === "quotation") {
    const items = [
      {
        id: "qt-1",
        name: "Commercial RO 500 LPH Skid Plant (SS-304)",
        description: "Complete skid with FRP vessels, dosing & PLC panel",
        hsn: "8421",
        itemType: "product",
        quantity: 1,
        unit: "Unit",
        unitPrice: 125000,
        discountAmount: 5000,
        gstRate,
        taxableAmount: 120000,
        taxAmount: Math.round((120000 * gstRate) / 100),
        lineTotal: Math.round(120000 * (1 + gstRate / 100)),
      },
      {
        id: "qt-2",
        name: "Annual Comprehensive Maintenance Contract (1 Year)",
        description: "4 scheduled preventive visits + breakdown support",
        hsn: "9987",
        itemType: "service",
        quantity: 1,
        unit: "Year",
        unitPrice: 18000,
        discountAmount: 0,
        gstRate,
        taxableAmount: 18000,
        taxAmount: Math.round((18000 * gstRate) / 100),
        lineTotal: Math.round(18000 * (1 + gstRate / 100)),
      },
    ];
    const taxableAmount = items.reduce((s, i) => s + i.taxableAmount, 0);
    const taxTotal = items.reduce((s, i) => s + i.taxAmount, 0);
    const discountTotal = items.reduce((s, i) => s + (i.discountAmount || 0), 0);
    const grandTotal = taxableAmount + taxTotal;
    return {
      kind,
      documentTitle: "QUOTATION",
      documentNumber: "QT-2026-0412",
      issueDate: "28 Nov 2026",
      validUntil: "12 Dec 2026",
      status: "Sent",
      placeOfSupply: stateLabel,
      isInterState: false,
      partyLabel: "Quotation Prepared For",
      party: {
        name: "Sunrise Diagnostics & Hospitals",
        address: "Road No. 2, Banjara Hills, Hyderabad, Telangana - 500034",
        phone: "+91 99887 65432",
        email: "procurement@sunrisediagnostics.in",
        gstin: "36AABCS4410M1Z9",
        stateName: "Telangana",
        stateCode: "36",
      },
      items,
      subtotal: taxableAmount + discountTotal,
      discountTotal,
      taxableAmount,
      cgstAmount: Math.round(taxTotal / 2),
      sgstAmount: taxTotal - Math.round(taxTotal / 2),
      igstAmount: 0,
      taxTotal,
      grandTotal,
      notes: "50% advance with PO, 50% on commissioning & handover.",
    };
  }

  if (kind === "service_maintenance") {
    const items = [
      {
        id: "srv-1",
        name: "Preventive Maintenance & Membrane Sanitization",
        description: "Full system flush, TDS calibration & pressure check",
        hsn: "9987",
        itemType: "service",
        quantity: 1,
        unit: "Visit",
        unitPrice: 1800,
        discountAmount: 0,
        gstRate,
        taxableAmount: 1800,
        taxAmount: Math.round((1800 * gstRate) / 100),
        lineTotal: Math.round(1800 * (1 + gstRate / 100)),
      },
      {
        id: "srv-2",
        name: "Technician Labour Charges (Field Visit)",
        description: "2.5 hrs on-site diagnostic & pump overhaul",
        hsn: "9987",
        itemType: "service",
        quantity: 1,
        unit: "Job",
        unitPrice: 1200,
        discountAmount: 200,
        gstRate,
        taxableAmount: 1000,
        taxAmount: Math.round((1000 * gstRate) / 100),
        lineTotal: Math.round(1000 * (1 + gstRate / 100)),
      },
      {
        id: "srv-3",
        name: "High-Pressure Solenoid Valve & Sediment Cartridge",
        description: "OEM replacement spare kit with 6-month warranty",
        hsn: "8421",
        itemType: "spare_part",
        quantity: 2,
        unit: "Nos",
        unitPrice: 1450,
        discountAmount: 0,
        gstRate,
        taxableAmount: 2900,
        taxAmount: Math.round((2900 * gstRate) / 100),
        lineTotal: Math.round(2900 * (1 + gstRate / 100)),
      },
    ];
    const taxableAmount = items.reduce((s, i) => s + i.taxableAmount, 0);
    const taxTotal = items.reduce((s, i) => s + i.taxAmount, 0);
    const discountTotal = items.reduce((s, i) => s + (i.discountAmount || 0), 0);
    const grandTotal = taxableAmount + taxTotal;
    return {
      kind,
      documentTitle: "SERVICE & MAINTENANCE INVOICE",
      documentNumber: "SRV-2026-0319",
      issueDate: "28 Nov 2026",
      dueDate: "05 Dec 2026",
      status: "Paid",
      placeOfSupply: stateLabel,
      isInterState: false,
      paymentMethod: "UPI / Bank Transfer",
      partyLabel: "Service Billed To",
      party: {
        name: "Apollo Diagnostics Centre",
        address: "100ft Road, Indiranagar, Bengaluru, Karnataka - 560038",
        phone: "+91 98450 22119",
        email: "facilities@apollodiagnostics.in",
        gstin: "29AAACA8821B1Z2",
        stateName: "Karnataka",
        stateCode: "29",
      },
      serviceContext: {
        ticketNumber: "SR-2026-0319",
        assetName: "Commercial RO 250 LPH Plant",
        serialNumber: "SN-RO250-88412",
        technicianName: "Rahul Sharma",
        technicianPhone: "+91 98111 45210",
        warrantyStatus: "Active AMC",
        amcRef: "AMC-2026-0092",
        serviceDate: "28 Nov 2026",
        completionDate: "28 Nov 2026",
        visitType: "Scheduled AMC + Spare Replacement",
      },
      items,
      subtotal: taxableAmount + discountTotal,
      discountTotal,
      taxableAmount,
      cgstAmount: Math.round(taxTotal / 2),
      sgstAmount: taxTotal - Math.round(taxTotal / 2),
      igstAmount: 0,
      taxTotal,
      grandTotal,
      paidAmount: grandTotal,
      balanceDue: 0,
      notes: "Equipment tested at 65 PSI output; TDS verified at 38 ppm after servicing.",
    };
  }

  // Default: Sales Invoice
  const items = [
    {
      id: "inv-1",
      name: "Commercial RO 250 LPH Plant (SS-304)",
      description: "Installation & commissioning included",
      hsn: "8421",
      itemType: "product",
      quantity: 1,
      unit: "Unit",
      unitPrice: 48000,
      discountAmount: 3000,
      gstRate,
      taxableAmount: 45000,
      taxAmount: Math.round((45000 * gstRate) / 100),
      lineTotal: Math.round(45000 * (1 + gstRate / 100)),
    },
    {
      id: "inv-2",
      name: "High-Pressure Booster Pump 1.5 HP",
      description: "Brass impeller with thermal overload protection",
      hsn: "8413",
      itemType: "spare_part",
      quantity: 1,
      unit: "Nos",
      unitPrice: 12500,
      discountAmount: 0,
      gstRate,
      taxableAmount: 12500,
      taxAmount: Math.round((12500 * gstRate) / 100),
      lineTotal: Math.round(12500 * (1 + gstRate / 100)),
    },
    {
      id: "inv-3",
      name: "Preventive Service & TDS Calibration Visit",
      description: "Technician inspection, sanitization & pressure tuning",
      hsn: "9987",
      itemType: "service",
      quantity: 2,
      unit: "Visit",
      unitPrice: 1500,
      discountAmount: 0,
      gstRate,
      taxableAmount: 3000,
      taxAmount: Math.round((3000 * gstRate) / 100),
      lineTotal: Math.round(3000 * (1 + gstRate / 100)),
    },
  ];
  const taxableAmount = items.reduce((s, i) => s + i.taxableAmount, 0);
  const taxTotal = items.reduce((s, i) => s + i.taxAmount, 0);
  const discountTotal = items.reduce((s, i) => s + (i.discountAmount || 0), 0);
  const grandTotal = taxableAmount + taxTotal;

  return {
    kind: "sales",
    documentTitle: "TAX INVOICE",
    documentNumber: `${prefix}2026-0891`,
    issueDate: "28 Nov 2026",
    dueDate: "13 Dec 2026",
    status: "Partially Paid",
    placeOfSupply: stateLabel,
    isInterState: false,
    cashierName: "Counter 01 · Ananya R.",
    paymentMethod: "UPI",
    partyLabel: "Billed To (Customer)",
    party: {
      name: "Apollo Diagnostics Centre",
      address: "100ft Road, Indiranagar, Bengaluru, Karnataka - 560038",
      phone: "+91 98450 22119",
      email: "accounts@apollodiagnostics.in",
      gstin: "29AAACA8821B1Z2",
      stateName: "Karnataka",
      stateCode: "29",
    },
    shippingAddress: "Apollo Diagnostics Lab Wing B, Indiranagar, Bengaluru - 560038",
    serviceContext: {
      ticketNumber: "SR-2026-0319",
      assetName: "Commercial RO 250 LPH Plant",
      serialNumber: "SN-RO250-88412",
      technicianName: "Rahul Sharma",
      warrantyStatus: "Active AMC",
      amcRef: "AMC-2026-0092",
    },
    items,
    subtotal: taxableAmount + discountTotal,
    discountTotal,
    taxableAmount,
    cgstAmount: Math.round(taxTotal / 2),
    sgstAmount: taxTotal - Math.round(taxTotal / 2),
    igstAmount: 0,
    taxTotal,
    grandTotal,
    paidAmount: 40000,
    balanceDue: grandTotal - 40000,
    notes: "Payment received via NEFT partial settlement; balance due within 15 days.",
  };
}
