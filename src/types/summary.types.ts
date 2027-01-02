export type SummaryTabKey =
  | "customers"
  | "amc"
  | "warranty"
  | "sales"
  | "service"
  | "inventory"
  | "crm";

export type SummaryCellValue = string | number | boolean | null;

export interface SummaryOverviewCardDto {
  tabKey: SummaryTabKey;
  label: string;
  metric: string;
  subMetric: string;
}

export interface SummaryKpiDto {
  label: string;
  value: string | number;
  format: "number" | "currency" | "percent" | "text";
  hint?: string;
}

export interface SummaryTableColumnDto {
  key: string;
  label: string;
  align?: "left" | "right";
  format?: "text" | "currency" | "number" | "status" | "date";
}

export type SummaryChildRow = Record<string, SummaryCellValue>;

export type SummaryRow = Record<string, SummaryCellValue | SummaryChildRow[] | undefined> & {
  children?: SummaryChildRow[];
};

export interface SummaryTableSectionDto {
  id: string;
  title: string;
  description?: string;
  reportKey?: string;
  columns: SummaryTableColumnDto[];
  childColumns?: SummaryTableColumnDto[];
  rows: SummaryRow[];
  page?: number;
  limit?: number;
  totalElements?: number;
  totalPages?: number;
}

export interface SummaryTabResponseDto {
  tabKey: SummaryTabKey;
  title: string;
  subtitle: string;
  kpis: SummaryKpiDto[];
  sections: SummaryTableSectionDto[];
}

export interface SummaryQueryParams {
  fromDate?: number;
  toDate?: number;
  search?: string;
  sectionId?: string;
  page?: number;
  limit?: number;
}
