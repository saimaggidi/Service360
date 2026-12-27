import { apiClient, unwrapApiData } from "@/services/api/api-client";
import type {
  ApproveAndSettlePayload,
  RejectApprovalPayload,
  ServiceAuditLogDto,
  WorkQueueFilters,
  WorkQueueListResponseDto,
  WorkQueueSortBy,
  WorkQueueSummaryDto,
  WorkQueueTab,
} from "@/types/service-work-queue.types";

class ServiceWorkQueueApiService {
  public async getSummary(settlementDelayLimitDays = 2): Promise<WorkQueueSummaryDto> {
    const res = await apiClient.get<
      { success?: boolean; data: WorkQueueSummaryDto } | WorkQueueSummaryDto
    >(`/api/customer-service-requests/work-queue/summary?settlementDelayLimitDays=${settlementDelayLimitDays}`);
    return unwrapApiData<WorkQueueSummaryDto>(res);
  }

  public async list(params: {
    tab: WorkQueueTab;
    page: number;
    limit: number;
    sortBy: WorkQueueSortBy;
    sortOrder?: "asc" | "desc";
    filters: WorkQueueFilters;
  }): Promise<WorkQueueListResponseDto> {
    const q = new URLSearchParams();
    q.set("tab", params.tab);
    q.set("page", String(params.page));
    q.set("limit", String(params.limit));
    q.set("sortBy", params.sortBy);
    if (params.sortOrder) q.set("sortOrder", params.sortOrder);

    const f = params.filters;
    if (f.search.trim()) q.set("search", f.search.trim().slice(0, 120));
    if (f.priority.length) q.set("priority", f.priority.join(","));
    if (f.technicianId.length) q.set("technicianId", f.technicianId.join(","));
    if (f.serviceType.length) q.set("serviceType", f.serviceType.join(","));
    if (f.productCategoryId.length) q.set("productCategoryId", f.productCategoryId.join(","));
    if (f.warrantyType.length) q.set("warrantyType", f.warrantyType.join(","));
    if (f.customerKind && f.customerKind !== "all") q.set("customerKind", f.customerKind);
    if (f.datePreset !== "all") q.set("datePreset", f.datePreset);
    if (f.fromDate) q.set("fromDate", f.fromDate);
    if (f.toDate) q.set("toDate", f.toDate);
    if (f.area.trim()) q.set("area", f.area.trim());
    if (f.dueWindow !== "all") q.set("dueWindow", f.dueWindow);
    if (f.overdueAgeBucket !== "all") q.set("overdueAgeBucket", f.overdueAgeBucket);
    if (f.paymentSubStatus !== "all") q.set("paymentSubStatus", f.paymentSubStatus);
    if (f.paymentMode !== "all") q.set("paymentMode", f.paymentMode);
    if (f.settlementDelayOverLimit) q.set("settlementDelayOverLimit", "true");
    if (f.settledFrom) q.set("settledFrom", f.settledFrom);
    if (f.settledTo) q.set("settledTo", f.settledTo);
    if (f.receivedBy.trim()) q.set("receivedBy", f.receivedBy.trim());
    if (f.cancelReason.trim()) q.set("cancelReason", f.cancelReason.trim());
    if (f.cancelledBy.trim()) q.set("cancelledBy", f.cancelledBy.trim());

    const res = await apiClient.get<
      { success?: boolean; data: WorkQueueListResponseDto } | WorkQueueListResponseDto
    >(`/api/customer-service-requests/work-queue?${q.toString()}`);
    return unwrapApiData<WorkQueueListResponseDto>(res);
  }

  public async bulkAssign(payload: {
    serviceRequestIds: string[];
    technicianId: string;
    notes?: string;
  }): Promise<{ updatedCount: number }> {
    const res = await apiClient.post<
      { success?: boolean; data: { updatedCount: number } } | { updatedCount: number }
    >("/api/customer-service-requests/work-queue/bulk-assign", payload);
    return unwrapApiData<{ updatedCount: number }>(res);
  }

  public async bulkReschedule(payload: {
    serviceRequestIds: string[];
    scheduledDate: string;
    timeSlot: string;
    notes?: string;
  }): Promise<{ updatedCount: number }> {
    const res = await apiClient.post<
      { success?: boolean; data: { updatedCount: number } } | { updatedCount: number }
    >("/api/customer-service-requests/work-queue/bulk-reschedule", payload);
    return unwrapApiData<{ updatedCount: number }>(res);
  }

  public async markPaymentReceived(payload: {
    serviceRequestIds: string[];
    officeVerifiedCash?: number;
    shortfallReason?: string;
    notes?: string;
    nextServiceDates: Array<{ serviceRequestId: string; nextServiceDate: string }>;
  }): Promise<{ settledCount: number }> {
    const res = await apiClient.post<
      { success?: boolean; data: { settledCount: number } } | { settledCount: number }
    >("/api/customer-service-requests/work-queue/mark-received", payload);
    return unwrapApiData<{ settledCount: number }>(res);
  }

  public async approveAndSettle(payload: ApproveAndSettlePayload): Promise<{
    id: string;
    approvalStatus: string;
    paymentStatus: string;
  }> {
    const res = await apiClient.post<
      | { success?: boolean; data: { id: string; approvalStatus: string; paymentStatus: string } }
      | { id: string; approvalStatus: string; paymentStatus: string }
    >("/api/customer-service-requests/work-queue/approve", payload);
    return unwrapApiData<{ id: string; approvalStatus: string; paymentStatus: string }>(res);
  }

  public async rejectToAssigned(payload: RejectApprovalPayload): Promise<{
    id: string;
    status: string;
  }> {
    const res = await apiClient.post<
      { success?: boolean; data: { id: string; status: string } } | { id: string; status: string }
    >("/api/customer-service-requests/work-queue/reject", payload);
    return unwrapApiData<{ id: string; status: string }>(res);
  }

  public async reopen(id: string, reason?: string): Promise<{ id: string; status: string }> {
    const res = await apiClient.post<
      { success?: boolean; data: { id: string; status: string } } | { id: string; status: string }
    >(`/api/customer-service-requests/${encodeURIComponent(id)}/reopen`, { reason });
    return unwrapApiData<{ id: string; status: string }>(res);
  }

  public async transitionStatus(
    id: string,
    payload: {
      targetWorkStatus: "unassigned" | "assigned" | "work_completed";
      technicianId?: string;
      notes?: string;
    },
  ): Promise<{ id: string; status: string }> {
    const res = await apiClient.post<
      { success?: boolean; data: { id: string; status: string } } | { id: string; status: string }
    >(`/api/customer-service-requests/${encodeURIComponent(id)}/transition`, payload);
    return unwrapApiData<{ id: string; status: string }>(res);
  }

  public async getAuditLogs(id: string): Promise<ServiceAuditLogDto[]> {
    const res = await apiClient.get<
      { success?: boolean; data: ServiceAuditLogDto[] } | ServiceAuditLogDto[]
    >(`/api/customer-service-requests/${encodeURIComponent(id)}/audit-logs`);
    return unwrapApiData<ServiceAuditLogDto[]>(res);
  }
}

export const serviceWorkQueueService = new ServiceWorkQueueApiService();
