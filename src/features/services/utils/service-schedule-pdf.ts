import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { ServiceScheduleItem } from "@/types/customer-product.types";

function formatIsoDateLabel(iso?: string | null): string {
  if (!iso) return "—";
  const parts = iso.slice(0, 10).split("-");
  if (parts.length !== 3) return iso;
  const dt = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export interface ServiceSchedulePdfMeta {
  title: string;
  activeFilters: string[];
  totalCount: number;
}

/**
 * Generates and directly downloads an A4-landscape PDF file of the selected/filtered service list.
 */
export function exportServiceSchedulePdf(
  items: ServiceScheduleItem[],
  meta: ServiceSchedulePdfMeta,
): boolean {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const generatedAt = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Header
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(meta.title, 14, 14);

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Records Exported: ${items.length} (Matching Total: ${meta.totalCount})   |   Generated: ${generatedAt}`,
    14,
    20,
  );

  const filterText =
    meta.activeFilters.length > 0
      ? `Filters: ${meta.activeFilters.join("  •  ")}`
      : "Filters: All Records";
  const wrappedFilters = doc.splitTextToSize(filterText, 268) as string[];
  doc.text(wrappedFilters, 14, 25);

  const startY = 27 + wrappedFilters.length * 4;

  const bodyRows = items.map((item, idx) => {
    const customerLines = [
      item.customerName,
      `${item.customerPhone}${item.customerCode && item.customerCode !== "—" ? ` · ${item.customerCode}` : ""}`,
    ];

    const locationLines = [`Zone: ${item.zoneName} · Area: ${item.area}`];
    if (item.customerAddress) {
      locationLines.push(item.customerAddress);
    }

    const categoryName = item.productCategoryName || item.categoryName || null;
    const brandModel = [item.brand, item.modelName].filter(Boolean).join(" ");
    const productLines = [
      item.productName,
      categoryName ? `Category: ${categoryName}` : null,
      brandModel ? brandModel : null,
      item.serialNumber ? `S/N: ${item.serialNumber}` : "No Serial",
    ].filter((v): v is string => Boolean(v));

    const coverageLines = [
      item.coverageTag,
      item.serviceLimitLabel,
      item.expiredEntitlementNote || null,
    ].filter((v): v is string => Boolean(v));

    const lastServiceLines = item.lastServiceDate
      ? [
          formatIsoDateLabel(item.lastServiceDate),
          item.lastServiceNumber ? item.lastServiceNumber : null,
        ].filter((v): v is string => Boolean(v))
      : ["No prior service"];

    const dueDetail =
      item.daysUntilDue === null
        ? "No schedule set"
        : item.daysUntilDue < 0
          ? `${Math.abs(item.daysUntilDue)}d overdue`
          : item.daysUntilDue === 0
            ? "Due today"
            : `In ${item.daysUntilDue}d`;

    const upcomingLines = item.nextServiceDate
      ? [
          formatIsoDateLabel(item.nextServiceDate),
          `${item.dueStatus} (${dueDetail})`,
        ]
      : [item.dueStatus];

    return [
      String(idx + 1),
      customerLines.join("\n"),
      locationLines.join("\n"),
      productLines.join("\n"),
      coverageLines.join("\n"),
      lastServiceLines.join("\n"),
      upcomingLines.join("\n"),
    ];
  });

  autoTable(doc, {
    startY,
    head: [
      [
        "#",
        "Customer Name",
        "Location (Zone, Area & Address)",
        "Product Details",
        "Coverage Tag",
        "Last Service",
        "Upcoming Due Service",
      ],
    ],
    body: bodyRows,
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      valign: "top",
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [30, 41, 59],
      fontStyle: "bold",
      fontSize: 8,
    },
    columnStyles: {
      0: { cellWidth: 10, halign: "right" },
      1: { cellWidth: 42 },
      2: { cellWidth: 58 },
      3: { cellWidth: 52 },
      4: { cellWidth: 36 },
      5: { cellWidth: 34 },
      6: { cellWidth: 37 },
    },
    margin: { left: 14, right: 14 },
  });

  const fileDate = new Date().toISOString().slice(0, 10);
  doc.save(`service-list-${fileDate}.pdf`);
  return true;
}
