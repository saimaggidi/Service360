import type { UploadedDoc, StaffType } from "@/types/staff.types";

export type StaffRow = {
  id: string;
  name: string;
  designation: string;
  staffType?: StaffType;
  phone: string;
  email?: string;
  skills: string[];
  status: "Available" | "Working" | "On Duty" | "Break" | "On Leave";
  rating: number;
  sla: number;
  jobs: number;
  zone?: string;
  joinDate: string;
  experience?: number | string;
  documents: UploadedDoc[];
  emergencyPhone?: string;
  address?: string;
  notes?: string;
  baseSalary: number;
  taRate?: number;
  daRate?: number;
  shiftStart?: string;
  shiftEnd?: string;
  workingHours?: number;
  weekOffs?: number;
  installationTarget?: number;
  amcTarget?: number;
  newLeadsTarget?: number;
  salesTarget?: number;
  leaves?: { date: string; type: string; reason: string; status: string }[];
  payments?: { id: string; date: string; type: string; amount: number; mode: string; notes?: string }[];
  reportsTo?: string;
  bloodGroup?: string;
  salaryCtc?: number;
  salaryHra?: number;
  salaryConveyance?: number;
  salaryIncentive?: number;
  salaryPf?: number;
  bankAccount?: string;
  bankIfsc?: string;
  pan?: string;
  uan?: string;
};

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
  code?: string;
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
  shiftStartTime?: string | null;
  shiftEndTime?: string | null;
  joinedOn: string;
  joiningDateRaw?: number | null;
  reportsTo: string;
  bloodGroup: string;
  address: string;
  emergency: string;
  skills: string[];
  workingHours: string;
  dailyWorkingHours?: number | null;
  weekOff: string;
  monthlyWeekOffs?: number | null;
  experience?: string | number;
  experienceYears?: number | null;
  notes?: string;
  createdAt?: number | string | null;
  updatedAt?: number | string | null;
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

interface SeedStaffItem extends StaffRow {
  cashCollections?: Array<{
    id: string;
    customer: string;
    purpose: string;
    amount: number;
    status: "Submitted" | "Pending";
    date: string;
  }>;
  fieldServices?: Array<{
    id: string;
    customerName: string;
    phone: string;
    serviceType: string;
    status: "Completed" | "Assigned" | "Cancelled";
    date: string;
    location: string;
    billingAmount: number;
    assignedAt?: string;
    startedAt?: string;
    reachedAt?: string;
    completedAt?: string;
    uploadedImageUrl?: string;
    sparesInstalled?: { part: string; cost: number }[];
    cashCollected?: number;
    submissionDate?: string;
  }>;
  adminTasks?: Array<{
    id: string;
    title: string;
    status: "Completed" | "In Progress" | "Pending";
  }>;
  salesDeals?: Array<{
    id: string;
    client: string;
    value: number;
    date: string;
  }>;
}

