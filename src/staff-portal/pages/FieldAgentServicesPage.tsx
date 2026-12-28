import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  CalendarDays,
  ChevronRight,
  Clock,
  Loader2,
  MapPin,
  Phone,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatDisplayDateTime } from "@/lib/date-utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StaffPortalLayout } from "../components/StaffPortalLayout";
import { staffPortalService } from "../services/staff-portal.service";

type TabKey = "assigned_open" | "pending_approval" | "completed_approved";

export function FieldAgentServicesPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabKey>("assigned_open");
  const [services, setServices] = useState<any[]>([]);
  const [stats, setStats] = useState<{
    assignedCount: number;
    inProgressCount: number;
    pendingApprovalCount: number;
    completedCount: number;
    completedByType: {
      amc: number;
      warranty: number;
      paidService: number;
      outOfWarranty: number;
    };
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [completedMonth, setCompletedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [completedDate, setCompletedDate] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const filters = {
        month: !completedDate && completedMonth ? completedMonth : undefined,
        date: completedDate || undefined,
      };
      const svcRes = await staffPortalService.listServices(activeTab, filters);
      setServices(svcRes?.items ?? []);
      if (svcRes?.stats) {
        setStats(svcRes.stats);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load assigned services");
    } finally {
      setLoading(false);
    }
  }, [activeTab, completedMonth, completedDate]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCount = (stats?.assignedCount ?? 0) + (stats?.inProgressCount ?? 0);

  return (
    <StaffPortalLayout title="Assigned Services">
      <div className="space-y-4">
        {/* 3-Tab Mobile Navigation */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("assigned_open")}
            className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
              activeTab === "assigned_open"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Assigned ({openCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("pending_approval")}
            className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
              activeTab === "pending_approval"
                ? "bg-white text-amber-800 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Pending ({stats?.pendingApprovalCount ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("completed_approved")}
            className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
              activeTab === "completed_approved"
                ? "bg-white text-emerald-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Completed ({stats?.completedCount ?? 0})
          </button>
        </div>

        {/* Month & Date-Wise Filter + AMC / Warranty / Paid Breakdown on Completed Tab */}
        {activeTab === "completed_approved" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <CalendarDays className="h-3.5 w-3.5 text-[#1e3a5f]" />
                <span>Filter:</span>
              </div>
              <Input
                type="month"
                aria-label="Filter completed services by month"
                value={completedMonth}
                onChange={(e) => {
                  setCompletedMonth(e.target.value);
                  if (e.target.value) setCompletedDate("");
                }}
                className="h-8 w-[145px] text-xs"
              />
              <Input
                type="date"
                aria-label="Filter completed services by date"
                value={completedDate}
                onChange={(e) => {
                  setCompletedDate(e.target.value);
                  if (e.target.value) setCompletedMonth(e.target.value.slice(0, 7));
                }}
                className="h-8 w-[140px] text-xs"
              />
              {(completedMonth || completedDate) && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setCompletedMonth("");
                    setCompletedDate("");
                  }}
                  className="h-8 px-2 text-xs text-slate-600 hover:text-slate-900"
                >
                  <X className="h-3.5 w-3.5 mr-1" />
                  Clear
                </Button>
              )}
            </div>

            {stats && (
              <div className="grid grid-cols-4 gap-2">
                <div className="rounded-xl border border-slate-200 bg-white p-2.5 text-center">
                  <div className="text-[10px] font-medium text-slate-500">Total</div>
                  <div className="text-base font-bold text-slate-900">{stats.completedCount}</div>
                </div>
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-2.5 text-center">
                  <div className="text-[10px] font-medium text-indigo-700">AMC</div>
                  <div className="text-base font-bold text-indigo-900">
                    {stats.completedByType.amc}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-2.5 text-center">
                  <div className="text-[10px] font-medium text-emerald-700">Warranty</div>
                  <div className="text-base font-bold text-emerald-900">
                    {stats.completedByType.warranty}
                  </div>
                </div>
                <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-2.5 text-center">
                  <div className="text-[10px] font-medium text-blue-700">Paid</div>
                  <div className="text-base font-bold text-blue-900">
                    {stats.completedByType.paidService}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading services...
          </div>
        ) : services.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-slate-500">
              No services found in this tab.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {services.map((sr) => {
              const isPendingApproval =
                sr.status === "Completed" && sr.approvalStatus === "pending";
              const accentBorder = isPendingApproval
                ? "border-l-4 border-l-amber-500"
                : sr.status === "Completed"
                ? "border-l-4 border-l-emerald-500"
                : sr.status === "In Progress"
                ? "border-l-4 border-l-sky-500"
                : "border-l-4 border-l-indigo-500";
              const priorityPill =
                sr.priority === "Critical" || sr.priority === "High"
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : sr.priority === "Medium"
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-slate-50 text-slate-600 border-slate-200";
              return (
              <Card
                key={sr.serviceRequestId}
                className={`cursor-pointer border-slate-200 shadow-xs hover:shadow-sm transition active:scale-[0.99] overflow-hidden ${accentBorder}`}
                onClick={() =>
                  navigate({
                    to: "/staff-portal/services/$serviceId",
                    params: { serviceId: sr.serviceRequestId },
                  })
                }
              >
                <CardContent className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                          {sr.requestNumber}
                        </span>
                        <Badge variant="outline" className="text-[10px] bg-slate-50">
                          {sr.serviceType}
                        </Badge>
                        {sr.priority && (
                          <Badge variant="outline" className={`text-[10px] ${priorityPill}`}>
                            {sr.priority}
                          </Badge>
                        )}
                        {sr.agentFeedbackType && (
                          <Badge className="bg-amber-100 text-amber-800 border-0 text-[10px]">
                            <AlertTriangle className="mr-1 h-2.5 w-2.5" />
                            {sr.agentFeedbackType === "cancel_request"
                              ? "Cancel Req"
                              : "Reschedule Req"}
                          </Badge>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-slate-900 truncate">
                        {sr.customerName || "Customer"}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Badge
                        className={
                          isPendingApproval
                            ? "bg-amber-100 text-amber-800 border-0"
                            : sr.status === "Completed"
                            ? "bg-emerald-100 text-emerald-800 border-0"
                            : sr.status === "In Progress"
                            ? "bg-sky-100 text-sky-800 border-0"
                            : "bg-indigo-100 text-indigo-800 border-0"
                        }
                      >
                        {isPendingApproval ? "Pending Approval" : sr.status}
                      </Badge>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </div>
                  </div>

                  <div className="rounded-lg bg-slate-50/90 border border-slate-100 p-2.5 space-y-1.5 text-xs text-slate-700">
                    {sr.productName && (
                      <div className="flex flex-wrap items-center gap-1.5 font-medium text-slate-800">
                        <Wrench className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                        <span className="truncate">
                          {sr.productName}
                          {sr.modelName ? ` · ${sr.modelName}` : ""}
                        </span>
                      </div>
                    )}
                    {(() => {
                      const remarkMatch = String(sr.complaintRemarks || "").match(
                        /Product Category:\s*([^\n\r|]+)/i,
                      );
                      const catName =
                        (sr as { productCategoryName?: string | null }).productCategoryName ||
                        remarkMatch?.[1]?.trim() ||
                        null;
                      if (!catName) return null;
                      return (
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                            {catName}
                          </span>
                        </div>
                      );
                    })()}
                    <div className="flex items-start gap-1.5 text-slate-600">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 text-rose-500 shrink-0" />
                      <span className="line-clamp-2">{sr.serviceLocation}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-0.5 text-xs">
                    {sr.customerPhone ? (
                      <a
                        href={`tel:${sr.customerPhone}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"
                      >
                        <Phone className="h-3 w-3" /> {sr.customerPhone}
                      </a>
                    ) : (
                      <span className="text-slate-400 text-[11px]">No phone</span>
                    )}
                    <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      {sr.scheduledDate} · {sr.timeSlot}
                    </span>
                  </div>
                  {sr.createdDate ? (
                    <div className="text-[11px] text-slate-500">
                      Assigned: <span className="font-medium text-slate-700">{formatDisplayDateTime(sr.createdDate)}</span>
                    </div>
                  ) : null}

                  {sr.status === "Completed" && sr.totalCharges !== null && (
                    <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                      <span className="text-slate-500">
                        Bill: <strong className="text-slate-800">₹{Number(sr.totalCharges ?? 0).toLocaleString("en-IN")}</strong>
                      </span>
                      <span className="text-slate-500">
                        Paid: <strong className="text-emerald-700">₹{Number(sr.customerPaidAmount ?? 0).toLocaleString("en-IN")}</strong>
                        {Number(sr.customerBalanceDue ?? 0) > 0 && (
                          <span className="ml-2 text-rose-600 font-semibold">
                            Due: ₹{Number(sr.customerBalanceDue).toLocaleString("en-IN")}
                          </span>
                        )}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
              );
            })}
          </div>
        )}
      </div>
    </StaffPortalLayout>
  );
}
