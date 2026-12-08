import { Link, useLoaderData, useParams, useRouter } from "@tanstack/react-router";
import { useMemo, useState, useEffect, useCallback, useRef } from "react";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge, type Column, DataTable } from "@/components/data-primitives";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { formatDisplayDate, formatShiftRange, toSafeDate } from "@/lib/date-utils";
import {
  ProductSelectCombobox,
  type CatalogProductItem,
  extractSafeProductString,
  type SafePrimitiveOrRecord,
} from "@/components/shared/catalog/ProductSelectCombobox";
import {
  staffService,
  type StaffCashSubmissionItem,
  type StaffCashSubmissionsResponse,
} from "@/features/staff/services/staff.service";
import { staffSparesService, type StaffTrunkItem } from "@/features/staff/services/staff-spares.service";
import { expenseService } from "@/features/finance/services/expense.service";
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";
import { mediaService } from "@/features/media/media.service";
import {
  isMediaUuid,
  removeMediaAttachmentSafe,
  uploadSingleMediaDocument,
} from "@/features/media/components/DispatchAttachmentCard";
import { apiClient } from "@/services/api/api-client";
import type { StaffDto } from "@/types/staff.types";
import type { ExpenseRecord } from "@/types/expense.types";
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import type { MediaAsset } from "@/features/media/media.types";
import {
  attendanceLog, fieldTargets, findStaff, saveStaff, inr, leaveBalance, leaveLog,
  officeTargets, staffTargetTrend, type PayrollRow,
  type StaffService, type StaffMember,
} from "@/lib/staff-data";
import {
  ChevronLeft, ArrowLeft, BadgeCheck, CalendarDays, CheckCircle2, Clock, FileText, IndianRupee, Mail, AlertCircle,
  MapPin, PhoneCall, Target, Upload, Wallet, XCircle, Pencil, Award, RefreshCw, Loader2,
  Search, X, Wrench, Package, ExternalLink, Trash2,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

const money = (n?: number) => (typeof n === "number" ? inr(n) : "—");

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b py-2 last:border-0">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="text-right text-sm font-medium">{value}</span>
    </div>
  );
}

interface StaffTargetItem {
  metric: string;
  target: number;
  achieved: number;
  unit: string;
}