export const initialStaffSeed: SeedStaffItem[] = [
  { 
    id: "S-01", 
    name: "Arjun Reddy",   
    designation: "Field Service Agent", 
    phone: "+91 98450 11122", 
    email: "arjun@synergy.com", 
    skills: ["RO Systems", "HVAC L2"],       
    status: "Working", 
    rating: 4.8, 
    sla: 96, 
    jobs: 42, 
    zone: "Bengaluru South", 
    joinDate: "2024-01-15", 
    baseSalary: 25000,
    taRate: 150,
    daRate: 100,
    shiftStart: "08:30",
    shiftEnd: "17:30",
    workingHours: 9,
    weekOffs: 4,
    installationTarget: 30,
    amcTarget: 15,
    newLeadsTarget: 10,
    cashCollections: [
      { id: "COL-801", customer: "Acme Corporate Office", purpose: "RO Maintenance", amount: 4500, status: "Submitted", date: "2026-08-08" },
      { id: "COL-802", customer: "Green Valley Apartments", purpose: "Solar Installation", amount: 8200, status: "Pending", date: "2026-08-07" },
      { id: "COL-803", customer: "Sunrise Residency", purpose: "AC Ducting repair", amount: 2100, status: "Submitted", date: "2026-08-05" },
    ],
    fieldServices: [
      {
        id: "SVC-901",
        customerName: "Acme Corporate Office",
        phone: "+91 91200 44455",
        serviceType: "RO Maintenance Filter Clean",
        status: "Completed",
        date: "2026-08-08",
        location: "Koramangala Block 4, Bengaluru",
        billingAmount: 4500,
        assignedAt: "09:00 AM",
        startedAt: "09:15 AM",
        reachedAt: "09:35 AM",
        completedAt: "10:50 AM",
        uploadedImageUrl: "/uploaded_media_1786120447430.img",
        sparesInstalled: [
          { part: "Carbon Prefilter", cost: 1200 },
          { part: "Sediment Cartridge", cost: 850 }
        ],
        cashCollected: 4500,
        submissionDate: "2026-08-08 05:00 PM"
      },
      {
        id: "SVC-902",
        customerName: "Green Valley Apartments",
        phone: "+91 99000 88776",
        serviceType: "Solar Panel Inspection",
        status: "Completed",
        date: "2026-08-07",
        location: "HSR Layout Sector 2, Bengaluru",
        billingAmount: 8200,
        assignedAt: "11:00 AM",
        startedAt: "11:20 AM",
        reachedAt: "11:45 AM",
        completedAt: "01:30 PM",
        uploadedImageUrl: "/ro_filter_before_service_1786122459933.png",
        sparesInstalled: [
          { part: "Solar Inverter Fuse", cost: 450 }
        ],
        cashCollected: 8200
      },
      {
        id: "SVC-903",
        customerName: "Sunrise Residency",
        phone: "+91 98440 22334",
        serviceType: "AC Ducting repair",
        status: "Completed",
        date: "2026-08-05",
        location: "Whitefield, Bengaluru",
        billingAmount: 2100,
        assignedAt: "02:00 PM",
        startedAt: "02:15 PM",
        reachedAt: "02:50 PM",
        completedAt: "04:10 PM",
        uploadedImageUrl: "/media__1786123671735.png",
        sparesInstalled: [],
        cashCollected: 2100,
        submissionDate: "2026-08-05 06:15 PM"
      }
    ],
    documents: [{ type: "Aadhaar Card", name: "aadhaar_arjun.pdf", size: "1.2 MB" }] 
  },
  { 
    id: "S-02", 
    name: "Sunil Kumar",   
    designation: "Field Service Agent", 
    phone: "+91 98450 33344", 
    email: "sunil@synergy.com", 
    skills: ["Solar", "Electrical"], 
    status: "Available", 
    rating: 4.6, 
    sla: 92, 
    jobs: 38, 
    zone: "Bengaluru North", 
    joinDate: "2024-02-10", 
    baseSalary: 23000,
    taRate: 150,
    daRate: 100,
    shiftStart: "08:30",
    shiftEnd: "17:30",
    workingHours: 9,
    weekOffs: 4,
    installationTarget: 25,
    amcTarget: 10,
    newLeadsTarget: 5,
    cashCollections: [
      { id: "COL-804", customer: "Royal Enclave", purpose: "Electrical Panel Fit", amount: 3500, status: "Submitted", date: "2026-08-08" },
      { id: "COL-805", customer: "Karan's Villa", purpose: "Solar Battery setup", amount: 5000, status: "Pending", date: "2026-08-06" }
    ],
    fieldServices: [
      {
        id: "SVC-906",
        customerName: "Royal Enclave",
        phone: "+91 97770 12345",
        serviceType: "Electrical Panel Fix",
        status: "Completed",
        date: "2026-08-08",
        location: "Hebbal, Bengaluru",
        billingAmount: 3500,
        assignedAt: "09:30 AM",
        startedAt: "09:50 AM",
        reachedAt: "10:15 AM",
        completedAt: "11:45 AM",
        uploadedImageUrl: "/media__1786125075908.png",
        sparesInstalled: [{ part: "25A MCB Switch", cost: 350 }],
        cashCollected: 3500,
        submissionDate: "2026-08-08 04:30 PM"
      }
    ],
    documents: [{ type: "Aadhaar Card", name: "aadhaar_sunil.pdf", size: "1.1 MB" }] 
  },
  { 
    id: "S-03", 
    name: "Fatima Sheikh", 
    designation: "Sales Manager",       
    phone: "+91 90080 55677", 
    email: "fatima@synergy.com", 
    skills: ["Sales & Marketing"],  
    status: "On Duty", 
    rating: 4.9, 
    sla: 100, 
    jobs: 35, 
    zone: "Hyderabad", 
    joinDate: "2023-11-01", 
    baseSalary: 40000,
    shiftStart: "09:00",
    shiftEnd: "18:00",
    workingHours: 9,
    weekOffs: 6,
    salesTarget: 500000,
    salesDeals: [
      { id: "DL-201", client: "Apollo Pharmacy AMC", value: 150000, date: "2026-08-06" },
      { id: "DL-202", client: "Aura Diagnostics Solar", value: 200000, date: "2026-08-03" },
      { id: "DL-203", client: "Ritz Premium CCTV Installation", value: 70000, date: "2027-07-28" }
    ],
    documents: [{ type: "PAN Card", name: "pan_fatima.pdf", size: "850 KB" }] 
  },
  { 
    id: "S-04", 
    name: "Rohit Verma",   
    designation: "Office Staff",        
    phone: "+91 98765 22233", 
    email: "rohit@synergy.com", 
    skills: ["Administration"], 
    status: "Break", 
    rating: 4.4, 
    sla: 88, 
    jobs: 31, 
    zone: "Chennai", 
    joinDate: "2024-03-01", 
    baseSalary: 22000,
    shiftStart: "09:00",
    shiftEnd: "18:00",
    workingHours: 9,
    weekOffs: 4,
    adminTasks: [
      { id: "TSK-01", title: "Spare Parts Inventory Audit", status: "Completed" },
      { id: "TSK-02", title: "Monthly Expense Invoices Filing", status: "In Progress" },
      { id: "TSK-03", title: "Support Ticket Escalations", status: "Completed" },
      { id: "TSK-04", title: "Office Supplies Purchase Roster", status: "Pending" }
    ],
    documents: [] 
  },
  { 
    id: "S-05", 
    name: "Deepa Iyer",    
    designation: "Field Service Agent", 
    phone: "+91 90080 88899", 
    email: "deepa@synergy.com", 
    skills: ["RO Systems"],       
    status: "Available", 
    rating: 4.7, 
    sla: 94, 
    jobs: 28, 
    zone: "Kochi", 
    joinDate: "2024-01-20", 
    baseSalary: 24000,
    taRate: 150,
    daRate: 100,
    shiftStart: "08:30",
    shiftEnd: "17:30",
    workingHours: 9,
    weekOffs: 4,
    installationTarget: 20,
    amcTarget: 12,
    newLeadsTarget: 8,
    cashCollections: [
      { id: "COL-806", customer: "Lulu Mall Center", purpose: "Water Filter Replacement", amount: 6200, status: "Submitted", date: "2026-08-07" }
    ],
    fieldServices: [
      {
        id: "SVC-907",
        customerName: "Lulu Mall Center",
        phone: "+91 98980 99001",
        serviceType: "Water Filter Replace",
        status: "Completed",
        date: "2026-08-07",
        location: "Kochi Marine Drive, Kochi",
        billingAmount: 6200,
        assignedAt: "10:00 AM",
        startedAt: "10:20 AM",
        reachedAt: "10:45 AM",
        completedAt: "12:15 PM",
        uploadedImageUrl: "/modern_gst_invoice_preview_1786186027617.png",
        sparesInstalled: [{ part: "RO Membrane L3", cost: 2500 }],
        cashCollected: 6200,
        submissionDate: "2026-08-07 05:40 PM"
      }
    ],
    documents: [{ type: "Aadhaar Card", name: "aadhaar_deepa.pdf", size: "1.4 MB" }] 
  },
  { 
    id: "S-06", 
    name: "Karan Malhotra",
    designation: "Office Staff",        
    phone: "+91 98765 66655", 
    email: "karan@synergy.com", 
    skills: ["Administration", "Logistics"],
    status: "On Leave", 
    rating: 4.5, 
    sla: 90, 
    jobs: 25, 
    zone: "Pune", 
    joinDate: "2023-09-15", 
    baseSalary: 22000,
    shiftStart: "09:00",
    shiftEnd: "18:00",
    workingHours: 9,
    weekOffs: 4,
    adminTasks: [
      { id: "TSK-05", title: "Field Agent Travel Allowance Logs Reconciliation", status: "Completed" },
      { id: "TSK-06", title: "Customer AMC Reminders Outbound Queue", status: "In Progress" }
    ],
    documents: [{ type: "Aadhaar Card", name: "aadhaar_karan.pdf", size: "1.2 MB" }] 
  }
];

