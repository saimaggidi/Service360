import React, { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge } from "@/components/data-primitives";
import {
  FilterExpandablePanel,
  FilterField,
  FilterToggleButton,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Award,
  CheckCircle2,
  Eye,
  Gift,
  IndianRupee,
  Loader2,
  Phone,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useReferrals } from "../hooks/useReferrals";
import { AddReferralDrawer } from "./AddReferralDrawer";
import { formatDisplayDate } from "@/lib/date-utils";
import type { CreateReferralInput, ReferralDto } from "@/types/referral.types";

const formatInr = (val?: number | null): string =>
  `₹${Number(val || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export function ReferralsPage() {
  const {
    referrals,
    loading,
    error,
    filters,
    setFilters,
    createReferral,
    updateReferral,
  } = useReferrals();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingReferral, setEditingReferral] = useState<ReferralDto | null>(
    null,
  );
  const [showFilters, setShowFilters] = useState(false);

  const activeFilterCount =
    (filters.status && filters.status !== "all" ? 1 : 0) +
    (filters.category ? 1 : 0);

  const summary = useMemo(() => {
    return referrals.reduce(
      (acc, r) => {
        acc.total += 1;
        if (r.status === "Active") acc.active += 1;
        acc.leads += Number(r.referredLeadsCount || 0);
        acc.customers += Number(r.acquiredCustomersCount || 0);
        acc.business += Number(r.totalBusinessGenerated || 0);
        acc.commissionEarned += Number(r.totalCommissionEarned || 0);
        acc.pendingCommission += Number(r.pendingCommission || 0);
        return acc;
      },
      {
        total: 0,
        active: 0,
        leads: 0,
        customers: 0,
        business: 0,
        commissionEarned: 0,
        pendingCommission: 0,
      },
    );
  }, [referrals]);

  const handleOpenCreate = () => {
    setEditingReferral(null);
    setDrawerOpen(true);
  };

  const handleDrawerSubmit = async (
    input: CreateReferralInput,
    editId?: string,
  ) => {
    if (editId) {
      await updateReferral(editId, input);
      toast.success("Referral profile updated.");
    } else {
      await createReferral(input);
      toast.success(
        "Referral profile created and available in Lead Source dropdowns.",
      );
    }
  };

  return (
    <AppShell
      title="Referral Program"
      subtitle="Manage referral partners, track attributed leads & sales, and approve product commissions."
      actions={
        <Button
          size="sm"
          onClick={handleOpenCreate}
          className="gap-1.5 font-semibold cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Referral
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard
            label="Total Referrals"
            value={String(summary.total)}
            icon={Gift}
            tone="primary"
          />
          <StatCard
            label="Active Profiles"
            value={String(summary.active)}
            icon={CheckCircle2}
            tone="success"
          />
          <StatCard
            label="Referred Leads"
            value={String(summary.leads)}
            icon={Users}
            tone="info"
          />
          <StatCard
            label="Acquired Customers"
            value={String(summary.customers)}
            icon={Award}
            tone="primary"
          />
          <StatCard
            label="Business Generated"
            value={formatInr(summary.business)}
            icon={IndianRupee}
            tone="success"
          />
          <StatCard
            label="Pending Commission"
            value={formatInr(summary.pendingCommission)}
            icon={IndianRupee}
            tone="warning"
          />
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by referral name, company, code, or phone..."
                className="pl-9 h-9 bg-background"
                value={filters.search || ""}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, search: e.target.value }))
                }
              />
            </div>

            <FilterToggleButton
              isOpen={showFilters}
              onToggle={() => setShowFilters((p) => !p)}
              activeCount={activeFilterCount}
            />
          </div>

          <FilterExpandablePanel
            isOpen={showFilters}
            activeCount={activeFilterCount}
            onReset={() => setFilters({ search: filters.search, status: "all" })}
          >
            <FilterField label="Status">
              <Select
                value={filters.status || "all"}
                onValueChange={(val) =>
                  setFilters((prev) => ({
                    ...prev,
                    status: val as "all" | "Active" | "Inactive",
                  }))
                }
              >
                <SelectTrigger className="h-9 bg-background text-xs">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="Category">
              <Select
                value={filters.category || "all"}
                onValueChange={(val) =>
                  setFilters((prev) => ({
                    ...prev,
                    category: val === "all" ? undefined : val,
                  }))
                }
              >
                <SelectTrigger className="h-9 bg-background text-xs">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="Customer">Customer</SelectItem>
                  <SelectItem value="Technician">Technician</SelectItem>
                  <SelectItem value="Employee">Employee</SelectItem>
                  <SelectItem value="Channel Partner">
                    Channel Partner
                  </SelectItem>
                  <SelectItem value="Agency">Agency</SelectItem>
                  <SelectItem value="Dealer">Dealer</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </FilterField>
          </FilterExpandablePanel>
        </div>

        <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
          <CardContent className="p-0 overflow-x-auto">
            {loading ? (
              <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Loading referral profiles...</span>
              </div>
            ) : error ? (
              <div className="py-12 text-center text-sm text-destructive">
                {error}
              </div>
            ) : referrals.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <p className="text-sm font-medium">No referral profiles found</p>
                <p className="text-xs text-muted-foreground">
                  Click &ldquo;Add Referral&rdquo; to register a referral
                  partner.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Referral</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead className="text-right">Leads</TableHead>
                    <TableHead className="text-right">Customers</TableHead>
                    <TableHead className="text-right">Sales</TableHead>
                    <TableHead className="text-right">Business</TableHead>
                    <TableHead className="text-right">Commission</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {referrals.map((ref) => (
                    <TableRow key={ref.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <Link
                            to="/referrals/$id"
                            params={{ id: ref.id }}
                            className="font-semibold text-sm hover:underline text-primary"
                          >
                            {ref.name}
                          </Link>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="font-mono">{ref.code}</span>
                            {ref.companyName && (
                              <span>• {ref.companyName}</span>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {ref.referralCategory}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col text-xs">
                          <span className="flex items-center gap-1 font-medium">
                            <Phone className="h-3 w-3 text-muted-foreground" />
                            {ref.phone}
                          </span>
                          {(ref.city || ref.email) && (
                            <span className="text-muted-foreground truncate max-w-[180px]">
                              {ref.city || ref.email}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {ref.referredLeadsCount ?? 0}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {ref.acquiredCustomersCount ?? 0}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {ref.productSalesCount ?? 0}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatInr(ref.totalBusinessGenerated)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-col items-end text-xs">
                          <span className="font-semibold">
                            {formatInr(ref.totalCommissionEarned)}
                          </span>
                          <span className="text-muted-foreground">
                            Pending: {formatInr(ref.pendingCommission)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          tone={ref.status === "Active" ? "success" : "muted"}
                        >
                          {ref.status}
                        </StatusBadge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDisplayDate(ref.createdDate)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                          className="h-8 text-xs font-semibold gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground ml-auto"
                        >
                          <Link to="/referrals/$id" params={{ id: ref.id }}>
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <AddReferralDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        initialReferral={editingReferral}
        onSubmit={handleDrawerSubmit}
      />
    </AppShell>
  );
}
