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
  assert.equal(canAccessRoute("/login", none), true);
  assert.equal(canAccessRoute("/register", none), true);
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
  assert.deepEqual(getRequiredPermissionsForRoute("/staff-list/stf-1/edit"), ["staff:edit"]);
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

test("edit-mode query params (?editId=...) strictly enforce :edit permissions", () => {
  const createOnly = checkerFor([
    "customers:view",
    "customers:create",
    "billing:view",
    "billing:create",
    "purchase:view",
    "purchase:create",
  ]);
  assert.equal(canAccessRoute("/customers/new", createOnly), true);
  assert.equal(canAccessRoute("/customers/new", createOnly, "?editId=abc-123"), false);
  assert.equal(canAccessRoute("/customers/new?editId=abc-123", createOnly), false);

  assert.equal(canAccessRoute("/billing/new", createOnly), true);
  assert.equal(canAccessRoute("/billing/new", createOnly, "?editId=inv-1"), false);
  assert.equal(canAccessRoute("/billing/inv-1/return", createOnly), false);

  assert.equal(canAccessRoute("/purchase/new", createOnly), true);
  assert.equal(canAccessRoute("/purchase/new", createOnly, "?editId=po-1"), false);

  const editUser = checkerFor(["customers:edit", "billing:edit", "purchase:edit"]);
  assert.equal(canAccessRoute("/customers/new", editUser, "?editId=abc-123"), true);
  assert.equal(canAccessRoute("/customers/new", editUser), false);
  assert.equal(canAccessRoute("/billing/new", editUser, "?editId=inv-1"), true);
  assert.equal(canAccessRoute("/billing/new", editUser), false);
  assert.equal(canAccessRoute("/billing/inv-1/return", editUser), true);
  assert.equal(canAccessRoute("/purchase/new", editUser, "?editId=po-1"), true);
});

test("staff-spares routes enforce dedicated staff_spares:manage permission", () => {
  const sparesHandler = checkerFor(["staff_spares:manage"]);
  const staffOnly = checkerFor(["staff:view"]);
  const invOnly = checkerFor(["inventory:view"]);
  const dashOnly = checkerFor(["dashboard:view"]);

  assert.equal(canAccessRoute("/staff-spares", sparesHandler), true);
  assert.equal(canAccessRoute("/staff-spares/stf-1", sparesHandler), true);
  assert.equal(canAccessRoute("/staff-spares", staffOnly), false);
  assert.equal(canAccessRoute("/staff-spares", invOnly), false);
  assert.equal(canAccessRoute("/staff-spares", dashOnly), false);
  assert.equal(canAccessRoute("/staff-spares/stf-1", dashOnly), false);
  assert.equal(getFirstAuthorizedRoute(sparesHandler), "/staff-spares");
  assert.equal(getFirstAuthorizedRoute(staffOnly), "/staff-list");
  assert.equal(getFirstAuthorizedRoute(checkerFor(["expenses:view"])), "/expenses");
});
