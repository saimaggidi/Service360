import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ChevronRight,
  Clock,
  Loader2,
  MapPin,
  Phone,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const svcRes = await staffPortalService.listServices(activeTab);
      setServices(svcRes?.items ?? []);
      if (svcRes?.stats) {
        setStats(svcRes.stats);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load assigned services");
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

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

        {/* AMC / Warranty / Paid Breakdown Strip on Completed Tab */}
        {activeTab === "completed_approved" && stats && (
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
            {services.map((sr) => (
              <Card
                key={sr.serviceRequestId}
                className="cursor-pointer border-slate-200 transition active:scale-[0.99]"
                onClick={() =>
                  navigate({
                    to: "/staff-portal/services/$serviceId",
                    params: { serviceId: sr.serviceRequestId },
                  })
                }
              >
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-blue-600">
                          {sr.requestNumber}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {sr.serviceType}
                        </Badge>
                        {sr.agentFeedbackType && (
                          <Badge className="bg-amber-100 text-amber-800 text-[10px]">
                            <AlertTriangle className="mr-1 h-2.5 w-2.5" />
                            {sr.agentFeedbackType === "cancel_request"
                              ? "Cancel Req"
                              : "Reschedule Req"}
                          </Badge>
                        )}
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-slate-900">
                        {sr.customerName || "Customer"}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1">
                      <Badge
                        className={
                          sr.status === "Completed" && sr.approvalStatus === "pending"
                            ? "bg-amber-100 text-amber-800"
                            : sr.status === "Completed"
                            ? "bg-emerald-100 text-emerald-700"
                            : sr.status === "In Progress"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-slate-100 text-slate-700"
                        }
                      >
                        {sr.status === "Completed" && sr.approvalStatus === "pending"
                          ? "Pending Approval"
                          : sr.status}
                      </Badge>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600">
                    {sr.productName && (
                      <div className="flex items-center gap-1.5">
                        <Wrench className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>
                          {sr.productName}
                          {sr.modelName ? ` · ${sr.modelName}` : ""}
                        </span>
                      </div>
                    )}
                    <div className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="line-clamp-2">{sr.serviceLocation}</span>
                    </div>
                    <div className="flex items-center justify-between pt-0.5">
                      {sr.customerPhone ? (
                        <a
                          href={`tel:${sr.customerPhone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-blue-600 underline"
                        >
                          <Phone className="h-3 w-3" /> {sr.customerPhone}
                        </a>
                      ) : (
                        <span />
                      )}
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Clock className="h-3 w-3" /> {sr.scheduledDate} · {sr.timeSlot}
                      </span>
                    </div>
                  </div>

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
            ))}
          </div>
        )}
      </div>
    </StaffPortalLayout>
  );
}
