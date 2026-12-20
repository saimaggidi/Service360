import test from "node:test";
import assert from "node:assert/strict";
import {
  canAccessRoute,
  getFirstAuthorizedRoute,
  getRequiredPermissionsForRoute,
  isPublicRoute,
} from "./route-permissions.ts";
import type { PermissionKey } from "./permissions.ts";

function checkerFor(granted: PermissionKey[]) {
  const set = new Set<PermissionKey>(granted);
  return (perm: PermissionKey) => set.has(perm);
}

test("public routes are always accessible without permissions", () => {
  const none = checkerFor([]);
  assert.equal(isPublicRoute("/login"), true);
  assert.equal(isPublicRoute("/register"), true);
  assert.equal(isPublicRoute("/leads/public-form"), true);
  assert.equal(canAccessRoute("/login", none), true);
  assert.equal(canAccessRoute("/register", none), true);
  assert.equal(canAccessRoute("/leads/public-form", none), true);
});

test("Dashboard-only user (e.g. RAM 4488) can access only /dashboard and / and is denied all other routes", () => {
  const dashboardOnly = checkerFor(["dashboard:view"]);

  assert.equal(canAccessRoute("/dashboard", dashboardOnly), true);
  assert.equal(canAccessRoute("/", dashboardOnly), true);
  assert.equal(getFirstAuthorizedRoute(dashboardOnly), "/dashboard");

  const deniedRoutes = [
    "/summary",
    "/services/new",
    "/services",
    "/performance",
    "/calendar",
    "/route-planning",
    "/leads",
    "/leads/123",
    "/customers",
    "/customers/abc/billing",
    "/staff-list",
    "/staff-list/456/edit",
    "/users",
    "/users/789",
    "/billing",
    "/payments",
    "/inventory",
    "/masters",
    "/reports",
    "/settings",
  ];

  for (const route of deniedRoutes) {
    assert.equal(
      canAccessRoute(route, dashboardOnly),
      false,
      `Expected ${route} to be denied for dashboard:view-only user`
    );
  }
});

test("dynamic route parameters resolve to the right permission", () => {
  assert.deepEqual(getRequiredPermissionsForRoute("/leads/abc-123"), ["leads:view"]);
  assert.deepEqual(getRequiredPermissionsForRoute("/staff-list/stf-1/edit"), ["staff:manage"]);
  assert.deepEqual(getRequiredPermissionsForRoute("/customers/c1/new-service"), ["services:create"]);
  assert.deepEqual(getRequiredPermissionsForRoute("/customers/c1/billing"), ["billing:create"]);
});

test("role-specific permission sets grant only their designated routes", () => {
  const tech = checkerFor(["dashboard:view", "services:view", "services:close"]);
  assert.equal(canAccessRoute("/services", tech), true);
  assert.equal(canAccessRoute("/assigned-calls", tech), true);
  assert.equal(canAccessRoute("/services/new", tech), false);
  assert.equal(canAccessRoute("/calendar", tech), false);
  assert.equal(canAccessRoute("/users", tech), false);

  const summaryOnly = checkerFor(["summary:view"]);
  assert.equal(canAccessRoute("/", summaryOnly), false);
  assert.equal(canAccessRoute("/summary", summaryOnly), true);
  assert.equal(getFirstAuthorizedRoute(summaryOnly), "/summary");
});
