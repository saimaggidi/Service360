import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { StatusBadge, StatCard, type StatusTone } from "@/components/data-primitives";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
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
  FileText,
  Eye,
  Download
} from "lucide-react";
import { partnersData, referralsData, payoutsData, type Referral } from "./referrals";

export const Route = createFileRoute("/referrals_/$id")({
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

const inr = (n: number | undefined | null) => {
  if (n === undefined || n === null || isNaN(Number(n))) return "₹0";
  return `₹${Number(n).toLocaleString("en-IN")}`;
};

function PartnerProfilePage() {
  const params = Route.useParams();
  const partnerId = params.id;

  // Initialize with static layout default references (safely loaded during SSR)
  const [partners, setPartners] = useState<any[]>(partnersData);
  const [referrals, setReferrals] = useState<any[]>(() => {
    const defaultRefs = [...referralsData];
    const hasAcmeUndeclared = defaultRefs.some(r => r.referrer === "Acme Manufacturing" && r.reward === 0 && r.status === "Converted");
    if (!hasAcmeUndeclared) {
      defaultRefs.push({
        id: "REF-3199",
        referrer: "Acme Manufacturing",
        referrerType: "Customer",
        lead: "GigaCorp Industries",
        phone: "+91 99000 88888",
        city: "Bengaluru",
        product: "Custom Industrial RO Plant (Custom Specs)",
        date: "2026-08-05",
        value: 450000,
        reward: 0,
        status: "Converted"
      });
      defaultRefs.push({
        id: "REF-3198",
        referrer: "Deepak Traders",
        referrerType: "Partner",
        lead: "Novotel Suites",
        phone: "+91 91111 22222",
        city: "Mumbai",
        product: "Commercial Softener - High Output",
        date: "2026-08-06",
        value: 280000,
        reward: 0,
        status: "Converted"
      });
    }
    return defaultRefs;
  });
  const [payouts, setPayouts] = useState<any[]>(payoutsData);

  // Defer localStorage updates to post-mount useEffect to prevent hydration mismatch crashes
  useEffect(() => {
    try {
      const saved = localStorage.getItem("partners_list");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPartners(parsed);
        }
      }
    } catch (e) {
      console.error(e);
    }

    try {
      const saved = localStorage.getItem("referrals_list");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const combined = [...parsed];
          const hasREF3199 = combined.some(r => r.id === "REF-3199");
          if (!hasREF3199) {
            combined.push({
              id: "REF-3199",
              referrer: "Acme Manufacturing",
              referrerType: "Customer",
              lead: "GigaCorp Industries",
              phone: "+91 99000 88888",
              city: "Bengaluru",
              product: "Custom Industrial RO Plant (Custom Specs)",
              date: "2026-08-05",
              value: 450000,
              reward: 0,
              status: "Converted"
            });
          }
          const hasREF3198 = combined.some(r => r.id === "REF-3198");
          if (!hasREF3198) {
            combined.push({
              id: "REF-3198",
              referrer: "Deepak Traders",
              referrerType: "Partner",
              lead: "Novotel Suites",
              phone: "+91 91111 22222",
              city: "Mumbai",
              product: "Commercial Softener - High Output",
              date: "2026-08-06",
              value: 280000,
              reward: 0,
              status: "Converted"
            });
          }
          setReferrals(combined);
        }
      }
    } catch (e) {
      console.error(e);
    }

    try {
      const saved = localStorage.getItem("payouts_list");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPayouts(parsed);
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Dialog & Form States
  const [isSettlementOpen, setIsSettlementOpen] = useState(false);
  const [settlementAmount, setSettlementAmount] = useState("");
  const [settlementMode, setSettlementMode] = useState("UPI");
  const [selectedPayoutInvoice, setSelectedPayoutInvoice] = useState<any | null>(null);

  const [selectedUndeclaredRefId, setSelectedUndeclaredRefId] = useState("");
  const [declaredRate, setDeclaredRate] = useState("5");
  const [declaredFixedReward, setDeclaredFixedReward] = useState("");
  const [isCustomRewardMode, setIsCustomRewardMode] = useState(false);

  // Find partner details either from partner ID (e.g. PRT-01) or from referral ID (e.g. REF-3101)
  const partner = useMemo(() => {
    let found = partners.find(p => p.id === partnerId);
    if (!found) {
      const ref = referrals.find(r => r.id === partnerId);
      if (ref) {
        found = partners.find(p => p.name === ref.referrer);
      }
    }
    return found || partners[0] || partnersData[0];
  }, [partnerId, partners, referrals]);

  // Filter referrals made by this partner
  const partnerReferrals = useMemo(() => {
    return referrals.filter(r => r.referrer === partner.name);
  }, [partner, referrals]);

  // Filter payouts for this partner
  const partnerPayouts = useMemo(() => {
    return payouts.filter(p => p.partner === partner.name);
  }, [partner, payouts]);

  // Wallet Calculations
  const totalEarned = useMemo(() => {
    return partnerReferrals.filter(r => r.status === "Converted").reduce((sum, r) => sum + (r.reward || 0), 0);
  }, [partnerReferrals]);

  const totalSettled = useMemo(() => {
    return partnerPayouts.filter(p => p.status === "Paid" || p.status === "Processing").reduce((sum, p) => sum + p.amount, 0);
  }, [partnerPayouts]);

  const unsettledBalance = Math.max(0, totalEarned - totalSettled);
  const conversionRate = partnerReferrals.length ? Math.round((partnerReferrals.filter(r => r.status === "Converted").length / partnerReferrals.length) * 100) : 0;

  // Process Settlement Payout
  const handleProcessSettlement = () => {
    const amt = parseFloat(settlementAmount);
    if (isNaN(amt) || amt <= 0) {
      toast.error("Please enter a valid payout amount");
      return;
    }
    if (amt > unsettledBalance) {
      toast.error("Payout amount exceeds the available unsettled balance");
      return;
    }

    const newPayout = {
      id: `PAY-${Math.floor(900 + Math.random() * 100)}`,
      partner: partner.name,
      period: new Date().toLocaleString("en-US", { month: "short", year: "numeric" }),
      amount: amt,
      mode: settlementMode,
      status: "Paid" as const
    };

    const updatedPayouts = [newPayout, ...payouts];
    setPayouts(updatedPayouts);
    localStorage.setItem("payouts_list", JSON.stringify(updatedPayouts));

    // Update partner record life-time settlement metrics
    const updatedPartners = partners.map(p => {
      if (p.name !== partner.name) return p;
      return { ...p, earned: totalEarned };
    });
    setPartners(updatedPartners);
    localStorage.setItem("partners_list", JSON.stringify(updatedPartners));

    toast.success(`Disbursed payout of ${inr(amt)} to ${partner.name} successfully!`);
    setIsSettlementOpen(false);
  };

  // Declare custom commissions for custom product orders
  const handleDeclareCommission = () => {
    if (!selectedUndeclaredRefId) {
      toast.error("Please select a converted deal first");
      return;
    }
    const ref = referrals.find(r => r.id === selectedUndeclaredRefId);
    if (!ref) return;

    let reward = 0;
    if (!isCustomRewardMode) {
      const pct = parseFloat(declaredRate) || 5;
      reward = Math.round(ref.value * (pct / 100));
    } else {
      reward = parseFloat(declaredFixedReward) || 5000;
    }

    const updatedReferrals = referrals.map(r => {
      if (r.id !== selectedUndeclaredRefId) return r;
      return { ...r, reward };
    });

    setReferrals(updatedReferrals);
    localStorage.setItem("referrals_list", JSON.stringify(updatedReferrals));

    // Also update partners earned amount in state
    const updatedPartners = partners.map(p => {
      if (p.name !== partner.name) return p;
      return { ...p, earned: p.earned + reward };
    });
    setPartners(updatedPartners);
    localStorage.setItem("partners_list", JSON.stringify(updatedPartners));

    toast.success(`Commission of ${inr(reward)} approved for deal ${selectedUndeclaredRefId}!`);
    setSelectedUndeclaredRefId("");
    setDeclaredRate("5");
    setDeclaredFixedReward("");
  };

  return (
    <AppShell
      title="Referrer Profile"
      subtitle={`${partner.name} — Loyalty & Rewards Ledger`}
      actions={
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/referrals">
              <ArrowLeft className="h-4 w-4" />
              Back to referrals
            </Link>
          </Button>
        </div>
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
                    {(partner.name || "").split(" ").filter(Boolean).map((w: string) => w[0]).slice(0, 2).join("").toUpperCase()}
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
                <Button 
                  onClick={() => {
                    setSettlementAmount(String(unsettledBalance));
                    setIsSettlementOpen(true);
                  }}
                  disabled={unsettledBalance <= 0}
                  className="gap-1.5 shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  <Wallet className="h-4 w-4" />
                  Process Payout (Settle)
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Stats Section */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Referrals" value={String(partnerReferrals.length)} hint="Referrals submitted" icon={Gift} tone="primary" />
          <StatCard label="Conversions" value={String(partnerReferrals.filter(r => r.status === "Converted").length)} hint="Deals closed successfully" icon={CheckCircle2} tone="success" />
          <StatCard label="Conversion Rate" value={`${conversionRate}%`} hint="Referral-to-deal ratio" icon={TrendingUp} tone="info" />
          <StatCard label="Unsettled Wallet Balance" value={inr(unsettledBalance)} hint="Pending payout disbursement" icon={Wallet} tone="warning" />
        </div>

        {/* Warning Banner for Undeclared Commissions */}
        {partnerReferrals.some(r => r.status === "Converted" && r.reward === 0) && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3 text-xs leading-relaxed text-amber-800">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block text-amber-900 mb-0.5">Undeclared Commissions Awaiting Review:</span>
              There are referred conversions without a declared commission payout value. Select them in the review form below to set custom rates or fixed fees.
            </div>
          </div>
        )}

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
            <div className="space-y-6">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
                <CardHeader className="border-b bg-muted/20 py-4 px-6">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" />
                    Referral Conversions Log & Billing Dues
                  </CardTitle>
                  <CardDescription>Track the deal progression, customer billing dues, and reward statuses of all referred accounts.</CardDescription>
                </CardHeader>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                        <th className="px-6 py-3">Lead / Company</th>
                        <th className="px-6 py-3">Product Interest</th>
                        <th className="px-6 py-3 font-mono text-xs">Referral Date</th>
                        <th className="px-6 py-3 text-right">Deal Value</th>
                        <th className="px-6 py-3 text-center">Customer Invoice Status</th>
                        <th className="px-6 py-3 text-right">Reward Status</th>
                        <th className="px-6 py-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {partnerReferrals.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-10 text-center text-muted-foreground">
                            No referrals recorded for this advocate partner.
                          </td>
                        </tr>
                      ) : (
                        partnerReferrals.map((r) => {
                          // Simulate customer invoice payment status based on referral attributes
                          let invoiceBadge = <span className="text-muted-foreground font-medium">—</span>;
                          if (r.status === "Converted") {
                            if (r.id === "REF-3199" || r.id === "REF-3102") {
                              invoiceBadge = (
                                <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-700 font-bold hover:bg-amber-50">
                                  Due ₹85,000 (Partial Paid)
                                </Badge>
                              );
                            } else {
                              invoiceBadge = (
                                <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 font-bold hover:bg-emerald-50">
                                  Settled (Fully Paid)
                                </Badge>
                              );
                            }
                          }

                          return (
                            <tr key={r.id} className="border-b last:border-0 hover:bg-muted/10 transition-colors">
                              <td className="px-6 py-4">
                                <div className="font-semibold text-foreground">{r.lead}</div>
                                <div className="text-xs text-muted-foreground font-mono">{r.phone} · {r.city}</div>
                              </td>
                              <td className="px-6 py-4 text-muted-foreground font-medium">{r.product}</td>
                              <td className="px-6 py-4 font-mono text-xs">{r.date}</td>
                              <td className="px-6 py-4 text-right font-mono font-semibold">{inr(r.value)}</td>
                              <td className="px-6 py-4 text-center">{invoiceBadge}</td>
                              <td className="px-6 py-4 text-right font-mono font-semibold">
                                {r.status === "Converted" ? (
                                  r.reward === 0 ? (
                                    <Badge className="bg-amber-100/70 text-amber-800 hover:bg-amber-100/70 border-0 font-bold text-[10px]">
                                      Undeclared Review Pending
                                    </Badge>
                                  ) : (
                                    <span className="text-emerald-600 font-bold">{inr(r.reward)}</span>
                                  )
                                ) : (
                                  <span className="text-muted-foreground">—</span>
                                )}
                              </td>
                              <td className="px-6 py-4 text-center">
                                <StatusBadge tone={statusTone[r.status]}>{r.status}</StatusBadge>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Undeclared Commissions Review Card */}
              {partnerReferrals.some(r => r.status === "Converted" && r.reward === 0) && (
                <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
                  <CardHeader className="pb-3 border-b bg-muted/20">
                    <CardTitle className="text-sm font-bold text-foreground">Declare Commissions for Converted Deals</CardTitle>
                    <CardDescription>Select a referral deal, specify commission parameters, and authorize reward addition.</CardDescription>
                  </CardHeader>
                  <CardContent className="p-5">
                    <div className="grid gap-4 md:grid-cols-4 items-end text-xs">
                      <div className="space-y-1.5 md:col-span-2">
                        <label className="font-semibold text-foreground/70">Select Converted Deal</label>
                        <Select 
                          value={selectedUndeclaredRefId} 
                          onValueChange={setSelectedUndeclaredRefId}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue placeholder="Select Deal..." />
                          </SelectTrigger>
                          <SelectContent>
                            {partnerReferrals.filter(r => r.status === "Converted" && r.reward === 0).map(r => (
                              <SelectItem key={r.id} value={r.id}>
                                {r.id} · {r.lead} ({r.product} — {inr(r.value)})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-semibold text-foreground/70">Commission Mode</label>
                        <div className="flex gap-4 h-9 items-center border rounded-lg px-3 bg-background">
                          <label className="flex items-center gap-1 cursor-pointer font-medium text-foreground">
                            <input 
                              type="radio" 
                              name="rewardMode"
                              checked={!isCustomRewardMode} 
                              onChange={() => setIsCustomRewardMode(false)} 
                            /> Rate (%)
                          </label>
                          <label className="flex items-center gap-1 cursor-pointer font-medium text-foreground">
                            <input 
                              type="radio" 
                              name="rewardMode"
                              checked={isCustomRewardMode} 
                              onChange={() => setIsCustomRewardMode(true)} 
                            /> Fixed (₹)
                          </label>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        {!isCustomRewardMode ? (
                          <>
                            <label className="font-semibold text-foreground/70">Commission Rate (%)</label>
                            <Input 
                              type="number" 
                              placeholder="5" 
                              value={declaredRate} 
                              onChange={(e) => setDeclaredRate(e.target.value)} 
                              className="h-9 text-xs"
                            />
                          </>
                        ) : (
                          <>
                            <label className="font-semibold text-foreground/70">Fixed Reward Fee (₹)</label>
                            <Input 
                              type="number" 
                              placeholder="10000" 
                              value={declaredFixedReward} 
                              onChange={(e) => setDeclaredFixedReward(e.target.value)} 
                              className="h-9 text-xs"
                            />
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-end pt-4 border-t mt-4">
                      <Button
                        size="sm"
                        onClick={handleDeclareCommission}
                        className="bg-primary text-white hover:bg-primary/90 text-xs font-bold cursor-pointer gap-1.5"
                      >
                        <Trophy className="h-4 w-4" /> Declare & Approve Commission
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="payouts" className="mt-6">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
              <CardHeader className="border-b bg-muted/20 py-4 px-6">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Wallet className="h-5 w-5 text-primary" />
                  Commission Settlement Ledger & History
                </CardTitle>
                <CardDescription>Track payments settled, cash payouts, and active disbursements.</CardDescription>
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
                      <th className="px-6 py-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {partnerPayouts.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-10 text-center text-muted-foreground">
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
                          <td className="px-6 py-4 text-center">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedPayoutInvoice(p)}
                              className="h-7 text-xs font-bold cursor-pointer hover:bg-primary hover:text-white gap-1"
                            >
                              <Eye className="h-3 w-3" /> View
                            </Button>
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

        {/* Process Settlement Dialog */}
        <Dialog open={isSettlementOpen} onOpenChange={setIsSettlementOpen}>
          <DialogContent className="sm:max-w-md p-5 bg-card border-border">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-foreground">Process Payout Settlement</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Disburse reward balance to the referrer's account.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2 text-xs">
              <div className="p-3 bg-muted/20 border rounded-lg flex justify-between">
                <span className="text-muted-foreground font-medium">Unsettled Wallet Balance:</span>
                <span className="font-bold text-slate-800">{inr(unsettledBalance)}</span>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground/70">Payout Settlement Amount (₹)</label>
                <Input
                  type="number"
                  value={settlementAmount}
                  onChange={(e) => setSettlementAmount(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground/70">Payment Settlement Mode</label>
                <Select value={settlementMode} onValueChange={setSettlementMode}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Select Mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UPI">UPI Transfer</SelectItem>
                    <SelectItem value="Bank Transfer">Bank Wire Transfer</SelectItem>
                    <SelectItem value="Credit Note">Credit Note</SelectItem>
                    <SelectItem value="Cash">Cash Handover</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t mt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsSettlementOpen(false)}
                className="text-xs font-semibold hover:bg-muted cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleProcessSettlement}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer gap-1.5 animate-pulse"
              >
                <Wallet className="h-4 w-4" /> Authorize & Clear Settlement
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Payout Invoice Dialog */}
        <Dialog open={!!selectedPayoutInvoice} onOpenChange={(open) => !open && setSelectedPayoutInvoice(null)}>
          <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-card border-border">
            {selectedPayoutInvoice && (
              <div className="flex flex-col">
                <div className="p-4 border-b shrink-0 flex justify-between items-center bg-muted/20">
                  <div>
                    <DialogTitle className="text-sm font-bold text-foreground">
                      Payout Invoice Receipt
                    </DialogTitle>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      Transaction Receipt ID: {selectedPayoutInvoice.id}
                    </span>
                  </div>
                  <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-0 text-[10px]">
                    {selectedPayoutInvoice.status}
                  </Badge>
                </div>

                <div className="p-6 space-y-6 text-xs bg-muted/5 font-sans">
                  {/* Styled Receipt Statement */}
                  <div className="border rounded-lg bg-white p-4 space-y-4 shadow-xs relative overflow-hidden">
                    <div className="absolute right-3 top-3 border border-emerald-500/20 text-emerald-500/20 rounded font-black text-[9px] p-1 transform rotate-12 tracking-widest text-center">
                      PAID OUT
                    </div>

                    <div className="text-center border-b pb-3">
                      <h4 className="font-bold text-slate-800 tracking-wider">SERVICE360 COMMISSION DISBURSEMENT</h4>
                      <p className="text-[9px] text-slate-400">LOYALTY & INCENTIVE REWARDS STATEMENT</p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between border-b pb-1.5">
                        <span className="text-slate-400">REFERRER/PARTNER:</span>
                        <span className="font-bold text-slate-800">{selectedPayoutInvoice.partner}</span>
                      </div>
                      <div className="flex justify-between border-b pb-1.5">
                        <span className="text-slate-400">SETTLEMENT PERIOD:</span>
                        <span className="font-semibold text-slate-700">{selectedPayoutInvoice.period}</span>
                      </div>
                      <div className="flex justify-between border-b pb-1.5">
                        <span className="text-slate-400">DISBURSEMENT MODE:</span>
                        <span className="font-semibold text-slate-700">{selectedPayoutInvoice.mode}</span>
                      </div>
                      <div className="flex justify-between border-b pb-1.5">
                        <span className="text-slate-400">DISBURSED AMOUNT:</span>
                        <span className="font-mono font-bold text-emerald-600 text-sm">{inr(selectedPayoutInvoice.amount)}</span>
                      </div>
                      <div className="flex justify-between pt-1">
                        <span className="text-slate-400">TRANSACTION HASH:</span>
                        <span className="font-mono text-slate-500">TXN-360-PAY-{(selectedPayoutInvoice.id || "").split("-")[1] || selectedPayoutInvoice.id}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-center text-[10px] text-muted-foreground leading-relaxed italic">
                    "This receipt validates the electronic settlement process handled by the partner commission ledger. Verified under auth hash system standard protocols."
                  </p>
                </div>

                <div className="p-3 border-t shrink-0 flex justify-end gap-2 bg-muted/10">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedPayoutInvoice(null)}
                    className="text-xs font-bold cursor-pointer"
                  >
                    Close
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      toast.success(`Receipt for ${selectedPayoutInvoice.id} downloaded successfully!`);
                    }}
                    className="bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold cursor-pointer gap-1"
                  >
                    <Download className="h-3.5 w-3.5" /> Download PDF
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}
