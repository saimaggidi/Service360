import { createFileRoute, useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { DataTable, FilterBar, StatCard, StatusBadge } from "@/components/data-primitives";
import { invoices } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Receipt, IndianRupee, AlertCircle, CheckCircle, Plus } from "lucide-react";

export const Route = createFileRoute("/billing")({
  head: () => ({
    meta: [
      { title: "Billing — Service360" },
      {
        name: "description",
        content: "GST-compliant invoicing, credit notes and receivables management.",
      },
      { property: "og:title", content: "Billing — Service360" },
      { property: "og:description", content: "Odoo + Tally inspired billing module." },
    ],
  }),
  component: BillingPage,
});

function tone(s: string): any {
  return s === "Paid"
    ? "success"
    : s === "Partial"
      ? "warning"
      : s === "Overdue"
        ? "destructive"
        : "info";
}

function BillingPage() {
  const router = useRouter();
  
  return (
    <AppShell
      title="Billing & Invoices"
      subtitle="GST-compliant invoicing across all branches"
      actions={
        <Button size="sm" onClick={() => router.navigate({ to: "/billing/new" })}>
          <Plus className="h-4 w-4" />
          New Invoice
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Total Invoiced"
          value="₹2.86 Cr"
          hint="This month"
          icon={Receipt}
          tone="primary"
        />
        <StatCard
          label="Collected"
          value="₹1.94 Cr"
          hint="68% collection"
          icon={CheckCircle}
          tone="success"
        />
        <StatCard
          label="Outstanding"
          value="₹92.4 L"
          hint="42 invoices"
          icon={IndianRupee}
          tone="warning"
        />
        <StatCard
          label="Overdue"
          value="₹18.2 L"
          hint="8 invoices > 30d"
          icon={AlertCircle}
          tone="destructive"
        />
      </div>
      <div className="mt-4">
        <FilterBar placeholder="Search invoices…" />
      </div>
      <div className="mt-3">
        <DataTable
          hideCheckbox={true}
          showSlNo={true}
          rows={invoices}
          columns={[
            {
              key: "id",
              header: "Invoice #",
              cell: (r) => <span className="font-mono text-primary font-medium">{r.id}</span>,
            },
            { key: "customer", header: "Customer", cell: (r) => r.customer },
            { key: "date", header: "Date", cell: (r) => r.date },
            {
              key: "amount",
              header: "Amount",
              align: "right",
              cell: (r) => (
                <span className="font-semibold">₹{r.amount.toLocaleString("en-IN")}</span>
              ),
            },
            {
              key: "paid",
              header: "Paid",
              align: "right",
              cell: (r) => `₹${r.paid.toLocaleString("en-IN")}`,
            },
            {
              key: "balance",
              header: "Balance",
              align: "right",
              cell: (r) => (
                <span className="text-destructive font-medium">
                  ₹{(r.amount - r.paid).toLocaleString("en-IN")}
                </span>
              ),
            },
            { key: "due", header: "Due", cell: (r) => r.due },
            {
              key: "status",
              header: "Status",
              cell: (r) => <StatusBadge tone={tone(r.status)}>{r.status}</StatusBadge>,
            },
          ]}
        />
      </div>
    </AppShell>
  );
}
