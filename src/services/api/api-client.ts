import { APP_CONFIG } from "@/app/config/app.config";
import { ApiError } from "./api-error";
import { ACCESS_TOKEN_KEY, SessionEndedError, TokenRefresher } from "./token-refresh";

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

class ApiClient {
  private baseUrl: string;

  private inFlightGetRequests = new Map<string, Promise<unknown>>();

  private tokens = new TokenRefresher(() => this.buildUrl("/api/auth/refresh"));

  constructor(baseUrl: string = APP_CONFIG.apiBaseUrl) {
    this.baseUrl = baseUrl;
    if (typeof window !== "undefined") {
      const reset = () => {
        this.inFlightGetRequests.clear();
      };
      window.addEventListener("auth:logout", reset);
      window.addEventListener("storage-org-cache-cleared", reset);
    }
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  private getHeaders(customHeaders?: HeadersInit, skipAuth = false): HeadersInit {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    if (!skipAuth && typeof window !== "undefined") {
      const explicitToken = localStorage.getItem(ACCESS_TOKEN_KEY);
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

  private notifyUnauthorized(path: string, message: string): void {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("auth:unauthorized", { detail: { path, message } }),
    );
  }

  /** Runs `refresh`, turning "session is over" into the global sign-out event and a 401. */
  private async refreshOrSignOut(
    path: string,
    refresh: () => Promise<string | null>,
  ): Promise<string | null> {
    try {
      return await refresh();
    } catch (error) {
      if (error instanceof SessionEndedError) {
        this.notifyUnauthorized(path, error.message);
        throw new ApiError(error.message, 401, "SESSION_EXPIRED");
      }
      throw new ApiError(
        error instanceof Error ? error.message : "Network error occurred",
        500,
        "NETWORK_ERROR",
      );
    }
  }

  /**
   * Sends a request with a live access token. An expired token is renewed first;
   * if the server still answers 401, the token is renewed and the request sent
   * once more. `send` must read the token itself, through `getHeaders`.
   */
  private async withFreshToken<R extends { status: number }>(
    path: string,
    send: () => Promise<R>,
  ): Promise<R> {
    if (
      typeof window === "undefined" ||
      path.includes("/auth/login") ||
      path.includes("/auth/register") ||
      path.includes("/api/public/")
    ) {
      return send();
    }
    const token = await this.refreshOrSignOut(path, () => this.tokens.getFreshToken());
    const response = await send();
    if (response.status !== 401 || !token) return response;
    const renewed = await this.refreshOrSignOut(path, () => this.tokens.renew(token));
    return renewed ? send() : response;
  }

  private buildUrl(path: string, rawParams?: Record<string, unknown>): string {
    let params: Record<string, unknown> | undefined = rawParams;
    if (
      rawParams &&
      typeof rawParams === "object" &&
      "params" in rawParams &&
      typeof (rawParams as { params?: unknown }).params === "object" &&
      (rawParams as { params?: unknown }).params !== null
    ) {
      params = (rawParams as { params: Record<string, unknown> }).params;
    }

    const isAbsolute =
      path.startsWith("http://") || path.startsWith("https://");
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

  private humanizeErrorMessage(rawMessage: string): string {
    const trimmed = rawMessage.trim();
    if (!trimmed) return "Request failed";
    if (/e11000\s+duplicate\s+key|duplicate\s+key\s+value\s+violates\s+unique\s+constraint/i.test(trimmed)) {
      const lower = trimmed.toLowerCase();
      if (lower.includes("mobilenumber") || lower.includes("mobile_number") || lower.includes("mobile")) {
        return "Mobile number is already registered";
      }
      if (lower.includes("phone")) {
        return "Phone number already exists";
      }
      if (lower.includes("email")) {
        return "Email address is already registered";
      }
      if (lower.includes("sku")) {
        return "SKU already exists";
      }
      if (lower.includes("barcode")) {
        return "Barcode already exists";
      }
      if (lower.includes("code")) {
        return "Code already exists";
      }
      if (lower.includes("name")) {
        return "Name already exists";
      }
      return "A record with these details already exists";
    }
    return trimmed;
  }

  private extractErrorMessage(data: unknown, statusText: string): string {
    if (!data) return statusText || "Request failed";
    if (typeof data === "string") return this.humanizeErrorMessage(data);
    if (typeof data === "object" && data !== null) {
      const obj = data as Record<string, unknown>;
      if (typeof obj.message === "string") return this.humanizeErrorMessage(obj.message);
      if (typeof obj.error === "string") return this.humanizeErrorMessage(obj.error);
      const errors = obj.errors;
      if (
        typeof errors === "object" &&
        errors !== null &&
        !Array.isArray(errors)
      ) {
        const errObj = errors as Record<string, unknown>;
        if (typeof errObj.message === "string") return this.humanizeErrorMessage(errObj.message);
      }
      if (Array.isArray(errors)) {
        return this.humanizeErrorMessage(
          errors
            .map((e: unknown) =>
              typeof e === "object" && e !== null && "message" in e
                ? String((e as Record<string, unknown>).message)
                : String(e),
            )
            .join(", ")
        );
      }
    }
    return statusText || "Request failed";
  }

  public async request<T = unknown>(
    path: string,
    options: RequestOptions = {},
  ): Promise<T> {
    const { params, headers, ...init } = options;
    const url = this.buildUrl(
      path,
      params as Record<string, string | number | boolean | undefined>,
    );

    try {
      const skipAuth = path.includes("/auth/login") || path.includes("/auth/register");
      const response = await this.withFreshToken(path, () =>
        fetch(url, {
          ...init,
          cache: init.cache ?? "no-store",
          headers: this.getHeaders(headers, skipAuth),
        }),
      );

      let data: unknown;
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

      const resObj = (
        typeof data === "object" && data !== null ? data : null
      ) as Record<string, unknown> | null;
      if (!response.ok || (resObj && resObj.success === false)) {
        const errorMsg = this.extractErrorMessage(data, response.statusText);
        const errDetails = resObj?.errors as
          Record<string, unknown> | undefined;
        const errObj = resObj?.error as Record<string, unknown> | undefined;
        const errorCode =
          (typeof errDetails?.type === "string"
            ? errDetails.type
            : undefined) ||
          (typeof errObj?.code === "string" ? errObj.code : undefined) ||
          (typeof resObj?.code === "string" ? resObj.code : undefined) ||
          `HTTP_${response.status}`;

        // Global 401 Unauthorized handling for protected API routes (excluding auth login/register)
        if (
          response.status === 401 &&
          !path.includes("/auth/login") &&
          !path.includes("/auth/register")
        ) {
          this.notifyUnauthorized(path, errorMsg);
        }

        throw new ApiError(
          errorMsg,
          response.status,
          errorCode,
          (errDetails?.details || errObj?.details) as
            Record<string, unknown> | undefined,
        );
      }

      return data as T;
    } catch (error) {
      if (ApiError.isApiError(error)) {
        throw error;
      }
      throw new ApiError(
        error instanceof Error ? error.message : "Network error occurred",
        500,
        "NETWORK_ERROR",
      );
    }
  }

  public get<T = unknown>(
    path: string,
    params?: Record<string, unknown>,
    options?: RequestOptions,
  ): Promise<T> {
    const url = this.buildUrl(
      path,
      params as Record<string, string | number | boolean | undefined>,
    );
    const existing = this.inFlightGetRequests.get(url);
    if (existing) {
      return existing as Promise<T>;
    }

    const promise = (async () => {
      try {
        return await this.request<T>(path, {
          ...options,
          method: "GET",
          params: params as Record<
            string,
            string | number | boolean | undefined
          >,
        });
      } finally {
        this.inFlightGetRequests.delete(url);
      }
    })();

    this.inFlightGetRequests.set(url, promise as Promise<unknown>);
    return promise;
  }

  public post<T = unknown>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: "POST",
      body:
        body !== undefined
          ? typeof body === "string"
            ? body
            : JSON.stringify(body)
          : undefined,
    });
  }

