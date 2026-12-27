import { apiClient, unwrapApiData } from "@/services/api/api-client";
import { formatDisplayDateTime } from "@/lib/date-utils";
import type {
  ComplaintDto,
  ComplaintItem,
  CreateComplaintPayload,
  ListComplaintsQueryParams,
  ListComplaintsResponse,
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
}

export const complaintService = new ComplaintService();
