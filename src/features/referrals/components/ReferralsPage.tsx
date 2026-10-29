import { Link, useNavigate } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  DataTable, StatCard, StatusBadge, AddDrawer, Field, type Column, type StatusTone,
} from "@/components/data-primitives";
import { Gift, Users, IndianRupee, TrendingUp, Plus, Trophy, Search, Eye, Download } from "lucide-react";
import { customers as mockCustomers, technicians as mockEmployees, products as mockProducts } from "@/lib/mock-data";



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
  { id: "REF-3101", referrer: "Acme Manufacturing", referrerType: "Customer", lead: "Techno Systems Pvt Ltd", phone: "+91 98450 12345", city: "Bengaluru", product: "HVAC â€” CoolBreeze 2T", date: "2026-07-28", value: 145000, reward: 7250, status: "Converted" },
  { id: "REF-3102", referrer: "Rahul Sharma", referrerType: "Technician", lead: "Aditya Constructions", phone: "+91 98765 43210", city: "Hyderabad", product: "Solar â€” SolarMax 5kW", date: "2026-07-27", value: 320000, reward: 16000, status: "Contacted" },
  { id: "REF-3103", referrer: "Green Valley Apts", referrerType: "Customer", lead: "Rainbow Kids School", phone: "+91 99887 65432", city: "Chennai", product: "Water â€” AquaPure X7", date: "2026-07-26", value: 78000, reward: 3900, status: "New" },
  { id: "REF-3104", referrer: "Deepak Traders", referrerType: "Partner", lead: "Elite Serviced Apts", phone: "+91 90080 11223", city: "Mumbai", product: "CCTV â€” GuardEye 4MP", date: "2026-07-24", value: 560000, reward: 28000, status: "Converted" },
  { id: "REF-3105", referrer: "Priya Nair", referrerType: "Technician", lead: "Cauvery Hospitals", phone: "+91 98450 99876", city: "Pune", product: "Medical â€” MediScan Pro", date: "2026-07-22", value: 890000, reward: 44500, status: "Contacted" },
  { id: "REF-3106", referrer: "Metro Residency", referrerType: "Customer", lead: "Bhavana Enterprises", phone: "+91 98765 11122", city: "Kochi", product: "UPS â€” PowerSafe 5KVA", date: "2026-07-20", value: 68000, reward: 0, status: "Rejected" },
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

const inr = (n: number | undefined | null) => {
  if (n === undefined || n === null || isNaN(Number(n))) return "â‚¹0";
  return `â‚¹${Number(n).toLocaleString("en-IN")}`;
};

