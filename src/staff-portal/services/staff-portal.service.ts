import { apiClient, unwrapApiData } from "@/services/api/api-client";
import { isValidComplaintDto, mapDtoToItem } from "@/features/contracts/services/complaint.service";
import type {
  ComplaintDto,
  ListComplaintsPagination,
  ListRemarksResponse,
  RemarkPeriod,
  RemarksSummary,
} from "@/types/complaint.types";

export interface StaffNotificationItem {
  id: string;
  eventType: "service_assigned" | string;
  title: string;
  message: string;
  referenceId?: string | null;
  referenceRoute?: string | null;
  isRead: boolean;
  /** Unix seconds */
  createdAt: number;
}

export interface StaffNotificationsDto {
  items: StaffNotificationItem[];
  unreadCount: number;
}

export interface StaffPortalDashboardDto {
  staff: {
    staffMemberId: string;
    code: string;
    name: string;
    staffType: "Field Agent" | "Office / Sales Staff" | string;
    phone: string;
    email: string | null;
    shiftStartTime: string | null;
    shiftEndTime: string | null;
  };
  attendance: {
    monthYear: string;
    todayState: "not_logged_in" | "on_shift" | "break_requested" | "on_break" | "logged_out";
    todayShift: {
      date: string;
      state: "not_logged_in" | "on_shift" | "break_requested" | "on_break" | "logged_out";
      loginTime: string | null;
      logoutTime: string | null;
      activeBreakId: string | null;
    };
    summary: {
      scheduledWorkingDays: number;
      presentDays: number;
      lateDays: number;
      weekOffDays: number;
      leaveDays: number;
      absentDays: number;
      avgWorkingMinutes: number;
    };
  };
  performance: {
    overallAttainmentPct: number;
    overallPaceStatus: string;
    slaPct: number;
    totalRevenue: number;
    metrics: Array<{
      metricKey: string;
      metricLabel: string;
      unit: "count" | "currency" | "percent";
      targetValue: number;
      achievedValue: number;
      attainmentPct: number;
      paceStatus: string;
    }>;
  };
  payroll: {
    monthYear: string;
    netPay: number;
    paymentStatus: "Draft" | "Processed" | "Paid";
    allowancesTotal: number;
  };
  fieldOps: {
    assignedOpenCount: number;
    inProgressCount: number;
    completedThisMonth: number;
    pendingCashAmount: number;
    trunkStockItems: number;
    recentAssignedServices?: Array<{
      serviceRequestId: string;
      requestNumber: string;
      customerName: string;
      customerPhone: string | null;
      productName: string | null;
      productCategoryName?: string | null;
      serviceCategory: string;
      serviceType: string;
      serviceLocation: string;
      scheduledDate: string;
      timeSlot: string;
      priority: string;
      status: string;
      createdDate?: number | null;
    }>;
  } | null;
}

export interface StaffPortalPayrollDto {
  monthYear: string;
  structure: {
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
  };
  allowances: Array<{
    allowanceId: string;
    title: string;
    category: "Fixed" | "Reimbursement" | "Incentive";
    amount: number;
    monthYear: string;
    status: "Pending" | "Approved" | "Paid" | "Rejected";
    notes: string | null;
    createdDate: number;
  }>;
  slip: {
    payrollSlipId: string | null;
    monthYear: string;
    workingDays: number;
    presentDays: number;
    leaveDays: number;
    halfDays: number;
    absentDays: number;
    basicPay: number;
    hra: number;
    allowancesTotal: number;
    incentiveAmount: number;
    deductionsTotal: number;
    netPay: number;
    paymentStatus: "Draft" | "Processed" | "Paid";
    paidDate: number | null;
    paymentReference: string | null;
  };
  payoutLogs?: Array<{
    expenseId: string;
    expenseNumber: string;
    expenseDate: string;
    category: string;
    amount: number;
    paymentMode: string;
    description: string | null;
    notes: string | null;
    status: "Paid";
  }>;
  payoutSummary?: {
    totalPaid: number;
    salaryPaid: number;
    otherPayouts: number;
    transactionCount: number;
    categories: string[];
  };
}

