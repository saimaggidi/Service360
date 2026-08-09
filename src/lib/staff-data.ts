import { type StatusTone } from "@/components/data-primitives";

export interface StaffService {
  id: string;
  customer: string;
  product: string;
  date: string;
  slot: string;
  type: string;
  duration?: string;
  billing?: {
    collected: number;
    due: number;
    serviceCharge?: number;
    sparesTotal?: number;
    gst?: number;
    total?: number;
    mode?: string;
  };
  status: string;
  serial?: string;
  arrivedAt?: string;
  startedAt?: string;
  completedAt?: string;
  travelKm?: number;
  phone?: string;
  address?: string;
  workDone?: string;
  spares?: { name: string; qty: number; rate: number }[];
  cancelReason?: string;
  remarks?: string;
  rating?: number;
}

export interface PayrollRow {
  id: string;
  month: string;
  paidOn: string;
  gross: number;
  allowances: number;
  incentive: number;
  deductions: number;
  tds: number;
  net: number;
  mode: string;
  ref: string;
  status: string;
  type?: string;
}

export interface CollectionRow {
  date: string;
  receipts: number;
  mode: string;
  collected: number;
  submitted: number;
  due: number;
  status: string;
}

export interface StaffMember {
  id: string;
  name: string;
  type: "field" | "office";
  designation: string;
  department: string;
  status: "Active" | "On Leave" | "Inactive" | "On Hold" | "Resigned";
  phone: string;
  email: string;
  branch: string;
  zone: string;
  shift: string;
  joinedOn: string;
  reportsTo: string;
  bloodGroup: string;
  address: string;
  emergency: string;
  skills: string[];
  workingHours: string;
  weekOff: string;
  salary: {
    ctc: number;
    basic: number;
    hra: number;
    conveyance: number;
    incentive: number;
    pf: number;
    account: string;
    ifsc: string;
    pan: string;
    uan: string;
  };
  documents: {
    name: string;
    type: string;
    number: string;
    uploadedOn: string;
    status: "Verified" | "Pending";
  }[];
}

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export const findStaff = (staffId: string): StaffMember | null => {
  if (typeof window === "undefined") return null;
  const saved = localStorage.getItem("staff_list_data");
  if (!saved) return null;
  
  try {
    const rows = JSON.parse(saved);
    const t = rows.find((r: any) => r.id === staffId);
    if (!t) return null;

    const isField = t.designation === "Field Service Agent" || t.staffType === "Field Agent";
    
    return {
      id: t.id,
      name: t.name,
      type: isField ? "field" : "office",
      designation: t.designation,
      department: isField ? "Service" : (t.designation.toLowerCase().includes("sales") ? "Sales" : "Operations"),
      status: t.status === "On Leave" ? "On Leave" : "Active",
      phone: t.phone,
      email: t.email,
      branch: t.zone.includes("Hyderabad") ? "HYD Branch" : (t.zone.includes("Chennai") ? "CHN Branch" : "BLR-HQ Bengaluru"),
      zone: t.zone,
      shift: t.shiftStart && t.shiftEnd ? `${t.shiftStart} – ${t.shiftEnd}` : "09:00 AM – 06:00 PM",
      joinedOn: t.joinDate || "2024-01-15",
      reportsTo: t.reportsTo || (isField ? "Rahul Menon (Branch Manager)" : "Executive Board"),
      bloodGroup: t.bloodGroup || "O+ (Verified)",
      address: t.address || "Indiranagar, Bengaluru",
      emergency: t.emergencyPhone || "+91 99000 12345",
      skills: t.skills || [],
      workingHours: t.workingHours ? `${t.workingHours}h / day` : "9h / day",
      weekOff: t.weekOffs ? `${t.weekOffs} days / month` : "4 days / month",
      salary: {
        ctc: t.salaryCtc || (t.baseSalary ? t.baseSalary * 12 : 300000),
        basic: t.baseSalary || 25000,
        hra: t.salaryHra !== undefined ? t.salaryHra : Math.round((t.baseSalary || 25000) * 0.3),
        conveyance: t.salaryConveyance !== undefined ? t.salaryConveyance : Math.round((t.baseSalary || 25000) * 0.1),
        incentive: t.salaryIncentive !== undefined ? t.salaryIncentive : 2000,
        pf: t.salaryPf !== undefined ? t.salaryPf : Math.round((t.baseSalary || 25000) * 0.05),
        account: t.bankAccount || "91800201099831",
        ifsc: t.bankIfsc || "UTIB0001098",
        pan: t.pan || "BPAXP8821K",
        uan: t.uan || "100988210344"
      },
      documents: (t.documents || []).map((doc: any) => ({
        name: doc.name,
        type: doc.type,
        number: "4882-9012-3344",
        uploadedOn: "2024-02-15",
        status: "Verified"
      }))
    };
  } catch (e) {
    return null;
  }
};

