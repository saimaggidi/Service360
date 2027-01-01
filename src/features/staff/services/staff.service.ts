import { apiClient, unwrapApiData } from "@/services/api/api-client";
import { StorageRepository } from "@/services/storage/repository.service";
import type {
  CreateStaffInput,
  UpdateStaffInput,
  StaffDto,
  StaffListParams,
  StaffListResponse,
  StaffStatsDto,
  StaffOption,
  StaffType,
} from "@/types/staff.types";
import type {
  BulkAssignTargetsPayload,
  CopyStaffTargetsPayload,
  StaffPerformanceQueryParams,
  StaffProfilePerformanceDto,
  TeamPerformanceResponseDto,
  UpsertStaffTargetsPayload,
} from "@/types/staff-performance.types";

export interface StaffServiceItem {
  id: string;
  name?: string;
  phone?: string;
  email?: string;
  designation?: string;
  staffType?: string;
  [key: string]: string | number | boolean | null | undefined | object;
}

export interface StaffCashSubmissionItem {
  serviceRequestId: string;
  requestNumber: string;
  invoiceId: string | null;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string | null;
  serviceDate: string;
  paymentMode: string;
  invoiceTotal: number;
  collectedAmount: number;
  submittedAmount: number;
  pendingAmount: number;
  status: "Settled" | "Partial" | "Pending";
  shortfallReason: string | null;
  settlementNotes: string | null;
  closureTimestamp: number;
}

export interface StaffCashSubmissionsResponse {
  staffId: string;
  items: StaffCashSubmissionItem[];
  summary: {
    totalCollected: number;
    totalSubmitted: number;
    totalPending: number;
    pendingCount: number;
    totalCount: number;
  };
}

export interface SettleStaffCashPayload {
  submittedCash: number;
  submittedUpi: number;
  shortfallReason?: string | null;
  settlementNotes?: string | null;
  allocations?: Array<{ serviceRequestId: string; amount: number }>;
}

class StaffService {
  private repo = new StorageRepository<StaffServiceItem>("staff_members", []);

  /**
   * GET /api/staff
   * Fetches staff list from the live backend with optional filters
   */
  public async getStaffList(params?: StaffListParams): Promise<StaffListResponse> {
    const queryParams: Record<string, string | number | boolean | undefined> = {};
    if (params) {
      if (params.page !== undefined) queryParams.page = params.page;
      else if (params.pageOffset !== undefined) queryParams.page = params.pageOffset + 1;
      if (params.limit !== undefined) queryParams.limit = params.limit;
      else if (params.pageSize !== undefined) queryParams.limit = params.pageSize;
      if (params.search) queryParams.search = params.search;
      if (params.staffType) queryParams.staffType = params.staffType;
      if (params.roleId) queryParams.roleId = params.roleId;
      if (params.isActive !== undefined) queryParams.isActive = params.isActive;
      if (params.sortBy) queryParams.sortBy = params.sortBy;
      if (params.sortOrder) queryParams.sortOrder = params.sortOrder;
    }

    const res = await apiClient.get<StaffListResponse | StaffDto[]>("/api/staff", queryParams);

    if (Array.isArray(res)) {
      return {
        totalPages: 1,
        totalElements: res.length,
        pageOffset: 0,
        pageSize: res.length,
        data: res,
      };
    }

    if (res && Array.isArray(res.data)) {
      return res as StaffListResponse;
    }

    return {
      totalPages: 0,
      totalElements: 0,
      pageOffset: 0,
      pageSize: 10,
      data: [],
    };
  }

  /**
   * GET /api/staff/options
   * Fetches lightweight staff dropdown options
   */
  public async getOptions(params?: {
    staffType?: StaffType;
    search?: string;
    roleId?: string;
  }): Promise<StaffOption[]> {
    const res = await apiClient.get<StaffOption[] | { data: StaffOption[] }>("/api/staff/options", params);
    if (Array.isArray(res)) return res;
    if (res && typeof res === "object" && "data" in res && Array.isArray((res as { data: StaffOption[] }).data)) {
      return (res as { data: StaffOption[] }).data;
    }
    return [];
  }

