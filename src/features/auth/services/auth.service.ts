import { apiClient, unwrapApiData } from "@/services/api/api-client";
import {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  isTokenExpired as isJwtExpired,
} from "@/services/api/token-refresh";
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

/** Users who stay away longer than this must log in again (same limit as the API session). */
const INACTIVITY_TIMEOUT_MS = 7 * 24 * 60 * 60 * 1000;
/** Without user input for this long, background polling no longer renews the session. */
const POLLING_IDLE_MS = 15 * 60 * 1000;
const STORAGE_KEYS = {
  TOKEN: ACCESS_TOKEN_KEY,
  REFRESH_TOKEN: REFRESH_TOKEN_KEY,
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
   * Requests a 6-digit sign-in OTP for a registered active user.
   * POST /api/auth/login/request-otp
   */
  public async requestLoginOtp(email: string): Promise<RegistrationOtpResult> {
    const response = await apiClient.post<{ data: RegistrationOtpResult }>(
      "/api/auth/login/request-otp",
      {
        email: email.trim().toLowerCase(),
      },
    );
    return response.data;
  }

  /**
   * Signs in an existing user using an emailed 6-digit OTP.
   * POST /api/auth/login/verify-otp
   */
  public async loginWithOtp(payload: {
    email: string;
    otp: string;
  }): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>(
      "/api/auth/login/verify-otp",
      {
        email: payload.email.trim().toLowerCase(),
        otp: payload.otp.trim(),
      },
    );

    this.saveSession(response);

    return response;
  }

  /**
   * Requests a password-reset OTP email (anti-enumeration safe response).
   * POST /api/auth/forgot-password/request-otp
   */
  public async requestForgotPasswordOtp(email: string): Promise<{
    sent?: boolean;
    expiresInSeconds?: number;
    resendAfterSeconds: number;
    sendsLeft?: number;
  }> {
    const response = await apiClient.post<{
      data: {
        sent?: boolean;
        expiresInSeconds?: number;
        resendAfterSeconds: number;
        sendsLeft?: number;
      };
    }>("/api/auth/forgot-password/request-otp", {
      email: email.trim().toLowerCase(),
    });
    return response.data;
  }

  /**
   * Resets a user's password using an emailed 6-digit OTP.
   * POST /api/auth/forgot-password/reset
   */
  public async resetPasswordWithOtp(payload: {
    email: string;
    otp: string;
    newPassword: string;
  }): Promise<{ success: boolean }> {
    const response = await apiClient.post<{
      success?: boolean;
      data?: { success: boolean };
    }>("/api/auth/forgot-password/reset", {
      email: payload.email.trim().toLowerCase(),
      otp: payload.otp.trim(),
      newPassword: payload.newPassword,
    });
    return unwrapApiData<{ success: boolean }>(response);
  }

  /**
   * Activates a staff portal account / sets password via single-use emailed token
   * and persists the returned session for auto-login.
   * POST /api/auth/activate-password
   */
  public async activatePasswordWithToken(payload: {
    email: string;
    token: string;
    newPassword: string;
  }): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse | { data: AuthResponse }>(
      "/api/auth/activate-password",
      {
        token: payload.token.trim(),
        newPassword: payload.newPassword,
      },
    );
    const authRes = unwrapApiData<AuthResponse>(response);
    this.saveSession(authRes);
    return authRes;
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
      if (authResponse.refreshToken) {
        localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, authResponse.refreshToken);
      } else {
        localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
      }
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
    if (!this.isMarkedLoggedIn()) return false;
    if (this.isSessionTimedOut() || this.isSessionExpired()) {
      this.logout();
      return false;
    }
    return true;
  }

  /** True from login until logout, even if the session has since expired. */
  public isMarkedLoggedIn(): boolean {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(STORAGE_KEYS.IS_LOGGED_IN) === "true";
  }

  /** The access token has expired and there is no refresh token to replace it. */
  public isSessionExpired(): boolean {
    if (typeof window === "undefined") return false;
    return this.isTokenExpired() && !localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  }

  /**
   * Whether a background timer may call the API. A tab left open unattended must
   * not renew its session: that would keep it signed in forever and count the
   * user as active every day.
   */
  public canPoll(): boolean {
    return !this.isTokenExpired() || !this.isSessionTimedOut(POLLING_IDLE_MS);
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

    return isJwtExpired(token);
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
   * Tells the server about a logout. Runs in the background with the tokens captured
   * before they were cleared, and never fails the logout itself.
   */
  private async endServerSession(token: string, refreshToken: string | null): Promise<void> {
    const base = (
      import.meta.env?.DEV ? import.meta.env?.VITE_API_BASE_URL || "" : APP_CONFIG.apiBaseUrl
    ).replace(/\/+$/, "");
    const post = (path: string, body: unknown, accessToken?: string) =>
      fetch(`${base}${path}`, {
        method: "POST",
        keepalive: true,
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify(body),
      });

    try {
      if (refreshToken && isJwtExpired(token)) {
        // Detaching push below needs a valid access token.
        const response = await post("/api/auth/refresh", { refreshToken });
        if (!response.ok) return;
        const next = (await response.json()) as AuthResponse;
        token = next.token;
        refreshToken = next.refreshToken ?? null;
      }
      // First, because the access token stops working once the session is closed.
      await detachPushOnLogout(token, base);
      await post("/api/auth/logout", refreshToken ? { refreshToken } : {}, token);
    } catch {
      // ignore network errors
    }
  }

  private clearLocalSession(): void {
    this.lastRefreshAt = 0;
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.LAST_ACTIVITY);
    localStorage.setItem(STORAGE_KEYS.IS_LOGGED_IN, "false");
    clearPersistedNavigationState();
    clearOrganizationScopedCaches();
    window.dispatchEvent(new Event("storage"));
    window.dispatchEvent(new CustomEvent("auth:logout"));
  }

  /**
   * Clears session and logs out cleanly
   */
  public logout(): void {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
      if (token) {
        void this.endServerSession(token, localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN));
      }
      this.clearLocalSession();
    }
  }

  /**
   * Returns how many active non-expired sessions this user currently has across devices.
   * Returns null on transient error so UI hides the badge instead of showing 0.
   */
  public async getActiveSessionCount(): Promise<number | null> {
    if (typeof window === "undefined") return null;
    try {
      const res = await apiClient.get<{ data?: { count?: number } }>(
        "/api/auth/active-sessions/count",
      );
      const count = res?.data?.count;
      return typeof count === "number" && Number.isFinite(count) ? count : null;
    } catch {
      return null;
    }
  }

  /**
   * Revokes every active session for this user across all devices, then clears local storage.
   */
  public async logoutAllDevices(): Promise<{ ok: boolean; revokedSessions: number }> {
    if (typeof window === "undefined") return { ok: false, revokedSessions: 0 };
    let token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    let refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    let revokedSessions = 0;
    let ok = false;

    if (token || refreshToken) {
      const isLocalhost =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.hostname === "[::1]";
      const base = (
        isLocalhost
          ? window.location.origin
          : APP_CONFIG.apiBaseUrl?.trim() || "https://service-api.paychey.in"
      ).replace(/\/+$/, "");

      const post = (path: string, body: unknown, accessToken?: string | null) => {
        const normalizedPath =
          base.endsWith("/api") && path.startsWith("/api") ? path.slice(4) : path;
        return fetch(`${base}${normalizedPath}`, {
          method: "POST",
          keepalive: true,
          headers: {
            "Content-Type": "application/json",
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify(body),
        });
      };

      try {
        if (refreshToken && token && isJwtExpired(token)) {
          const refreshRes = await post("/api/auth/refresh", { refreshToken });
          if (refreshRes.ok) {
            const next = (await refreshRes.json()) as AuthResponse;
            token = next.token;
            refreshToken = next.refreshToken ?? refreshToken;
          }
        }
        if (token) {
          void detachPushOnLogout(token, base).catch(() => {});
        }
        const res = await post(
          "/api/auth/logout-all",
          refreshToken ? { refreshToken } : {},
          token,
        );
        if (res.ok) {
          ok = true;
          const body = (await res.json()) as { data?: { revokedSessions?: number } };
          revokedSessions = Number(body?.data?.revokedSessions ?? 0);
        }
      } catch {
        // Still complete local logout cleanly even if network fails.
      }
    }

    this.clearLocalSession();
    return { ok, revokedSessions };
  }
}

export const authService = new AuthService();