export const saveStaff = (staff: StaffMember): boolean => {
  if (typeof window === "undefined") return false;
  const saved = localStorage.getItem("staff_list_data");
  if (!saved) return false;
  
  try {
    const rows = JSON.parse(saved);
    const updatedRows = rows.map((r: any) => {
      if (r.id === staff.id) {
        return {
          ...r,
          name: staff.name,
          phone: staff.phone,
          email: staff.email,
          designation: staff.designation,
          staffType: staff.type === "field" ? "Field Agent" : "Office Staff",
          status: staff.status === "On Leave" ? "On Leave" : (r.status === "On Leave" ? "Available" : r.status),
          joinDate: staff.joinedOn,
          reportsTo: staff.reportsTo,
          bloodGroup: staff.bloodGroup,
          address: staff.address,
          emergencyPhone: staff.emergency,
          skills: staff.skills,
          workingHours: parseInt(staff.workingHours) || undefined,
          weekOffs: parseInt(staff.weekOff) || undefined,
          baseSalary: staff.salary.basic,
          salaryCtc: staff.salary.ctc,
          salaryHra: staff.salary.hra,
          salaryConveyance: staff.salary.conveyance,
          salaryIncentive: staff.salary.incentive,
          salaryPf: staff.salary.pf,
          bankAccount: staff.salary.account,
          bankIfsc: staff.salary.ifsc,
          pan: staff.salary.pan,
          uan: staff.salary.uan
        };
      }
      return r;
    });
    localStorage.setItem("staff_list_data", JSON.stringify(updatedRows));
    return true;
  } catch (e) {
    return false;
  }
};

export const servicesFor = (staffId: string): StaffService[] => {
  if (typeof window === "undefined") return [];
  const saved = localStorage.getItem("staff_list_data");
  if (!saved) return [];
  
  try {
    const rows = JSON.parse(saved);
    const t = rows.find((r: any) => r.id === staffId);
    if (!t || !t.fieldServices) return [];

    return t.fieldServices.map((s: any) => ({
      id: s.id,
      customer: s.customerName,
      product: s.serviceType,
      date: s.date,
      slot: s.assignedAt || "10:00 AM",
      type: s.serviceType || "Repair Call",
      duration: s.completedAt ? "1h 30m" : undefined,
      billing: {
        collected: s.cashCollected || 0,
        due: s.billingAmount && s.cashCollected ? s.billingAmount - s.cashCollected : 0,
        serviceCharge: 1500,
        sparesTotal: s.sparesInstalled ? s.sparesInstalled.reduce((acc: number, sp: any) => acc + sp.cost, 0) : 0,
        gst: 270,
        total: s.billingAmount || 1770,
        mode: "Cash Handover"
      },
      status: s.status,
      serial: "SR-9012-882",
      arrivedAt: s.reachedAt,
      startedAt: s.startedAt,
      completedAt: s.completedAt,
      travelKm: 8,
      phone: s.phone || "+91 99000 88776",
      address: s.location || "Koramangala, Bengaluru",
      workDone: s.sparesInstalled && s.sparesInstalled.length > 0 
        ? `Cleaned filter, replaced: ${s.sparesInstalled.map((p: any) => p.part).join(", ")}`
        : "General maintenance check, test run ok.",
      spares: s.sparesInstalled ? s.sparesInstalled.map((p: any) => ({ name: p.part, qty: 1, rate: p.cost })) : [],
      remarks: "CSAT review 5 star rating, client highly satisfied.",
      rating: 5
    }));
  } catch (e) {
    return [];
  }
};