  /**
   * GET /api/staff/options?staffType=Field%20Agent
   * Fetches lightweight dropdown options exclusively for Field Agents.
   * Defensively filters out any non-Field-Agent records from the response.
   */
  public async getFieldAgents(params?: {
    search?: string;
    roleId?: string;
  }): Promise<StaffOption[]> {
    const options = await this.getOptions({
      staffType: "Field Agent",
      search: params?.search,
      roleId: params?.roleId,
    });
    // Ensure strict filtering: only return Field Agents
    return options.filter((s) => !s.staffType || s.staffType === "Field Agent");
  }

  /**
   * GET /api/staff/options?staffType=Office%20%2F%20Sales%20Staff
   * Fetches lightweight dropdown options exclusively for Office / Sales Staff.
   * Defensively filters out any non-Office/Sales-Staff records from the response.
   */
  public async getOfficeSalesStaff(params?: {
    search?: string;
    roleId?: string;
    forErpRegistration?: boolean;
  }): Promise<StaffOption[]> {
    const options = await this.getOptions({
      staffType: "Office / Sales Staff",
      search: params?.search,
      roleId: params?.roleId,
      forErpRegistration: params?.forErpRegistration,
    } as any);
    return options.filter((s) => s.staffType === "Office / Sales Staff");
  }

  /**
   * GET /api/staff?staffType=Field%20Agent
   * Fetches full staff profile list filtered strictly to Field Agents
   */
  public async getFieldStaffList(params?: Omit<StaffListParams, "staffType">): Promise<StaffListResponse> {
    const res = await this.getStaffList({
      ...params,
      staffType: "Field Agent",
    });
    return {
      ...res,
      data: res.data.filter((s) => s.staffType === "Field Agent"),
    };
  }

  /**
   * GET /api/staff/overview
   * Lightweight KPIs for Staff List overview cards
   */
  public async getOverview(): Promise<{
    total: number;
    fieldAgents: number;
    officeSalesStaff: number;
    active: number;
  }> {
    type StaffOverviewPayload = {
      total: number;
      fieldAgents: number;
      officeSalesStaff: number;
      active: number;
    };
    const res = await apiClient.get<StaffOverviewPayload | { data?: StaffOverviewPayload | null }>(
      "/api/staff/overview"
    );
    const data = unwrapApiData(res);
    return {
      total: Number(data?.total ?? 0),
      fieldAgents: Number(data?.fieldAgents ?? 0),
      officeSalesStaff: Number(data?.officeSalesStaff ?? 0),
      active: Number(data?.active ?? 0),
    };
  }

  /**
   * GET /api/staff/stats
   * Fetches aggregate staff statistics
   */
  public async getStaffStats(): Promise<StaffStatsDto> {
    return apiClient.get<StaffStatsDto>("/api/staff/stats");
  }

  /**
   * GET /api/staff/{id}
   * Fetches staff member details by ID from the live backend
   */
  public async getCashSubmissions(staffId: string): Promise<StaffCashSubmissionsResponse> {
    const res = await apiClient.get<
      StaffCashSubmissionsResponse | { data?: StaffCashSubmissionsResponse | null }
    >(`/api/staff/${encodeURIComponent(staffId)}/cash-submissions`);
    const data = unwrapApiData(res);
    return (
      data || {
        staffId,
        items: [],
        summary: {
          totalCollected: 0,
          totalSubmitted: 0,
          totalPending: 0,
          pendingCount: 0,
          totalCount: 0,
        },
      }
    );
  }

  public async settleCashSubmissions(
    staffId: string,
    payload: SettleStaffCashPayload,
  ): Promise<{
    settledCount: number;
    settledAmount: number;
    updatedInvoices: Array<{
      serviceRequestId: string;
      requestNumber: string;
      allocatedAmount: number;
      remainingPending: number;
    }>;
  }> {
    const res = await apiClient.post<
      | {
          settledCount: number;
          settledAmount: number;
          updatedInvoices: Array<{
            serviceRequestId: string;
            requestNumber: string;
            allocatedAmount: number;
            remainingPending: number;
          }>;
        }
      | { data?: unknown }
    >(`/api/staff/${encodeURIComponent(staffId)}/cash-submissions/settle`, payload);
    const data = unwrapApiData(res);
    return data as {
      settledCount: number;
      settledAmount: number;
      updatedInvoices: Array<{
        serviceRequestId: string;
        requestNumber: string;
        allocatedAmount: number;
        remainingPending: number;
      }>;
    };
  }

