import { apiClient } from "@/services/api/api-client";

export type AuditSeverity = "info" | "success" | "warning" | "destructive";
export type AuditStatus = "Success" | "Failed";

export interface AuditLogDto {
  id: string;
  organizationId: string;
  actorUserId: string | null;
  actorName: string;
  actorRole: string | null;
  staffId: string | null;
  module: string;
  action: string;
  entityType: string;
  entityId: string | null;
  entityLabel: string | null;
  description: string;
  severity: AuditSeverity;
  status: AuditStatus;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdDate: number;
}

export interface AuditOverviewDto {
  total: number;
  todayCount: number;
  failedOrAlertCount: number;
  uniqueActors: number;
}

export interface AuditFilterOptionsDto {
  modules: string[];
  actions: string[];
  actors: Array<{
    actorUserId: string | null;
    staffId: string | null;
    name: string;
    role: string | null;
  }>;
}

export interface AuditListParams {
  page?: number;
  limit?: number;
  search?: string;
  module?: string;
  action?: string;
  actorUserId?: string;
  staffId?: string;
  severity?: string;
  status?: string;
  entityType?: string;
  entityId?: string;
  fromDate?: number;
  toDate?: number;
}

export interface AuditListResult {
  items: AuditLogDto[];
  page: number;
  limit: number;
  totalElements: number;
  totalPages: number;
}

function toQueryString(params: AuditListParams): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "" && v !== "All") {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const auditService = {
  async list(params: AuditListParams = {}, _signal?: AbortSignal): Promise<AuditListResult> {
    return apiClient.get<AuditListResult>(`/api/audit-logs${toQueryString(params)}`);
  },

  async getOverview(params: AuditListParams = {}, _signal?: AbortSignal): Promise<AuditOverviewDto> {
    return apiClient.get<AuditOverviewDto>(`/api/audit-logs/overview${toQueryString(params)}`);
  },

  async getOptions(_signal?: AbortSignal): Promise<AuditFilterOptionsDto> {
    return apiClient.get<AuditFilterOptionsDto>("/api/audit-logs/options");
  },

  async getById(id: string): Promise<AuditLogDto> {
    return apiClient.get<AuditLogDto>(`/api/audit-logs/${id}`);
  },
};
