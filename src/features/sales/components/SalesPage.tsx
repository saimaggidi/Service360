import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge, DataTable } from "@/components/data-primitives";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { quotations, invoices } from "@/lib/mock-data";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { salesService } from "../services/sales.service";
import type { SalesOrderListDto } from "@/types/sales.types";
import { formatDisplayDate } from "@/lib/date-utils";
import { Loader2 } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { IndianRupee, ShoppingBag, Percent, TrendingUp, Plus, Search } from "lucide-react";

const data = Array.from({ length: 30 }, (_, i) => ({
  d: i + 1,
  v: 40 + Math.round(Math.sin(i / 3) * 20 + i * 1.5),
}));

function statusTone(s: string) {
  if (["Approved", "Paid"].includes(s)) return "success" as const;
  if (["Sent", "Partial"].includes(s)) return "info" as const;
  if (["Draft"].includes(s)) return "muted" as const;
  if (["Rejected", "Overdue", "Unpaid"].includes(s)) return "destructive" as const;
  return "warning" as const;
}

export function SalesPage() {
  const [salesOrders, setSalesOrders] = useState<SalesOrderListDto[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [orderSearchQuery, setOrderSearchQuery] = useState("");

  useEffect(() => {
    let isCancelled = false;
    const loadOrders = async () => {
      setLoadingOrders(true);
      try {
        const res = await salesService.getOrders({
          limit: 50,
          search: orderSearchQuery.trim() || undefined,
        });
        if (!isCancelled) {
          setSalesOrders(res.data || []);
        }
      } catch (err: unknown) {
        console.warn("Failed to fetch sales orders:", err);
      } finally {
        if (!isCancelled) setLoadingOrders(false);
      }
    };

    loadOrders();
    return () => {
      isCancelled = true;
    };
  }, [orderSearchQuery]);

  return (
    <AppShell
      title="Sales"
      subtitle="Quote-to-cash pipeline"
      actions={
        <Button size="sm" asChild>
          <Link to="/sales/new">
            <Plus className="h-4 w-4 mr-1" />
            New Sales Order
          </Link>
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="MTD Sales"
          value="₹1.24 Cr"
          hint="486 orders"
          icon={IndianRupee}
          tone="primary"
        />
        <StatCard
          label="Open Orders"
          value="42"
          hint="₹36.8L pending"
          icon={ShoppingBag}
          tone="info"
        />
        <StatCard label="Win Rate" value="24.8%" hint="+3.2% MoM" icon={Percent} tone="success" />
        <StatCard
          label="Avg. Cycle"
          value="12 days"
          hint="-2 days"
          icon={TrendingUp}
          tone="warning"
        />
      </div>

      <Card className="mt-4 border-border/70 shadow-[var(--shadow-elegant)]">
        <CardHeader className="pb-2">
          <CardTitle>Sales Trend — Last 30 days</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="d"
                  stroke="var(--muted-foreground)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="var(--muted-foreground)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="v"
                  stroke="var(--chart-1)"
                  fill="url(#s)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="mt-4">
        <Tabs defaultValue="quotes">
          <TabsList>
            <TabsTrigger value="quotes">Quotations</TabsTrigger>
            <TabsTrigger value="orders">Sales Orders</TabsTrigger>
            <TabsTrigger value="invoices">Invoices</TabsTrigger>
            <TabsTrigger value="approvals">Approvals</TabsTrigger>
          </TabsList>
          <TabsContent value="quotes" className="mt-3 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search quotations…"
                className="pl-9 h-10 bg-background"
              />
            </div>
            <DataTable
              hideCheckbox={true}
              showSlNo={true}
              rows={quotations}
              columns={[
                {
                  key: "id",
                  header: "Quote #",
                  cell: (r) => <span className="font-mono text-primary">{r.id}</span>,
                },
                { key: "customer", header: "Customer", cell: (r) => r.customer },
                { key: "date", header: "Date", cell: (r) => r.date },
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
                  cell: (r) => <StatusBadge tone={statusTone(r.status)}>{r.status}</StatusBadge>,
                },
              ]}
            />
          </TabsContent>
          <TabsContent value="orders" className="mt-3 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={orderSearchQuery}
                onChange={(e) => setOrderSearchQuery(e.target.value)}
                placeholder="Search sales orders by code or customer…"
                className="pl-9 h-10 bg-background"
              />
            </div>
            {loadingOrders ? (
              <div className="p-12 text-center text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto mb-2" />
                <span className="text-xs">Loading live sales orders from backend...</span>
              </div>
            ) : salesOrders.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground text-xs italic border rounded-xl bg-card">
                No sales orders found matching current criteria.
              </div>
            ) : (
              <DataTable
                hideCheckbox={true}
                showSlNo={true}
                rows={salesOrders}
                columns={[
                  {
                    key: "code",
                    header: "Order #",
                    cell: (r) => <span className="font-mono font-bold text-primary">{r.code || r.id}</span>,
                  },
                  {
                    key: "customerName",
                    header: "Customer",
                    cell: (r) => (
                      <div>
                        <div className="font-semibold text-foreground">{r.customerName}</div>
                        {r.customerPhone && (
                          <div className="text-[11px] font-mono text-muted-foreground">{r.customerPhone}</div>
                        )}
                      </div>
                    ),
                  },
                  {
                    key: "orderDate",
                    header: "Order Date",
                    cell: (r) => (
                      <span className="tabular-nums text-xs">
                        {r.orderDate ? formatDisplayDate(r.orderDate * 1000) : "—"}
                      </span>
                    ),
                  },
                  {
                    key: "itemsCount",
                    header: "Items",
                    align: "right",
                    cell: (r) => <span className="text-xs font-mono font-medium">{r.itemsCount}</span>,
                  },
                  {
                    key: "grandTotal",
                    header: "Grand Total",
                    align: "right",
                    cell: (r) => (
                      <span className="font-bold text-foreground">₹{r.grandTotal.toLocaleString("en-IN")}</span>
                    ),
                  },
                  {
                    key: "amountPaid",
                    header: "Paid",
                    align: "right",
                    cell: (r) => (
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        ₹{r.amountPaid.toLocaleString("en-IN")}
                      </span>
                    ),
                  },
                  {
                    key: "status",
                    header: "Status",
                    cell: (r) => (
                      <StatusBadge tone={r.status === "Completed" ? "success" : "info"}>
                        {r.status}
                      </StatusBadge>
                    ),
                  },
                ]}
              />
            )}
          </TabsContent>
          <TabsContent value="invoices" className="mt-3 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search invoices…"
                className="pl-9 h-10 bg-background"
              />
            </div>
            <DataTable
              hideCheckbox={true}
              showSlNo={true}
              rows={invoices}
              columns={[
                {
                  key: "id",
                  header: "Invoice #",
                  cell: (r) => <span className="font-mono text-primary">{r.id}</span>,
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
                { key: "due", header: "Due Date", cell: (r) => r.due },
                {
                  key: "status",
                  header: "Status",
                  cell: (r) => <StatusBadge tone={statusTone(r.status)}>{r.status}</StatusBadge>,
                },
              ]}
            />
          </TabsContent>
          <TabsContent value="approvals" className="mt-3">
            <Card className="border-border/70">
              <CardContent className="p-6 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                  >
                    <div>
                      <div className="font-medium">Discount &gt; 15% on QT-550{i}</div>
                      <div className="text-xs text-muted-foreground">
                        Requested by Priya N. · 2 hrs ago · ₹{120 + i * 50}K
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        Reject
                      </Button>
                      <Button size="sm">Approve</Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
