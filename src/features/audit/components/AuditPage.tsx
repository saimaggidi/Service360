import { useSearch } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge } from "@/components/data-primitives";
import { FilterToggleButton, FilterExpandablePanel, FilterField, ActiveFilterChips, formatFilterDateLabel, type ActiveFilterChipItem } from "@/components/shared";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { History, ShieldAlert, Fingerprint, FileClock, Search, UserRound, MapPin, Eye } from "lucide-react";

const events = [
  {
    who: "Anika Kapoor",
    role: "Administrator",
    action: "Updated",
    module: "Masters",
    entity: "Tax Master — GST 18%",
    description: "Updated GST rate from 14% to 18% on Tax Master",
    ip: "10.14.2.10",
    when: "2 min ago",
    date: "2026-08-05",
    severity: "info" as const,
    employeeId: "EMP-001",
    branch: "Mumbai HQ",
    device: "Windows Desktop",
    browser: "Chrome 122.0",
    status: "Success",
    oldValue: JSON.stringify({ name: "GST", rate: "14%", status: "Active" }, null, 2),
    newValue: JSON.stringify({ name: "GST", rate: "18%", status: "Active" }, null, 2),
  },
  {
    who: "Rahul Menon",
    role: "Branch Manager",
    action: "Approved",
    module: "Expenses",
    entity: "EXP-7702 — ₹1,240",
    description: "Approved expense invoice EXP-7702 (Unit pricing adjustment for spare parts)",
    ip: "10.14.7.22",
    when: "18 min ago",
    date: "2026-08-05",
    severity: "success" as const,
    employeeId: "EMP-042",
    branch: "Bangalore Office",
    device: "macOS Laptop",
    browser: "Safari 17.2",
    status: "Success",
    oldValue: JSON.stringify({ id: "EXP-7702", status: "Pending Approval", amount: 1240 }, null, 2),
    newValue: JSON.stringify({ id: "EXP-7702", status: "Approved", amount: 1240, approver: "Rahul Menon" }, null, 2),
  },
  {
    who: "Priya Nair",
    role: "Sales Executive",
    action: "Created",
    module: "Quotations",
    entity: "QT-5507 — Techno Systems",
    description: "Created quotation QT-5507 for Techno Systems (5x Service Router, Qty: 5, Unit Price: ₹30,800)",
    ip: "10.14.2.31",
    when: "42 min ago",
    date: "2026-08-05",
    severity: "info" as const,
    employeeId: "EMP-119",
    branch: "Cochin Branch",
    device: "Windows Desktop",
    browser: "Edge 121.0",
    status: "Success",
    oldValue: "— (New Record) —",
    newValue: JSON.stringify({ code: "QT-5507", client: "Techno Systems", items: [{ product: "Service Router", qty: 5, price: 30800 }], total: 154000 }, null, 2),
  },
  {
    who: "System",
    role: "Auto",
    action: "Sent",
    module: "Comms",
    entity: "AMC Renewal Email × 42",
    description: "System automatically dispatched 42 AMC renewal reminder email notices to clients",
    ip: "internal",
    when: "1 h ago",
    date: "2026-08-05",
    severity: "info" as const,
    employeeId: "SYS-BOT",
    branch: "Cloud Server",
    device: "Linux Daemon",
    browser: "Node-cron 20.0",
    status: "Success",
    oldValue: JSON.stringify({ status: "Queued", recipientCount: 42 }, null, 2),
    newValue: JSON.stringify({ status: "Dispatched", recipientCount: 42, statusDate: "2026-08-05T20:00:00Z" }, null, 2),
  },
  {
    who: "Ahmed Khan",
    role: "Service Manager",
    action: "Assigned",
    module: "Services",
    entity: "SR-2044 → Arjun Reddy",
    description: "Assigned service call SR-2044 to technician Arjun Reddy",
    ip: "10.14.8.4",
    when: "1 h ago",
    date: "2026-08-05",
    severity: "info" as const,
    employeeId: "EMP-088",
    branch: "Delhi Noida",
    device: "Android Tablet",
    browser: "Chrome Mobile",
    status: "Success",
    oldValue: JSON.stringify({ id: "SR-2044", technician: "Unassigned", status: "Pending" }, null, 2),
    newValue: JSON.stringify({ id: "SR-2044", technician: "Arjun Reddy", status: "Scheduled" }, null, 2),
  },
  {
    who: "Sneha Iyer",
    role: "Accounts",
    action: "Recorded",
    module: "Payments",
    entity: "PAY-9902 — ₹68,000 UPI",
    description: "Recorded payment of ₹68,000 via UPI for client invoice INV-2033",
    ip: "10.14.2.19",
    when: "2 h ago",
    date: "2026-08-05",
    severity: "success" as const,
    employeeId: "EMP-031",
    branch: "Chennai Branch",
    device: "Windows Desktop",
    browser: "Chrome 122.0",
    status: "Success",
    oldValue: JSON.stringify({ invoice: "INV-2033", amountDue: 68000, status: "Unpaid" }, null, 2),
    newValue: JSON.stringify({ invoice: "INV-2033", amountDue: 0, status: "Paid", paymentRef: "PAY-9902" }, null, 2),
  },
  {
    who: "Ravi Old",
    role: "Sales Executive",
    action: "Failed Login",
    module: "Auth",
    entity: "3 attempts — Ravi Old",
    description: "Failed login attempt: 3 consecutive login failures detected on account Ravi Old",
    ip: "182.14.9.44",
    when: "3 h ago",
    date: "2026-08-04",
    severity: "destructive" as const,
    employeeId: "EMP-902",
    branch: "Kolkata Hub",
    device: "Firefox macOS",
    browser: "Firefox 122.0",
    status: "Failed",
    oldValue: JSON.stringify({ username: "ravi_old", failAttempts: 0 }, null, 2),
    newValue: JSON.stringify({ username: "ravi_old", failAttempts: 3, status: "Locked" }, null, 2),
  },
  {
    who: "Vikram Rao",
    role: "Sales Executive",
    action: "Deleted",
    module: "Leads",
    entity: "LD-2398 — duplicate",
    description: "Deleted duplicate lead record LD-2398 (Prakash Industries)",
    ip: "10.14.6.14",
    when: "5 h ago",
    date: "2026-08-04",
    severity: "warning" as const,
    employeeId: "EMP-055",
    branch: "Hyderabad Branch",
    device: "Windows Desktop",
    browser: "Chrome 122.0",
    status: "Success",
    oldValue: JSON.stringify({ id: "LD-2398", company: "Prakash Industries", leadSource: "Website" }, null, 2),
    newValue: "— (Deleted Record) —",
  },
  {
    who: "Anika Kapoor",
    role: "Administrator",
    action: "Updated",
    module: "Users",
    entity: "Ravi Old — status: Disabled",
    description: "Updated user status for Ravi Old to Disabled due to repeated failed logins",
    ip: "10.14.2.10",
    when: "6 h ago",
    date: "2026-08-04",
    severity: "warning" as const,
    employeeId: "EMP-001",
    branch: "Mumbai HQ",
    device: "Windows Desktop",
    browser: "Chrome 122.0",
    status: "Success",
    oldValue: JSON.stringify({ username: "ravi_old", status: "Active" }, null, 2),
    newValue: JSON.stringify({ username: "ravi_old", status: "Disabled" }, null, 2),
  },
  {
    who: "Sneha Iyer",
    role: "Accounts",
    action: "Updated",
    module: "Billing",
    entity: "INV-8802 — Quantity & Pricing Edit",
    description: "Edited unit price from ₹500 to ₹450 and increased quantity from 10 to 12 on invoice INV-8802",
    ip: "10.14.2.19",
    when: "8 h ago",
    date: "2026-08-04",
    severity: "warning" as const,
    employeeId: "EMP-031",
    branch: "Chennai Branch",
    device: "Windows Desktop",
    browser: "Chrome 122.0",
    status: "Success",
    oldValue: JSON.stringify({ invoiceId: "INV-8802", item: "Spare Connector", quantity: 10, unitPrice: 500, total: 5000 }, null, 2),
    newValue: JSON.stringify({ invoiceId: "INV-8802", item: "Spare Connector", quantity: 12, unitPrice: 450, total: 5400 }, null, 2),
  }
];

