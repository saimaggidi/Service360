import { apiClient, unwrapApiData } from "@/services/api/api-client";
import { StorageRepository } from "@/services/storage/repository.service";

export interface UsersServiceItem {
  id: string;
  [key: string]: any;
}

export interface UserSecurityRoleRef {
  id: string;
  code: string;
  name: string;
  color: string;
  isPermanent: boolean;
}

export interface ApiUserDto {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  mobileNumber: string | null;
  staffMemberId: string | null;
  staffCode: string | null;
  staffPhone: string | null;
  securityRoleId: string | null;
  securityRole: UserSecurityRoleRef | null;
  isActive: boolean;
  lastLoginDate: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface CreateApiUserPayload {
  fullName: string;
  email: string;
  password?: string;
  securityRoleId: string;
  staffMemberId?: string | null;
  isActive?: boolean;
}

export interface UpdateApiUserPayload {
  fullName?: string;
  email?: string;
  securityRoleId?: string;
  isActive?: boolean;
}

class UsersService {
  private repo = new StorageRepository<UsersServiceItem>("system_users", []);

  public getAll(): UsersServiceItem[] {
    return this.repo.getAll();
  }

  public delete(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (data: UsersServiceItem[]) => void) {
    return this.repo.subscribe(callback);
  }

  public async list(): Promise<ApiUserDto[]> {
    const res = await apiClient.get<ApiUserDto[] | { data?: ApiUserDto[] }>("/api/users");
    const data = unwrapApiData(res);
    return Array.isArray(data) ? data : [];
  }

  public async getById(id: string): Promise<ApiUserDto> {
    const res = await apiClient.get<ApiUserDto | { data?: ApiUserDto }>(
      `/api/users/${encodeURIComponent(id)}`
    );
    return unwrapApiData(res) as ApiUserDto;
  }

  public async create(payload: CreateApiUserPayload): Promise<ApiUserDto> {
    const res = await apiClient.post<ApiUserDto | { data?: ApiUserDto }>("/api/users", payload);
    return unwrapApiData(res) as ApiUserDto;
  }

  public async update(id: string, payload: UpdateApiUserPayload): Promise<ApiUserDto> {
    const res = await apiClient.put<ApiUserDto | { data?: ApiUserDto }>(
      `/api/users/${encodeURIComponent(id)}`,
      payload
    );
    return unwrapApiData(res) as ApiUserDto;
  }

  public async resetPassword(id: string, password: string): Promise<{ success: boolean }> {
    return apiClient.put<{ success: boolean }>(
      `/api/users/${encodeURIComponent(id)}/password`,
      { password }
    );
  }

  public async remove(id: string): Promise<{ success: boolean }> {
    return apiClient.delete<{ success: boolean }>(`/api/users/${encodeURIComponent(id)}`);
  }
}

export const usersService = new UsersService();
