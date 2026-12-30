/**
 * Keeps the user signed in: swaps the refresh token for a new access + refresh
 * token pair when the 1-hour access token runs out. Free of app imports so it
 * can be unit tested.
 */

export const ACCESS_TOKEN_KEY = "service360_auth_token";
export const REFRESH_TOKEN_KEY = "service360_refresh_token";

/** Renew slightly early so a token does not expire while a request is on its way. */
const EXPIRY_MARGIN_MS = 60_000;
const LOCK_NAME = "service360-token-refresh";

/** The server refused the refresh token: the user must log in again. */
export class SessionEndedError extends Error {
  constructor() {
    super("Your session has expired. Please sign in again.");
    this.name = "SessionEndedError";
  }
}

/** Expiry of a JWT in epoch milliseconds, or null when it cannot be read. */
export function getTokenExpiry(token: string): number | null {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload)) as { exp?: unknown };
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string, marginMs = 0): boolean {
  const expiry = getTokenExpiry(token);
  return expiry !== null && Date.now() + marginMs >= expiry;
}

export class TokenRefresher {
  private getRefreshUrl: () => string;
  private pending: Promise<string | null> | null = null;

  constructor(getRefreshUrl: () => string) {
    this.getRefreshUrl = getRefreshUrl;
  }

  /** The access token to send, renewed first if it is about to expire. */
  public async getFreshToken(): Promise<string | null> {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!token || !isTokenExpired(token, EXPIRY_MARGIN_MS)) return token;
    try {
      return (await this.renew(token)) ?? token;
    } catch (error) {
      // Refresh is temporarily unavailable, but the current token still has a few seconds left.
      if (!(error instanceof SessionEndedError) && !isTokenExpired(token))
        return token;
      throw error;
    }
  }

  /**
   * Replaces `staleToken`. Resolves to null when there is no refresh token to use.
   * Throws `SessionEndedError` only when the server says the session is over; a
   * network or server error is thrown as is and leaves the session untouched.
   */
  public renew(staleToken: string | null): Promise<string | null> {
    if (!this.pending) {
      this.pending = this.withLock(() => this.exchange(staleToken)).finally(
        () => {
          this.pending = null;
        },
      );
    }
    return this.pending;
  }

  /** One refresh at a time across all tabs, where the browser supports it. */
  private withLock(run: () => Promise<string | null>): Promise<string | null> {
    const locks =
      typeof navigator !== "undefined" ? navigator.locks : undefined;
    return locks
      ? (locks.request(LOCK_NAME, run) as unknown as Promise<string | null>)
      : run();
  }

  private async exchange(staleToken: string | null): Promise<string | null> {
    const current = localStorage.getItem(ACCESS_TOKEN_KEY);
    // Another tab may have renewed the token while this one waited for the lock.
    if (current && current !== staleToken && !isTokenExpired(current))
      return current;

    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!refreshToken) return null;

    const response = await fetch(this.getRefreshUrl(), {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ refreshToken }),
    });

    // The user logged out, or in as someone else, while the request was running.
    if (localStorage.getItem(REFRESH_TOKEN_KEY) !== refreshToken) {
      return localStorage.getItem(ACCESS_TOKEN_KEY);
    }
    if (response.status === 401) {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      throw new SessionEndedError();
    }
    if (!response.ok) {
      throw new Error("Could not reach the server. Please try again.");
    }
    const next = (await response.json()) as {
      token: string;
      refreshToken: string;
    };
    localStorage.setItem(ACCESS_TOKEN_KEY, next.token);
    localStorage.setItem(REFRESH_TOKEN_KEY, next.refreshToken);
    return next.token;
  }
}
