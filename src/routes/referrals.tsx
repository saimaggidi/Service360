import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  DataTable, StatCard, StatusBadge, AddDrawer, Field, type Column, type StatusTone,
} from "@/components/data-primitives";
import { Gift, Users, IndianRupee, TrendingUp, Plus, Trophy, Search } from "lucide-react";

export const Route = createFileRoute("/referrals")({
  head: () => ({
    meta: [
      { title: "Referral Program — Service360" },
      { name: "description", content: "Track referral partners, referred leads, conversions and reward payouts across the Sales & Service network." },
      { property: "og:title", content: "Referral Program — Service360" },
      { property: "og:description", content: "Track referral partners, referred leads, conversions and reward payouts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReferralPage,
});

export type Referral = {
  id: string;
  referrer: string;
  referrerType: string;
  lead: string;
  phone: string;
  city: string;
  product: string;
  date: string;
  value: number;
  reward: number;
  status: "New" | "Contacted" | "Converted" | "Rejected";
};

export const referralsData: Referral[] = [
  { id: "REF-3101", referrer: "Acme Manufacturing", referrerType: "Customer", lead: "Techno Systems Pvt Ltd", phone: "+91 98450 12345", city: "Bengaluru", product: "HVAC — CoolBreeze 2T", date: "2026-07-28", value: 145000, reward: 7250, status: "Converted" },
  { id: "REF-3102", referrer: "Rahul Sharma", referrerType: "Technician", lead: "Aditya Constructions", phone: "+91 98765 43210", city: "Hyderabad", product: "Solar — SolarMax 5kW", date: "2026-07-27", value: 320000, reward: 16000, status: "Contacted" },
  { id: "REF-3103", referrer: "Green Valley Apts", referrerType: "Customer", lead: "Rainbow Kids School", phone: "+91 99887 65432", city: "Chennai", product: "Water — AquaPure X7", date: "2026-07-26", value: 78000, reward: 3900, status: "New" },
  { id: "REF-3104", referrer: "Deepak Traders", referrerType: "Partner", lead: "Elite Serviced Apts", phone: "+91 90080 11223", city: "Mumbai", product: "CCTV — GuardEye 4MP", date: "2026-07-24", value: 560000, reward: 28000, status: "Converted" },
  { id: "REF-3105", referrer: "Priya Nair", referrerType: "Technician", lead: "Cauvery Hospitals", phone: "+91 98450 99876", city: "Pune", product: "Medical — MediScan Pro", date: "2026-07-22", value: 890000, reward: 44500, status: "Contacted" },
  { id: "REF-3106", referrer: "Metro Residency", referrerType: "Customer", lead: "Bhavana Enterprises", phone: "+91 98765 11122", city: "Kochi", product: "UPS — PowerSafe 5KVA", date: "2026-07-20", value: 68000, reward: 0, status: "Rejected" },
];

export const partnersData = [
  { id: "PRT-01", name: "Acme Manufacturing", type: "Customer", refs: 14, converted: 9, earned: 68500, tier: "Gold" },
  { id: "PRT-02", name: "Deepak Traders", type: "Partner", refs: 11, converted: 8, earned: 92400, tier: "Platinum" },
  { id: "PRT-03", name: "Rahul Sharma", type: "Technician", refs: 9, converted: 5, earned: 31200, tier: "Silver" },
  { id: "PRT-04", name: "Priya Nair", type: "Technician", refs: 7, converted: 4, earned: 24800, tier: "Silver" },
  { id: "PRT-05", name: "Green Valley Apts", type: "Customer", refs: 5, converted: 2, earned: 9600, tier: "Bronze" },
];

export const payoutsData = [
  { id: "PAY-901", partner: "Deepak Traders", period: "Jul 2026", amount: 28000, mode: "Bank Transfer", status: "Paid" },
  { id: "PAY-902", partner: "Acme Manufacturing", period: "Jul 2026", amount: 7250, mode: "Credit Note", status: "Paid" },
  { id: "PAY-903", partner: "Priya Nair", period: "Jul 2026", amount: 44500, mode: "Payroll", status: "Pending" },
  { id: "PAY-904", partner: "Rahul Sharma", period: "Jun 2026", amount: 16000, mode: "UPI", status: "Processing" },
];

const statusTone: Record<Referral["status"], StatusTone> = {
  New: "info", Contacted: "warning", Converted: "success", Rejected: "destructive",
};
const tierTone: Record<string, StatusTone> = {
  Platinum: "primary", Gold: "warning", Silver: "info", Bronze: "muted",
};
const payoutTone: Record<string, StatusTone> = {
  Paid: "success", Pending: "warning", Processing: "info",
};

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function ReferralPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");

  const rows = referralsData.filter((r) => {
    const q = query.trim().toLowerCase();
    const okQ = !q || [r.referrer, r.lead, r.phone, r.city, r.id].some((v) => v.toLowerCase().includes(q));
    const okS = status === "all" || r.status === status;
    return okQ && okS;
  });

  const columns: Column<Referral>[] = [
    {
      key: "referrer", header: "Referred By", sortable: true,
      cell: (r) => (
        <div className="flex items-center gap-2.5">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary/10 text-primary text-[11px] font-semibold">
              {r.referrer.split(" ").map((w) => w[0]).slice(0, 2).join("")}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="font-medium truncate">{r.referrer}</div>
            <div className="text-xs text-muted-foreground">{r.referrerType}</div>
          </div>
        </div>
      ),
    },
    {
      key: "lead", header: "Referred Lead",
      cell: (r) => (
        <div className="min-w-0">
          <div className="font-medium truncate">{r.lead}</div>
          <div className="text-xs text-muted-foreground">{r.phone} · {r.city}</div>
        </div>
      ),
    },
    { key: "product", header: "Product Interest", cell: (r) => <span className="text-muted-foreground">{r.product}</span> },
    { key: "date", header: "Referred On", cell: (r) => r.date },
    { key: "value", header: "Deal Value", align: "right", sortable: true, cell: (r) => inr(r.value) },
    { key: "reward", header: "Reward", align: "right", cell: (r) => (r.reward ? <span className="font-medium text-success">{inr(r.reward)}</span> : <span className="text-muted-foreground">—</span>) },
    { key: "status", header: "Status", cell: (r) => <StatusBadge tone={statusTone[r.status]}>{r.status}</StatusBadge> },
    {
      key: "action", header: "", align: "right",
      cell: (r) => (
        <Button variant="outline" size="sm" asChild>
          <Link to="/referrals/$id" params={{ id: r.id }}>
            View
          </Link>
        </Button>
      ),
    },
  ];

  const totalRewards = referralsData.reduce((s, r) => s + r.reward, 0);
  const converted = referralsData.filter((r) => r.status === "Converted").length;

  return (
    <AppShell
      title="Referral Program"
      subtitle="Partner referrals, conversions & reward payouts"
      actions={
        <AddDrawer
          title="Add Referral"
          description="Log a new referral from a customer, technician or channel partner."
          submitLabel="Save Referral"
          trigger={<Button><Plus className="h-4 w-4" />Add Referral</Button>}
        >
          <Field label="Referred By" required>
            <Input placeholder="Customer / Technician / Partner name" />
          </Field>
          <Field label="Referrer Type" required>
            <Select defaultValue="Customer">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Customer">Customer</SelectItem>
                <SelectItem value="Technician">Technician</SelectItem>
                <SelectItem value="Partner">Channel Partner</SelectItem>
                <SelectItem value="Employee">Employee</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Referred Lead Name" required><Input placeholder="Company / person name" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone" required><Input placeholder="+91 " /></Field>
            <Field label="City"><Input placeholder="City" /></Field>
          </div>
          <Field label="Product Interest"><Input placeholder="e.g. HVAC — CoolBreeze 2T" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Expected Deal Value"><Input placeholder="0" inputMode="numeric" /></Field>
            <Field label="Reward %"><Input placeholder="5" inputMode="numeric" /></Field>
          </div>
          <Field label="Notes"><Input placeholder="Context about the referral" /></Field>
        </AddDrawer>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total Referrals" value={String(referralsData.length)} hint="This quarter" icon={Gift} tone="primary" />
          <StatCard label="Active Partners" value={String(partnersData.length)} hint="Customers, techs & partners" icon={Users} tone="info" />
          <StatCard label="Converted" value={`${converted}`} hint={`${Math.round((converted / referralsData.length) * 100)}% conversion`} icon={TrendingUp} tone="success" />
          <StatCard label="Rewards Payable" value={inr(totalRewards)} hint="Across all approved referrals" icon={IndianRupee} tone="warning" />
        </div>

        <Tabs defaultValue="referrals">
          <TabsList>
            <TabsTrigger value="referrals">Referrals</TabsTrigger>
            <TabsTrigger value="partners">Top Referrers</TabsTrigger>
            <TabsTrigger value="payouts">Reward Payouts</TabsTrigger>
          </TabsList>

          <TabsContent value="referrals" className="mt-4 space-y-4">
            <div className="rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative w-full lg:max-w-xs shrink-0">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search referrer, lead, phone or city…"
                    className="h-10 rounded-full border-border/70 pl-9"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger className="h-10 w-full sm:w-44 bg-background">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="New">New</SelectItem>
                      <SelectItem value="Contacted">Contacted</SelectItem>
                      <SelectItem value="Converted">Converted</SelectItem>
                      <SelectItem value="Rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DataTable columns={columns} rows={rows} empty="No referrals match your filters" hideCheckbox={true} showSlNo={true} />
          </TabsContent>

          <TabsContent value="partners" className="mt-4">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {partnersData.map((p, i) => (
                <Card key={p.id} className="border-border/70 shadow-[var(--shadow-elegant)]">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="relative">
                        <Avatar className="h-11 w-11">
                          <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                            {p.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                          </AvatarFallback>
                        </Avatar>
                        {i < 3 && (
                          <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-amber-500 text-[10px] font-bold text-white">
                            {i + 1}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <div className="truncate font-semibold">{p.name}</div>
                          <StatusBadge tone={tierTone[p.tier]}>{p.tier}</StatusBadge>
                        </div>
                        <div className="text-xs text-muted-foreground">{p.type} · {p.id}</div>
                      </div>
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                      {[
                        { l: "Referrals", v: String(p.refs) },
                        { l: "Converted", v: String(p.converted) },
                        { l: "Earned", v: inr(p.earned) },
                      ].map((m) => (
                        <div key={m.l} className="rounded-md border bg-muted/30 p-2">
                          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{m.l}</div>
                          <div className="mt-0.5 truncate text-sm font-semibold">{m.v}</div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1" asChild>
                        <Link to="/referrals/$id" params={{ id: p.id }}>
                          View
                        </Link>
                      </Button>
                      <Button size="sm" className="flex-1"><Trophy className="h-4 w-4" />Reward</Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="payouts" className="mt-4">
            <DataTable
              rows={payoutsData}
              columns={[
                { key: "id", header: "Payout ID", cell: (p) => <span className="font-medium">{p.id}</span> },
                { key: "partner", header: "Partner", cell: (p) => p.partner },
                { key: "period", header: "Period", cell: (p) => p.period },
                { key: "mode", header: "Mode", cell: (p) => <span className="text-muted-foreground">{p.mode}</span> },
                { key: "amount", header: "Amount", align: "right", cell: (p) => inr(p.amount) },
                { key: "status", header: "Status", cell: (p) => <StatusBadge tone={payoutTone[p.status]}>{p.status}</StatusBadge> },
              ]}
              hideCheckbox={true}
              showSlNo={true}
            />
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
