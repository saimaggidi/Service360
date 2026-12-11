import type { StaffType } from "./staff.types";

export type PerformancePeriod = "month" | "quarter" | "fy";
export type TargetUnit = "count" | "currency" | "percent";
export type PaceStatus = "Ahead" | "On Track" | "At Risk" | "Behind" | "No Target";

export interface TargetMetricDefinition {
  metricKey: string;
  metricLabel: string;
  unit: TargetUnit;
  defaultTarget: number;
  description: string;
}

export interface StaffTargetMetricDto {
  metricKey: string;
  metricLabel: string;
  unit: TargetUnit;
  description: string;
  targetValue: number;
  achievedValue: number;
  attainmentPct: number;
  weightage: number;
  incentiveNote: string | null;
  isActive: boolean;
  paceStatus: PaceStatus;
}

export interface StaffPerformanceTrendPoint {
  month: string;
  label: string;
  targetPct: number;
  achievedPct: number;
  primaryTarget: number;
  primaryAchieved: number;
  slaPct: number;
}

export interface StaffActivityBreakdownRow {
  month: string;
  label: string;
  paidServices: number;
  warrantyServices: number;
  amcVisits: number;
  installations: number;
  salesOrders: number;
  quotations: number;
  totalActivities: number;
  revenue: number;
}

export interface StaffProfilePerformanceDto {
  staffMemberId: string;
  staffCode: string;
  staffName: string;
  staffType: StaffType;
  roleName: string;
  month: string;
  period: PerformancePeriod;
  periodLabel: string;
  elapsedPct: number;
  overallAttainmentPct: number;
  overallPaceStatus: PaceStatus;
  activeTargetsCount: number;
  slaPct: number;
  totalRevenue: number;
  catalog: TargetMetricDefinition[];
  metrics: StaffTargetMetricDto[];
  trend: StaffPerformanceTrendPoint[];
  monthlyBreakdown: StaffActivityBreakdownRow[];
}

export interface TeamPerformanceMemberDto {
  staffMemberId: string;
  code: string;
  name: string;
  phone: string;
  staffType: StaffType;
  roleName: string;
  overallAttainmentPct: number;
  paceStatus: PaceStatus;
  activeTargetsCount: number;
  primaryMetricLabel: string;
  primaryUnit: TargetUnit;
  primaryTarget: number;
  primaryAchieved: number;
  secondaryMetricLabel: string;
  secondaryValue: number;
  slaPct: number;
  revenue: number;
  metrics: StaffTargetMetricDto[];
}

export interface TeamPerformanceResponseDto {
  month: string;
  period: PerformancePeriod;
  periodLabel: string;
  elapsedPct: number;
  kpis: {
    overallAttainmentPct: number;
    fieldAgentCount: number;
    officeSalesCount: number;
    fieldCallsCompleted: number;
    fieldInstallations: number;
    avgSlaPct: number;
    salesRevenue: number;
    quotationsSent: number;
    topPerformerName: string | null;
    topPerformerPct: number;
  };
  members: TeamPerformanceMemberDto[];
  trend: StaffPerformanceTrendPoint[];
  catalogs: {
    fieldAgent: TargetMetricDefinition[];
    officeSales: TargetMetricDefinition[];
  };
}

export interface StaffPerformanceQueryParams {
  month?: string;
  period?: PerformancePeriod;
  staffType?: StaffType;
  search?: string;
}

export interface StaffTargetEntryPayload {
  metricKey: string;
  targetValue: number;
  weightage?: number | null;
  incentiveNote?: string | null;
  isActive?: boolean;
}

export interface UpsertStaffTargetsPayload {
  month: string;
  targets: StaffTargetEntryPayload[];
  applyToStaffIds?: string[];
}

export interface BulkAssignTargetsPayload {
  month: string;
  staffType: StaffType;
  staffIds: string[];
  targets: StaffTargetEntryPayload[];
}

export interface CopyStaffTargetsPayload {
  fromMonth: string;
  toMonth: string;
  staffIds?: string[];
}