export const allowanceHeads = [
  { head: "Traveling Allowance (TA)", monthly: 3300, note: "₹150/day flat rate for field agents" },
  { head: "Daily Allowance (DA)", monthly: 2200, note: "₹100/day flat rate for field agents" },
  { head: "Internet Reimbursement", monthly: 500, note: "Mobile and data allowance" },
  { head: "Medical Allowance", monthly: 1500, note: "Corporate medical insurance pool" }
];

export const attendanceLog: { date: string; in?: string; out?: string; hours?: string; location?: string; note?: string; status: string }[] = [
  { date: "2026-08-08", in: "09:00 AM", out: "06:05 PM", hours: "9h 5m", location: "Koramangala Block 4", status: "Present" },
  { date: "2026-08-07", in: "09:15 AM", out: "06:00 PM", hours: "8h 45m", location: "HSR Layout Sector 2", status: "Present" },
  { date: "2026-08-06", in: "08:50 AM", out: "05:45 PM", hours: "8h 55m", location: "Whitefield Road", status: "Present" },
  { date: "2026-08-05", in: "09:10 AM", out: "06:10 PM", hours: "9h 0m", location: "Electronic City Phase 1", status: "Present" },
  { date: "2026-08-04", in: "09:00 AM", out: "06:00 PM", hours: "9h 0m", location: "Bengaluru South HQ", status: "Present" }
];

export const collectionLog: CollectionRow[] = [
  { date: "2026-08-08", receipts: 1, mode: "Cash", collected: 4500, submitted: 4500, due: 0, status: "Settled" },
  { date: "2026-08-07", receipts: 1, mode: "Cash", collected: 8200, submitted: 0, due: 8200, status: "Unpaid" },
  { date: "2026-08-05", receipts: 1, mode: "Cash", collected: 2100, submitted: 2100, due: 0, status: "Settled" }
];

export const fieldTargets = [
  { metric: "Installation Target", target: 30, achieved: 12, unit: "jobs" },
  { metric: "AMC Maintenance", target: 15, achieved: 10, unit: "jobs" },
  { metric: "New Leads Referred", target: 10, achieved: 4, unit: "leads" }
];

export const officeTargets = [
  { metric: "Admin Checklists", target: 50, achieved: 42, unit: "tasks" },
  { metric: "Support Tickets Resolved", target: 100, achieved: 85, unit: "tickets" }
];

export const leaveBalance = [
  { type: "Sick", used: 2, total: 10 },
  { type: "Casual", used: 3, total: 12 },
  { type: "Earned", used: 1, total: 15 }
];

export const leaveLog = [
  { id: "LR-901", type: "Sick Leave", status: "Approved", from: "2026-07-15", to: "2026-07-16", days: 1, reason: "Dental checkup and recovery", appliedOn: "2026-07-14" },
  { id: "LR-902", type: "Casual Leave", status: "Approved", from: "2026-06-10", to: "2026-06-12", days: 2, reason: "Family gathering out of town", appliedOn: "2026-06-08" }
];

export const payrollLog: PayrollRow[] = [
  { id: "PAY-801", month: "July 2026", paidOn: "2026-08-01", gross: 25000, allowances: 5500, incentive: 1200, deductions: 1250, tds: 500, net: 29950, mode: "Bank Transfer", ref: "TXN-901288210", status: "Paid", type: "Salary" },
  { id: "PAY-802", month: "June 2026", paidOn: "2026-07-01", gross: 25000, allowances: 5500, incentive: 1500, deductions: 1250, tds: 500, net: 30250, mode: "Bank Transfer", ref: "TXN-901277321", status: "Paid", type: "Salary" },
  { id: "PAY-803", month: "May 2026", paidOn: "2026-06-01", gross: 25000, allowances: 5500, incentive: 800, deductions: 1250, tds: 500, net: 29550, mode: "Bank Transfer", ref: "TXN-901266432", status: "Paid", type: "Salary" }
];

export const staffTargetTrend = {
  default: [
    { m: "Mar", target: 20, achieved: 18 },
    { m: "Apr", target: 25, achieved: 22 },
    { m: "May", target: 25, achieved: 26 },
    { m: "Jun", target: 30, achieved: 28 },
    { m: "Jul", target: 30, achieved: 32 },
    { m: "Aug", target: 35, achieved: 15 }
  ]
};
