export type GlobalSearchCategory =
  | "all"
  | "modules"
  | "customers"
  | "suppliers"
  | "leads"
  | "billing"
  | "quotations"
  | "sales"
  | "purchase"
  | "payments"
  | "credit-notes"
  | "inventory"
  | "services"
  | "complaints"
  | "amc"
  | "staff"
  | "masters";

export type SearchResultCategory = Exclude<GlobalSearchCategory, "all">;

export interface GlobalSearchItem {
  id: string;
  category: SearchResultCategory;
  title: string;
  subtitle?: string;
  code?: string;
  badge?: string;
  badgeTone?: "success" | "warning" | "destructive" | "info" | "muted";
  metaRightLabel?: string;
  metaRightValue?: string;
  actionLabel?: string;
  route: string;
  score?: number;
}

export interface GlobalSearchGroup {
  category: SearchResultCategory;
  label: string;
  total: number;
  items: GlobalSearchItem[];
}

export interface GlobalSearchApiResponse {
  query: string;
  total: number;
  categoryCounts: Partial<Record<SearchResultCategory, number>>;
  groups: GlobalSearchGroup[];
}

export interface RecentPageEntry {
  title: string;
  route: string;
  section?: string;
}
