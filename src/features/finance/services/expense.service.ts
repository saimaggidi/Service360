import { apiClient, unwrapApiData } from "@/services/api/api-client";
import {
  type ExpenseRecord,
  type ExpenseApiDto,
  type CreateExpenseInput,
  type UpdateExpenseInput,
  type ExpenseQueryParams,
  type ExpenseListResult,
  type ExpenseStatsResult,
  normalizeExpenseRecord,
} from "@/types/expense.types";

interface ExpenseBackendListResponse {
  success?: boolean;
  data?: ExpenseApiDto[];
  items?: ExpenseApiDto[];
  total?: number;
  totalElements?: number;
  page?: number;
  pageOffset?: number;
  limit?: number;
  pageSize?: number;
}

interface ExpenseBackendDetailResponse {
  success?: boolean;
  data?: ExpenseApiDto;
}

/**
 * Production Expense Claims Service for Service360
 * Integrates directly with the backend API (/api/expenses) with zero hardcoded dummy data.
 */
class ExpenseService {
  /**
   * GET /api/expenses/overview
   * Lightweight SQL-aggregated KPIs for Expenses & Claims overview cards.
   */
  public async getOverview(): Promise<ExpenseStatsResult> {
    const res = await apiClient.get<ExpenseStatsResult | { data?: ExpenseStatsResult | null }>(
      "/api/expenses/overview"
    );
    const data = unwrapApiData(res);
    return {
      totalAmount: Number(data?.totalAmount ?? 0),
      totalCount: Number(data?.totalCount ?? 0),
      technicianAmount: Number(data?.technicianAmount ?? 0),
      officeAmount: Number(data?.officeAmount ?? 0),
    };
  }

  /**
   * GET /api/expenses
   * Fetches paginated or filtered expense claims from the live backend
   */
  public async list(params?: ExpenseQueryParams): Promise<ExpenseListResult> {
    const queryParams: Record<string, string | number> = {};
    if (params?.page) queryParams.page = params.page;
    if (params?.limit) queryParams.limit = params.limit;
    if (params?.search?.trim()) queryParams.search = params.search.trim();
    if (params?.category && params.category !== "All") queryParams.category = params.category;
    if (params?.expenseFor && params.expenseFor !== "All") queryParams.expenseFor = params.expenseFor;
    if (params?.technicianId) queryParams.technicianId = params.technicianId;

    const res = await apiClient.get<ExpenseBackendListResponse | ExpenseApiDto[]>("/api/expenses", { params: queryParams });

    if (Array.isArray(res)) {
      const normalized = res.map(normalizeExpenseRecord);
      return {
        totalElements: normalized.length,
        pageOffset: 1,
        pageSize: params?.limit || 10,
        data: normalized,
      };
    }

    if (res && typeof res === "object") {
      const rawList = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.items)
        ? res.items
        : [];

      const normalized = rawList.map(normalizeExpenseRecord);
      return {
        totalElements: Number(res.totalElements ?? res.total) || normalized.length,
        pageOffset: Number(res.pageOffset ?? res.page) || 1,
        pageSize: Number(res.pageSize ?? res.limit) || normalized.length,
        data: normalized,
      };
    }

