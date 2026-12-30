import { apiClient, unwrapApiData } from "@/services/api/api-client";
import { APP_CONFIG } from "@/app/config/app.config";
import { getActiveUser, setActiveUser } from "@/lib/permissions";
import { clearPersistedNavigationState } from "@/lib/navigation-history";
import { detachPushOnLogout, syncPushSubscription } from "@/lib/push-notifications";
import { clearOrganizationScopedCaches } from "@/services/storage/repository.service";
import type {
  RegisterInput,
  RegistrationOtpInput,
  RegistrationOtpResult,
  LoginInput,
  AuthResponse,
  AuthUser,
  UserSession,
} from "@/types/auth.types";

const INACTIVITY_TIMEOUT_MS = 3 * 60 * 60 * 1000; // 3 hours default
const STORAGE_KEYS = {
  TOKEN: "service360_auth_token",
  IS_LOGGED_IN: "service360_is_logged_in",
  ACTIVE_USER: "service360_active_user",
  LAST_ACTIVITY: "service360_last_activity",
} as const;

class AuthService {
  /**
   * Emails a 6-digit code to the address being registered
   * POST /api/auth/register/request-otp
   */
  public async requestRegistrationOtp(
    payload: RegistrationOtpInput,
  ): Promise<RegistrationOtpResult> {
    const response = await apiClient.post<{ data: RegistrationOtpResult }>(
      "/api/auth/register/request-otp",
      {
        email: payload.email.trim().toLowerCase(),
        fullName: payload.fullName.trim(),
        mobileNumber: payload.mobileNumber?.trim() || undefined,
      },
    );
    return response.data;
  }

  /**
   * Registers a new organization and primary Administrator account.
   * Needs the code from `requestRegistrationOtp`.
   * POST /api/auth/register
   */
  public async register(payload: RegisterInput): Promise<AuthResponse> {
    const fullName = (payload.fullName || `${payload.firstName || ""} ${payload.lastName || ""}`).trim();
    const response = await apiClient.post<AuthResponse>("/api/auth/register", {
      fullName,
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      organizationName: payload.organizationName.trim(),
      mobileNumber: payload.mobileNumber?.trim() || undefined,
      otp: payload.otp,
    });

    this.saveSession(response, {
      organizationName: payload.organizationName.trim(),
      mobileNumber: payload.mobileNumber?.trim(),
    });

    return response;
  }

  /**
   * Logs in an existing user with email and password
   * POST /api/auth/login
   */
  public async login(payload: LoginInput): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>("/api/auth/login", {
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
    });

    this.saveSession(response);

