import { apiClient } from "@/services/api/api-client";
import type {
  CreateReferralInput,
  EditCommissionInput,
  RedeemCommissionInput,
  ReferralDto,
  ReferralOptionDto,
  ReferralOverviewDto,
  ReferralPayoutDto,
  ReferralPerformanceDto,
  UpdateCommissionStatusInput,
  UpdateReferralInput,
} from "@/types/referral.types";

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
}

function unwrap<T>(res: ApiEnvelope<T> | T): T {
  if (res && typeof res === "object" && "data" in res) {
    return (res as ApiEnvelope<T>).data;
  }
  return res as T;
}

class ReferralsService {
  public async getOverview(): Promise<ReferralOverviewDto> {
    const res = await apiClient.get<
      ApiEnvelope<ReferralOverviewDto> | ReferralOverviewDto
    >("/api/referrals/overview");
    return unwrap(res);
  }

  public async getOptions(): Promise<ReferralOptionDto[]> {
    const res = await apiClient.get<
      ApiEnvelope<ReferralOptionDto[]> | ReferralOptionDto[]
    >("/api/referrals/options");
    const data = unwrap(res);
    return Array.isArray(data) ? data : [];
  }

  public async list(params?: {
    search?: string;
    status?: "all" | "Active" | "Inactive";
    category?: string;
  }): Promise<ReferralDto[]> {
    const query: Record<string, string | undefined> = {};
    if (params?.search?.trim()) query.search = params.search.trim();
    if (params?.status) query.status = params.status;
    if (params?.category?.trim()) query.category = params.category.trim();

    const res = await apiClient.get<ApiEnvelope<ReferralDto[]> | ReferralDto[]>(
      "/api/referrals",
      query,
    );
    const data = unwrap(res);
    return Array.isArray(data) ? data : [];
  }

  public async getById(id: string): Promise<ReferralDto> {
    const res = await apiClient.get<ApiEnvelope<ReferralDto> | ReferralDto>(
      `/api/referrals/${id}`,
    );
    return unwrap(res);
  }

  public async getPerformance(id: string): Promise<ReferralPerformanceDto> {
    const res = await apiClient.get<
      ApiEnvelope<ReferralPerformanceDto> | ReferralPerformanceDto
    >(`/api/referrals/${id}`);
    return unwrap(res);
  }

  public async create(input: CreateReferralInput): Promise<ReferralDto> {
    const res = await apiClient.post<ApiEnvelope<ReferralDto> | ReferralDto>(
      "/api/referrals",
      input,
    );
    return unwrap(res);
  }

  public async update(
    id: string,
    input: UpdateReferralInput,
  ): Promise<ReferralDto> {
    const res = await apiClient.put<ApiEnvelope<ReferralDto> | ReferralDto>(
      `/api/referrals/${id}`,
      input,
    );
    return unwrap(res);
  }

  public async updateStatus(
    id: string,
    status: "Active" | "Inactive",
  ): Promise<ReferralDto> {
    const res = await apiClient.patch<ApiEnvelope<ReferralDto> | ReferralDto>(
      `/api/referrals/${id}/status`,
      { status },
    );
    return unwrap(res);
  }

  public async updateCommissionStatus(
    commissionId: string,
    input: UpdateCommissionStatusInput,
  ): Promise<{ id: string; status: string }> {
    const res = await apiClient.patch<
      | ApiEnvelope<{ id: string; status: string }>
      | { id: string; status: string }
    >(`/api/referrals/commissions/${commissionId}/status`, input);
    return unwrap(res);
  }

  public async redeemCommission(
    referralId: string,
    input: RedeemCommissionInput,
  ): Promise<ReferralPayoutDto> {
    const res = await apiClient.post<
      ApiEnvelope<ReferralPayoutDto> | ReferralPayoutDto
    >(`/api/referrals/${referralId}/redeem`, input);
    return unwrap(res);
  }

  public async editCommission(
    commissionId: string,
    input: EditCommissionInput,
  ): Promise<{ id: string; status: string }> {
    const res = await apiClient.patch<
      | ApiEnvelope<{ id: string; status: string }>
      | { id: string; status: string }
    >(`/api/referrals/commissions/${commissionId}`, input);
    return unwrap(res);
  }
}

export const referralsService = new ReferralsService();
