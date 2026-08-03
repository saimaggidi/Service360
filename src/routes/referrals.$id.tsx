import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { StatusBadge, StatCard, type StatusTone } from "@/components/data-primitives";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Gift,
  Users,
  IndianRupee,
  TrendingUp,
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Trophy,
  Calendar,
  Wallet,
  CheckCircle2,
  AlertCircle,
  FileText
} from "lucide-react";
import { partnersData, referralsData, payoutsData, type Referral } from "./referrals";

export const Route = createFileRoute("/referrals/$id")({
  loader: ({ params }) => {
    return { partnerId: params.id };
  },
  component: PartnerProfilePage,
});

const tierTone: Record<string, StatusTone> = {
  Platinum: "primary", Gold: "warning", Silver: "info", Bronze: "muted",
};

const statusTone: Record<string, StatusTone> = {
  New: "info", Contacted: "warning", Converted: "success", Rejected: "destructive",
  Paid: "success", Pending: "warning", Processing: "info",
};

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function PartnerProfilePage() {
  const { partnerId } = Route.useLoaderData();

  // Find partner details either from partner ID (e.g. PRT-01) or from referral ID (e.g. REF-3101)
  const partner = useMemo(() => {
    let found = partnersData.find(p => p.id === partnerId);
    if (!found) {
      // Check if it's a referral code lookup
      const ref = referralsData.find(r => r.id === partnerId);
      if (ref) {
        found = partnersData.find(p => p.name === ref.referrer);
      }
    }
    // Fallback to Acme Manufacturing if not found
    return found || partnersData[0];
  }, [partnerId]);

  // Filter referrals made by this partner
  const partnerReferrals = useMemo(() => {
    return referralsData.filter(r => r.referrer === partner.name);
  }, [partner]);

  // Filter payouts for this partner
  const partnerPayouts = useMemo(() => {
    return payoutsData.filter(p => p.partner === partner.name);
  }, [partner]);

  // Calculations
  const conversionRate = partner.refs ? Math.round((partner.converted / partner.refs) * 100) : 0;

  return (
    <AppShell
      title="Referrer Profile"
      subtitle={`${partner.name} — Loyalty & Rewards Ledger`}
      actions={
        <Button variant="outline" asChild>
          <Link to="/referrals">
            <ArrowLeft className="h-4 w-4" />
            Back to referrals
          </Link>
        </Button>
      }
    >
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header Hero Card */}
        <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card overflow-hidden">
          <div className="bg-gradient-to-r from-primary/5 via-primary/10 to-transparent p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 border-2 border-primary/20 shadow-md">
                  <AvatarFallback className="bg-primary/10 text-primary text-xl font-bold">
                    {partner.name.split(" ").map(w => w[0]).slice(0, 2).join("")}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">{partner.name}</h1>
                    <StatusBadge tone={tierTone[partner.tier]}>{partner.tier} Tier</StatusBadge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Partner ID: <span className="font-semibold text-foreground">{partner.id}</span> · Type: <span className="font-semibold text-foreground">{partner.type}</span>
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button className="gap-1.5 shrink-0">
                  <Trophy className="h-4 w-4" />
                  Issue Reward
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Stats Section */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Referrals" value={String(partner.refs)} hint="Referrals submitted" icon={Gift} tone="primary" />
          <StatCard label="Conversions" value={String(partner.converted)} hint="Deals closed successfully" icon={CheckCircle2} tone="success" />
          <StatCard label="Conversion Rate" value={`${conversionRate}%`} hint="Referral-to-deal ratio" icon={TrendingUp} tone="info" />
          <StatCard label="Total Commissions" value={inr(partner.earned)} hint="Lifetime rewards accrued" icon={IndianRupee} tone="warning" />
        </div>

        {/* Profile Tabs */}
        <Tabs defaultValue="leads">
          <div className="border-b">
            <TabsList className="bg-transparent h-12 p-0 gap-6">
              <TabsTrigger value="leads" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-1 h-full shadow-none font-semibold">
                Referred Leads
              </TabsTrigger>
              <TabsTrigger value="payouts" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-1 h-full shadow-none font-semibold">
                Payout Ledger
              </TabsTrigger>
              <TabsTrigger value="details" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-1 h-full shadow-none font-semibold">
                Advocate Details
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="leads" className="mt-6">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
              <CardHeader className="border-b bg-muted/20 py-4 px-6">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  Referral Conversions Log
                </CardTitle>
                <CardDescription>Track the deal progression of all leads referred by this partner.</CardDescription>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                      <th className="px-6 py-3">Lead / Company</th>
                      <th className="px-6 py-3">Product Interest</th>
                      <th className="px-6 py-3">Referral Date</th>
                      <th className="px-6 py-3 text-right">Deal Value</th>
                      <th className="px-6 py-3 text-right">Reward Payable</th>
                      <th className="px-6 py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {partnerReferrals.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-10 text-center text-muted-foreground">
                          No referrals recorded for this advocate partner.
                        </td>
                      </tr>
                    ) : (
                      partnerReferrals.map((r) => (
                        <tr key={r.id} className="border-b last:border-0 hover:bg-muted/10 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-semibold text-foreground">{r.lead}</div>
                            <div className="text-xs text-muted-foreground font-mono">{r.phone} · {r.city}</div>
                          </td>
                          <td className="px-6 py-4 text-muted-foreground font-medium">{r.product}</td>
                          <td className="px-6 py-4 font-mono text-xs">{r.date}</td>
                          <td className="px-6 py-4 text-right font-mono font-semibold">{inr(r.value)}</td>
                          <td className="px-6 py-4 text-right font-mono font-semibold text-emerald-600">
                            {r.reward ? inr(r.reward) : "—"}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <StatusBadge tone={statusTone[r.status]}>{r.status}</StatusBadge>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="payouts" className="mt-6">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
              <CardHeader className="border-b bg-muted/20 py-4 px-6">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Wallet className="h-5 w-5 text-primary" />
                  Commission Settlement Ledger
                </CardTitle>
                <CardDescription>Historical payout tracking and reward disbursement details.</CardDescription>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                      <th className="px-6 py-3">Payout ID</th>
                      <th className="px-6 py-3">Period</th>
                      <th className="px-6 py-3">Payment Mode</th>
                      <th className="px-6 py-3 text-right">Settled Amount</th>
                      <th className="px-6 py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {partnerPayouts.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-10 text-center text-muted-foreground">
                          No payout distributions settled for this partner yet.
                        </td>
                      </tr>
                    ) : (
                      partnerPayouts.map((p) => (
                        <tr key={p.id} className="border-b last:border-0 hover:bg-muted/10 transition-colors">
                          <td className="px-6 py-4 font-mono font-semibold text-primary">{p.id}</td>
                          <td className="px-6 py-4 text-muted-foreground font-medium">{p.period}</td>
                          <td className="px-6 py-4 text-muted-foreground">{p.mode}</td>
                          <td className="px-6 py-4 text-right font-mono font-bold text-foreground">{inr(p.amount)}</td>
                          <td className="px-6 py-4 text-center">
                            <StatusBadge tone={statusTone[p.status]}>{p.status}</StatusBadge>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="details" className="mt-6">
            <div className="grid gap-6 md:grid-cols-3">
              {/* Partner Profile Details */}
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] md:col-span-2">
                <CardHeader className="border-b py-4 px-6 bg-muted/20">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    Advocate Credentials & Contact Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2 text-sm">
                    <div className="flex items-start gap-3">
                      <Phone className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <div>
                        <div className="text-xs uppercase font-bold text-muted-foreground tracking-wider">Mobile Number</div>
                        <div className="font-semibold mt-0.5">+91 98450 12345</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Mail className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <div>
                        <div className="text-xs uppercase font-bold text-muted-foreground tracking-wider">Email Address</div>
                        <div className="font-semibold mt-0.5">contact@partner.service360.in</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 border-t sm:border-t-0 pt-3 sm:pt-0">
                      <Calendar className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <div>
                        <div className="text-xs uppercase font-bold text-muted-foreground tracking-wider">Registered Since</div>
                        <div className="font-semibold mt-0.5">24 March, 2025</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 border-t sm:border-t-0 pt-3 sm:pt-0">
                      <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <div>
                        <div className="text-xs uppercase font-bold text-muted-foreground tracking-wider">Location Branch</div>
                        <div className="font-semibold mt-0.5">Main Branch Office</div>
                      </div>
                    </div>
                  </div>
                  <div className="border-t pt-4 space-y-2 text-sm">
                    <div className="text-xs uppercase font-bold text-muted-foreground tracking-wider">Advocate Address Details</div>
                    <p className="text-muted-foreground leading-relaxed">
                      123 Business Boulevard, Sector 4, Hyderabad, 500033
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Administrative Compliance Checklist */}
              <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                <CardHeader className="border-b py-4 px-6 bg-muted/20">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <AlertCircle className="h-4.5 w-4.5 text-primary" />
                    Admin Verification Notes
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b pb-2">
                      <span className="font-medium text-muted-foreground">PAN KYC verified</span>
                      <StatusBadge tone="success">Passed</StatusBadge>
                    </div>
                    <div className="flex items-center justify-between border-b pb-2">
                      <span className="font-medium text-muted-foreground">Bank ledger link</span>
                      <StatusBadge tone="success">Linked</StatusBadge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-muted-foreground">Commission rate</span>
                      <span className="font-bold text-foreground">5.0% flat</span>
                    </div>
                  </div>
                  <div className="border-t pt-4">
                    <label className="text-xs font-bold text-muted-foreground block mb-1">Administrative Notes</label>
                    <p className="text-xs text-muted-foreground leading-relaxed italic">
                      Highly responsive promoter with a wide network of local residential societies. Consistent performance month-over-month.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
