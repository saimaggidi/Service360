import type { ApiSuccessResponse, ApiErrorResponse } from "@/types/api.types";

export function createSuccessResponse<T>(data: T, message?: string, meta?: ApiSuccessResponse<T>["meta"]): ApiSuccessResponse<T> {
  return {
    success: true,
    data,
    message,
    meta,
  };
}

export function createErrorResponse(message: string, code: string = "BAD_REQUEST", details?: Record<string, string[]>): ApiErrorResponse {
  return {
    success: false,
    error: {
      code,
      message,
      details,
    },
  };
}
