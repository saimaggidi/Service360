import { apiClient } from "@/services/api/api-client";
import { formatDateISO } from "@/lib/date-utils";
import type {
  ConvertFollowUpToLeadResponse,
  CreateFollowUpPayload,
  FollowUpApiDto,
  FollowUpRecord,
  FollowUpStats,
  FollowUpStatus,
  LogFollowUpOutcomePayload,
} from "@/types/follow-up.types";

function formatEpochToDateTime(epochSec: number): string {
  if (!Number.isFinite(epochSec) || epochSec <= 0) return "";
  const normalizedSec = epochSec > 99_999_999_999 ? Math.floor(epochSec / 1000) : epochSec;
  const d = new Date(normalizedSec * 1000);
  const datePart = formatDateISO(d);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${datePart} ${hh}:${mm}`;
}

export function mapFollowUpDtoToRecord(dto: FollowUpApiDto): FollowUpRecord {
  const validStatuses: ReadonlySet<string> = new Set([
    "Scheduled",
    "Missed",
    "Completed",
    "Pending",
    "Cancelled",
  ]);
  const status: FollowUpStatus = validStatuses.has(dto.status)
    ? (dto.status as FollowUpStatus)
    : "Scheduled";

  return {
    id: dto.id,
    code: dto.code,
    sourceType: dto.sourceType,
    leadId: dto.leadId,
    leadFollowupId: dto.leadFollowupId,
    customerId: dto.customerId,
    convertedLeadId: dto.convertedLeadId,
    customerName: dto.contactName,
    phone: dto.phone,
    productInterest: dto.productInterest || "General Inquiry",
    address: dto.address,
    type: dto.channel,
    scheduledAt: dto.scheduledAt,
    dateTime: formatEpochToDateTime(dto.scheduledAt),
    status,
    notes: dto.notes,
    outcome: dto.outcome,
    completedAt: dto.completedAt,
  };
}

interface FollowUpListApiResponse {
  success: boolean;
  data: FollowUpApiDto[];
  stats: FollowUpStats;
}

interface FollowUpItemApiResponse {
  success: boolean;
  data: FollowUpApiDto;
}

interface ConvertFollowUpApiResponse {
  success: boolean;
  data: ConvertFollowUpToLeadResponse;
}

class FollowUpService {
  public async getOverview(): Promise<FollowUpStats> {
    const res = await apiClient.get<{ success: boolean; data: FollowUpStats }>(
      "/api/follow-ups/overview",
    );
    return res.data;
  }

  public async list(params?: {
    search?: string;
    status?: string;
    channel?: string;
    sourceType?: "lead" | "customer" | "manual";
    fromDate?: string;
    toDate?: string;
  }): Promise<{ records: FollowUpRecord[]; stats: FollowUpStats }> {
    const query: Record<string, string | undefined> = {};
    if (params?.search?.trim()) query.search = params.search.trim();
    if (params?.status && params.status !== "All") query.status = params.status;
    if (params?.channel && params.channel !== "All") {
      query.channel = params.channel;
    }
    if (params?.sourceType) query.sourceType = params.sourceType;
    if (params?.fromDate) query.fromDate = params.fromDate;
    if (params?.toDate) query.toDate = params.toDate;

    const res = await apiClient.get<FollowUpListApiResponse>(
      "/api/follow-ups",
      query,
    );
    const items = Array.isArray(res.data) ? res.data : [];
    const stats: FollowUpStats = res.stats ?? {
      total: items.length,
      scheduled: items.filter((i) => i.status === "Scheduled").length,
      missed: items.filter((i) => i.status === "Missed").length,
      completed: items.filter((i) => i.status === "Completed").length,
      pending: items.filter((i) => i.status === "Pending").length,
    };
    return {
      records: items.map(mapFollowUpDtoToRecord),
      stats,
    };
  }

  public async create(payload: CreateFollowUpPayload): Promise<FollowUpRecord> {
    const res = await apiClient.post<FollowUpItemApiResponse>(
      "/api/follow-ups",
      payload,
    );
    return mapFollowUpDtoToRecord(res.data);
  }

  public async logOutcome(
    followUpId: string,
    payload: LogFollowUpOutcomePayload,
  ): Promise<FollowUpRecord> {
    const res = await apiClient.patch<FollowUpItemApiResponse>(
      `/api/follow-ups/${encodeURIComponent(followUpId)}/outcome`,
      payload,
    );
    return mapFollowUpDtoToRecord(res.data);
  }

  public async convertToLead(
    followUpId: string,
  ): Promise<{ record: FollowUpRecord; leadId: string; leadCode: string }> {
    const res = await apiClient.post<ConvertFollowUpApiResponse>(
      `/api/follow-ups/${encodeURIComponent(followUpId)}/convert-to-lead`,
      {},
    );
    return {
      record: mapFollowUpDtoToRecord(res.data.followUp),
      leadId: res.data.leadId,
      leadCode: res.data.leadCode,
    };
  }

  public async remove(followUpId: string): Promise<void> {
    await apiClient.delete<{ success: boolean }>(
      `/api/follow-ups/${encodeURIComponent(followUpId)}`,
    );
  }
}

export const followUpService = new FollowUpService();
