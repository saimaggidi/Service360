export interface ErpPillar {
  id: string;
  title: string;
  badge: string;
  description: string;
  highlights: string[];
  accent: string;
}

export interface IndustrySolution {
  id: string;
  name: string;
  tagline: string;
  description: string;
  workflows: string[];
}

export interface WorkflowStep {
  step: string;
  title: string;
  detail: string;
}

export interface ModuleGroup {
  id: string;
  label: string;
  summary: string;
  modules: Array<{
    name: string;
    route: string;
    description: string;
  }>;
}

export const ERP_PILLARS: ErpPillar[] = [
  {
    id: "crm",
    title: "Sales & CRM Pipeline",
    badge: "Lead to Order",
    description:
      "Capture enquiries via public lead forms or bulk upload, track follow-ups, generate quotations, and convert leads into customer accounts and sales orders.",
    highlights: ["Public Lead Form & Bulk Upload", "Quotations & Discount Controls", "Referrals & Commissions"],
    accent: "from-sky-500/20 to-blue-600/10 text-sky-400",
  },
  {
    id: "service",
    title: "Service Dispatch & Field Ops",
    badge: "Field Execution",
    description:
      "Schedule installations, repairs, and preventive visits. Assign technicians with calendar views, route planning, and structured service closure.",
    highlights: ["Service Work Queue & Calendar", "Route Planning & Assigned Calls", "Service Closure Checklists"],
    accent: "from-emerald-500/20 to-teal-600/10 text-emerald-400",
  },
  {
    id: "inventory",
    title: "Inventory & Spare Parts",
    badge: "Stock Governance",
    description:
      "Manage products, spare parts, stock adjustments, purchase orders, suppliers, and technician trunk stock transfers in real time.",
    highlights: ["Product & Spare Catalog", "Staff Trunk Stock Transfers", "Low-Stock & Reorder Alerts"],
    accent: "from-indigo-500/20 to-blue-600/10 text-indigo-400",
  },
  {
    id: "contracts",
    title: "AMC, Warranty & Complaints",
    badge: "Recurring Care",
    description:
      "Track product and spare-part warranties, automate AMC contract renewals and scheduled visits, and manage customer complaints end-to-end.",
    highlights: ["AMC Contracts & Visit Schedules", "Warranty Coverage Checks", "Complaint Ticketing & Resolution"],
    accent: "from-amber-500/20 to-orange-600/10 text-amber-400",
  },
  {
    id: "finance",
    title: "Billing, Payments & GST",
    badge: "Ledger Integrity",
    description:
      "Issue GST tax invoices, credit notes, and refunds. Track due payments, EMI schedules, Cash + UPI technician handovers, and GST filing bundles.",
    highlights: ["GST Invoices & PDF Share Links", "Cash + UPI Handover Sync", "Due Payments & EMI Tracking"],
    accent: "from-violet-500/20 to-purple-600/10 text-violet-400",
  },
  {
    id: "rbac",
    title: "Multi-Tenant Security & RBAC",
    badge: "44 Permissions",
    description:
      "Isolate organization data cleanly with 6 permanent default security roles, custom role creation, and micro-level route and API enforcement.",
    highlights: ["6 Permanent + Custom Roles", "44 Micro-Level Permissions", "Full Audit Trail & 30-Day Policy"],
    accent: "from-rose-500/20 to-pink-600/10 text-rose-400",
  },
];

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    step: "01",
    title: "Lead Capture",
    detail: "Capture enquiries from walk-ins, referrals, bulk imports, or your public lead form.",
  },
  {
    step: "02",
    title: "Quotation & Sale",
    detail: "Prepare itemized quotations, apply approved discounts, and confirm sales orders.",
  },
  {
    step: "03",
    title: "Installation & Warranty",
    detail: "Dispatch field technicians, consume serialized/tracked spares, and activate warranty.",
  },
  {
    step: "04",
    title: "AMC & Service Visits",
    detail: "Schedule preventive AMC visits, resolve complaints, and track service parts.",
  },
  {
    step: "05",
    title: "GST Billing & Reconciliation",
    detail: "Generate GST invoices, share PDF links, reconcile Cash + UPI handovers, and export GST reports.",
  },
];

export const TARGET_INDUSTRIES: IndustrySolution[] = [
  {
    id: "water-purifiers",
    name: "Water Purifiers & RO Dealerships",
    tagline: "Installations, filter spares & AMC renewals",
    description:
      "Manage domestic and commercial RO installations, filter/membrane replacement schedules, AMC renewal alerts, and technician cash-handover settlements.",
    workflows: [
      "Scheduled membrane & filter replacement tracking",
      "Automated AMC visit calendars & expiry alerts",
      "Technician trunk stock & Cash + UPI closure",
    ],
  },
  {
    id: "solar",
    name: "Solar & Renewable Energy",
    tagline: "Quotations, kit sales & site commissioning",
    description:
      "Handle multi-item solar panel and inverter quotations, convert site leads to orders, schedule installation teams, and track long-term equipment warranties.",
    workflows: [
      "Multi-line-item quotations & GST billing",
      "Installation dispatch & site follow-up logs",
      "Long-term product & component warranty tracking",
    ],
  },
  {
    id: "hvac",
    name: "HVAC & Air Conditioning",
    tagline: "Seasonal service calls & spare inventory",
    description:
      "Coordinate split and commercial AC installations, seasonal preventive maintenance visits, complaint escalations, and warehouse spare-part stock.",
    workflows: [
      "Calendar & route planning for field technicians",
      "Warranty & AMC waiver calculations on service closure",
      "Purchase orders & supplier stock replenishment",
    ],
  },
  {
    id: "cctv",
    name: "CCTV & Security Surveillance",
    tagline: "Hardware catalog, dispatches & SLAs",
    description:
      "Track cameras, DVRs, cabling, and accessories across stores, dispatch installation engineers, and resolve post-sales support complaints with audit logs.",
    workflows: [
      "SKU & barcode-labeled hardware inventory",
      "Customer asset registry per installation site",
      "Complaint ticketing & resolution tracking",
    ],
  },
  {
    id: "medical",
    name: "Medical & Diagnostic Equipment",
    tagline: "High-precision assets & preventive care",
    description:
      "Maintain strict service histories for medical equipment, enforce role-based access across teams, and document every service visit and part replacement.",
    workflows: [
      "Complete service & master audit trail logs",
      "AMC contract & preventive visit scheduling",
      "Role-restricted access across clinical & finance teams",
    ],
  },
  {
    id: "power-backup",
    name: "UPS, Power Backup & Multi-Branch Ops",
    tagline: "Multi-branch governance & GST ledger",
    description:
      "Run multi-branch equipment sales and service operations from one workspace with role-based permissions, credit notes, due tracking, and GST reports.",
    workflows: [
      "6 permanent security roles + custom RBAC",
      "Due payments, EMI schedules & credit notes",
      "Organization-wide GST filing bundles & summaries",
    ],
  },
];