  public async approveHandoverRequest(staffId: string, handoverId: string) {
    const res = await apiClient.post<{ success: boolean; data: any }>(
      `/api/staff/${encodeURIComponent(staffId)}/cash-submissions/handovers/${encodeURIComponent(handoverId)}/approve`,
      {},
    );
    return unwrapApiData(res);
  }

  public async rejectHandoverRequest(staffId: string, handoverId: string, reason?: string) {
    const res = await apiClient.post<{ success: boolean; data: any }>(
      `/api/staff/${encodeURIComponent(staffId)}/cash-submissions/handovers/${encodeURIComponent(handoverId)}/reject`,
      { reason: reason || null },
    );
    return unwrapApiData(res);
  }

  public async getStaffById(id: string): Promise<StaffDto> {
    const res = await apiClient.get<StaffDto | { data: StaffDto }>(`/api/staff/${encodeURIComponent(id)}`);
    if (res && typeof res === "object" && "data" in res && (res as { data: StaffDto }).data) {
      return (res as { data: StaffDto }).data;
    }
    return res as StaffDto;
  }

  /**
   * POST /api/staff
   * Creates a new staff member on the live backend
   */
  public async createStaff(input: CreateStaffInput): Promise<StaffDto> {
    return apiClient.post<StaffDto>("/api/staff", input);
  }

  /**
   * PUT /api/staff/{id}
   * Updates an existing staff member on the live backend
   */
  public async updateStaff(id: string, input: UpdateStaffInput): Promise<StaffDto> {
    return apiClient.put<StaffDto>(`/api/staff/${encodeURIComponent(id)}`, input);
  }

  public async getTeamPerformance(
    params: StaffPerformanceQueryParams = {},
  ): Promise<TeamPerformanceResponseDto> {
    const query = new URLSearchParams();
    if (params.month) query.set("month", params.month);
    if (params.period) query.set("period", params.period);
    if (params.staffType) query.set("staffType", params.staffType);
    if (params.search?.trim()) query.set("search", params.search.trim());
    const qs = query.toString();
    const res = await apiClient.get<{ success?: boolean; data: TeamPerformanceResponseDto } | TeamPerformanceResponseDto>(
      `/api/staff/performance${qs ? `?${qs}` : ""}`,
    );
    return unwrapApiData<TeamPerformanceResponseDto>(res);
  }

  public async getStaffPerformance(
    staffId: string,
    params: StaffPerformanceQueryParams = {},
  ): Promise<StaffProfilePerformanceDto> {
    const query = new URLSearchParams();
    if (params.month) query.set("month", params.month);
    if (params.period) query.set("period", params.period);
    const qs = query.toString();
    const res = await apiClient.get<{ success?: boolean; data: StaffProfilePerformanceDto } | StaffProfilePerformanceDto>(
      `/api/staff/${encodeURIComponent(staffId)}/performance${qs ? `?${qs}` : ""}`,
    );
    return unwrapApiData<StaffProfilePerformanceDto>(res);
  }

  public async upsertStaffTargets(
    staffId: string,
    payload: UpsertStaffTargetsPayload,
  ): Promise<{ updatedCount: number; staffIds: string[] }> {
    const res = await apiClient.put<{ success?: boolean; data: { updatedCount: number; staffIds: string[] } } | { updatedCount: number; staffIds: string[] }>(
      `/api/staff/${encodeURIComponent(staffId)}/targets`,
      payload,
    );
    return unwrapApiData<{ updatedCount: number; staffIds: string[] }>(res);
  }

  public async bulkAssignTargets(
    payload: BulkAssignTargetsPayload,
  ): Promise<{ updatedCount: number; staffIds: string[] }> {
    const res = await apiClient.post<{ success?: boolean; data: { updatedCount: number; staffIds: string[] } } | { updatedCount: number; staffIds: string[] }>(
      "/api/staff/targets/bulk",
      payload,
    );
    return unwrapApiData<{ updatedCount: number; staffIds: string[] }>(res);
  }

