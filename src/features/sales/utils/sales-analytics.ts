import { formatDisplayDate } from "../../../lib/date-utils.ts";
import type { QuotationListDto } from "@/types/quotation.types";
import type { SalesOrderListDto } from "@/types/sales.types";

export type SalesPeriodPreset = "today" | "7d" | "30d" | "month" | "90d";

export interface SalesPeriodBounds {
  preset: SalesPeriodPreset;
  label: string;
  fromSec: number;
  toSec: number;
  daysCount: number;
}

export interface SalesTrendPoint {
  date: string;
  label: string;
  invoiced: number;
  collected: number;
  orders: number;
}

export interface SalesFunnelStage {
  key: "leads" | "quotations" | "accepted" | "orders" | "collected";
  label: string;
  count: number;
  valueLabel: string;
  conversionPct: number;
  href: string;
  accentClass: string;
}

export interface TopSalesCustomer {
  customerKey: string;
  customerName: string;
  customerPhone: string | null;
  ordersCount: number;
  invoiced: number;
  collected: number;
  outstanding: number;
}

export interface SalesOverviewSnapshot {
  totalOrders: number;
  totalInvoiced: number;
  totalCollected: number;
  totalOutstanding: number;
  completedOrders: number;
}

export interface QuotationOverviewSnapshot {
  totalCount: number;
  totalQuotedValue: number;
  acceptedValue: number;
  newThisMonth: number;
}

export interface LeadOverviewSnapshot {
  totalLeads: number;
  quotationShared: number;
  missedFollowUps: number;
}

export interface SalesCommandSummary {
  periodInvoiced: number;
  periodCollected: number;
  periodOutstanding: number;
  periodOrders: number;
  completedOrders: number;
  avgOrderValue: number;
  collectionRatePct: number;
  quoteAcceptancePct: number;
  trend: SalesTrendPoint[];
  funnel: SalesFunnelStage[];
  topCustomers: TopSalesCustomer[];
  pendingQuotations: QuotationListDto[];
  unpaidInvoices: SalesOrderListDto[];
  statusBreakdown: Array<{ status: string; count: number; amount: number }>;
}

const PRESET_LABELS: Record<SalesPeriodPreset, string> = {
  today: "Today",
  "7d": "Last 7 Days",
  "30d": "Last 30 Days",
  month: "This Month",
  "90d": "Last 90 Days",
};

/**
 * Formats an INR currency value cleanly for cards and charts.
 */
export function formatInrCurrency(amount: number, compact = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (compact) {
    const abs = Math.abs(safe);
    const sign = safe < 0 ? "-" : "";
    if (abs >= 1_00_00_000) {
      return `${sign}₹${(abs / 1_00_00_000).toFixed(2)} Cr`;
    }
    if (abs >= 1_00_000) {
      return `${sign}₹${(abs / 1_00_000).toFixed(2)} L`;
    }
    if (abs >= 1_000) {
      return `${sign}₹${(abs / 1_000).toFixed(1)}K`;
    }
  }
  return `₹${Math.round(safe).toLocaleString("en-IN")}`;
}

/**
 * Resolves inclusive local-day start/end Unix-second bounds for a Sales period preset.
 */
export function resolveSalesPeriodBounds(
  preset: SalesPeriodPreset,
  now: Date = new Date(),
): SalesPeriodBounds {
  const endDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  let startDay: Date;

  if (preset === "today") {
    startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  } else if (preset === "7d") {
    startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
  } else if (preset === "month") {
    startDay = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  } else if (preset === "90d") {
    startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 89, 0, 0, 0, 0);
  } else {
    startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29, 0, 0, 0, 0);
  }

  const msPerDay = 86_400_000;
  const daysCount = Math.max(1, Math.round((endDay.getTime() - startDay.getTime()) / msPerDay));

  return {
    preset,
    label: PRESET_LABELS[preset],
    fromSec: Math.floor(startDay.getTime() / 1000),
    toSec: Math.floor(endDay.getTime() / 1000),
    daysCount,
  };
}

