export type PaginationParams = {
  page: number;
  pageSize: number;
};

export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type SortOrder = "asc" | "desc";

export type SortParams = {
  field: string;
  order: SortOrder;
};

export type BaseFilterParams = {
  search?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
};

export type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string;
};
