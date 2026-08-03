import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { toast } from "sonner";
import {
  Phone,
  MapPin,
  Calendar,
  Building2,
  FileText,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Send,
  UserCheck,
  Ban,
  ArrowLeft,
  DollarSign,
  User,
  Clock,
  ExternalLink,
  Edit2,
  X,
  Check,
  TrendingUp,
  PhoneCall,
  CheckCircle,
  History,
} from "lucide-react";
import { customers } from "@/lib/mock-data";

// Mock database fallback matching leads.tsx
const initialLeads = [
  {
    id: "L1",
    customer: "Krishna",
    phone: "9182029042",
    address: "F-NO: 101, SAI SHAKTI TOWERS, GOWTHAM NAGAR, NIZAMABAD, 503165 Gowtham Nagar",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "2026-01-01 10:00 AM",
    status: "Interested" as const,
    source: "Website Form",
    dealValue: 24000,
    createdDate: "2025-12-20",
    notes: [
      { id: 1, type: "system", content: "Lead created via Website Form.", date: "2025-12-20 10:15 AM" },
      { id: 2, type: "call", content: "Called customer, interested in demo on 1st Jan.", date: "2025-12-22 04:30 PM" },
    ],
    quotations: [] as any[],
  },
  {
    id: "L2",
    customer: "Ramesh Kumar",
    phone: "9848012345",
    address: "H-NO: 4-2-88, HANUMAN NAGAR, KHAMMAM, 507002 Hanuman Nagar",
    product: "Aqua Grand+ RO UV UF",
    followUp: "2026-01-05 11:30 AM",
    status: "Quotation Shared" as const,
    source: "Customer Referral",
    dealValue: 18500,
    createdDate: "2025-12-22",
    notes: [
      { id: 1, type: "system", content: "Lead created from Customer Referral.", date: "2025-12-22 11:00 AM" },
      { id: 2, type: "system", content: "Shared quotation QT-8091 for Aqua Grand+.", date: "2025-12-24 02:15 PM" },
    ],
    quotations: [
      { id: "QT-8091", amount: 18500, date: "2025-12-24", status: "Sent" },
    ],
  },
  {
    id: "L3",
    customer: "Suresh Reddy",
    phone: "9701234567",
    address: "PLOT 12, JUBILEE HILLS, ROAD NO 5, HYDERABAD, 500033 Jubilee Hills",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "2026-01-08 06:00 PM",
    status: "Follow-up" as const,
    source: "Social Media",
    dealValue: 24000,
    createdDate: "2025-12-23",
    notes: [
      { id: 1, type: "system", content: "Lead created via Instagram Campaign.", date: "2025-12-23 09:20 AM" },
      { id: 2, type: "note", content: "Customer requested callbacks only after 6 PM.", date: "2025-12-24 06:10 PM" },
    ],
    quotations: [] as any[],
  },
];

const productCatalog = [
  "Aqua Peral Copper RO+CAA",
  "Aqua Grand+ RO UV UF",
  "Aqua Bliss RO+UV",
  "Aqua Active Copper RO+UV",
  "Aqua Fresh EP RO+UV"
];

export const Route = createFileRoute("/leads_/$id")({
  loader: ({ params }) => {
    return { leadId: params.id };
  },
  component: LeadProfilePage,
});

const statusToneMap: Record<string, StatusTone> = {
  Interested: "info",
  "Quotation Shared": "warning",
  Converted: "success",
  "Not Interested": "destructive",
  "Follow-up": "primary",
};

