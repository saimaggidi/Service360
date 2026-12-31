import { Link } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { useState, useEffect, useMemo, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { PaginationBar, StatusBadge, StatCard } from "@/components/data-primitives";
import { FilterToggleButton, FilterExpandablePanel, FilterField, ActiveFilterChips, type ActiveFilterChipItem } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Users,
  CheckCircle2,
  PhoneCall,
  Wrench,
  Search,
  List,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  Briefcase,
  RefreshCw,
  Mail,
  MapPin,
  Calendar,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDisplayDate, formatShiftRange, formatTime12h } from "@/lib/date-utils";
import { staffService } from "@/features/staff/services/staff.service";
import { TeamAttendanceRosterTab } from "@/features/staff/components/TeamAttendanceRosterTab";
import { GlobalAttendanceListTab } from "@/features/staff/components/GlobalAttendanceListTab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { StaffDto, StaffStatsDto } from "@/types/staff.types";
import { apiClient, unwrapApiData } from "@/services/api/api-client";
import type { RoleDto } from "@/types/masters.types";

export function StaffListPage() {
  const [view, setView] = useState<"table" | "grid">("table");
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [staffTypeFilter, setStaffTypeFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Live Staff State from GET /api/staff
  const [staffList, setStaffList] = useState<StaffDto[]>([]);
  const [overview, setOverview] = useState<{
    total: number;
    fieldAgents: number;
    officeSalesStaff: number;
    active: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalElements, setTotalElements] = useState(0);

  // Available Roles for Filter Dropdown (Lazy-loaded only when filters are opened)
  const [roles, setRoles] = useState<Array<{ id: string; name: string }>>([]);
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [hasLoadedRoles, setHasLoadedRoles] = useState(false);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (staffTypeFilter !== "all" ? 1 : 0) +
    (roleFilter !== "all" ? 1 : 0);

  const handleResetFilters = () => {
    setStatusFilter("all");
    setStaffTypeFilter("all");
    setRoleFilter("all");
  };

  const activeFilterChips = useMemo<ActiveFilterChipItem[]>(() => {
    const chips: ActiveFilterChipItem[] = [];
    if (statusFilter !== "all") {
      chips.push({
        id: "statusFilter",
        label: "Status",
        value: statusFilter,
        onRemove: () => setStatusFilter("all"),
      });
    }
    if (staffTypeFilter !== "all") {
      chips.push({
        id: "staffTypeFilter",
        label: "Staff Type",
        value: staffTypeFilter,
        onRemove: () => setStaffTypeFilter("all"),
      });
    }
    if (roleFilter !== "all") {
      const roleLabel = roles.find((r) => r.id === roleFilter)?.name ?? roleFilter;
      chips.push({
        id: "roleFilter",
        label: "Role",
        value: roleLabel,
        onRemove: () => setRoleFilter("all"),
      });
    }
    return chips;
  }, [statusFilter, staffTypeFilter, roleFilter, roles]);

  // Fetch live staff data and overview from GET /api/staff and GET /api/staff/overview
  const fetchStaffData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [listResult, overviewResult] = await Promise.allSettled([
        staffService.getStaffList(),
        staffService.getOverview(),
      ]);

      if (listResult.status === "fulfilled") {
        const response = listResult.value;
        const records = Array.isArray(response.data) ? response.data : [];
        setStaffList(records);
        setTotalElements(response.totalElements || records.length);
      } else {
        throw listResult.reason;
      }

      if (overviewResult.status === "fulfilled") {
        setOverview(overviewResult.value);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[StaffListPage] Failed to fetch staff list:", msg);
      setError(msg);
      toast.error(`Failed to load staff list: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load staff on mount
  useEffect(() => {
    fetchStaffData();
  }, [fetchStaffData]);

  // Fetch available roles from GET /api/roles/options ONLY when user opens the filter panel
  useEffect(() => {
    if (!showFilters || hasLoadedRoles) return;

    let isMounted = true;
    async function loadRoles() {
      setLoadingRoles(true);
      try {
        type RoleOptionItem = { id: string; name: string; isSystem?: boolean };
        const res = await apiClient.get<RoleOptionItem[] | { data?: RoleOptionItem[] | null }>(
          "/api/roles/options"
        );
        const data = unwrapApiData(res);
        if (isMounted && Array.isArray(data)) {
          setRoles(data);
          setHasLoadedRoles(true);
        }
      } catch (err: unknown) {
        console.warn("[StaffListPage] Failed to fetch roles:", err);
      } finally {
        if (isMounted) setLoadingRoles(false);
      }
    }
    loadRoles();
    return () => {
      isMounted = false;
    };
  }, [showFilters, hasLoadedRoles]);

  // Filtered staff list computed declaratively
  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      const search = q.trim().toLowerCase();
      const matchesSearch =
        !search ||
        s.name.toLowerCase().includes(search) ||
        (s.phone && s.phone.includes(search)) ||
        (s.email && s.email.toLowerCase().includes(search)) ||
        (s.code && s.code.toLowerCase().includes(search)) ||
        (s.id && s.id.toLowerCase().includes(search)) ||
        (s.role?.name && s.role.name.toLowerCase().includes(search)) ||
        (s.residentialAddress && s.residentialAddress.toLowerCase().includes(search));

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && s.isActive !== false) ||
        (statusFilter === "inactive" && s.isActive === false);

      const matchesStaffType =
        staffTypeFilter === "all" ||
        (staffTypeFilter === "Field Agent" && s.staffType === "Field Agent") ||
        (staffTypeFilter === "Office / Sales Staff" && s.staffType === "Office / Sales Staff");

      const matchesRole =
        roleFilter === "all" ||
        s.roleId === roleFilter ||
        (s.role?.id && s.role.id === roleFilter) ||
        (s.role?.name && s.role.name.toLowerCase() === roleFilter.toLowerCase());

      return matchesSearch && matchesStatus && matchesStaffType && matchesRole;
    }).sort((a, b) => {
      const rank = (s: typeof a) => {
        if (s.todayDutyStatus === "On Duty") return 0;
        if (s.todayDutyStatus === "On Break") return 1;
        if (s.isOnDuty) return 0;
        return 2;
      };
      return rank(a) - rank(b);
    });
  }, [staffList, q, statusFilter, staffTypeFilter, roleFilter]);

  // Pagination calculations
  const totalItems = filteredStaff.length;
  const calculatedTotalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, calculatedTotalPages);

  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedStaff = useMemo(() => {
    return filteredStaff.slice(startIndex, endIndex);
  }, [filteredStaff, startIndex, endIndex]);

  // Reset page number on filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [q, statusFilter, staffTypeFilter, roleFilter, pageSize]);

  // Compute stat metrics from live data
  const totalCount = staffList.length;
  const fieldAgentsCount = staffList.filter((s) => s.staffType === "Field Agent").length;
  const officeSalesCount = staffList.filter((s) => s.staffType === "Office / Sales Staff").length;
  const activeCount = staffList.filter((s) => s.isActive !== false).length;

  return (
    <AppShell
      title="Staff List"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchStaffData}
            disabled={loading}
            className="h-9 gap-1.5 cursor-pointer text-xs font-semibold border-border/70 hover:bg-muted"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin text-primary")} />
            <span>Refresh</span>
          </Button>
          {hasPermission("staff:create") && (
            <Button size="sm" asChild className="h-9 gap-1.5 cursor-pointer font-bold shadow-xs">
              <Link to="/staff-list/new">
                <Plus className="h-4 w-4" />
                <span>Add Staff Member</span>
              </Link>
            </Button>
          )}
        </div>
      }
    >
      <Tabs defaultValue="directory" className="w-full">
        <TabsList className="grid w-full max-w-xl grid-cols-3">
          <TabsTrigger value="directory" className="text-xs font-semibold cursor-pointer">
            Staff Directory
          </TabsTrigger>
          <TabsTrigger value="roster" className="text-xs font-semibold cursor-pointer">
            Attendance &amp; Roster
          </TabsTrigger>
          <TabsTrigger value="attendance-list" className="text-xs font-semibold cursor-pointer">
            Attendance List
          </TabsTrigger>
        </TabsList>

        <TabsContent value="directory" className="mt-4 space-y-4">
      {/* 1. Stat Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Staff Members"
          value={String(overview?.total ?? totalCount)}
          hint="Registered in organization"
          icon={Users}
          tone="primary"
        />
        <StatCard
          label="Field Agents"
          value={String(overview?.fieldAgents ?? fieldAgentsCount)}
          hint="On-site service technicians"
          icon={Wrench}
          tone="info"
        />
        <StatCard
          label="Office & Sales Staff"
          value={String(overview?.officeSalesStaff ?? officeSalesCount)}
          hint="Support & Operations"
          icon={Briefcase}
          tone="warning"
        />
        <StatCard
          label="Active Roster"
          value={String(overview?.active ?? activeCount)}
          hint={
            overview && overview.total > 0
              ? `${Math.round((overview.active / overview.total) * 100)}% Active rate`
              : `${totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0}% Active rate`
          }
          icon={CheckCircle2}
          tone="success"
        />
      </div>

      {/* 2. Filter & Search Bar */}
      <div className="mt-5 rounded-xl border bg-card p-3 shadow-[var(--shadow-elegant)] border-border/70 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name, phone, email, designation, ID…"
              className="h-10 rounded-full border-border/70 pl-9 text-xs bg-background"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters(!showFilters)}
              activeCount={activeFilterCount}
            />

            <div className="inline-flex items-center rounded-md border bg-background p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setView("table")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                  view === "table"
                    ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                <List className="h-3.5 w-3.5" />
                <span>Table</span>
              </button>
              <button
                type="button"
                onClick={() => setView("grid")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border-0",
                  view === "grid"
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
          cols={3}
        >
          <FilterField label="Staff Type">
            <Select value={staffTypeFilter} onValueChange={setStaffTypeFilter}>
              <SelectTrigger className="h-9 w-full border-border bg-background text-xs">
                <SelectValue placeholder="All Staff Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Staff Types</SelectItem>
                <SelectItem value="Field Agent">Field Agent</SelectItem>
                <SelectItem value="Office / Sales Staff">Office / Sales Staff</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Status">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-full border-border bg-background text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="Role / Designation">
            <Select value={roleFilter} onValueChange={setRoleFilter} disabled={loadingRoles && roles.length === 0}>
              <SelectTrigger className="h-9 w-full border-border bg-background text-xs">
                <SelectValue placeholder={loadingRoles ? "Loading roles..." : "All Roles"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {loadingRoles && roles.length === 0 ? (
                  <div className="flex items-center justify-center p-2 text-xs text-muted-foreground">
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin text-primary" />
                    <span>Loading roles...</span>
                  </div>
                ) : (
                  roles.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </FilterField>
        </FilterExpandablePanel>
      </div>

      <ActiveFilterChips chips={activeFilterChips} onClearAll={handleResetFilters} />

      {/* 3. Error Banner */}
      {error && !loading && (
        <div className="mt-4 flex items-center justify-between p-4 rounded-xl border border-destructive/30 bg-destructive/5 text-destructive text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Failed to load staff list from server: {error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchStaffData}
            className="h-7 text-xs border-destructive/40 text-destructive hover:bg-destructive/10 cursor-pointer"
          >
            Retry
          </Button>
        </div>
      )}

      {/* 4. Loading State */}
      {loading ? (
        <Card className="mt-4 border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="p-16 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-foreground">Loading Staff Members...</h3>
              <p className="text-xs text-muted-foreground">Fetching records from live staff catalog</p>
            </div>
          </CardContent>
        </Card>
      ) : view === "table" ? (
        /* 5. Table View */
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 w-12 font-semibold">SL.No.</th>
                  <th className="px-4 py-3 font-semibold">STAFF</th>
                  <th className="px-4 py-3 font-semibold">ROLE / DESIGNATION</th>
                  <th className="px-4 py-3 font-semibold">STAFF TYPE</th>
                  <th className="px-4 py-3 font-semibold">DUTY STATUS</th>
                  <th className="px-4 py-3 font-semibold">STATUS</th>
                  <th className="px-4 py-3 text-right font-semibold">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {paginatedStaff.map((staff, idx) => {
                  const shiftDisplay = formatShiftRange(staff.shiftStartTime, staff.shiftEndTime);
                  const isStaffActive = staff.isActive !== false;

                  return (
                    <tr
                      key={staff.id}
                      className="border-b last:border-0 align-middle hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-4 w-12 text-muted-foreground font-mono text-xs">
                        {String(startIndex + idx + 1).padStart(2, "0")}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                              {staff.name
                                .split(" ")
                                .map((n) => n[0])
                                .slice(0, 2)
                                .join("")
                                .toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="font-semibold text-foreground text-sm flex items-center gap-1.5">
                              <span>{staff.name}</span>
                              {staff.code && (
                                <span className="font-mono text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                  {staff.code}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground font-medium flex items-center gap-2 mt-0.5">
                              <span>{staff.phone}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div>
                          <div className="font-semibold text-foreground text-xs">
                            {staff.role?.name || "Staff Member"}
                          </div>
                          {staff.experienceYears ? (
                            <div className="text-[11px] text-muted-foreground">
                              {staff.experienceYears} yrs experience
                            </div>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs whitespace-nowrap">
                        {staff.staffType ? (
                          <Badge
                            variant="outline"
                            className={cn(
                              "font-semibold text-[11px] px-2.5 py-0.5 rounded-full border shadow-2xs",
                              staff.staffType === "Field Agent"
                                ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800"
                                : "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800"
                            )}
                          >
                            {staff.staffType}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs whitespace-nowrap">
                        <StatusBadge
                          tone={
                            staff.todayDutyStatus === "On Break"
                              ? "destructive"
                              : staff.todayDutyStatus === "On Duty" || staff.isOnDuty
                              ? "success"
                              : "muted"
                          }
                        >
                          {staff.todayDutyStatus || (staff.isOnDuty ? "On Duty" : "Off Duty")}
                        </StatusBadge>
                        {shiftDisplay && shiftDisplay !== "—" && (
                          <div className="mt-1 text-[11px] text-muted-foreground">{shiftDisplay}</div>
                        )}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <StatusBadge tone={isStaffActive ? "success" : "muted"}>
                          {isStaffActive ? "Active" : "Inactive"}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                          className="h-8 cursor-pointer font-bold text-xs border rounded-lg text-foreground hover:bg-muted"
                        >
                          <Link to="/staff-list/$staffId" params={{ staffId: staff.id }}>
                            View Profile
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {paginatedStaff.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-12 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Users className="h-8 w-8 text-muted-foreground/40" />
                        <span className="font-semibold text-sm">No staff members found</span>
                        <p className="text-xs text-muted-foreground">
                          {q || activeFilterCount > 0
                            ? "Try adjusting your search query or filters"
                            : "Get started by adding your first staff member"}
                        </p>
                        {(!q && activeFilterCount === 0 && hasPermission("staff:create")) && (
                          <Button size="sm" asChild className="mt-2 text-xs font-bold">
                            <Link to="/staff-list/new">
                              <Plus className="h-3.5 w-3.5 mr-1" />
                              Add Staff Member
                            </Link>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationBar
            currentPage={activePage}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </Card>
      ) : (
        /* 6. Grid (Card) View */
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {paginatedStaff.map((staff) => {
            const isField = staff.staffType === "Field Agent";
            const isStaffActive = staff.isActive !== false;
            const shiftDisplay = formatShiftRange(staff.shiftStartTime, staff.shiftEndTime);

            return (
              <Card
                key={staff.id}
                className="border-border/70 shadow-[var(--shadow-elegant)] hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <CardContent className="p-4 space-y-3.5">
                  <div className="flex items-start gap-3">
                    <Avatar className="h-11 w-11 shrink-0">
                      <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">
                        {staff.name
                          .split(" ")
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 justify-between">
                        <div className="truncate font-bold text-sm text-foreground">
                          {staff.name}
                        </div>
                        <StatusBadge tone={isStaffActive ? "success" : "muted"}>
                          {isStaffActive ? "Active" : "Inactive"}
                        </StatusBadge>
                      </div>

                      <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                        <Badge
                          variant="outline"
                          className={cn(
                            "font-semibold text-[9px] px-2 py-0.5 rounded-full border shadow-2xs",
                            isField
                              ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800"
                              : "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800"
                          )}
                        >
                          {staff.staffType || "Field Agent"}
                        </Badge>
                        <span className="text-xs text-muted-foreground font-medium">
                          {staff.role?.name || "Staff Member"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-muted-foreground border-t border-border/60 pt-3">
                    <div className="flex items-center gap-2">
                      <PhoneCall className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span className="font-medium text-foreground">{staff.phone}</span>
                    </div>
                    {staff.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span className="truncate">{staff.email}</span>
                      </div>
                    )}
                    {staff.residentialAddress && (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span className="truncate">{staff.residentialAddress}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>Joined: {formatDisplayDate(staff.joiningDate)}</span>
                    </div>
                    {shiftDisplay !== "—" && (
                      <div className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span>Shift: {shiftDisplay}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/20 border text-xs">
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      Monthly Base Salary:
                    </span>
                    <span className="font-bold text-foreground">
                      {staff.monthlyBaseSalary
                        ? `₹${staff.monthlyBaseSalary.toLocaleString("en-IN")}`
                        : "—"}
                    </span>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="w-full h-8 text-xs font-semibold cursor-pointer border-border/70 hover:bg-muted"
                  >
                    <Link to="/staff-list/$staffId" params={{ staffId: staff.id }}>
                      View Full Profile
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
          {paginatedStaff.length === 0 && (
            <div className="col-span-full p-12 text-center text-muted-foreground border rounded-xl bg-card">
              <div className="flex flex-col items-center justify-center gap-2">
                <Users className="h-8 w-8 text-muted-foreground/40" />
                <span className="font-semibold text-sm">No staff members found</span>
                <p className="text-xs text-muted-foreground">
                  {q || activeFilterCount > 0
                    ? "Try adjusting your search query or filters"
                    : "Get started by adding your first staff member"}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pagination Footer for Grid View */}
      {view !== "table" && (
        <Card className="mt-4 overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
          <PaginationBar
            currentPage={activePage}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </Card>
      )}
        </TabsContent>

        <TabsContent value="roster" className="mt-0">
          <TeamAttendanceRosterTab />
        </TabsContent>

        <TabsContent value="attendance-list" className="mt-4">
          <GlobalAttendanceListTab />
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