const getDeltaRows = (selectedEvent: typeof events[0]) => {
  try {
    const oldValueStr = selectedEvent.oldValue || "";
    const newValueStr = selectedEvent.newValue || "";
    const isOldJson = oldValueStr.trim().startsWith("{") || oldValueStr.trim().startsWith("[");
    const isNewJson = newValueStr.trim().startsWith("{") || newValueStr.trim().startsWith("[");

    if (isOldJson || isNewJson) {
      const oldObj = isOldJson ? JSON.parse(oldValueStr) : {};
      const newObj = isNewJson ? JSON.parse(newValueStr) : {};
      const allKeys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)]));

      return allKeys.map((key) => {
        const oldValueRaw = oldObj[key];
        const newValueRaw = newObj[key];

        const oldValueFormatted = oldValueRaw !== undefined ? String(oldValueRaw) : "—";
        const newValueFormatted = newValueRaw !== undefined ? String(newValueRaw) : "—";

        const formattedKey = key
          .replace(/([A-Z])/g, " $1")
          .replace(/^./, (str) => str.toUpperCase());

        return {
          field: formattedKey,
          oldValue: oldValueFormatted,
          newValue: newValueFormatted,
        };
      });
    }
  } catch (err) {
    // Fallback to raw below
  }

  return [
    {
      field: "Record State",
      oldValue: selectedEvent.oldValue || "—",
      newValue: selectedEvent.newValue || "—",
    },
  ];
};

