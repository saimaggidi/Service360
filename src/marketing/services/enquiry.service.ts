import { apiClient, unwrapApiData } from "@/services/api/api-client";

export interface PublicEnquiryPayload {
  enquiryType: "demo" | "contact";
  fullName: string;
  organizationName?: string;
  email: string;
  phone?: string;
  industry?: string;
  teamSize?: string;
  subject?: string;
  message?: string;
}

export interface PublicEnquiryResponse {
  enquiryId: string;
  createdAt: number;
}

class PublicEnquiryService {
  /**
   * Submits a public Free Demo or Contact Us enquiry without requiring ERP authentication.
   * POST /api/public/enquiries
   */
  public async submit(payload: PublicEnquiryPayload): Promise<PublicEnquiryResponse> {
    const res = await apiClient.post<
      PublicEnquiryResponse | { data?: PublicEnquiryResponse }
    >("/api/public/enquiries", payload);
    return unwrapApiData(res) as PublicEnquiryResponse;
  }
}

export const publicEnquiryService = new PublicEnquiryService();