    return response;
  }

  /**
   * Persists authenticated user session and updates global active user
   */
  public saveSession(
    authResponse: AuthResponse,
    extra?: { organizationName?: string; mobileNumber?: string }
  ): UserSession {
    const { token, user } = authResponse;
    const fullName = user.fullName?.trim() || `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email;
    const nameParts = fullName.split(/\s+/);
    const derivedFirstName = user.firstName || nameParts[0] || "";
    const derivedLastName = user.lastName || nameParts.slice(1).join(" ") || "";

    const roleName = user.securityRole?.name || "Unassigned";
    const userSession: UserSession = {
      id: user.userId || `USR-${Date.now()}`,
      userId: user.userId,
      name: fullName,
      firstName: derivedFirstName,
      lastName: derivedLastName,
      email: user.email,
      role: roleName,
      branch: extra?.organizationName || user.organizationName || "HQ / Main Branch",
      organizationId: user.organizationId,
      organizationName: extra?.organizationName || user.organizationName || "Service360 Enterprise",
      roleId: user.roleId,
      securityRole: user.securityRole ?? null,
      permissions: Array.isArray(user.permissions) ? user.permissions : [],
      staffContext: user.staffContext ?? null,
      portalAccess:
        user.portalAccess ??
        (user.staffContext ? (user.securityRole ? "both" : "staff_only") : "erp_only"),
      mobileNumber: extra?.mobileNumber || user.mobileNumber,
      mustChangePassword: Boolean(user.mustChangePassword),
      token: token,
    };

    if (typeof window !== "undefined") {
      clearOrganizationScopedCaches(user.organizationId);
      localStorage.setItem(STORAGE_KEYS.TOKEN, token);
      localStorage.setItem(STORAGE_KEYS.IS_LOGGED_IN, "true");
      this.recordActivity();
      setActiveUser(userSession);
      // Re-attach this device's push subscription (if any) to the user who just logged in.
      void syncPushSubscription();
    }

    return userSession;
  }

  /**
   * Returns current JWT auth token if stored
   */
  public getToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(STORAGE_KEYS.TOKEN);
  }

  /**
   * Checks if user is authenticated and session is not timed out
   */
  public isAuthenticated(): boolean {
    if (typeof window === "undefined") return false;
    const isLoggedIn = localStorage.getItem(STORAGE_KEYS.IS_LOGGED_IN) === "true";
    if (!isLoggedIn) return false;
    if (this.isSessionTimedOut() || this.isTokenExpired()) {
      this.logout();
      return false;
    }
    return true;
  }

  /**
   * Records timestamp of user's latest interaction
   */
  public recordActivity(): void {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEYS.LAST_ACTIVITY, Date.now().toString());
    }
  }

  /**
   * Retrieves timestamp of user's latest interaction
   */
  public getLastActivity(): number {
    if (typeof window === "undefined") return Date.now();
    const stored = localStorage.getItem(STORAGE_KEYS.LAST_ACTIVITY);
    return stored ? parseInt(stored, 10) : Date.now();
  }

  /**
   * Checks whether the session has been idle for longer than the timeout
   */
  public isSessionTimedOut(timeoutMs: number = INACTIVITY_TIMEOUT_MS): boolean {
    if (typeof window === "undefined") return false;
    const lastActivity = this.getLastActivity();
    return Date.now() - lastActivity > timeoutMs;
  }

  /**
   * Inspects JWT payload to verify expiration claim
   */
  public isTokenExpired(tokenOverride?: string): boolean {
    if (typeof window === "undefined") return false;
    const token = tokenOverride || this.getToken();
    if (!token) return true;

    try {
      const parts = token.split(".");
      if (parts.length !== 3) return false;
      // Decode JWT payload base64url
      const payloadBase64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const decodedJson = atob(payloadBase64);
      const payload = JSON.parse(decodedJson);

      if (payload && typeof payload.exp === "number") {
        // exp is in seconds, Date.now() is in ms
        const expirationTimeMs = payload.exp * 1000;
        return Date.now() >= expirationTimeMs;
      }
      return false;
    } catch {
      return false;
    }
  }

  private lastRefreshAt = 0;
  private refreshPromise: Promise<void> | null = null;

  /**
   * Refreshes the active user's securityRole & permissions from GET /api/auth/me
   * (throttled to avoid redundant calls on rapid route transitions).
   */
  public async refreshSession(force = false): Promise<void> {
    if (typeof window === "undefined") return;
    if (!this.isAuthenticated()) return;
    const now = Date.now();
    if (!force && now - this.lastRefreshAt < 30_000) return;
    if (this.refreshPromise) return this.refreshPromise;

    this.refreshPromise = (async () => {
      try {
        const res = await apiClient.get<AuthUser | { data?: AuthUser }>("/api/auth/me");
        const me = unwrapApiData(res);
        if (me && me.userId) {
          const current = getActiveUser();
          setActiveUser({
            ...current,
            userId: me.userId,
            name: me.fullName || current.name,
            email: me.email || current.email,
            role: me.securityRole?.name || current.role,
            organizationId: me.organizationId || current.organizationId,
            organizationName: me.organizationName || current.organizationName,
            roleId: me.roleId || current.roleId,
            securityRole: me.securityRole ?? null,
            permissions: Array.isArray(me.permissions) ? me.permissions : [],
            staffContext: me.staffContext ?? null,
            portalAccess:
              me.portalAccess ??
              (me.staffContext ? (me.securityRole ? "both" : "staff_only") : "erp_only"),
            mustChangePassword:
              me.mustChangePassword !== undefined
                ? Boolean(me.mustChangePassword)
                : current.mustChangePassword,
          });
          this.lastRefreshAt = Date.now();
        }
      } catch {
        // Ignore transient network failures; 401 is handled globally by apiClient
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  /**
   * Clears session and logs out cleanly
   */
  public logout(): void {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
      if (token) {
        try {
          const logoutBase = (
            import.meta.env?.DEV
              ? import.meta.env?.VITE_API_BASE_URL || ""
              : APP_CONFIG.apiBaseUrl
          ).replace(/\/+$/, "");
          // Stop push alerts for this user on this device (token is still available here).
          detachPushOnLogout(token, logoutBase);
          void fetch(`${logoutBase}/api/auth/logout`, {
            method: "POST",
            keepalive: true,
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => {});
        } catch {
          // ignore network errors on logout telemetry
        }
      }
      this.lastRefreshAt = 0;
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      localStorage.removeItem(STORAGE_KEYS.LAST_ACTIVITY);
      localStorage.setItem(STORAGE_KEYS.IS_LOGGED_IN, "false");
      clearPersistedNavigationState();
      clearOrganizationScopedCaches();
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new CustomEvent("auth:logout"));
    }
  }
}

export const authService = new AuthService();

