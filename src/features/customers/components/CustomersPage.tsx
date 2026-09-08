import { Link } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { AddDrawer, Field, StatusBadge } from "@/components/data-primitives";
import { customers } from "@/lib/mock-data";
import { ExtendedCustomer } from "./CustomerDetailPage";
import {
  UserRound,
  Plus,
  Search,
  ChevronDown,
  LayoutGrid,
  Map as MapIcon,
  List,
  ChevronLeft,
  ChevronRight,
  Filter,
  RotateCcw,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  FilterToggleButton,
  FilterExpandablePanel,
  FilterField,
} from "@/components/shared";
import { cn } from "@/lib/utils";


type ViewMode = "table" | "grid" | "map";

export function CustomersPage() {
  const [view, setView] = useState<ViewMode>("table");
  const [q, setQ] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [serviceTypeFilter, setServiceTypeFilter] = useState("All");
  const [zoneFilter, setZoneFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setCurrentPage(1);
  }, [q, categoryFilter, serviceTypeFilter, zoneFilter]);

  const activeFilterCount =
    (categoryFilter !== "All" ? 1 : 0) +
    (serviceTypeFilter !== "All" ? 1 : 0) +
    (zoneFilter !== "All" ? 1 : 0);

  const rows = useMemo(() => {
    let list = [...customers];
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("customers_list");
      if (saved) {
        const parsed = JSON.parse(saved);
        parsed.forEach((x: any) => {
          if (!list.some((existing) => existing.id === x.id)) {
            list.push(x);
          }
        });
      }
    }
    return (list as ExtendedCustomer[]).map((c, i) => {
      let customAddress = "";
      if (c.addressDetails) {
        const parts = [
          c.addressDetails.houseNumber,
          c.addressDetails.buildingName,
          c.addressDetails.landmark,
          c.addressDetails.mainArea,
          c.addressDetails.pincode,
          c.city,
        ].filter(Boolean);
        customAddress = parts.join(", ");
      } else {
        customAddress = `${["F-NO: 101, SAI SHAKTI TOWERS", "Plot 24, MG Road", "H.No 5-2-98, Banjara Hills", "Flat 302, Palm Grove", "12/A Industrial Estate"][i % 5]}, ${c.city.toUpperCase()}, ${c.city}, ${503165 + i * 11}`;
      }

      return {
        ...c,
        sl: String(i + 1).padStart(2, "0"),
        address: customAddress,
        locality:
          c.addressDetails?.mainArea ||
          ["Gowtham Nagar", "MG Road", "Banjara Hills", "Palm Grove", "Industrial Estate"][i % 5],
        category: ["Water Purifier", "Solar", "HVAC", "CCTV", "Medical"][i % 5],
        zone: ["North", "South", "East", "West", "Central"][i % 5],
        productInfo: [
          "Aqua Peral Copper RO+CAA",
          "SolarMax 5kW Panel Kit",
          "CoolBreeze 2 Ton Split AC",
          "GuardEye 4MP Dome Camera",
          "MediScan Ultrasound Pro",
        ][i % 5],
        nextService: `${String((i % 28) + 1).padStart(2, "0")}/${String(((i + 3) % 12) + 1).padStart(2, "0")}/2026`,
        serviceType: (i % 3 === 0 ? "PAID SERVICE" : i % 3 === 1 ? "AMC" : "WARRANTY") as
          "PAID SERVICE" | "AMC" | "WARRANTY",
      };
    });
  }, []);

  const filtered = rows.filter((r) => {
    const matchesSearch =
      !q ||
      r.name.toLowerCase().includes(q.toLowerCase()) ||
      r.phone.includes(q) ||
      r.id.toLowerCase().includes(q.toLowerCase());

    const matchesCategory =
      categoryFilter === "All" || r.category === categoryFilter;

    const matchesServiceType =
      serviceTypeFilter === "All" ||
      (serviceTypeFilter === "Paid Service" && r.serviceType === "PAID SERVICE") ||
      (serviceTypeFilter === "AMC" && r.serviceType === "AMC") ||
      (serviceTypeFilter === "Warranty" && r.serviceType === "WARRANTY");

    const matchesZone =
      zoneFilter === "All" || r.zone === zoneFilter;

    return matchesSearch && matchesCategory && matchesServiceType && matchesZone;
  });

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedCustomers = filtered.slice(startIndex, endIndex);

  return (
    <AppShell>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">All Customer List</h1>
        <Button size="sm" asChild>
          <Link to="/customers/new">
            <Plus className="h-4 w-4" />
            Add Customer
          </Link>
        </Button>
      </div>

      {/* Stat cards */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { label: "Total Customer", value: "1,284" },
          { label: "Active Customer", value: "1,142" },
          { label: "Inactive Customer", value: "142" },
        ].map((s) => (
          <Card key={s.label} className="border-border/70 shadow-[var(--shadow-elegant)]">
            <CardContent className="flex items-start justify-between gap-3 p-5">
              <div>
                <div className="text-sm text-muted-foreground">{s.label}</div>
                <div className="mt-2 text-3xl font-bold tracking-tight">{s.value}</div>
              </div>
              <div className="grid h-9 w-9 place-items-center rounded-md border bg-muted/40 text-muted-foreground">
                <UserRound className="h-4 w-4" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter bar */}
      <div className="mt-5 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search customer, phone, or serial no…"
              className="h-10 rounded-full border-border pl-9"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            {/* Expandable Filter Toggle Button */}
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />

            <div className="inline-flex items-center rounded-md border bg-background p-0.5 shrink-0">
              <ViewToggleBtn
                active={view === "table"}
                onClick={() => setView("table")}
                icon={List}
                label="Table"
              />
              <ViewToggleBtn
                active={view === "grid"}
                onClick={() => setView("grid")}
                icon={LayoutGrid}
                label="Grid"
              />
              <ViewToggleBtn
                active={view === "map"}
                onClick={() => setView("map")}
                icon={MapIcon}
                label="Map"
              />
            </div>
          </div>
        </div>

        {/* Bottom Expandable Filter Panel */}
        <FilterExpandablePanel
          isOpen={showFilters}
          activeCount={activeFilterCount}
          cols={3}
          onReset={() => {
            setCategoryFilter("All");
            setServiceTypeFilter("All");
            setZoneFilter("All");
          }}
        >
          <FilterField label="Category">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {["All", "HVAC", "Water Purifier", "Solar", "CCTV", "Medical"].map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Service Type">
            <Select value={serviceTypeFilter} onValueChange={setServiceTypeFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Service Type" />
              </SelectTrigger>
              <SelectContent>
                {["All", "Paid Service", "AMC", "Warranty"].map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Zone">
            <Select value={zoneFilter} onValueChange={setZoneFilter}>
              <SelectTrigger className="h-9 w-full bg-background text-xs">
                <SelectValue placeholder="Zone" />
              </SelectTrigger>
              <SelectContent>
                {["All", "North", "South", "East", "West", "Central"].map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      {/* Views */}
      {view === "table" && (
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">SL.No.</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Address</th>
                  <th className="px-4 py-3 font-semibold">Product Info</th>
                  <th className="px-4 py-3 font-semibold">Next Service Date</th>
                  <th className="px-4 py-3 font-semibold">Service Type</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedCustomers.map((r) => (
                  <tr key={r.id} className="border-b last:border-0 align-top hover:bg-muted/30">
                    <td className="px-4 py-4 text-muted-foreground">{r.sl}</td>
                    <td className="px-4 py-4">
                      <Link to="/customers/$id" params={{ id: r.id }} className="block">
                        <div className="font-medium hover:text-primary">
                          {r.contact.split(" ")[0]}
                        </div>
                        <div className="text-xs text-primary/80">
                          {r.phone.replace(/\D/g, "").slice(-10)}
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-4 max-w-[280px]">
                      <div className="text-sm leading-relaxed text-foreground/90">{r.address}</div>
                      <div className="text-xs text-muted-foreground">{r.locality}</div>
                    </td>
                    <td className="px-4 py-4 text-foreground/90">{r.productInfo}</td>
                    <td className="px-4 py-4 tabular-nums">{r.nextService}</td>
                    <td className="px-4 py-4">
                      <ServicePill type={r.serviceType} />
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link to="/customers/$id" params={{ id: r.id }}>
                          View
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
                {paginatedCustomers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-muted-foreground">
                      No customers found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {view === "grid" && (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {paginatedCustomers.map((r) => (
            <Card key={r.id} className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">{r.contact.split(" ")[0]}</div>
                    <div className="text-xs text-primary/80">
                      {r.phone.replace(/\D/g, "").slice(-10)}
                    </div>
                  </div>
                  <ServicePill type={r.serviceType} />
                </div>
                <div className="mt-3 text-sm text-foreground/90">{r.productInfo}</div>
                <div className="mt-1 text-xs text-muted-foreground">{r.address}</div>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    Next: <span className="text-foreground tabular-nums">{r.nextService}</span>
                  </span>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/customers/$id" params={{ id: r.id }}>
                      View
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {view === "map" && (
        <Card className="mt-4 border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="grid h-[420px] place-items-center p-4">
            <div className="text-center text-muted-foreground">
              <MapIcon className="mx-auto h-8 w-8" />
              <div className="mt-2 text-sm">Map view — {filtered.length} customer pins</div>
            </div>
          </CardContent>
        </Card>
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

function FilterSelect({
  label,
  placeholder,
  options,
}: {
  label: string;
  placeholder: string;
  options: string[];
}) {
  return (
    <Select>
      <SelectTrigger className="h-10 w-auto min-w-[150px] gap-2 rounded-md border-border bg-background">
        <span className="text-muted-foreground">{label}:</span>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ViewToggleBtn({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition-colors",
        active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function ServicePill({ type }: { type: "PAID SERVICE" | "AMC" | "WARRANTY" }) {
  const tone = type === "PAID SERVICE" ? "muted" : type === "AMC" ? "success" : "info";
  return <StatusBadge tone={tone}>{type}</StatusBadge>;
}
