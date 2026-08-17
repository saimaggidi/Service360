import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { customers } from "@/lib/mock-data";
import { leadRows } from "./leads";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge, AddDrawer, Field } from "@/components/data-primitives";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Search,
  PhoneCall,
  Calendar,
  MessageSquare,
  Mail,
  Plus,
  Eye,
  CheckCircle2,
  AlertCircle,
  X,
  User,
  Clock,
  ExternalLink,
} from "lucide-react";

export const Route = createFileRoute("/follow-ups")({
  component: FollowUpsPage,
});

export interface FollowUpRecord {
  id: string;
  customerName: string;
  phone: string;
  productInterest: string;
  type: string; // e.g. "Call", "WhatsApp", "Email", "In-person"
  dateTime: string;
  status: "Scheduled" | "Missed" | "Completed" | "Pending";
  outcome?: string;
  notes?: string;
  address?: string;
}

const initialFollowUps: FollowUpRecord[] = [
  {
    id: "FU-1001",
    customerName: "Acme Manufacturing",
    phone: "+91 98450 12345",
    productInterest: "Kent Elite II 50 LPH",
    type: "Call",
    dateTime: "2026-08-15 10:30",
    status: "Completed",
    outcome: "Called and shared pricing details. Customer requested quotation.",
    notes: "Follow up about RO system replacement order.",
    address: "Peenya Industrial Area, Bengaluru"
  },
  {
    id: "FU-1002",
    customerName: "Ramesh Sharma",
    phone: "+91 98451 22334",
    productInterest: "75 GPD Membrane Filter",
    type: "WhatsApp",
    dateTime: "2026-08-14 11:00",
    status: "Missed",
    outcome: "",
    notes: "Direct counter purchase followup on installation feedback.",
    address: "Flat 302, Green Glen Layout, Bellandur, Bengaluru"
  },
  {
    id: "FU-1003",
    customerName: "Sunrise Hospital",
    phone: "+91 99887 65432",
    productInterest: "UV Sterilizer Commercial",
    type: "In-person",
    dateTime: "2026-08-16 14:00",
    status: "Scheduled",
    outcome: "",
    notes: "Site inspection callback.",
    address: "Marathahalli Ring Road, Bengaluru"
  },
  {
    id: "FU-1004",
    customerName: "Metro Residency",
    phone: "+91 98450 99876",
    productInterest: "AMC Contract Renewal",
    type: "Email",
    dateTime: "2026-08-15 15:30",
    status: "Pending",
    outcome: "",
    notes: "Send renewal proposal details under standard pricing plan.",
    address: "Koramangala 5th Block, Bengaluru"
  }
];

