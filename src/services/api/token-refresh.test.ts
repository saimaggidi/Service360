import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  SessionEndedError,
  TokenRefresher,
} from "./token-refresh.ts";

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  },
});

const jwt = (secondsLeft: number, id = "a") =>
  `h.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + secondsLeft, id }))}.s`;

const signIn = (access: string, refresh: string | null = "r1") => {
  store.clear();
  store.set(ACCESS_TOKEN_KEY, access);
  if (refresh) store.set(REFRESH_TOKEN_KEY, refresh);
};

let calls: string[] = [];
const serverReplies = (reply: () => Response | Promise<Response>) => {
  calls = [];
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    calls.push(JSON.parse(String(init?.body)).refreshToken);
    await new Promise((resolve) => setTimeout(resolve, 5));
    return reply();
  }) as typeof fetch;
};
const renewed = jwt(3600, "new");
const ok = () => Response.json({ token: renewed, refreshToken: "r2" });
const create = () => new TokenRefresher(() => "/api/auth/refresh");

describe("TokenRefresher", () => {
  beforeEach(() => serverReplies(ok));

  it("does not refresh while the token is valid or the user is signed out", async () => {
    const token = jwt(3600);
    signIn(token);
    assert.equal(await create().getFreshToken(), token);
    store.clear();
    assert.equal(await create().getFreshToken(), null);
    assert.equal(calls.length, 0);
  });

  it("refreshes once for concurrent requests and stores both new tokens", async () => {
    signIn(jwt(-10));
    const refresher = create();
    const tokens = await Promise.all(
      [1, 2, 3].map(() => refresher.getFreshToken()),
    );
    assert.deepEqual(tokens, [renewed, renewed, renewed]);
    assert.deepEqual(calls, ["r1"]);
    assert.equal(store.get(ACCESS_TOKEN_KEY), renewed);
    assert.equal(store.get(REFRESH_TOKEN_KEY), "r2");
  });

  it("uses the token another tab already renewed", async () => {
    signIn(renewed, "r2");
    assert.equal(await create().renew(jwt(-10)), renewed);
    assert.equal(calls.length, 0);
  });

  it("ends the session only when the server answers 401", async () => {
    signIn(jwt(-10));
    serverReplies(() => new Response(null, { status: 401 }));
    await assert.rejects(create().getFreshToken(), SessionEndedError);
    assert.equal(store.has(REFRESH_TOKEN_KEY), false);
  });

  it("keeps the session on server and network errors, then recovers", async () => {
    signIn(jwt(-10));
    const refresher = create();
    serverReplies(() => new Response(null, { status: 503 }));
    await assert.rejects(
      refresher.getFreshToken(),
      (e) => !(e instanceof SessionEndedError),
    );
    serverReplies(() => Promise.reject(new TypeError("offline")));
    await assert.rejects(refresher.getFreshToken(), TypeError);
    assert.equal(store.get(REFRESH_TOKEN_KEY), "r1");
    serverReplies(ok);
    assert.equal(await refresher.getFreshToken(), renewed);
  });

  it("falls back to a token that is about to expire when refresh is unavailable", async () => {
    const token = jwt(30);
    signIn(token);
    serverReplies(() => new Response(null, { status: 503 }));
    assert.equal(await create().getFreshToken(), token);
  });

  it("does not sign the user back in when they log out during a refresh", async () => {
    signIn(jwt(-10));
    const pending = create().renew(jwt(-10));
    store.clear();
    assert.equal(await pending, null);
    assert.equal(store.size, 0);
  });

  it("returns null without a refresh token (API not upgraded yet)", async () => {
    signIn(jwt(-10), null);
    assert.equal(await create().renew(jwt(-10)), null);
    assert.equal(calls.length, 0);
  });
});
