import { APP_CONFIG } from "@/app/config/app.config";
import { ApiError } from "./api-error";
import type { ApiSuccessResponse } from "@/types/api.types";

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = APP_CONFIG.apiBaseUrl) {
    this.baseUrl = baseUrl;
  }

  private getHeaders(customHeaders?: HeadersInit): HeadersInit {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    if (typeof window !== "undefined") {
      const activeUser = localStorage.getItem("service360_active_user");
      if (activeUser) {
        try {
          const user = JSON.parse(activeUser);
          if (user.token) {
            headers["Authorization"] = `Bearer ${user.token}`;
          }
        } catch (e) {
          // ignore error
        }
      }
    }

    return { ...headers, ...customHeaders };
  }

  private buildUrl(path: string, params?: Record<string, string | number | boolean | undefined>): string {
    const url = path.startsWith("http") ? new URL(path) : new URL(`${this.baseUrl}${path.startsWith("/") ? "" : "/"}${path}`, window.location.origin);
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, String(value));
        }
      });
    }
    return url.toString();
  }

  public async request<T>(path: string, options: RequestOptions = {}): Promise<ApiSuccessResponse<T>> {
    const { params, headers, ...init } = options;
    const url = this.buildUrl(path, params);

    try {
      const response = await fetch(url, {
        ...init,
        headers: this.getHeaders(headers),
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new ApiError(
          data.error?.message || response.statusText || "Request failed",
          response.status,
          data.error?.code || "HTTP_ERROR",
          data.error?.details
        );
      }

      return data as ApiSuccessResponse<T>;
    } catch (error) {
      if (ApiError.isApiError(error)) {
        throw error;
      }
      throw new ApiError(error instanceof Error ? error.message : "Network error occurred", 500, "NETWORK_ERROR");
    }
  }

  public get<T>(path: string, params?: Record<string, any>, options?: RequestOptions): Promise<ApiSuccessResponse<T>> {
    return this.request<T>(path, { ...options, method: "GET", params });
  }

  public post<T>(path: string, body?: any, options?: RequestOptions): Promise<ApiSuccessResponse<T>> {
    return this.request<T>(path, {
      ...options,
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public put<T>(path: string, body?: any, options?: RequestOptions): Promise<ApiSuccessResponse<T>> {
    return this.request<T>(path, {
      ...options,
      method: "PUT",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public patch<T>(path: string, body?: any, options?: RequestOptions): Promise<ApiSuccessResponse<T>> {
    return this.request<T>(path, {
      ...options,
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public delete<T>(path: string, options?: RequestOptions): Promise<ApiSuccessResponse<T>> {
    return this.request<T>(path, { ...options, method: "DELETE" });
  }
}

export const apiClient = new ApiClient();