export const MODULE_GROUPS: ModuleGroup[] = [
  {
    id: "overview",
    label: "Overview",
    summary: "Real-time operational visibility across sales, service, stock, and collections.",
    modules: [
      {
        name: "Executive Dashboard",
        route: "/",
        description: "Live KPIs, sales pipeline, top staff attainment, today's service calls, and action alerts.",
      },
      {
        name: "Business Summary",
        route: "/summary",
        description: "High-level operational and financial overview across time windows.",
      },
    ],
  },
  {
    id: "crm",
    label: "Sales & CRM",
    summary: "Structured customer acquisition from initial lead to confirmed sales order.",
    modules: [
      {
        name: "Leads & Public Lead Form",
        route: "/leads",
        description: "Lead funnel, bulk upload validation, source attribution, and public enquiry capture.",
      },
      {
        name: "Follow-ups",
        route: "/follow-ups",
        description: "Scheduled call-backs, lead follow-up logs, and missed follow-up tracking.",
      },
      {
        name: "Customers & Guest Profiles",
        route: "/customers",
        description: "Customer directory, installed products, warranties, billing history, and guest lookups.",
      },
      {
        name: "Quotations & Sales Orders",
        route: "/quotations",
        description: "GST-ready quotations, discount approvals, and sales order fulfillment.",
      },
      {
        name: "Referrals & Commissions",
        route: "/referrals",
        description: "Referral partner attribution, commission calculation, and payout tracking.",
      },
    ],
  },
  {
    id: "operations",
    label: "Operations",
    summary: "End-to-end field service execution, scheduling, and spare-parts control.",
    modules: [
      {
        name: "Inventory & Catalog",
        route: "/inventory",
        description: "Products, spare parts, stock adjustments, barcode labels, and reorder alerts.",
      },
      {
        name: "Service Calls & Work Queue",
        route: "/services",
        description: "Installation, maintenance, and repair tickets with two-phase inventory validation.",
      },
      {
        name: "Calendar & Route Planning",
        route: "/calendar",
        description: "Technician dispatch scheduling, time slots, and route coordination.",
      },
      {
        name: "Service Parts Tracker",
        route: "/service-parts-tracker",
        description: "Track spare parts issued to technicians and consumed during service closures.",
      },
    ],
  },
  {
    id: "contracts",
    label: "Contracts",
    summary: "Post-sales recurring service commitments and SLA governance.",
    modules: [
      {
        name: "AMC Contracts",
        route: "/amc",
        description: "Annual Maintenance Contracts, scheduled preventive visits, and renewal alerts.",
      },
      {
        name: "Warranty Coverage",
        route: "/warranty",
        description: "Product and spare-part warranty periods with automatic coverage checks at closure.",
      },
      {
        name: "Complaints",
        route: "/complaints",
        description: "Customer complaint intake, technician assignment, and resolution workflow.",
      },
    ],
  },
  {
    id: "finance",
    label: "Finance",
    summary: "Accurate GST billing, payment reconciliation, and procurement.",
    modules: [
      {
        name: "Billing & PDF Share Links",
        route: "/billing",
        description: "A4 & 58mm POS tax invoices, instant PDF generation, and secure public share tokens.",
      },
      {
        name: "Credit Notes & Sales Returns",
        route: "/credit-notes",
        description: "Itemized or direct credit notes, invoice conversions, and customer refunds.",
      },
      {
        name: "Payments, Dues & EMI",
        route: "/payments",
        description: "FIFO payment allocations, Cash + UPI handover verification, and EMI schedules.",
      },
      {
        name: "Expenses, Purchase & Suppliers",
        route: "/purchase",
        description: "Staff expense claims, supplier directory, purchase orders, and request orders.",
      },
    ],
  },
  {
    id: "admin",
    label: "Administration",
    summary: "Enterprise governance, staff management, and micro-level RBAC.",
    modules: [
      {
        name: "Staff Roster & Performance",
        route: "/staff-list",
        description: "Field agents and office/sales staff, attendance, leaves, and monthly targets.",
      },
      {
        name: "Users & Security Roles (RBAC)",
        route: "/users",
        description: "6 permanent security roles, custom roles, 44 permissions, and WhatsApp credential sharing.",
      },
      {
        name: "Masters, Reports & Audit Trail",
        route: "/reports",
        description: "Configurable master lookups, GST filing bundles, audit logs, and invoice branding.",
      },
    ],
  },
];
