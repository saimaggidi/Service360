import { apiClient, unwrapApiData } from "@/services/api/api-client";

export interface SecurityRoleItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  color: string;
  isPermanent: boolean;
  isActive: boolean;
  userCount: number;
  permissions: string[];
  createdAt: number;
  updatedAt: number;
}

export interface SecurityRoleOption {
  id: string;
  code: string;
  name: string;
  color: string;
  isPermanent: boolean;
}

export interface PermissionCatalogItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  module: string;
}

export interface CreateSecurityRolePayload {
  name: string;
  description?: string | null;
  color?: string;
  permissions: string[];
}

class SecurityRolesService {
  public async list(): Promise<SecurityRoleItem[]> {
    const res = await apiClient.get<SecurityRoleItem[] | { data?: SecurityRoleItem[] }>(
      "/api/security-roles"
    );
    const data = unwrapApiData(res);
    return Array.isArray(data) ? data : [];
  }

  public async getOptions(): Promise<SecurityRoleOption[]> {
    const res = await apiClient.get<SecurityRoleOption[] | { data?: SecurityRoleOption[] }>(
      "/api/security-roles/options"
    );
    const data = unwrapApiData(res);
    return Array.isArray(data) ? data : [];
  }

  public async getPermissionsCatalog(): Promise<PermissionCatalogItem[]> {
    const res = await apiClient.get<PermissionCatalogItem[] | { data?: PermissionCatalogItem[] }>(
      "/api/security-roles/permissions-catalog"
    );
    const data = unwrapApiData(res);
    return Array.isArray(data) ? data : [];
  }

  public async create(payload: CreateSecurityRolePayload): Promise<SecurityRoleItem> {
    const res = await apiClient.post<SecurityRoleItem | { data?: SecurityRoleItem }>(
      "/api/security-roles",
      payload
    );
    return unwrapApiData(res) as SecurityRoleItem;
  }

  public async updatePermissions(id: string, permissions: string[]): Promise<SecurityRoleItem> {
    const res = await apiClient.put<SecurityRoleItem | { data?: SecurityRoleItem }>(
      `/api/security-roles/${encodeURIComponent(id)}/permissions`,
      { permissions }
    );
    return unwrapApiData(res) as SecurityRoleItem;
  }

  public async remove(id: string): Promise<{ success: boolean }> {
    return apiClient.delete<{ success: boolean }>(`/api/security-roles/${encodeURIComponent(id)}`);
  }
}

export const securityRolesService = new SecurityRolesService();
