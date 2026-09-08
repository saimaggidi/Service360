export class ApiError extends Error {
  public status: number;
  public code: string;
  public details?: Record<string, string[]>;

  constructor(message: string, status: number = 500, code: string = "INTERNAL_ERROR", details?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  public static isApiError(error: unknown): error is ApiError {
    return error instanceof ApiError;
  }
}