export const getSavedStaffList = (): SeedStaffItem[] => {
  if (typeof window === "undefined") return [];
  let saved = localStorage.getItem("staff_list_data");
  if (!saved) {
    localStorage.setItem("staff_list_data", JSON.stringify(initialStaffSeed));
    saved = JSON.stringify(initialStaffSeed);
  }
  try {
    return JSON.parse(saved) as SeedStaffItem[];
  } catch {
    return initialStaffSeed;
  }
};

export const findStaff = (staffId: string): StaffMember | null => {
  if (typeof window === "undefined") return null;
  const rows = getSavedStaffList();
  try {
    const t = rows.find((r) => r.id === staffId);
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
      email: t.email || "",
      branch: (t.zone && t.zone.includes("Hyderabad")) ? "HYD Branch" : ((t.zone && t.zone.includes("Chennai")) ? "CHN Branch" : "BLR-HQ Bengaluru"),
      zone: t.zone || "Bengaluru South",
      shift: t.shiftStart && t.shiftEnd ? `${t.shiftStart} – ${t.shiftEnd}` : "09:00 AM – 06:00 PM",
      joinedOn: t.joinDate || "2024-01-15",
      reportsTo: t.reportsTo || (isField ? "Rahul Menon (Branch Manager)" : "Executive Board"),
      bloodGroup: t.bloodGroup || "O+ (Verified)",
      address: t.address || "Indiranagar, Bengaluru",
      emergency: t.emergencyPhone || "+91 99000 12345",
      skills: t.skills || [],
      workingHours: t.workingHours ? `${t.workingHours}h / day` : "9h / day",
      weekOff: t.weekOffs ? `${t.weekOffs} days / month` : "4 days / month",
      experience: t.experience,
      notes: t.notes,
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
      documents: (t.documents || []).map((doc) => ({
        name: doc.name,
        type: doc.type,
        number: "4882-9012-3344",
        uploadedOn: "2024-02-15",
        status: "Verified"
      }))
    };
  } catch {
    return null;
  }
};