function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Builds continuous daily buckets for Invoiced vs. Collected revenue across the selected period.
 */
export function buildSalesTrendSeries(
  orders: SalesOrderListDto[],
  fromSec: number,
  toSec: number,
): SalesTrendPoint[] {
  const startDate = new Date(fromSec * 1000);
  const endDate = new Date(toSec * 1000);
  const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const endCursor = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());

  const buckets = new Map<string, SalesTrendPoint>();
  while (cursor <= endCursor) {
    const iso = toLocalIsoDate(cursor);
    buckets.set(iso, {
      date: iso,
      label: formatDisplayDate(cursor).replace(/,\s*\d{4}$/, ""),
      invoiced: 0,
      collected: 0,
      orders: 0,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  for (const order of orders) {
    if (order.status === "Draft") continue;
    const rawSec = order.orderDate || order.createdAt;
    if (!rawSec) continue;
    const iso = toLocalIsoDate(new Date(rawSec * 1000));
    const bucket = buckets.get(iso);
    if (!bucket) continue;
    bucket.invoiced += Number(order.grandTotal || 0);
    bucket.collected += Number(order.amountPaid || 0);
    bucket.orders += 1;
  }

  return Array.from(buckets.values());
}

/**
 * Computes all Sales Command Center metrics strictly from live API responses.
 */
export function computeSalesCommandSummary(params: {
  bounds: SalesPeriodBounds;
  orders: SalesOrderListDto[];
  quotations: QuotationListDto[];
  salesOverview: SalesOverviewSnapshot | null;
  quotationOverview: QuotationOverviewSnapshot | null;
  leadOverview: LeadOverviewSnapshot | null;
}): SalesCommandSummary {
  const { bounds, orders, quotations, salesOverview, quotationOverview, leadOverview } = params;

  const activeOrders = orders;
  const billableOrders = activeOrders.filter((o) => o.status !== "Draft");

  const periodInvoiced = billableOrders.reduce((sum, o) => sum + Number(o.grandTotal || 0), 0);
  const periodCollected = billableOrders.reduce((sum, o) => sum + Number(o.amountPaid || 0), 0);
  const periodOutstanding = billableOrders.reduce(
    (sum, o) => sum + Math.max(0, Number(o.balanceDue || 0)),
    0,
  );
  const periodOrders = billableOrders.length;
  const completedOrders = billableOrders.filter(
    (o) => o.status === "Completed" && Number(o.balanceDue || 0) <= 0,
  ).length;
  const avgOrderValue = periodOrders > 0 ? Math.round(periodInvoiced / periodOrders) : 0;
  const collectionRatePct =
    periodInvoiced > 0 ? Math.min(100, Math.round((periodCollected / periodInvoiced) * 100)) : 0;

  const quotedValue = quotationOverview?.totalQuotedValue ?? 0;
  const acceptedValue = quotationOverview?.acceptedValue ?? 0;
  const quoteAcceptancePct =
    quotedValue > 0 ? Math.min(100, Math.round((acceptedValue / quotedValue) * 100)) : 0;

  const trend = buildSalesTrendSeries(billableOrders, bounds.fromSec, bounds.toSec);

  const leadsCount = leadOverview?.totalLeads ?? 0;
  const quotationsCount = quotationOverview?.totalCount ?? quotations.length;
  const acceptedCount = quotations.filter((q) => {
    const name = (q.status?.name || "").toLowerCase();
    return name.includes("accept") || name.includes("approv") || name.includes("convert");
  }).length;
  const totalOrdersCount = salesOverview?.totalOrders ?? periodOrders;
  const totalInvoicedValue = salesOverview?.totalInvoiced ?? periodInvoiced;
  const totalCollectedValue = salesOverview?.totalCollected ?? periodCollected;

  const safePct = (num: number, den: number) =>
    den > 0 ? Math.min(100, Math.round((num / den) * 100)) : 0;

  const funnel: SalesFunnelStage[] = [
    {
      key: "leads",
      label: "Active Leads",
      count: leadsCount,
      valueLabel: `${leadOverview?.quotationShared ?? 0} quoted`,
      conversionPct: 100,
      href: "/leads",
      accentClass: "bg-sky-500",
    },
    {
      key: "quotations",
      label: "Quotations Issued",
      count: quotationsCount,
      valueLabel: formatInrCurrency(quotedValue, true),
      conversionPct: leadsCount > 0 ? safePct(quotationsCount, leadsCount) : 100,
      href: "/quotations",
      accentClass: "bg-indigo-500",
    },
    {
      key: "accepted",
      label: "Accepted Quotes",
      count: acceptedCount,
      valueLabel: formatInrCurrency(acceptedValue, true),
      conversionPct: safePct(acceptedValue || acceptedCount, quotedValue || quotationsCount),
      href: "/quotations",
      accentClass: "bg-violet-500",
    },
    {
      key: "orders",
      label: "Billed / Orders",
      count: totalOrdersCount,
      valueLabel: formatInrCurrency(totalInvoicedValue, true),
      conversionPct: safePct(totalOrdersCount, quotationsCount || totalOrdersCount),
      href: "/billing",
      accentClass: "bg-amber-500",
    },
    {
      key: "collected",
      label: "Cash Collected",
      count: salesOverview?.completedOrders ?? completedOrders,
      valueLabel: formatInrCurrency(totalCollectedValue, true),
      conversionPct: safePct(totalCollectedValue, totalInvoicedValue),
      href: "/payments",
      accentClass: "bg-emerald-500",
    },
  ];

  // Top customers in the selected period
  const customerMap = new Map<string, TopSalesCustomer>();
  for (const order of billableOrders) {
    const key = order.customerId || `${order.customerName}:${order.customerPhone || ""}`;
    const existing = customerMap.get(key) ?? {
      customerKey: key,
      customerName: order.customerName || "Walk-in Customer",
      customerPhone: order.customerPhone || null,
      ordersCount: 0,
      invoiced: 0,
      collected: 0,
      outstanding: 0,
    };
    existing.ordersCount += 1;
    existing.invoiced += Number(order.grandTotal || 0);
    existing.collected += Number(order.amountPaid || 0);
    existing.outstanding += Math.max(0, Number(order.balanceDue || 0));
    customerMap.set(key, existing);
  }
  const topCustomers = Array.from(customerMap.values())
    .sort((a, b) => b.invoiced - a.invoiced)
    .slice(0, 6);

  // Action queue: pending/draft/sent/accepted quotations not rejected/cancelled
  const pendingQuotations = quotations
    .filter((q) => {
      const s = (q.status?.name || "").toLowerCase();
      return !s.includes("reject") && !s.includes("cancel") && !s.includes("lost") && !s.includes("convert");
    })
    .sort((a, b) => Number(b.grandTotal || 0) - Number(a.grandTotal || 0))
    .slice(0, 6);

  // Action queue: unpaid / partial / overdue invoices sorted by highest balance due
  const unpaidInvoices = billableOrders
    .filter((o) => Number(o.balanceDue || 0) > 0)
    .sort((a, b) => Number(b.balanceDue || 0) - Number(a.balanceDue || 0))
    .slice(0, 6);

  // Status breakdown for period orders
  const statusMap = new Map<string, { status: string; count: number; amount: number }>();
  for (const order of activeOrders) {
    const status = order.status || "Draft";
    const entry = statusMap.get(status) ?? { status, count: 0, amount: 0 };
    entry.count += 1;
    entry.amount += Number(order.grandTotal || 0);
    statusMap.set(status, entry);
  }
  const statusBreakdown = Array.from(statusMap.values()).sort((a, b) => b.amount - a.amount);

  return {
    periodInvoiced,
    periodCollected,
    periodOutstanding,
    periodOrders,
    completedOrders,
    avgOrderValue,
    collectionRatePct,
    quoteAcceptancePct,
    trend,
    funnel,
    topCustomers,
    pendingQuotations,
    unpaidInvoices,
    statusBreakdown,
  };
}
