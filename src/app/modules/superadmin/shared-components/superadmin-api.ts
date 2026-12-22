import { APP_CONFIG } from "@/app/config/app.config";

const API_BASE = (
  import.meta.env?.DEV
    ? import.meta.env?.VITE_API_BASE_URL || ""
    : APP_CONFIG.apiBaseUrl
).replace(/\/+$/, "");

const SA_TOKEN_KEY = "service360_superadmin_token";
const SA_USER_KEY = "service360_superadmin_user";

export interface SuperAdminUser {
  superAdminId: string;
  username: string;
  email: string;
  fullName: string;
  status: "active" | "inactive" | "suspended";
  lastLoginAt: number | null;
}

export const superAdminAuthStorage = {
  getToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(SA_TOKEN_KEY);
  },
  getUser(): SuperAdminUser | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(SA_USER_KEY);
      return raw ? (JSON.parse(raw) as SuperAdminUser) : null;
    } catch {
      return null;
    }
  },
  setSession(token: string, user: SuperAdminUser): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(SA_TOKEN_KEY, token);
    localStorage.setItem(SA_USER_KEY, JSON.stringify(user));
  },
  clear(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(SA_TOKEN_KEY);
    localStorage.removeItem(SA_USER_KEY);
  },
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = superAdminAuthStorage.getToken();
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  if (res.status === 401 && !path.endsWith("/auth/login")) {
    superAdminAuthStorage.clear();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/abhimanyu/superadmin/login")) {
      window.location.assign("/abhimanyu/superadmin/login");
    }
  }

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      json?.errors?.message ||
      json?.message ||
      `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return (json?.data ?? json) as T;
}

export const superAdminApi = {
  login(identifier: string, password: string) {
    return request<{ token: string; superAdmin: SuperAdminUser }>("/api/superadmin/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    });
  },
  me() {
    return request<SuperAdminUser>("/api/superadmin/auth/me");
  },
  logout() {
    return request<{ loggedOut: boolean }>("/api/superadmin/auth/logout", { method: "POST" });
  },
  updateProfile(payload: { fullName?: string; email?: string }) {
    return request<SuperAdminUser>("/api/superadmin/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  changePassword(currentPassword: string, newPassword: string) {
    return request<{ changed: boolean }>("/api/superadmin/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
  getDashboard(params: { preset?: string; fromDate?: string; toDate?: string } = {}) {
    const qs = new URLSearchParams();
    if (params.preset) qs.set("preset", params.preset);
    if (params.fromDate) qs.set("fromDate", params.fromDate);
    if (params.toDate) qs.set("toDate", params.toDate);
    return request<any>(`/api/superadmin/dashboard?${qs.toString()}`);
  },
  getDashboardKpiDetails(params: {
    metric: string;
    preset?: string;
    fromDate?: string;
    toDate?: string;
  }) {
    const qs = new URLSearchParams();
    qs.set("metric", params.metric);
    if (params.preset) qs.set("preset", params.preset);
    if (params.fromDate) qs.set("fromDate", params.fromDate);
    if (params.toDate) qs.set("toDate", params.toDate);
    return request<{
      kind: string;
      items: Array<{
        id: string;
        organizationId?: string | null;
        title: string;
        subtitle: string;
        badge: string;
        timestamp: number;
      }>;
    }>(`/api/superadmin/dashboard/kpi-details?${qs.toString()}`);
  },
  listOrganizations(params: { search?: string; status?: string; page?: number; limit?: number } = {}) {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.status) qs.set("status", params.status);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    return request<any>(`/api/superadmin/organizations?${qs.toString()}`);
  },
  getOrganizationDetail(id: string) {
    return request<any>(`/api/superadmin/organizations/${id}`);
  },
  updateOrganizationStatus(id: string, status: "active" | "inactive" | "suspended", reason?: string) {
    return request<any>(`/api/superadmin/organizations/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, reason }),
    });
  },
  listUsersByOrganization(params: { organizationId?: string; status?: string; search?: string } = {}) {
    const qs = new URLSearchParams();
    if (params.organizationId) qs.set("organizationId", params.organizationId);
    if (params.status) qs.set("status", params.status);
    if (params.search) qs.set("search", params.search);
    return request<any>(`/api/superadmin/users/by-organization?${qs.toString()}`);
  },
  listUsers(params: { organizationId?: string; role?: string; status?: string; search?: string; page?: number; limit?: number } = {}) {
    const qs = new URLSearchParams();
    if (params.organizationId) qs.set("organizationId", params.organizationId);
    if (params.role) qs.set("role", params.role);
    if (params.status) qs.set("status", params.status);
    if (params.search) qs.set("search", params.search);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    return request<any>(`/api/superadmin/users?${qs.toString()}`);
  },
  getUserDetail(id: string) {
    return request<any>(`/api/superadmin/users/${id}`);
  },
  listSessions(params: { organizationId?: string; userId?: string; status?: string; page?: number; limit?: number } = {}) {
    const qs = new URLSearchParams();
    if (params.organizationId) qs.set("organizationId", params.organizationId);
    if (params.userId) qs.set("userId", params.userId);
    if (params.status) qs.set("status", params.status);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    return request<any>(`/api/superadmin/sessions?${qs.toString()}`);
  },
  revokeSession(sessionId: string) {
    return request<any>(`/api/superadmin/sessions/${sessionId}/revoke`, { method: "POST" });
  },
  listLoginEvents(params: { eventType?: string; organizationId?: string; result?: string; search?: string; page?: number; limit?: number } = {}) {
    const qs = new URLSearchParams();
    if (params.eventType) qs.set("eventType", params.eventType);
    if (params.organizationId) qs.set("organizationId", params.organizationId);
    if (params.result) qs.set("result", params.result);
    if (params.search) qs.set("search", params.search);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    return request<any>(`/api/superadmin/activity-logs/login-events?${qs.toString()}`);
  },
  listAuditLogs(params: { action?: string; search?: string; page?: number; limit?: number } = {}) {
    const qs = new URLSearchParams();
    if (params.action) qs.set("action", params.action);
    if (params.search) qs.set("search", params.search);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    return request<any>(`/api/superadmin/activity-logs/audit-logs?${qs.toString()}`);
  },
  getUsageAnalytics(days = 30) {
    return request<any>(`/api/superadmin/analytics?days=${days}`);
  },
  getStorageOverview() {
    return request<any>("/api/superadmin/usage/storage/overview");
  },
  recalculateUsage() {
    return request<any>("/api/superadmin/usage/recalculate-usage", { method: "POST" });
  },
  listUsageLimits() {
    return request<any[]>("/api/superadmin/usage/usage-limits");
  },
  getOrganizationUsageLimits(id: string) {
    return request<any>(`/api/superadmin/usage/usage-limits/${id}`);
  },
  updateOrganizationUsageLimits(
    id: string,
    payload: {
      maxUsers?: number | null;
      maxCustomers?: number | null;
      maxInvoices?: number | null;
      maxDatabaseBytes?: number | null;
      maxFileStorageBytes?: number | null;
      enforceLimits?: boolean;
    },
  ) {
    return request<any>(`/api/superadmin/usage/usage-limits/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  listOrganizationActivityLogs(params: {
    organizationId?: string;
    userId?: string;
    activityType?: string;
    fromTs?: number;
    toTs?: number;
    search?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const qs = new URLSearchParams();
    if (params.organizationId) qs.set("organizationId", params.organizationId);
    if (params.userId) qs.set("userId", params.userId);
    if (params.activityType) qs.set("activityType", params.activityType);
    if (params.fromTs) qs.set("fromTs", String(params.fromTs));
    if (params.toTs) qs.set("toTs", String(params.toTs));
    if (params.search) qs.set("search", params.search);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    return request<any>(`/api/superadmin/activity-logs/organization?${qs.toString()}`);
  },
  getSettings() {
    return request<any>("/api/superadmin/settings");
  },
  updateSettings(payload: Record<string, unknown>) {
    return request<any>("/api/superadmin/settings", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  async downloadReport(reportType: string, fromTs?: number, toTs?: number) {
    const token = superAdminAuthStorage.getToken();
    const qs = new URLSearchParams();
    if (fromTs) qs.set("fromTs", String(fromTs));
    if (toTs) qs.set("toTs", String(toTs));
    const res = await fetch(
      `${API_BASE}/api/superadmin/reports/${reportType}/export?${qs.toString()}`,
      { headers: token ? { Authorization: `Bearer ${token}` } : {} },
    );
    if (!res.ok) {
      throw new Error(`Failed to export report (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `superadmin-${reportType}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  getSupportSummary() {
    return request<any>("/api/superadmin/support/summary");
  },

  getEnquiries() {
    return request<any[]>("/api/superadmin/support/enquiries");
  },

  updateEnquiryStatus(id: string, body: { status: string; superadminNotes?: string | null }) {
    return request<{ ok: boolean }>(`/api/superadmin/support/enquiries/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },

  getSupportTickets() {
    return request<any[]>("/api/superadmin/support/tickets");
  },

  updateSupportTicket(id: string, body: { status: string; superadminNotes?: string | null }) {
    return request<{ ok: boolean }>(`/api/superadmin/support/tickets/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },

  getSuperAdminNotifications(limit = 40) {
    return request<{
      items: Array<{
        id: string;
        eventType: string;
        title: string;
        message: string;
        organizationName?: string | null;
        actorName?: string | null;
        referenceId?: string | null;
        referenceRoute?: string | null;
        isRead: boolean;
        createdAt: number;
      }>;
      unreadCount: number;
    }>(`/api/superadmin/notifications?limit=${limit}`);
  },

  markSuperAdminNotificationRead(id: string) {
    return request<{ ok: boolean }>(`/api/superadmin/notifications/${encodeURIComponent(id)}/read`, {
      method: "PATCH",
      body: JSON.stringify({}),
    });
  },

  markAllSuperAdminNotificationsRead() {
    return request<{ ok: boolean }>("/api/superadmin/notifications/read-all", {
      method: "POST",
      body: JSON.stringify({}),
    });
  },
};

export function formatUnixDateTime(ts?: number | null): string {
  if (!ts) return "—";
  return new Date(ts * 1000).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDuration(seconds?: number | null): string {
  if (seconds === null || seconds === undefined) return "—";
  const mins = Math.floor(seconds / 60);
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs > 0) return `${hrs}h ${remMins}m`;
  if (mins > 0) return `${mins}m ${seconds % 60}s`;
  return `${seconds}s`;
}
