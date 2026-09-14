import { APP_CONFIG } from "@/app/config/app.config";
import { ApiError } from "./api-error";

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = APP_CONFIG.apiBaseUrl) {
    this.baseUrl = baseUrl;
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  private getHeaders(customHeaders?: HeadersInit): HeadersInit {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    if (typeof window !== "undefined") {
      const explicitToken = localStorage.getItem("service360_auth_token");
      if (explicitToken) {
        headers["Authorization"] = `Bearer ${explicitToken}`;
      } else {
        const activeUser = localStorage.getItem("service360_active_user");
        if (activeUser) {
          try {
            const user = JSON.parse(activeUser);
            if (user.token) {
              headers["Authorization"] = `Bearer ${user.token}`;
            }
          } catch (e) {
            // ignore JSON parse error
          }
        }
      }
    }

    return { ...headers, ...customHeaders };
  }

  private buildUrl(path: string, params?: Record<string, string | number | boolean | undefined>): string {
    const isAbsolute = path.startsWith("http://") || path.startsWith("https://");
    if (isAbsolute) {
      const url = new URL(path);
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            url.searchParams.append(key, String(value));
          }
        });
      }
      return url.toString();
    }

    const isLocalhost =
      typeof window !== "undefined" &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.hostname === "[::1]");

    let base = "";
    if (isLocalhost) {
      // In local development, always route through local origin so Vite proxy handles the request without CORS issues
      base = window.location.origin;
    } else {
      // In production / live environments (e.g. Vercel), route directly to the backend API
      base = this.baseUrl?.trim() || "https://service-api.paychey.in";
    }
    base = base.replace(/\/+$/, "");

    let normalizedPath = path.startsWith("/") ? path : `/${path}`;

    // Avoid double /api when base contains /api and path also starts with /api
    if (base.endsWith("/api") && normalizedPath.startsWith("/api")) {
      normalizedPath = normalizedPath.slice(4);
    }

    const url = new URL(`${base}${normalizedPath}`);

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, String(value));
        }
      });
    }
    return url.toString();
  }

  private extractErrorMessage(data: any, statusText: string): string {
    if (!data) return statusText || "Request failed";
    if (typeof data === "string") return data;
    if (data.errors?.message) return String(data.errors.message);
    if (data.error?.message) return String(data.error.message);
    if (data.message) return String(data.message);
    if (typeof data.error === "string") return data.error;
    if (Array.isArray(data.errors)) {
      return data.errors.map((e: any) => e.message || String(e)).join(", ");
    }
    return statusText || "Request failed";
  }

  public async request<T = any>(path: string, options: RequestOptions = {}): Promise<T> {
    const { params, headers, ...init } = options;
    const url = this.buildUrl(path, params);

    try {
      const response = await fetch(url, {
        ...init,
        headers: this.getHeaders(headers),
      });

      let data: any;
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        try {
          data = JSON.parse(text);
        } catch {
          data = text;
        }
      }

      if (!response.ok || (data && data.success === false)) {
        const errorMsg = this.extractErrorMessage(data, response.statusText);
        const errorCode = data?.errors?.type || data?.error?.code || data?.code || `HTTP_${response.status}`;

        // Global 401 Unauthorized handling for protected API routes (excluding auth login/register)
        if (response.status === 401 && !path.includes("/auth/login") && !path.includes("/auth/register")) {
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("auth:unauthorized", { detail: { path, message: errorMsg } }));
          }
        }

        throw new ApiError(errorMsg, response.status, errorCode, data?.errors?.details || data?.error?.details);
      }

      return data as T;
    } catch (error) {
      if (ApiError.isApiError(error)) {
        throw error;
      }
      throw new ApiError(error instanceof Error ? error.message : "Network error occurred", 500, "NETWORK_ERROR");
    }
  }

  public get<T = any>(path: string, params?: Record<string, any>, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: "GET", params });
  }

  public post<T = any>(path: string, body?: any, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: "POST",
      body: body !== undefined ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined,
    });
  }

  public put<T = any>(path: string, body?: any, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: "PUT",
      body: body !== undefined ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined,
    });
  }

  public patch<T = any>(path: string, body?: any, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: "PATCH",
      body: body !== undefined ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined,
    });
  }

  public delete<T = any>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: "DELETE" });
  }
}

export const apiClient = new ApiClient();