export function ReferralsPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [selectedPayoutInvoice, setSelectedPayoutInvoice] = useState<any | null>(null);

  // Initialize with static layout default references (safely loaded during SSR)
  const [referrals, setReferrals] = useState<Referral[]>(referralsData);
  const [partners, setPartners] = useState<any[]>(partnersData);

  // Defer localStorage updates to post-mount useEffect to prevent hydration mismatch crashes
  useEffect(() => {
    try {
      const saved = localStorage.getItem("referrals_list");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setReferrals(parsed);
        }
      }
    } catch (e) {
      console.error(e);
    }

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
  }, []);

  // Add Referral Drawer form states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [referrerType, setReferrerType] = useState("Customer");

  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");

  const [employeeSearchQuery, setEmployeeSearchQuery] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");

  const [referredBy, setReferredBy] = useState("");
  const [referredByPhone, setReferredByPhone] = useState("");
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadCity, setLeadCity] = useState("");

  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");
  const [dealValue, setDealValue] = useState("");
  const [rewardRate, setRewardRate] = useState("5");
  const [notes, setNotes] = useState("");

  // Search based search query filters
  const filteredCustomers = useMemo(() => {
    const q = customerSearchQuery.trim().toLowerCase();
    const list = mockCustomers || [];
    return list.filter(c =>
      c && c.name && (
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(q))
      )
    );
  }, [customerSearchQuery]);

  const filteredEmployees = useMemo(() => {
    const q = employeeSearchQuery.trim().toLowerCase();
    const list = mockEmployees || [];
    return list.filter(t =>
      t && t.name && (
        !q ||
        t.name.toLowerCase().includes(q) ||
        (t.phone && t.phone.includes(q))
      )
    );
  }, [employeeSearchQuery]);

  const filteredProducts = useMemo(() => {
    const q = productSearchQuery.trim().toLowerCase();
    const list = mockProducts || [];
    return list.filter(p =>
      p && p.name && (
        !q ||
        p.name.toLowerCase().includes(q)
      )
    );
  }, [productSearchQuery]);

  // Main Referral filtering rows
  const rows = referrals.filter((r) => {
    if (!r) return false;
    const q = query.trim().toLowerCase();
    const okQ = !q || [r.referrer, r.lead, r.phone, r.city, r.id].some((v) => v && typeof v === "string" && v.toLowerCase().includes(q));
    const okS = status === "all" || r.status === status;
    return okQ && okS;
  });

  const handleAddReferral = () => {
    if (!referredBy.trim()) {
      toast.error("Please enter or select a referrer name");
      return;
    }
    if (!leadName.trim() || !leadPhone.trim()) {
      toast.error("Referred lead name and phone number are required");
      return;
    }

    const refId = `REF-${Math.floor(3200 + Math.random() * 1000)}`;
    const val = parseFloat(dealValue) || 0;
    const rate = parseFloat(rewardRate) || 5;
    const rewardAmt = Math.round(val * (rate / 100));

    // 1. Replicate/Create for referrals profile page
    const newReferral: Referral = {
      id: refId,
      referrer: referredBy.trim(),
      referrerType: referrerType,
      lead: leadName.trim(),
      phone: leadPhone.trim(),
      city: leadCity.trim() || "N/A",
      product: selectedProduct || "Custom Product",
      date: new Date().toISOString().split("T")[0],
      value: val,
      reward: rewardAmt,
      status: "New"
    };

    const updatedReferrals = [newReferral, ...referrals];
    setReferrals(updatedReferrals);
    localStorage.setItem("referrals_list", JSON.stringify(updatedReferrals));

    // 2. Replicate/update advocates lists
    let partnerExists = partners.find(p => p.name.toLowerCase() === referredBy.trim().toLowerCase());
    let updatedPartners = [...partners];
    if (partnerExists) {
      updatedPartners = partners.map(p => {
        if (p.name.toLowerCase() !== referredBy.trim().toLowerCase()) return p;
        return {
          ...p,
          refs: p.refs + 1,
          earned: p.earned + rewardAmt
        };
      });
    } else {
      updatedPartners.push({
        id: `PRT-0${partners.length + 1}`,
        name: referredBy.trim(),
        type: referrerType,
        refs: 1,
        converted: 0,
        earned: rewardAmt,
        tier: "Bronze"
      });
    }
    setPartners(updatedPartners);
    localStorage.setItem("partners_list", JSON.stringify(updatedPartners));

    // 3. Generate one lead in leads table
    const getLeadsFromStorage = (): any[] => {
      const saved = localStorage.getItem("leads_list");
      const defaults = typeof window !== "undefined" ? [] : []; // leads rows fallback
      return saved ? JSON.parse(saved) : defaults;
    };
    const currentLeads = getLeadsFromStorage();
    const newLeadId = `L${currentLeads.length + 101}`;

    const newLeadItem = {
      id: newLeadId,
      sl: String(currentLeads.length + 1).padStart(2, "0"),
      customer: leadName.trim(),
      phone: leadPhone.trim(),
      address: leadCity.trim() || "N/A",
      product: selectedProduct || "Custom Product",
      followUp: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString("en-GB"),
      status: "Interested" as const
    };

    const newLeadDetail = {
      id: newLeadId,
      customer: leadName.trim(),
      phone: leadPhone.trim(),
      address: leadCity.trim() || "N/A",
      product: selectedProduct || "Custom Product",
      followUp: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString("en-GB"),
      status: "Interested",
      source: `Referral (${referredBy.trim()})`,
      dealValue: val,
      createdDate: new Date().toISOString().split("T")[0],
      notes: [{
        id: 1,
        type: "system",
        content: `Lead created via Referral by ${referredBy.trim()} (${referrerType}). Notes: ${notes}`,
        date: new Date().toLocaleString()
      }],
      quotations: [],
      tasks: [],
    };

    const updatedLeads = [...currentLeads, newLeadItem];
    localStorage.setItem("leads_list", JSON.stringify(updatedLeads));
    localStorage.setItem(`lead_${newLeadId}`, JSON.stringify(newLeadDetail));

    toast.success(`Referral logged successfully! Generated Lead ID: ${newLeadId}.`);

    // Reset Form
    setReferredBy("");
    setReferredByPhone("");
    setLeadName("");
    setLeadPhone("");
    setLeadCity("");
    setSelectedCustomerId("");
    setSelectedEmployeeId("");
    setSelectedProduct("");
    setDealValue("");
    setRewardRate("5");
    setNotes("");
    setIsAddOpen(false);
  };

  const columns: Column<Referral>[] = [
    {
      key: "referrer", header: "Referred By", sortable: true,
      cell: (r) => (
        <div className="flex items-center gap-2.5">
          <Avatar className="h-8 w-8 shrink-0">
            <AvatarFallback className="bg-primary/10 text-primary text-[11px] font-semibold">
              {(r.referrer || "").split(" ").map((w: string) => w[0]).slice(0, 2).join("")}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="font-semibold text-foreground truncate">{r.referrer}</div>
            <div className="text-xs text-primary/90 font-medium mt-0.5">{r.referrerType}</div>
          </div>
        </div>
      ),
    },
    {
      key: "lead", header: "Referred Lead",
      cell: (r) => (
        <div className="min-w-0">
          <div className="font-semibold text-foreground truncate">{r.lead}</div>
          {r.phone && (
            <div className="text-xs text-primary/90 font-medium mt-0.5 font-mono">
              {r.phone}{r.city ? ` · ${r.city}` : ""}
            </div>
          )}
        </div>
      ),
    },
    { key: "product", header: "Product Interest", cell: (r) => <span className="font-medium text-foreground/90">{r.product}</span> },
    { key: "date", header: "Referred On", cell: (r) => <span className="tabular-nums text-xs text-muted-foreground">{r.date}</span> },
    { key: "value", header: "Deal Value", align: "right", sortable: true, cell: (r) => <div className="font-semibold text-foreground">{inr(r.value)}</div> },
    { key: "reward", header: "Reward", align: "right", cell: (r) => (r.reward ? <div className="font-semibold text-xs text-emerald-600 dark:text-emerald-400">{inr(r.reward)}</div> : <span className="text-muted-foreground">—</span>) },
    { key: "status", header: "Status", cell: (r) => <StatusBadge tone={statusTone[r.status as keyof typeof statusTone]}>{r.status}</StatusBadge> },
    {
      key: "action", header: "Action", align: "right",
      cell: (r) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate({ to: "/referrals/$id", params: { id: r.id } })}
          className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground"
        >
          <Eye className="h-3.5 w-3.5" />
          View
        </Button>
      ),
    },
  ];

  const totalRewards = referrals.reduce((s, r) => s + (Number(r.reward) || 0), 0);
  const converted = referrals.filter((r) => r.status === "Converted").length;

  return (
    <AppShell
      title="Referral Program"
      subtitle="Partner referrals, conversions & reward payouts"
      actions={
        <AddDrawer
          title="Add Referral"
          description="Log a new referral from a customer, employee, technician or guest advocate."
          submitLabel="Save Referral"
          open={isAddOpen}
          onOpenChange={setIsAddOpen}
          onSave={handleAddReferral}
          onCancel={() => setIsAddOpen(false)}
          trigger={<Button onClick={() => setIsAddOpen(true)} className="cursor-pointer"><Plus className="h-4 w-4" />Add Referral</Button>}
        >
          <Field label="Referrer Type" required>
            <Select value={referrerType} onValueChange={(val) => {
              setReferrerType(val);
              setReferredBy("");
              setReferredByPhone("");
              setSelectedCustomerId("");
              setSelectedEmployeeId("");
            }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Customer">Customer</SelectItem>
                <SelectItem value="Technician">Technician</SelectItem>
                <SelectItem value="Employee">Employee</SelectItem>
                <SelectItem value="Partner">Channel Partner</SelectItem>
                <SelectItem value="Guest">Guest Advocate</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          {referrerType === "Customer" && (
            <div className="space-y-4 border p-3 rounded-lg bg-muted/20">
              <Field label="Search Customer (Name or Phone)">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Type customer name or number..."
                    value={customerSearchQuery}
                    onChange={(e) => setCustomerSearchQuery(e.target.value)}
                    className="pl-8 bg-background h-9"
                  />
                </div>
              </Field>
              <Field label="Select Existing Customer" required>
                <Select value={selectedCustomerId} onValueChange={(id) => {
                  setSelectedCustomerId(id);
                  const found = mockCustomers.find(c => c.id === id);
                  if (found) {
                    setReferredBy(found.name);
                    setReferredByPhone(found.phone || "");
                  }
                }}>
                  <SelectTrigger className="bg-background h-9">
                    <SelectValue placeholder="Select a customer..." />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredCustomers.length === 0 ? (
                      <div className="p-2 text-xs text-muted-foreground text-center">No customers found</div>
                    ) : (
                      filteredCustomers.map(c => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name} ({c.phone || "No phone"})
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          )}

          {(referrerType === "Technician" || referrerType === "Employee") && (
            <div className="space-y-4 border p-3 rounded-lg bg-muted/20">
              <Field label="Search Employee/Technician (Name or Phone)">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Type name or number..."
                    value={employeeSearchQuery}
                    onChange={(e) => setEmployeeSearchQuery(e.target.value)}
                    className="pl-8 bg-background h-9"
                  />
                </div>
              </Field>
              <Field label="Select Employee/Technician" required>
                <Select value={selectedEmployeeId} onValueChange={(id) => {
                  setSelectedEmployeeId(id);
                  const found = mockEmployees.find(t => t.id === id);
                  if (found) {
                    setReferredBy(found.name);
                    setReferredByPhone(found.phone || "");
                  }
                }}>
                  <SelectTrigger className="bg-background h-9">
                    <SelectValue placeholder="Select staff..." />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredEmployees.length === 0 ? (
                      <div className="p-2 text-xs text-muted-foreground text-center">No staff found</div>
                    ) : (
                      filteredEmployees.map(t => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name} ({t.phone || "No phone"})
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          )}

          {(referrerType === "Guest" || referrerType === "Partner") && (
            <div className="space-y-4 border p-3 rounded-lg bg-muted/20">
              <Field label="Referrer Name" required>
                <Input
                  placeholder="Enter name"
                  value={referredBy}
                  onChange={(e) => setReferredBy(e.target.value)}
                  className="bg-background h-9"
                />
              </Field>
              <Field label="Referrer Phone">
                <Input
                  placeholder="Enter phone number"
                  value={referredByPhone}
                  onChange={(e) => setReferredByPhone(e.target.value)}
                  className="bg-background h-9"
                />
              </Field>
            </div>
          )}

          <div className="border-t pt-4 my-2 space-y-4">
            <Field label="Referred Lead Name" required>
              <Input placeholder="Company / person name" value={leadName} onChange={(e) => setLeadName(e.target.value)} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone" required>
                <Input placeholder="+91 " value={leadPhone} onChange={(e) => setLeadPhone(e.target.value)} />
              </Field>
              <Field label="City">
                <Input placeholder="City" value={leadCity} onChange={(e) => setLeadCity(e.target.value)} />
              </Field>
            </div>

            {/* Product selection search based */}
            <div className="space-y-3 p-3 border rounded-lg bg-muted/10">
              <Field label="Search Product Interest">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Type to filter products..."
                    value={productSearchQuery}
                    onChange={(e) => setProductSearchQuery(e.target.value)}
                    className="pl-8 bg-background h-9 text-xs"
                  />
                </div>
              </Field>
              <Field label="Select Product" required>
                <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                  <SelectTrigger className="bg-background h-9 text-xs">
                    <SelectValue placeholder="Choose a product..." />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredProducts.length === 0 ? (
                      <div className="p-2 text-xs text-muted-foreground text-center">No products found</div>
                    ) : (
                      filteredProducts.map(p => (
                        <SelectItem key={p.name} value={p.name} className="text-xs">
                          {p.name} (â‚¹{((p && p.price) || 0).toLocaleString("en-IN")})
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Expected Deal Value">
                <Input placeholder="0" inputMode="numeric" value={dealValue} onChange={(e) => setDealValue(e.target.value)} />
              </Field>
              <Field label="Reward Rate (%)">
                <Input placeholder="5" inputMode="numeric" value={rewardRate} onChange={(e) => setRewardRate(e.target.value)} />
              </Field>
            </div>
            <Field label="Notes">
              <Input placeholder="Context about the referral" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
          </div>
        </AddDrawer>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total Referrals" value={String(referrals.length)} hint="This quarter" icon={Gift} tone="primary" />
          <StatCard label="Active Partners" value={String(partners.length)} hint="Customers, techs & partners" icon={Users} tone="info" />
          <StatCard label="Converted" value={`${converted}`} hint={`${Math.round((converted / referrals.length) * 100)}% conversion`} icon={TrendingUp} tone="success" />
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
                    placeholder="Search referrer, lead, phone or cityâ€¦"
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
              {partners.map((p, i) => (
                <Card key={p.id} className="border-border/70 shadow-[var(--shadow-elegant)]">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="relative">
                        <Avatar className="h-11 w-11">
                          <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                            {(p.name || "").split(" ").map((w: string) => w[0]).slice(0, 2).join("")}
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
                        <div className="text-xs text-muted-foreground">{p.type} Â· {p.id}</div>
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
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 cursor-pointer"
                        onClick={() => navigate({ to: "/referrals/$id", params: { id: p.id } })}
                      >
                        View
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
                { key: "id", header: "Payout ID", cell: (p) => <span className="font-mono text-xs font-semibold text-primary">{p.id}</span> },
                { key: "partner", header: "Partner", cell: (p) => <div className="font-semibold text-foreground">{p.partner}</div> },
                { key: "period", header: "Period", cell: (p) => <span className="tabular-nums text-xs text-muted-foreground">{p.period}</span> },
                { key: "mode", header: "Mode", cell: (p) => <span className="text-muted-foreground">{p.mode}</span> },
                { key: "amount", header: "Amount", align: "right", cell: (p) => <div className="font-semibold text-foreground">{inr(p.amount)}</div> },
                { key: "status", header: "Status", cell: (p) => <StatusBadge tone={payoutTone[p.status]}>{p.status}</StatusBadge> },
                {
                  key: "action", header: "Action", align: "right",
                  cell: (p) => (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedPayoutInvoice(p)}
                      className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </Button>
                  )
                }
              ]}
              hideCheckbox={true}
              showSlNo={true}
            />
          </TabsContent>
        </Tabs>
      </div>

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
    </AppShell>
  );
}
