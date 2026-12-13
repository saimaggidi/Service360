import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getPreviousHistoryPath,
  pushHistoryPath,
  sanitizeInternalPath,
} from "./navigation-history-utils.ts";

describe("Navigation History Utilities", () => {
  it("accepts safe internal paths and rejects external or auth routes", () => {
    assert.equal(sanitizeInternalPath("/leads/123"), "/leads/123");
    assert.equal(sanitizeInternalPath("/payments?tab=ledger&page=2"), "/payments?tab=ledger&page=2");
    assert.equal(sanitizeInternalPath("//evil.com/phish"), null);
    assert.equal(sanitizeInternalPath("https://evil.com"), null);
    assert.equal(sanitizeInternalPath("/login"), null);
    assert.equal(sanitizeInternalPath("/register?next=/"), null);
    assert.equal(sanitizeInternalPath(""), null);
  });

  it("pushes distinct paths, deduplicates consecutive repeats, and trims forward tail on back", () => {
    let stack: string[] = [];
    stack = pushHistoryPath(stack, "/leads?page=2");
    stack = pushHistoryPath(stack, "/leads/lead-1");
    stack = pushHistoryPath(stack, "/leads/lead-1"); // duplicate ignored
    assert.deepEqual(stack, ["/leads?page=2", "/leads/lead-1"]);

    stack = pushHistoryPath(stack, "/quotations/qt-1");
    assert.equal(getPreviousHistoryPath(stack, "/quotations/qt-1"), "/leads/lead-1");

    // Navigating back to /leads/lead-1 pops /quotations/qt-1
    stack = pushHistoryPath(stack, "/leads/lead-1");
    assert.deepEqual(stack, ["/leads?page=2", "/leads/lead-1"]);
    assert.equal(getPreviousHistoryPath(stack, "/leads/lead-1"), "/leads?page=2");
  });

  it("returns null previous path on direct URL access (single entry)", () => {
    const stack = pushHistoryPath([], "/customers/cust-1");
    assert.equal(getPreviousHistoryPath(stack, "/customers/cust-1"), null);
  });
});
