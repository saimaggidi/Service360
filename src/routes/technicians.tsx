import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { AddDrawer, Field, StatusBadge, StatCard, type StatusTone } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  HardHat,
  CheckCircle2,
  Star,
  MapPin,
  PhoneCall,
  Wrench,
  Clock,
  Search,
  List,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  Plus
} from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/technicians")({
  head: () => ({
    meta: [
      { title: "Technicians — Nexus ERP" },
      { name: "description", content: "Field technician roster, skills, capacity and performance across all branches." },
      { property: "og:title", content: "Technicians — Nexus ERP" },
      { property: "og:description", content: "Live technician availability, skill matrix and SLA scorecards." },
    ],
  }),
  component: TechniciansPage,
});

type TechRow = {
  id: string;
  name: string;
  zone: string;
  phone: string;
  skills: string[];
  jobs: number;
  sla: number;
  rating: number;
  status: "On Job" | "Available" | "Break";
};

const initialTechs: TechRow[] = [
  { id: "T-01", name: "Arjun Reddy",   zone: "Bengaluru South", phone: "+91 98450 11122", skills: ["RO", "HVAC L2"],       jobs: 6, sla: 96, rating: 4.8, status: "On Job" },
  { id: "T-02", name: "Sunil Kumar",   zone: "Bengaluru North", phone: "+91 98450 33344", skills: ["Solar", "Electrical"], jobs: 4, sla: 92, rating: 4.6, status: "Available" },
  { id: "T-03", name: "Fatima Sheikh", zone: "Hyderabad",       phone: "+91 90080 55677", skills: ["CCTV", "Networking"],  jobs: 5, sla: 98, rating: 4.9, status: "On Job" },
  { id: "T-04", name: "Rohit Verma",   zone: "Chennai",         phone: "+91 98765 22233", skills: ["HVAC L1", "Refrigeration"], jobs: 3, sla: 88, rating: 4.4, status: "Break" },
  { id: "T-05", name: "Deepa Iyer",    zone: "Kochi",           phone: "+91 90080 88899", skills: ["Medical", "RO"],       jobs: 4, sla: 94, rating: 4.7, status: "Available" },
  { id: "T-06", name: "Karan Malhotra",zone: "Pune",            phone: "+91 98765 66655", skills: ["Solar", "HVAC L2"],    jobs: 5, sla: 90, rating: 4.5, status: "On Job" },
];

const statusToneMap: Record<TechRow["status"], StatusTone> = {
  "On Job": "info",
  "Available": "success",
  "Break": "warning",
};

