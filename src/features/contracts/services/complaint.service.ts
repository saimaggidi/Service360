import { apiClient, unwrapApiData } from "@/services/api/api-client";
import { formatDisplayDateTime } from "@/lib/date-utils";
import type {
  CloseRemarkPayload,
  ComplaintDto,
  ComplaintItem,
  CreateComplaintPayload,
  ListComplaintsQueryParams,
  ListComplaintsResponse,
  ListRemarksQueryParams,
  ListRemarksResponse,
  RemarkPeriod,
  RemarksSummary,
  UpdateComplaintPayload,
} from "@/types/complaint.types";

export type { ComplaintItem };

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function resolveComplaintCreatedDateTime(dto: ComplaintDto): string {
  if (dto.createdDate && Number(dto.createdDate) > 0) {
    const formatted = formatDisplayDateTime(Number(dto.createdDate));
    if (formatted && formatted !== "—") return formatted;
  }
  if (dto.history && dto.history.length > 0 && dto.history[0]?.date) {
    const historyDate = dto.history[0].date;
    const formatted = formatDisplayDateTime(historyDate);
    return formatted !== "—" ? formatted : historyDate;
  }
  return formatDisplayDateTime(Date.now());
}

export function isValidComplaintDto(dto: unknown): dto is ComplaintDto {
  if (!dto || typeof dto !== "object") return false;
  const d = dto as Record<string, unknown>;
  return (
    typeof d.complaintNumber === "string" &&
    d.complaintNumber.trim().length > 0 &&
    typeof d.subject === "string" &&
    typeof d.customerName === "string"
  );
}

export function extractComplaintDto(res: unknown): ComplaintDto {
  if (!res || typeof res !== "object") {
    throw new Error("Invalid API response: payload is empty or not an object");
  }
  const r = res as { success?: boolean; data?: unknown; message?: string };
  if (r.success === false) {
    throw new Error(r.message || "API request returned an unsuccessful status");
  }
  const candidate = "data" in r && r.data ? r.data : res;
  if (!isValidComplaintDto(candidate)) {
    throw new Error("Invalid complaint record received: missing mandatory fields (complaintNumber, subject, or customerName)");
  }
  return candidate;
}

export function mapDtoToItem(dto: ComplaintDto): ComplaintItem {
  if (!isValidComplaintDto(dto)) {
    throw new Error("Cannot map invalid complaint DTO: missing mandatory fields");
  }
  const createdDateTimeStr = resolveComplaintCreatedDateTime(dto);
  const remarkCatMatch = (dto.remarks || "").match(/Product Category:\s*([^\r\n]+)/i);
  const resolvedProductCategory =
    dto.productCategoryName || (remarkCatMatch ? remarkCatMatch[1].trim() : null) || null;
  return {
    id: dto.complaintNumber,
    complaintId: dto.complaintId,
    complaintNumber: dto.complaintNumber,
    serviceRequestId: dto.serviceRequestId || undefined,
    serviceRequestNumber: dto.serviceRequestNumber || null,
    productCategoryName: resolvedProductCategory,
    customer: dto.customerName,
    customerPhone: dto.customerPhone || "—",
    customerId: dto.customerId || null,
    customerType: dto.customerType || "Existing",
    assigneeId: dto.assignedAgentId || null,
    subject: dto.subject,
    priority: dto.priority || "Medium",
    category: "Customer Complaint",
    description: dto.remarks || dto.subject,
    assignee: dto.assignedAgentName && dto.assignedAgentName.trim() ? dto.assignedAgentName.trim() : "Unassigned",
    status: dto.status || "Open",
    raised: createdDateTimeStr,
    createdDate: createdDateTimeStr,
    createdAt: Number(dto.createdDate) || undefined,
    scheduledDate: dto.scheduledDate || undefined,
    timeSlot: dto.timeSlot || undefined,
    sla: "Not configured",
    remarks: dto.remarks || "",
    isRemark: Boolean(dto.isRemark),
    previousServiceRequestId: dto.previousServiceRequestId || null,
    previousAgentId: dto.previousAgentId || null,
    previousAgentName: dto.previousAgentName || null,
    daysSinceLastService:
      typeof dto.daysSinceLastService === "number" ? dto.daysSinceLastService : null,
    remarkResolutionType: dto.remarkResolutionType || null,
    remarkClosedAt:
      typeof dto.remarkClosedAt === "number" ? dto.remarkClosedAt : null,
    remarkClosedBy: dto.remarkClosedBy || null,
    remarkNotes: dto.remarkNotes || null,
    history: Array.isArray(dto.history) ? dto.history : [],
  };
}

