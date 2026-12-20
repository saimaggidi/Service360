import { useSearch, useNavigate } from "@tanstack/react-router";
import { getOrgScopedStorageKey } from "@/services/storage/repository.service";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  StatusBadge,
  AddDrawer,
  Field,
  type StatusTone,
} from "@/components/data-primitives";
import { DataTable, EntityCell, IdCell, AmountCell, DateCell, ActionCell, FilterToggleButton, FilterExpandablePanel, FilterField, ActiveFilterChips, type ActiveFilterChipItem } from "@/components/shared";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  IndianRupee,
  CalendarDays,
  AlertCircle,
  MoreHorizontal,
  Download,
  LayoutGrid,
  List,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";



// Image-matched mock data
const initialAgreements = [
  {
    id: "EMI-4401",
    customer: "Green Valley Apartments",
    product: "SolarMax 5kW Kit",
    principal: 285000,
    monthlyEmi: 12500,
    paidMonths: 8,
    totalMonths: 24,
    nextDueDate: "2026-08-05",
    status: "On Track",
    rate: 0,
    startDate: "2025-12-05",
  },
  {
    id: "EMI-4402",
    customer: "Metro Residency",
    product: "AC Bulk Install",
    principal: 480000,
    monthlyEmi: 22000,
    paidMonths: 4,
    totalMonths: 24,
    nextDueDate: "2026-07-28",
    status: "Overdue",
    rate: 0,
    startDate: "2026-03-28",
  },
  {
    id: "EMI-4403",
    customer: "Sai Baba Medical",
    product: "Medical Refrigerator",
    principal: 168000,
    monthlyEmi: 8400,
    paidMonths: 20,
    totalMonths: 20,
    nextDueDate: "—",
    status: "Completed",
    rate: 0,
    startDate: "2024-11-01",
  },
  {
    id: "EMI-4404",
    customer: "Coastal Foods Ltd",
    product: "Deep Freezer x4",
    principal: 640000,
    monthlyEmi: 28000,
    paidMonths: 6,
    totalMonths: 24,
    nextDueDate: "2026-08-12",
    status: "On Track",
    rate: 0,
    startDate: "2026-02-12",
  },
  {
    id: "EMI-4405",
    customer: "Blue Star Hotels",
    product: "HVAC Retrofit",
    principal: 1250000,
    monthlyEmi: 42000,
    paidMonths: 14,
    totalMonths: 36,
    nextDueDate: "2026-08-01",
    status: "On Track",
    rate: 0,
    startDate: "2025-06-01",
  },
];

function StatBlock({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: any;
  tone: "primary" | "success" | "info" | "warning" | "destructive";
}) {
  const iconTones = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    info: "bg-info/10 text-info",
    warning: "bg-warning/10 text-warning-foreground",
    destructive: "bg-destructive/10 text-destructive",
  };

  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="mt-2 text-3xl font-bold tracking-tight">{value}</div>
            <div className="mt-1 text-[11px] text-muted-foreground">{hint}</div>
          </div>
          <div className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full", iconTones[tone])}>
            <Icon className="h-4.5 w-4.5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const statusTone: Record<string, StatusTone> = {
  "On Track": "success",
  Completed: "muted",
  Overdue: "destructive",
};