  public async copyStaffTargets(
    payload: CopyStaffTargetsPayload,
  ): Promise<{ copiedCount: number }> {
    const res = await apiClient.post<{ success?: boolean; data: { copiedCount: number } } | { copiedCount: number }>(
      "/api/staff/targets/copy",
      payload,
    );
    return unwrapApiData<{ copiedCount: number }>(res);
  }

  public async changePortalPassword(
    staffId: string,
    password: string,
  ): Promise<{ success: boolean; email: string }> {
    const res = await apiClient.post<
      { success?: boolean; data: { success: boolean; email: string } } | { success: boolean; email: string }
    >(`/api/staff/${encodeURIComponent(staffId)}/portal-password`, { password });
    return unwrapApiData<{ success: boolean; email: string }>(res);
  }

  public async requestPortalEmailChangeOtp(
    staffId: string,
    email: string,
  ): Promise<{
    email: string;
    expiresInSeconds: number;
    resendAfterSeconds: number;
    sendsLeft: number;
  }> {
    const res = await apiClient.post<
      | {
          success?: boolean;
          data: {
            email: string;
            expiresInSeconds: number;
            resendAfterSeconds: number;
            sendsLeft: number;
          };
        }
      | {
          email: string;
          expiresInSeconds: number;
          resendAfterSeconds: number;
          sendsLeft: number;
        }
    >(`/api/staff/${encodeURIComponent(staffId)}/portal-email/request-otp`, { email });
    return unwrapApiData(res);
  }

  public async confirmPortalEmailChange(
    staffId: string,
    email: string,
    otp: string,
  ): Promise<{ success: boolean; email: string }> {
    const res = await apiClient.post<
      { success?: boolean; data: { success: boolean; email: string } } | { success: boolean; email: string }
    >(`/api/staff/${encodeURIComponent(staffId)}/portal-email/verify`, { email, otp });
    return unwrapApiData<{ success: boolean; email: string }>(res);
  }

  public async sendActivationEmail(
    staffId: string,
  ): Promise<{ sent: boolean; email: string; expiresInHours: number }> {
    const res = await apiClient.post<
      | { success?: boolean; data: { sent: boolean; email: string; expiresInHours: number } }
      | { sent: boolean; email: string; expiresInHours: number }
    >(`/api/staff/${encodeURIComponent(staffId)}/send-activation`, {});
    return unwrapApiData<{ sent: boolean; email: string; expiresInHours: number }>(res);
  }

  public async getSalaryStructure(staffId: string): Promise<{
    staffMemberId: string;
    basicSalary: number;
    hra: number;
    conveyanceAllowance: number;
    medicalAllowance: number;
    specialAllowance: number;
    pfDeduction: number;
    esiDeduction: number;
    tdsDeduction: number;
    bankAccountNumber: string | null;
    ifscCode: string | null;
    panNumber: string | null;
    uanNumber: string | null;
  }> {
    const res = await apiClient.get<{ success?: boolean; data: any }>(
      `/api/staff/${encodeURIComponent(staffId)}/salary-structure`,
    );
    return unwrapApiData(res);
  }

  public async updateSalaryStructure(
    staffId: string,
    payload: {
      basicSalary: number;
      hra: number;
      conveyanceAllowance: number;
      specialAllowance: number;
      pfDeduction: number;
      bankAccountNumber?: string | null;
      ifscCode?: string | null;
      panNumber?: string | null;
      uanNumber?: string | null;
    },
  ) {
    const res = await apiClient.put<{ success?: boolean; data: any }>(
      `/api/staff/${encodeURIComponent(staffId)}/salary-structure`,
      payload,
    );
    return unwrapApiData(res);
  }

  public getAll(): StaffServiceItem[] {
    return this.repo.getAll();
  }

  public getById(id: string): StaffServiceItem | undefined {
    return this.repo.getById(id);
  }

  public create(item: Omit<StaffServiceItem, "id"> & { id?: string }): StaffServiceItem {
    const newItem: StaffServiceItem = {
      ...item,
      id: item.id || `ID-${Date.now()}`,
    };
    return this.repo.create(newItem);
  }

  public update(id: string, updates: Partial<StaffServiceItem>): StaffServiceItem | undefined {
    return this.repo.update(id, updates);
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: StaffServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const staffService = new StaffService();

