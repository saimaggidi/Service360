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

export interface AuthStaffContext {
  staffMemberId: string;
  code: string;
  name: string;
  staffType: string;
}

export type PortalAccessMode = "staff_only" | "erp_only" | "both";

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
  staffContext?: AuthStaffContext | null;
  portalAccess?: PortalAccessMode;
  mustChangePassword?: boolean;
}

export interface AuthResponse {
  /** Access token, valid 1 hour. */
  token: string;
  /** Renews the access token; replaced on every use. */
  refreshToken?: string;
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
  /** 6-digit code emailed by `requestRegistrationOtp`. */
  otp: string;
}

export interface RegistrationOtpInput {
  email: string;
  fullName: string;
  mobileNumber?: string;
}

export interface RegistrationOtpResult {
  expiresInSeconds: number;
  resendAfterSeconds: number;
  /** Emails still allowed for this address in the current hour. */
  sendsLeft: number;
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
  staffContext?: AuthStaffContext | null;
  portalAccess?: PortalAccessMode;
  mobileNumber?: string;
  mustChangePassword?: boolean;
}

export interface AuthState {
  user: UserSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

