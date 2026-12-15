export type UserRole =
  | "Administrator"
  | "Branch Manager"
  | "Sales Executive"
  | "Service Technician"
  | "Accounts"
  | "Support Agent"
  | (string & {});

export interface AuthSecurityRole {
  id: string;
  code: string;
  name: string;
  isPermanent: boolean;
}

export interface AuthUser {
  userId: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  email: string;
  organizationId: string;
  roleId: string;
  mobileNumber?: string;
  organizationName?: string;
  securityRole?: AuthSecurityRole | null;
  permissions?: string[];
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface RegisterInput {
  fullName?: string;
  firstName?: string;
  lastName?: string;
  email: string;
  password?: string;
  organizationName: string;
  mobileNumber?: string;
}

export interface LoginInput {
  email: string;
  password?: string;
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: string;
  branch: string;
  token?: string;
  userId?: string;
  firstName?: string;
  lastName?: string;
  organizationId?: string;
  organizationName?: string;
  roleId?: string;
  securityRole?: AuthSecurityRole | null;
  permissions?: string[];
  mobileNumber?: string;
}

export interface AuthState {
  user: UserSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