export const staffPortalService = {
  async getDashboard(): Promise<StaffPortalDashboardDto> {
    const res = await apiClient.get<{ success: boolean; data: StaffPortalDashboardDto }>(
      "/api/staff-portal/dashboard",
    );
    return unwrapApiData(res);
  },

  async getAttendance(month?: string) {
    const query = month ? `?month=${encodeURIComponent(month)}` : "";
    const res = await apiClient.get<{ success: boolean; data: any }>(
      `/api/staff-portal/attendance${query}`,
    );
    return unwrapApiData(res);
  },

  async getGeofenceStatus(): Promise<{
    geofenceMode: "everywhere" | "restricted";
    locations: Array<{
      id: string;
      code: string;
      name: string;
      address: string | null;
      latitude: number | null;
      longitude: number | null;
      radiusMeters: number;
      isEverywhere: boolean;
    }>;
  }> {
    const res = await apiClient.get<{
      success?: boolean;
      data: {
        geofenceMode: "everywhere" | "restricted";
        locations: Array<{
          id: string;
          code: string;
          name: string;
          address: string | null;
          latitude: number | null;
          longitude: number | null;
          radiusMeters: number;
          isEverywhere: boolean;
        }>;
      };
    }>("/api/staff-portal/geofence-status");
    return unwrapApiData(res);
  },

  async recordShiftAction(payload: {
    action: "login" | "logout" | "request_break" | "break_start" | "break_end" | "end_break";
    location?: string;
    latitude?: number | null;
    longitude?: number | null;
    accuracyMeters?: number | null;
    breakType?: "Lunch" | "Short Break" | "Personal";
  }) {
    const res = await apiClient.post<{ success: boolean; data: any }>(
      "/api/staff-portal/attendance/shift",
      payload,
    );
    return unwrapApiData(res);
  },

  async applyLeave(payload: {
    leaveType: "Full Day Leave" | "Half Day Leave";
    fromDate: string;
    toDate?: string;
    reason: string;
  }) {
    const res = await apiClient.post<{ success: boolean; data: any }>(
      "/api/staff-portal/attendance/leaves",
      payload,
    );
    return unwrapApiData(res);
  },

  async getPayroll(month?: string): Promise<StaffPortalPayrollDto> {
    const query = month ? `?month=${encodeURIComponent(month)}` : "";
    const res = await apiClient.get<{ success: boolean; data: StaffPortalPayrollDto }>(
      `/api/staff-portal/payroll${query}`,
    );
    return unwrapApiData(res);
  },

  async createAllowanceClaim(payload: {
    title: string;
    category: "Fixed" | "Reimbursement" | "Incentive";
    amount: number;
    monthYear?: string;
    notes?: string;
  }) {
    const res = await apiClient.post<{ success: boolean; data: any }>(
      "/api/staff-portal/allowances",
      payload,
    );
    return unwrapApiData(res);
  },

  async getTargets(month?: string) {
    const query = month ? `?month=${encodeURIComponent(month)}` : "";
    const res = await apiClient.get<{ success: boolean; data: any }>(
      `/api/staff-portal/targets${query}`,
    );
    return unwrapApiData(res);
  },

  // --- Notification inbox (server-side, shared across this staff member's devices) ---

  async listNotifications(limit = 30): Promise<StaffNotificationsDto> {
    const res = await apiClient.get<{ success: boolean; data: StaffNotificationsDto }>(
      `/api/staff-portal/notifications?limit=${limit}`,
    );
    const data = unwrapApiData(res) as Partial<StaffNotificationsDto> | undefined;
    return {
      items: Array.isArray(data?.items) ? data.items : [],
      unreadCount: Number(data?.unreadCount ?? 0),
    };
  },

  async markNotificationRead(id: string) {
    await apiClient.patch(`/api/staff-portal/notifications/${encodeURIComponent(id)}/read`, {});
  },

  async markAllNotificationsRead() {
    await apiClient.post("/api/staff-portal/notifications/read-all", {});
  },

  async getRemarks(period: RemarkPeriod = "all"): Promise<ListRemarksResponse> {
    const query = new URLSearchParams({ period });
    type RawRemarksResponse = {
      success?: boolean;
      data?: ComplaintDto[] | null;
      summary?: Partial<RemarksSummary>;
      remarkRecycleDays?: number;
      pagination?: ListComplaintsPagination;
    };
    const res = await apiClient.get<RawRemarksResponse>(
      `/api/staff-portal/remarks?${query.toString()}`,
    );
    const rawItems: unknown[] = Array.isArray(res?.data) ? res.data : [];
    const s = res?.summary;
    const recycleDaysRaw = Number(res?.remarkRecycleDays);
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
      pagination: res?.pagination ?? {
        page: 1,
        limit: 100,
        totalCount: rawItems.length,
        totalPages: 1,
      },
    };
  },

  // --- Field Agent Operations ---

  async listServices(status?: string, filters?: { month?: string; date?: string }) {
    const params = new URLSearchParams();
    if (status && status !== "all") params.set("status", status);
    if (filters?.month) params.set("month", filters.month);
    if (filters?.date) params.set("date", filters.date);
    const qs = params.toString();
    const query = qs ? `?${qs}` : "";
    const res = await apiClient.get<{
      success: boolean;
      data: {
        items: any[];
        total: number;
        stats?: {
          assignedCount: number;
          inProgressCount: number;
          pendingApprovalCount: number;
          completedCount: number;
          completedByType: {
            amc: number;
            warranty: number;
            paidService: number;
            outOfWarranty: number;
          };
        };
      };
    }>(`/api/staff-portal/services${query}`);
    return unwrapApiData(res);
  },

  async getServiceDetail(id: string) {
    const res = await apiClient.get<{ success: boolean; data: any }>(
      `/api/staff-portal/services/${id}`,
    );
    return unwrapApiData(res);
  },

  async submitServiceFeedback(
    id: string,
    payload: {
      feedbackType: "reschedule_request" | "cancel_request";
      note: string;
      requestedDate?: string | null;
    },
  ) {
    const res = await apiClient.post<{ success: boolean; data: any }>(
      `/api/staff-portal/services/${id}/feedback`,
      payload,
    );
    return unwrapApiData(res);
  },

  async uploadServiceMedia(
    id: string,
    entityType: "service_request_start" | "service_request_complete",
    files: File[],
  ) {
    const formData = new FormData();
    formData.append("entityType", entityType);
    for (const f of files) {
      formData.append("files", f);
    }
    const res = await apiClient.upload<{ success: boolean; data: any }>(
      `/api/staff-portal/services/${id}/media`,
      formData,
    );
    return unwrapApiData(res);
  },

  async startService(
    id: string,
    payload?: {
      productVerified?: boolean;
      verificationNotes?: string | null;
      scannedSerialCode?: string | null;
      barcodeVerificationMethod?: "barcode_scan" | "manual_entry" | null;
    },
  ) {
    const res = await apiClient.post<{ success: boolean; data: any }>(
      `/api/staff-portal/services/${id}/start`,
      payload ?? { productVerified: true },
    );
    return unwrapApiData(res);
  },

  async completeService(id: string, payload: Record<string, unknown>) {
    const res = await apiClient.post<{ success: boolean; data: any }>(
      `/api/staff-portal/services/${id}/complete`,
      payload,
    );
    return unwrapApiData(res);
  },

  async getSpares() {
    const res = await apiClient.get<{ success: boolean; data: { stock: any[]; transfers: any[] } }>(
      "/api/staff-portal/spares",
    );
    return unwrapApiData(res);
  },

  async returnSpare(payload: { sparePartId: string; quantity: number; notes?: string }) {
    const res = await apiClient.post<{ success: boolean; data: any }>(
      "/api/staff-portal/spares/return",
      payload,
    );
    return unwrapApiData(res);
  },

  async getPayments() {
    const res = await apiClient.get<{ success: boolean; data: any }>(
      "/api/staff-portal/payments",
    );
    return unwrapApiData(res);
  },

  async submitPaymentHandover(payload: {
    submittedCash: number;
    submittedUpi: number;
    upiReference?: string;
    notes?: string;
  }) {
    const res = await apiClient.post<{ success: boolean; data: any }>(
      "/api/staff-portal/payments/submit",
      payload,
    );
    return unwrapApiData(res);
  },

  async changePassword(payload: { currentPassword: string; newPassword: string }) {
    const res = await apiClient.post<{ success: boolean; data: { success: boolean } }>(
      "/api/staff-portal/change-password",
      payload,
    );
    return unwrapApiData(res);
  },

  async getServiceInvoice(id: string) {
    const res = await apiClient.get<{
      success: boolean;
      data: {
        serviceRequest: any;
        invoice: any | null;
        usedParts: any[];
        branding: any;
      };
    }>(`/api/staff-portal/services/${id}/invoice`);
    return unwrapApiData(res);
  },

  async downloadServiceInvoicePdf(
    id: string,
    payload: {
      templateName: string;
      templateVersion?: string;
      filename: string;
      html: string;
    },
  ): Promise<Blob> {
    return apiClient.postBlob(`/api/staff-portal/services/${id}/invoice-pdf`, payload);
  },

  async shareServiceInvoice(
    id: string,
    payload: {
      documentNumber?: string;
      templateName: string;
      templateVersion?: string;
      brandingSnapshot: unknown;
      documentData: unknown;
      html: string;
      expiresInDays?: number;
    },
  ) {
    const res = await apiClient.post<{
      success: boolean;
      data: {
        tokenId: string;
        token: string;
        publicUrl: string;
        publicPdfUrl: string;
        snapshotId: string;
        snapshotVersion: number;
        expiresAt: number;
      };
    }>(`/api/staff-portal/services/${id}/invoice-share`, payload);
    return unwrapApiData(res);
  },
};