  public put<T = unknown>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: "PUT",
      body:
        body !== undefined
          ? typeof body === "string"
            ? body
            : JSON.stringify(body)
          : undefined,
    });
  }

  public patch<T = unknown>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: "PATCH",
      body:
        body !== undefined
          ? typeof body === "string"
            ? body
            : JSON.stringify(body)
          : undefined,
    });
  }

  public delete<T = unknown>(
    path: string,
    options?: RequestOptions,
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: "DELETE" });
  }

  public async postBlob(path: string, body: unknown): Promise<Blob> {
    const url = this.buildUrl(path);
    const response = await this.withFreshToken(path, () =>
      fetch(url, {
        method: "POST",
        headers: this.getHeaders({ Accept: "application/pdf" }),
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
    );
    if (!response.ok) {
      let message = `HTTP ${response.status} ${response.statusText}`;
      try {
        const errData: unknown = await response.json();
        message = this.extractErrorMessage(errData, message);
      } catch {
        // ignore non-JSON error
      }
      throw new ApiError(message, response.status);
    }
    const contentType =
      response.headers.get("content-type")?.toLowerCase() || "";
    if (!contentType.includes("application/pdf")) {
      throw new ApiError(
        `Unexpected response content-type while downloading PDF: ${contentType || "unknown"}`,
        response.status || 502,
      );
    }
    const blob = await response.blob();
    if (blob.size === 0) {
      throw new ApiError(
        "Generated PDF file was empty.",
        response.status || 502,
      );
    }
    return blob;
  }

  public async getBlob(
    path: string,
    options?: RequestOptions & {
      accept?: string;
      expectedContentTypes?: string[];
    },
  ): Promise<Blob> {
    const url = this.buildUrl(
      path,
      options?.params as Record<string, unknown> | undefined,
    );
    const response = await this.withFreshToken(path, () => {
      const headers = this.getHeaders({
        Accept: options?.accept || "application/octet-stream",
        ...(options?.headers as Record<string, string> | undefined),
      }) as Record<string, string>;
      delete headers["Content-Type"];
      return fetch(url, { method: "GET", headers, signal: options?.signal });
    });
    if (!response.ok) {
      let message = `HTTP ${response.status} ${response.statusText}`;
      try {
        const errData: unknown = await response.json();
        message = this.extractErrorMessage(errData, message);
      } catch {
        // ignore non-JSON error body
      }
      if (response.status === 401) this.notifyUnauthorized(path, message);
      throw new ApiError(message, response.status);
    }

    const expectedTypes = options?.expectedContentTypes;
    if (expectedTypes && expectedTypes.length > 0) {
      const contentType =
        response.headers.get("content-type")?.toLowerCase() || "";
      const matched = expectedTypes.some((t) =>
        contentType.includes(t.toLowerCase()),
      );
      if (!matched) {
        throw new ApiError(
          `Unexpected response content-type: ${contentType || "unknown"}`,
          response.status || 502,
        );
      }
    }

    const blob = await response.blob();
    if (blob.size === 0) {
      throw new ApiError("Downloaded file was empty.", response.status || 502);
    }
    return blob;
  }

  /**
   * Sends multipart/form-data (file uploads). Uses XMLHttpRequest so callers
   * get upload progress, which fetch() cannot report. The browser sets the
   * multipart Content-Type (with boundary) itself, so it is not sent here.
   */
  public async upload<T = unknown>(
    path: string,
    formData: FormData,
    options: {
      onProgress?: (percent: number) => void;
      signal?: AbortSignal;
    } = {},
  ): Promise<T> {
    const xhr = await this.withFreshToken(path, () =>
      this.sendUpload(path, formData, options),
    );
    let data: unknown = xhr.responseText;
    try {
      data = JSON.parse(xhr.responseText);
    } catch {
      // keep text
    }
    const resObj = (
      typeof data === "object" && data !== null ? data : null
    ) as Record<string, unknown> | null;
    if (
      xhr.status >= 200 &&
      xhr.status < 300 &&
      !(resObj && resObj.success === false)
    ) {
      return data as T;
    }
    const errorMsg = this.extractErrorMessage(
      data,
      xhr.statusText || "Upload failed",
    );
    const errDetails = resObj?.errors as Record<string, unknown> | undefined;
    const errorCode =
      (typeof errDetails?.type === "string" ? errDetails.type : undefined) ||
      `HTTP_${xhr.status}`;
    if (xhr.status === 401) this.notifyUnauthorized(path, errorMsg);
    throw new ApiError(errorMsg, xhr.status, errorCode);
  }

  /** Resolves with the finished request, whatever its HTTP status. */
  private sendUpload(
    path: string,
    formData: FormData,
    options: {
      onProgress?: (percent: number) => void;
      signal?: AbortSignal;
    },
  ): Promise<XMLHttpRequest> {
    const url = this.buildUrl(path);
    const headers = this.getHeaders() as Record<string, string>;
    delete headers["Content-Type"];

    return new Promise<XMLHttpRequest>((resolve, reject) => {
      if (options.signal?.aborted) {
        reject(new ApiError("Upload cancelled", 0, "UPLOAD_ABORTED"));
        return;
      }

      const xhr = new XMLHttpRequest();
      xhr.open("POST", url);
      Object.entries(headers).forEach(([key, value]) =>
        xhr.setRequestHeader(key, value),
      );

      let settled = false;
      const onAbort = () => xhr.abort();
      options.signal?.addEventListener("abort", onAbort, { once: true });
      const cleanup = () =>
        options.signal?.removeEventListener("abort", onAbort);

      if (options.onProgress) {
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable && !settled) {
            options.onProgress?.(
              Math.round((event.loaded / event.total) * 100),
            );
          }
        };
      }

      xhr.onload = () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(xhr);
      };
      xhr.onerror = () => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new ApiError("Network error during upload", 0, "NETWORK_ERROR"));
      };
      xhr.onabort = () => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new ApiError("Upload cancelled", 0, "UPLOAD_ABORTED"));
      };

      xhr.send(formData);
    });
  }
}

export { unwrapApiData } from "./api-unwrap";

export const apiClient = new ApiClient();
