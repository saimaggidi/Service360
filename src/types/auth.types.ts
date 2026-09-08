export type UserRole =
  | "Administrator"
  | "Branch Manager"
  | "Sales Executive"
  | "Service Technician"
  | "Accounts"
  | "Support Agent"
  | (string & {});

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: string;
  branch: string;
  token?: string;
}

export interface AuthState {
  user: UserSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
