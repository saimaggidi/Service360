import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import {
  DataTable,
  FilterBar,
  StatCard,
  StatusBadge,
  AddDrawer,
  Field,
} from "@/components/data-primitives";
import { useState } from "react";
import { quotations } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FileText, Send, CheckCircle, IndianRupee, Plus, Trash2 } from "lucide-react";

export const Route = createFileRoute("/quotations")({
  head: () => ({
    meta: [
      { title: "Quotations — Service360" },
      {
        name: "description",
        content: "Create, send and track sales quotations with approval workflows.",
      },
      { property: "og:title", content: "Quotations — Service360" },
      { property: "og:description", content: "Professional quotation management." },
    ],
  }),
  component: QuotesPage,
});

function tone(s: string) {
  return s === "Approved"
    ? "success"
    : s === "Rejected"
      ? "destructive"
      : s === "Draft"
        ? "muted"
        : "info";
}

function QuotesPage() {
  const router = useRouter();

  const [quotationRows, setQuotationRows] = useState<any[]>(() => {
    if (typeof window === "undefined") return quotations;
    const saved = localStorage.getItem("quotations_list");
    return saved ? JSON.parse(saved) : quotations;
  });

  return (
    <AppShell
      title="Quotations"
      subtitle="Create, send and track quotes"
      actions={
        <Button size="sm" asChild>
          <Link to="/quotations/new">
            <Plus className="h-4 w-4" />
            New Quotation
          </Link>
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Total Quotes"
          value="234"
          hint="This month"
          icon={FileText}
          tone="primary"
        />
        <StatCard label="Sent" value="146" hint="62% of total" icon={Send} tone="info" />
        <StatCard label="Approved" value="58" hint="₹1.82 Cr" icon={CheckCircle} tone="success" />
        <StatCard
          label="Avg. Value"
          value="₹1.42 L"
          hint="+8% MoM"
          icon={IndianRupee}
          tone="warning"
        />
      </div>
      <div className="mt-4">
        <FilterBar placeholder="Search by quote #, customer…" />
      </div>
      <div className="mt-3">
        <DataTable
          hideCheckbox={true}
          showSlNo={true}
          rows={quotationRows}
          onRowClick={(row) => router.navigate({ to: "/quotations/$id", params: { id: row.id } })}
          onView={(row) => router.navigate({ to: "/quotations/$id", params: { id: row.id } })}
          columns={[
            {
              key: "id",
              header: "Quote #",
              cell: (r) => (
                <Link to="/quotations/$id" params={{ id: r.id }} className="font-mono text-primary font-bold hover:underline">
                  {r.id}
                </Link>
              ),
            },
            { key: "customer", header: "Customer", cell: (r) => r.customer },
            { key: "date", header: "Created", cell: (r) => r.date },
            { key: "items", header: "Items", align: "right", cell: (r) => r.items },
            {
              key: "amount",
              header: "Amount",
              align: "right",
              sortable: true,
              cell: (r) => (
                <span className="font-semibold">₹{r.amount.toLocaleString("en-IN")}</span>
              ),
            },
            { key: "validity", header: "Validity", cell: (r) => r.validity },
            {
              key: "status",
              header: "Status",
              cell: (r) => <StatusBadge tone={tone(r.status) as any}>{r.status}</StatusBadge>,
            },
          ]}
        />
      </div>
    </AppShell>
  );
}