export const saveStaff = (staff: StaffMember): boolean => {
  if (typeof window === "undefined") return false;
  const rows = getSavedStaffList();
  
  try {
    const updatedRows = rows.map((r) => {
      if (r.id === staff.id) {
        return {
          ...r,
          name: staff.name,
          phone: staff.phone,
          email: staff.email,
          designation: staff.designation,
          staffType: staff.type === "field" ? "Field Agent" : "Office / Sales Staff",
          status: (staff.status === "On Leave" ? "On Leave" : (r.status === "On Leave" ? "Available" : r.status)) as StaffRow["status"],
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
  } catch {
    return false;
  }
};

export const servicesFor = (staffId: string): StaffService[] => {
  if (typeof window === "undefined") return [];
  const rows = getSavedStaffList();
  
  try {
    const t = rows.find((r) => r.id === staffId);
    const servicesSource = (t && t.fieldServices && t.fieldServices.length > 0)
      ? t.fieldServices
      : (initialStaffSeed[0]?.fieldServices || []);

    return servicesSource.map((s) => ({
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
        sparesTotal: s.sparesInstalled ? s.sparesInstalled.reduce((acc, sp) => acc + sp.cost, 0) : 0,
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
        ? `Cleaned filter, replaced: ${s.sparesInstalled.map((p) => p.part).join(", ")}`
        : "General maintenance check, test run ok.",
      spares: s.sparesInstalled ? s.sparesInstalled.map((p) => ({ name: p.part, qty: 1, rate: p.cost })) : [],
      remarks: "CSAT review 5 star rating, client highly satisfied.",
      rating: 5
    }));
  } catch {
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
