import { apiClient } from "@/services/api/api-client";
import { formatDisplayDate, formatDisplayDateTime } from "@/lib/date-utils";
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

function mapDtoToItem(dto: ComplaintDto): ComplaintItem {
  const createdDateTimeStr = resolveComplaintCreatedDateTime(dto);
  return {
    id: dto.complaintNumber,
    complaintId: dto.complaintId,
    serviceRequestId: dto.serviceRequestId || undefined,
    serviceRequestNumber: dto.serviceRequestNumber || null,
    customer: dto.customerName,
    customerPhone: dto.customerPhone,
    customerId: dto.customerId || null,
    customerType: dto.customerType,
    assigneeId: dto.assignedAgentId || null,
    subject: dto.subject,
    priority: dto.priority,
    category: "Customer Complaint",
    description: dto.remarks,
    assignee: dto.assignedAgentName || "Unassigned",
    status: dto.status,
    raised: createdDateTimeStr,
    createdDate: createdDateTimeStr,
    createdAt: Number(dto.createdDate) || undefined,
    scheduledDate: dto.scheduledDate || undefined,
    timeSlot: dto.timeSlot || undefined,
    sla:
      dto.priority === "Critical"
        ? "4 hrs left"
        : dto.priority === "High"
        ? "8 hrs left"
        : "24 hrs left",
    remarks: dto.remarks,
    history: dto.history || [],
  };
}

class ComplaintService {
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

    try {
      const res = await apiClient.get<
        { success?: boolean; data: ComplaintDto[]; pagination: ListComplaintsResponse["pagination"] } | ComplaintDto[]
      >(url);
      const rawItems: ComplaintDto[] = Array.isArray(res) ? res : res?.data || [];
      return rawItems.map(mapDtoToItem);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("[ComplaintService] Failed to fetch complaints:", msg);
      return [];
    }
  }

  /**
   * Retrieves live complaints for a specific customer.
   * GET /api/complaints/customer/:customerId
   */
  async listByCustomer(customerId: string): Promise<ComplaintItem[]> {
    if (!customerId || !UUID_REGEX.test(customerId)) return [];
    try {
      const res = await apiClient.get<
        { success?: boolean; data: ComplaintDto[] } | ComplaintDto[]
      >(`/api/complaints/customer/${customerId}`);
      const rawItems: ComplaintDto[] = Array.isArray(res) ? res : res?.data || [];
      return rawItems.map(mapDtoToItem);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[ComplaintService] Failed to load complaints for customer ${customerId}:`, msg);
      return [];
    }
  }

  /**
   * Retrieves single complaint details.
   * GET /api/complaints/:id
   */
  async getById(id: string): Promise<ComplaintItem | null> {
    try {
      const res = await apiClient.get<
        { success?: boolean; data: ComplaintDto } | ComplaintDto
      >(`/api/complaints/${id}`);
      const dto: ComplaintDto = "data" in res && res.data ? res.data : (res as ComplaintDto);
      return mapDtoToItem(dto);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[ComplaintService] Failed to get complaint ${id}:`, msg);
      return null;
    }
  }

  /**
   * Registers a new complaint ticket in PostgreSQL.
   * POST /api/complaints
   */
  async create(data: CreateComplaintPayload): Promise<ComplaintItem> {
    const res = await apiClient.post<
      { success?: boolean; data: ComplaintDto } | ComplaintDto
    >("/api/complaints", data);
    const dto: ComplaintDto = "data" in res && res.data ? res.data : (res as ComplaintDto);
    return mapDtoToItem(dto);
  }

  /**
   * Updates complaint details, status, or technician allocation.
   * PUT /api/complaints/:id
   */
  async update(complaintId: string, payload: UpdateComplaintPayload): Promise<ComplaintItem> {
    const res = await apiClient.put<
      { success?: boolean; data: ComplaintDto } | ComplaintDto
    >(`/api/complaints/${complaintId}`, payload);
    const dto: ComplaintDto = "data" in res && res.data ? res.data : (res as ComplaintDto);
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
    await apiClient.delete(`/api/complaints/${complaintId}`);
  }
}

export const complaintService = new ComplaintService();
