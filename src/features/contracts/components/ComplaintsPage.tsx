import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge, AddDrawer, Field } from "@/components/data-primitives";
import { FilterToggleButton, FilterExpandablePanel, FilterField } from "@/components/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { complaints, customers } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useState, useMemo, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { MessageSquareWarning, AlertOctagon, CheckCircle, Timer, Plus, Clock, Users, User, ArrowUpRight, Search } from "lucide-react";


function pTone(p: string): any {
  return p === "Critical" ? "destructive" : p === "High" ? "warning" : "info";
}
function sTone(s: string): any {
  return s === "Resolved"
    ? "success"
    : s === "In Progress"
      ? "info"
      : s === "Open"
        ? "warning"
        : "primary";
}

export function ComplaintsPage() {
  const [complaintsList, setComplaintsList] = useState<any[]>(() => {
    if (typeof window === "undefined") return complaints;
    const saved = localStorage.getItem("complaints_list_data");
    return saved ? JSON.parse(saved) : complaints;
  });

  const [q, setQ] = useState("");
  const [statusSelectFilter, setStatusSelectFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  const activeFilterCount = statusSelectFilter !== "all" ? 1 : 0;

  // Drawer / Dialog states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [assigningComplaint, setAssigningComplaint] = useState<any | null>(null);
  const [selectedAgent, setSelectedAgent] = useState("");
  const [detailComplaint, setDetailComplaint] = useState<any | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // New Form Fields
  const [newCustomer, setNewCustomer] = useState("");
  const [newSubject, setNewSubject] = useState("");
  const [newPriority, setNewPriority] = useState("Medium");
  const [newCategory, setNewCategory] = useState("General");
  const [newDescription, setNewDescription] = useState("");
  const [newAssignee, setNewAssignee] = useState("Unassigned");

  // Edit Fields
  const [editSubject, setEditSubject] = useState("");
  const [editCustomer, setEditCustomer] = useState("");
  const [editPriority, setEditPriority] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editAssignee, setEditAssignee] = useState("");
  const [editStatus, setEditStatus] = useState("");
  const [editRemarks, setEditRemarks] = useState("");

  // Search filtered rows
  const rows = useMemo(() => {
    return complaintsList.filter((c) => {
      if (!c) return false;
      if (statusSelectFilter !== "all" && c.status !== statusSelectFilter) {
        return false;
      }
      const term = q.trim().toLowerCase();
      return (
        !term ||
        c.id.toLowerCase().includes(term) ||
        c.customer.toLowerCase().includes(term) ||
        c.subject.toLowerCase().includes(term) ||
        (c.assignee && c.assignee.toLowerCase().includes(term))
      );
    });
  }, [complaintsList, q, statusSelectFilter]);

  // Dynamic status counters
  const stats = useMemo(() => {
    return {
      open: complaintsList.filter(c => c.status !== "Resolved" && c.status !== "Cancelled").length,
      critical: complaintsList.filter(c => c.priority === "Critical" && c.status !== "Resolved" && c.status !== "Cancelled").length,
      resolved: complaintsList.filter(c => c.status === "Resolved").length,
    };
  }, [complaintsList]);

  // Raise Complaint Save
  const handleCreateComplaint = () => {
    if (!newCustomer.trim() || !newSubject.trim()) {
      toast.error("Please enter both a customer name and a subject.");
      return;
    }
    const newId = `CMP-${Math.floor(7700 + Math.random() * 900)}`;
    const newComplaint = {
      id: newId,
      customer: newCustomer.trim(),
      subject: newSubject.trim(),
      priority: newPriority,
      category: newCategory.trim() || "General",
      description: newDescription.trim(),
      assignee: newAssignee,
      status: newAssignee === "Unassigned" ? "Open" : "In Progress",
      raised: "Just now",
      sla: "12 hrs left",
      remarks: ""
    };

    const updated = [newComplaint, ...complaintsList];
    setComplaintsList(updated);
    localStorage.setItem("complaints_list_data", JSON.stringify(updated));
    setIsAddOpen(false);

    // Reset Form fields
    setNewCustomer("");
    setNewSubject("");
    setNewPriority("Medium");
    setNewCategory("General");
    setNewDescription("");
    setNewAssignee("Unassigned");

    toast.success(`Complaint ${newId} raised successfully!`);
  };

  // Open Details Modal
  const handleOpenDetails = (c: any) => {
    setDetailComplaint(c);
    setEditSubject(c.subject || "");
    setEditCustomer(c.customer || "");
    setEditPriority(c.priority || "Medium");
    setEditCategory(c.category || "General");
    setEditDescription(c.description || "");
    setEditAssignee(c.assignee || "Unassigned");
    setEditStatus(c.status || "Open");
    setEditRemarks(c.remarks || "");
    setIsEditing(false);
  };

  // Save Assignment Dialog
  const handleSaveAssignment = () => {
    if (!assigningComplaint || !selectedAgent) return;
    const updated = complaintsList.map((c) => {
      if (c.id === assigningComplaint.id) {
        return {
          ...c,
          assignee: selectedAgent,
          status: c.status === "Open" ? "In Progress" : c.status,
        };
      }
      return c;
    });
    setComplaintsList(updated);
    localStorage.setItem("complaints_list_data", JSON.stringify(updated));
    setAssigningComplaint(null);
    setSelectedAgent("");
    toast.success(`Complaint ${assigningComplaint.id} assigned to ${selectedAgent}.`);
  };

  // Save Details Edits
  const handleSaveDetailsEdits = () => {
    if (!detailComplaint) return;
    const updated = complaintsList.map((c) => {
      if (c.id === detailComplaint.id) {
        const item = {
          ...c,
          subject: editSubject,
          customer: editCustomer,
          priority: editPriority,
          category: editCategory,
          description: editDescription,
          assignee: editAssignee,
          status: editStatus,
          remarks: editRemarks,
        };
        setDetailComplaint(item);
        return item;
      }
      return c;
    });
    setComplaintsList(updated);
    localStorage.setItem("complaints_list_data", JSON.stringify(updated));
    setIsEditing(false);
    toast.success(`Complaint ${detailComplaint.id} details saved.`);
  };

  // Quick Resolve status update
  const handleQuickResolve = () => {
    if (!detailComplaint) return;
    const updated = complaintsList.map((c) => {
      if (c.id === detailComplaint.id) {
        const item = { ...c, status: "Resolved", remarks: editRemarks || c.remarks };
        setDetailComplaint(item);
        return item;
      }
      return c;
    });
    setComplaintsList(updated);
    localStorage.setItem("complaints_list_data", JSON.stringify(updated));
    setEditStatus("Resolved");
    toast.success(`Complaint ${detailComplaint.id} marked as Resolved!`);
  };

  // Delete Complaint
  const handleDeleteComplaint = () => {
    if (!detailComplaint) return;
    const updated = complaintsList.filter(c => c.id !== detailComplaint.id);
    setComplaintsList(updated);
    localStorage.setItem("complaints_list_data", JSON.stringify(updated));
    setDetailComplaint(null);
    toast.success(`Complaint deleted successfully.`);
  };

  return (
    <AppShell
      title="Complaints"
      subtitle={`${stats.open} open · SLA compliance 94.2%`}
      actions={
        <AddDrawer
          title="Raise Complaint"
          open={isAddOpen}
          onOpenChange={setIsAddOpen}
          onSave={handleCreateComplaint}
          onCancel={() => setIsAddOpen(false)}
          trigger={
            <Button size="sm" onClick={() => setIsAddOpen(true)} className="cursor-pointer font-bold bg-primary text-white hover:bg-primary/95">
              <Plus className="h-4 w-4" />
              New Complaint
            </Button>
          }
        >
          {/* Customer Dropdown Datalist selection or custom typing */}
          <Field label="Customer" required>
            <Input
              list="customers-datalist"
              placeholder="Select or type customer name"
              value={newCustomer}
              onChange={(e) => setNewCustomer(e.target.value)}
              className="h-10 bg-background"
            />
            <datalist id="customers-datalist">
              {customers.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
          </Field>

          <Field label="Subject" required>
            <Input
              placeholder="Brief description"
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              className="h-10 bg-background"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Priority">
              <Select value={newPriority} onValueChange={setNewPriority}>
                <SelectTrigger className="h-10 bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Category">
              <Input
                placeholder="Product / Service"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="h-10 bg-background"
              />
            </Field>
          </div>

          <Field label="Description" required>
            <Textarea
              placeholder="Detailed description…"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              rows={4}
              className="bg-background resize-none"
            />
          </Field>

          {/* Assign To Dropdown list for existing agents list */}
          <Field label="Assign To Agent">
            <Select value={newAssignee} onValueChange={setNewAssignee}>
              <SelectTrigger className="h-10 bg-background">
                <SelectValue placeholder="Select Agent" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Unassigned">Unassigned (Queue)</SelectItem>
                <SelectItem value="Rahul Sharma">Rahul Sharma</SelectItem>
                <SelectItem value="Priya Nair">Priya Nair</SelectItem>
                <SelectItem value="Ahmed Khan">Ahmed Khan</SelectItem>
                <SelectItem value="Sneha Iyer">Sneha Iyer</SelectItem>
                <SelectItem value="Vikram Rao">Vikram Rao</SelectItem>
                <SelectItem value="Anita Desai">Anita Desai</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </AddDrawer>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Open Complaints" value={String(stats.open)} icon={MessageSquareWarning} tone="warning" />
        <StatCard label="Critical" value={String(stats.critical)} hint="Escalated" icon={AlertOctagon} tone="destructive" />
        <StatCard label="Resolved (MTD)" value={String(stats.resolved)} icon={CheckCircle} tone="success" />
        <StatCard label="Avg Resolution" value="4.2 hrs" hint="Target 6 hrs" icon={Timer} tone="info" />
      </div>

      {/* Search and Expandable Filter Controls */}
      <div className="mt-5 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search complaints, customer or agent…"
              className="h-10 rounded-full border-border pl-9"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />
          </div>
        </div>

        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          onReset={() => setStatusSelectFilter("all")}
          cols={1}
        >
          <FilterField label="Status">
            <Select value={statusSelectFilter} onValueChange={setStatusSelectFilter}>
              <SelectTrigger className="w-full h-9 bg-background">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Open">Open</SelectItem>
                <SelectItem value="Assigned">Assigned</SelectItem>
                <SelectItem value="In Progress">In Progress</SelectItem>
                <SelectItem value="Resolved">Resolved</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      <div className="mt-4 space-y-2.5 font-sans">
        {rows.map((c) => (
          <Card
            key={c.id}
            className="group border-border/70 shadow-[var(--shadow-elegant)] transition-all hover:border-primary/30"
          >
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
              <div className="grid grid-cols-[1fr_auto] items-start gap-3 sm:flex sm:flex-wrap sm:items-center min-w-0 flex-1">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-primary font-bold">{c.id}</span>
                    <StatusBadge tone={pTone(c.priority)}>{c.priority}</StatusBadge>
                    <StatusBadge tone={sTone(c.status)}>{c.status}</StatusBadge>
                  </div>
                  <div className="mt-1 font-medium">{c.subject}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {c.customer} · Assigned to {c.assignee} · {c.raised}
                  </div>
                </div>
                <div className="text-right">
                  <div className="inline-flex items-center gap-1 text-xs font-medium text-warning-foreground bg-warning/25 rounded-full px-2 py-0.5">
                    <Clock className="h-3 w-3" />
                    {c.sla}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setAssigningComplaint(c)} className="cursor-pointer h-8 text-xs font-bold border-slate-200">
                  Assign
                </Button>
                <Button size="sm" onClick={() => handleOpenDetails(c)} className="cursor-pointer h-8 text-xs font-bold bg-primary text-white">Open</Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {rows.length === 0 && (
          <div className="p-10 text-center text-muted-foreground border rounded-xl bg-card italic text-xs">
            No complaints matching the search query are currently raised.
          </div>
        )}
      </div>

      {/* Assign Agent Dialog Modal */}
      <Dialog open={!!assigningComplaint} onOpenChange={(v) => !v && setAssigningComplaint(null)}>
        <DialogContent className="sm:max-w-sm bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-black text-sm text-foreground">Assign Dispatch Agent</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Select a field engineer or service coordinator to assign to {assigningComplaint?.id}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <Select value={selectedAgent} onValueChange={setSelectedAgent}>
              <SelectTrigger className="w-full bg-background h-10">
                <SelectValue placeholder="Select Technician / Agent" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Rahul Sharma">Rahul Sharma</SelectItem>
                <SelectItem value="Priya Nair">Priya Nair</SelectItem>
                <SelectItem value="Ahmed Khan">Ahmed Khan</SelectItem>
                <SelectItem value="Sneha Iyer">Sneha Iyer</SelectItem>
                <SelectItem value="Vikram Rao">Vikram Rao</SelectItem>
                <SelectItem value="Anita Desai">Anita Desai</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="outline" size="sm" onClick={() => setAssigningComplaint(null)} className="cursor-pointer h-8.5 font-bold text-xs">Cancel</Button>
              <Button size="sm" onClick={handleSaveAssignment} disabled={!selectedAgent} className="cursor-pointer h-8.5 font-bold text-xs bg-primary text-white">Confirm</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Complaint Details View & Edit Dialog Modal */}
      <Dialog open={!!detailComplaint} onOpenChange={(v) => !v && setDetailComplaint(null)}>
        <DialogContent className="sm:max-w-md bg-card border-border overflow-y-auto max-h-[90vh]">
          <DialogHeader className="pb-3 border-b">
            <div className="flex justify-between items-center pr-6">
              <DialogTitle className="font-black text-base text-foreground flex items-center gap-1.5">
                <MessageSquareWarning className="h-5 w-5 text-primary shrink-0" />
                Complaint Details
              </DialogTitle>
              {detailComplaint && (
                <Badge className={cn(
                  "border-0 text-[10px] font-bold px-2 py-0.5",
                  detailComplaint.priority === "Critical" ? "bg-red-100 text-red-800" :
                  detailComplaint.priority === "High" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"
                )}>
                  {detailComplaint.priority} Priority
                </Badge>
              )}
            </div>
          </DialogHeader>

          {detailComplaint && (
            <div className="space-y-4 py-2">
              {isEditing ? (
                // Edit Mode Form fields
                <div className="space-y-3 rounded-lg border p-4 bg-muted/10 text-xs">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Subject</label>
                    <Input value={editSubject} onChange={(e) => setEditSubject(e.target.value)} className="h-9 bg-background" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Customer Name</label>
                    <Input value={editCustomer} onChange={(e) => setEditCustomer(e.target.value)} className="h-9 bg-background" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Priority</label>
                      <Select value={editPriority} onValueChange={setEditPriority}>
                        <SelectTrigger className="h-9 bg-background"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Low">Low</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="High">High</SelectItem>
                          <SelectItem value="Critical">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Category</label>
                      <Input value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className="h-9 bg-background" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Assigned Agent</label>
                    <Select value={editAssignee} onValueChange={setEditAssignee}>
                      <SelectTrigger className="h-9 bg-background"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Unassigned">Unassigned (Queue)</SelectItem>
                        <SelectItem value="Rahul Sharma">Rahul Sharma</SelectItem>
                        <SelectItem value="Priya Nair">Priya Nair</SelectItem>
                        <SelectItem value="Ahmed Khan">Ahmed Khan</SelectItem>
                        <SelectItem value="Sneha Iyer">Sneha Iyer</SelectItem>
                        <SelectItem value="Vikram Rao">Vikram Rao</SelectItem>
                        <SelectItem value="Anita Desai">Anita Desai</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Description</label>
                    <Textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} rows={3} className="bg-background resize-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Coordination Notes / Remarks</label>
                    <Textarea value={editRemarks} onChange={(e) => setEditRemarks(e.target.value)} rows={2} className="bg-background resize-none" placeholder="Add resolutions or status details..." />
                  </div>
                  <div className="flex gap-2 pt-2 border-t">
                    <Button variant="outline" size="sm" onClick={() => setIsEditing(false)} className="flex-1 cursor-pointer h-8.5 font-bold text-xs">Cancel</Button>
                    <Button size="sm" onClick={handleSaveDetailsEdits} className="flex-1 cursor-pointer h-8.5 font-bold text-xs bg-primary text-white">Save Changes</Button>
                  </div>
                </div>
              ) : (
                // View Mode Detail Cards layout
                <div className="space-y-4 text-xs">
                  <div className="flex justify-between items-center rounded-lg bg-muted/40 p-3 border">
                    <div>
                      <span className="text-[10px] font-bold text-muted-foreground uppercase block">Complaint Ticket ID</span>
                      <span className="text-sm font-mono font-extrabold text-foreground">{detailComplaint.id}</span>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <Select value={editStatus} onValueChange={(val) => {
                        setEditStatus(val);
                        // Save status change immediately
                        const updated = complaintsList.map((c) => {
                          if (c.id === detailComplaint.id) {
                            const item = { ...c, status: val };
                            setDetailComplaint(item);
                            return item;
                          }
                          return c;
                        });
                        setComplaintsList(updated);
                        localStorage.setItem("complaints_list_data", JSON.stringify(updated));
                        toast.success(`Complaint status changed to ${val}.`);
                      }}>
                        <SelectTrigger className="h-7 text-[10px] font-extrabold bg-background border-border shrink-0 py-0 px-2.5">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Open">Open</SelectItem>
                          <SelectItem value="Assigned">Assigned</SelectItem>
                          <SelectItem value="In Progress">In Progress</SelectItem>
                          <SelectItem value="Resolved">Resolved</SelectItem>
                          <SelectItem value="Cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-lg border p-4 bg-muted/5">
                    <div>
                      <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Customer</span>
                      <span className="font-semibold text-foreground text-sm flex items-center gap-1.5 mt-0.5">
                        <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        {detailComplaint.customer}
                      </span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Ticket Subject</span>
                      <span className="font-semibold text-slate-800 mt-0.5 block">{detailComplaint.subject}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 border-t pt-2.5">
                      <div>
                        <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Service Category</span>
                        <span className="font-semibold text-slate-700 mt-0.5 block">{detailComplaint.category || "General"}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Assigned Engineer</span>
                        <span className="font-semibold text-slate-700 mt-0.5 flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          {detailComplaint.assignee || "Unassigned"}
                        </span>
                      </div>
                    </div>
                    {detailComplaint.description && (
                      <div className="border-t pt-2.5">
                        <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Description</span>
                        <p className="text-slate-600 mt-1 leading-relaxed">{detailComplaint.description}</p>
                      </div>
                    )}
                    <div className="border-t pt-2.5">
                      <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Resolution Remarks / Notes</span>
                      {detailComplaint.remarks ? (
                        <p className="text-slate-600 mt-1 leading-relaxed bg-white rounded border p-2 font-mono text-[10px]">{detailComplaint.remarks}</p>
                      ) : (
                        <p className="text-muted-foreground/80 mt-1 italic">No resolution notes are currently added.</p>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2 border-t mt-4 justify-between">
                    <Button variant="destructive" size="sm" onClick={handleDeleteComplaint} className="cursor-pointer h-9 text-xs font-bold px-3">
                      Delete
                    </Button>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setIsEditing(true)} className="cursor-pointer h-9 text-xs font-bold px-3 border-slate-200">
                        Edit details
                      </Button>
                      <Button size="sm" onClick={handleQuickResolve} disabled={detailComplaint.status === "Resolved"} className="cursor-pointer h-9 text-xs font-bold px-4 bg-emerald-600 hover:bg-emerald-700 text-white gap-1">
                        <CheckCircle className="h-3.5 w-3.5" /> Resolve Ticket
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