class ComplaintService {
  /**
   * GET /api/complaints/overview
   * Lightweight SQL-aggregated KPIs for Complaints overview cards.
   */
  async getOverview(): Promise<{
    open: number;
    critical: number;
    resolvedMtd: number;
    avgResolutionHours: number;
  }> {
    type ComplaintOverviewPayload = {
      open: number;
      critical: number;
      resolvedMtd: number;
      avgResolutionHours: number;
    };
    const res = await apiClient.get<ComplaintOverviewPayload | { data?: ComplaintOverviewPayload | null }>(
      "/api/complaints/overview"
    );
    const data = unwrapApiData(res);
    return {
      open: Number(data?.open ?? 0),
      critical: Number(data?.critical ?? 0),
      resolvedMtd: Number(data?.resolvedMtd ?? 0),
      avgResolutionHours: Number(data?.avgResolutionHours ?? 0),
    };
  }

  /**
   * Retrieves organization-wide complaints from the live PostgreSQL backend.
   * GET /api/complaints
   */
  async list(params?: ListComplaintsQueryParams): Promise<ComplaintItem[]> {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.search?.trim()) query.set("search", params.search.trim());
    if (params?.status && params.status !== "all") query.set("status", params.status);
    if (params?.priority && params.priority !== "all") query.set("priority", params.priority);
    if (params?.customerType && params.customerType !== "all") query.set("customerType", params.customerType);
    if (params?.customerId) query.set("customerId", params.customerId);
    if (params?.sortBy) query.set("sortBy", params.sortBy);
    if (params?.sortOrder) query.set("sortOrder", params.sortOrder);

    const qs = query.toString();
    const url = qs ? `/api/complaints?${qs}` : "/api/complaints";