function LeadProfilePage() {
  const { leadId } = Route.useLoaderData();
  const router = useRouter();

  // Load state from local storage or defaults
  const [lead, setLead] = useState<any>(null);
  
  // Workspace Tab selection
  const [workspaceTab, setWorkspaceTab] = useState<"actions" | "history">("actions");

  // Note Form State
  const [newNote, setNewNote] = useState("");
  const [newNoteType, setNewNoteType] = useState<"note" | "call">("note");
  


  // Lead Details Editing States
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editSource, setEditSource] = useState("WhatsApp");
  const [editDealValue, setEditDealValue] = useState("");

  // Follow-up Scheduler States
  const [schedulerDate, setSchedulerDate] = useState("");
  const [schedulerTime, setSchedulerTime] = useState("");

  // Call Outcome Update States
  const [callOutcomeFeedback, setCallOutcomeFeedback] = useState("");
  const [callHappened, setCallHappened] = useState(true);

  // Product addition dropdown state
  const [selectedCatalogProduct, setSelectedCatalogProduct] = useState(productCatalog[0]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem(`lead_${leadId}`);
    if (saved) {
      setLead(JSON.parse(saved));
    } else {
      const found = initialLeads.find((x) => x.id === leadId) || {
        id: leadId,
        customer: "Unknown Lead",
        phone: "—",
        address: "—",
        product: "Aqua Peral Copper RO+CAA",
        followUp: "—",
        status: "Interested" as const,
        source: "Direct Database",
        dealValue: 20000,
        createdDate: new Date().toISOString().split("T")[0],
        notes: [{ id: 1, type: "system", content: "Lead details loaded.", date: new Date().toLocaleString() }],
        quotations: [],
      };
      setLead(found);
    }
  }, [leadId]);

  const saveLead = (updated: any) => {
    setLead(updated);
    localStorage.setItem(`lead_${leadId}`, JSON.stringify(updated));
  };

  // Sync back to the main Leads list table
  const syncToLeadsList = (updatedLead: any) => {
    if (typeof window === "undefined") return;
    const savedList = localStorage.getItem("leads_list");
    let list = savedList ? JSON.parse(savedList) : [];
    
    // Find index or create placeholder
    const idx = list.findIndex((x: any) => x.id === updatedLead.id);
    const listItem = {
      id: updatedLead.id,
      sl: idx !== -1 ? list[idx].sl : String(list.length + 1).padStart(2, "0"),
      customer: updatedLead.customer,
      phone: updatedLead.phone,
      address: updatedLead.address,
      product: updatedLead.product,
      followUp: updatedLead.followUp,
      status: updatedLead.status,
    };

    if (idx !== -1) {
      list[idx] = listItem;
    } else {
      list.push(listItem);
    }
    localStorage.setItem("leads_list", JSON.stringify(list));
  };

  if (!lead) {
    return (
      <AppShell title="Loading Lead Profile...">
        <div className="py-20 text-center text-muted-foreground animate-pulse">
          Loading CRM record...
        </div>
      </AppShell>
    );
  }

  // Action: Status Update
  const updateStatus = (newStatus: typeof lead.status) => {
    const updatedLead = {
      ...lead,
      status: newStatus,
      notes: [
        {
          id: Date.now(),
          type: "system",
          content: `Lead status updated to "${newStatus}".`,
          date: new Date().toLocaleString(),
        },
        ...lead.notes,
      ]
    };
    saveLead(updatedLead);
    syncToLeadsList(updatedLead);
    toast.success(`Status changed to ${newStatus}`);
  };

  // Action: Inline Edit Save
  const handleStartEditing = () => {
    setEditName(lead.customer);
    setEditPhone(lead.phone);
    setEditAddress(lead.address);
    setEditSource(lead.source);
    setEditDealValue(String(lead.dealValue || 20000));
    setIsEditingDetails(true);
  };

  const handleSaveDetails = () => {
    if (!editName.trim()) {
      toast.error("Customer Name is required");
      return;
    }
    if (!editPhone.trim()) {
      toast.error("Phone number is required");
      return;
    }

    const updatedLead = {
      ...lead,
      customer: editName.trim(),
      phone: editPhone.trim(),
      address: editAddress.trim(),
      source: editSource.trim(),
      dealValue: Number(editDealValue) || 20000,
      notes: [
        {
          id: Date.now(),
          type: "system",
          content: "Lead profile details were updated.",
          date: new Date().toLocaleString(),
        },
        ...lead.notes,
      ]
    };

    saveLead(updatedLead);
    syncToLeadsList(updatedLead);
    setIsEditingDetails(false);
    toast.success("Profile information updated");
  };

  // Action: Add Product Tag
  const handleAddProduct = () => {
    const currentProducts = lead.product ? lead.product.split(",").map((x: any) => x.trim()).filter(Boolean) : [];
    if (currentProducts.includes(selectedCatalogProduct)) {
      toast.warning("Product interest is already added");
      return;
    }

    const updatedProducts = [...currentProducts, selectedCatalogProduct];
    const productsString = updatedProducts.join(", ");

    const updatedLead = {
      ...lead,
      product: productsString,
      notes: [
        {
          id: Date.now(),
          type: "system",
          content: `Added product interest: "${selectedCatalogProduct}".`,
          date: new Date().toLocaleString(),
        },
        ...lead.notes,
      ]
    };

    saveLead(updatedLead);
    syncToLeadsList(updatedLead);
    toast.success("Product interest added");
  };

  // Action: Remove Product Tag
  const handleRemoveProduct = (prodName: string) => {
    const currentProducts = lead.product ? lead.product.split(",").map((x: any) => x.trim()).filter(Boolean) : [];
    const updatedProducts = currentProducts.filter((x: string) => x !== prodName);
    const productsString = updatedProducts.join(", ");

    const updatedLead = {
      ...lead,
      product: productsString,
      notes: [
        {
          id: Date.now(),
          type: "system",
          content: `Removed product interest: "${prodName}".`,
          date: new Date().toLocaleString(),
        },
        ...lead.notes,
      ]
    };

    saveLead(updatedLead);
    syncToLeadsList(updatedLead);
    toast.info("Product interest removed");
  };

  // Action: Schedule Follow-up Call
  const handleScheduleCall = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulerDate) {
      toast.error("Please pick a follow-up date");
      return;
    }

    const scheduledDateTime = schedulerTime ? `${schedulerDate} ${schedulerTime}` : schedulerDate;
    const updatedLead = {
      ...lead,
      followUp: scheduledDateTime,
      notes: [
        {
          id: Date.now(),
          type: "system",
          content: `Scheduled follow-up callback on: ${scheduledDateTime}.`,
          date: new Date().toLocaleString(),
        },
        ...lead.notes,
      ]
    };

    saveLead(updatedLead);
    syncToLeadsList(updatedLead);
    setSchedulerDate("");
    setSchedulerTime("");
    toast.success(`Follow-up scheduled successfully for ${scheduledDateTime}`);
  };

  // Action: Submit Call Outcome (resolves or rejects the current follow-up schedule)
  const handleSubmitCallOutcome = (outcomeType: "submit" | "reject") => {
    if (!callOutcomeFeedback.trim()) {
      toast.error("Please fill in what was said on the call first");
      return;
    }

    const outcomeLogStr = `Call Outcome: [Call Happened: ${callHappened ? "YES" : "NO"}] — Customer Feedback: "${callOutcomeFeedback.trim()}".`;
    const newStatus = outcomeType === "submit" ? "Follow-up" : "Not Interested";

    const updatedLead = {
      ...lead,
      followUp: "—", // Reset scheduled call
      status: newStatus,
      notes: [
        {
          id: Date.now(),
          type: callHappened ? "call" : "system",
          content: outcomeLogStr,
          date: new Date().toLocaleString(),
        },
        {
          id: Date.now() + 1,
          type: "system",
          content: outcomeType === "submit" ? "Follow-up call details logged successfully." : "Lead marked as Rejected / Not Interested based on callback outcome.",
          date: new Date().toLocaleString(),
        },
        ...lead.notes,
      ]
    };

    saveLead(updatedLead);
    syncToLeadsList(updatedLead);
    setCallOutcomeFeedback("");
    toast.success(outcomeType === "submit" ? "Follow-up details updated" : "Lead marked as Rejected");
  };

  // Action: Add General Note / Log Call
  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    const entry = {
      id: Date.now(),
      type: newNoteType,
      content: newNote.trim(),
      date: new Date().toLocaleString(),
    };

    saveLead({
      ...lead,
      notes: [entry, ...lead.notes],
    });
    setNewNote("");
    toast.success(newNoteType === "call" ? "Phone call logged" : "Note added successfully");
  };



  // Action: Convert to Customer (Purges Lead from Leads and moves to Customer list)
  const handleConvertToCustomer = () => {
    const searchParams = new URLSearchParams({
      name: lead.customer,
      phone: lead.phone,
      address: lead.address,
      source: lead.source,
      leadId: lead.id,
      value: String(lead.dealValue || 20000),
    });

    router.navigate({
      to: "/customers/new",
      search: searchParams.toString() as any,
    });
  };

  const isFollowUpScheduled = lead.followUp && lead.followUp !== "—";

  return (
    <AppShell>
      <div className="flex flex-col gap-6 max-w-6xl mx-auto px-4 py-4">
        
        {/* Navigation & Header */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/10 p-4 rounded-xl border">
          <div className="flex items-center gap-3">
            <Link
              to="/leads"
              className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border shadow-sm bg-background"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-black tracking-tight text-foreground">{lead.customer}</h1>
                <StatusBadge tone={statusToneMap[lead.status] || "info"}>
                  {lead.status}
                </StatusBadge>
              </div>
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5 font-medium">
                <TrendingUp className="h-3.5 w-3.5 text-primary" /> Lead CRM Record ID: <span className="font-mono text-foreground font-bold">{lead.id}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleStartEditing}
              className="gap-1.5 h-9 font-bold"
            >
              <Edit2 className="h-4 w-4 text-primary" />
              Edit details
            </Button>

            <Button
              onClick={handleConvertToCustomer}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 font-bold px-4 h-9 shadow cursor-pointer"
            >
              <UserCheck className="h-4 w-4" />
              Convert Lead to Customer
            </Button>
          </div>
        </div>

        {/* Quick status workflows */}
        <div className="rounded-xl border bg-card p-3 flex flex-wrap gap-2 items-center justify-between shadow-sm">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Quick Status:</span>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateStatus("Interested")}
              className="h-8 text-xs font-semibold border-info/30 hover:bg-info/10 text-info"
            >
              Mark Interested
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateStatus("Follow-up")}
              className="h-8 text-xs font-semibold border-primary/30 hover:bg-primary/10 text-primary"
            >
              Set Follow-up
            </Button>
            <Button
              variant="outline"
              size="sm"
              asChild
              className="h-8 text-xs font-semibold border-warning/30 hover:bg-warning/10 text-warning-foreground cursor-pointer"
            >
              <Link
                to="/quotations/new"
                search={{
                  leadId: lead.id,
                  name: lead.customer,
                  phone: lead.phone,
                  address: lead.address,
                  source: lead.source,
                  referrerName: lead.referrerName || "",
                  referrerPhone: lead.referrerPhone || "",
                  product: lead.product || "",
                }}
              >
                Share Quotation
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateStatus("Not Interested")}
              className="h-8 text-xs font-semibold border-destructive/30 hover:bg-destructive/10 text-destructive gap-1"
            >
              <Ban className="h-3 w-3" />
              Not Interested
            </Button>
          </div>
        </div>

        {/* Grid layout */}
        <div className="grid gap-6 md:grid-cols-3">
          
          {/* LEFT COLUMN: Overview Profiles */}
          <div className="md:col-span-1 space-y-6">
            
            {/* Lead Card Profile */}
            <Card className="border border-border/80 shadow-sm relative overflow-hidden">
              <CardHeader className="bg-muted/40 border-b py-3 px-4 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  Lead Profile Details
                </CardTitle>
                {!isEditingDetails && (
                  <Button variant="ghost" size="sm" onClick={handleStartEditing} className="h-7 w-7 p-0 hover:bg-muted">
                    <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                )}
              </CardHeader>

              <CardContent className="p-4 space-y-4">
                {isEditingDetails ? (
                  <div className="space-y-3 pt-1">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-muted-foreground">Full Name</label>
                      <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="h-8 text-xs" />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-muted-foreground">Phone Number</label>
                      <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="h-8 text-xs" />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-muted-foreground">Deal Value (₹)</label>
                      <Input type="number" value={editDealValue} onChange={(e) => setEditDealValue(e.target.value)} className="h-8 text-xs" />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-muted-foreground">Acquisition Source</label>
                      <Input value={editSource} onChange={(e) => setEditSource(e.target.value)} className="h-8 text-xs" />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-muted-foreground">Address Details</label>
                      <Textarea value={editAddress} onChange={(e) => setEditAddress(e.target.value)} rows={2} className="text-xs resize-none" />
                    </div>

                    <div className="flex gap-2 justify-end pt-2 border-t">
                      <Button variant="outline" size="sm" onClick={() => setIsEditingDetails(false)} className="h-8 text-xs">
                        Cancel
                      </Button>
                      <Button size="sm" onClick={handleSaveDetails} className="h-8 text-xs font-bold gap-1">
                        <Check className="h-3 w-3" />
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <Phone className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Phone Number</span>
                        <a href={`tel:${lead.phone}`} className="text-xs font-bold text-foreground hover:underline">
                          {lead.phone}
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <DollarSign className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Estimated Value</span>
                        <span className="text-xs font-black text-slate-800">
                          ₹ {lead.dealValue ? lead.dealValue.toLocaleString("en-IN") : "0"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Building2 className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Lead Source</span>
                        <span className="text-xs font-bold text-foreground">{lead.source}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 border-t pt-3">
                      <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Location Address</span>
                        <p className="text-xs text-muted-foreground leading-relaxed font-medium">{lead.address}</p>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-[10px] text-muted-foreground border-t pt-2 px-1">
                      <span>Created Date</span>
                      <span className="font-mono font-bold text-slate-700">{lead.createdDate}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Product Interest Card */}
            <Card className="border border-border/80 shadow-sm">
              <CardHeader className="bg-muted/40 border-b py-3 px-4">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  Product Interest
                </CardTitle>
              </CardHeader>
              
              <CardContent className="p-4 space-y-4">
                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide block">Current Interest List:</span>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {lead.product ? (
                      lead.product.split(",").map((p: string) => p.trim()).filter(Boolean).map((p: string, idx: number) => (
                        <Badge key={idx} variant="secondary" className="pr-1 gap-1 text-[11px] font-semibold py-1 border border-border shadow-sm">
                          {p}
                          <button
                            type="button"
                            onClick={() => handleRemoveProduct(p)}
                            className="p-0.5 rounded-full hover:bg-destructive hover:text-white transition-colors"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground italic">No products listed</span>
                    )}
                  </div>
                </div>

                <div className="border-t pt-3.5 space-y-2">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide block">Select & Add Product:</span>
                  <div className="flex gap-2">
                    <select
                      value={selectedCatalogProduct}
                      onChange={(e) => setSelectedCatalogProduct(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer"
                    >
                      {productCatalog.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                    <Button size="sm" onClick={handleAddProduct} className="h-9 shrink-0 gap-1 font-bold">
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

          </div>

          {/* RIGHT COLUMN: Redesigned Tabbed Workspace */}
          <div className="md:col-span-2 space-y-6">

            {/* Premium Two-Tab Selection Bar */}
            <div className="inline-flex rounded-lg border bg-muted p-1 text-sm font-medium w-full shadow-sm">
              <button
                type="button"
                onClick={() => setWorkspaceTab("actions")}
                className={`rounded-md py-2.5 flex-1 text-center transition-all cursor-pointer text-xs flex items-center justify-center gap-2 ${
                  workspaceTab === "actions"
                    ? "bg-card text-foreground shadow-sm font-extrabold"
                    : "text-muted-foreground hover:text-foreground font-semibold"
                }`}
              >
                <Calendar className="h-4 w-4 text-primary" />
                Follow-up & Actions
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab("history")}
                className={`rounded-md py-2.5 flex-1 text-center transition-all cursor-pointer text-xs flex items-center justify-center gap-2 ${
                  workspaceTab === "history"
                    ? "bg-card text-foreground shadow-sm font-extrabold"
                    : "text-muted-foreground hover:text-foreground font-semibold"
                }`}
              >
                <History className="h-4 w-4 text-primary" />
                Update History & Logs
              </button>
            </div>

            {/* TAB 1: Follow-up Actions */}
            {workspaceTab === "actions" && (
              <div className="space-y-6 animate-in fade-in duration-200">
                
                {/* Conditional visibility Follow-up Call Outcome Logger (Only visible if followUp is active/scheduled) */}
                {isFollowUpScheduled && (
                  <Card className="border border-border shadow-md bg-slate-50/50">
                    <CardHeader className="bg-slate-100 border-b py-3 px-4 flex flex-row items-center justify-between animate-in fade-in">
                      <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-800">
                        <PhoneCall className="h-4 w-4 text-primary" />
                        Follow-up Call Outcome Logger
                      </CardTitle>
                      <Badge variant="default" className="text-[10px] font-bold">
                        Callback Pending
                      </Badge>
                    </CardHeader>
                    
                    <CardContent className="p-4 space-y-4">
                      
                      {/* Schedule info block */}
                      <div className="bg-white border rounded-lg p-3 shadow-sm flex items-center justify-between text-xs">
                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Scheduled Callback Target</span>
                          <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                            <Clock className="h-4 w-4 text-primary" /> {lead.followUp}
                          </span>
                        </div>
                      </div>

                      {/* Call Outcome form */}
                      <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-3">
                          <label className="text-xs font-bold text-foreground">Did the call happen successfully?</label>
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              id="callHappenedCheck"
                              checked={callHappened}
                              onChange={(e) => setCallHappened(e.target.checked)}
                              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                            />
                            <span className="text-xs font-semibold text-foreground">Yes, spoke to customer</span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-bold text-foreground">Customer Conversation Notes / What was said *</label>
                          <Textarea
                            placeholder="Enter the callback summary. what did they say on call..."
                            value={callOutcomeFeedback}
                            onChange={(e) => setCallOutcomeFeedback(e.target.value)}
                            rows={2}
                            className="text-xs leading-relaxed bg-white"
                          />
                        </div>

                        <div className="flex gap-2 justify-end border-t pt-3">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleSubmitCallOutcome("reject")}
                            disabled={!callOutcomeFeedback.trim()}
                            className="border-destructive/30 hover:bg-destructive/10 text-destructive font-bold h-8 text-xs cursor-pointer"
                          >
                            Reject Lead
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleSubmitCallOutcome("submit")}
                            disabled={!callOutcomeFeedback.trim()}
                            className="bg-primary hover:bg-primary-hover font-bold h-8 text-xs gap-1.5 cursor-pointer"
                          >
                            <CheckCircle className="h-3.5 w-3.5" />
                            Submit Call outcome
                          </Button>
                        </div>
                      </div>

                    </CardContent>
                  </Card>
                )}

                {/* Follow-up Scheduler Form */}
                <Card className="border border-border/80 shadow-sm bg-primary/5">
                  <CardHeader className="bg-primary/10 border-b py-3 px-4">
                    <CardTitle className="text-sm font-bold flex items-center gap-2 text-primary">
                      <Calendar className="h-4 w-4" />
                      Schedule Call/Callback
                    </CardTitle>
                  </CardHeader>
                  
                  <CardContent className="p-4">
                    <form onSubmit={handleScheduleCall} className="flex flex-wrap items-end gap-3">
                      <div className="flex-1 min-w-[140px] space-y-1">
                        <label className="text-[9px] font-bold uppercase text-muted-foreground">Pick Date</label>
                        <Input
                          type="date"
                          value={schedulerDate}
                          onChange={(e) => setSchedulerDate(e.target.value)}
                          className="h-9 text-xs bg-white"
                          required
                        />
                      </div>

                      <div className="flex-1 min-w-[120px] space-y-1">
                        <label className="text-[9px] font-bold uppercase text-muted-foreground">Time (Optional)</label>
                        <Input
                          type="time"
                          value={schedulerTime}
                          onChange={(e) => setSchedulerTime(e.target.value)}
                          className="h-9 text-xs bg-white"
                        />
                      </div>

                      <Button type="submit" size="sm" className="h-9 font-bold gap-1 cursor-pointer">
                        <Clock className="h-3.5 w-3.5" />
                        Schedule Call
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                {/* Add Note Card */}
                <Card className="border border-border/80 shadow-sm">
                  <CardHeader className="bg-muted/40 border-b py-3 px-4">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-primary" />
                      Add General Note or Call Log
                    </CardTitle>
                  </CardHeader>
                  
                  <CardContent className="p-4">
                    <form onSubmit={handleAddNote} className="space-y-3">
                      <Textarea
                        placeholder="Log generic info, internal reminders, or general customer status details..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        rows={2}
                        className="resize-none text-xs leading-relaxed"
                        required
                      />
                      
                      <div className="flex items-center justify-between gap-3 pt-2 border-t">
                        <div className="flex rounded-md border p-0.5 bg-muted/40 text-[10px] font-bold">
                          <button
                            type="button"
                            onClick={() => setNewNoteType("note")}
                            className={`px-3 py-1.5 rounded-sm cursor-pointer transition-all ${
                              newNoteType === "note" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            Add Note
                          </button>
                          <button
                            type="button"
                            onClick={() => setNewNoteType("call")}
                            className={`px-3 py-1.5 rounded-sm cursor-pointer transition-all ${
                              newNoteType === "call" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            Log Call
                          </button>
                        </div>

                        <Button type="submit" size="sm" className="gap-1 font-bold h-8 cursor-pointer text-xs">
                          <Send className="h-3 w-3" />
                          Submit Entry
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>

                {/* Quotation Proposals Manager */}
                <Card className="border border-border/80 shadow-sm">
                  <CardHeader className="bg-muted/40 border-b py-3 px-4 flex flex-row items-center justify-between">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      Quotation Proposals
                    </CardTitle>
                    <Link
                      to="/quotations/new"
                      search={{
                        leadId: lead.id,
                        name: lead.customer,
                        phone: lead.phone,
                        address: lead.address,
                        source: lead.source,
                        referrerName: lead.referrerName || "",
                        referrerPhone: lead.referrerPhone || "",
                        product: lead.product || "",
                      }}
                      className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 h-7 px-3 text-xs font-bold gap-1 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      New Quote
                    </Link>
                  </CardHeader>
                  
                  <CardContent className="p-4 space-y-4">
                    
                    <div className="space-y-2.5">
                      {lead.quotations && lead.quotations.length > 0 ? (
                        lead.quotations.map((qt: any) => (
                          <div key={qt.id} className="rounded-lg border p-3 flex justify-between items-center bg-white shadow-sm hover:bg-muted/5 transition-colors">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-foreground">{qt.id}</span>
                                <Badge variant="secondary" className="text-[9px] font-bold bg-muted text-muted-foreground py-0">
                                  {qt.status}
                                </Badge>
                              </div>
                              <span className="text-[9px] text-muted-foreground font-mono">Date: {qt.date}</span>
                            </div>

                            <div className="text-right">
                              <div className="text-xs font-extrabold text-foreground">₹ {qt.amount.toLocaleString("en-IN")}</div>
                              <Link to="/quotations/$id" params={{ id: qt.id }} className="text-[9px] text-primary font-semibold hover:underline flex items-center gap-0.5 justify-end mt-0.5">
                                View Quote
                                <ExternalLink className="h-2.5 w-2.5" />
                              </Link>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="py-6 text-center border border-dashed rounded-lg text-muted-foreground text-xs italic">
                          No quotations created yet.
                        </div>
                      )}
                    </div>

                  </CardContent>
                </Card>

              </div>
            )}

            {/* TAB 2: History & Logs */}
            {workspaceTab === "history" && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <Card className="border border-border/80 shadow-sm">
                  <CardHeader className="bg-muted/40 border-b py-3 px-4">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Clock className="h-4 w-4 text-primary" />
                      Updated Note & Follow-up History
                    </CardTitle>
                  </CardHeader>
                  
                  <CardContent className="p-4">
                    <div className="space-y-4 relative before:absolute before:left-5 before:top-2 before:bottom-2 before:w-[2px] before:bg-border/60">
                      {lead.notes && lead.notes.map((item: any) => (
                        <div key={item.id} className="flex gap-3.5 items-start relative animate-in fade-in slide-in-from-top-1 duration-150">
                          
                          {/* Icon */}
                          <div className={`h-7 w-7 rounded-full border shrink-0 flex items-center justify-center bg-card shadow-sm z-10 ${
                            item.type === "system"
                              ? "border-primary/20 text-primary"
                              : item.type === "call"
                                ? "border-info/20 text-info"
                                : "border-warning/20 text-warning-foreground"
                          }`}>
                            {item.type === "system" ? <Clock className="h-3 w-3" /> : item.type === "call" ? <Phone className="h-3 w-3" /> : <MessageSquare className="h-3 w-3" />}
                          </div>

                          {/* Log Box */}
                          <div className="rounded-lg border bg-card p-3 shadow-sm flex-1 space-y-0.5">
                            <div className="flex items-center justify-between text-[9px] font-bold">
                              <span className="text-foreground">
                                {item.type === "system" ? "SYSTEM AUDIT" : item.type === "call" ? "CALL LOG" : "INTERACTION NOTE"}
                              </span>
                              <span className="text-muted-foreground font-mono font-medium">{item.date}</span>
                            </div>
                            <p className="text-xs text-muted-foreground leading-relaxed mt-0.5 font-medium">
                              {item.content}
                            </p>
                          </div>

                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

          </div>
        </div>

      </div>
    </AppShell>
  );
}
