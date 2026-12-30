import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { AppShell } from "@/components/app-shell";
import { BackButton } from "@/components/shared";
import {
  StatCard,
  StatusBadge,
  type StatusTone,
} from "@/components/data-primitives";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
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
  Building2,
  CheckCircle2,
  ChevronLeft,
  CreditCard,
  Edit3,
  FileText,
  IndianRupee,
  LayoutGrid,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Power,
  ShoppingBag,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { referralsService } from "../services/referrals.service";
import { AddReferralDrawer } from "./AddReferralDrawer";
import { formatDisplayDate } from "@/lib/date-utils";
import type {
  CreateReferralInput,
  ReferralCommissionHistoryRow,
  ReferralPerformanceDto,
} from "@/types/referral.types";

const formatInr = (val?: number | null): string =>
  `₹${Number(val || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function commissionStatusTone(status: string): StatusTone {
  switch (status) {
    case "Paid":
    case "Completed":
      return "success";
    case "Approved":
      return "info";
    case "On Hold":
      return "warning";
    case "Reversed":
      return "destructive";
    default:
      return "muted";
  }
}

export function ReferralDetailPage() {
  const { id } = useParams({ from: "/referrals_/$id" });

  const [performance, setPerformance] = useState<ReferralPerformanceDto | null>(
    null,
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [editDrawerOpen, setEditDrawerOpen] = useState<boolean>(false);

  // Redeem Commission Wallet dialog state
  const [redeemOpen, setRedeemOpen] = useState<boolean>(false);
  const [redeemAmount, setRedeemAmount] = useState<string>("");
  const [redeemMode, setRedeemMode] = useState<string>("Bank Transfer");
  const [redeemReference, setRedeemReference] = useState<string>("");
  const [redeemNotes, setRedeemNotes] = useState<string>("");
  const [isRedeeming, setIsRedeeming] = useState<boolean>(false);

  // Edit Commission row dialog state
  const [editingCommission, setEditingCommission] = useState<{
    referralCommissionId: string;
    productName: string;
    invoiceNumber: string | null;
    commissionAmount: number;
    status: string;
  } | null>(null);
  const [editCommStatus, setEditCommStatus] = useState<
    "Pending" | "Approved" | "Completed" | "On Hold"
  >("Pending");
  const [editCommAmount, setEditCommAmount] = useState<string>("");
  const [editCommNotes, setEditCommNotes] = useState<string>("");
  const [isSavingCommission, setIsSavingCommission] = useState<boolean>(false);
  const [updatingSaleStatusId, setUpdatingSaleStatusId] = useState<string | null>(
    null,
  );

  const loadPerformance = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await referralsService.getPerformance(id);
      setPerformance(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load referral performance",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPerformance();
  }, [loadPerformance]);

  useEffect(() => {
    if (!performance?.profile) return;
    const prevTitle = document.title;
    const code = performance.profile.code
      ? ` (${performance.profile.code})`
      : "";
    document.title = `${performance.profile.name}${code} | Referrals`;
    return () => {
      document.title = prevTitle;
    };
  }, [performance?.profile]);

  const handleUpdateProfile = async (input: CreateReferralInput) => {
    if (!performance) return;
    await referralsService.update(performance.profile.id, input);
    toast.success("Referral profile updated.");
    await loadPerformance();
  };

  const handleToggleProfileStatus = async () => {
    if (!performance) return;
    const nextStatus =
      performance.profile.status === "Active" ? "Inactive" : "Active";
    try {
      await referralsService.updateStatus(performance.profile.id, nextStatus);
      toast.success(`Referral profile marked ${nextStatus}.`);
      await loadPerformance();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update status",
      );
    }
  };

  const handleOpenRedeem = () => {
    if (!performance) return;
    const avail = performance.overview.redeemableCommission ?? 0;
    setRedeemAmount(avail > 0 ? String(avail) : "");
    setRedeemMode("Bank Transfer");
    setRedeemReference("");
    setRedeemNotes("");
    setRedeemOpen(true);
  };

  const handleConfirmRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!performance) return;
    const amt = Number(redeemAmount);
    const maxAvail = performance.overview.redeemableCommission ?? 0;
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Please enter a valid redeem amount greater than 0.");
      return;
    }
    const isManualPayout = amt > maxAvail;

    setIsRedeeming(true);
    try {
      const payout = await referralsService.redeemCommission(
        performance.profile.id,
        {
          amount: amt,
          paymentMode: redeemMode,
          paymentReference: redeemReference.trim() || null,
          notes: redeemNotes.trim() || null,
          ...(isManualPayout ? { allowManualPayout: true } : {}),
        },
      );
      toast.success(
        `${isManualPayout ? "Manual payout" : "Redeemed"} ${formatInr(payout.amount)} (${payout.payoutCode}) recorded in Payments.`,
      );
      setRedeemOpen(false);
      await loadPerformance();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to redeem commission",
      );
    } finally {
      setIsRedeeming(false);
    }
  };

  const handleSaveEditCommission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCommission) return;
    const nextAmt = Number(editCommAmount);
    if (!Number.isFinite(nextAmt) || nextAmt < 0) {
      toast.error("Commission amount must be 0 or greater.");
      return;
    }

    setIsSavingCommission(true);
    try {
      await referralsService.editCommission(
        editingCommission.referralCommissionId,
        {
          status: editCommStatus,
          commissionAmount: nextAmt,
          paymentNotes: editCommNotes.trim() || null,
        },
      );
      toast.success("Commission record updated.");
      setEditingCommission(null);
      await loadPerformance();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update commission",
      );
    } finally {
      setIsSavingCommission(false);
    }
  };

  const handleInlineSaleStatusChange = async (
    commissionId: string,
    nextStatus: "Pending" | "Approved" | "Completed" | "On Hold",
  ) => {
    setUpdatingSaleStatusId(commissionId);
    try {
      await referralsService.editCommission(commissionId, {
        status: nextStatus,
      });
      toast.success(`Status updated to ${nextStatus}.`);
      await loadPerformance();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update status",
      );
    } finally {
      setUpdatingSaleStatusId(null);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center py-24 text-muted-foreground gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading referral profile...</span>
        </div>
      </AppShell>
    );
  }

  if (error || !performance) {
    return (
      <AppShell>
        <div className="py-16 text-center space-y-4">
          <p className="text-sm text-destructive">
            {error || "Referral profile not found"}
          </p>
          <Link to="/referrals">
            <Button variant="outline">Back to Referrals</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  const {
    profile,
    overview,
    referredLeads,
    acquiredCustomers,
    productSales,
    commissionHistory,
    payoutHistory = [],
    quotations = [],
  } = performance;

  const handleOpenEditCommission = (sale: {
    referralCommissionId: string;
    productName: string;
    invoiceNumber: string | null;
    commissionAmount: number;
    status: string;
  }) => {
    setEditingCommission(sale);
    const normalized =
      sale.status === "Approved" ||
      sale.status === "Completed" ||
      sale.status === "On Hold"
        ? sale.status
        : "Pending";
    setEditCommStatus(normalized);
    setEditCommAmount(String(sale.commissionAmount));
    const histMatch = commissionHistory.find(
      (c) => c.referralCommissionId === sale.referralCommissionId,
    );
    setEditCommNotes(histMatch?.paymentNotes || "");
  };

  const redeemableBalance = overview.redeemableCommission ?? 0;
  const parsedRedeem = Number(redeemAmount);
  const remainingAfterRedeem =
    Number.isFinite(parsedRedeem) && parsedRedeem > 0
      ? Math.max(0, redeemableBalance - parsedRedeem)
      : redeemableBalance;

  const initials =
    profile.name
      .split(" ")
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || profile.name.substring(0, 2).toUpperCase();

  return (
    <AppShell>
      {/* Top back navigation matching Customer & Supplier Profiles */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <BackButton fallbackTo="/referrals" variant="link" label="Back to referrals" />
      </div>

      {/* Profile Header Card matching Customer & Supplier Profiles */}
      <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <Avatar className="h-16 w-16 shrink-0 ring-2 ring-border/50">
                <AvatarFallback className="bg-primary text-primary-foreground text-lg font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-xl font-bold sm:text-2xl text-foreground">
                    {profile.name}
                  </h2>
                  <Badge
                    variant="outline"
                    className="font-mono text-xs px-2 py-0.5 bg-muted/50 border-border/80 text-foreground font-semibold"
                  >
                    {profile.code}
                  </Badge>
                  <StatusBadge
                    tone={profile.status === "Active" ? "success" : "muted"}
                  >
                    {profile.status}
                  </StatusBadge>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                  <Badge
                    variant="outline"
                    className="text-xs bg-primary/10 text-primary border-primary/25 font-semibold px-2 py-0.5"
                  >
                    {profile.referralCategory}
                  </Badge>
                  {profile.companyName && (
                    <span className="inline-flex items-center gap-1 text-muted-foreground font-medium">
                      <Building2 className="h-3.5 w-3.5" />
                      {profile.companyName}
                    </span>
                  )}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                  <a
                    href={`tel:${profile.phone}`}
                    className="inline-flex items-center gap-1 hover:text-primary transition-colors"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0 text-foreground/70" />
                    <span className="font-medium text-foreground/90">
                      {profile.phone}
                    </span>
                  </a>
                  {profile.email && (
                    <a
                      href={`mailto:${profile.email}`}
                      className="inline-flex items-center gap-1 hover:text-primary transition-colors"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0 text-foreground/70" />
                      <span>{profile.email}</span>
                    </a>
                  )}
                  {(profile.address || profile.city || profile.state) && (
                    <span className="inline-flex items-center gap-1 text-foreground/90 font-medium">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>
                        {[profile.address, profile.city, profile.state]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasPermission("referrals:edit") && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleToggleProfileStatus}
                    className="gap-1.5 cursor-pointer"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {profile.status === "Active" ? "Deactivate" : "Activate"}
                  </Button>
                  <Button
                    size="sm"
                    className="gap-1.5 font-bold bg-primary text-white hover:bg-primary/95 cursor-pointer shadow-xs"
                    onClick={() => setEditDrawerOpen(true)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Profile
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI Strip matching existing 4-column StatCard grid */}
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Leads Generated"
          value={String(overview.totalLeadsGenerated)}
          hint={`${overview.convertedLeads} converted • ${overview.pendingLeads} active • ${quotations.length} quotes`}
          icon={Users}
          tone="primary"
        />
        <StatCard
          label="Customers Acquired"
          value={String(acquiredCustomers.length)}
          hint={`${overview.directCustomersAcquired} direct • ${overview.totalProductSales} sales`}
          icon={Award}
          tone="info"
        />
        <StatCard
          label="Business Generated"
          value={formatInr(overview.totalBusinessGenerated)}
          hint={
            Number(overview.totalBalanceDue || 0) > 0
              ? `Incl. GST • Due ${formatInr(overview.totalBalanceDue)}`
              : overview.totalBusinessGenerated > 0
                ? "Incl. GST • All cleared"
                : "Incl. GST billed sales"
          }
          icon={ShoppingBag}
          tone="success"
        />
        <StatCard
          label="Commission Earned"
          value={formatInr(overview.totalCommissionEarned)}
          hint={`Across ${overview.totalProductSales} eligible product sales`}
          icon={IndianRupee}
          tone="warning"
        />
      </div>

      {/* Clubbed Commission Wallet & Redemption Card */}
      <Card className="mt-4 border-border/70 shadow-[var(--shadow-elegant)] bg-card">
        <CardContent className="p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Commission Wallet &amp; Settlement
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                All earned commissions across multiple invoices are clubbed here
                for partial or full payout redemption.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-4 sm:gap-6 w-full md:w-auto">
            <div>
              <span className="text-[11px] font-medium text-muted-foreground block">
                Total Earned
              </span>
              <span className="text-base font-bold text-foreground">
                {formatInr(overview.totalCommissionEarned)}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-medium text-muted-foreground block">
                Redeemed / Paid
              </span>
              <span className="text-base font-bold text-muted-foreground">
                {formatInr(overview.paidCommission)}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-medium text-muted-foreground block">
                Available to Redeem
              </span>
              <span className="text-base font-extrabold text-emerald-600">
                {formatInr(redeemableBalance)}
              </span>
            </div>

            <Button
              size="sm"
              disabled={
                redeemableBalance <= 0 &&
                productSales.length === 0 &&
                overview.totalBusinessGenerated <= 0
              }
              onClick={handleOpenRedeem}
              className="gap-1.5 font-semibold cursor-pointer"
            >
              <IndianRupee className="h-3.5 w-3.5" />
              Redeem Commission
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Left-aligned Profile Tabs matching CustomerDetailPage & SupplierDetailPage */}
      <Tabs defaultValue="overview" className="mt-4">
        <TabsList className="w-full shrink-0">
          <TabsTrigger
            value="overview"
            className="gap-2 text-xs font-semibold px-3 shrink-0"
          >
            <LayoutGrid className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger
            value="leads"
            className="gap-2 text-xs font-semibold px-3 shrink-0"
          >
            <Users className="h-4 w-4" />
            Referred Leads ({referredLeads.length})
          </TabsTrigger>
          <TabsTrigger
            value="customers"
            className="gap-2 text-xs font-semibold px-3 shrink-0"
          >
            <CheckCircle2 className="h-4 w-4" />
            Acquired Customers ({acquiredCustomers.length})
          </TabsTrigger>
          <TabsTrigger
            value="quotations"
            className="gap-2 text-xs font-semibold px-3 shrink-0"
          >
            <FileText className="h-4 w-4" />
            Quotations ({quotations.length})
          </TabsTrigger>
          <TabsTrigger
            value="sales"
            className="gap-2 text-xs font-semibold px-3 shrink-0"
          >
            <ShoppingBag className="h-4 w-4" />
            Product Sales ({productSales.length})
          </TabsTrigger>
          <TabsTrigger
            value="commissions"
            className="gap-2 text-xs font-semibold px-3 shrink-0"
          >
            <CreditCard className="h-4 w-4" />
            Commission History ({payoutHistory.length})
          </TabsTrigger>
        </TabsList>

        {/* 1. OVERVIEW TAB */}
        <TabsContent value="overview" className="mt-4 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card">
              <CardHeader>
                <CardTitle className="text-base">
                  Referral Profile Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{profile.phone}</span>
                </div>
                {profile.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span>{profile.email}</span>
                  </div>
                )}
                {(profile.address || profile.city || profile.state) && (
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <span>
                      {[profile.address, profile.city, profile.state]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </div>
                )}
                <div className="pt-2 border-t text-xs text-muted-foreground">
                  Created on {formatDisplayDate(profile.createdDate)}
                </div>
                {profile.remarks && (
                  <div className="pt-2 border-t">
                    <span className="text-xs font-semibold text-muted-foreground block mb-1">
                      Remarks
                    </span>
                    <p className="text-sm">{profile.remarks}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card">
              <CardHeader>
                <CardTitle className="text-base">
                  Commission &amp; Pipeline Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-xs text-muted-foreground block">
                    Pending Leads
                  </span>
                  <span className="text-lg font-bold">
                    {overview.pendingLeads}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">
                    Lost Leads
                  </span>
                  <span className="text-lg font-bold">
                    {overview.lostLeads}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">
                    Total Earned
                  </span>
                  <span className="text-lg font-bold">
                    {formatInr(overview.totalCommissionEarned)}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">
                    Available to Redeem
                  </span>
                  <span className="text-lg font-bold text-emerald-600">
                    {formatInr(redeemableBalance)}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">
                    Paid Out
                  </span>
                  <span className="text-lg font-bold text-blue-600">
                    {formatInr(overview.paidCommission)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 2. REFERRED LEADS TAB */}
        <TabsContent value="leads" className="mt-4">
          <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <CardContent className="p-0 overflow-x-auto">
              {referredLeads.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No leads attributed to this referral yet.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Lead</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Assigned To</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Est. Value</TableHead>
                      <TableHead>Converted Customer</TableHead>
                      <TableHead className="text-right">Closed Sales (Incl. GST)</TableHead>
                      <TableHead className="text-right">Payment Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {referredLeads.map((lead) => {
                      const dueAmt = Number(lead.balanceDue || 0);
                      const paidAmt = Number(lead.paidAmount || 0);
                      const pStatus =
                        lead.paymentStatus ??
                        (lead.actualClosedSalesValue <= 0
                          ? "No Billing"
                          : dueAmt <= 0
                            ? "Cleared"
                            : paidAmt > 0
                              ? "Partial"
                              : "Due");
                      return (
                        <TableRow key={lead.leadId}>
                          <TableCell>
                            <Link
                              to="/leads/$id"
                              params={{ id: lead.leadId }}
                              className="font-semibold text-primary hover:underline"
                            >
                              {lead.customerName}
                            </Link>
                            <div className="text-xs font-mono text-muted-foreground">
                              {lead.code}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">{lead.phone}</TableCell>
                          <TableCell className="text-xs">
                            {formatDisplayDate(lead.createdDate)}
                          </TableCell>
                          <TableCell className="text-xs">
                            {lead.assignedEmployee || "Unassigned"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">
                              {lead.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatInr(lead.estimatedDealValue)}
                          </TableCell>
                          <TableCell className="text-xs">
                            {lead.convertedCustomerId ? (
                              <Link
                                to="/customers/$id"
                                params={{ id: lead.convertedCustomerId }}
                                className="text-primary hover:underline font-medium"
                              >
                                {lead.convertedCustomerName || "View Customer"}
                              </Link>
                            ) : (
                              "—"
                            )}
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatInr(lead.actualClosedSalesValue)}
                          </TableCell>
                          <TableCell className="text-right">
                            {pStatus === "No Billing" ? (
                              <span className="text-xs text-muted-foreground">—</span>
                            ) : pStatus === "Cleared" ? (
                              <StatusBadge tone="success">Cleared</StatusBadge>
                            ) : (
                              <div className="inline-flex flex-col items-end gap-0.5">
                                <StatusBadge tone={pStatus === "Partial" ? "warning" : "destructive"}>
                                  {`Due ${formatInr(dueAmt)}`}
                                </StatusBadge>
                                {paidAmt > 0 && (
                                  <span className="text-[10px] text-muted-foreground tabular-nums">
                                    Paid {formatInr(paidAmt)}
                                  </span>
                                )}
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3. ACQUIRED CUSTOMERS TAB */}
        <TabsContent value="customers" className="mt-4">
          <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <CardContent className="p-0 overflow-x-auto">
              {acquiredCustomers.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No customers acquired through this referral yet.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Origin</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead className="text-right">Purchases</TableHead>
                      <TableHead className="text-right">
                        Total Billing (Incl. GST)
                      </TableHead>
                      <TableHead className="text-right">Due / Status</TableHead>
                      <TableHead>Last Purchase</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {acquiredCustomers.map((cust) => {
                      const dueAmt = Number(cust.totalBalanceDue || 0);
                      const paidAmt = Number(cust.totalPaidAmount || 0);
                      const pStatus =
                        cust.paymentStatus ??
                        (cust.totalPurchases === 0
                          ? "No Billing"
                          : dueAmt <= 0
                            ? "Cleared"
                            : paidAmt > 0
                              ? "Partial"
                              : "Due");
                      return (
                        <TableRow key={cust.customerId}>
                          <TableCell>
                            <Link
                              to="/customers/$id"
                              params={{ id: cust.customerId }}
                              className="font-semibold text-primary hover:underline"
                            >
                              {cust.name}
                            </Link>
                            <div className="text-xs font-mono text-muted-foreground">
                              {cust.code}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">{cust.phone}</TableCell>
                          <TableCell className="text-xs">
                            {cust.sourceLeadCode ? (
                              <Badge variant="secondary" className="text-[11px]">
                                Lead {cust.sourceLeadCode}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[11px]">
                                Direct Acquisition
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-xs">
                            {formatDisplayDate(cust.createdDate)}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {cust.totalPurchases}
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatInr(cust.totalBusinessGenerated)}
                          </TableCell>
                          <TableCell className="text-right">
                            {pStatus === "No Billing" ? (
                              <span className="text-xs text-muted-foreground">—</span>
                            ) : pStatus === "Cleared" ? (
                              <StatusBadge tone="success">Cleared</StatusBadge>
                            ) : (
                              <div className="inline-flex flex-col items-end gap-0.5">
                                <StatusBadge tone={pStatus === "Partial" ? "warning" : "destructive"}>
                                  {`Due ${formatInr(dueAmt)}`}
                                </StatusBadge>
                                {paidAmt > 0 && (
                                  <span className="text-[10px] text-muted-foreground tabular-nums">
                                    Paid {formatInr(paidAmt)}
                                  </span>
                                )}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-xs">
                            {cust.lastPurchaseDate
                              ? formatDisplayDate(cust.lastPurchaseDate)
                              : "—"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3.5 QUOTATIONS TAB */}
        <TabsContent value="quotations" className="mt-4">
          <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <CardContent className="p-0 overflow-x-auto">
              {quotations.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No quotations attributed to this referral yet.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Quotation</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Linked Lead / Status</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Quote Date</TableHead>
                      <TableHead>Valid Until</TableHead>
                      <TableHead className="text-right">Total (Incl. GST)</TableHead>
                      <TableHead className="text-right">Quote Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {quotations.map((q) => (
                      <TableRow key={q.quotationId}>
                        <TableCell>
                          <Link
                            to="/quotations/$id"
                            params={{ id: q.quotationId }}
                            className="font-mono text-xs font-semibold text-primary hover:underline"
                          >
                            {q.code}
                          </Link>
                        </TableCell>
                        <TableCell className="text-xs font-medium">
                          {q.customerId ? (
                            <Link
                              to="/customers/$id"
                              params={{ id: q.customerId }}
                              className="text-primary hover:underline"
                            >
                              {q.customerName}
                            </Link>
                          ) : (
                            q.customerName
                          )}
                        </TableCell>
                        <TableCell className="text-xs">
                          {q.leadId ? (
                            <div className="flex flex-col items-start gap-1">
                              <Link
                                to="/leads/$id"
                                params={{ id: q.leadId }}
                                className="font-mono text-[11px] font-semibold text-primary hover:underline"
                              >
                                {q.leadCode || "View Lead"}
                              </Link>
                              {q.leadStatus && (
                                <Badge variant="secondary" className="text-[10px]">
                                  {q.leadStatus}
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">{q.customerPhone}</TableCell>
                        <TableCell className="text-xs">
                          {formatDisplayDate(q.quoteDate)}
                        </TableCell>
                        <TableCell className="text-xs">
                          {formatDisplayDate(q.validUntil)}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatInr(q.grandTotal)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline" className="text-xs">
                            {q.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 4. PRODUCT SALES TAB */}
        <TabsContent value="sales" className="mt-4">
          <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <CardContent className="p-0 overflow-x-auto">
              {productSales.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No product sales attributed to this referral yet.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sale Date</TableHead>
                      <TableHead>Invoice</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">
                        Taxable Value
                      </TableHead>
                      <TableHead>Commission Rule</TableHead>
                      <TableHead className="text-right">Commission</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {productSales.map((sale) => (
                      <TableRow key={sale.referralCommissionId}>
                        <TableCell className="text-xs">
                          {formatDisplayDate(sale.saleDate)}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          <div>{sale.invoiceNumber || "—"}</div>
                          {sale.invoiceNumber && (() => {
                            const invDue = Number(sale.invoiceBalanceDue || 0);
                            const invStatus =
                              sale.invoicePaymentStatus ??
                              (invDue > 0 ? "Due" : "Cleared");
                            if (invStatus === "Cleared") {
                              return (
                                <div className="mt-1 font-sans">
                                  <Badge
                                    variant="outline"
                                    className="bg-emerald-500/10 text-emerald-700 border-emerald-500/30 text-[10px] font-semibold"
                                  >
                                    Cleared
                                  </Badge>
                                </div>
                              );
                            }
                            if (invStatus === "No Billing") return null;
                            return (
                              <div className="mt-1 font-sans">
                                <Badge
                                  variant="outline"
                                  className="bg-amber-500/10 text-amber-700 border-amber-500/30 text-[10px] font-semibold"
                                >
                                  {invStatus === "Partial"
                                    ? `Partial • Due ${formatInr(invDue)}`
                                    : `Due ${formatInr(invDue)}`}
                                </Badge>
                              </div>
                            );
                          })()}
                        </TableCell>
                        <TableCell className="text-xs">
                          {sale.customerId ? (
                            <Link
                              to="/customers/$id"
                              params={{ id: sale.customerId }}
                              className="text-primary hover:underline font-medium"
                            >
                              {sale.customerName || "Customer"}
                            </Link>
                          ) : (
                            sale.customerName || "—"
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium">
                            {sale.productName}
                          </div>
                          {sale.sku && (
                            <div className="text-xs text-muted-foreground">
                              SKU: {sale.sku}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {sale.quantity}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatInr(sale.taxableValue)}
                        </TableCell>
                        <TableCell className="text-xs">
                          {sale.commissionType === "Percentage"
                            ? `${sale.commissionRateOrAmount}%`
                            : `${formatInr(sale.commissionRateOrAmount)} / unit`}
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {formatInr(sale.commissionAmount)}
                        </TableCell>
                        <TableCell>
                          {sale.status === "Reversed" ||
                          sale.status === "Paid" ? (
                            <StatusBadge tone={commissionStatusTone(sale.status)}>
                              {sale.status}
                            </StatusBadge>
                          ) : (
                            <Select
                              value={sale.status}
                              disabled={
                                updatingSaleStatusId ===
                                sale.referralCommissionId
                              }
                              onValueChange={(val) =>
                                handleInlineSaleStatusChange(
                                  sale.referralCommissionId,
                                  val as
                                    | "Pending"
                                    | "Approved"
                                    | "Completed"
                                    | "On Hold",
                                )
                              }
                            >
                              <SelectTrigger className="h-7 w-[125px] text-xs font-semibold">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Pending">Pending</SelectItem>
                                <SelectItem value="Approved">
                                  Approved
                                </SelectItem>
                                <SelectItem value="Completed">
                                  Completed
                                </SelectItem>
                                <SelectItem value="On Hold">On Hold</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {sale.status !== "Reversed" &&
                            sale.status !== "Paid" && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs font-semibold gap-1 cursor-pointer"
                                onClick={() => handleOpenEditCommission(sale)}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                Edit
                              </Button>
                            )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 5. COMMISSION HISTORY TAB */}
        <TabsContent value="commissions" className="mt-4">
          <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <CardHeader className="py-3 px-4 border-b">
              <CardTitle className="text-sm font-bold">
                Payout &amp; Redemption History ({payoutHistory.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              {payoutHistory.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No commission payouts redeemed yet. Use the Commission Wallet
                  above to redeem earned commissions.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Payout Code</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Payment Mode</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Notes</TableHead>
                      <TableHead className="text-right">Amount Paid</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payoutHistory.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono text-xs font-semibold">
                          {p.payoutCode}
                        </TableCell>
                        <TableCell className="text-xs">
                          {formatDisplayDate(p.paidAt)}
                        </TableCell>
                        <TableCell className="text-xs">
                          {p.paymentMode}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {p.paymentReference || "—"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {p.notes || "—"}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-emerald-600">
                          {formatInr(p.amount)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge tone={commissionStatusTone(p.status)}>
                            {p.status}
                          </StatusBadge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <AddReferralDrawer
        open={editDrawerOpen}
        onOpenChange={setEditDrawerOpen}
        initialReferral={profile}
        onSubmit={handleUpdateProfile}
      />

      {/* Redeem Commission Wallet Modal */}
      <Dialog open={redeemOpen} onOpenChange={setRedeemOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Redeem Commission Payout</DialogTitle>
            <DialogDescription>
              Pay out any partial or full amount from {profile.name}&apos;s
              clubbed commission balance.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmRedeem} className="space-y-4">
            <div className="grid grid-cols-3 gap-2 rounded-lg border bg-muted/30 p-3 text-xs">
              <div>
                <span className="text-muted-foreground block">
                  Clubbed Earned
                </span>
                <span className="font-bold text-foreground">
                  {formatInr(overview.totalCommissionEarned)}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Redeemed</span>
                <span className="font-bold text-muted-foreground">
                  {formatInr(overview.paidCommission)}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Available</span>
                <span className="font-bold text-emerald-600">
                  {formatInr(redeemableBalance)}
                </span>
              </div>
            </div>

            {(redeemableBalance <= 0 ||
              (Number.isFinite(parsedRedeem) && parsedRedeem > redeemableBalance)) && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-800 dark:text-amber-300">
                No pre-declared commission balance covers this amount. Proceeding
                will record a <strong>manual payout</strong> against{" "}
                {profile.name}&apos;s referral sales.
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="redeem-amt" className="text-xs font-semibold">
                Redeem Amount (₹) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="redeem-amt"
                type="number"
                step="0.01"
                min="1"
                value={redeemAmount}
                onChange={(e) => setRedeemAmount(e.target.value)}
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Remaining balance after payout:{" "}
                <strong className="text-foreground">
                  {formatInr(remainingAfterRedeem)}
                </strong>
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Payment Mode</Label>
              <Select value={redeemMode} onValueChange={setRedeemMode}>
                <SelectTrigger>
                  <SelectValue placeholder="Select payment mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Cheque">Cheque</SelectItem>
                  <SelectItem value="Card">Card</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="redeem-ref" className="text-xs font-semibold">
                Payment Reference (UPI / NEFT / Voucher)
              </Label>
              <Input
                id="redeem-ref"
                placeholder="e.g. UPI-123456789"
                value={redeemReference}
                onChange={(e) => setRedeemReference(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="redeem-notes" className="text-xs font-semibold">
                Notes
              </Label>
              <Textarea
                id="redeem-notes"
                rows={2}
                placeholder="Optional settlement notes..."
                value={redeemNotes}
                onChange={(e) => setRedeemNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRedeemOpen(false)}
                disabled={isRedeeming}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isRedeeming}>
                {isRedeeming ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  "Confirm Payout"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Commission Row Modal */}
      <Dialog
        open={Boolean(editingCommission)}
        onOpenChange={(open) => {
          if (!open) setEditingCommission(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Commission</DialogTitle>
            <DialogDescription>
              {editingCommission
                ? `${editingCommission.productName} • ${
                    editingCommission.invoiceNumber || "Direct"
                  }`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEditCommission} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Status</Label>
              <Select
                value={editCommStatus}
                onValueChange={(val) =>
                  setEditCommStatus(
                    val as "Pending" | "Approved" | "Completed" | "On Hold",
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Approved">Approved</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                  <SelectItem value="On Hold">On Hold</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="edit-comm-amt"
                className="text-xs font-semibold"
              >
                Commission Amount (₹)
              </Label>
              <Input
                id="edit-comm-amt"
                type="number"
                step="0.01"
                min="0"
                value={editCommAmount}
                onChange={(e) => setEditCommAmount(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="edit-comm-notes"
                className="text-xs font-semibold"
              >
                Notes
              </Label>
              <Textarea
                id="edit-comm-notes"
                rows={2}
                placeholder="Adjustment or approval notes..."
                value={editCommNotes}
                onChange={(e) => setEditCommNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingCommission(null)}
                disabled={isSavingCommission}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSavingCommission}>
                {isSavingCommission ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
