import { apiClient } from "@/services/api/api-client";
import type {
  CustomerAmcContractItem,
  AmcServiceVisit,
  CreateAmcContractPayload,
  ListAmcContractsResponse,
  AssignAmcVisitPayload,
  CompleteAmcVisitPayload,
} from "@/types/amc-contract.types";

function unwrapResponse<T>(res: T | { data: T }): T {
  if (
    res &&
    typeof res === "object" &&
    "data" in res &&
    (res as { data: T }).data !== undefined &&
    (res as { data: T }).data !== null
  ) {
    return (res as { data: T }).data;
  }
  return res as T;
}

class AmcContractServiceClass {
  /**
   * Registers a new customer AMC contract in the database.
   * Auto-schedules preventive service visits across the contract duration,
   * generates a unified invoice, and creates due records if balance exists.
   * POST /api/amc-contracts
   */
  async createContract(payload: CreateAmcContractPayload): Promise<CustomerAmcContractItem> {
    const res = await apiClient.post<CustomerAmcContractItem | { data: CustomerAmcContractItem }>(
      "/api/amc-contracts",
      payload
    );
    return unwrapResponse(res);
  }

  /**
   * GET /api/amc-contracts/overview
   * Lightweight KPIs for AMC overview cards.
   */
  async getOverview(): Promise<{
    activeCount: number;
    expiringCount: number;
    expiredCount: number;
    totalRegisteredCount: number;
  }> {
    const res = await apiClient.get<
      | {
          activeCount: number;
          expiringCount: number;
          expiredCount: number;
          totalRegisteredCount: number;
        }
      | {
          data: {
            activeCount: number;
            expiringCount: number;
            expiredCount: number;
            totalRegisteredCount: number;
          };
        }
    >("/api/amc-contracts/overview");
    return unwrapResponse(res);
  }

  /**
   * Retrieves organization-wide AMC agreements with summary metrics,
   * pagination, status filters, and customer equipment details for the AMC Dashboard.
   * GET /api/amc-contracts
   */
  async listContracts(params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ListAmcContractsResponse> {
    const query = new URLSearchParams();
    if (params?.status && params.status !== "all") query.set("status", params.status);
    if (params?.search?.trim()) query.set("search", params.search.trim());
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));

    const qs = query.toString();
    const endpoint = `/api/amc-contracts${qs ? `?${qs}` : ""}`;
    const res = await apiClient.get<ListAmcContractsResponse | { data: ListAmcContractsResponse }>(endpoint);
    return unwrapResponse(res);
  }

  /**
   * Retrieves all AMC contracts and their scheduled service visits for a customer.
   * GET /api/amc-contracts/customer/:customerId
   */
  async getContractsByCustomer(customerId: string): Promise<CustomerAmcContractItem[]> {
    if (!customerId || customerId === "unknown") return [];
    try {
      const res = await apiClient.get<CustomerAmcContractItem[] | { data: CustomerAmcContractItem[] }>(
        `/api/amc-contracts/customer/${customerId}`
      );
      const unwrapped = unwrapResponse(res);
      return Array.isArray(unwrapped) ? unwrapped : [];
    } catch (err: unknown) {
      console.warn(`[amcContractService] Failed to load contracts for customer ${customerId}:`, err);
      return [];
    }
  }

  /**
   * Retrieves a single AMC contract with all its scheduled service visits.
   * GET /api/amc-contracts/:contractId
   */
  async getContractById(contractId: string): Promise<CustomerAmcContractItem> {
    const res = await apiClient.get<CustomerAmcContractItem | { data: CustomerAmcContractItem }>(
      `/api/amc-contracts/${contractId}`
    );
    return unwrapResponse(res);
  }

  /**
   * Assigns a technician to an upcoming AMC visit.
   * PUT /api/amc-contracts/visits/:visitId/assign
   */
  async assignVisit(visitId: string, payload: AssignAmcVisitPayload): Promise<AmcServiceVisit> {
    const res = await apiClient.put<AmcServiceVisit | { data: AmcServiceVisit }>(
      `/api/amc-contracts/visits/${visitId}/assign`,
      payload
    );
    return unwrapResponse(res);
  }

  /**
   * Completes an AMC service visit, logs notes, and increments completed visits counter.
   * POST /api/amc-contracts/visits/:visitId/complete
   */
  async completeVisit(visitId: string, payload: CompleteAmcVisitPayload): Promise<AmcServiceVisit> {
    const res = await apiClient.post<AmcServiceVisit | { data: AmcServiceVisit }>(
      `/api/amc-contracts/visits/${visitId}/complete`,
      payload
    );
    return unwrapResponse(res);
  }
}

export const amcContractService = new AmcContractServiceClass();