    return {
      totalElements: 0,
      pageOffset: 1,
      pageSize: params?.limit || 10,
      data: [],
    };
  }

  /**
   * GET /api/expenses/{id}
   * Fetches a single expense claim by ID
   */
  public async getById(id: string): Promise<ExpenseRecord> {
    const res = await apiClient.get<ExpenseBackendDetailResponse | ExpenseApiDto>(`/api/expenses/${encodeURIComponent(id)}`);
    const data = res && typeof res === "object" && "data" in res && res.data ? res.data : (res as ExpenseApiDto);
    return normalizeExpenseRecord(data);
  }

  /**
   * POST /api/expenses
   * Creates a new expense voucher in the live backend
   */
  public async create(input: CreateExpenseInput): Promise<ExpenseRecord> {
    const payload = {
      date: input.date,
      category: input.category,
      amount: Number(input.amount),
      paidBy: input.submittedBy || input.paidBy || "Administrator",
      submittedBy: input.submittedBy || input.paidBy || "Administrator",
      expenseFor: input.expenseFor || "Office",
      technicianId: input.technicianId || null,
      technicianName: input.technicianName || input.technician || null,
      expenseForPersonId: input.expenseForPersonId || null,
      expenseForPersonName: input.expenseForPersonName || null,
      expenseForPersonPhone: input.expenseForPersonPhone || null,
      expenseForPersonPurpose: input.expenseForPersonPurpose || null,
      paidTo: input.expenseFor === "Technician" ? null : (input.paidTo || null),
      paymentMode: input.paymentMethod || input.paymentMode || "Cash",
      description: input.description || null,
      receiptAttached: input.receiptAttached || null,
      receiptUrl: input.receiptUrl || null,
      notes: input.notes || null,
    };

    const res = await apiClient.post<ExpenseBackendDetailResponse | ExpenseApiDto>("/api/expenses", payload);
    const data = res && typeof res === "object" && "data" in res && res.data ? res.data : (res as ExpenseApiDto);
    return normalizeExpenseRecord(data);
  }

  /**
   * PATCH /api/expenses/{id}
   * Updates an existing expense claim
   */
  public async update(id: string, input: UpdateExpenseInput): Promise<ExpenseRecord> {
    const payload: Record<string, unknown> = {};
    if (input.date !== undefined) payload.date = input.date;
    if (input.category !== undefined) payload.category = input.category;
    if (input.amount !== undefined) payload.amount = Number(input.amount);
    if (input.submittedBy !== undefined) payload.submittedBy = input.submittedBy;
    if (input.paidBy !== undefined) payload.paidBy = input.paidBy;
    if (input.expenseFor !== undefined) payload.expenseFor = input.expenseFor;
    if (input.technicianId !== undefined) payload.technicianId = input.technicianId;
    if (input.technicianName !== undefined) payload.technicianName = input.technicianName;
    if (input.technician !== undefined) payload.technician = input.technician;
    if (input.expenseForPersonId !== undefined) payload.expenseForPersonId = input.expenseForPersonId;
    if (input.expenseForPersonName !== undefined) payload.expenseForPersonName = input.expenseForPersonName;
    if (input.expenseForPersonPhone !== undefined) payload.expenseForPersonPhone = input.expenseForPersonPhone;
    if (input.expenseForPersonPurpose !== undefined) payload.expenseForPersonPurpose = input.expenseForPersonPurpose;
    if (input.paidTo !== undefined) {
      payload.paidTo = input.expenseFor === "Technician" ? null : input.paidTo;
    }
    if (input.paymentMethod !== undefined) payload.paymentMethod = input.paymentMethod;
    if (input.paymentMode !== undefined) payload.paymentMode = input.paymentMode;
    if (input.description !== undefined) payload.description = input.description;
    if (input.receiptAttached !== undefined) payload.receiptAttached = input.receiptAttached;
    if (input.receiptUrl !== undefined) payload.receiptUrl = input.receiptUrl;
    if (input.notes !== undefined) payload.notes = input.notes;

    const res = await apiClient.patch<ExpenseBackendDetailResponse | ExpenseApiDto>(`/api/expenses/${encodeURIComponent(id)}`, payload);
    const data = res && typeof res === "object" && "data" in res && res.data ? res.data : (res as ExpenseApiDto);
    return normalizeExpenseRecord(data);
  }

  /**
   * DELETE /api/expenses/{id}
   * Deletes an expense voucher from the backend
   */
  public async delete(id: string): Promise<void> {
    await apiClient.delete<void>(`/api/expenses/${encodeURIComponent(id)}`);
  }

  /**
   * Pure statistical calculation based on live records
   */
  public calculateStats(expenses: ExpenseRecord[]): ExpenseStatsResult {
    const totalAmount = expenses.reduce((acc, curr) => acc + curr.amount, 0);
    const technicianAmount = expenses
      .filter((e) => e.expenseFor === "Technician")
      .reduce((acc, curr) => acc + curr.amount, 0);
    const officeAmount = expenses
      .filter((e) => e.expenseFor === "Office" || !e.technician)
      .reduce((acc, curr) => acc + curr.amount, 0);

    return {
      totalAmount,
      totalCount: expenses.length,
      technicianAmount,
      officeAmount,
    };
  }
}

export const expenseService = new ExpenseService();
