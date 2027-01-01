import { Link, useLoaderData, useParams, useRouter } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { useMemo, useState, useEffect, useCallback, useRef } from "react";
import { AppShell } from "@/components/app-shell";
import { BackButton } from "@/components/shared";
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
import { staffService } from "@/features/staff/services/staff.service";
import { StaffPaymentSubmissionTab } from "./StaffPaymentSubmissionTab";
import { StaffAttendanceLeaveTab } from "./StaffAttendanceLeaveTab";
import { StaffProfilePerformanceTab } from "./StaffProfilePerformanceTab";
import { StaffRemarksTab } from "./StaffRemarksTab";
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
  findStaff, saveStaff, inr, type PayrollRow,
  type StaffService, type StaffMember,
} from "@/lib/staff-data";
import {
  ChevronLeft, ArrowLeft, BadgeCheck, CalendarDays, CheckCircle2, Clock, FileText, IndianRupee, Mail, AlertCircle,
  MapPin, PhoneCall, Target, Upload, Wallet, XCircle, Pencil, Award, RefreshCw, Loader2,
  Search, X, Wrench, Package, ExternalLink, Trash2, KeyRound, Eye, EyeOff, Copy,
} from "lucide-react";
import { generateStrongPassword } from "@/features/users/utils/password-generator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
      const [dto, salaryRes] = await Promise.all([
        staffService.getStaffById(staffId),
        staffService.getSalaryStructure(staffId).catch(() => null),
      ]);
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
          branch: dto.residentialAddress || "—",
          zone: "",
          shift: formattedShift !== "—" ? formattedShift : "—",
          shiftStartTime: dto.shiftStartTime,
          shiftEndTime: dto.shiftEndTime,
          joinedOn: dto.joiningDate ? formatDisplayDate(dto.joiningDate) : "—",
          joiningDateRaw: dto.joiningDate,
          reportsTo: dto.reportsTo || "—",
          bloodGroup: dto.bloodGroup || "—",
          address: dto.residentialAddress || "—",
          emergency: dto.emergencyContact || "—",
          skills: Array.isArray(dto.skills) ? dto.skills : [],
          workingHours: dto.dailyWorkingHours ? `${dto.dailyWorkingHours}h / day` : "—",
          dailyWorkingHours: dto.dailyWorkingHours,
          weekOff: dto.monthlyWeekOffs !== undefined && dto.monthlyWeekOffs !== null ? `${dto.monthlyWeekOffs} days / month` : "—",
          monthlyWeekOffs: dto.monthlyWeekOffs,
          experience: dto.experienceYears ? `${dto.experienceYears} Years` : "—",
          experienceYears: dto.experienceYears,
          notes: dto.notes || "",
          createdAt: dto.createdAt,
          updatedAt: dto.updatedAt,
          salary: (() => {
            const basic = salaryRes ? salaryRes.basicSalary : (dto.monthlyBaseSalary ?? 0);
            const hra = salaryRes ? salaryRes.hra : 0;
            const conveyance = salaryRes ? salaryRes.conveyanceAllowance : 0;
            const incentive = salaryRes ? salaryRes.specialAllowance : 0;
            const pf = salaryRes ? salaryRes.pfDeduction : 0;
            const netMonthly = Math.max(0, basic + hra + conveyance + incentive - pf);
            return {
              ctc: netMonthly * 12,
              basic,
              hra,
              conveyance,
              incentive,
              pf,
              account: salaryRes?.bankAccountNumber || "—",
              ifsc: salaryRes?.ifscCode || "—",
              pan: salaryRes?.panNumber || "—",
              uan: salaryRes?.uanNumber || "—",
            };
          })(),
          documents: [],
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
  const [editShiftStart, setEditShiftStart] = useState("09:00");
  const [editShiftEnd, setEditShiftEnd] = useState("18:00");
  const [editWorkingHours, setEditWorkingHours] = useState("8");
  const [editWeekOff, setEditWeekOff] = useState("4");

  // Edit Bank & Tax Details States
  const [isEditBankOpen, setIsEditBankOpen] = useState(false);

  // Edit Salary States
  const [isEditSalaryOpen, setIsEditSalaryOpen] = useState(false);

  // Change Staff Portal Password States
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [newPortalPassword, setNewPortalPassword] = useState("");
  const [showNewPortalPassword, setShowNewPortalPassword] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  // Change Staff Login Email ID (OTP Verification) States
  const [isChangeEmailOpen, setIsChangeEmailOpen] = useState(false);
  const [emailChangeStep, setEmailChangeStep] = useState<"email" | "otp">("email");
  const [newLoginEmail, setNewLoginEmail] = useState("");
  const [emailChangeOtp, setEmailChangeOtp] = useState("");
  const [isRequestingEmailOtp, setIsRequestingEmailOtp] = useState(false);
  const [isVerifyingEmailOtp, setIsVerifyingEmailOtp] = useState(false);
  const [emailOtpCooldown, setEmailOtpCooldown] = useState(0);
  const [emailOtpSendsLeft, setEmailOtpSendsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (emailOtpCooldown <= 0) return;
    const t = window.setInterval(() => {
      setEmailOtpCooldown((c) => (c > 1 ? c - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [emailOtpCooldown]);

  const openChangeEmailModal = () => {
    setEmailChangeStep("email");
    setNewLoginEmail("");
    setEmailChangeOtp("");
    setEmailOtpCooldown(0);
    setEmailOtpSendsLeft(null);
    setIsChangeEmailOpen(true);
  };

  const handleRequestEmailOtp = async () => {
    if (!member) return;
    const trimmed = newLoginEmail.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error("Please enter a valid email address.");
      return;
    }
    setIsRequestingEmailOtp(true);
    try {
      const res = await staffService.requestPortalEmailChangeOtp(member.id, trimmed);
      setNewLoginEmail(res.email || trimmed);
      setEmailOtpCooldown(res.resendAfterSeconds || 60);
      setEmailOtpSendsLeft(typeof res.sendsLeft === "number" ? res.sendsLeft : null);
      setEmailChangeStep("otp");
      toast.success(`Verification OTP sent to ${res.email || trimmed}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send OTP.");
    } finally {
      setIsRequestingEmailOtp(false);
    }
  };

  const handleVerifyEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) return;
    const trimmedEmail = newLoginEmail.trim().toLowerCase();
    const trimmedOtp = emailChangeOtp.trim();
    if (!/^\d{6}$/.test(trimmedOtp)) {
      toast.error("Please enter the 6-digit OTP code.");
      return;
    }
    setIsVerifyingEmailOtp(true);
    try {
      const res = await staffService.confirmPortalEmailChange(member.id, trimmedEmail, trimmedOtp);
      toast.success(`Login email updated to ${res.email}. Active sessions revoked.`);
      setIsChangeEmailOpen(false);
      await fetchStaffMember(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid or expired OTP.");
    } finally {
      setIsVerifyingEmailOtp(false);
    }
  };
  const [editBasic, setEditBasic] = useState(0);
  const [editHra, setEditHra] = useState(0);
  const [editConveyance, setEditConveyance] = useState(0);
  const [editIncentive, setEditIncentive] = useState(0);
  const [editPf, setEditPf] = useState(0);
  const [editAccount, setEditAccount] = useState("");
  const [editIfsc, setEditIfsc] = useState("");
  const [editPan, setEditPan] = useState("");
  const [editUan, setEditUan] = useState("");

  const handleSaveStaffInfo = async () => {
    if (!member) return;
    try {
      const joiningEpoch = editJoinedOn
        ? Math.floor(new Date(`${editJoinedOn}T00:00:00`).getTime() / 1000)
        : undefined;
      const skillsArr = editSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const updatedDto = await staffService.updateStaff(member.id, {
        ...(joiningEpoch && Number.isFinite(joiningEpoch) ? { joiningDate: joiningEpoch } : {}),
        reportsTo: editReportsTo.trim() || null,
        bloodGroup: editBloodGroup.trim() || null,
        residentialAddress: editAddress.trim() || null,
        emergencyContact: editEmergency.trim() || null,
        skills: skillsArr,
      });

      const updated: StaffMember = {
        ...member,
        joinedOn: updatedDto.joiningDate ? formatDisplayDate(updatedDto.joiningDate) : member.joinedOn,
        joiningDateRaw: updatedDto.joiningDate,
        reportsTo: updatedDto.reportsTo || "—",
        bloodGroup: updatedDto.bloodGroup || "—",
        address: updatedDto.residentialAddress || "—",
        emergency: updatedDto.emergencyContact || "—",
        skills: Array.isArray(updatedDto.skills) ? updatedDto.skills : skillsArr,
      };
      saveStaff(updated);
      setMember(updated);
      setIsEditStaffInfoOpen(false);
      toast.success("Staff information updated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update staff information");
    }
  };

  const handleSaveRoster = async () => {
    if (!member) return;
    try {
      const hoursNum = Number(editWorkingHours) || 8;
      const weekOffNum = Number(editWeekOff) || 0;
      const updatedDto = await staffService.updateStaff(member.id, {
        shiftStartTime: editShiftStart || null,
        shiftEndTime: editShiftEnd || null,
        dailyWorkingHours: hoursNum,
        monthlyWeekOffs: weekOffNum,
      });
      const formattedShift = formatShiftRange(updatedDto.shiftStartTime, updatedDto.shiftEndTime);
      const updated: StaffMember = {
        ...member,
        shift: formattedShift !== "—" ? formattedShift : `${editShiftStart} – ${editShiftEnd}`,
        shiftStartTime: updatedDto.shiftStartTime,
        shiftEndTime: updatedDto.shiftEndTime,
        dailyWorkingHours: updatedDto.dailyWorkingHours,
        monthlyWeekOffs: updatedDto.monthlyWeekOffs,
        workingHours: `${hoursNum}h / day`,
        weekOff: `${weekOffNum} days / month`,
      };
      saveStaff(updated);
      setMember(updated);
      setIsEditRosterOpen(false);
      toast.success("Shift & roster details updated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update shift & roster");
    }
  };

  const handleSaveBankDetails = async () => {
    if (!member) return;
    try {
      await staffService.updateSalaryStructure(member.id, {
        basicSalary: member.salary.basic,
        hra: member.salary.hra,
        conveyanceAllowance: member.salary.conveyance,
        specialAllowance: member.salary.incentive,
        pfDeduction: member.salary.pf,
        bankAccountNumber: editAccount.trim() || null,
        ifscCode: editIfsc.trim().toUpperCase() || null,
        panNumber: editPan.trim().toUpperCase() || null,
        uanNumber: editUan.trim() || null,
      });
      const updated: StaffMember = {
        ...member,
        salary: {
          ...member.salary,
          account: editAccount.trim() || "—",
          ifsc: editIfsc.trim().toUpperCase() || "—",
          pan: editPan.trim().toUpperCase() || "—",
          uan: editUan.trim() || "—",
        },
      };
      saveStaff(updated);
      setMember(updated);
      setIsEditBankOpen(false);
      toast.success("Bank & tax details updated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update bank & tax details");
    }
  };

  const handleSaveSalary = async () => {
    if (!member) return;
    const basicVal = Number(editBasic) || 0;
    const hraVal = Number(editHra) || 0;
    const convVal = Number(editConveyance) || 0;
    const incVal = Number(editIncentive) || 0;
    const pfVal = Number(editPf) || 0;
    const ctcVal = Math.max(0, basicVal + hraVal + convVal + incVal - pfVal) * 12;

    try {
      await staffService.updateSalaryStructure(member.id, {
        basicSalary: basicVal,
        hra: hraVal,
        conveyanceAllowance: convVal,
        specialAllowance: incVal,
        pfDeduction: pfVal,
        bankAccountNumber: editAccount.trim() || null,
        ifscCode: editIfsc.trim().toUpperCase() || null,
        panNumber: editPan.trim().toUpperCase() || null,
        uanNumber: editUan.trim() || null,
      });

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
          uan: editUan.trim(),
        },
      };
      saveStaff(updated);
      setMember(updated);
      setIsEditSalaryOpen(false);
      toast.success("Salary structure saved to database & synced with Staff Portal!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save salary structure");
    }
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

  const [range, setRange] = useState<"all" | "day" | "week" | "month">("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [serviceTypeFilter, setServiceTypeFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState("all");
  const [active, setActive] = useState<StaffService | null>(null);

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
          <BackButton fallbackTo="/staff-list" variant="link" label="Back to staff list" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => void router.navigate({ to: "/staff-list" })}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" />
          <span>Back to staff list</span>
        </button>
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
          <div className="flex flex-wrap justify-center sm:justify-end gap-2 shrink-0 w-full sm:w-auto">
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
            {hasPermission("staff:change_password") && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="cursor-pointer gap-1.5 h-8 text-xs font-semibold"
                  onClick={openChangeEmailModal}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Change Email ID
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="cursor-pointer gap-1.5 h-8 text-xs font-semibold"
                  onClick={() => {
                    setNewPortalPassword("");
                    setShowNewPortalPassword(false);
                    setIsChangePasswordOpen(true);
                  }}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Change Password
                </Button>
              </>
            )}
            {hasPermission("staff:edit") && (
              <Button
                variant="outline"
                size="sm"
                className="cursor-pointer gap-1.5 h-8 text-xs font-semibold"
                onClick={() => router.navigate({ to: `/staff-list/${member.id}/edit` })}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Profile
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue={isField ? "services" : "overview"}>
        <TabsList className="w-full shrink-0">
          <TabsTrigger value="overview" className="cursor-pointer shrink-0">Overview & ID Documents</TabsTrigger>
          {isField && <TabsTrigger value="services" className="cursor-pointer shrink-0">Services</TabsTrigger>}
          <TabsTrigger value="targets" className="cursor-pointer shrink-0">Performance & Targets</TabsTrigger>
          <TabsTrigger value="attendance" className="cursor-pointer shrink-0">Attendance & Leave</TabsTrigger>
          <TabsTrigger value="payroll" className="cursor-pointer shrink-0">Payroll & Allowances</TabsTrigger>
          {isField && <TabsTrigger value="collections" className="cursor-pointer shrink-0">Payment Submission</TabsTrigger>}
          {isField && <TabsTrigger value="spareparts" className="cursor-pointer shrink-0">Spare Parts Handling</TabsTrigger>}
          {(hasPermission("remarks:view") || hasPermission("complaints:view")) && (
            <TabsTrigger value="remarks" className="cursor-pointer shrink-0">Remarks</TabsTrigger>
          )}
        </TabsList>

        {/* ---------------- overview ---------------- */}
        <TabsContent value="overview" className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3 border-b pb-2">
                  <h3 className="text-sm font-semibold">Staff Information</h3>
                  {hasPermission("staff:edit") && (
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        const rawJoin = member.joiningDateRaw
                          ? new Date(Number(member.joiningDateRaw) * 1000).toISOString().slice(0, 10)
                          : "";
                        setEditJoinedOn(rawJoin);
                        setEditReportsTo(member.reportsTo === "—" ? "" : member.reportsTo);
                        setEditBloodGroup(member.bloodGroup === "—" ? "" : member.bloodGroup);
                        setEditAddress(member.address === "—" ? "" : member.address);
                        setEditEmergency(member.emergency === "—" ? "" : member.emergency);
                        setEditSkills(member.skills.join(", "));
                        setIsEditStaffInfoOpen(true);
                      }}
                      className="h-7 w-7 text-slate-500 hover:text-primary cursor-pointer border rounded-md"
                      title="Edit Staff Information"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
                <Row label="Employee ID" value={<span className="font-mono font-bold text-slate-800">{member.code || "—"}</span>} />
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
                      setEditShiftStart(member.shiftStartTime ? member.shiftStartTime.slice(0, 5) : "09:00");
                      setEditShiftEnd(member.shiftEndTime ? member.shiftEndTime.slice(0, 5) : "18:00");
                      setEditWorkingHours(String(member.dailyWorkingHours ?? 8));
                      setEditWeekOff(String(member.monthlyWeekOffs ?? 4));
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
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Bank & Tax Details</h4>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setEditAccount(member.salary.account === "—" ? "" : member.salary.account);
                        setEditIfsc(member.salary.ifsc === "—" ? "" : member.salary.ifsc);
                        setEditPan(member.salary.pan === "—" ? "" : member.salary.pan);
                        setEditUan(member.salary.uan === "—" ? "" : member.salary.uan);
                        setIsEditBankOpen(true);
                      }}
                      className="h-6 w-6 text-slate-500 hover:text-primary cursor-pointer border rounded-md"
                      title="Edit Bank & Tax Details"
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                  </div>
                  <Row
                    label="Bank Account"
                    value={
                      member.salary.account !== "—" || member.salary.ifsc !== "—"
                        ? `${member.salary.account} · ${member.salary.ifsc}`
                        : "—"
                    }
                  />
                  <Row
                    label="PAN / UAN"
                    value={
                      member.salary.pan !== "—" || member.salary.uan !== "—"
                        ? `${member.salary.pan} · ${member.salary.uan}`
                        : "—"
                    }
                  />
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
        <TabsContent value="targets" className="mt-4">
          <StaffProfilePerformanceTab
            staffId={staffId}
            staffName={member.name}
            staffType={isField ? "Field Agent" : "Office / Sales Staff"}
          />
        </TabsContent>

        {/* ---------------- attendance ---------------- */}
        {/* ---------------- attendance & leave ---------------- */}
        <TabsContent value="attendance" className="mt-4">
          <StaffAttendanceLeaveTab
            staffId={staffId}
            staffName={member.name}
            shiftTiming={member.shift}
            weekOffDay={member.weekOff}
          />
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
            <StaffPaymentSubmissionTab staffId={staffId} money={money} />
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

        {(hasPermission("remarks:view") || hasPermission("complaints:view")) && (
          <TabsContent value="remarks">
            <StaffRemarksTab staffId={member.id} />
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
        <DialogContent className="sm:max-w-md bg-background">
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
        <DialogContent className="sm:max-w-md bg-background">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800">Edit Roster & Hours</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">Shift Start Time</Label>
                <Input
                  type="time"
                  value={editShiftStart}
                  onChange={(e) => setEditShiftStart(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">Shift End Time</Label>
                <Input
                  type="time"
                  value={editShiftEnd}
                  onChange={(e) => setEditShiftEnd(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">Working Hours / Day</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="1"
                  max="24"
                  value={editWorkingHours}
                  onChange={(e) => setEditWorkingHours(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">Week Offs / Month</Label>
                <Input
                  type="number"
                  min="0"
                  max="15"
                  value={editWeekOff}
                  onChange={(e) => setEditWeekOff(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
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

      {/* Dialog for editing Bank & Tax Details */}
      <Dialog open={isEditBankOpen} onOpenChange={setIsEditBankOpen}>
        <DialogContent className="sm:max-w-md bg-background">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800">Edit Bank &amp; Tax Details</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">Bank Account Number</Label>
              <Input
                placeholder="Account Number"
                value={editAccount}
                onChange={(e) => setEditAccount(e.target.value)}
                className="h-10 text-sm font-mono"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-600">IFSC Code</Label>
              <Input
                placeholder="e.g. UTIB0001098"
                value={editIfsc}
                onChange={(e) => setEditIfsc(e.target.value)}
                className="h-10 text-sm font-mono uppercase"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">PAN Number</Label>
                <Input
                  placeholder="PAN"
                  value={editPan}
                  onChange={(e) => setEditPan(e.target.value)}
                  className="h-10 text-sm font-mono uppercase"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-slate-600">UAN Number</Label>
                <Input
                  placeholder="UAN"
                  value={editUan}
                  onChange={(e) => setEditUan(e.target.value)}
                  className="h-10 text-sm font-mono"
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-3 border-t">
              <Button variant="outline" className="cursor-pointer" onClick={() => setIsEditBankOpen(false)}>
                Cancel
              </Button>
              <Button className="cursor-pointer" onClick={handleSaveBankDetails}>
                Save Changes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog for editing Salary & Financial details */}
      <Dialog open={isEditSalaryOpen} onOpenChange={setIsEditSalaryOpen}>
        <DialogContent className="sm:max-w-lg bg-background overflow-y-auto max-h-[88dvh] sm:max-h-[90dvh]">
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
      {/* Dialog for Returning Spare Parts */}
      <Dialog open={!!returningPart} onOpenChange={(o) => !o && setReturningPart(null)}>
        <DialogContent className="sm:max-w-md bg-background">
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

      {/* Change Staff Portal Password Dialog */}
      <Dialog open={isChangePasswordOpen} onOpenChange={setIsChangePasswordOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <KeyRound className="h-4 w-4 text-primary" />
              Change Staff Portal Password
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (newPortalPassword.trim().length < 6) {
                toast.error("Password must be at least 6 characters");
                return;
              }
              try {
                setIsSavingPassword(true);
                const res = await staffService.changePortalPassword(
                  member.id,
                  newPortalPassword.trim(),
                );
                toast.success(
                  `Password updated for ${res.email || member.email || member.name}`,
                );
                setIsChangePasswordOpen(false);
              } catch (err) {
                toast.error(
                  err instanceof Error ? err.message : "Failed to change password",
                );
              } finally {
                setIsSavingPassword(false);
              }
            }}
            className="space-y-4 pt-2"
          >
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">New Password (min 6 chars)</Label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Input
                    type={showNewPortalPassword ? "text" : "password"}
                    value={newPortalPassword}
                    onChange={(e) => setNewPortalPassword(e.target.value)}
                    placeholder="Enter or generate new password"
                    className="pr-9 font-mono text-sm"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPortalPassword((p) => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label={showNewPortalPassword ? "Hide password" : "Show password"}
                  >
                    {showNewPortalPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setNewPortalPassword(generateStrongPassword());
                    setShowNewPortalPassword(true);
                  }}
                  className="gap-1.5 shrink-0"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Generate
                </Button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!newPortalPassword}
                onClick={() => {
                  void navigator.clipboard.writeText(newPortalPassword);
                  toast.success("Password copied to clipboard");
                }}
                className="gap-1.5"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </Button>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsChangePasswordOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSavingPassword}>
                  {isSavingPassword ? "Saving..." : "Update Password"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Change Staff Login Email ID Dialog (OTP Verified) */}
      <Dialog
        open={isChangeEmailOpen}
        onOpenChange={(open) => {
          if (!isRequestingEmailOtp && !isVerifyingEmailOtp) {
            setIsChangeEmailOpen(open);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Mail className="h-4 w-4 text-primary" />
              Change Login Email ID
            </DialogTitle>
            <DialogDescription className="text-xs">
              {emailChangeStep === "email"
                ? `Enter a new email ID for ${member.name}. We will send a 6-digit OTP to verify it before updating login access.`
                : `Enter the 6-digit OTP sent to ${newLoginEmail}. Once verified, both profile and login email will update.`}
            </DialogDescription>
          </DialogHeader>

          {emailChangeStep === "email" ? (
            <div className="space-y-4 pt-1">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Current Email ID
                </label>
                <Input
                  value={member.email || "No email set"}
                  disabled
                  className="h-9 text-xs bg-muted/50"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  New Email ID <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="email"
                  autoFocus
                  placeholder="e.g. staff.new@company.com"
                  value={newLoginEmail}
                  onChange={(e) => setNewLoginEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleRequestEmailOtp();
                    }
                  }}
                  className="h-9 text-xs"
                />
              </div>
              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsChangeEmailOpen(false)}
                  disabled={isRequestingEmailOtp}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleRequestEmailOtp()}
                  disabled={isRequestingEmailOtp || !newLoginEmail.trim()}
                  className="gap-1.5"
                >
                  {isRequestingEmailOtp ? "Sending OTP..." : "Send OTP"}
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={(e) => void handleVerifyEmailChange(e)} className="space-y-4 pt-1">
              <div className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs flex items-center justify-between gap-2">
                <span className="truncate font-medium text-foreground">{newLoginEmail}</span>
                <button
                  type="button"
                  onClick={() => {
                    setEmailChangeStep("email");
                    setEmailChangeOtp("");
                  }}
                  className="text-[11px] font-semibold text-primary hover:underline shrink-0 cursor-pointer"
                >
                  Change Email
                </button>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  6-Digit Verification OTP <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  placeholder="Enter 6-digit code"
                  value={emailChangeOtp}
                  onChange={(e) => setEmailChangeOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="h-10 text-center font-mono text-base tracking-[0.35em]"
                />
                <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                  <span>
                    {emailOtpSendsLeft !== null ? `${emailOtpSendsLeft} resend(s) left this hour` : "Code expires in 10 min"}
                  </span>
                  <button
                    type="button"
                    disabled={emailOtpCooldown > 0 || isRequestingEmailOtp}
                    onClick={() => void handleRequestEmailOtp()}
                    className={cn(
                      "font-semibold",
                      emailOtpCooldown > 0 || isRequestingEmailOtp
                        ? "text-muted-foreground cursor-not-allowed"
                        : "text-primary hover:underline cursor-pointer",
                    )}
                  >
                    {emailOtpCooldown > 0 ? `Resend in ${emailOtpCooldown}s` : "Resend OTP"}
                  </button>
                </div>
              </div>
              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsChangeEmailOpen(false)}
                  disabled={isVerifyingEmailOtp}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isVerifyingEmailOtp || emailChangeOtp.length !== 6}
                  className="gap-1.5"
                >
                  {isVerifyingEmailOtp ? "Verifying..." : "Verify & Update Email"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

