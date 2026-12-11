import type { StatusTone } from "@/components/data-primitives";
import type { StaffType } from "@/types/staff.types";
import type {
  PaceStatus,
  TargetMetricDefinition,
  TargetUnit,
} from "@/types/staff-performance.types";

export const FIELD_AGENT_CATALOG: TargetMetricDefinition[] = [
  {
    metricKey: "installations",
    metricLabel: "Installations Completed",
    unit: "count",
    defaultTarget: 20,
    description: "Product installations completed by this field agent",
  },
  {
    metricKey: "service_calls",
    metricLabel: "Service Calls Completed",
    unit: "count",
    defaultTarget: 40,
    description: "Completed customer service requests assigned to this technician",
  },
  {
    metricKey: "amc_visits",
    metricLabel: "AMC Visits Completed",
    unit: "count",
    defaultTarget: 20,
    description: "Scheduled AMC maintenance visits completed",
  },
  {
    metricKey: "warranty_services",
    metricLabel: "Warranty Services",
    unit: "count",
    defaultTarget: 15,
    description: "Completed warranty service visits",
  },
  {
    metricKey: "service_collections",
    metricLabel: "Service Collections",
    unit: "currency",
    defaultTarget: 75000,
    description: "Cash/UPI collected on completed service visits",
  },
  {
    metricKey: "leads_referred",
    metricLabel: "New Leads Referred",
    unit: "count",
    defaultTarget: 10,
    description: "Leads assigned to or referred by this field agent",
  },
  {
    metricKey: "complaints_resolved",
    metricLabel: "Complaints Resolved",
    unit: "count",
    defaultTarget: 15,
    description: "Customer complaints resolved or closed",
  },
];

export const OFFICE_SALES_CATALOG: TargetMetricDefinition[] = [
  {
    metricKey: "sales_revenue",
    metricLabel: "Sales Revenue",
    unit: "currency",
    defaultTarget: 500000,
    description: "Completed & billed sales order value",
  },
  {
    metricKey: "quotations_sent",
    metricLabel: "Quotations Sent",
    unit: "count",
    defaultTarget: 25,
    description: "Non-draft quotations created & shared with prospects",
  },
  {
    metricKey: "leads_converted",
    metricLabel: "Leads Converted / Won",
    unit: "count",
    defaultTarget: 12,
    description: "Assigned leads converted to customers or won",
  },
  {
    metricKey: "follow_ups_completed",
    metricLabel: "Follow-ups Completed",
    unit: "count",
    defaultTarget: 60,
    description: "Customer & lead follow-ups completed",
  },
  {
    metricKey: "amc_contracts",
    metricLabel: "AMC Contracts Closed",
    unit: "count",
    defaultTarget: 10,
    description: "New or renewed AMC contracts closed",
  },
  {
    metricKey: "complaints_resolved",
    metricLabel: "Desk Tickets Resolved",
    unit: "count",
    defaultTarget: 40,
    description: "Support complaints resolved or closed",
  },
  {
    metricKey: "payment_collections",
    metricLabel: "Payment Collections",
    unit: "currency",
    defaultTarget: 300000,
    description: "Invoice & due payments recorded",
  },
];

export function getCatalogForStaffType(staffType: StaffType): TargetMetricDefinition[] {
  return staffType === "Office / Sales Staff"
    ? OFFICE_SALES_CATALOG
    : FIELD_AGENT_CATALOG;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function getCurrentIstMonth(): string {
  const ist = new Date(Date.now() + 19800 * 1000);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function getPreviousMonth(ym: string): string {
  const [yStr, mStr] = ym.split("-");
  const d = new Date(Date.UTC(Number(yStr), Number(mStr) - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function formatMonthYearLabel(ym: string): string {
  const [yStr, mStr] = ym.split("-");
  const mIdx = Number(mStr) - 1;
  return `${MONTH_NAMES[mIdx] ?? mStr} ${yStr}`;
}

export function getRecentMonthOptions(count = 12): Array<{ value: string; label: string }> {
  const current = getCurrentIstMonth();
  const [cy, cm] = current.split("-").map(Number);
  const options: Array<{ value: string; label: string }> = [];
  for (let i = -1; i < count - 1; i += 1) {
    const d = new Date(Date.UTC(cy, cm - 1 - i, 1));
    const ym = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    options.push({ value: ym, label: formatMonthYearLabel(ym) });
  }
  return options;
}

export function formatTargetValue(value: number, unit: TargetUnit): string {
  if (unit === "currency") {
    return `₹${Math.round(value).toLocaleString("en-IN")}`;
  }
  if (unit === "percent") {
    return `${Math.round(value)}%`;
  }
  return Math.round(value).toLocaleString("en-IN");
}

export function getPaceTone(pace: PaceStatus): StatusTone {
  switch (pace) {
    case "Ahead":
      return "success";
    case "On Track":
      return "info";
    case "At Risk":
      return "warning";
    case "Behind":
      return "destructive";
    case "No Target":
    default:
      return "info";
  }
}

export function getAttainmentTone(pct: number): StatusTone {
  if (pct >= 100) return "success";
  if (pct >= 80) return "info";
  if (pct >= 55) return "warning";
  return "destructive";
}