export function FollowUpsPage() {
  const [records, setRecords] = useState<FollowUpRecord[]>(initialFollowUps);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  
  // Drawer state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newProduct, setNewProduct] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [newType, setNewType] = useState("Call");
  const [newNotes, setNewNotes] = useState("");

  const [selectionMode, setSelectionMode] = useState<"lead" | "customer" | "manual">("lead");
  const [selectedEntityId, setSelectedEntityId] = useState("");

  const handleSelectionModeChange = (mode: "lead" | "customer" | "manual") => {
    setSelectionMode(mode);
    setSelectedEntityId("");
    setNewCustomerName("");
    setNewPhone("");
    setNewProduct("");
    setNewAddress("");
  };

  const handleEntitySelect = (id: string) => {
    setSelectedEntityId(id);
    if (selectionMode === "lead") {
      const lead = leadRows.find((l) => l.id === id);
      if (lead) {
        setNewCustomerName(lead.customer);
        setNewPhone(lead.phone);
        setNewProduct(lead.product);
        setNewAddress(lead.address);
      }
    } else if (selectionMode === "customer") {
      const customerObj = customers.find((c) => c.id === id);
      if (customerObj) {
        setNewCustomerName(customerObj.name);
        setNewPhone(customerObj.phone);
        setNewProduct(customerObj.industry || "Water Purifier Service");
        setNewAddress(customerObj.city || "Bengaluru");
      }
    }
  };

  // Outcome logger state
  const [activeLogItem, setActiveLogItem] = useState<FollowUpRecord | null>(null);
  const [outcomeType, setOutcomeType] = useState("Completed");
  const [outcomeRemarks, setOutcomeRemarks] = useState("");
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");

  // Details pop-up
  const [activeDetailItem, setActiveDetailItem] = useState<FollowUpRecord | null>(null);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchQ =
        r.customerName.toLowerCase().includes(q.toLowerCase()) ||
        r.phone.includes(q) ||
        r.id.toLowerCase().includes(q.toLowerCase());
        
      const matchStatus =
        statusFilter === "All" || r.status === statusFilter;
        
      const matchType =
        typeFilter === "All" || r.type === typeFilter;
        
      return matchQ && matchStatus && matchType;
    });
  }, [records, q, statusFilter, typeFilter]);

  const stats = useMemo(() => {
    return {
      total: records.length,
      scheduled: records.filter((r) => r.status === "Scheduled").length,
      missed: records.filter((r) => r.status === "Missed").length,
      completed: records.filter((r) => r.status === "Completed").length,
      pending: records.filter((r) => r.status === "Pending").length,
    };
  }, [records]);

  const handleSaveFollowUp = () => {
    if (!newCustomerName || !newPhone || !newDate || !newTime) {
      toast.error("Please fill in all required fields.");
      return;
    }
    const newRecord: FollowUpRecord = {
      id: `FU-${1000 + records.length + 1}`,
      customerName: newCustomerName,
      phone: newPhone,
      productInterest: newProduct || "General Inquiry",
      type: newType,
      dateTime: `${newDate} ${newTime}`,
      status: "Scheduled",
      notes: newNotes,
      address: newAddress,
    };
    setRecords([newRecord, ...records]);
    setIsAddOpen(false);
    toast.success(`Follow-up schedule created for ${newCustomerName}`);
    
    // Reset fields
    setNewCustomerName("");
    setNewPhone("");
    setNewProduct("");
    setNewAddress("");
    setNewDate("");
    setNewTime("");
    setNewType("Call");
    setNewNotes("");
    setSelectedEntityId("");
  };

  const handleOpenLogOutcome = (r: FollowUpRecord) => {
    setActiveLogItem(r);
    setOutcomeType("Completed");
    setOutcomeRemarks("");
    setRescheduleDate("");
    setRescheduleTime("");
  };

  const handleSaveOutcome = () => {
    if (!activeLogItem) return;
    if (!outcomeRemarks) {
      toast.error("Please enter outcome remarks.");
      return;
    }

    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== activeLogItem.id) return r;
        if (outcomeType === "Rescheduled") {
          return {
            ...r,
            status: "Scheduled",
            dateTime: `${rescheduleDate} ${rescheduleTime}`,
            outcome: `Rescheduled outcome logged: ${outcomeRemarks}`,
          };
        } else {
          return {
            ...r,
            status: outcomeType as any,
            outcome: outcomeRemarks,
          };
        }
      })
    );

    toast.success(`Outcome details logged for ${activeLogItem.customerName}`);
    setActiveLogItem(null);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "Call":
        return <PhoneCall className="h-3.5 w-3.5" />;
      case "WhatsApp":
        return <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />;
      case "Email":
        return <Mail className="h-3.5 w-3.5 text-blue-600" />;
      default:
        return <User className="h-3.5 w-3.5 text-indigo-600" />;
    }
  };

  return (
    <AppShell
      title="Follow-ups"
      subtitle="Schedule, track, and log follow-up actions with your pipeline leads and registered customers"
      actions={
        <AddDrawer
          title="New Follow-up Call"
          description="Create a new scheduled follow-up request"
          submitLabel="Create Call"
          onSave={handleSaveFollowUp}
          onCancel={() => setIsAddOpen(false)}
          open={isAddOpen}
          onOpenChange={setIsAddOpen}
          trigger={
            <Button size="sm" className="cursor-pointer gap-1.5 font-bold">
              <Plus className="h-4 w-4" /> New Follow-up
            </Button>
          }
        >
          <Field label="Choose Entity Source">
            <div className="flex gap-2">
              <Button
                type="button"
                variant={selectionMode === "lead" ? "default" : "outline"}
                size="sm"
                onClick={() => handleSelectionModeChange("lead")}
                className="flex-1 text-xs cursor-pointer"
              >
                Lead Directory
              </Button>
              <Button
                type="button"
                variant={selectionMode === "customer" ? "default" : "outline"}
                size="sm"
                onClick={() => handleSelectionModeChange("customer")}
                className="flex-1 text-xs cursor-pointer"
              >
                Onboarded Customers
              </Button>
              <Button
                type="button"
                variant={selectionMode === "manual" ? "default" : "outline"}
                size="sm"
                onClick={() => handleSelectionModeChange("manual")}
                className="flex-1 text-xs cursor-pointer"
              >
                Manual Entry
              </Button>
            </div>
          </Field>

          {selectionMode !== "manual" ? (
            <Field label={`Select ${selectionMode === "lead" ? "Lead" : "Customer"}`} required>
              <Select value={selectedEntityId} onValueChange={handleEntitySelect}>
                <SelectTrigger>
                  <SelectValue placeholder={`Select a ${selectionMode === "lead" ? "lead" : "customer"}...`} />
                </SelectTrigger>
                <SelectContent>
                  {selectionMode === "lead" ? (
                    leadRows.map((lead) => (
                      <SelectItem key={lead.id} value={lead.id}>
                        {lead.customer} ({lead.product})
                      </SelectItem>
                    ))
                  ) : (
                    customers.map((cust) => (
                      <SelectItem key={cust.id} value={cust.id}>
                        {cust.name} ({cust.contact})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </Field>
          ) : (
            <Field label="Customer / Lead Name" required>
              <Input
                placeholder="e.g. Acme Industries"
                value={newCustomerName}
                onChange={(e) => setNewCustomerName(e.target.value)}
              />
            </Field>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone Number" required>
              <Input
                placeholder="e.g. +91 9900..."
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
              />
            </Field>
            <Field label="Product/SLA Interest">
              <Input
                placeholder="e.g. RO Filter"
                value={newProduct}
                onChange={(e) => setNewProduct(e.target.value)}
              />
            </Field>
          </div>

          <Field label="Address / Location Details">
            <Input
              placeholder="e.g. Plot 12, Whitefield, Bengaluru"
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Callback Date" required>
              <Input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
            </Field>
            <Field label="Callback Time" required>
              <Input
                type="text"
                placeholder="e.g. 11:30"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Follow-up Channel">
            <Select value={newType} onValueChange={setNewType}>
              <SelectTrigger>
                <SelectValue placeholder="Call" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Call">Call</SelectItem>
                <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                <SelectItem value="Email">Email</SelectItem>
                <SelectItem value="In-person">In-person Visit</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Special Instructions / Notes">
            <Textarea
              placeholder="Mention any notes here..."
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              rows={3}
            />
          </Field>
        </AddDrawer>
      }
    >
      {/* Stat indicators */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <Card className="border-border/70 p-3 flex flex-col justify-between shadow-xs">
          <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Total Actions</span>
          <span className="text-xl font-bold mt-1 text-slate-800">{stats.total}</span>
        </Card>
        <Card className="border-border/70 p-3 flex flex-col justify-between shadow-xs">
          <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Scheduled</span>
          <span className="text-xl font-bold mt-1 text-primary">{stats.scheduled}</span>
        </Card>
        <Card className="border-border/70 p-3 flex flex-col justify-between shadow-xs">
          <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Missed</span>
          <span className="text-xl font-bold mt-1 text-destructive">{stats.missed}</span>
        </Card>
        <Card className="border-border/70 p-3 flex flex-col justify-between shadow-xs">
          <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Completed</span>
          <span className="text-xl font-bold mt-1 text-success">{stats.completed}</span>
        </Card>
        <Card className="border-border/70 p-3 flex flex-col justify-between shadow-xs">
          <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Pending Mail</span>
          <span className="text-xl font-bold mt-1 text-info">{stats.pending}</span>
        </Card>
      </div>

      {/* Toolbar filters */}
      <div className="mt-4 rounded-xl border bg-card p-3.5 shadow-xs border-border/70">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by customer name, phone, ID..."
              className="h-10 border-transparent bg-muted/40 focus:border-border/50 pl-9 rounded-md"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40 h-10">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Statuses</SelectItem>
                <SelectItem value="Scheduled">Scheduled</SelectItem>
                <SelectItem value="Missed">Missed</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-40 h-10">
                <SelectValue placeholder="All Channels" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Channels</SelectItem>
                <SelectItem value="Call">Call</SelectItem>
                <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                <SelectItem value="Email">Email</SelectItem>
                <SelectItem value="In-person">In-person</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Table view */}
      <div className="mt-4 rounded-xl border bg-card shadow-xs overflow-hidden border-border/70">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                <th className="px-4 py-3 font-medium">Follow-up ID</th>
                <th className="px-4 py-3 font-medium">Customer / Lead</th>
                <th className="px-4 py-3 font-medium">Channel</th>
                <th className="px-4 py-3 font-medium">Product / Inquiry</th>
                <th className="px-4 py-3 font-medium">Scheduled Date</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((r, i) => (
                <tr key={i} className="border-b last:border-0 hover:bg-muted/10">
                  <td className="px-4 py-3 font-mono font-bold text-primary">{r.id}</td>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-slate-900 block">{r.customerName}</span>
                    <span className="text-xs text-muted-foreground block font-mono">{r.phone}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1.5 text-xs text-slate-700">
                      {getIcon(r.type)}
                      {r.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">{r.productInterest}</td>
                  <td className="px-4 py-3 text-muted-foreground font-medium">{r.dateTime}</td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={
                        r.status === "Completed"
                          ? "success"
                          : r.status === "Scheduled"
                            ? "primary"
                            : r.status === "Pending"
                              ? "info"
                              : "destructive"
                      }
                    >
                      {r.status}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-center flex items-center justify-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveDetailItem(r)}
                      className="h-8 w-8 p-0 hover:bg-muted rounded-full cursor-pointer"
                      title="View Details"
                    >
                      <Eye className="h-4 w-4 text-primary" />
                    </Button>
                    {(r.status === "Scheduled" || r.status === "Missed" || r.status === "Pending") && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenLogOutcome(r)}
                        className="h-8 w-8 p-0 hover:bg-muted text-emerald-600 hover:text-emerald-700 rounded-full cursor-pointer"
                        title="Log Outcome"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-muted-foreground italic">
                    No follow-up actions found matching filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Outcome Logger Dialog */}
      <Dialog
        open={!!activeLogItem}
        onOpenChange={(open) => !open && setActiveLogItem(null)}
      >
        <DialogContent className="sm:max-w-md p-5 bg-card border-border">
          <DialogHeader>
            <DialogTitle>Log Follow-up Outcome</DialogTitle>
            <DialogDescription>
              Record the outcome of call <span className="font-bold font-mono text-primary">{activeLogItem?.id}</span>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3 text-xs">
            <div className="space-y-1">
              <Label>Lead Name</Label>
              <Input value={activeLogItem?.customerName || ""} disabled className="bg-muted" />
            </div>

            <div className="space-y-1">
              <Label>Outcome Status</Label>
              <Select value={outcomeType} onValueChange={setOutcomeType}>
                <SelectTrigger>
                  <SelectValue placeholder="Completed" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Completed">Completed (Close Call)</SelectItem>
                  <SelectItem value="Rescheduled">Reschedule Call</SelectItem>
                  <SelectItem value="Missed">Missed Callback</SelectItem>
                  <SelectItem value="Pending">Pending Action</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {outcomeType === "Rescheduled" && (
              <div className="grid grid-cols-2 gap-3 animate-in fade-in duration-200">
                <div className="space-y-1">
                  <Label>New Date</Label>
                  <Input 
                    type="date" 
                    value={rescheduleDate} 
                    onChange={(e) => setRescheduleDate(e.target.value)} 
                  />
                </div>
                <div className="space-y-1">
                  <Label>New Time</Label>
                  <Input 
                    type="text" 
                    placeholder="e.g. 10:30" 
                    value={rescheduleTime} 
                    onChange={(e) => setRescheduleTime(e.target.value)} 
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <Label>Outcome Remarks / Details</Label>
              <Textarea
                placeholder="Log customer response details..."
                value={outcomeRemarks}
                onChange={(e) => setOutcomeRemarks(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setActiveLogItem(null)}>Cancel</Button>
            <Button 
              onClick={handleSaveOutcome}
              disabled={!outcomeRemarks || (outcomeType === "Rescheduled" && (!rescheduleDate || !rescheduleTime))}
            >
              Confirm Log
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Details View Dialog */}
      <Dialog
        open={!!activeDetailItem}
        onOpenChange={(open) => !open && setActiveDetailItem(null)}
      >
        <DialogContent className="sm:max-w-md p-5 bg-card border-border">
          <DialogHeader>
            <DialogTitle>Follow-up Action Details</DialogTitle>
            <DialogDescription>
              Logging history for follow-up record <span className="font-bold font-mono text-primary">{activeDetailItem?.id}</span>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3 text-xs">
            <div className="grid grid-cols-2 gap-3 border-b pb-3">
              <div>
                <span className="text-muted-foreground block font-medium">Customer Name</span>
                <span className="font-semibold text-slate-900 text-sm">{activeDetailItem?.customerName}</span>
              </div>
              <div>
                <span className="text-muted-foreground block font-medium">Phone</span>
                <span className="font-semibold text-slate-900 font-mono">{activeDetailItem?.phone}</span>
              </div>
            </div>

            {activeDetailItem?.address && (
              <div className="border-b pb-3">
                <span className="text-muted-foreground block font-medium">Address / Location Details</span>
                <span className="font-semibold text-slate-900">{activeDetailItem.address}</span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3 border-b pb-3">
              <div>
                <span className="text-muted-foreground block font-medium">Channel</span>
                <span className="font-semibold text-slate-900 flex items-center gap-1 mt-0.5">
                  {activeDetailItem && getIcon(activeDetailItem.type)}
                  {activeDetailItem?.type}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block font-medium">Inquiry Interest</span>
                <span className="font-semibold text-slate-900">{activeDetailItem?.productInterest}</span>
              </div>
              <div>
                <span className="text-muted-foreground block font-medium">Callback Time</span>
                <span className="font-semibold text-slate-900">{activeDetailItem?.dateTime}</span>
              </div>
            </div>

            <div className="border-b pb-3">
              <span className="text-muted-foreground block font-medium">Initial Instructions</span>
              <p className="mt-1 text-slate-700 bg-muted/20 p-2 rounded">
                {activeDetailItem?.notes || "No special instructions logged."}
              </p>
            </div>

            <div>
              <span className="text-muted-foreground block font-medium">Outcome Remarks</span>
              <p className="mt-1 font-semibold text-slate-900 bg-muted/40 p-2.5 rounded italic">
                {activeDetailItem?.outcome || "Waiting for follow-up completion details."}
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button onClick={() => setActiveDetailItem(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