    const res = await apiClient.get<
      { success?: boolean; data: ComplaintDto[]; pagination: ListComplaintsResponse["pagination"] } | ComplaintDto[]
    >(url);
    if (res && typeof res === "object" && "success" in res && res.success === false) {
      throw new Error("Failed to load complaints: server returned success false");
    }
    const rawItems: unknown[] = Array.isArray(res)
      ? res
      : res && typeof res === "object" && "data" in res && Array.isArray(res.data)
      ? res.data
      : [];
    return rawItems.filter(isValidComplaintDto).map(mapDtoToItem);
  }

  /**
   * Retrieves live complaints for a specific customer.
   * GET /api/complaints/customer/:customerId
   */
  async listByCustomer(customerId: string): Promise<ComplaintItem[]> {
    if (!customerId || !UUID_REGEX.test(customerId)) {
      throw new Error(`Invalid customer ID '${customerId}': must be a valid UUID`);
    }
    const res = await apiClient.get<
      { success?: boolean; data: ComplaintDto[] } | ComplaintDto[]
    >(`/api/complaints/customer/${customerId}`);
    if (res && typeof res === "object" && "success" in res && res.success === false) {
      throw new Error("Failed to load customer complaints: server returned success false");
    }
    const rawItems: unknown[] = Array.isArray(res)
      ? res
      : res && typeof res === "object" && "data" in res && Array.isArray(res.data)
      ? res.data
      : [];
    return rawItems.filter(isValidComplaintDto).map(mapDtoToItem);
  }

  /**
   * Retrieves single complaint details.
   * GET /api/complaints/:id
   */
  async getById(id: string): Promise<ComplaintItem> {
    if (!id || !id.trim()) {
      throw new Error("Complaint ID is required to fetch details");
    }
    const res = await apiClient.get<
      { success?: boolean; data?: ComplaintDto } | ComplaintDto
    >(`/api/complaints/${id.trim()}`);
    const dto = extractComplaintDto(res);
    return mapDtoToItem(dto);
  }

  /**
   * Registers a new complaint ticket in PostgreSQL.
   * POST /api/complaints
   */
  async create(data: CreateComplaintPayload): Promise<ComplaintItem> {
    const isGuest = data.customerType === "Guest";
    const payload: CreateComplaintPayload = {
      ...data,
      customerType: data.customerType || "Existing",
      customerId: isGuest ? null : (data.customerId ?? null),
    };
    const res = await apiClient.post<
      { success?: boolean; data?: ComplaintDto } | ComplaintDto
    >("/api/complaints", payload);
    const dto = extractComplaintDto(res);
    return mapDtoToItem(dto);
  }

  /**
   * Updates complaint details, status, or technician allocation.
   * PUT /api/complaints/:id
   */
  async update(complaintId: string, payload: UpdateComplaintPayload): Promise<ComplaintItem> {
    if (!complaintId || !complaintId.trim()) {
      throw new Error("Cannot update complaint: complaint ID is required");
    }
    const res = await apiClient.put<
      { success?: boolean; data?: ComplaintDto } | ComplaintDto
    >(`/api/complaints/${complaintId.trim()}`, payload);
    const dto = extractComplaintDto(res);
    return mapDtoToItem(dto);
  }

  /**
   * Assigns an agent to a complaint and synchronizes or provisions the linked Service Request.
   */
  async assignAgent(
    complaintId: string,
    agentId: string,
    agentName: string,
    scheduledDate?: string,
    timeSlot?: string
  ): Promise<ComplaintItem> {
    return this.update(complaintId, {
      assignedAgentId: agentId,
      assignedAgentName: agentName,
      scheduledDate: scheduledDate || null,
      timeSlot: timeSlot || null,
      status: "Assigned",
      logNote: `Assigned technician ${agentName}`,
    });
  }

  /**
   * Soft deletes a complaint.
   * DELETE /api/complaints/:id
   */
  async delete(complaintId: string): Promise<void> {
    if (!complaintId || !complaintId.trim()) {
      throw new Error("Cannot delete complaint: complaint ID is required");
    }
    await apiClient.delete(`/api/complaints/${complaintId.trim()}`);
  }

  /**
   * GET /api/complaints/remarks
   * Lists 10-day recall remarks with summary KPIs.
   */
  async listRemarks(params?: ListRemarksQueryParams): Promise<ListRemarksResponse> {
    const query = new URLSearchParams();
    if (params?.period) query.set("period", params.period);
    if (params?.agentId) query.set("agentId", params.agentId);
    if (params?.resolutionType && params.resolutionType !== "all") {
      query.set("resolutionType", params.resolutionType);
    }
    if (params?.status && params.status !== "all") query.set("status", params.status);
    if (params?.search?.trim()) query.set("search", params.search.trim());
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));

    const qs = query.toString();
    const url = qs ? `/api/complaints/remarks?${qs}` : "/api/complaints/remarks";
    type RawRemarksResponse = {
      success?: boolean;
      data?: ComplaintDto[] | { items?: ComplaintDto[]; summary?: Partial<RemarksSummary>; remarkRecycleDays?: number; pagination?: ListComplaintsResponse["pagination"] } | null;
      items?: ComplaintDto[];
      summary?: Partial<RemarksSummary>;
      remarkRecycleDays?: number;
      pagination?: ListComplaintsResponse["pagination"];
    };
    const res = await apiClient.get<RawRemarksResponse>(url);
    if (res && typeof res === "object" && res.success === false) {
      throw new Error("Failed to load remarks: server returned success false");
    }
    const nested =
      res?.data && !Array.isArray(res.data) && typeof res.data === "object"
        ? res.data
        : null;
    const rawItems: unknown[] = Array.isArray(res?.data)
      ? res.data
      : Array.isArray(nested?.items)
      ? nested.items
      : Array.isArray(res?.items)
      ? res.items
      : [];
    const s = nested?.summary ?? res?.summary;
    const pagination = nested?.pagination ?? res?.pagination;
    const recycleDaysRaw = Number(nested?.remarkRecycleDays ?? res?.remarkRecycleDays);
    return {
      items: rawItems.filter(isValidComplaintDto).map(mapDtoToItem),
      summary: {
        total: Number(s?.total ?? 0),
        openCount: Number(s?.openCount ?? 0),
        workFaults: Number(s?.workFaults ?? 0),
        generalInquiry: Number(s?.generalInquiry ?? 0),
        generalProblem: Number(s?.generalProblem ?? 0),
        dayCount: Number(s?.dayCount ?? 0),
        weekCount: Number(s?.weekCount ?? 0),
        monthCount: Number(s?.monthCount ?? 0),
      },
      remarkRecycleDays:
        Number.isInteger(recycleDaysRaw) && recycleDaysRaw >= 1 && recycleDaysRaw <= 365
          ? recycleDaysRaw
          : 10,
      pagination: pagination ?? {
        page: params?.page ?? 1,
        limit: params?.limit ?? 50,
        totalCount: rawItems.length,
        totalPages: 1,
      },
    };
  }

  /**
   * GET /api/complaints/staff/:staffId/remarks
   * Lists 10-day recall remarks attributed to a staff member with Day/Week/Month summary counts.
   */
  async getStaffRemarks(
    staffId: string,
    period: RemarkPeriod = "all",
    page = 1,
    limit = 50
  ): Promise<ListRemarksResponse> {
    if (!staffId || !UUID_REGEX.test(staffId)) {
      return {
        items: [],
        summary: {
          total: 0,
          openCount: 0,
          workFaults: 0,
          generalInquiry: 0,
          generalProblem: 0,
          dayCount: 0,
          weekCount: 0,
          monthCount: 0,
        },
        pagination: { page, limit, totalCount: 0, totalPages: 1 },
      };
    }
    const query = new URLSearchParams({
      period,
      page: String(page),
      limit: String(limit),
    });
    type RawRemarksResponse = {
      success?: boolean;
      data?: ComplaintDto[] | { items?: ComplaintDto[]; summary?: Partial<RemarksSummary>; remarkRecycleDays?: number; pagination?: ListComplaintsResponse["pagination"] } | null;
      items?: ComplaintDto[];
      summary?: Partial<RemarksSummary>;
      remarkRecycleDays?: number;
      pagination?: ListComplaintsResponse["pagination"];
    };
    const res = await apiClient.get<RawRemarksResponse>(
      `/api/complaints/staff/${staffId}/remarks?${query.toString()}`
    );
    if (res && typeof res === "object" && res.success === false) {
      throw new Error("Failed to load staff remarks: server returned success false");
    }
    const nested =
      res?.data && !Array.isArray(res.data) && typeof res.data === "object"
        ? res.data
        : null;
    const rawItems: unknown[] = Array.isArray(res?.data)
      ? res.data
      : Array.isArray(nested?.items)
      ? nested.items
      : Array.isArray(res?.items)
      ? res.items
      : [];
    const s = nested?.summary ?? res?.summary;
    const pagination = nested?.pagination ?? res?.pagination;
    const recycleDaysRaw = Number(nested?.remarkRecycleDays ?? res?.remarkRecycleDays);
    return {
      items: rawItems.filter(isValidComplaintDto).map(mapDtoToItem),
      summary: {
        total: Number(s?.total ?? 0),
        openCount: Number(s?.openCount ?? 0),
        workFaults: Number(s?.workFaults ?? 0),
        generalInquiry: Number(s?.generalInquiry ?? 0),
        generalProblem: Number(s?.generalProblem ?? 0),
        dayCount: Number(s?.dayCount ?? 0),
        weekCount: Number(s?.weekCount ?? 0),
        monthCount: Number(s?.monthCount ?? 0),
      },
      remarkRecycleDays:
        Number.isInteger(recycleDaysRaw) && recycleDaysRaw >= 1 && recycleDaysRaw <= 365
          ? recycleDaysRaw
          : 10,
      pagination: pagination ?? {
        page,
        limit,
        totalCount: rawItems.length,
        totalPages: 1,
      },
    };
  }

  /**
   * GET /api/complaints/remarks/settings
   * Retrieves the organization's dynamic remark recycle window in days.
   */
  async getRemarkSettings(): Promise<{ remarkRecycleDays: number }> {
    const res = await apiClient.get<
      { remarkRecycleDays?: number } | { data?: { remarkRecycleDays?: number } | null }
    >("/api/complaints/remarks/settings");
    const data = unwrapApiData(res);
    const val = Number(data?.remarkRecycleDays);
    return {
      remarkRecycleDays:
        Number.isInteger(val) && val >= 1 && val <= 365 ? val : 10,
    };
  }

  /**
   * PUT /api/complaints/remarks/settings
   * Updates the organization's dynamic remark recycle window in days (1..365).
   */
  async updateRemarkSettings(
    remarkRecycleDays: number
  ): Promise<{ remarkRecycleDays: number }> {
    const res = await apiClient.put<
      { remarkRecycleDays?: number } | { data?: { remarkRecycleDays?: number } | null }
    >("/api/complaints/remarks/settings", { remarkRecycleDays });
    const data = unwrapApiData(res);
    const val = Number(data?.remarkRecycleDays);
    return {
      remarkRecycleDays:
        Number.isInteger(val) && val >= 1 && val <= 365 ? val : remarkRecycleDays,
    };
  }

  /**
   * POST /api/complaints/:id/close-remark
   * Closes a 10-day remark with a structured resolution type.
   */
  async closeRemark(id: string, payload: CloseRemarkPayload): Promise<ComplaintItem> {
    if (!id || !id.trim()) {
      throw new Error("Remark complaint ID is required");
    }
    const res = await apiClient.post<
      { success?: boolean; data?: ComplaintDto } | ComplaintDto
    >(`/api/complaints/${id.trim()}/close-remark`, payload);
    const dto = extractComplaintDto(res);
    return mapDtoToItem(dto);
  }
}

export const complaintService = new ComplaintService();