export function StaffDetailPage() {
  const router = useRouter();
  const loaderData = useLoaderData({ strict: false }) as { staffId?: string } | undefined;
  const params = useParams({ strict: false }) as { staffId?: string } | undefined;
  const staffId = loaderData?.staffId || params?.staffId || "";
  const [member, setMember] = useState<StaffMember | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchStaffMember = useCallback(async (showToast = false) => {
    if (!staffId) {
      setLoading(false);
      return;
    }
    if (showToast) setIsRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const dto = await staffService.getStaffById(staffId);
      if (dto && dto.id) {
        const fallback = findStaff(staffId);
        const isFieldAgent = dto.staffType === "Field Agent";
        const designationStr = dto.role?.name || fallback?.designation || (isFieldAgent ? "Field Service Agent" : "Office Staff");
        const formattedShift = formatShiftRange(dto.shiftStartTime, dto.shiftEndTime);
        
        const mapped: StaffMember = {
          id: dto.id,
          code: dto.code || fallback?.code,
          name: dto.name || fallback?.name || "Staff Member",
          type: isFieldAgent ? "field" : "office",
          designation: designationStr,
          department: isFieldAgent ? "Service" : (designationStr.toLowerCase().includes("sales") ? "Sales" : "Operations"),
          status: dto.isActive === false ? "Inactive" : (fallback?.status || "Active"),
          phone: dto.phone || fallback?.phone || "—",
          email: dto.email || fallback?.email || "",
          branch: fallback?.branch || "BLR-HQ Bengaluru",
          zone: fallback?.zone || "Bengaluru South",
          shift: formattedShift !== "—" ? formattedShift : (fallback?.shift || "09:00 AM – 06:00 PM"),
          shiftStartTime: dto.shiftStartTime,
          shiftEndTime: dto.shiftEndTime,
          joinedOn: dto.joiningDate ? formatDisplayDate(dto.joiningDate) : (fallback?.joinedOn || "—"),
          joiningDateRaw: dto.joiningDate,
          reportsTo: fallback?.reportsTo || (isFieldAgent ? "Rahul Menon (Branch Manager)" : "Operations Head"),
          bloodGroup: fallback?.bloodGroup || "O+ (Verified)",
          address: dto.residentialAddress || fallback?.address || "Indiranagar, Bengaluru",
          emergency: dto.emergencyContact || fallback?.emergency || "+91 99000 12345",
          skills: fallback?.skills && fallback.skills.length > 0
            ? fallback.skills
            : (isFieldAgent ? ["RO Systems", "HVAC L2", "Field Diagnostics"] : ["Administration", "Customer Support"]),
          workingHours: dto.dailyWorkingHours ? `${dto.dailyWorkingHours}h / day` : (fallback?.workingHours || "9h / day"),
          dailyWorkingHours: dto.dailyWorkingHours,
          weekOff: dto.monthlyWeekOffs ? `${dto.monthlyWeekOffs} days / month` : (fallback?.weekOff || "4 days / month"),
          monthlyWeekOffs: dto.monthlyWeekOffs,
          experience: dto.experienceYears ? `${dto.experienceYears} Years` : (fallback?.experience || "—"),
          experienceYears: dto.experienceYears,
          notes: dto.notes || fallback?.notes || "",
          createdAt: dto.createdAt,
          updatedAt: dto.updatedAt,
          salary: {
            ctc: dto.monthlyBaseSalary ? dto.monthlyBaseSalary * 12 : (fallback?.salary?.ctc || 300000),
            basic: dto.monthlyBaseSalary !== undefined && dto.monthlyBaseSalary !== null ? dto.monthlyBaseSalary : (fallback?.salary?.basic || 25000),
            hra: fallback?.salary?.hra !== undefined ? fallback.salary.hra : Math.round((dto.monthlyBaseSalary || 25000) * 0.3),
            conveyance: fallback?.salary?.conveyance !== undefined ? fallback.salary.conveyance : Math.round((dto.monthlyBaseSalary || 25000) * 0.1),
            incentive: fallback?.salary?.incentive !== undefined ? fallback.salary.incentive : 2000,
            pf: fallback?.salary?.pf !== undefined ? fallback.salary.pf : Math.round((dto.monthlyBaseSalary || 25000) * 0.05),
            account: fallback?.salary?.account || "91800201099831",
            ifsc: fallback?.salary?.ifsc || "UTIB0001098",
            pan: fallback?.salary?.pan || "BPAXP8821K",
            uan: fallback?.salary?.uan || "100988210344",
          },
          documents: fallback?.documents || [
            { name: "aadhaar_card.pdf", type: "Aadhaar Card", number: "4882-9012-3344", uploadedOn: "2024-02-15", status: "Verified" },
            { name: "pan_card.pdf", type: "PAN Card", number: "BPAXP8821K", uploadedOn: "2024-02-15", status: "Verified" }
          ],
        };
        setMember(mapped);
        if (showToast) toast.success("Staff profile synced with live backend!");
        return;
      }
    } catch (err: unknown) {
      console.warn("[StaffDetailPage] API fetch error, checking local storage data:", err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }

    // Fallback if API fails or is offline
    const fallback = findStaff(staffId);
    if (fallback) {
      setMember(fallback);
      if (showToast) toast.info("Staff data loaded from local records");
    } else {
      setError("Staff member not found");
    }
  }, [staffId]);

  useEffect(() => {
    fetchStaffMember();
  }, [fetchStaffMember]);

  const isField = member?.type === "field";
  // Live Staff ID Documents from /api/media?entityType=staff_document&entityId=<staffId>
  const [staffDocuments, setStaffDocuments] = useState<MediaAsset[]>([]);
  const [loadingStaffDocs, setLoadingStaffDocs] = useState(false);
  const [uploadingStaffDoc, setUploadingStaffDoc] = useState(false);
  const staffDocInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!staffId || !isMediaUuid(staffId)) {
      setStaffDocuments([]);
      return;
    }
    let cancelled = false;
    setLoadingStaffDocs(true);
    mediaService
      .list("staff_document", staffId)
      .then((list) => {
        if (!cancelled) setStaffDocuments(list);
      })
      .catch(() => {
        if (!cancelled) setStaffDocuments([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingStaffDocs(false);
      });
    return () => {
      cancelled = true;
    };
  }, [staffId]);

  const handleUploadStaffDocument = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !staffId || !isMediaUuid(staffId)) return;
    setUploadingStaffDoc(true);
    try {
      const uploaded = await uploadSingleMediaDocument("staff_document", file, {
        category: "Identity Document",
        entityId: staffId,
      });
      if (uploaded.mediaId) {
        const nextIds = [...staffDocuments.map((d) => d.mediaId), uploaded.mediaId];
        const attached = await mediaService.attach("staff_document", staffId, nextIds);
        setStaffDocuments(attached);
      }
      toast.success(`Document "${uploaded.name}" uploaded.`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to upload document.");
    } finally {
      setUploadingStaffDoc(false);
      e.target.value = "";
    }
  };

  const handleDeleteStaffDocument = async (mediaId: string) => {
    if (!staffId || !isMediaUuid(staffId)) return;
    try {
      await removeMediaAttachmentSafe(mediaId);
      setStaffDocuments((prev) => prev.filter((d) => d.mediaId !== mediaId));
      toast.info("Document removed.");
    } catch {
      toast.error("Failed to remove document.");
    }
  };

  // Live assigned service requests from GET /api/customer-service-requests?technicianId=<staffId>
  const [assignedServiceRequests, setAssignedServiceRequests] = useState<CustomerServiceRequest[]>([]);
  const [loadingStaffServices, setLoadingStaffServices] = useState(false);

  useEffect(() => {
    if (!staffId || !isField) {
      setAssignedServiceRequests([]);
      return;
    }
    let cancelled = false;
    setLoadingStaffServices(true);
    customerServiceRequestService
      .list({ technicianId: staffId, limit: 100 })
      .then((res) => {
        if (!cancelled) {
          setAssignedServiceRequests(Array.isArray(res.items) ? res.items : []);
        }
      })
      .catch((err) => {
        console.warn("[StaffDetailPage] Failed to load assigned services:", err);
        if (!cancelled) setAssignedServiceRequests([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingStaffServices(false);
      });
    return () => {
      cancelled = true;
    };
  }, [staffId, isField]);

  const services = useMemo<StaffService[]>(() => {
    return assignedServiceRequests.map((sr) => ({
      id: sr.requestNumber || sr.serviceRequestId,
      staffId: sr.technicianId || staffId || "",
      customer: sr.customerName || "Customer",
      phone: sr.customerPhone || "—",
      product: sr.productName || sr.serviceCategory || "Service Call",
      date: sr.scheduledDate || sr.completedDate || "",
      slot: sr.timeSlot || "—",
      type: sr.serviceType as StaffService["type"],
      status: sr.status as StaffService["status"],
      duration: sr.completedDate ? "Completed" : undefined,
      billing: {
        total: Number(sr.totalCharges || 0),
        collected: Number(sr.customerPaidAmount || 0),
        due: Number(sr.customerBalanceDue || 0),
        mode: (sr.paymentMode === "UPI" || sr.paymentMode === "Card" || sr.paymentMode === "Bank"
          ? sr.paymentMode
          : "Cash") as "Cash" | "UPI" | "Card" | "Bank",
      },
      notes: sr.completionNotes || sr.complaintRemarks || undefined,
    }));
  }, [assignedServiceRequests, staffId]);

  // Tab view selector for Salary
  const [salaryViewTab, setSalaryViewTab] = useState<"monthly" | "yearly">("monthly");

  // Edit Staff Info States
  const [isEditStaffInfoOpen, setIsEditStaffInfoOpen] = useState(false);
  const [editJoinedOn, setEditJoinedOn] = useState("");
  const [editReportsTo, setEditReportsTo] = useState("");
  const [editBloodGroup, setEditBloodGroup] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editEmergency, setEditEmergency] = useState("");
  const [editSkills, setEditSkills] = useState("");

  // Edit Roster States
  const [isEditRosterOpen, setIsEditRosterOpen] = useState(false);
  const [editShift, setEditShift] = useState("");
  const [editWorkingHours, setEditWorkingHours] = useState("");
  const [editWeekOff, setEditWeekOff] = useState("");

  // Edit Salary States
  const [isEditSalaryOpen, setIsEditSalaryOpen] = useState(false);
  const [editBasic, setEditBasic] = useState(0);
  const [editHra, setEditHra] = useState(0);
  const [editConveyance, setEditConveyance] = useState(0);
  const [editIncentive, setEditIncentive] = useState(0);
  const [editPf, setEditPf] = useState(0);
  const [editAccount, setEditAccount] = useState("");
  const [editIfsc, setEditIfsc] = useState("");
  const [editPan, setEditPan] = useState("");
  const [editUan, setEditUan] = useState("");

  const handleSaveStaffInfo = () => {
    if (!member) return;
    const updated: StaffMember = {
      ...member,
      joinedOn: editJoinedOn,
      reportsTo: editReportsTo,
      bloodGroup: editBloodGroup,
      address: editAddress,
      emergency: editEmergency,
      skills: editSkills.split(",").map(s => s.trim()).filter(Boolean)
    };
    saveStaff(updated);
    setMember(updated);
    setIsEditStaffInfoOpen(false);
    toast.success("Staff details updated successfully!");
  };

  const handleSaveRoster = () => {
    if (!member) return;
    const updated: StaffMember = {
      ...member,
      shift: editShift,
      workingHours: editWorkingHours,
      weekOff: editWeekOff
    };
    saveStaff(updated);
    setMember(updated);
    setIsEditRosterOpen(false);
    toast.success("Roster details updated successfully!");
  };

  const handleSaveSalary = () => {
    if (!member) return;
    const basicVal = Number(editBasic) || 0;
    const hraVal = Number(editHra) || 0;
    const convVal = Number(editConveyance) || 0;
    const incVal = Number(editIncentive) || 0;
    const pfVal = Number(editPf) || 0;
    const ctcVal = (basicVal + hraVal + convVal + incVal - pfVal) * 12;

    const updated: StaffMember = {
      ...member,
      salary: {
        ctc: ctcVal,
        basic: basicVal,
        hra: hraVal,
        conveyance: convVal,
        incentive: incVal,
        pf: pfVal,
        account: editAccount.trim(),
        ifsc: editIfsc.trim().toUpperCase(),
        pan: editPan.trim().toUpperCase(),
        uan: editUan.trim()
      }
    };
    saveStaff(updated);
    setMember(updated);
    setIsEditSalaryOpen(false);
    toast.success("Salary details updated successfully!");
  };

  const handleUpdateStatus = (newStatus: string) => {
    if (!member) return;
    const updated: StaffMember = {
      ...member,
      status: newStatus as StaffMember["status"]
    };
    saveStaff(updated);
    setMember(updated);
    toast.success(`Staff status updated to ${newStatus}`);
  };

  // Load custom targets from local storage
  const [targetsList, setTargetsList] = useState<StaffTargetItem[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`staff_targets_${staffId}`);
      if (saved) {
        try {
          return JSON.parse(saved) as StaffTargetItem[];
        } catch {
          // Fall back to default
        }
      }
    }
    // Default targets
    return isField ? [
      { metric: "Installation Target", target: 30, achieved: 12, unit: "jobs" },
      { metric: "AMC Maintenance", target: 15, achieved: 10, unit: "jobs" },
      { metric: "New Leads Referred", target: 10, achieved: 4, unit: "leads" },
      { metric: "Service Calls", target: 20, achieved: 14, unit: "calls" }
    ] : [
      { metric: "Admin Checklists", target: 50, achieved: 42, unit: "tasks" },
      { metric: "Support Tickets Resolved", target: 100, achieved: 85, unit: "tickets" }
    ];
  });

  // Set Target states
  const [isSetTargetOpen, setIsSetTargetOpen] = useState(false);
  const [targetMonth, setTargetMonth] = useState("2026-08");
  
  // Set form inputs
  const [inputInstall, setInputInstall] = useState(30);
  const [inputAmc, setInputAmc] = useState(15);
  const [inputLeads, setInputLeads] = useState(10);
  const [inputCalls, setInputCalls] = useState(20);
  const [inputAdminChecklists, setInputAdminChecklists] = useState(50);
  const [inputSupportTickets, setInputSupportTickets] = useState(100);

  // Individual row target editing states
  const [editingTarget, setEditingTarget] = useState<StaffTargetItem | null>(null);
  const [editTargetValue, setEditTargetValue] = useState(0);

  // Selector for multiple field agents targets distribution
  const [selectedOtherAgents, setSelectedOtherAgents] = useState<string[]>([]);
  const otherSameTypeAgents = useMemo<{ id: string; name: string }[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem("staff_list_data");
      if (!saved) return [];
      const rows = JSON.parse(saved) as Array<{ id: string; name: string; staffType?: string; type?: string }>;
      const currentIsField = isField;
      return rows
        .filter((r) => {
          const rIsField = r.staffType === "Field Agent" || r.type === "field";
          return r.id !== staffId && rIsField === currentIsField;
        })
        .map((r) => ({ id: r.id, name: r.name }));
    } catch {
      return [];
    }
  }, [staffId, isField]);

  const handleSaveIndividualTarget = () => {
    if (!editingTarget) return;
    const updated = targetsList.map(t => {
      if (t.metric === editingTarget.metric) {
        return { ...t, target: Number(editTargetValue) || 0 };
      }
      return t;
    });
    localStorage.setItem(`staff_targets_${staffId}`, JSON.stringify(updated));
    setTargetsList(updated);
    setEditingTarget(null);
    toast.success(`Target for ${editingTarget.metric} updated successfully!`);
  };

  const handleSaveTargets = () => {
    let newTargets: StaffTargetItem[] = [];
    if (isField) {
      newTargets = [
        { metric: "Installation Target", target: Number(inputInstall) || 0, achieved: 0, unit: "jobs" },
        { metric: "AMC Maintenance", target: Number(inputAmc) || 0, achieved: 0, unit: "jobs" },
        { metric: "New Leads Referred", target: Number(inputLeads) || 0, achieved: 0, unit: "leads" },
        { metric: "Service Calls", target: Number(inputCalls) || 0, achieved: 0, unit: "calls" }
      ];
    } else {
      newTargets = [
        { metric: "Admin Checklists", target: Number(inputAdminChecklists) || 0, achieved: 0, unit: "tasks" },
        { metric: "Support Tickets Resolved", target: Number(inputSupportTickets) || 0, achieved: 0, unit: "tickets" }
      ];
    }

    localStorage.setItem(`staff_targets_${staffId}`, JSON.stringify(newTargets));
    setTargetsList(newTargets);

    // Apply the same targets to selected other agents
    selectedOtherAgents.forEach(agentId => {
      localStorage.setItem(`staff_targets_${agentId}`, JSON.stringify(newTargets));
    });

    setIsSetTargetOpen(false);
    setSelectedOtherAgents([]);
    toast.success(`Targets updated successfully for ${targetMonth}${selectedOtherAgents.length > 0 ? ` (Applied to current agent and ${selectedOtherAgents.length} others)` : ""}!`);
  };

  // Date helpers (assuming Today is 2026-08-09)
  const TODAY_STR = "2026-08-09";
  const YESTERDAY_STR = "2026-08-08";

  const todayServices = useMemo(() => services.filter(s => s.date === TODAY_STR), [services]);
  const yesterdayServices = useMemo(() => services.filter(s => s.date === YESTERDAY_STR), [services]);
  
  // Last 7 days before today (2026-08-02 to 2026-08-08)
  const lastWeekServices = useMemo(() => services.filter(s => {
    const sTime = new Date(s.date).getTime();
    const start = new Date("2026-08-02").getTime();
    const end = new Date("2026-08-08").getTime();
    return sTime >= start && sTime <= end;
  }), [services]);

  const futureScheduledCalls = useMemo(() => services.filter(s => {
    return new Date(s.date).getTime() > new Date(TODAY_STR).getTime() && s.status === "Scheduled";
  }), [services]);

  // Count actual achievements from services log
  const computedTargets = useMemo(() => {
    const completedCount = services.filter(s => s.status === "Completed").length;
    const amcCount = services.filter(s => s.status === "Completed" && s.type.toLowerCase().includes("amc")).length;
    const installCount = services.filter(s => s.status === "Completed" && s.product.toLowerCase().includes("install")).length;
    const leadCount = 4; // Mock lead referrals count

    return targetsList.map(t => {
      let achieved = t.achieved;
      if (t.metric === "Installation Target") achieved = installCount || achieved;
      if (t.metric === "AMC Maintenance") achieved = amcCount || achieved;
      if (t.metric === "Service Calls") achieved = completedCount || achieved;
      if (t.metric === "New Leads Referred") achieved = leadCount;
      return { ...t, achieved };
    });
  }, [targetsList, services]);

  // Month-wise historical performance
  const monthPerformance = useMemo(() => {
    const months = ["Mar", "Apr", "May", "Jun", "Jul", "Aug"];
    const monthIndexMap: Record<string, string> = {
      "03": "Mar", "04": "Apr", "05": "May", "06": "Jun", "07": "Jul", "08": "Aug"
    };

    const stats = months.map(m => ({ month: m, paid: 0, warranty: 0, amc: 0, total: 0 }));

    services.forEach(s => {
      const parts = s.date.split("-");
      if (parts.length === 3 && parts[0] === "2026") {
        const mName = monthIndexMap[parts[1]];
        if (mName) {
          const stat = stats.find(x => x.month === mName);
          if (stat) {
            if (s.status === "Completed") {
              const typeLower = s.type.toLowerCase();
              if (typeLower.includes("amc")) {
                stat.amc++;
              } else if (typeLower.includes("warranty")) {
                stat.warranty++;
              } else {
                stat.paid++;
              }
              stat.total++;
            }
          }
        }
      }
    });

    return stats;
  }, [services]);

  const [range, setRange] = useState<"all" | "day" | "week" | "month">("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [serviceTypeFilter, setServiceTypeFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState("all");
  const [active, setActive] = useState<StaffService | null>(null);

  const [attendanceYear, setAttendanceYear] = useState("2026");
  const [attendancePeriod, setAttendancePeriod] = useState("month");

  // Live Staff Expenses / Payroll & Allowances from GET /api/expenses?technicianId=<staffId>
  const [staffExpenses, setStaffExpenses] = useState<ExpenseRecord[]>([]);
  const [loadingStaffExpenses, setLoadingStaffExpenses] = useState(false);

  useEffect(() => {
    if (!staffId) {
      setStaffExpenses([]);
      return;
    }
    let cancelled = false;
    setLoadingStaffExpenses(true);
    expenseService
      .list({ technicianId: staffId, limit: 100 })
      .then((res) => {
        if (!cancelled) {
          setStaffExpenses(Array.isArray(res.data) ? res.data : []);
        }
      })
      .catch((err) => {
        console.warn("[StaffDetailPage] Failed to load staff expenses:", err);
        if (!cancelled) setStaffExpenses([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingStaffExpenses(false);
      });
    return () => {
      cancelled = true;
    };
  }, [staffId]);

  const [payrollTypeFilter, setPayrollTypeFilter] = useState("all");
  const [payrollFromDate, setPayrollFromDate] = useState("");
  const [payrollToDate, setPayrollToDate] = useState("");

  const filteredExpenses = useMemo(() => {
    return staffExpenses.filter((exp) => {
      if (
        payrollTypeFilter !== "all" &&
        (exp.category || "").toLowerCase() !== payrollTypeFilter.toLowerCase()
      ) {
        return false;
      }
      if (payrollFromDate || payrollToDate) {
        const d = toSafeDate(exp.date);
        if (!d) return false;
        const yyyyMmDd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        if (payrollFromDate && yyyyMmDd < payrollFromDate) return false;
        if (payrollToDate && yyyyMmDd > payrollToDate) return false;
      }
      return true;
    });
  }, [staffExpenses, payrollTypeFilter, payrollFromDate, payrollToDate]);

  const filteredPayroll = useMemo<PayrollRow[]>(() => {
    return filteredExpenses.map((exp) => {
      const parsedDate = toSafeDate(exp.date);
      const monthLabel = parsedDate
        ? parsedDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" })
        : exp.date || "—";
      const amt = Number(exp.amount || 0);
      const isSalary = /salar(y|ies)/i.test(exp.category || "");
      return {
        id: exp.code || exp.id,
        month: monthLabel,
        paidOn: formatDisplayDate(exp.date),
        gross: isSalary ? amt : 0,
        allowances: isSalary ? 0 : amt,
        incentive: 0,
        deductions: 0,
        tds: 0,
        net: amt,
        mode: exp.paymentMethod || "Cash",
        ref: exp.description || exp.paidTo || exp.expenseFor || "—",
        status: "Paid",
        type: exp.category || "Expense",
      };
    });
  }, [filteredExpenses]);

  const payrollStats = useMemo(() => {
    let totalPaid = 0;
    let salaryPaid = 0;
    const allCategories = new Set<string>();

    for (const exp of staffExpenses) {
      allCategories.add(exp.category || "General");
    }
    for (const exp of filteredExpenses) {
      const amt = Number(exp.amount || 0);
      const cat = exp.category || "General";
      totalPaid += amt;
      if (/salar(y|ies)/i.test(cat)) {
        salaryPaid += amt;
      }
    }

    const otherPaid = Math.max(0, totalPaid - salaryPaid);

    return {
      totalPaid,
      salaryPaid,
      otherPaid,
      categories: Array.from(allCategories),
    };
  }, [staffExpenses, filteredExpenses]);

  const filteredAttendance = useMemo(() => {
    return attendanceLog.filter(a => {
      if (attendancePeriod === "day") {
        return a.date === "2026-08-09" || a.date === "2026-08-08"; // Today / Latest
      } else if (attendancePeriod === "week") {
        const sTime = new Date(a.date).getTime();
        const start = new Date("2026-08-03").getTime();
        const end = new Date("2026-08-09").getTime();
        return sTime >= start && sTime <= end;
      } else if (attendancePeriod === "month") {
        return a.date.startsWith("2026-08");
      } else {
        // Specific Month selection e.g. "2026-07"
        return a.date.startsWith(attendancePeriod);
      }
    });
  }, [attendancePeriod]);

  const attendanceMonthBreakdown = useMemo(() => {
    const months = [
      { key: "03", name: "March" },
      { key: "04", name: "April" },
      { key: "05", name: "May" },
      { key: "06", name: "June" },
      { key: "07", name: "July" },
      { key: "08", name: "August" },
    ];

    return months.map(m => {
      const prefix = `${attendanceYear}-${m.key}`;
      
      // Working Days (Present, Late, Half Day)
      const workingDays = attendanceLog.filter(a => a.date.startsWith(prefix) && (a.status === "Present" || a.status === "Late" || a.status === "Half Day")).length;
      
      // Leaves (approved leave days)
      const leaves = leaveLog
        .filter(l => l.status === "Approved" && (l.from.startsWith(prefix) || l.to.startsWith(prefix)))
        .reduce((sum, l) => sum + l.days, 0);

      // Week Offs (standard 4 days or based on member.weekOff)
      const weekOffs = 4;

      return {
        month: `${m.name} ${attendanceYear}`,
        workingDays: workingDays || (m.key === "08" ? 5 : 22),
        leaves: leaves || (m.key === "07" ? 1 : m.key === "06" ? 2 : 0),
        weekOffs
      };
    });
  }, [attendanceYear]);

  const serviceMonthOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of services) {
      if (!s.date || s.date.length < 7) continue;
      const ym = s.date.slice(0, 7);
      if (!map.has(ym)) {
        const d = toSafeDate(s.date);
        map.set(
          ym,
          d ? d.toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : ym,
        );
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [services]);

  const filtered = useMemo(() => {
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const todayMs = new Date(`${todayIso}T00:00:00`).getTime();

    return services.filter((s) => {
      let matchesRange = true;
      if (monthFilter === "all" && range !== "all") {
        const sMs = new Date(`${(s.date || "").slice(0, 10)}T00:00:00`).getTime();
        if (Number.isNaN(sMs)) {
          matchesRange = false;
        } else {
          const days = Math.abs((todayMs - sMs) / 86400000);
          const rangeDays = range === "day" ? 1 : range === "week" ? 7 : 31;
          matchesRange = days < rangeDays;
        }
      }

      const matchesStatus = statusFilter === "all" || s.status === statusFilter;

      let matchesType = true;
      if (serviceTypeFilter !== "all") {
        const typeLower = s.type.toLowerCase();
        if (serviceTypeFilter === "amc") {
          matchesType = typeLower.includes("amc");
        } else if (serviceTypeFilter === "warranty") {
          matchesType = typeLower.includes("warranty");
        } else if (serviceTypeFilter === "paid") {
          matchesType = !typeLower.includes("amc") && !typeLower.includes("warranty");
        }
      }

      let matchesMonth = true;
      if (monthFilter !== "all") {
        matchesMonth = s.date.startsWith(monthFilter);
      }

      return matchesRange && matchesStatus && matchesType && matchesMonth;
    });
  }, [services, range, statusFilter, serviceTypeFilter, monthFilter]);

  const counts = useMemo(() => {
    const now = new Date();
    const toYmd = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const todayStr = toYmd(now);
    const yest = new Date(now);
    yest.setDate(yest.getDate() - 1);
    const yesterdayStr = toYmd(yest);
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - 6);
    const weekStartStr = toYmd(weekStart);
    const monthPrefix = todayStr.slice(0, 7);

    const completedList = services.filter((s) => s.status === "Completed");
    const today = completedList.filter((s) => s.date.startsWith(todayStr)).length;
    const yesterday = completedList.filter((s) => s.date.startsWith(yesterdayStr)).length;
    const week = completedList.filter((s) => {
      const d = s.date.slice(0, 10);
      return d >= weekStartStr && d <= todayStr;
    }).length;
    const month = completedList.filter((s) => s.date.startsWith(monthPrefix)).length;

    return { today, yesterday, week, month };
  }, [services]);

  const collected = useMemo(() => filtered.reduce((a, s) => a + (s.billing?.collected ?? 0), 0), [filtered]);
  const due = useMemo(() => filtered.reduce((a, s) => a + (s.billing?.due ?? 0), 0), [filtered]);

  const todayCompleted = useMemo(() => {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return services.filter((s) => s.date.startsWith(todayStr) && s.status === "Completed");
  }, [services]);

  const todayReceipts = todayCompleted.length;
  const todayBillingTotal = todayCompleted.reduce((sum, s) => sum + (s.billing?.total ?? 0), 0);
  const todayCollected = todayCompleted.reduce((sum, s) => sum + (s.billing?.collected ?? 0), 0);
  const todayDue = todayCompleted.reduce((sum, s) => sum + (s.billing?.due ?? 0), 0);

  // Live Cash Submissions & Handover Settlement for Field Agent
  const [cashSubmissions, setCashSubmissions] = useState<StaffCashSubmissionsResponse | null>(null);
  const [isLoadingSubmissions, setIsLoadingSubmissions] = useState(false);
  const [submissionsError, setSubmissionsError] = useState<string | null>(null);
  const [isSettleOpen, setIsSettleOpen] = useState(false);
  const [isSettlingPayout, setIsSettlingPayout] = useState(false);
  const [useSettleCash, setUseSettleCash] = useState(true);
  const [useSettleUpi, setUseSettleUpi] = useState(false);
  const [submitCash, setSubmitCash] = useState(0);
  const [submitUpi, setSubmitUpi] = useState(0);
  const [submitReason, setSubmitReason] = useState("");
  const [submitNotes, setSubmitNotes] = useState("");

  const loadCashSubmissions = useCallback(async () => {
    if (!staffId) return;
    setIsLoadingSubmissions(true);
    setSubmissionsError(null);
    try {
      const data = await staffService.getCashSubmissions(staffId);
      setCashSubmissions(data);
    } catch (err: unknown) {
      setCashSubmissions(null);
      setSubmissionsError(err instanceof Error ? err.message : "Failed to load cash submissions");
    } finally {
      setIsLoadingSubmissions(false);
    }
  }, [staffId]);

  useEffect(() => {
    void loadCashSubmissions();
  }, [loadCashSubmissions]);

  const submissionItems = cashSubmissions?.items ?? [];
  const submissionSummary = cashSubmissions?.summary ?? {
    totalCollected: 0,
    totalSubmitted: 0,
    totalPending: 0,
    pendingCount: 0,
    totalCount: 0,
  };

  const pendingSubmissionItems = useMemo(
    () =>
      submissionItems
        .filter((item) => item.pendingAmount > 0)
        .sort((a, b) => a.closureTimestamp - b.closureTimestamp),
    [submissionItems],
  );

  const effectiveSubmitCash = useSettleCash ? Math.max(0, Number(submitCash || 0)) : 0;
  const effectiveSubmitUpi = useSettleUpi ? Math.max(0, Number(submitUpi || 0)) : 0;
  const submitTotal = effectiveSubmitCash + effectiveSubmitUpi;
  const submitRemainingDue = Math.max(0, submissionSummary.totalPending - submitTotal);

  const fifoAllocationPreview = useMemo(() => {
    let remaining = submitTotal;
    return pendingSubmissionItems.map((item) => {
      const applied = Math.min(item.pendingAmount, Math.max(0, remaining));
      remaining = Math.max(0, remaining - applied);
      const afterPending = Math.max(0, item.pendingAmount - applied);
      return {
        ...item,
        appliedAmount: applied,
        afterPending,
      };
    });
  }, [pendingSubmissionItems, submitTotal]);

  const handleSaveCollection = async () => {
    if (submitTotal <= 0) {
      toast.error("Please enter a valid Cash or UPI amount greater than ₹0.");
      return;
    }
    if (submitTotal > submissionSummary.totalPending) {
      toast.error(
        `Submitted amount (${money(submitTotal)}) cannot exceed total pending (${money(submissionSummary.totalPending)}).`,
      );
      return;
    }
    setIsSettlingPayout(true);
    try {
      const explicitAllocations = fifoAllocationPreview
        .filter((item) => item.appliedAmount > 0)
        .map((item) => ({
          serviceRequestId: item.serviceRequestId,
          amount: item.appliedAmount,
        }));
      const result = await staffService.settleCashSubmissions(staffId, {
        submittedCash: effectiveSubmitCash,
        submittedUpi: effectiveSubmitUpi,
        shortfallReason: submitRemainingDue > 0 && submitReason.trim() ? submitReason.trim() : null,
        settlementNotes: submitNotes.trim() || null,
        allocations: explicitAllocations.length > 0 ? explicitAllocations : undefined,
      });
      setIsSettleOpen(false);
      await loadCashSubmissions();
      toast.success(
        `Settled ${money(result.settledAmount)} across ${result.settledCount} ${
          result.settledCount === 1 ? "invoice" : "invoices"
        }!`,
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to settle staff payout");
    } finally {
      setIsSettlingPayout(false);
    }
  };

  // Live Catalog Spare Part selection (matches Billing Page single-field combobox with internal search)
  const [selectedPart, setSelectedPart] = useState<CatalogProductItem | null>(null);
  const [selectedPartSku, setSelectedPartSku] = useState("");
  const [assignQty, setAssignQty] = useState(1);
  const [trunkInventory, setTrunkInventory] = useState<StaffTrunkItem[]>([]);
  const [isLoadingTrunk, setIsLoadingTrunk] = useState(false);
  const [trunkError, setTrunkError] = useState<string | null>(null);
  const [isSubmittingAssign, setIsSubmittingAssign] = useState(false);
  const [isSubmittingReturn, setIsSubmittingReturn] = useState(false);
  const [returningPart, setReturningPart] = useState<StaffTrunkItem | null>(null);
  const [returnQty, setReturnQty] = useState(1);

  const isActionInProgress = isSubmittingAssign || isSubmittingReturn;

  const loadTrunkInventory = useCallback(async () => {
    if (!staffId || !isField) return;
    setIsLoadingTrunk(true);
    setTrunkError(null);
    try {
      const items = await staffSparesService.getStaffTrunk(staffId);
      setTrunkInventory(items);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("Failed to load staff trunk inventory:", err);
      setTrunkError(msg);
      toast.error(`Failed to load staff trunk inventory: ${msg}`);
    } finally {
      setIsLoadingTrunk(false);
    }
  }, [staffId, isField]);

  useEffect(() => {
    if (isField) {
      void loadTrunkInventory();
    }
  }, [isField, loadTrunkInventory]);

  const handleAssignPart = async () => {
    if (isActionInProgress) return;
    if (!selectedPart || !selectedPartSku || !staffId) {
      toast.error("Please select a spare part from the catalog!");
      return;
    }

    const qtyToAssign = Number(assignQty) || 1;
    if (qtyToAssign <= 0) {
      toast.error("Quantity must be greater than zero!");
      return;
    }

    const storeStock =
      selectedPart.storeStock !== undefined && selectedPart.storeStock !== null
        ? Number(selectedPart.storeStock)
        : Number(selectedPart.stock ?? 0);
    const isNegativeAllowed = Boolean(selectedPart.negativeStockAllowed);
    const safeUom = extractSafeProductString(selectedPart.uom as SafePrimitiveOrRecord, "PCS");
    if (!isNegativeAllowed && qtyToAssign > storeStock) {
      toast.error(`Exceeds available store balance (${storeStock} ${safeUom})`);
      return;
    }

    try {
      setIsSubmittingAssign(true);
      const updated = await staffSparesService.assignSpareToStaff({
        staffMemberId: staffId,
        sparePartId: selectedPart.id,
        quantity: qtyToAssign,
        notes: `Allocated to ${member?.name || "technician"} trunk`,
      });
      setTrunkInventory(updated);
      toast.success(`Assigned ${qtyToAssign} unit(s) of ${selectedPart.name} to handheld trunk.`);
      setAssignQty(1);
      setSelectedPartSku("");
      setSelectedPart(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to assign spare part: ${msg}`);
    } finally {
      setIsSubmittingAssign(false);
    }
  };

  const handleReturnPart = async () => {
    if (isActionInProgress) return;
    if (!returningPart || !staffId) return;
    const qtyToReturn = Number(returnQty) || 1;
    
    if (qtyToReturn <= 0 || qtyToReturn > returningPart.quantity) {
      toast.error(`Invalid quantity! Must be between 1 and ${returningPart.quantity}.`);
      return;
    }

    try {
      setIsSubmittingReturn(true);
      const updated = await staffSparesService.returnSpareFromStaff({
        staffMemberId: staffId,
        sparePartId: returningPart.sparePartId,
        quantity: qtyToReturn,
        notes: `Returned from ${member?.name || "technician"} trunk to store`,
      });
      setTrunkInventory(updated);
      toast.success(`Returned ${qtyToReturn} unit(s) of ${returningPart.name} to main inventory.`);
      setReturningPart(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to return spare part: ${msg}`);
    } finally {
      setIsSubmittingReturn(false);
    }
  };

  const serviceCols: Column<StaffService>[] = [
    { key: "id", header: "Service ID", cell: (r) => <span className="font-medium">{r.id}</span> },
    { key: "customer", header: "Customer", cell: (r) => (
      <div><div className="font-medium">{r.customer}</div><div className="text-xs text-muted-foreground">{r.product}</div></div>
    )},
    { key: "date", header: "Date / Slot", cell: (r) => (
      <div><div className="text-sm">{r.date}</div><div className="text-xs text-muted-foreground">{r.slot}</div></div>
    )},
    { key: "type", header: "Service Type", cell: (r) => {
      const typeStr = r.type.toLowerCase();
      if (typeStr.includes("amc")) {
        return <StatusBadge tone="info">AMC Customer</StatusBadge>;
      } else if (typeStr.includes("warranty")) {
        return <StatusBadge tone="warning">Warranty</StatusBadge>;
      } else {
        return <StatusBadge tone="muted">Paid Customer</StatusBadge>;
      }
    }},
    { key: "duration", header: "Work Time", cell: (r) => <span className="text-sm">{r.duration ?? "—"}</span> },
    { key: "collected", header: "Collected", align: "right", cell: (r) => money(r.billing?.collected) },
    { key: "due", header: "Due", align: "right", cell: (r) => (
      <span className={r.billing?.due ? "text-destructive font-medium" : ""}>{money(r.billing?.due)}</span>
    )},
    { key: "status", header: "Status", cell: (r) => (
      <StatusBadge tone={r.status === "Completed" ? "success" : r.status === "Cancelled" ? "destructive" : r.status === "In Progress" ? "info" : "warning"}>
        {r.status}
      </StatusBadge>
    )},
    { key: "act", header: "", align: "right", cell: (r) => (
      <Button size="sm" variant="outline" onClick={() => setActive(r)} className="cursor-pointer">Details</Button>
    )},
  ];

  const payrollCols: Column<PayrollRow>[] = [
    { key: "month", header: "Month", cell: (r) => <div><div className="font-semibold text-slate-800">{r.month}</div><div className="text-[10px] text-muted-foreground">{r.id}</div></div> },
    { key: "paidOn", header: "Paid On", cell: (r) => r.paidOn },
    { key: "type", header: "Type", cell: (r) => {
      const typeStr = r.type || "Salary";
      const tone = typeStr === "Salary" ? "info" : typeStr === "TA/DA" ? "warning" : "success";
      return <StatusBadge tone={tone}>{typeStr}</StatusBadge>;
    }},
    { key: "net", header: "Payment Amount", align: "right", cell: (r) => <span className="font-bold text-slate-800">{money(r.net)}</span> },
    { key: "mode", header: "Type of Pay", cell: (r) => <div><div className="text-sm font-medium text-slate-700">{r.mode}</div><div className="text-xs text-muted-foreground">{r.ref}</div></div> },
    { key: "status", header: "Status", cell: (r) => (
      <StatusBadge tone={r.status === "Paid" ? "success" : "warning"}>{r.status}</StatusBadge>
    )},
  ];

  const collectionCols: Column<StaffCashSubmissionItem & { id: string }>[] = [
    {
      key: "invoiceNumber",
      header: "Invoice / Service #",
      cell: (r) => (
        <div>
          <span className="font-mono font-bold text-foreground">{r.invoiceNumber}</span>
          <span className="block text-[11px] font-mono text-muted-foreground">{r.requestNumber}</span>
        </div>
      ),
    },
    { key: "serviceDate", header: "Date", cell: (r) => <span className="font-medium whitespace-nowrap">{r.serviceDate}</span> },
    {
      key: "customerName",
      header: "Customer",
      cell: (r) => (
        <div>
          <span className="font-semibold text-foreground">{r.customerName}</span>
          {r.customerPhone && <span className="block text-[11px] font-mono text-muted-foreground">{r.customerPhone}</span>}
        </div>
      ),
    },
    { key: "paymentMode", header: "Mode", cell: (r) => r.paymentMode },
    { key: "collectedAmount", header: "Collected", align: "right", cell: (r) => <span className="font-mono">{money(r.collectedAmount)}</span> },
    { key: "submittedAmount", header: "Submitted to Office", align: "right", cell: (r) => <span className="font-mono text-emerald-600 font-semibold">{money(r.submittedAmount)}</span> },
    {
      key: "pendingAmount",
      header: "Pending to Submit",
      align: "right",
      cell: (r) => (
        <span className={r.pendingAmount > 0 ? "font-mono font-bold text-destructive" : "font-mono text-muted-foreground"}>
          {money(r.pendingAmount)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <StatusBadge tone={r.status === "Settled" ? "success" : r.status === "Partial" ? "warning" : "destructive"}>
          {r.status}
        </StatusBadge>
      ),
    },
    {
      key: "shortfallReason",
      header: "Reason / Remarks",
      cell: (r) => (
        <div className="max-w-[200px] text-xs text-muted-foreground truncate" title={[r.shortfallReason, r.settlementNotes].filter(Boolean).join(" — ")}>
          {r.shortfallReason || r.settlementNotes || "—"}
        </div>
      ),
    },
  ];

  const targets = isField ? fieldTargets : officeTargets;
  const trend = staffTargetTrend.default;

  if (loading && !member) {
    return (
      <AppShell>
        <div className="flex h-[50vh] flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-muted-foreground">Loading staff profile...</p>
        </div>
      </AppShell>
    );
  }

  if (!member) {
    return (
      <AppShell>
        <div className="flex h-[50vh] flex-col items-center justify-center gap-4 text-center">
          <div className="rounded-full bg-destructive/10 p-4 text-destructive">
            <AlertCircle className="h-10 w-10" />
          </div>
          <div>
            <h3 className="text-lg font-bold">Staff Member Not Found</h3>
            <p className="text-sm text-muted-foreground mt-1">
              {error || `Unable to find staff member with ID: ${staffId}`}
            </p>
          </div>
          <Link
            to="/staff-list"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to staff list
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/staff-list"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to staff list
        </Link>
      </div>

      {/* hero */}
      <Card className="mb-4 border-border/70 shadow-[var(--shadow-elegant)]">
        <CardContent className="flex flex-col sm:flex-row items-center gap-4 p-5 text-center sm:text-left">
          <Avatar className="h-16 w-16 shrink-0">
            <AvatarFallback className="bg-primary/10 text-lg font-bold text-primary">
              {member.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 w-full">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-xl font-bold tracking-tight text-foreground">{member.name}</h2>
              {member.code && (
                <Badge variant="outline" className="font-mono text-xs px-2 py-0.5 bg-slate-50 border-slate-300 dark:bg-slate-900 font-bold">
                  {member.code}
                </Badge>
              )}
              <StatusBadge tone={isField ? "info" : "primary"}>
                {isField ? "Field Agent" : "Office / Sales Staff"}
              </StatusBadge>
              <Select value={member.status} onValueChange={handleUpdateStatus}>
                <SelectTrigger className="h-7 w-[105px] cursor-pointer text-xs border-slate-200 bg-slate-50 font-semibold px-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                  <SelectItem value="On Hold">On Hold</SelectItem>
                  <SelectItem value="Resigned">Resigned</SelectItem>
                  <SelectItem value="On Leave">On Leave</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              {member.designation} · {member.department}{member.code ? ` · ${member.code}` : ` · ${member.id}`}
            </div>
            <div className="mt-2 flex flex-wrap justify-center sm:justify-start gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><PhoneCall className="h-3.5 w-3.5 text-primary" />{member.phone}</span>
              {member.email && (
                <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5 text-primary" />{member.email}</span>
              )}
              <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-primary" />{member.address || `${member.branch} · ${member.zone}`}</span>
              <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-primary" />{member.shift}</span>
              {member.experience && (
                <span className="inline-flex items-center gap-1 font-medium text-foreground"><Award className="h-3.5 w-3.5 text-primary" />{member.experience} Exp</span>
              )}
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="cursor-pointer gap-1.5 h-8 text-xs font-semibold"
              onClick={() => fetchStaffMember(true)}
              disabled={isRefreshing}
              title="Refresh staff profile from live API"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin text-primary")} />
              Sync
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="cursor-pointer gap-1.5 h-8 text-xs font-semibold"
              onClick={() => router.navigate({ to: `/staff-list/${member.id}/edit` })}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Profile
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue={isField ? "services" : "overview"}>
        <TabsList className="w-full sm:w-auto justify-start sm:justify-center overflow-x-auto sm:overflow-x-visible flex-nowrap sm:flex-wrap scrollbar-none bg-transparent sm:bg-muted border-b sm:border-0 border-border/60 h-auto sm:h-9 p-0 sm:p-1 shrink-0 gap-1.5 sm:gap-0">
          <TabsTrigger value="overview" className="cursor-pointer shrink-0">Overview & ID Documents</TabsTrigger>
          {isField && <TabsTrigger value="services" className="cursor-pointer shrink-0">Services</TabsTrigger>}
          <TabsTrigger value="targets" className="cursor-pointer shrink-0">Performance & Targets</TabsTrigger>
          <TabsTrigger value="attendance" className="cursor-pointer shrink-0">Attendance & Leave</TabsTrigger>
          <TabsTrigger value="payroll" className="cursor-pointer shrink-0">Payroll & Allowances</TabsTrigger>
          {isField && <TabsTrigger value="collections" className="cursor-pointer shrink-0">Payment Submission</TabsTrigger>}
          {isField && <TabsTrigger value="spareparts" className="cursor-pointer shrink-0">Spare Parts Handling</TabsTrigger>}
        </TabsList>

        {/* ---------------- overview ---------------- */}
        <TabsContent value="overview" className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3 border-b pb-2">
                  <h3 className="text-sm font-semibold">Staff Information</h3>
                  <Button 
                    size="icon" 
                    variant="ghost" 
                    onClick={() => router.navigate({ to: `/staff-list/${member.id}/edit` })}
                    className="h-7 w-7 text-slate-500 hover:text-primary cursor-pointer border rounded-md"
                    title="Edit Staff Information"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <Row label="Employee ID" value={member.id} />
                {member.code && <Row label="Staff Code" value={<span className="font-mono font-bold text-slate-800">{member.code}</span>} />}
                <Row label="Role / Designation" value={member.designation} />
                <Row label="Staff Type" value={member.type === "field" ? "Field Agent" : "Office / Sales Staff"} />
                <Row label="Date of Joining" value={member.joinedOn} />
                <Row label="Experience" value={member.experience || "—"} />
                <Row label="Reports To" value={member.reportsTo} />
                <Row label="Blood Group" value={member.bloodGroup} />
                <Row label="Residential Address" value={member.address} />
                <Row label="Emergency Contact" value={member.emergency} />
                <Row label="Skills Matrix" value={member.skills.length > 0 ? member.skills.join(", ") : "—"} />
                {member.notes && <Row label="Notes / Remarks" value={member.notes} />}
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3 border-b pb-2">
                  <h3 className="text-sm font-semibold">Shift, Working Hours & Week Offs</h3>
                  <Button 
                    size="icon" 
                    variant="ghost" 
                    onClick={() => {
                      setEditShift(member.shift);
                      setEditWorkingHours(member.workingHours);
                      setEditWeekOff(member.weekOff);
                      setIsEditRosterOpen(true);
                    }}
                    className="h-7 w-7 text-slate-500 hover:text-primary cursor-pointer border rounded-md"
                    title="Edit Roster details"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <Row label="Shift Timing" value={member.shift} />
                <Row label="Working Hours" value={member.workingHours} />
                <Row label="Week Off" value={member.weekOff} />
                <Row label="Monthly Attendance" value="21 present · 1 leave · 1 half day" />
                <Row label="Overtime (Aug)" value="6h 20m" />
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3 border-b pb-2">
                  <h3 className="text-sm font-semibold">Salary & Financials</h3>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-md border bg-muted/50 p-0.5 text-xs">
                      <button
                        onClick={() => setSalaryViewTab("monthly")}
                        className={cn(
                          "px-2 py-1 rounded-sm font-medium transition-all cursor-pointer border-0 text-[10px]",
                          salaryViewTab === "monthly" ? "bg-background text-foreground shadow-xs shadow-black/10" : "text-muted-foreground bg-transparent"
                        )}
                      >
                        Monthly
                      </button>
                      <button
                        onClick={() => setSalaryViewTab("yearly")}
                        className={cn(
                          "px-2 py-1 rounded-sm font-medium transition-all cursor-pointer border-0 text-[10px]",
                          salaryViewTab === "yearly" ? "bg-background text-foreground shadow-xs shadow-black/10" : "text-muted-foreground bg-transparent"
                        )}
                      >
                        Yearly
                      </button>
                    </div>
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      onClick={() => {
                        setEditBasic(member.salary.basic);
                        setEditHra(member.salary.hra);
                        setEditConveyance(member.salary.conveyance);
                        setEditIncentive(member.salary.incentive);
                        setEditPf(member.salary.pf);
                        setEditAccount(member.salary.account);
                        setEditIfsc(member.salary.ifsc);
                        setEditPan(member.salary.pan);
                        setEditUan(member.salary.uan);
                        setIsEditSalaryOpen(true);
                      }}
                      className="h-7 w-7 text-slate-500 hover:text-primary cursor-pointer border rounded-md"
                      title="Edit Salary Information"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {salaryViewTab === "monthly" ? (
                  <>
                    <Row label="Basic Salary" value={money(member.salary.basic)} />
                    <Row label="House Rent Allowance (HRA)" value={money(member.salary.hra)} />
                    <Row label="Conveyance Allowance" value={money(member.salary.conveyance)} />
                    <Row label="Monthly Incentive (avg)" value={money(member.salary.incentive)} />
                    <Row label="PF Deduction" value={money(member.salary.pf)} />
                    <Row label="Monthly Net Paid" value={<span className="font-semibold text-slate-800">{money(member.salary.basic + member.salary.hra + member.salary.conveyance + member.salary.incentive - member.salary.pf)}</span>} />
                  </>
                ) : (
                  <>
                    <Row label="Annual CTC" value={money(member.salary.ctc)} />
                    <Row label="Annual Basic" value={money(member.salary.basic * 12)} />
                    <Row label="Annual HRA" value={money(member.salary.hra * 12)} />
                    <Row label="Annual Conveyance" value={money(member.salary.conveyance * 12)} />
                    <Row label="Annual PF Deduction" value={money(member.salary.pf * 12)} />
                  </>
                )}

                <div className="mt-4 pt-3 border-t">
                  <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-2">Bank & Tax Details</h4>
                  <Row label="Bank Account" value={`${member.salary.account} · ${member.salary.ifsc}`} />
                  <Row label="PAN / UAN" value={`${member.salary.pan} · ${member.salary.uan}`} />
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Uploaded Documents ({staffDocuments.length})</h3>
                  <Button
                    size="sm"
                    variant="outline"
                    className="cursor-pointer gap-1.5 text-xs"
                    disabled={uploadingStaffDoc}
                    onClick={() => staffDocInputRef.current?.click()}
                  >
                    {uploadingStaffDoc ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {uploadingStaffDoc ? "Uploading…" : "Upload"}
                  </Button>
                  <input
                    ref={staffDocInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => void handleUploadStaffDocument(e)}
                  />
                </div>
                {loadingStaffDocs ? (
                  <div className="flex items-center justify-center gap-2 py-4 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    <span>Loading documents…</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {staffDocuments.map((d) => (
                      <div key={d.mediaId} className="flex items-center gap-3 rounded-md border bg-muted/20 p-2.5">
                        <div className="grid h-9 w-9 place-items-center rounded-md bg-primary/10 text-primary shrink-0">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">{d.originalName || "Document"}</div>
                          <div className="text-xs text-muted-foreground">
                            {d.category || "Identity Document"}
                            {d.sizeBytes ? ` · ${Math.round(d.sizeBytes / 1024)} KB` : ""}
                            {d.createdDate ? ` · ${formatDisplayDate(d.createdDate)}` : ""}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button variant="ghost" size="icon" asChild className="h-7 w-7 text-primary cursor-pointer" title="View Document">
                            <a href={d.url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive cursor-pointer"
                            onClick={() => void handleDeleteStaffDocument(d.mediaId)}
                            title="Delete Document"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    {staffDocuments.length === 0 && (
                      <div className="text-xs text-muted-foreground text-center py-4">No documents uploaded</div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ---------------- services ---------------- */}
        {isField && (
          <TabsContent value="services" className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Today" value={String(counts.today)} hint="Completed today" icon={Clock} tone="info" />
              <StatCard label="Yesterday" value={String(counts.yesterday)} hint="Completed yesterday" icon={CheckCircle2} tone="success" />
              <StatCard label="This Week" value={String(counts.week)} hint="Completed this week" icon={CalendarDays} tone="warning" />
              <StatCard label="This Month" value={String(counts.month)} hint="Completed this month" icon={Target} tone="info" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <StatCard label="Amount Collected" value={money(collected)} hint="In selected period" icon={IndianRupee} tone="success" />
              <StatCard label="Amount Due" value={money(due)} hint="Pending from customers" icon={Wallet} tone="destructive" />
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2 shadow-[var(--shadow-elegant)]">
              <Tabs value={range} onValueChange={(v) => setRange(v as typeof range)}>
                <TabsList>
                  <TabsTrigger value="all" disabled={monthFilter !== "all"} className="cursor-pointer">All</TabsTrigger>
                  <TabsTrigger value="day" disabled={monthFilter !== "all"} className="cursor-pointer">Day</TabsTrigger>
                  <TabsTrigger value="week" disabled={monthFilter !== "all"} className="cursor-pointer">Weekly</TabsTrigger>
                  <TabsTrigger value="month" disabled={monthFilter !== "all"} className="cursor-pointer">Monthly</TabsTrigger>
                </TabsList>
              </Tabs>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-9 w-[150px] cursor-pointer"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="Scheduled">Scheduled</SelectItem>
                  <SelectItem value="Assigned">Assigned</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>

              <Select value={serviceTypeFilter} onValueChange={setServiceTypeFilter}>
                <SelectTrigger className="h-9 w-[160px] cursor-pointer"><SelectValue placeholder="Service Type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Service Types</SelectItem>
                  <SelectItem value="amc">AMC Customer</SelectItem>
                  <SelectItem value="warranty">Warranty</SelectItem>
                  <SelectItem value="paid">Paid Customer</SelectItem>
                </SelectContent>
              </Select>

              <Select value={monthFilter} onValueChange={setMonthFilter}>
                <SelectTrigger className="h-9 w-[150px] cursor-pointer"><SelectValue placeholder="Select Month" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Months</SelectItem>
                  {serviceMonthOptions.map(([ym, label]) => (
                    <SelectItem key={ym} value={ym}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <span className="ml-auto text-xs text-muted-foreground">{filtered.length} service(s)</span>
            </div>

            {loadingStaffServices ? (
              <div className="flex items-center justify-center gap-2 rounded-lg border bg-card py-10 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>Loading assigned services…</span>
              </div>
            ) : (
              <DataTable columns={serviceCols} rows={filtered} empty="No services matching the filter criteria" hideCheckbox={true} />
            )}
          </TabsContent>
        )}

        {/* ---------------- targets ---------------- */}
        <TabsContent value="targets" className="mt-4 space-y-4">
          {/* Performance Summary Cards Grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Today Card */}
            <div className="rounded-xl border bg-card p-4 text-card-foreground shadow-xs border-border/80 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-2.5 opacity-10"><Clock className="h-10 w-10 text-primary" /></div>
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Today's Activity</div>
              <div className="mt-2">
                <div className="text-2xl font-bold text-slate-900 tabular-nums">
                  {todayServices.filter(s => s.status === "Completed").length} <span className="text-xs font-normal text-muted-foreground">completed</span>
                </div>
                <div className="mt-1 flex justify-between text-xs text-slate-500">
                  <span>{todayServices.filter(s => s.status === "Cancelled").length} cancelled</span>
                  <span>{todayServices.filter(s => s.status === "Scheduled").length} scheduled</span>
                </div>
              </div>
            </div>

            {/* Yesterday Card */}
            <div className="rounded-xl border bg-card p-4 text-card-foreground shadow-xs border-border/80 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-2.5 opacity-10"><CheckCircle2 className="h-10 w-10 text-success" /></div>
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Yesterday</div>
              <div className="mt-2">
                <div className="text-2xl font-bold text-slate-900 tabular-nums">
                  {yesterdayServices.filter(s => s.status === "Completed").length} <span className="text-xs font-normal text-muted-foreground">completed</span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  <span>{yesterdayServices.filter(s => s.status === "Cancelled").length} cancelled calls</span>
                </div>
              </div>
            </div>

            {/* Last Week Card */}
            <div className="rounded-xl border bg-card p-4 text-card-foreground shadow-xs border-border/80 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-2.5 opacity-10"><CalendarDays className="h-10 w-10 text-info" /></div>
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Last Week</div>
              <div className="mt-2">
                <div className="text-2xl font-bold text-slate-900 tabular-nums">
                  {lastWeekServices.filter(s => s.status === "Completed").length} <span className="text-xs font-normal text-muted-foreground">completed</span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  <span>{lastWeekServices.filter(s => s.status === "Cancelled").length} cancelled calls</span>
                </div>
              </div>
            </div>

            {/* Future Scheduled Card */}
            <div className="rounded-xl border bg-card p-4 text-card-foreground shadow-xs border-border/80 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-2.5 opacity-10"><Target className="h-10 w-10 text-warning" /></div>
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Future Scheduled</div>
              <div className="mt-2">
                <div className="text-2xl font-bold text-slate-900 tabular-nums">
                  {futureScheduledCalls.length} <span className="text-xs font-normal text-muted-foreground">pending calls</span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  <span>Upcoming pipeline assignments</span>
                </div>
              </div>
            </div>
          </div>

          {/* Future Scheduled Calls Table */}
          {futureScheduledCalls.length > 0 && (
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4">
                <h3 className="mb-2 text-sm font-semibold text-slate-800">Future Scheduled Calls</h3>
                <div className="overflow-x-auto mt-2">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                        <th className="px-3 py-2.5 font-medium">Service ID</th>
                        <th className="px-3 py-2.5 font-medium">Customer</th>
                        <th className="px-3 py-2.5 font-medium">Type / Product</th>
                        <th className="px-3 py-2.5 font-medium">Scheduled Date</th>
                        <th className="px-3 py-2.5 font-medium text-right">Slot</th>
                        <th className="px-3 py-2.5 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {futureScheduledCalls.map((s) => (
                        <tr key={s.id} className="border-b last:border-0 hover:bg-slate-50/50">
                          <td className="px-3 py-2.5 font-medium text-slate-700">{s.id}</td>
                          <td className="px-3 py-2.5 text-slate-800">{s.customer}</td>
                          <td className="px-3 py-2.5 text-slate-600">
                            <span className="font-medium">{s.product}</span>
                            <span className="ml-1.5 text-xs text-muted-foreground font-normal">({s.type})</span>
                          </td>
                          <td className="px-3 py-2.5 text-slate-600">{s.date}</td>
                          <td className="px-3 py-2.5 text-right text-slate-600">{s.slot}</td>
                          <td className="px-3 py-2.5 text-right">
                            <Button size="sm" variant="ghost" onClick={() => setActive(s)} className="cursor-pointer h-7 text-xs border rounded-md">
                              Details
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Current Month Target Gauge Card */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between border-b pb-2 mb-3">
                <div>
                  <h3 className="text-sm font-semibold">Current Month Target Tracking</h3>
                  <p className="text-xs text-muted-foreground">Adjust target limits using the Set Target button</p>
                </div>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => {
                    if (isField) {
                      const installT = targetsList.find(t => t.metric === "Installation Target")?.target ?? 30;
                      const amcT = targetsList.find(t => t.metric === "AMC Maintenance")?.target ?? 15;
                      const leadsT = targetsList.find(t => t.metric === "New Leads Referred")?.target ?? 10;
                      const callsT = targetsList.find(t => t.metric === "Service Calls")?.target ?? 20;
                      setInputInstall(installT);
                      setInputAmc(amcT);
                      setInputLeads(leadsT);
                      setInputCalls(callsT);
                    } else {
                      const adminT = targetsList.find(t => t.metric === "Admin Checklists")?.target ?? 50;
                      const ticketsT = targetsList.find(t => t.metric === "Support Tickets Resolved")?.target ?? 100;
                      setInputAdminChecklists(adminT);
                      setInputSupportTickets(ticketsT);
                    }
                    setIsSetTargetOpen(true);
                  }}
                  className="cursor-pointer gap-1.5 h-8 text-xs font-semibold"
                >
                  <Target className="h-3.5 w-3.5" />
                  Set Target
                </Button>
              </div>
              <div className="space-y-4">
                {computedTargets.map((t) => {
                  const pct = Math.min(100, Math.round((t.achieved / t.target) * 100));
                  return (
                    <div key={t.metric} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-700">{t.metric}</span>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              setEditingTarget(t);
                              setEditTargetValue(t.target);
                            }}
                            className="h-6 w-6 text-slate-400 hover:text-primary cursor-pointer border rounded-md"
                            title={`Edit ${t.metric}`}
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                        </div>
                        <span className="text-muted-foreground text-xs font-medium">
                          {t.achieved} / <span className="text-slate-800 font-bold">{t.target}</span> {t.unit}
                          <span className="ml-2 font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-md">{pct}%</span>
                        </span>
                      </div>
                      <Progress value={pct} className="h-2 bg-slate-100" />
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Historical Trend and Table comparison */}
          <div className="grid gap-4 md:grid-cols-[1.5fr_1fr]">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4">
                <h3 className="mb-2 text-sm font-semibold">Target vs Achieved Trend</h3>
                <p className="text-xs text-muted-foreground mb-3">Historical target tracking comparison</p>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="m" tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis tickLine={false} axisLine={false} fontSize={12} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="target" name="Target" fill="var(--color-muted-foreground)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="achieved" name="Achieved" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4">
                <h3 className="mb-2 text-sm font-semibold">Monthly Activity Breakdown</h3>
                <p className="text-xs text-muted-foreground mb-3">Completed, cancelled and pending calls</p>
                <div className="overflow-x-auto mt-2">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground font-semibold uppercase tracking-wider">
                        <th className="py-2 font-medium">Month</th>
                        <th className="py-2 text-center font-medium">Paid Services</th>
                        <th className="py-2 text-center font-medium">Warranty</th>
                        <th className="py-2 text-center font-medium">AMC</th>
                        <th className="py-2 text-center font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthPerformance.map((row) => (
                        <tr key={row.month} className="border-b last:border-0 hover:bg-slate-50/50">
                          <td className="py-2.5 font-bold text-slate-700">{row.month} 2026</td>
                          <td className="py-2.5 text-center text-slate-600 font-medium tabular-nums">{row.paid}</td>
                          <td className="py-2.5 text-center text-warning font-medium tabular-nums">{row.warranty}</td>
                          <td className="py-2.5 text-center text-primary font-medium tabular-nums">{row.amc}</td>
                          <td className="py-2.5 text-center text-slate-800 font-bold tabular-nums">{row.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ---------------- attendance ---------------- */}
        <TabsContent value="attendance" className="mt-4 space-y-4">
          <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-0">
                <div className="flex items-center justify-between border-b p-4">
                  <div>
                    <h3 className="text-sm font-semibold">Attendance Logs</h3>
                    <p className="text-xs text-muted-foreground">Punch in / out with location</p>
                  </div>
                  <Select value={attendancePeriod} onValueChange={setAttendancePeriod}>
                    <SelectTrigger className="h-9 w-[150px] cursor-pointer"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="day">Today</SelectItem>
                      <SelectItem value="week">This Week</SelectItem>
                      <SelectItem value="month">This Month</SelectItem>
                      <SelectItem value="2026-08">August 2026</SelectItem>
                      <SelectItem value="2026-07">July 2026</SelectItem>
                      <SelectItem value="2026-06">June 2026</SelectItem>
                      <SelectItem value="2026-05">May 2026</SelectItem>
                      <SelectItem value="2026-04">April 2026</SelectItem>
                      <SelectItem value="2026-03">March 2026</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                        <th className="px-3 py-2.5 font-medium">Date</th>
                        <th className="px-3 py-2.5 font-medium">Punch In</th>
                        <th className="px-3 py-2.5 font-medium">Punch Out</th>
                        <th className="px-3 py-2.5 font-medium text-right">Hours</th>
                        <th className="px-3 py-2.5 font-medium">Location</th>
                        <th className="px-3 py-2.5 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAttendance.map((a) => (
                        <tr key={a.date} className="border-b last:border-0">
                          <td className="px-3 py-2.5 font-medium">{a.date}</td>
                          <td className="px-3 py-2.5">{a.in ?? "—"}</td>
                          <td className="px-3 py-2.5">{a.out ?? "—"}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">{a.hours ?? "—"}</td>
                          <td className="px-3 py-2.5 text-muted-foreground">{a.location ?? a.note ?? "—"}</td>
                          <td className="px-3 py-2.5">
                            <StatusBadge tone={
                              a.status === "Present" ? "success" : a.status === "Late" || a.status === "Half Day" ? "warning" :
                              a.status === "Leave" ? "destructive" : "muted"}>{a.status}</StatusBadge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                <CardContent className="p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Leave Balance</h3>
                    <Button size="sm" className="cursor-pointer">Apply Leave</Button>
                  </div>
                  <div className="space-y-3">
                    {leaveBalance.map((l) => (
                      <div key={l.type}>
                        <div className="mb-1 flex justify-between text-xs">
                          <span className="font-medium">{l.type} Leave</span>
                          <span className="text-muted-foreground">{l.used} / {l.total} used</span>
                        </div>
                        <Progress value={(l.used / l.total) * 100} className="h-1.5" />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                <CardContent className="p-4">
                  <h3 className="mb-3 text-sm font-semibold">Leave Requests</h3>
                  <div className="space-y-2">
                    {leaveLog.map((l) => (
                      <div key={l.id} className="rounded-md border bg-muted/20 p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium">{l.type}</span>
                          <StatusBadge tone={l.status === "Approved" ? "success" : l.status === "Pending" ? "warning" : "destructive"}>{l.status}</StatusBadge>
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          {l.from} → {l.to} · {l.days} day(s) · {l.reason}
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">Applied on {l.appliedOn} · {l.id}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Monthly Attendance Breakdown Card */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between border-b pb-2 mb-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">Monthly Attendance Breakdown</h3>
                  <p className="text-xs text-muted-foreground">Historical working days, week offs, and leaves</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">Year:</span>
                  <Select value={attendanceYear} onValueChange={setAttendanceYear}>
                    <SelectTrigger className="h-8 w-[100px] cursor-pointer text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2026">2026</SelectItem>
                      <SelectItem value="2025">2025</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground font-semibold uppercase tracking-wider">
                      <th className="py-2 font-medium">Month</th>
                      <th className="py-2 text-center font-medium">Working Days</th>
                      <th className="py-2 text-center font-medium">Week Offs</th>
                      <th className="py-2 text-center font-medium">Leaves Taken</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendanceMonthBreakdown.map((row) => (
                      <tr key={row.month} className="border-b last:border-0 hover:bg-slate-50/50">
                        <td className="py-2.5 font-bold text-slate-700">{row.month}</td>
                        <td className="py-2.5 text-center text-success font-semibold tabular-nums">{row.workingDays}</td>
                        <td className="py-2.5 text-center text-slate-600 font-semibold tabular-nums">{row.weekOffs}</td>
                        <td className="py-2.5 text-center text-destructive font-semibold tabular-nums">{row.leaves}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ---------------- payroll ---------------- */}
        <TabsContent value="payroll" className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard
              label="Total Paid"
              value={money(payrollStats.totalPaid)}
              hint={`${filteredExpenses.length} ${filteredExpenses.length === 1 ? "transaction" : "transactions"}`}
              icon={Wallet}
              tone="primary"
            />
            <StatCard
              label="Salary Paid"
              value={money(payrollStats.salaryPaid)}
              hint="Live salary expense claims"
              icon={IndianRupee}
              tone="success"
            />
            <StatCard
              label="Other Payouts"
              value={money(payrollStats.otherPaid)}
              hint="Allowances, advances & misc claims"
              icon={Clock}
              tone="warning"
            />
          </div>

          <div className="flex items-center justify-between border rounded-lg bg-card p-3 shadow-[var(--shadow-elegant)] flex-wrap gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Payroll & Payout Logs</h3>
              <p className="text-xs text-muted-foreground">Live salary, allowance, and expense claims linked to {member?.name || "this staff member"}</p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-500">Type:</span>
                <Select value={payrollTypeFilter} onValueChange={setPayrollTypeFilter}>
                  <SelectTrigger className="h-8 w-[150px] cursor-pointer text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Payments</SelectItem>
                    {payrollStats.categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-500">From:</span>
                <Input
                  type="date"
                  value={payrollFromDate}
                  onChange={(e) => setPayrollFromDate(e.target.value)}
                  className="h-8 w-[135px] text-xs bg-background"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-500">To:</span>
                <Input
                  type="date"
                  value={payrollToDate}
                  onChange={(e) => setPayrollToDate(e.target.value)}
                  className="h-8 w-[135px] text-xs bg-background"
                />
              </div>
              {(payrollTypeFilter !== "all" || payrollFromDate || payrollToDate) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setPayrollTypeFilter("all");
                    setPayrollFromDate("");
                    setPayrollToDate("");
                  }}
                  className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5 mr-1" />
                  Clear
                </Button>
              )}
            </div>
          </div>

          {loadingStaffExpenses ? (
            <div className="flex items-center justify-center gap-2 rounded-lg border bg-card py-10 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>Loading staff payroll and expense transactions…</span>
            </div>
          ) : (
            <DataTable columns={payrollCols} rows={filteredPayroll} hideCheckbox={true} />
          )}
        </TabsContent>

        {/* ---------------- collections ---------------- */}
        {isField && (
          <TabsContent value="collections" className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Collected (Total)" value={money(submissionSummary.totalCollected)} icon={IndianRupee} tone="primary" />
              <StatCard label="Submitted to Office" value={money(submissionSummary.totalSubmitted)} icon={CheckCircle2} tone="success" />
              <StatCard label="Pending Submission" value={money(submissionSummary.totalPending)} icon={Wallet} tone="destructive" />
              <StatCard label="Pending Invoices" value={`${submissionSummary.pendingCount} / ${submissionSummary.totalCount}`} icon={FileText} tone="info" />
            </div>

            {/* Pending Payout & Submission Alert Card */}
            <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-slate-800 shadow-sm relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-destructive font-bold">
                  <AlertCircle className="h-5 w-5" />
                  <h4 className="font-bold text-sm">
                    {submissionSummary.totalPending > 0
                      ? "Pending Cash Submission to Office"
                      : "All Service Collections Submitted"}
                  </h4>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  {submissionSummary.totalPending > 0
                    ? `${submissionSummary.pendingCount} service ${submissionSummary.pendingCount === 1 ? "invoice has" : "invoices have"} unsubmitted cash ready to settle (FIFO oldest-first).`
                    : "All completed service collections for this agent have been verified and submitted."}
                </p>
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Pending Invoices</span>
                    <span className="text-sm font-extrabold text-slate-900">{submissionSummary.pendingCount} pending</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Total Collected</span>
                    <span className="text-sm font-extrabold text-slate-900">{money(submissionSummary.totalCollected)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Submitted to Office</span>
                    <span className="text-sm font-extrabold text-success">{money(submissionSummary.totalSubmitted)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Pending to Submit</span>
                    <span className="text-sm font-extrabold text-destructive">{money(submissionSummary.totalPending)}</span>
                  </div>
                </div>
              </div>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => {
                  setUseSettleCash(true);
                  setUseSettleUpi(false);
                  setSubmitCash(submissionSummary.totalPending);
                  setSubmitUpi(0);
                  setSubmitReason("");
                  setSubmitNotes("");
                  setIsSettleOpen(true);
                }}
                disabled={submissionSummary.totalPending <= 0}
                className="cursor-pointer font-bold h-9 text-xs font-semibold shrink-0"
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                Settle / Submit Payout
              </Button>
            </div>

            {submissionsError ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-xs text-destructive">
                <span>{submissionsError}</span>
                <Button size="sm" variant="outline" onClick={() => void loadCashSubmissions()} className="h-7 text-xs cursor-pointer">
                  Retry
                </Button>
              </div>
            ) : isLoadingSubmissions ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>Loading service cash submissions…</span>
              </div>
            ) : (
              <DataTable
                columns={collectionCols}
                rows={submissionItems.map((c) => ({ ...c, id: c.serviceRequestId }))}
                hideCheckbox={true}
              />
            )}
          </TabsContent>
        )}

        {/* ---------------- spare parts handling ---------------- */}
        {isField && (
          <TabsContent value="spareparts" className="mt-4 grid gap-4 lg:grid-cols-[1fr_2fr]">
            {/* Left Card: Assign Spare Part */}
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] h-fit">
              <CardContent className="p-4 space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                      <Wrench className="h-4 w-4 text-primary" />
                      Assign Spare Part
                    </h3>
                    <Badge variant="outline" className="text-[10px] text-muted-foreground border-slate-200">
                      Spares Only
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Allocate spare parts inventory to this technician's handheld trunk.
                  </p>
                </div>

                {/* Single Combobox Field: Select Spare Part with internal popover search (Same as Billing Page) */}
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-bold text-slate-500">Select Spare Part</Label>
                  <ProductSelectCombobox
                    value={selectedPartSku}
                    valueName={selectedPart?.name}
                    onlySpares={true}
                    type="spare_parts"
                    disableTaxFetch={true}
                    placeholder="Choose Catalog Part"
                    searchPlaceholder="Search spare parts by name, SKU, code..."
                    allowClear={true}
                    showPrice={true}
                    showCode={true}
                    showCategory={true}
                    className="h-10 text-xs"
                    onSelect={(item) => {
                      setSelectedPart(item);
                      setSelectedPartSku(item.sku || item.code || item.id);
                    }}
                    onClear={() => {
                      setSelectedPart(null);
                      setSelectedPartSku("");
                    }}
                  />
                </div>

                {/* Selected Part Details Preview */}
                {selectedPart && (() => {
                  const safeUom = extractSafeProductString(selectedPart.uom as SafePrimitiveOrRecord, "PCS");
                  const safeName = extractSafeProductString(selectedPart.name as SafePrimitiveOrRecord, "Spare Part");
                  const safeSku = extractSafeProductString((selectedPart.sku || selectedPart.code) as SafePrimitiveOrRecord, "SPARE");
                  const storeBalance = Number(selectedPart.storeStock ?? selectedPart.stock ?? 0);
                  return (
                    <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900 truncate">{safeName}</span>
                        <Badge variant="outline" className="text-[10px] font-mono px-1.5 py-0 bg-white">
                          {safeSku}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-0.5">
                        <span>Rate: ₹{(Number(selectedPart.sellPrice || selectedPart.price || selectedPart.mrp || 0)).toLocaleString("en-IN")}</span>
                        <span>
                          Store Stock:{" "}
                          <strong className={storeBalance > 0 ? "text-emerald-700" : "text-destructive"}>
                            {storeBalance} {safeUom}
                          </strong>
                        </span>
                      </div>
                    </div>
                  );
                })()}

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] uppercase font-bold text-slate-500">Quantity to Assign</Label>
                    {selectedPart && (
                      <span className="text-[10px] text-muted-foreground">
                        Store Stock: {Number(selectedPart.storeStock ?? selectedPart.stock ?? 0)} {extractSafeProductString(selectedPart.uom as SafePrimitiveOrRecord, "PCS")}
                        {selectedPart.negativeStockAllowed && " (Backorder Allowed)"}
                      </span>
                    )}
                  </div>
                  <Input
                    type="number"
                    min={1}
                    max={
                      selectedPart && !selectedPart.negativeStockAllowed
                        ? Math.max(0, Number(selectedPart.storeStock ?? selectedPart.stock ?? 0))
                        : undefined
                    }
                    value={assignQty}
                    onChange={(e) => setAssignQty(Math.max(1, Number(e.target.value)))}
                    className="h-10 text-xs"
                    disabled={isActionInProgress}
                  />
                  {selectedPart &&
                    !selectedPart.negativeStockAllowed &&
                    assignQty > (Number(selectedPart.storeStock ?? selectedPart.stock) || 0) && (
                      <p className="text-[11px] text-destructive font-medium">
                        Exceeds available store balance ({Number(selectedPart.storeStock ?? selectedPart.stock ?? 0)} {extractSafeProductString(selectedPart.uom as SafePrimitiveOrRecord, "PCS")})
                      </p>
                    )}
                </div>

                <Button 
                  onClick={handleAssignPart}
                  disabled={
                    isActionInProgress ||
                    !selectedPartSku ||
                    (!selectedPart?.negativeStockAllowed &&
                      assignQty > (Number(selectedPart?.storeStock ?? selectedPart?.stock) || 0))
                  }
                  className="w-full h-10 text-xs font-bold cursor-pointer gap-1.5"
                >
                  {isSubmittingAssign ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Assigning...
                    </>
                  ) : (
                    <>
                      <span className="text-sm font-medium">+</span> Assign Stock Part
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Right Card: Handheld trunk Inventory */}
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Handheld trunk Inventory</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Real-time stock checklist held by {member?.name || "technician"}.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void loadTrunkInventory()}
                    disabled={isLoadingTrunk || isActionInProgress}
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer gap-1"
                    title="Refresh trunk stock"
                  >
                    <RefreshCw className={cn("h-3 w-3", isLoadingTrunk && "animate-spin")} />
                    Refresh
                  </Button>
                </div>

                <div className="overflow-x-auto border rounded-md">
                  {isLoadingTrunk ? (
                    <div className="py-8 flex items-center justify-center gap-2 text-muted-foreground text-xs">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span>Loading handheld trunk stock...</span>
                    </div>
                  ) : trunkError ? (
                    <div className="py-8 px-4 text-center space-y-2.5">
                      <AlertCircle className="h-6 w-6 text-destructive mx-auto" />
                      <div className="text-xs font-semibold text-destructive">
                        Failed to load handheld trunk inventory
                      </div>
                      <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                        {trunkError}
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void loadTrunkInventory()}
                        disabled={isLoadingTrunk || isActionInProgress}
                        className="mt-2 text-xs gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Retry Loading
                      </Button>
                    </div>
                  ) : (
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b bg-muted/40 text-left text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                          <th className="px-4 py-3">Part Name</th>
                          <th className="px-4 py-3">SKU Code</th>
                          <th className="px-4 py-3 text-center">Qty Held</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {trunkInventory.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                              No spare parts currently assigned in handheld trunk.
                            </td>
                          </tr>
                        ) : (
                          trunkInventory.map((item) => (
                            <tr key={item.staffSparePartId || item.sparePartId} className="border-b last:border-0 hover:bg-slate-50/50">
                              <td className="px-4 py-3.5 font-bold text-slate-700">
                                <div>{item.name}</div>
                                {item.code && <div className="text-[10px] text-muted-foreground font-mono">{item.code}</div>}
                              </td>
                              <td className="px-4 py-3.5 font-mono text-[10px] text-slate-500">{item.sku}</td>
                              <td className="px-4 py-3.5 text-center font-bold text-slate-800 text-xs">
                                {item.quantity} {extractSafeProductString(item.uom as SafePrimitiveOrRecord, "units")}
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2.5 text-xs text-slate-600 hover:text-slate-900 gap-1 cursor-pointer"
                                  title="Return Part to Main Store"
                                  disabled={isActionInProgress}
                                  onClick={() => {
                                    setReturningPart(item);
                                    setReturnQty(1);
                                  }}
                                >
                                  <Upload className="h-3 w-3 rotate-180" />
                                  Return
                                </Button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* service detail sheet */}
      <Sheet open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {active && (
            <>
              <SheetHeader>
                <SheetTitle>{active.id} · {active.customer}</SheetTitle>
                <SheetDescription>{active.type} · {active.product} ({active.serial})</SheetDescription>
              </SheetHeader>
              <div className="space-y-4 px-4 pb-8">
                <div className="flex items-center gap-2">
                  <StatusBadge tone={active.status === "Completed" ? "success" : active.status === "Cancelled" ? "destructive" : active.status === "In Progress" ? "info" : "warning"}>
                    {active.status}
                  </StatusBadge>
                  {active.rating && <StatusBadge tone="warning">{active.rating} ★ CSAT</StatusBadge>}
                </div>

                <Card><CardContent className="p-4">
                  <h4 className="mb-2 text-sm font-semibold">Visit Timeline</h4>
                  <Row label="Scheduled Slot" value={`${active.date} · ${active.slot}`} />
                  <Row label="Arrived At" value={active.arrivedAt ?? "—"} />
                  <Row label="Work Started" value={active.startedAt ?? "—"} />
                  <Row label="Work Completed" value={active.completedAt ?? "—"} />
                  <Row label="Total Work Time" value={active.duration ?? "—"} />
                  <Row label="Travel Distance" value={active.travelKm ? `${active.travelKm} km` : "—"} />
                </CardContent></Card>

                <Card><CardContent className="p-4">
                  <h4 className="mb-2 text-sm font-semibold">Customer & Site</h4>
                  <Row label="Customer" value={active.customer} />
                  <Row label="Phone" value={active.phone} />
                  <Row label="Address" value={active.address} />
                </CardContent></Card>

                {active.workDone && (
                  <Card><CardContent className="p-4">
                    <h4 className="mb-2 text-sm font-semibold">Work Done</h4>
                    <p className="text-sm text-muted-foreground">{active.workDone}</p>
                    {active.spares?.length ? (
                      <div className="mt-3 space-y-1">
                        {active.spares.map((s) => (
                          <div key={s.name} className="flex justify-between text-sm">
                            <span>{s.name} × {s.qty}</span>
                            <span className="tabular-nums">{money(s.rate * s.qty)}</span>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </CardContent></Card>
                )}

                {active.billing && (
                  <Card><CardContent className="p-4">
                    <h4 className="mb-2 text-sm font-semibold">Billing & Collection</h4>
                    <Row label="Service Charge" value={money(active.billing.serviceCharge)} />
                    <Row label="Spares Total" value={money(active.billing.sparesTotal)} />
                    <Row label="GST" value={money(active.billing.gst)} />
                    <Row label="Invoice Total" value={<span className="font-bold">{money(active.billing.total)}</span>} />
                    <Row label="Collected" value={<span className="text-success">{money(active.billing.collected)}</span>} />
                    <Row label="Balance Due" value={<span className={active.billing.due ? "text-destructive" : ""}>{money(active.billing.due)}</span>} />
                    <Row label="Payment Mode" value={active.billing.mode} />
                  </CardContent></Card>
                )}

                {active.cancelReason && (
                  <Card><CardContent className="p-4">
                    <h4 className="mb-2 text-sm font-semibold text-destructive">Cancellation Reason</h4>
                    <p className="text-sm text-muted-foreground">{active.cancelReason}</p>
                  </CardContent></Card>
                )}

                {active.remarks && (
                  <div className="rounded-md border bg-muted/20 p-3 text-sm text-muted-foreground">{active.remarks}</div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Dialog for editing Staff Information */}
      <Dialog open={isEditStaffInfoOpen} onOpenChange={setIsEditStaffInfoOpen}>
        <DialogContent className="max-w-md bg-background">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800">Edit Staff Information</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">Date of Joining</Label>
              <Input
                type="date"
                value={editJoinedOn}
                onChange={(e) => setEditJoinedOn(e.target.value)}
                className="h-10"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">Reports To</Label>
              <Input
                placeholder="Reports To"
                value={editReportsTo}
                onChange={(e) => setEditReportsTo(e.target.value)}
                className="h-10 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">Blood Group</Label>
              <Input
                placeholder="Blood Group"
                value={editBloodGroup}
                onChange={(e) => setEditBloodGroup(e.target.value)}
                className="h-10 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">Address</Label>
              <Input
                placeholder="Address"
                value={editAddress}
                onChange={(e) => setEditAddress(e.target.value)}
                className="h-10 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">Emergency Contact</Label>
              <Input
                placeholder="Emergency Contact"
                value={editEmergency}
                onChange={(e) => setEditEmergency(e.target.value)}
                className="h-10 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">Skills (comma-separated)</Label>
              <Input
                placeholder="Skills"
                value={editSkills}
                onChange={(e) => setEditSkills(e.target.value)}
                className="h-10 text-sm"
              />
            </div>
            <div className="flex gap-2 justify-end pt-3 border-t">
              <Button variant="outline" className="cursor-pointer" onClick={() => setIsEditStaffInfoOpen(false)}>
                Cancel
              </Button>
              <Button className="cursor-pointer" onClick={handleSaveStaffInfo}>
                Save Changes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog for editing Roster & Working Hours */}
      <Dialog open={isEditRosterOpen} onOpenChange={setIsEditRosterOpen}>
        <DialogContent className="max-w-md bg-background">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800">Edit Roster & Hours</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">Shift Timing</Label>
              <Input
                placeholder="e.g. 09:00 AM – 06:00 PM"
                value={editShift}
                onChange={(e) => setEditShift(e.target.value)}
                className="h-10 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">Working Hours</Label>
              <Input
                placeholder="Working Hours"
                value={editWorkingHours}
                onChange={(e) => setEditWorkingHours(e.target.value)}
                className="h-10 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">Week Off</Label>
              <Input
                placeholder="Week Off"
                value={editWeekOff}
                onChange={(e) => setEditWeekOff(e.target.value)}
                className="h-10 text-sm"
              />
            </div>
            <div className="flex gap-2 justify-end pt-3 border-t">
              <Button variant="outline" className="cursor-pointer" onClick={() => setIsEditRosterOpen(false)}>
                Cancel
              </Button>
              <Button className="cursor-pointer" onClick={handleSaveRoster}>
                Save Changes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog for editing Salary & Financial details */}
      <Dialog open={isEditSalaryOpen} onOpenChange={setIsEditSalaryOpen}>
        <DialogContent className="max-w-lg bg-background overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800">Edit Salary & Financials</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide border-b pb-1">Salary Breakdown</h4>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">Monthly Basic Salary (₹)</Label>
                <Input
                  type="number"
                  value={editBasic}
                  onChange={(e) => setEditBasic(Number(e.target.value))}
                  className="h-10 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">Monthly HRA (₹)</Label>
                <Input
                  type="number"
                  value={editHra}
                  onChange={(e) => setEditHra(Number(e.target.value))}
                  className="h-10 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">Conveyance (₹)</Label>
                <Input
                  type="number"
                  value={editConveyance}
                  onChange={(e) => setEditConveyance(Number(e.target.value))}
                  className="h-10 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">Incentive (avg, ₹)</Label>
                <Input
                  type="number"
                  value={editIncentive}
                  onChange={(e) => setEditIncentive(Number(e.target.value))}
                  className="h-10 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">PF Deduction (₹)</Label>
                <Input
                  type="number"
                  value={editPf}
                  onChange={(e) => setEditPf(Number(e.target.value))}
                  className="h-10 text-sm"
                />
              </div>
            </div>

            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide border-b pb-1 pt-2">Bank & Tax Accounts</h4>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">Bank Account Number</Label>
                <Input
                  value={editAccount}
                  onChange={(e) => setEditAccount(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">IFSC Code</Label>
                <Input
                  value={editIfsc}
                  onChange={(e) => setEditIfsc(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">PAN Card Number</Label>
                <Input
                  value={editPan}
                  onChange={(e) => setEditPan(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">UAN Number</Label>
                <Input
                  value={editUan}
                  onChange={(e) => setEditUan(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t">
              <Button variant="outline" className="cursor-pointer" onClick={() => setIsEditSalaryOpen(false)}>
                Cancel
              </Button>
              <Button className="cursor-pointer" onClick={handleSaveSalary}>
                Save Changes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {/* Dialog for setting targets */}
      <Dialog open={isSetTargetOpen} onOpenChange={setIsSetTargetOpen}>
        <DialogContent className="max-w-md bg-background">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800">Set Monthly Targets</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">Target Month</Label>
              <Select value={targetMonth} onValueChange={setTargetMonth}>
                <SelectTrigger className="h-10 text-sm cursor-pointer"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="2026-08">August 2026 (Current)</SelectItem>
                  <SelectItem value="2026-09">September 2026</SelectItem>
                  <SelectItem value="2026-10">October 2026</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isField ? (
              <>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-slate-600">Installation Target (jobs)</Label>
                  <Input
                    type="number"
                    value={inputInstall}
                    onChange={(e) => setInputInstall(Number(e.target.value))}
                    className="h-10 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-slate-600">AMC Maintenance Target (jobs)</Label>
                  <Input
                    type="number"
                    value={inputAmc}
                    onChange={(e) => setInputAmc(Number(e.target.value))}
                    className="h-10 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-slate-600">New Leads Referred Target (leads)</Label>
                  <Input
                    type="number"
                    value={inputLeads}
                    onChange={(e) => setInputLeads(Number(e.target.value))}
                    className="h-10 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-slate-600">Total Service Calls (calls)</Label>
                  <Input
                    type="number"
                    value={inputCalls}
                    onChange={(e) => setInputCalls(Number(e.target.value))}
                    className="h-10 text-sm"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-slate-600">Admin Checklists Target (tasks)</Label>
                  <Input
                    type="number"
                    value={inputAdminChecklists}
                    onChange={(e) => setInputAdminChecklists(Number(e.target.value))}
                    className="h-10 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-slate-600">Support Tickets Target (tickets)</Label>
                  <Input
                    type="number"
                    value={inputSupportTickets}
                    onChange={(e) => setInputSupportTickets(Number(e.target.value))}
                    className="h-10 text-sm"
                  />
                </div>
              </>
            )}

            {/* Multi-agent targets copying checklist selection */}
            <div className="space-y-1 bg-slate-50/50 p-2.5 rounded-lg border border-slate-100">
              <Label className="text-xs font-bold text-slate-700">Apply target to other agents:</Label>
              <div className="max-h-28 overflow-y-auto space-y-1.5 mt-1 pr-1">
                {otherSameTypeAgents.length === 0 ? (
                  <div className="text-xs text-muted-foreground p-1">No other staff members of this type found.</div>
                ) : (
                  otherSameTypeAgents.map((agent: any) => (
                    <div key={agent.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id={`apply-to-${agent.id}`}
                        checked={selectedOtherAgents.includes(agent.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedOtherAgents(prev => [...prev, agent.id]);
                          } else {
                            setSelectedOtherAgents(prev => prev.filter(id => id !== agent.id));
                          }
                        }}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer"
                      />
                      <label htmlFor={`apply-to-${agent.id}`} className="text-xs text-slate-700 font-medium cursor-pointer">
                        {agent.name} ({agent.id})
                      </label>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t">
              <Button variant="outline" className="cursor-pointer" onClick={() => setIsSetTargetOpen(false)}>
                Cancel
              </Button>
              <Button className="cursor-pointer" onClick={handleSaveTargets}>
                Save Target
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {/* Dialog for editing an individual target */}
      <Dialog open={!!editingTarget} onOpenChange={(o) => !o && setEditingTarget(null)}>
        <DialogContent className="max-w-md bg-background">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800">
              Edit {editingTarget?.metric}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">
                Target Value ({editingTarget?.unit})
              </Label>
              <Input
                type="number"
                value={editTargetValue}
                onChange={(e) => setEditTargetValue(Number(e.target.value))}
                className="h-10 text-sm"
                autoFocus
              />
            </div>
            <div className="flex gap-2 justify-end pt-3 border-t">
              <Button variant="outline" className="cursor-pointer" onClick={() => setEditingTarget(null)}>
                Cancel
              </Button>
              <Button className="cursor-pointer" onClick={handleSaveIndividualTarget}>
                Save Target
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {/* Dialog for Settle / Submit Payout */}
      <Dialog open={isSettleOpen} onOpenChange={setIsSettleOpen}>
        <DialogContent className="max-w-lg bg-background max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800">Settle / Submit Payout</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="rounded-md bg-slate-50 p-3 border border-slate-100 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Total Pending to Submit:</span>
                <span className="font-extrabold text-slate-800">{money(submissionSummary.totalPending)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Submitting Now (Cash + UPI):</span>
                <span className="font-bold text-emerald-700">{money(submitTotal)}</span>
              </div>
              <div className="flex justify-between border-t pt-1.5 mt-1">
                <span className="text-slate-500 font-bold">Remaining Pending After Payout:</span>
                <span className="font-extrabold text-destructive">{money(submitRemainingDue)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-md border bg-background p-2.5 space-y-1.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Checkbox
                    checked={useSettleCash}
                    onCheckedChange={(c) => {
                      const checked = Boolean(c);
                      setUseSettleCash(checked);
                      if (!checked) {
                        setSubmitCash(0);
                      } else {
                        setSubmitCash(
                          useSettleUpi
                            ? Math.max(0, submissionSummary.totalPending - submitUpi)
                            : submissionSummary.totalPending,
                        );
                      }
                    }}
                  />
                  <span>Cash Submitted (₹)</span>
                </label>
                <Input
                  type="number"
                  min={0}
                  max={submissionSummary.totalPending}
                  disabled={!useSettleCash}
                  value={useSettleCash ? submitCash : 0}
                  onChange={(e) => setSubmitCash(Math.max(0, Number(e.target.value)))}
                  className="h-9 text-sm font-bold"
                />
              </div>
              <div className="rounded-md border bg-background p-2.5 space-y-1.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Checkbox
                    checked={useSettleUpi}
                    onCheckedChange={(c) => {
                      const checked = Boolean(c);
                      setUseSettleUpi(checked);
                      if (!checked) {
                        setSubmitUpi(0);
                      } else {
                        setSubmitUpi(
                          useSettleCash
                            ? Math.max(0, submissionSummary.totalPending - submitCash)
                            : submissionSummary.totalPending,
                        );
                      }
                    }}
                  />
                  <span>PhonePe / UPI (₹)</span>
                </label>
                <Input
                  type="number"
                  min={0}
                  max={submissionSummary.totalPending}
                  disabled={!useSettleUpi}
                  value={useSettleUpi ? submitUpi : 0}
                  onChange={(e) => setSubmitUpi(Math.max(0, Number(e.target.value)))}
                  className="h-9 text-sm font-bold"
                />
              </div>
            </div>

            {/* Live FIFO Invoice Allocation Preview */}
            {fifoAllocationPreview.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Invoice Allocation Preview (Oldest First)
                </div>
                <div className="rounded-md border divide-y max-h-40 overflow-y-auto text-xs">
                  {fifoAllocationPreview.map((item) => (
                    <div key={item.serviceRequestId} className="flex items-center justify-between px-3 py-2 gap-2">
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-slate-900">{item.invoiceNumber}</span>
                        <span className="ml-2 text-[11px] text-slate-500">{item.customerName}</span>
                      </div>
                      <div className="text-right shrink-0 font-mono">
                        <span className="text-emerald-700 font-bold">
                          +{money(item.appliedAmount)}
                        </span>
                        <span className="block text-[10px] text-slate-500">
                          {item.afterPending === 0 ? "Cleared" : `Left: ${money(item.afterPending)}`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {submitRemainingDue > 0 && (
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">Reason for Remaining Balance</Label>
                <Input
                  value={submitReason}
                  onChange={(e) => setSubmitReason(e.target.value)}
                  placeholder="e.g. Pending next-day office deposit"
                  className="h-9 text-xs"
                />
              </div>
            )}

            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">Settlement Remarks (Optional)</Label>
              <textarea
                value={submitNotes}
                onChange={(e) => setSubmitNotes(e.target.value)}
                placeholder="Add office verification notes or reference..."
                className="w-full min-h-14 text-xs p-2 border rounded-md focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t">
              <Button variant="outline" className="cursor-pointer" onClick={() => setIsSettleOpen(false)} disabled={isSettlingPayout}>
                Cancel
              </Button>
              <Button className="cursor-pointer" onClick={() => void handleSaveCollection()} disabled={isSettlingPayout || submitTotal <= 0}>
                {isSettlingPayout ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    Settling...
                  </>
                ) : (
                  "Submit Payout"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {/* Dialog for Returning Spare Parts */}
      <Dialog open={!!returningPart} onOpenChange={(o) => !o && setReturningPart(null)}>
        <DialogContent className="max-w-md bg-background">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800">Return Spare Part</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">Part Name</Label>
              <Input
                value={returningPart?.name || ""}
                disabled
                className="h-10 text-sm bg-muted/50"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">SKU Code</Label>
              <Input
                value={returningPart?.sku || ""}
                disabled
                className="h-10 text-sm bg-muted/50"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">
                Quantity to Return (Max: {returningPart?.quantity || 1})
              </Label>
              <Input
                type="number"
                min={1}
                max={returningPart?.quantity || 1}
                value={returnQty}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  const max = returningPart?.quantity || 1;
                  setReturnQty(Math.min(max, Math.max(1, val)));
                }}
                className="h-10 text-sm"
              />
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t">
              <Button
                variant="outline"
                className="cursor-pointer"
                onClick={() => setReturningPart(null)}
                disabled={isActionInProgress}
              >
                Cancel
              </Button>
              <Button
                className="cursor-pointer gap-1.5"
                onClick={handleReturnPart}
                disabled={isActionInProgress}
              >
                {isSubmittingReturn && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Submit Return
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