export function AuditPage() {
  const [q, setQ] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all"); // "all", "today", "yesterday", "custom"
  const [customDateVal, setCustomDateVal] = useState("");

  const [showFilters, setShowFilters] = useState(false);

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (userFilter !== "all") {
      chips.push({
        id: "userFilter",
        label: "Actor",
        value: userFilter,
        onRemove: () => setUserFilter("all"),
      });
    }
    if (actionFilter !== "all") {
      chips.push({
        id: "actionFilter",
        label: "Action",
        value: actionFilter,
        onRemove: () => setActionFilter("all"),
      });
    }
    if (severityFilter !== "all") {
      chips.push({
        id: "severityFilter",
        label: "Severity",
        value: severityFilter,
        onRemove: () => setSeverityFilter("all"),
      });
    }
    if (dateFilter !== "all") {
      chips.push({
        id: "dateFilter",
        label: "Date",
        value: formatFilterDateLabel(dateFilter, customDateVal),
        onRemove: () => {
          setDateFilter("all");
          setCustomDateVal("");
        },
      });
    }
    return chips;
  }, [userFilter, actionFilter, severityFilter, dateFilter, customDateVal]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (userFilter !== "all") count++;
    if (actionFilter !== "all") count++;
    if (severityFilter !== "all") count++;
    if (dateFilter !== "all") count++;
    return count;
  }, [userFilter, actionFilter, severityFilter, dateFilter]);

  const handleResetFilters = () => {
    setUserFilter("all");
    setActionFilter("all");
    setSeverityFilter("all");
    setDateFilter("all");
    setCustomDateVal("");
    setQ("");
  };

  // Popup Detail State
  const [selectedEvent, setSelectedEvent] = useState<typeof events[0] | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  // Calculate unique users list dynamically
  const uniqueUsers = useMemo(() => {
    return Array.from(new Set(events.map(e => e.who)));
  }, []);

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      // 1. Search Query
      const query = q.toLowerCase().trim();
      const matchesSearch =
        !query ||
        e.who.toLowerCase().includes(query) ||
        e.role.toLowerCase().includes(query) ||
        e.entity.toLowerCase().includes(query) ||
        e.description.toLowerCase().includes(query) ||
        e.module.toLowerCase().includes(query) ||
        e.ip.toLowerCase().includes(query) ||
        e.action.toLowerCase().includes(query);

      // 2. User Filter
      let matchesUser = true;
      if (userFilter !== "all") {
        matchesUser = e.who === userFilter;
      }

      // 3. Action Filter (Create/Update/Delete changes)
      let matchesAction = true;
      if (actionFilter !== "all") {
        matchesAction = e.action.toLowerCase() === actionFilter.toLowerCase();
      }

      // 4. Severity / Status Result Filter
      let matchesSeverity = true;
      if (severityFilter !== "all") {
        matchesSeverity = e.severity === severityFilter;
      }

      // 5. Date Filter (Today / Yesterday / Custom date)
      let matchesDate = true;
      if (dateFilter === "today") {
        matchesDate = e.date === "2026-08-05";
      } else if (dateFilter === "yesterday") {
        matchesDate = e.date === "2026-08-04";
      } else if (dateFilter === "custom") {
        matchesDate = !customDateVal || e.date === customDateVal;
      }

      return matchesSearch && matchesUser && matchesAction && matchesSeverity && matchesDate;
    });
  }, [q, userFilter, actionFilter, severityFilter, dateFilter, customDateVal]);

  return (
    <AppShell title="Audit Trail" subtitle="Immutable change history across every module">
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Events (24h)" value="1,284" hint="All modules" icon={History} tone="primary" />
        <StatCard label="Security Alerts" value="3" hint="Failed logins, role changes" icon={ShieldAlert} tone="destructive" />
        <StatCard label="Unique Actors" value="42" hint="Users + system" icon={Fingerprint} tone="info" />
        <StatCard label="Retention" value="7 years" hint="SOC 2 aligned" icon={FileClock} tone="success" />
      </div>

      {/* Search & Filter Section */}
      <div className="mt-5 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search actor, entity, IP, action…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="h-10 rounded-full border-border/70 pl-9 text-xs"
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
          onReset={handleResetFilters}
          cols={4}
          customDateRange={
            dateFilter === "custom" ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Select Custom Date:</span>
                <input
                  type="date"
                  value={customDateVal}
                  onChange={(e) => setCustomDateVal(e.target.value)}
                  className="h-9 rounded-md border border-border/70 bg-background px-3 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            ) : undefined
          }
        >
          <FilterField label="Filter User">
            <Select value={userFilter} onValueChange={setUserFilter}>
              <SelectTrigger className="h-9 bg-background border-border">
                <SelectValue placeholder="All Users" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                {uniqueUsers.map(u => (
                  <SelectItem key={u} value={u}>{u}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Action Type">
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="h-9 bg-background border-border">
                <SelectValue placeholder="All Actions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                <SelectItem value="created">Created</SelectItem>
                <SelectItem value="updated">Updated</SelectItem>
                <SelectItem value="deleted">Deleted</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="assigned">Assigned</SelectItem>
                <SelectItem value="recorded">Recorded</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="failed login">Failed Login</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Result Status">
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="h-9 bg-background border-border">
                <SelectValue placeholder="All Results" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Results</SelectItem>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="success">Success</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="destructive">Destructive</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Date Range">
            <Select
              value={dateFilter}
              onValueChange={(val) => {
                setDateFilter(val);
                if (val !== "custom") setCustomDateVal("");
              }}
            >
              <SelectTrigger className="h-9 bg-background border-border">
                <SelectValue placeholder="Date Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Changes</SelectItem>
                <SelectItem value="today">Today's Changes</SelectItem>
                <SelectItem value="yesterday">Yesterday's Changes</SelectItem>
                <SelectItem value="custom">Custom Date...</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

      <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
        <CardContent className="p-0">
          <div className="divide-y">
            {filteredEvents.map((e, i) => (
              <div
                key={i}
                className="flex items-start gap-3 p-4 hover:bg-muted/30 transition-colors cursor-pointer"
                onClick={() => {
                  setSelectedEvent(e);
                  setIsPopupOpen(true);
                }}
              >
                <Avatar className="h-9 w-9 shrink-0">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                    {e.who.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold">{e.who}</span>
                    <span className="text-xs text-muted-foreground">· {e.role}</span>
                    <StatusBadge tone={e.severity}>{e.action}</StatusBadge>
                    <span className="text-muted-foreground">in</span>
                    <span className="font-medium">{e.module}</span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-foreground/80 leading-relaxed">{e.description}</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Reference: <span className="font-semibold text-foreground/70">{e.entity}</span></div>
                  <div className="mt-1.5 flex items-center gap-3 text-xs text-muted-foreground">
                    <span>IP {e.ip}</span>
                    <span>·</span>
                    <span>{e.when}</span>
                  </div>
                </div>
              </div>
            ))}
            {filteredEvents.length === 0 && (
              <div className="p-8 text-center text-muted-foreground text-xs">
                No audit trail logs found matching your filters.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── AUDIT DETAILS POPUP ── */}
      <Dialog open={isPopupOpen} onOpenChange={setIsPopupOpen}>
        <DialogContent className="sm:max-w-xl p-4 sm:p-6 overflow-y-auto max-h-[88dvh] sm:max-h-[85dvh] bg-card border-border/70 scrollbar-thin">
          {selectedEvent && (() => {
            const currentPinColor = selectedEvent.status === "Failed" ? "#ef4444" : "#10b981";
            const deltaRows = getDeltaRows(selectedEvent);

            return (
              <div className="space-y-6">
                {/* Header */}
                <div className="flex items-start justify-between border-b pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-foreground">Activity Audit Details</h2>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      LOG ID: <span className="font-mono font-bold text-foreground/75">{selectedEvent.entity.split(" — ")[0]}</span> · status: <span className={cn("font-bold capitalize", selectedEvent.status === "Failed" ? "text-destructive" : "text-emerald-600")}>{selectedEvent.status}</span>
                    </p>
                  </div>
                </div>

                {/* USER EXECUTION IDENTITY */}
                <div className="space-y-2.5">
                  <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">User Execution Identity</h3>
                  <div className="grid grid-cols-2 gap-y-3 gap-x-4 border rounded-xl p-4 bg-muted/10">
                    <div>
                      <div className="text-[10px] text-muted-foreground">User Name</div>
                      <div className="text-sm font-bold text-foreground mt-0.5">{selectedEvent.who}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">Role</div>
                      <div className="text-sm font-bold text-foreground mt-0.5">{selectedEvent.role}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">Employee ID</div>
                      <div className="text-sm font-mono font-bold text-foreground mt-0.5">{selectedEvent.employeeId}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">Branch Location</div>
                      <div className="text-sm font-bold text-foreground mt-0.5">{selectedEvent.branch}</div>
                    </div>
                  </div>
                </div>

                {/* CONTEXT PARAMETERS */}
                <div className="space-y-2.5">
                  <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Context Parameters</h3>
                  <div className="grid grid-cols-2 gap-y-3 gap-x-4 border rounded-xl p-4 bg-muted/10">
                    <div>
                      <div className="text-[10px] text-muted-foreground">Module Sector</div>
                      <div className="text-sm font-bold text-foreground mt-0.5">{selectedEvent.module}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">Activity Performed</div>
                      <div className="text-sm font-bold text-foreground mt-0.5">{selectedEvent.action}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">Record ID / Ref No</div>
                      <div className="mt-1">
                        <span className="bg-primary/5 text-primary text-[10px] font-mono font-bold border border-primary/20 px-2 py-0.5 rounded">
                          {selectedEvent.entity}
                        </span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">Timestamp</div>
                      <div className="text-sm font-mono font-bold text-foreground mt-0.5">2026-08-05 11:20:00</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">IP Address</div>
                      <div className="text-sm font-mono font-bold text-foreground mt-0.5">{selectedEvent.ip}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">Device OS</div>
                      <div className="text-sm font-bold text-foreground mt-0.5">{selectedEvent.device}</div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-[10px] text-muted-foreground">Browser User-Agent</div>
                      <div className="text-sm font-mono font-bold text-foreground mt-0.5">{selectedEvent.browser}</div>
                    </div>
                  </div>
                </div>

                {/* ACTIVITY REMARKS */}
                <div className="space-y-2.5">
                  <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Activity Remarks</h3>
                  <div className="border border-blue-100 bg-blue-50/20 text-foreground px-4 py-3 rounded-xl text-xs font-semibold leading-relaxed">
                    {selectedEvent.description}
                  </div>
                </div>

                {/* TRANSACTION PAYLOAD DELTA */}
                <div className="space-y-2.5">
                  <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Transaction Payload Delta</h3>
                  <div className="border rounded-xl overflow-hidden bg-background shadow-sm">
                    {/* Header Row */}
                    <div className="bg-muted/40 grid grid-cols-3 gap-2 px-4 py-2.5 text-[9px] font-bold text-muted-foreground uppercase tracking-wider border-b">
                      <div>Field</div>
                      <div>Old Value</div>
                      <div>New Value</div>
                    </div>
                    {/* Data Rows */}
                    <div className="divide-y">
                      {deltaRows.map((row, idx) => (
                        <div key={idx} className="grid grid-cols-3 gap-2 px-4 py-3 text-xs items-start">
                          <div className="font-bold text-foreground break-words">{row.field}</div>
                          <div className={cn("font-mono text-[11px] break-words", row.oldValue !== "—" && "text-red-500 line-through")}>
                            {row.oldValue}
                          </div>
                          <div className={cn("font-mono text-[11px] font-semibold break-words", row.newValue !== "—" && "text-emerald-600")}>
                            {row.newValue}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Dismiss Button */}
                <div className="pt-2">
                  <Button
                    size="sm"
                    className="w-full h-10 text-xs font-bold bg-[#1a2744] hover:bg-[#1a2744]/90 text-white cursor-pointer shadow-sm rounded-lg"
                    onClick={() => setIsPopupOpen(false)}
                  >
                    Dismiss Audit Details
                  </Button>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