function TechniciansPage() {
  const [view, setView] = useState<"table" | "grid">("table");
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [zoneFilter, setZoneFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Technicians list loaded from local storage
  const [rows, setRows] = useState<TechRow[]>(() => {
    if (typeof window === "undefined") return initialTechs;
    const saved = localStorage.getItem("technicians_list");
    return saved ? JSON.parse(saved) : initialTechs;
  });

  // Drawer Form States
  const [isOpen, setIsOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formZone, setFormZone] = useState("Bengaluru South");
  const [formSkills, setFormSkills] = useState("");
  const [formStatus, setFormStatus] = useState<TechRow["status"]>("Available");

  useEffect(() => {
    setCurrentPage(1);
  }, [q, statusFilter, zoneFilter]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const matchesSearch =
        !q ||
        r.name.toLowerCase().includes(q.toLowerCase()) ||
        r.phone.includes(q) ||
        r.skills.some(skill => skill.toLowerCase().includes(q.toLowerCase())) ||
        r.zone.toLowerCase().includes(q.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || r.status.toLowerCase() === statusFilter.toLowerCase();

      const matchesZone =
        zoneFilter === "all" || r.zone.toLowerCase().includes(zoneFilter.toLowerCase());

      return matchesSearch && matchesStatus && matchesZone;
    });
  }, [rows, q, statusFilter, zoneFilter]);

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedTechs = useMemo(() => {
    return filtered.slice(startIndex, endIndex);
  }, [filtered, startIndex, endIndex]);

  // Form Submitter
  const handleSaveTech = () => {
    if (!formName.trim()) {
      toast.error("Technician Name is required");
      return;
    }
    if (!formPhone.trim()) {
      toast.error("Phone number is required");
      return;
    }

    const skillsArray = formSkills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (skillsArray.length === 0) {
      toast.error("Please enter at least one skill");
      return;
    }

    const newId = `T-${String(rows.length + 1).padStart(2, "0")}`;
    const newTechItem: TechRow = {
      id: newId,
      name: formName.trim(),
      phone: formPhone.trim(),
      zone: formZone,
      skills: skillsArray,
      jobs: 0,
      sla: 100,
      rating: 5.0,
      status: formStatus,
    };

    const updatedRows = [...rows, newTechItem];
    setRows(updatedRows);
    localStorage.setItem("technicians_list", JSON.stringify(updatedRows));

    // Reset Form
    setFormName("");
    setFormPhone("");
    setFormZone("Bengaluru South");
    setFormSkills("");
    setFormStatus("Available");
    setIsOpen(false);

    toast.success("Technician added successfully!");
  };

  const handleCancelTech = () => {
    setIsOpen(false);
  };

  return (
    <AppShell
      title="Technicians"
      subtitle="Field workforce roster, skills and live availability"
      actions={
        <AddDrawer
          title="Add New Technician"
          open={isOpen}
          onOpenChange={setIsOpen}
          onSave={handleSaveTech}
          onCancel={handleCancelTech}
          trigger={
            <Button size="sm" onClick={() => setIsOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Technician
            </Button>
          }
        >
          <Field label="Technician Name" required>
            <Input 
              placeholder="Full name" 
              value={formName} 
              onChange={(e) => setFormName(e.target.value)} 
            />
          </Field>
          
          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone" required>
              <Input 
                placeholder="+91 98xxx xxxxx" 
                value={formPhone} 
                onChange={(e) => setFormPhone(e.target.value)} 
              />
            </Field>
            
            <Field label="Status" required>
              <Select value={formStatus} onValueChange={(val) => setFormStatus(val as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Available">Available</SelectItem>
                  <SelectItem value="On Job">On Job</SelectItem>
                  <SelectItem value="Break">Break</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field label="Service Zone" required>
            <Select value={formZone} onValueChange={setFormZone}>
              <SelectTrigger>
                <SelectValue placeholder="Select Zone" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Bengaluru South">Bengaluru South</SelectItem>
                <SelectItem value="Bengaluru North">Bengaluru North</SelectItem>
                <SelectItem value="Hyderabad">Hyderabad</SelectItem>
                <SelectItem value="Chennai">Chennai</SelectItem>
                <SelectItem value="Kochi">Kochi</SelectItem>
                <SelectItem value="Pune">Pune</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          
          <Field label="Skills (Comma Separated)" required>
            <Input 
              placeholder="e.g. RO, HVAC L2, Solar" 
              value={formSkills} 
              onChange={(e) => setFormSkills(e.target.value)} 
            />
          </Field>
        </AddDrawer>
      }
    >
      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active Technicians" value={String(rows.length)} hint="6 branches" icon={HardHat} tone="primary" />
        <StatCard label="On Job Now" value={String(rows.filter(r => r.status === "On Job").length)} hint={`${Math.round((rows.filter(r => r.status === "On Job").length / rows.length) * 100)}% utilisation`} icon={Wrench} tone="info" />
        <StatCard label="SLA Compliance" value="94%" hint="This month" icon={CheckCircle2} tone="success" />
        <StatCard label="Avg Rating" value="4.7 / 5" hint="1,240 reviews" icon={Star} tone="warning" />
      </div>

      {/* Filter bar */}
      <div className="mt-5 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search technicians, skills, zones…"
              className="h-10 rounded-full border-border pl-9 bg-background focus-visible:bg-background"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-10 w-auto min-w-[150px] gap-2 rounded-md border-border bg-background">
              <span className="text-muted-foreground">Status:</span>
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="available">Available</SelectItem>
              <SelectItem value="on job">On Job</SelectItem>
              <SelectItem value="break">Break</SelectItem>
            </SelectContent>
          </Select>

          <Select value={zoneFilter} onValueChange={setZoneFilter}>
            <SelectTrigger className="h-10 w-auto min-w-[150px] gap-2 rounded-md border-border bg-background">
              <span className="text-muted-foreground">Zone:</span>
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Zones</SelectItem>
              <SelectItem value="bengluru">Bengaluru</SelectItem>
              <SelectItem value="hyderabad">Hyderabad</SelectItem>
              <SelectItem value="chennai">Chennai</SelectItem>
              <SelectItem value="kochi">Kochi</SelectItem>
              <SelectItem value="pune">Pune</SelectItem>
            </SelectContent>
          </Select>

          <div className="inline-flex items-center rounded-md border bg-background p-0.5 ml-auto">
            <button
              onClick={() => setView("table")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer",
                view === "table" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
              )}
            >
              <List className="h-4 w-4" />
              Table
            </button>
            <button
              onClick={() => setView("grid")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer",
                view === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
              )}
            >
              <LayoutGrid className="h-4 w-4" />
              Grid
            </button>
          </div>
        </div>
      </div>

      {/* View content */}
      {view === "table" ? (
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">SL.No.</th>
                  <th className="px-4 py-3 font-semibold">Technician</th>
                  <th className="px-4 py-3 font-semibold">Zone</th>
                  <th className="px-4 py-3 font-semibold">Skills</th>
                  <th className="px-4 py-3 font-semibold text-center">Jobs Today</th>
                  <th className="px-4 py-3 font-semibold text-center">SLA Compliance</th>
                  <th className="px-4 py-3 font-semibold text-center">Rating</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedTechs.map((t, idx) => (
                  <tr key={t.id} className="border-b last:border-0 align-top hover:bg-muted/30">
                    <td className="px-4 py-4 text-muted-foreground">{String(startIndex + idx + 1).padStart(2, "0")}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
                            {t.name.split(" ").map((n) => n[0]).join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-semibold text-foreground">{t.name}</div>
                          <div className="text-xs text-muted-foreground">{t.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-foreground/90">{t.zone}</td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-1">
                        {t.skills.map((s) => (
                          <span key={s} className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold border text-[10px]">
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center tabular-nums font-semibold">{t.jobs} / 8</td>
                    <td className="px-4 py-4 text-center tabular-nums text-success font-semibold">{t.sla}%</td>
                    <td className="px-4 py-4 text-center tabular-nums font-medium">{t.rating} ★</td>
                    <td className="px-4 py-4">
                      <StatusBadge tone={statusToneMap[t.status]}>{t.status}</StatusBadge>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button variant="outline" size="sm" className="h-8">View</Button>
                        <Button size="sm" className="h-8">Assign</Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {paginatedTechs.length === 0 && (
                  <tr>
                    <td colSpan={9} className="p-10 text-center text-muted-foreground">
                      No technicians found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {paginatedTechs.map((t) => (
            <Card key={t.id} className="border-border/70 shadow-[var(--shadow-elegant)] hover:shadow-[var(--shadow-glow)] transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Avatar className="h-11 w-11">
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {t.name.split(" ").map((n) => n[0]).join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <div className="truncate font-semibold">{t.name}</div>
                      <StatusBadge tone={statusToneMap[t.status]}>
                        {t.status}
                      </StatusBadge>
                    </div>
                    <div className="mt-1.5 flex flex-col gap-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{t.zone}</span>
                      <span className="inline-flex items-center gap-1.5"><PhoneCall className="h-3.5 w-3.5" />{t.phone}</span>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {t.skills.map((s) => (
                        <span key={s} className="rounded border bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-md border bg-muted/20 p-2 text-center text-xs">
                  <div>
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Today</div>
                    <div className="text-sm font-semibold">{t.jobs} jobs</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">SLA</div>
                    <div className="text-sm font-semibold text-success">{t.sla}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Rating</div>
                    <div className="text-sm font-semibold">{t.rating} ★</div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 text-muted-foreground"><Clock className="h-3.5 w-3.5" />Capacity</span>
                    <span className="font-semibold">{t.jobs}/8</span>
                  </div>
                  <Progress value={(t.jobs / 8) * 100} className="h-1.5" />
                </div>

                <div className="mt-4 flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1">View</Button>
                  <Button size="sm" className="flex-1">Assign Job</Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {paginatedTechs.length === 0 && (
            <div className="col-span-full p-10 text-center text-muted-foreground border rounded-lg">
              No technicians found
            </div>
          )}
        </div>
      )}

      {/* Pagination */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground rounded-lg">
        <div className="flex items-center gap-2">
          <span>Show</span>
          <Select
            value={String(pageSize)}
            onValueChange={(val) => {
              setPageSize(Number(val));
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="h-7 w-[70px] bg-background border-border">
              <SelectValue placeholder={String(pageSize)} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5</SelectItem>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
          <span>entries</span>
        </div>

        <span>
          Showing {totalItems === 0 ? 0 : startIndex + 1} to {endIndex} of {totalItems} entries
        </span>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={activePage === 1}
            className="h-8 px-2"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </Button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Button
              key={p}
              variant={p === activePage ? "default" : "ghost"}
              size="sm"
              onClick={() => setCurrentPage(p)}
              className={cn(
                "h-8 w-8 p-0",
                p === activePage && "bg-primary text-primary-foreground",
              )}
            >
              {p}
            </Button>
          ))}

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={activePage === totalPages}
            className="h-8 px-2"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