export function EMIPage() {
  const [agreements, setAgreements] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<"table" | "card">("table");
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const activeFilterCount = statusFilter !== "all" ? 1 : 0;

  const handleResetFilters = () => {
    setStatusFilter("all");
    setQ("");
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    if (statusFilter === "all") return [];
    return [
      {
        id: "statusFilter",
        label: "Status",
        value: statusFilter,
        onRemove: () => setStatusFilter("all"),
      },
    ];
  }, [statusFilter]);

  // New Agreement form drawer states
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState("");
  const [newProduct, setNewProduct] = useState("");
  const [newPrincipal, setNewPrincipal] = useState("");
  const [newDownPayment, setNewDownPayment] = useState("");
  const [newRate, setNewRate] = useState("0");
  const [newTenure, setNewTenure] = useState("24");
  const [newStartDate, setNewStartDate] = useState(new Date().toISOString().split("T")[0]);

  // Detail Repayment Schedule modal state
  const [selectedAgreement, setSelectedAgreement] = useState<any>(null);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const key = getOrgScopedStorageKey("emi_agreements_list");
      const saved = key ? localStorage.getItem(key) : null;
      if (saved) {
        setAgreements(JSON.parse(saved));
      } else {
        setAgreements([]);
      }
    }
  }, []);

  const saveToStorage = (newList: any[]) => {
    setAgreements(newList);
    if (typeof window !== "undefined") {
      const key = getOrgScopedStorageKey("emi_agreements_list");
      if (key) {
        localStorage.setItem(key, JSON.stringify(newList));
      }
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [q, statusFilter]);

  // Calculations for New Form (EMI formula)
  const calcPrincipal = parseFloat(newPrincipal) || 0;
  const calcDownPayment = parseFloat(newDownPayment) || 0;
  const loanAmt = Math.max(0, calcPrincipal - calcDownPayment);
  const rateAnnual = parseFloat(newRate) || 0;
  const months = parseInt(newTenure) || 24;

  let computedEmi = 0;
  let totalInterest = 0;
  if (loanAmt > 0) {
    if (rateAnnual === 0) {
      computedEmi = Math.round(loanAmt / months);
    } else {
      const r = rateAnnual / 12 / 100;
      computedEmi = Math.round((loanAmt * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1));
      totalInterest = Math.max(0, computedEmi * months - loanAmt);
    }
  }

  const handleCreateAgreement = () => {
    if (!newCustomer || !newProduct || calcPrincipal <= 0) {
      toast.error("Please fill in all mandatory details.");
      return;
    }

    if (calcDownPayment >= calcPrincipal) {
      toast.error("Down payment cannot exceed or equal principal amount.");
      return;
    }

    const newAg = {
      id: `EMI-${String(agreements.length + 4406)}`,
      customer: newCustomer,
      product: newProduct,
      principal: calcPrincipal,
      monthlyEmi: computedEmi,
      paidMonths: 0,
      totalMonths: months,
      nextDueDate: newStartDate,
      status: "On Track",
      rate: rateAnnual,
      startDate: newStartDate,
    };

    const updated = [newAg, ...agreements];
    saveToStorage(updated);
    setIsNewOpen(false);

    // Reset fields
    setNewCustomer("");
    setNewProduct("");
    setNewPrincipal("");
    setNewDownPayment("");
    setNewRate("0");
    setNewTenure("24");

    toast.success("New EMI scheme registered successfully!");
  };

  const handlePayInstallment = () => {
    if (!selectedAgreement) return;

    if (selectedAgreement.paidMonths >= selectedAgreement.totalMonths) {
      toast.warning("All installments are already paid.");
      return;
    }

    const updatedPaidMonths = selectedAgreement.paidMonths + 1;
    const isCompleted = updatedPaidMonths >= selectedAgreement.totalMonths;
    const newStatus = isCompleted ? "Completed" : "On Track";

    let nextDueDate = "—";
    if (!isCompleted) {
      const dateObj = new Date(selectedAgreement.nextDueDate === "—" ? selectedAgreement.startDate : selectedAgreement.nextDueDate);
      dateObj.setMonth(dateObj.getMonth() + 1);
      nextDueDate = dateObj.toISOString().split("T")[0];
    }

    const updatedAgreement = {
      ...selectedAgreement,
      paidMonths: updatedPaidMonths,
      status: newStatus,
      nextDueDate: nextDueDate,
    };

    const updatedList = agreements.map((item) => {
      if (item.id === selectedAgreement.id) {
        return updatedAgreement;
      }
      return item;
    });

    saveToStorage(updatedList);
    setSelectedAgreement(updatedAgreement);
    toast.success(`Received installation payment of ₹${selectedAgreement.monthlyEmi.toLocaleString("en-IN")}!`);
  };

  const filtered = agreements.filter((row) => {
    const matchesSearch =
      !q ||
      row.id.toLowerCase().includes(q.toLowerCase()) ||
      row.customer.toLowerCase().includes(q.toLowerCase()) ||
      row.product.toLowerCase().includes(q.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "ontrack" && row.status === "On Track") ||
      (statusFilter === "overdue" && row.status === "Overdue") ||
      (statusFilter === "completed" && row.status === "Completed");

    return matchesSearch && matchesStatus;
  });

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedRows = filtered.slice(startIndex, endIndex);

  return (
    <AppShell
      title="EMI & Installments"
      subtitle="Customer financing, schedules and collections"
      actions={
        <AddDrawer
          title="New EMI Plan"
          open={isNewOpen}
          onOpenChange={setIsNewOpen}
          onSave={handleCreateAgreement}
          onCancel={() => setIsNewOpen(false)}
          trigger={
            <Button size="sm" onClick={() => setIsNewOpen(true)} className="cursor-pointer">
              <Plus className="h-4 w-4" />
              New EMI Plan
            </Button>
          }
        >
          <Field label="Customer Profile Name" required>
            <Input
              placeholder="Green Valley Apartments"
              value={newCustomer}
              onChange={(e) => setNewCustomer(e.target.value)}
            />
          </Field>

          <Field label="Asset Covered" required>
            <Input
              placeholder="SolarMax 5kW Kit"
              value={newProduct}
              onChange={(e) => setNewProduct(e.target.value)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Principal Asset Value (₹)" required>
              <Input
                type="number"
                placeholder="0"
                value={newPrincipal}
                onChange={(e) => setNewPrincipal(e.target.value)}
              />
            </Field>

            <Field label="Down Payment (₹)">
              <Input
                type="number"
                placeholder="0"
                value={newDownPayment}
                onChange={(e) => setNewDownPayment(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Field label="Interest Rate">
              <Select value={newRate} onValueChange={setNewRate}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">0% Interest</SelectItem>
                  <SelectItem value="10">10% p.a.</SelectItem>
                  <SelectItem value="12">12% p.a.</SelectItem>
                  <SelectItem value="15">15% p.a.</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Tenure (Months)">
              <Select value={newTenure} onValueChange={setNewTenure}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3 Months</SelectItem>
                  <SelectItem value="6">6 Months</SelectItem>
                  <SelectItem value="12">12 Months</SelectItem>
                  <SelectItem value="18">18 Months</SelectItem>
                  <SelectItem value="24">24 Months</SelectItem>
                  <SelectItem value="36">36 Months</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Start Date">
              <Input
                type="date"
                value={newStartDate}
                onChange={(e) => setNewStartDate(e.target.value)}
              />
            </Field>
          </div>

          {loanAmt > 0 && (
            <div className="bg-slate-50 border rounded-lg p-3 space-y-2 mt-2 text-xs">
              <h5 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">Calculated Repayments</h5>
              <div className="grid grid-cols-2 gap-y-1.5 text-[11px]">
                <div className="text-slate-500">Financed Loan Amount:</div>
                <div className="font-bold text-slate-900 text-right">₹{loanAmt.toLocaleString("en-IN")}</div>
                <div className="text-slate-500">Interest Payable:</div>
                <div className="font-bold text-indigo-600 text-right">₹{totalInterest.toLocaleString("en-IN")}</div>
                <div className="text-slate-500 border-t pt-1">Monthly Installment (EMI):</div>
                <div className="font-extrabold text-primary text-right border-t pt-1">₹{computedEmi.toLocaleString("en-IN")} / mo</div>
              </div>
            </div>
          )}
        </AddDrawer>
      }
    >
      {/* Stat blocks matching Leads design */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatBlock label="Active Plans" value="128" hint="Across 4 branches" icon={FileText} tone="primary" />
        <StatBlock label="Collection This Month" value="₹18.4L" hint="+12% MoM" icon={IndianRupee} tone="success" />
        <StatBlock label="Upcoming (7 Days)" value="₹6.2L" hint="42 installments" icon={CalendarDays} tone="info" />
        <StatBlock label="Overdue" value="₹1.9L" hint="9 accounts" icon={AlertCircle} tone="destructive" />
      </div>

      {/* Search & Filter section */}
      <div className="mt-5 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search customer, agreement ID, or product name…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="h-10 rounded-full border-border/70 pl-9 text-xs bg-background"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />
            <Button variant="outline" size="sm" onClick={() => window.print()} className="h-9 text-xs border-border/70 cursor-pointer flex items-center gap-1.5 px-3 bg-background">
              <Download className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Export</span>
            </Button>

            {/* View Mode Toggle */}
            <div className="inline-flex items-center rounded-md border bg-background p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                  viewMode === "table"
                    ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                <List className="h-3.5 w-3.5" />
                <span>Table</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("card")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                  viewMode === "card"
                    ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Cards</span>
              </button>
            </div>
          </div>
        </div>

        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          onReset={handleResetFilters}
          cols={2}
        >
          <FilterField label="Agreement Status">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 bg-background border-border text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="ontrack">On Track</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

      {/* Table View / Cards View */}
      {viewMode === "table" ? (
        <div className="mt-4">
          <DataTable
            columns={[
              {
                accessorKey: "id",
                header: "EMI #",
                cell: ({ row }) => <IdCell id={row.original.id} />,
              },
              {
                accessorKey: "customer",
                header: "Customer",
                cell: ({ row }) => <EntityCell title={row.original.customer} subtitle={row.original.product} />,
              },
              {
                accessorKey: "principal",
                header: "Principal",
                cell: ({ row }) => <AmountCell amount={row.original.principal} />,
              },
              {
                accessorKey: "monthlyEmi",
                header: "EMI / Month",
                cell: ({ row }) => <AmountCell amount={row.original.monthlyEmi} />,
              },
              {
                accessorKey: "paidMonths",
                header: "Progress",
                cell: ({ row }) => {
                  const percentage = Math.round((row.original.paidMonths / row.original.totalMonths) * 100);
                  return (
                    <div className="w-48 text-xs">
                      <div className="flex justify-between items-center text-xs text-slate-600 font-medium mb-1.5">
                        <span>{row.original.paidMonths}/{row.original.totalMonths} paid</span>
                        <span className="font-bold text-foreground">{percentage}%</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-primary h-1.5 rounded-full"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                },
              },
              {
                accessorKey: "nextDueDate",
                header: "Next Due",
                cell: ({ row }) => <DateCell date={row.original.nextDueDate} />,
              },
              {
                accessorKey: "status",
                header: "Status",
                cell: ({ row }) => <StatusBadge tone={statusTone[row.original.status]}>{row.original.status}</StatusBadge>,
              },
              {
                id: "actions",
                header: () => <div className="text-right">Action</div>,
                cell: ({ row }) => (
                  <ActionCell
                    actions={[
                      {
                        label: "View",
                        icon: Eye,
                        onClick: () => {
                          setSelectedAgreement(row.original);
                          setIsScheduleOpen(true);
                        },
                      },
                    ]}
                  />
                ),
              },
            ]}
            data={filtered}
            emptyMessage="No active installation agreements found."
          />
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {paginatedRows.length === 0 ? (
            <Card className="p-12 text-center text-muted-foreground border-border/70">
              No active installation agreements found.
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedRows.map((item) => {
                const percentage = Math.round((item.paidMonths / item.totalMonths) * 100);
                return (
                  <Card
                    key={item.id}
                    className="group overflow-hidden border-border/70 transition-all hover:border-primary/50 hover:shadow-md flex flex-col justify-between"
                  >
                    <CardContent className="p-5 space-y-4">
                      {/* Header: ID, Customer name, and Status Badge */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <span className="font-mono text-xs font-bold text-primary">{item.id}</span>
                          <h4 className="mt-1 font-bold text-foreground truncate text-sm" title={item.customer}>
                            {item.customer}
                          </h4>
                          <p className="text-xs text-muted-foreground truncate" title={item.product}>
                            {item.product}
                          </p>
                        </div>
                        <StatusBadge tone={statusTone[item.status] || "muted"}>{item.status}</StatusBadge>
                      </div>

                      {/* Key figures */}
                      <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-3 text-xs">
                        <div>
                          <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">
                            Principal
                          </span>
                          <span className="font-bold text-foreground">₹{item.principal.toLocaleString("en-IN")}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">
                            EMI / Month
                          </span>
                          <span className="font-extrabold text-primary">₹{item.monthlyEmi.toLocaleString("en-IN")}</span>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-muted-foreground">{item.paidMonths}/{item.totalMonths} paid</span>
                          <span className="font-bold text-foreground">{percentage}%</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-primary h-1.5 rounded-full transition-all"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>

                      {/* Next Due Date & Schedule Action */}
                      <div className="flex items-center justify-between border-t pt-3 text-xs">
                        <div>
                          <span className="text-[10px] text-muted-foreground block">Next Due Date</span>
                          <span className="font-medium text-foreground">{item.nextDueDate}</span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedAgreement(item);
                            setIsScheduleOpen(true);
                          }}
                          className="h-8 gap-1.5 text-xs font-semibold cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View Schedule</span>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Pagination controls for Card View */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-muted-foreground">
              <div>
                Showing {startIndex + 1} to {endIndex} of {totalItems} agreements
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={activePage <= 1}
                  className="h-8 gap-1 text-xs cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </Button>
                <span className="px-2 font-medium text-foreground">
                  {activePage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={activePage >= totalPages}
                  className="h-8 gap-1 text-xs cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dialog: EMI Instalment Schedule / Payments */}
      <Dialog open={isScheduleOpen} onOpenChange={setIsScheduleOpen}>
        <DialogContent className="sm:max-w-md border-slate-100 bg-card rounded-2xl sm:rounded-xl shadow-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-1.5">
              <FileText className="h-4.5 w-4.5 text-primary" />
              Repayment Schedule — {selectedAgreement?.id}
            </DialogTitle>
          </DialogHeader>

          {selectedAgreement && (
            <div className="space-y-4 py-1 text-slate-800 text-xs">
              {/* Header Info */}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border">
                <div>
                  <span className="font-bold text-slate-500 block text-[9px] uppercase tracking-wide">Customer</span>
                  <span className="font-bold text-slate-800">{selectedAgreement.customer}</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">{selectedAgreement.product}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-slate-500 block text-[9px] uppercase tracking-wide">Installment Details</span>
                  <span className="font-extrabold text-slate-950 block">₹{selectedAgreement.monthlyEmi.toLocaleString("en-IN")} / Month</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Paid: {selectedAgreement.paidMonths} of {selectedAgreement.totalMonths} months</span>
                </div>
              </div>

              {/* Progress Summary bar */}
              <div className="bg-slate-50 p-3 rounded-lg border space-y-2">
                <div className="flex justify-between items-center font-bold text-slate-700">
                  <span>Repayment Progress</span>
                  <span>
                    ₹{(selectedAgreement.monthlyEmi * selectedAgreement.paidMonths).toLocaleString("en-IN")} / ₹{(selectedAgreement.monthlyEmi * selectedAgreement.totalMonths).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-slate-800 h-2 transition-all duration-300"
                    style={{ width: `${Math.min(100, (selectedAgreement.paidMonths / selectedAgreement.totalMonths) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="flex justify-between items-center text-xs">
                  <div>
                    <span className="font-bold text-slate-500 block">Next Due Date</span>
                    <span className="font-semibold text-slate-900">{selectedAgreement.nextDueDate}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-500 block">Agreement Status</span>
                    <StatusBadge tone={statusTone[selectedAgreement.status]}>{selectedAgreement.status}</StatusBadge>
                  </div>
                </div>

                <div className="border-t pt-4 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsScheduleOpen(false)}
                    className="flex-1 text-xs font-bold h-9 cursor-pointer"
                  >
                    Close Schedule
                  </Button>
                  {selectedAgreement.paidMonths < selectedAgreement.totalMonths && (
                    <Button
                      size="sm"
                      onClick={handlePayInstallment}
                      className="flex-1 text-xs font-bold h-9 cursor-pointer bg-slate-900 hover:bg-slate-800 text-white"
                    >
                      Collect Next Instalment
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

