/**
 * Unwraps standard `{ success: true, data: T }` API envelopes while remaining
 * tolerant of endpoints returning bare `T` objects directly.
 */
export function unwrapApiData<T extends object>(res: T | { data?: T | null }): T {
  if (res && typeof res === "object" && "data" in res && res.data !== undefined && res.data !== null) {
    return res.data;
  }
  return res as T;
}
