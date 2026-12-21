import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { matchModulesAndRoutes, type SearchableNavSection } from "./global-search-modules.ts";
import type { PermissionKey } from "../../../lib/permissions.ts";

const SAMPLE_SECTIONS: SearchableNavSection[] = [
  {
    label: "Sales & CRM",
    items: [
      { title: "Customers", url: "/customers", permission: "customers:view" },
      { title: "Billing", url: "/billing", permission: "billing:view" },
    ],
  },
];

describe("matchModulesAndRoutes", () => {
  it("matches invoice aliases and redirects to billing", () => {
    const allowAll = () => true;
    const results = matchModulesAndRoutes("invoices", SAMPLE_SECTIONS, [], allowAll);
    assert.ok(results.some((r) => r.route === "/billing"));
  });

  it("filters out restricted modules when permission is missing", () => {
    const onlyCustomers = (perm: PermissionKey) => perm === "customers:view";
    const billingResults = matchModulesAndRoutes("invoices", SAMPLE_SECTIONS, [], onlyCustomers);
    assert.equal(
      billingResults.some((r) => r.route === "/billing"),
      false,
    );

    const customerResults = matchModulesAndRoutes("customers", SAMPLE_SECTIONS, [], onlyCustomers);
    assert.ok(customerResults.some((r) => r.route === "/customers"));
  });
});
