import { useSearch, useNavigate } from "@tanstack/react-router";
import React, { useMemo, useState, useEffect, useCallback, ChangeEvent, isValidElement, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge, Field } from "@/components/data-primitives";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useMasters, useAllMasterCounts } from "../hooks/useMasters";
import { useMasterOptions } from "../hooks/useMasterOptions";
import { mastersService, type MasterRow } from "../services/masters.service";
import type { MasterAuditRecord } from "@/types/masters.types";
import { getActiveUser } from "@/lib/permissions";
import { usersService } from "@/features/users/services/users.service";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import {
  MapPin, UserCog, Users, Tag, Tags, Filter as FilterIcon,
  PhoneCall, MessageSquare, AlertOctagon, XCircle, Package, Layers, Ruler,
  Wrench, MessageSquareWarning, Activity, HardHat, Truck, ShieldCheck, BadgeCheck, Umbrella,
  Warehouse, RefreshCcw, FileText, TrendingUp, Percent, Receipt,
  Wallet, PiggyBank, Mail, Send, FileCode2, Hash,
  Search, Plus, Download, Pencil, Trash2, History, ChevronRight, ChevronLeft, Palette,
  LayoutGrid, List, Eye, Copy, Upload, ImagePlus, X, Info, Star, ArrowLeft, Check,
  Barcode, Printer, Loader2, RefreshCw, Globe, Database, ChevronsUpDown,
  ExternalLink, Sparkles, CheckCircle2,
  type LucideIcon,
} from "lucide-react";



/* ---------------- Types & data ---------------- */

type MasterKind =
  | "generic" | "product" | "productCategory" | "sparePart"
  | "tax" | "discount" | "paymentMode" | "warehouse" | "amcPlan" | "template" | "supplier" | "warranty" | "serviceType" | "designation" | "customerCategory" | "customerType" | "customerTag" | "leadSource" | "leadStatus" | "brand" | "uom" | "employeeRole" | "skill" | "warrantyType" | "stockAdjustmentReason" | "expenseCategory" | "color" | "barcode";

type MasterDef = {
  key: string;
  name: string;
  description: string;
  icon: LucideIcon;
  kind: MasterKind;
  rows: MasterRow[];
};

type MasterGroup = { label: string; items: MasterDef[] };

const d = (m: number, day: number) => `2026-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

function mk(
  prefix: string,
  entries: Array<[string, string, string?, boolean?, Record<string, any>?]>,
): MasterRow[] {
  return entries.map(([name, description, color, isDefault, meta], i) => ({
    id: `${prefix}-${i + 1}`,
    code: `${prefix}${String(i + 1).padStart(3, "0")}`,
    name,
    description: description || "—",
    order: (i + 1) * 10,
    color,
    isDefault,
    status: i === entries.length - 1 && entries.length > 4 ? "Inactive" : "Active",
    createdAt: d(1, ((i * 3) % 27) + 1),
    updatedAt: d(3, ((i * 5) % 27) + 1),
    meta,
  }));
}

const groups: MasterGroup[] = [
  {
    label: "General", items: [
      {
        key: "location", name: "Zone & Main Area Master", description: "Configured service zones and main area territories", icon: MapPin, kind: "generic", rows: mk("LOC", [
          ["North Zone", "Delhi NCR + Punjab + Haryana", "#3B82F6", false, { mainAreas: ["Delhi NCR", "Punjab", "Haryana"] }],
          ["South Zone", "KA + TN + KL + AP + TG", "#10B981", true, { mainAreas: ["KA", "TN", "KL", "AP", "TG"] }],
          ["West Zone", "MH + GJ + GA", "#F59E0B", false, { mainAreas: ["MH", "GJ", "GA"] }],
          ["East Zone", "WB + OD + Northeast", "#EC4899", false, { mainAreas: ["WB", "OD", "Northeast"] }],
        ])
      },
      {
        key: "role", name: "Employee Role Master", description: "Functional roles used for RBAC", icon: UserCog, kind: "employeeRole", rows: mk("ROL", [
          ["Administrator", "Full system access", "#EF4444"],
          ["Branch Manager", "Manages one branch end-to-end", "#3B82F6"],
          ["Sales Executive", "Leads, quotations, orders", "#10B981"],
          ["Service Technician", "Assigned service calls only", "#F59E0B"],
          ["Accounts", "Invoicing, payments, GST", "#8B5CF6"],
        ])
      },
      {
        key: "color-master", name: "Color Master", description: "Standard product and spare colors", icon: Palette, kind: "color", rows: mk("CLR", [
          ["White", "Standard clean white", "#FFFFFF", true],
          ["Black", "Matte black finish", "#000000"],
          ["Silver", "Brushed metallic silver", "#C0C0C0"],
          ["Blue", "Royal blue tone", "#0000FF"],
          ["Red", "Signal red tone", "#FF0000"],
        ])
      },
    ]
  },
  {
    label: "Customer", items: [
      {
        key: "cust-cat", name: "Customer Category Master", description: "Segmentation used across CRM & billing", icon: Tag, kind: "customerCategory", rows: mk("CCT", [
          ["Residential", "Home customers", "#3B82F6", true],
          ["Commercial", "Shops, offices, SMB", "#10B981"],
          ["Industrial", "Factories, plants", "#F59E0B"],
          ["Government", "Public sector & PSU", "#EC4899"],
        ])
      },
      {
        key: "cust-type", name: "Customer Type Master", description: "Individual, dealer, distributor…", icon: Users, kind: "customerType", rows: mk("CTP", [
          ["Individual", "B2C walk-in customer", "#3B82F6", true],
          ["Business", "B2B / GST-registered", "#10B981"],
          ["Dealer", "Reseller channel", "#F59E0B"],
          ["Distributor", "Regional distributor", "#8B5CF6"],
        ])
      },
      {
        key: "cust-tag", name: "Customer Tag Master", description: "Free-form tags for filtering", icon: Tags, kind: "customerTag", rows: mk("TAG", [
          ["VIP", "High-value / priority", "#EF4444"],
          ["Repeat Buyer", "3+ orders in 12 months", "#10B981"],
          ["At Risk", "Payment or churn concern", "#F59E0B"],
          ["New Lead", "Onboarded < 30 days", "#3B82F6"],
        ])
      },
    ]
  },
  {
    label: "Lead", items: [
      {
        key: "lead-src", name: "Lead Source Master", description: "Where the lead came from", icon: FilterIcon, kind: "leadSource", rows: mk("SRC", [
          ["Website", "Inbound web form", "#3B82F6", true],
          ["Referral", "Existing customer referral", "#10B981"],
          ["Google Ads", "Paid search", "#F59E0B"],
          ["Walk-in", "Store walk-in", "#8B5CF6"],
          ["Cold Call", "Outbound cold outreach", "#64748B"],
        ])
      },
      {
        key: "lead-status", name: "Lead Status Master", description: "Kanban stages for pipeline", icon: Activity, kind: "leadStatus", rows: mk("LST", [
          ["New", "Newly captured", "#3B82F6", true],
          ["Contacted", "First contact made", "#8B5CF6"],
          ["Qualified", "Meets ICP", "#10B981"],
          ["Proposal", "Quotation shared", "#F59E0B"],
          ["Won", "Converted to customer", "#22C55E"],
          ["Lost", "Closed lost", "#EF4444"],
        ])
      },
      {
        key: "fu-type", name: "Follow-up Type Master", description: "How the follow-up was done", icon: PhoneCall, kind: "generic", rows: mk("FUT", [
          ["Call", "Phone call", "#3B82F6", true],
          ["Email", "Email follow-up", "#8B5CF6"],
          ["Meeting", "In-person meeting", "#F59E0B"],
          ["WhatsApp", "WA chat", "#10B981"],
        ])
      },
      {
        key: "fu-result", name: "Follow-up Result Master", description: "Outcome of a follow-up", icon: MessageSquare, kind: "generic", rows: mk("FUR", [
          ["Interested", "Positive response", "#10B981"],
          ["Not Interested", "Not a fit", "#EF4444"],
          ["Call Back Later", "Reschedule", "#F59E0B"],
          ["No Response", "Unreachable", "#64748B"],
        ])
      },
      {
        key: "priority", name: "Priority Master", description: "Priority levels used everywhere", icon: AlertOctagon, kind: "generic", rows: mk("PRI", [
          ["Low", "SLA relaxed", "#64748B"],
          ["Medium", "Standard SLA", "#3B82F6", true],
          ["High", "Fast-track", "#F59E0B"],
          ["Critical", "P0 — immediate", "#EF4444"],
        ])
      },
      {
        key: "lost", name: "Lost Reason Master", description: "Why a lead was lost", icon: XCircle, kind: "generic", rows: mk("LSR", [
          ["Price", "Too expensive"],
          ["Competitor", "Chose competitor"],
          ["Timing", "Not the right time"],
          ["No Budget", "Budget constraints"],
          ["No Need", "Requirement dropped"],
        ])
      },
      {
        key: "lead-form",
        name: "Lead Form Master",
        description: "Configure whether all products or only selected products are displayed on the public quote request form",
        icon: Sparkles,
        kind: "generic",
        rows: mk("LFM", [
          ["Aqua Peral Copper RO+CAA", "Advanced active copper charger with alkaline pH balancing booster", "#3B82F6", true, { mrp: 18500, enabled: true, badge: "Best Seller" }],
          ["Aqua Grand+ RO UV UF", "Double purification technology with active mineral retention control", "#10B981", true, { mrp: 16000, enabled: true, badge: "Popular" }],
          ["Aqua Bliss RO+UV", "Compact wall-mount design optimal for low TDS input sources", "#F59E0B", true, { mrp: 14500, enabled: true, badge: "Eco-friendly" }],
          ["Aqua Active Copper RO+UV", "Triple active copper charging nodes for enriched mineral health", "#8B5CF6", true, { mrp: 17500, enabled: true, badge: "New" }],
          ["Aqua Fresh EP RO+UV", "High-capacity purification membrane for large family volumes", "#EC4899", true, { mrp: 15500, enabled: true, badge: "Heavy Duty" }],
        ]),
      },
    ]
  },
  {
    label: "Product", items: [
      {
        key: "brand", name: "Brand Master", description: "OEM brands stocked and serviced", icon: BadgeCheck, kind: "brand", rows: mk("BRD", [
          ["Kent", "Water purifiers", "#EF4444", true],
          ["Livpure", "Water purifiers", "#3B82F6"],
          ["Aquaguard", "Water purifiers", "#10B981"],
          ["Daikin", "HVAC / AC", "#F59E0B"],
          ["Hikvision", "CCTV / surveillance", "#EC4899"],
        ])
      },
      {
        key: "prod-cat", name: "Product Category Master", description: "Category tree for catalog", icon: Layers, kind: "productCategory", rows: mk("PCT", [
          ["Water Purifier", "RO / UV / UF", "#3B82F6", true, { parent: "—", hsn: "8421", taxSlab: "18%", warrantyMonths: 12 }],
          ["Solar", "Panels & inverters", "#F59E0B", false, { parent: "—", hsn: "8541", taxSlab: "12%", warrantyMonths: 60 }],
          ["HVAC", "AC & ventilation", "#10B981", false, { parent: "—", hsn: "8415", taxSlab: "28%", warrantyMonths: 12 }],
          ["CCTV", "Cameras & DVR/NVR", "#8B5CF6", false, { parent: "—", hsn: "8525", taxSlab: "18%", warrantyMonths: 24 }],
        ])
      },
      {
        key: "product", name: "Product Master", description: "Master SKUs sold and serviced", icon: Package, kind: "product", rows: mk("PRD", [
          ["AquaPure X7", "RO+UV 8L purifier", "#3B82F6", true, {
            brand: "Kent", category: "Water Purifier", sku: "AP-X7-8L",
            mrp: 22500, sell: 18500, cost: 12200, tax: "GST 18%", uom: "PCS",
            hsn: "8421", warrantyMonths: 12, stock: 42, reorder: 10,
            specs: [["Capacity", "8 L"], ["Purification", "RO+UV+UF"], ["Power", "60 W"]],
            referralRewardType: "Fixed Amount", referralRewardValue: 500,
            barcodeOption: "auto", barcode: "BC098371928371",
          }],
          ["SolarMax 3kW", "3 kW rooftop kit", "#F59E0B", false, {
            brand: "Luminous", category: "Solar", sku: "SM-3K",
            mrp: 218000, sell: 189000, cost: 142000, tax: "GST 12%", uom: "SET",
            hsn: "8541", warrantyMonths: 60, stock: 8, reorder: 3,
            specs: [["Peak", "3 kW"], ["Panels", "8 × 375W"], ["Inverter", "Grid-tie"]],
            referralRewardType: "Percentage", referralRewardValue: 5,
            barcodeOption: "auto", barcode: "BC082739281729",
          }],
          ["ChillPro 1.5T Inverter", "1.5-ton inverter split AC", "#10B981", false, {
            brand: "Daikin", category: "HVAC", sku: "CP-1.5T-INV",
            mrp: 52000, sell: 44900, cost: 33200, tax: "GST 28%", uom: "PCS",
            hsn: "8415", warrantyMonths: 12, stock: 24, reorder: 6,
            specs: [["Tonnage", "1.5 T"], ["Star", "5★"], ["Refrigerant", "R32"]],
            referralRewardType: "Fixed Amount", referralRewardValue: 1200,
            barcodeOption: "auto", barcode: "BC091283749817",
          }],
          ["SecureCam Dome 4MP", "4MP indoor dome", "#8B5CF6", false, {
            brand: "Hikvision", category: "CCTV", sku: "SCD-4MP",
            mrp: 5600, sell: 4200, cost: 2600, tax: "GST 18%", uom: "PCS",
            hsn: "8525", warrantyMonths: 24, stock: 156, reorder: 30,
            specs: [["Resolution", "4 MP"], ["Lens", "2.8 mm"], ["IR", "30 m"]],
            referralRewardType: "Percentage", referralRewardValue: 10,
            barcodeOption: "auto", barcode: "BC072635481928",
          }],
        ])
      },
      {
        key: "spare", name: "Spare Parts Master", description: "Consumables and spares", icon: Wrench, kind: "sparePart", rows: mk("SPR", [
          ["RO Membrane 75GPD", "Water — replaceable", "#3B82F6", false, {
            parentProduct: "AquaPure X7", sku: "SPR-ROM-75", price: 850, cost: 520, stock: 320, uom: "PCS", tax: "GST 18%", hsn: "8421",
            barcodeOption: "auto", barcode: "BC019283746528",
          }],
          ["Sediment Filter", "Pre-filter", "#10B981", false, {
            parentProduct: "AquaPure X7", sku: "SPR-SED", price: 220, cost: 140, stock: 480, uom: "PCS", tax: "GST 18%", hsn: "8421",
            barcodeOption: "auto", barcode: "BC028374619283",
          }],
          ["Compressor 1.5T", "HVAC critical spare", "#F59E0B", false, {
            parentProduct: "ChillPro 1.5T", sku: "SPR-CMP-15T", price: 14500, cost: 9800, stock: 18, uom: "PCS", tax: "GST 28%", hsn: "8415",
            barcodeOption: "auto", barcode: "BC039485726192",
          }],
          ["Battery 12V 7Ah", "CCTV backup", "#8B5CF6", false, {
            parentProduct: "SecureCam", sku: "SPR-BAT-12V", price: 1200, cost: 780, stock: 92, uom: "PCS", tax: "GST 18%", hsn: "8507",
            barcodeOption: "auto", barcode: "BC048572619283",
          }],
        ])
      },
      {
        key: "uom", name: "Unit of Measure Master", description: "Units used in inventory and pricing", icon: Ruler, kind: "uom", rows: mk("UOM", [
          ["PCS", "Pieces", "#3B82F6", true],
          ["BOX", "Box"],
          ["KG", "Kilogram"],
          ["LTR", "Litre"],
          ["MTR", "Metre"],
        ])
      },
    ]
  },
  {
    label: "Service", items: [
      {
        key: "svc-type", name: "Service Type Master", description: "Installation, AMC, breakdown…", icon: Wrench, kind: "serviceType", rows: mk("SVT", [
          ["Installation", "New unit installation", "#3B82F6", true, { price: 800 }],
          ["Preventive Maintenance", "Scheduled visit", "#10B981", false, { price: 400 }],
          ["Breakdown", "Reactive repair", "#EF4444", false, { price: 600 }],
          ["AMC Visit", "Under contract", "#F59E0B", false, { price: 0 }],
          ["Warranty", "Under warranty", "#8B5CF6", false, { price: 0 }],
        ])
      },
      {
        key: "comp-type", name: "Complaint Type Master", description: "Standard complaint categories", icon: MessageSquareWarning, kind: "generic", rows: mk("CPT", [
          ["No Water Flow", "RO / plumbing"],
          ["Leakage", "Any product"],
          ["Not Cooling", "HVAC / refrigeration"],
          ["Camera Offline", "CCTV"],
          ["Noise", "Motor / compressor"],
        ])
      },
      {
        key: "svc-status", name: "Service Status Master", description: "Ticket lifecycle stages", icon: Activity, kind: "generic", rows: mk("SST", [
          ["Open", "Newly created", "#3B82F6", true],
          ["Assigned", "Technician assigned", "#8B5CF6"],
          ["In Progress", "Work started", "#F59E0B"],
          ["On Hold", "Awaiting parts", "#EAB308"],
          ["Resolved", "Marked resolved", "#10B981"],
          ["Closed", "Customer signed off", "#22C55E"],
        ])
      },
      {
        key: "skill", name: "Technician Skill Master", description: "Skills used for auto-assign", icon: HardHat, kind: "skill", rows: mk("SKL", [
          ["RO Certified", "Water purifier trained"],
          ["HVAC L2", "Split & VRF"],
          ["Solar Installer", "Rooftop kits"],
          ["CCTV Networking", "IP + NVR config"],
        ])
      },
      {
        key: "visit-type", name: "Visit Type Master", description: "How the visit is fulfilled", icon: Truck, kind: "generic", rows: mk("VST", [
          ["On-site", "Technician visits", "#3B82F6", true],
          ["Remote", "Phone/video support", "#10B981"],
          ["Pickup", "Unit collected", "#F59E0B"],
        ])
      },
    ]
  },
  {
    label: "AMC & Warranty", items: [
      {
        key: "amc", name: "AMC Plan Master", description: "Annual maintenance contract plans", icon: ShieldCheck, kind: "amcPlan", rows: mk("AMC", [
          ["Silver — 2 Visits/yr", "Labor only", "#94A3B8", false, { visits: 2, price: 2400, coverage: "Labor", validityMonths: 12 }],
          ["Gold — 4 Visits/yr", "Labor + minor parts", "#F59E0B", true, { visits: 4, price: 4800, coverage: "Labor + Minor parts", validityMonths: 12 }],
          ["Platinum — 6 Visits/yr", "Labor + all parts", "#8B5CF6", false, { visits: 6, price: 8400, coverage: "Labor + All parts", validityMonths: 12 }],
        ])
      },
      {
        key: "warranty", name: "Warranty Master", description: "Warranty definitions by product", icon: BadgeCheck, kind: "warranty", rows: mk("WRT", [
          ["1 Year Standard", "Manufacturer default", "#3B82F6", true, { duration: "1 year", coverage: "parts plus labor", visits: 4 }],
          ["2 Year Extended", "Paid extended cover", "#10B981", false, { duration: "2 years", coverage: "parts plus labor", visits: 6 }],
          ["3 Year Comprehensive", "Parts + labor", "#F59E0B", false, { duration: "3 years", coverage: "parts plus labor", visits: 8 }],
        ])
      },
      {
        key: "warranty-type", name: "Warranty Type Master", description: "Warranty scope classification", icon: Umbrella, kind: "warrantyType", rows: mk("WTY", [
          ["Manufacturer", "OEM covered", "#3B82F6", true],
          ["Extended", "Paid add-on", "#10B981"],
          ["Comprehensive", "Parts + labor", "#8B5CF6"],
        ])
      },
    ]
  },
  {
    label: "Inventory", items: [
      {
        key: "supplier", name: "Supplier Master", description: "Vendors and manufacturers supplying products & spares", icon: Truck, kind: "supplier", rows: mk("SPL", [
          ["A-1 Purifier Spares", "OEM spare parts manufacturer", "#3B82F6", true, { contactPerson: "Ramesh Sharma", phone: "9876543210", email: "sales@a1purifiers.com", address: "Peenya Industrial Area, Bengaluru", gstin: "29AAAAA1111A1Z1", supplierType: "Manufacturer" }],
          ["Supreme Solar Systems", "Solar water heaters & panels supplier", "#F59E0B", false, { contactPerson: "Anil K.", phone: "9900112233", email: "info@supremesolar.in", address: "Electronic City, Bengaluru", gstin: "29BBBBB2222B2Z2", supplierType: "Distributor" }],
          ["Daikin India Pvt Ltd", "AC Units & compressors", "#10B981", false, { contactPerson: "Vikram Malhotra", phone: "9811223344", email: "support@daikinindia.com", address: "Gurugram, Haryana", gstin: "06CCCCC3333C3Z3", supplierType: "Manufacturer" }],
        ])
      },
      {
        key: "warehouse", name: "Warehouse Master", description: "Physical storage locations", icon: Warehouse, kind: "warehouse", rows: mk("WHS", [
          ["BLR-Main", "Bengaluru main godown", "#3B82F6", true, { address: "Peenya Industrial, Bengaluru 560058", incharge: "Ravi K.", capacity: "12,000 sqft" }],
          ["HYD-Regional", "Hyderabad regional", "#8B5CF6", false, { address: "Balanagar, Hyderabad 500037", incharge: "Sita R.", capacity: "5,400 sqft" }],
          ["CHN-Regional", "Chennai regional", "#EC4899", false, { address: "Ambattur, Chennai 600058", incharge: "Muthu S.", capacity: "4,800 sqft" }],
          ["Van-01", "Field service van 01", "#F59E0B", false, { address: "Mobile — BLR South", incharge: "Rahul S.", capacity: "80 sqft" }],
        ])
      },
      {
        key: "barcode", name: "Barcode Management Master", description: "Product & spare part barcode generation list", icon: Barcode, kind: "barcode", rows: mk("BCM", [
          ["RO Membrane 100 GPD", "Water purifier spare", "#3B82F6", false, { productSku: "RM100", barcode: "890123456789", type: "Auto Generated" }],
          ["Sediment Filter 20in", "Pre-filtration filter", "#10B981", false, { productSku: "SF20I", barcode: "890123456790", type: "Auto Generated" }],
          ["AquaPure X7", "RO+UV 8L purifier", "#8B5CF6", false, { productSku: "AP-X7-8L", barcode: "890123456791", type: "Auto Generated" }],
          ["SecureCam Dome 4MP", "Surveillance dome camera", "#EC4899", false, { productSku: "SCD-4MP", barcode: "890123456792", type: "Enter Manually" }]
        ])
      },
      {
        key: "stk-reason", name: "Stock Adjustment Reason", description: "Reasons for stock in/out", icon: RefreshCcw, kind: "stockAdjustmentReason", rows: mk("SAR", [
          ["Damaged", "Physical damage"],
          ["Lost", "Missing units"],
          ["Return to Vendor", "RMA"],
          ["Cycle Count", "Audit correction"],
        ])
      },
    ]
  },
  {
    label: "Sales", items: [
      {
        key: "quot-status", name: "Quotation Status Master", description: "Stages of a quotation", icon: FileText, kind: "generic", rows: mk("QST", [
          ["Draft", "In preparation", "#64748B"],
          ["Sent", "Shared with customer", "#3B82F6", true],
          ["Accepted", "Won", "#10B981"],
          ["Rejected", "Lost", "#EF4444"],
          ["Expired", "Validity lapsed", "#F59E0B"],
        ])
      },
      {
        key: "sales-status", name: "Sales Status Master", description: "Sales order lifecycle", icon: TrendingUp, kind: "generic", rows: mk("SLS", [
          ["Confirmed", "PO received", "#3B82F6", true],
          ["Dispatched", "Shipped", "#F59E0B"],
          ["Delivered", "Received by customer", "#10B981"],
          ["Cancelled", "Order cancelled", "#EF4444"],
        ])
      },
      {
        key: "disc-type", name: "Discount Master", description: "How discounts are applied", icon: Percent, kind: "discount", rows: mk("DSC", [
          ["Festive 10%", "Percentage off line total", "#10B981", true, { type: "Percentage", value: 10, minQty: 1, maxAmount: 5000, validFrom: d(4, 1), validTo: d(6, 30), appliesTo: "All Products" }],
          ["Bulk Flat ₹500", "Fixed amount off", "#3B82F6", false, { type: "Flat", value: 500, minQty: 5, maxAmount: 500, validFrom: d(1, 1), validTo: d(12, 31), appliesTo: "HVAC" }],
          ["Slab (10+ pcs)", "Quantity-slab based", "#F59E0B", false, { type: "Bulk", value: 15, minQty: 10, maxAmount: 20000, validFrom: d(1, 1), validTo: d(12, 31), appliesTo: "Water Purifier" }],
        ])
      },
      {
        key: "tax", name: "Tax Master", description: "GST slabs and other taxes", icon: Receipt, kind: "tax", rows: mk("TAX", [
          ["GST 0%", "Exempt", "#94A3B8", false, { rate: 0, cgst: 0, sgst: 0, igst: 0, type: "GST", hsn: "—" }],
          ["GST 5%", "Reduced slab", "#10B981", false, { rate: 5, cgst: 2.5, sgst: 2.5, igst: 5, type: "GST", hsn: "Various" }],
          ["GST 12%", "Standard reduced", "#F59E0B", false, { rate: 12, cgst: 6, sgst: 6, igst: 12, type: "GST", hsn: "Various" }],
          ["GST 18%", "Standard", "#3B82F6", true, { rate: 18, cgst: 9, sgst: 9, igst: 18, type: "GST", hsn: "Various" }],
          ["GST 28%", "Luxury slab", "#EF4444", false, { rate: 28, cgst: 14, sgst: 14, igst: 28, type: "GST", hsn: "Various" }],
        ])
      },
    ]
  },
  {
    label: "Finance", items: [
      {
        key: "pay-mode", name: "Payment Mode Master", description: "Cash, UPI, card, bank…", icon: Wallet, kind: "paymentMode", rows: mk("PMD", [
          ["Cash", "Physical cash", "#10B981", false, { gateway: "—", charge: 0, account: "Cash Drawer", instant: true }],
          ["UPI", "PhonePe/GPay/Paytm", "#8B5CF6", true, { gateway: "Razorpay UPI", charge: 0, account: "HDFC 4421", instant: true }],
          ["Card", "Credit / debit", "#3B82F6", false, { gateway: "Razorpay", charge: 1.8, account: "HDFC 4421", instant: true }],
          ["Bank Transfer", "NEFT / RTGS / IMPS", "#F59E0B", false, { gateway: "Direct Bank", charge: 0, account: "ICICI 8817", instant: false }],
          ["Cheque", "Bank cheque", "#64748B", false, { gateway: "—", charge: 0, account: "HDFC 4421", instant: false }],
        ])
      },
      {
        key: "exp-cat", name: "Expense Category Master", description: "GL categories for expenses", icon: PiggyBank, kind: "expenseCategory", rows: mk("EXC", [
          ["Fuel", "Vehicle fuel"], ["Travel", "Field travel"], ["Salaries", "Payroll"],
          ["Rent", "Office & warehouse"], ["Utilities", "Power, internet"],
        ])
      },
    ]
  },
  {
    label: "Communication", items: [
      {
        key: "tpl-email", name: "Email Template Master", description: "Reusable email templates", icon: Mail, kind: "template", rows: mk("EML", [
          ["Quotation Email", "Sent with quote PDF", undefined, true, { channel: "Email", subject: "Your quotation from Nexus", body: "Hi {{customer}}, please find the attached quotation..." }],
          ["Invoice Email", "Sent with invoice", undefined, false, { channel: "Email", subject: "Invoice {{invoice_no}}", body: "Hi {{customer}}, your invoice is enclosed..." }],
          ["AMC Renewal Reminder", "30 days before expiry", undefined, false, { channel: "Email", subject: "Your AMC renews soon", body: "Hi {{customer}}, your AMC expires on {{expiry}}..." }],
          ["Service Confirmation", "After ticket resolved", undefined, false, { channel: "Email", subject: "Service completed", body: "Hi {{customer}}, your service was completed by {{tech}}..." }],
        ])
      },
      {
        key: "tpl-wa", name: "WhatsApp Template Master", description: "Approved WhatsApp HSMs", icon: Send, kind: "template", rows: mk("WAT", [
          ["Ticket Assigned", "Technician + ETA", undefined, true, { channel: "WhatsApp", subject: "—", body: "Hi {{customer}}, {{tech}} will visit at {{eta}}." }],
          ["Feedback Request", "Post-service NPS", undefined, false, { channel: "WhatsApp", subject: "—", body: "How was your service? Rate 1–5." }],
          ["Payment Link", "Razorpay/UPI link", undefined, false, { channel: "WhatsApp", subject: "—", body: "Pay ₹{{amount}}: {{link}}" }],
        ])
      },
    ]
  },
  {
    label: "Document", items: [
      {
        key: "inv-tpl", name: "Invoice Template Master", description: "Invoice PDF layouts", icon: FileCode2, kind: "generic", rows: mk("ITL", [
          ["Modern GST A4", "Default GST template", undefined, true],
          ["Classic Serif", "Legacy customers"],
          ["Thermal 80mm", "POS receipt"],
        ])
      },
      {
        key: "num-series", name: "Number Series Master", description: "Auto-numbering formats", icon: Hash, kind: "generic", rows: mk("NUM", [
          ["Invoice — INV/2026/####", "Fiscal-year reset", undefined, true, { invoiceType: "Invoice" }],
          ["Quotation — QT/2026/####", "Fiscal-year reset", undefined, false, { invoiceType: "Quotation" }],
          ["Service — SR/2026/####", "Rolling", undefined, false, { invoiceType: "Service" }],
          ["Purchase — PO/2026/####", "Rolling", undefined, false, { invoiceType: "Purchase" }],
        ])
      },
    ]
  },
];

/* ---------------- Import Helpers & Review Component ---------------- */

function generateMockImportRows(masterKind: string, prefix: string): MasterRow[] {
  const d = new Date().toISOString().split('T')[0];
  switch (masterKind) {
    case "product":
      return [
        { id: `import-1`, code: `${prefix}901`, name: "AquaPure X9 Pro", description: "Next-gen RO+UV purifier", order: 10, status: "Active", createdAt: d, updatedAt: d, meta: { brand: "Kent", category: "Water Purifier", sku: "AP-X9-PRO", mrp: 28000, sell: 24500, cost: 16000, tax: "GST 18%", uom: "PCS", hsn: "8421", warrantyMonths: 24, stock: 15, reorder: 5 } },
        { id: `import-2`, code: `${prefix}902`, name: "SecureCam Bullet 5MP", description: "5MP outdoor weather-proof bullet", order: 20, status: "Active", createdAt: d, updatedAt: d, meta: { brand: "Hikvision", category: "CCTV", sku: "SCB-5MP", mrp: 7200, sell: 5800, cost: 3800, tax: "GST 18%", uom: "PCS", hsn: "8525", warrantyMonths: 24, stock: 40, reorder: 10 } }
      ];
    case "sparePart":
      return [
        { id: `import-1`, code: `${prefix}901`, name: "Carbon Filter 10 inch", description: "Activated carbon block", order: 10, status: "Active", createdAt: d, updatedAt: d, meta: { parentProduct: "AquaPure X7", sku: "SPR-CAR-10", price: 350, cost: 180, stock: 120, uom: "PCS", tax: "GST 18%", hsn: "8421" } },
        { id: `import-2`, code: `${prefix}902`, name: "SMPS Power Adapter 24V", description: "Power supply for purifiers", order: 20, status: "Active", createdAt: d, updatedAt: d, meta: { parentProduct: "AquaPure X7", sku: "SPR-SMP-24V", price: 650, cost: 350, stock: 85, uom: "PCS", tax: "GST 18%", hsn: "8421" } }
      ];
    default:
      return [
        { id: `import-1`, code: `${prefix}901`, name: "Premium Quality Entry", description: "Imported via template", order: 10, status: "Active", createdAt: d, updatedAt: d },
        { id: `import-2`, code: `${prefix}902`, name: "Standard Grade Entry", description: "Imported via template", order: 20, status: "Active", createdAt: d, updatedAt: d }
      ];
  }
}

function ImportReviewTable({ master, rows }: { master: MasterDef; rows: MasterRow[] }) {
  const isProduct = master.kind === "product";
  const isSpare = master.kind === "sparePart";

  return (
    <div className="max-h-[300px] overflow-auto rounded-md border text-xs">
      <table className="w-full border-collapse">
        <thead className="sticky top-0 bg-muted/95 backdrop-blur z-10">
          <tr className="border-b text-left font-medium text-muted-foreground uppercase tracking-wider">
            <th className="p-2 border-r">Status</th>
            <th className="p-2 border-r">Code</th>
            <th className="p-2 border-r">Name</th>
            {isProduct && <th className="p-2 border-r">SKU</th>}
            {isProduct && <th className="p-2 border-r">Price</th>}
            {isSpare && <th className="p-2 border-r">Parent</th>}
            {isSpare && <th className="p-2 border-r">Price</th>}
            <th className="p-2">Description</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b hover:bg-muted/50">
              <td className="p-2 border-r font-medium text-success flex items-center gap-1">
                <Check className="h-3.5 w-3.5" /> Valid
              </td>
              <td className="p-2 border-r font-mono">{row.code}</td>
              <td className="p-2 border-r font-medium">{row.name}</td>
              {isProduct && <td className="p-2 border-r font-mono">{row.meta?.sku}</td>}
              {isProduct && <td className="p-2 border-r">₹{row.meta?.sell}</td>}
              {isSpare && <td className="p-2 border-r">{row.meta?.parentProduct}</td>}
              {isSpare && <td className="p-2 border-r">₹{row.meta?.price}</td>}
              <td className="p-2 text-muted-foreground truncate max-w-[150px]">{row.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- Page ---------------- */

type Mode = { kind: "closed" } | { kind: "add" } | { kind: "view"; row: MasterRow } | { kind: "edit"; row: MasterRow };

export function MastersPage() {
  const [localGroups, setLocalGroups] = useState<MasterGroup[]>(groups);
  const [activeKey, setActiveKey] = useState("location"); // Zone & Main Area by default (API resource)
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"list" | "grid">("list");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [mode, setMode] = useState<Mode>({ kind: "closed" });
  const [deleteRow, setDeleteRow] = useState<MasterRow | null>(null);

  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [reviewRows, setReviewRows] = useState<MasterRow[]>([]);

  const [designerOpen, setDesignerOpen] = useState(false);
  const [designerRow, setDesignerRow] = useState<MasterRow | null>(null);
  const [bulkDesignerOpen, setBulkDesignerOpen] = useState(false);

  const active = useMemo(
    () => localGroups.flatMap((g) => g.items).find((m) => m.key === activeKey) || localGroups[0].items[0],
    [activeKey, localGroups],
  );

  const {
    rows,
    counts,
    loading,
    error,
    isApi,
    resourceKey,
    totalPages,
    totalElements,
    page,
    setPage,
    pageSize,
    searchQuery: rowQuery,
    setSearchQuery: setRowQuery,
    refresh,
    createMaster,
    updateMaster,
    deleteMaster,
    getAuditHistory,
  } = useMasters(activeKey, {
    initialFallbackRows: active?.rows || [],
  });

  const {
    getCount,
    refreshAllCounts,
    loading: countsLoading,
  } = useAllMasterCounts();

  const filteredGroups = useMemo(() => {
    if (!query.trim()) return localGroups;
    const q = query.toLowerCase();
    return localGroups
      .map((g) => ({ ...g, items: g.items.filter((i) => i.name.toLowerCase().includes(q)) }))
      .filter((g) => g.items.length);
  }, [query, localGroups]);

  const totalMasters = localGroups.reduce((n, g) => n + g.items.length, 0);

  const { totalCount, activeCount, defaultCount, inactiveCount } = useMemo(() => {
    if (counts) {
      return {
        totalCount: counts.total,
        activeCount: counts.active,
        defaultCount: counts.default,
        inactiveCount: counts.inactive,
      };
    }
    const apiCount = getCount(activeKey);
    let act = 0;
    let def = 0;
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].status === "Active") act++;
      if (rows[i].isDefault) def++;
    }
    const total = apiCount > 0 ? apiCount : totalElements;
    return {
      totalCount: total,
      activeCount: act || total,
      defaultCount: def,
      inactiveCount: Math.max(0, total - act),
    };
  }, [counts, rows, totalElements, getCount, activeKey]);

  const handleDownloadTemplate = () => {
    let headers: string[] = ["Code", "Name", "Description", "Status", "IsDefault"];
    if (active.kind === "product") {
      headers = ["SKU", "Code", "Name", "Brand", "Category", "MRP", "Selling Price", "Cost", "Tax", "HSN", "UoM", "Warranty Months", "Stock", "Reorder Level"];
    } else if (active.kind === "sparePart") {
      headers = ["SKU", "Code", "Name", "Parent Product", "Price", "Cost", "Stock", "UoM", "Tax", "HSN"];
    } else if (active.kind === "tax") {
      headers = ["Code", "Name", "Rate", "CGST", "SGST", "IGST", "Type", "HSN"];
    } else if (active.kind === "discount") {
      headers = ["Code", "Name", "Type", "Value", "Min Qty", "Max Amount", "Applies To", "Valid From", "Valid To"];
    } else if (active.kind === "paymentMode") {
      headers = ["Code", "Name", "Gateway", "Charge %", "Account", "Instant Settlement"];
    } else if (active.kind === "supplier") {
      headers = ["Code", "Name", "Contact Person", "Phone", "Email", "Address", "GSTIN", "Supplier Type"];
    } else if (active.kind === "warranty") {
      headers = ["Code", "Name", "Duration", "Coverage", "Visits"];
    } else if (active.kind === "amcPlan") {
      headers = ["Code", "Name", "Visits", "Price", "Coverage", "Validity Months"];
    }

    const csvContent = "data:text/csv;charset=utf-8," + headers.join(",");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${active.name.toLowerCase().replace(/\s+/g, "_")}_template.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`${active.name} template downloaded successfully!`);
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFile(file);
    const prefix = active.rows[0]?.code.replace(/\d+/, "") ?? "IMP";
    const mockRows = generateMockImportRows(active.kind, prefix);
    setReviewRows(mockRows);
  };

  const handleConfirmImport = () => {
    if (reviewRows.length === 0) return;
    setLocalGroups((prevGroups) =>
      prevGroups.map((g) => ({
        ...g,
        items: g.items.map((item) =>
          item.key === activeKey
            ? { ...item, rows: [...reviewRows, ...item.rows] }
            : item
        ),
      }))
    );
    setImportDialogOpen(false);
    setImportFile(null);
    setReviewRows([]);
    toast.success(`Successfully imported ${reviewRows.length} entries into ${active.name}!`);
  };

  return (
    <AppShell
      title="Master Management"
      subtitle={`${totalMasters} masters powering every dropdown across the ERP`}
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refresh();
              refreshAllCounts();
            }}
            title="Refresh live data"
            disabled={loading || countsLoading}
            className="h-8 gap-1.5"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", (loading || countsLoading) && "animate-spin")} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          {active.kind !== "tax" && (
            <Button variant="outline" size="sm" onClick={() => setHistoryOpen(true)} className="h-8 gap-1.5">
              <History className="h-3.5 w-3.5" />Audit
            </Button>
          )}
          {active.kind !== "tax" && active.kind !== "barcode" && (
            <Button size="sm" onClick={() => setMode({ kind: "add" })} className="h-8 gap-1.5">
              <Plus className="h-3.5 w-3.5" />Add {shortName(active)}
            </Button>
          )}
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        {/* LEFT rail */}
        <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
          <div className="border-b p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search masters…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-9 pl-8 bg-muted/40 border-transparent focus-visible:bg-background"
              />
            </div>
            <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-muted-foreground">
              <span>{totalMasters} masters</span>
              <span>{localGroups.length} groups</span>
            </div>
          </div>
          <div className="max-h-[calc(100dvh-16rem)] overflow-y-auto p-2">
            {filteredGroups.map((g) => (
              <div key={g.label} className="mb-3">
                <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                  {g.label}
                </div>
                <div className="space-y-1">
                  {g.items.map((m) => {
                    const isActive = m.key === activeKey;
                    const isItemApi = mastersService.isApiResource(m.key);
                    const itemCount = getCount(m.key, isActive ? totalCount : m.rows.length);
                    return (
                      <button
                        key={m.key}
                        onClick={() => setActiveKey(m.key)}
                        className={cn(
                          "group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition-all",
                          isActive
                            ? "bg-primary/10 text-primary font-medium shadow-xs"
                            : "hover:bg-muted/60 text-foreground/80 hover:text-foreground",
                        )}
                      >
                        <span
                          className={cn(
                            "grid h-8 w-8 shrink-0 place-items-center rounded-lg border relative transition-colors",
                            isActive
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-muted/40 border-transparent text-muted-foreground group-hover:text-foreground",
                          )}
                        >
                          <m.icon className="h-4 w-4" />
                          {isItemApi && (
                            <span
                              className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-background"
                              title="Connected to API"
                            />
                          )}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium text-[13px]">{m.name.replace(" Master", "")}</span>
                        <Badge
                          variant="secondary"
                          className={cn(
                            "h-5 min-w-5 px-1.5 text-[11px] font-semibold rounded-full justify-center border-transparent",
                            isActive
                              ? "bg-primary/20 text-primary font-bold"
                              : "bg-muted/80 text-muted-foreground"
                          )}
                        >
                          {itemCount}
                        </Badge>
                        <ChevronRight
                          className={cn(
                            "h-3.5 w-3.5 shrink-0 transition-opacity",
                            isActive ? "opacity-100 text-primary" : "opacity-30 group-hover:opacity-70"
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* RIGHT */}
        <div className="min-w-0 space-y-4">
          {/* Header card */}
          <Card className="border-border/70 p-4 shadow-[var(--shadow-elegant)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-lg bg-primary/10 text-primary">
                  <active.icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">{active.name}</h2>
                  <p className="text-sm text-muted-foreground">{active.description}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 rounded-md border bg-muted/30 px-3 py-1.5 text-xs">
                <Stat label="Total" value={totalCount} />
                <span className="text-border">|</span>
                <Stat label="Active" value={activeCount} tone="success" />
                <span className="text-border">|</span>
                <Stat label="Inactive" value={inactiveCount} tone="muted" />
                <span className="text-border">|</span>
                <Stat label="Default" value={defaultCount} tone="info" />
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary ml-1" />}
              </div>
            </div>
          </Card>

          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2 shadow-[var(--shadow-elegant)]">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={`Search ${shortName(active).toLowerCase()}…`}
                value={rowQuery}
                onChange={(e) => setRowQuery(e.target.value)}
                className="h-9 pl-8 bg-background border-transparent"
              />
            </div>
            <div className="flex items-center gap-1 rounded-md border p-0.5">
              <Button size="sm" variant={view === "list" ? "secondary" : "ghost"} className="h-7 px-2" onClick={() => setView("list")}>
                <List className="h-4 w-4" />
              </Button>
              <Button size="sm" variant={view === "grid" ? "secondary" : "ghost"} className="h-7 px-2" onClick={() => setView("grid")}>
                <LayoutGrid className="h-4 w-4" />
              </Button>
            </div>
            {active.kind !== "barcode" && (
              <Button variant="outline" size="sm" onClick={() => setImportDialogOpen(true)}>
                <Upload className="h-4 w-4" />Import
              </Button>
            )}
            {activeKey === "lead-form" ? (
              <Button variant="outline" size="sm" asChild className="gap-1.5 font-semibold text-xs cursor-pointer">
                <a href="/leads/public-form" target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4 text-primary" />
                  <span>Preview Public Form</span>
                </a>
              </Button>
            ) : active.kind === "barcode" ? (
              <Button variant="outline" size="sm" onClick={() => setBulkDesignerOpen(true)}>
                <Download className="h-4 w-4" />Bulk Download
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
                <Download className="h-4 w-4" />Download Template
              </Button>
            )}
          </div>

          {/* Body */}
          {activeKey === "inv-tpl" ? (
            <InvoiceTemplatesVisualPanel />
          ) : activeKey === "lead-form" ? (
            <LeadFormMasterVisualPanel />
          ) : view === "list" ? (
            <MasterTable
              key={activeKey}
              master={active}
              rows={rows}
              loading={loading}
              page={page}
              totalPages={totalPages}
              totalElements={totalElements}
              pageSize={pageSize}
              onPageChange={setPage}
              onView={(r) => setMode({ kind: "view", row: r })}
              onEdit={(r) => setMode({ kind: "edit", row: r })}
              onDelete={(r) => setDeleteRow(r)}
              onDesign={(r) => { setDesignerRow(r); setDesignerOpen(true); }}
            />
          ) : (
            <MasterGrid
              key={activeKey}
              master={active}
              rows={rows}
              loading={loading}
              onView={(r) => setMode({ kind: "view", row: r })}
              onEdit={(r) => setMode({ kind: "edit", row: r })}
              onDelete={(r) => setDeleteRow(r)}
              onDesign={(r) => { setDesignerRow(r); setDesignerOpen(true); }}
            />
          )}
        </div>
      </div>

      {/* Audit history sheet */}
      <AuditHistorySheet
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        master={active}
        rows={rows}
        getAuditHistory={getAuditHistory}
      />

      {/* Import & Review Dialog */}
      <Dialog open={importDialogOpen} onOpenChange={(o) => { if (!o) { setImportDialogOpen(false); setImportFile(null); setReviewRows([]); } }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Import {active.name}</DialogTitle>
            <DialogDescription>
              Upload your completed template file to import entries into {active.name}.
            </DialogDescription>
          </DialogHeader>

          {!importFile ? (
            <div className="flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-10 bg-muted/20 hover:bg-muted/30 transition cursor-pointer relative">
              <Upload className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-sm font-medium">Drag & drop your file here, or click to browse</p>
              <p className="text-xs text-muted-foreground mt-1">Accepts .xlsx, .xls, or .csv files</p>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={handleFileSelect}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded bg-primary/10 text-primary flex items-center justify-center">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-medium truncate max-w-[300px]">{importFile.name}</div>
                    <div className="text-xs text-muted-foreground">{(importFile.size / 1024).toFixed(1)} KB · {reviewRows.length} rows found</div>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => { setImportFile(null); setReviewRows([]); }}><X className="h-4 w-4" /></Button>
              </div>

              <div className="space-y-2">
                <div className="text-sm font-semibold">Review Data</div>
                <ImportReviewTable master={active} rows={reviewRows} />
              </div>

              <div className="flex items-center gap-2 p-3 rounded-lg border border-success/30 bg-success/5 text-success text-xs">
                <Info className="h-4 w-4 shrink-0" />
                <span>All rows validated successfully. No data conflicts or validation errors found.</span>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => { setImportDialogOpen(false); setImportFile(null); setReviewRows([]); }}>Cancel</Button>
            <Button onClick={handleConfirmImport} disabled={!importFile || reviewRows.length === 0}>
              Confirm Import ({reviewRows.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add / Edit sheet */}
      <MasterFormSheet
        open={mode.kind === "add" || mode.kind === "edit"}
        master={active}
        row={mode.kind === "edit" ? mode.row : undefined}
        onClose={() => setMode({ kind: "closed" })}
        onSave={async (formData) => {
          if (mode.kind === "edit" && mode.row) {
            await updateMaster(mode.row.id, formData);
          } else {
            await createMaster(formData);
          }
          setMode({ kind: "closed" });
        }}
      />

      {/* View sheet */}
      <MasterViewSheet
        open={mode.kind === "view"}
        master={active}
        row={mode.kind === "view" ? mode.row : undefined}
        onClose={() => setMode({ kind: "closed" })}
        onEdit={(r) => setMode({ kind: "edit", row: r })}
        getAuditHistory={getAuditHistory}
      />

      {/* Barcode Designer Dialog */}
      <BarcodeDesignerDialog
        open={designerOpen}
        row={designerRow}
        onClose={() => { setDesignerOpen(false); setDesignerRow(null); }}
      />

      {/* Bulk Barcode Designer Dialog */}
      <BulkBarcodeDesignerDialog
        open={bulkDesignerOpen}
        onClose={() => setBulkDesignerOpen(false)}
        master={active}
      />

      {/* Delete confirm */}
      <Dialog open={!!deleteRow} onOpenChange={(o) => !o && setDeleteRow(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete "{deleteRow?.name}"?</DialogTitle>
            <DialogDescription>
              This entry will be removed from {active.name}. Dropdowns referencing it will fall back to the default.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteRow(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (deleteRow) {
                  await deleteMaster(deleteRow.id, deleteRow.name);
                  setDeleteRow(null);
                }
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function resolvePerformerName(log: MasterAuditRecord): string {
  if (log.performedByName) return log.performedByName;
  if ((log as any).performed_by_name) return (log as any).performed_by_name;
  if ((log as any).userName) return (log as any).userName;
  if ((log as any).user_name) return (log as any).user_name;

  const rawBy = log.performedBy ? String(log.performedBy).trim() : "";
  if (!rawBy) return "Administrator";

  try {
    const active = getActiveUser();
    if (active && (active.id === rawBy || active.userId === rawBy || active.email === rawBy)) {
      return active.name || active.firstName || active.email || "Administrator";
    }
    const allUsers = usersService.getAll();
    const found = allUsers.find(
      (u: any) => u.id === rawBy || u.userId === rawBy || u.email === rawBy
    );
    if (found) {
      const uName =
        found.name ||
        found.fullName ||
        (found.firstName ? `${found.firstName} ${found.lastName || ""}`.trim() : "") ||
        found.email;
      if (uName) return uName;
    }
  } catch {}

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawBy);
  return isUuid ? "Administrator" : rawBy;
}

function AuditHistorySheet({
  open,
  onClose,
  master,
  rows,
  getAuditHistory,
}: {
  open: boolean;
  onClose: () => void;
  master: MasterDef;
  rows: MasterRow[];
  getAuditHistory: (id: string) => Promise<MasterAuditRecord[]>;
}) {
  const [selectedId, setSelectedId] = useState<string>(rows[0]?.id || "");
  const [logs, setLogs] = useState<MasterAuditRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && rows.length > 0) {
      const targetId = selectedId && rows.some(r => r.id === selectedId) ? selectedId : rows[0]?.id;
      if (targetId) {
        setSelectedId(targetId);
        setLoading(true);
        getAuditHistory(targetId)
          .then((res) => setLogs(res || []))
          .catch(() => setLogs([]))
          .finally(() => setLoading(false));
      }
    }
  }, [open, selectedId, rows, getAuditHistory]);

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-primary" />
            Audit Trail
          </SheetTitle>
          <SheetDescription>{master.name} change logs & tracking</SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-4 px-1 pb-4">
          {rows.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase">Inspect Entry</label>
              <Select value={selectedId} onValueChange={setSelectedId}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Select entry to inspect..." />
                </SelectTrigger>
                <SelectContent>
                  {rows.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      <span className="font-mono text-xs text-muted-foreground mr-2">{r.code}</span>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center p-10 text-muted-foreground gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="text-xs">Fetching audit logs from server...</span>
            </div>
          ) : logs.length > 0 ? (
            <div className="space-y-3">
              {logs.map((log) => {
                const actionTone =
                  log.action === "INSERT"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                    : log.action === "UPDATE"
                      ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400"
                      : "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400";

                const formattedDate = log.performedDate
                  ? new Date(log.performedDate > 1e11 ? log.performedDate : log.performedDate * 1000).toLocaleString()
                  : "Just now";

                const changes = log.fieldChanges ? Object.entries(log.fieldChanges) : [];
                const performedByName = resolvePerformerName(log);

                return (
                  <Card key={log.auditId} className="p-3 border text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={cn("text-[10px] font-bold uppercase", actionTone)}>
                          {log.action}
                        </Badge>
                        <span className="font-medium text-foreground">{performedByName}</span>
                      </div>
                      <span className="text-[11px] text-muted-foreground">{formattedDate}</span>
                    </div>

                    {changes.length > 0 && (
                      <div className="rounded bg-muted/40 p-2.5 space-y-1.5 font-mono text-[11px]">
                        {changes.map(([field, diff]) => (
                          <div key={field} className="flex items-start justify-between gap-3 border-b border-border/40 pb-1.5 last:border-0 last:pb-0">
                            <span className="font-semibold text-muted-foreground shrink-0 select-none">{field}:</span>
                            <div className="text-right break-words flex-1 min-w-0 leading-relaxed">
                              {diff?.old !== null && diff?.old !== undefined && diff?.old !== "" && (
                                <span className="line-through text-red-500 mr-2 break-words">{String(diff.old)}</span>
                              )}
                              <span className="text-emerald-600 font-semibold break-words">{String(diff?.new ?? diff)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed p-8 text-center text-xs text-muted-foreground space-y-2">
              <History className="h-8 w-8 mx-auto text-muted-foreground/50" />
              <div>No audit events recorded yet for this entry.</div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

const shortName = (m: MasterDef) => m.name.replace(" Master", "");

function Stat({ label, value, tone = "primary" }: { label: string; value: number; tone?: "primary" | "success" | "muted" | "info" }) {
  const cls = {
    primary: "text-foreground",
    success: "text-success",
    muted: "text-muted-foreground",
    info: "text-info",
  }[tone];
  return <span><span className={cn("font-semibold", cls)}>{value}</span> {label.toLowerCase()}</span>;
}

/* ---------------- List / Grid renderers ---------------- */

function MasterTable({
  master,
  rows,
  loading,
  page = 1,
  totalPages = 1,
  totalElements,
  onPageChange,
  onView,
  onEdit,
  onDelete,
  onDesign,
}: {
  master: MasterDef;
  rows: MasterRow[];
  loading?: boolean;
  page?: number;
  totalPages?: number;
  totalElements?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  onView: (r: MasterRow) => void;
  onEdit: (r: MasterRow) => void;
  onDelete: (r: MasterRow) => void;
  onDesign?: (r: MasterRow) => void;
}) {
  const isProductish = master.kind === "product" || master.kind === "sparePart";
  return (
    <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-3 py-2.5 font-medium">Code</th>
              <th className="px-3 py-2.5 font-medium">{master.key === "location" ? "Zone" : isProductish ? "Product" : "Name"}</th>
              {master.kind === "product" && <th className="px-3 py-2.5 font-medium">Category / Brand</th>}
              {master.kind === "sparePart" && <th className="px-3 py-2.5 font-medium">Brand</th>}
              {master.kind === "product" && <th className="px-3 py-2.5 font-medium text-right">MRP / Sell</th>}
              {master.kind === "product" && <th className="px-3 py-2.5 font-medium text-right">Stock</th>}
              {master.kind === "sparePart" && <th className="px-3 py-2.5 font-medium text-right">MRP / Sell</th>}
              {master.kind === "sparePart" && <th className="px-3 py-2.5 font-medium text-right">Stock</th>}
              {master.kind === "barcode" && (
                <>
                  <th className="px-3 py-2.5 font-medium">SKU</th>
                  <th className="px-3 py-2.5 font-medium">Barcode</th>
                  <th className="px-3 py-2.5 font-medium">Type</th>
                </>
              )}
              {master.kind === "tax" && <th className="px-3 py-2.5 font-medium text-right">Rate</th>}
              {master.kind === "tax" && <th className="px-3 py-2.5 font-medium">CGST / SGST / IGST</th>}
              {master.kind === "discount" && <th className="px-3 py-2.5 font-medium">Type / Value</th>}
              {master.kind === "discount" && <th className="px-3 py-2.5 font-medium">Applies To</th>}
              {master.kind === "paymentMode" && (
                <th className="px-3 py-2.5 font-medium">Payment Type</th>
              )}
              {master.kind === "amcPlan" && (
                <>
                  <th className="px-3 py-2.5 font-medium text-right">Price</th>
                  <th className="px-3 py-2.5 font-medium">Validity</th>
                </>
              )}
              {master.kind === "supplier" && (
                <>
                  <th className="px-3 py-2.5 font-medium">GSTIN</th>
                  <th className="px-3 py-2.5 font-medium">Type</th>
                </>
              )}
              {master.kind === "warranty" && (
                <>
                  <th className="px-3 py-2.5 font-medium">Duration</th>
                  <th className="px-3 py-2.5 font-medium">Coverage</th>
                  <th className="px-3 py-2.5 font-medium text-center">Service Visits</th>
                </>
              )}
              {master.kind === "serviceType" && (
                <>
                  <th className="px-3 py-2.5 font-medium text-right">Price</th>
                  <th className="px-3 py-2.5 font-medium">Description</th>
                </>
              )}
              {!isProductish && master.kind !== "tax" && master.kind !== "discount" && master.kind !== "paymentMode" && master.kind !== "amcPlan" && master.kind !== "supplier" && master.kind !== "warranty" && master.kind !== "serviceType" && master.kind !== "barcode" && (
                <th className="px-3 py-2.5 font-medium">
                  {master.key === "location" ? "Main Area" : "Description"}
                </th>
              )}
              <th className="px-3 py-2.5 font-medium">Status</th>
              <th className="w-32 px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {loading && rows.length === 0 ? (
              <tr>
                <td colSpan={12} className="p-12 text-center text-muted-foreground">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    <span className="text-xs font-medium">Loading {master.name} records from server...</span>
                  </div>
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={12} className="p-10 text-center text-muted-foreground">No entries found</td></tr>
            ) : rows.map((r) => (
              <tr key={r.id} className="border-b last:border-0 hover:bg-muted/40 transition-colors">
                <td className="px-3 py-3"><span className="font-mono text-xs font-semibold">{renderSafe(r.code)}</span></td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2.5">
                    {isProductish ? (
                      <ProductThumb color={r.color} name={r.name} />
                    ) : r.color && (
                      <span className="h-3.5 w-3.5 shrink-0 rounded-full border shadow-sm" style={{ background: r.color }} />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium truncate">{renderSafe(r.name)}</span>
                        {r.isDefault && <Badge variant="secondary" className="h-4 px-1 text-[9px] font-bold">DEFAULT</Badge>}
                      </div>
                      {isProductish && r.meta?.sku && (
                        <div className="text-[11px] text-muted-foreground font-mono">{renderSafe(r.meta.sku)}</div>
                      )}
                    </div>
                  </div>
                </td>
                {master.kind === "product" && (<>
                  <td className="px-3 py-3 text-sm">
                    <div>{renderSafe(r.meta?.category || r.meta?.categoryName)}</div>
                    <div className="text-xs text-muted-foreground">{renderSafe(r.meta?.brand || r.meta?.brandName)}</div>
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-sm">
                    <div>{r.meta?.sell !== undefined && r.meta?.sell !== null ? `₹${Number(r.meta.sell).toLocaleString("en-IN")}` : (r.meta?.sellPrice !== undefined && r.meta?.sellPrice !== null ? `₹${Number(r.meta.sellPrice).toLocaleString("en-IN")}` : (r.meta?.price !== undefined && r.meta?.price !== null ? `₹${Number(r.meta.price).toLocaleString("en-IN")}` : "—"))}</div>
                    {r.meta?.mrp !== undefined && r.meta?.mrp !== null ? <div className="text-xs text-muted-foreground line-through">₹{Number(r.meta.mrp).toLocaleString("en-IN")}</div> : null}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    <span className={cn("font-medium", Number(r.meta?.stock) <= Number(r.meta?.reorderLevel || r.meta?.reorder) ? "text-warning" : "")}>
                      {r.meta?.stock ?? "—"}
                    </span>
                  </td>
                </>)}
                {master.kind === "sparePart" && (<>
                  <td className="px-3 py-3 text-sm">
                    <span className="font-medium text-foreground">
                      {renderSafe(r.meta?.brand || r.meta?.brandName)}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-sm">
                    <div>
                      {r.meta?.price !== undefined && r.meta?.price !== null && r.meta?.price !== ""
                        ? `₹${Number(r.meta.price).toLocaleString("en-IN")}`
                        : r.meta?.sellPrice !== undefined && r.meta?.sellPrice !== null && r.meta?.sellPrice !== ""
                        ? `₹${Number(r.meta.sellPrice).toLocaleString("en-IN")}`
                        : r.meta?.sell !== undefined && r.meta?.sell !== null && r.meta?.sell !== ""
                        ? `₹${Number(r.meta.sell).toLocaleString("en-IN")}`
                        : "—"}
                    </div>
                    {r.meta?.mrp !== undefined && r.meta?.mrp !== null && r.meta?.mrp !== "" && Number(r.meta.mrp) > Number(r.meta?.price || r.meta?.sellPrice || r.meta?.sell || 0) ? (
                      <div className="text-xs text-muted-foreground line-through">
                        ₹{Number(r.meta.mrp).toLocaleString("en-IN")}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    <span className={cn("font-medium", Number(r.meta?.stock) <= Number(r.meta?.reorderLevel || r.meta?.reorder) ? "text-warning" : "")}>
                      {r.meta?.stock ?? "—"}
                    </span>
                  </td>
                </>)}
                {master.kind === "barcode" && (
                  <>
                    <td className="px-3 py-3 text-sm font-semibold font-mono text-slate-800">{renderSafe(r.meta?.productSku)}</td>
                    <td className="px-3 py-3 text-sm font-semibold font-mono text-slate-700">{renderSafe(r.meta?.barcode)}</td>
                    <td className="px-3 py-3 text-sm">
                      <Badge variant={r.meta?.type === "Auto Generated" ? "secondary" : "outline"} className="font-semibold text-[10px]">
                        {renderSafe(r.meta?.type, "Standard")}
                      </Badge>
                    </td>
                  </>
                )}
                {master.kind === "tax" && (<>
                  <td className="px-3 py-3 text-right tabular-nums font-semibold">{r.meta?.rate ?? 0}%</td>
                  <td className="px-3 py-3 text-xs text-muted-foreground">{r.meta?.cgst ?? 0}% / {r.meta?.sgst ?? 0}% / {r.meta?.igst ?? 0}%</td>
                </>)}
                {master.kind === "discount" && (<>
                  <td className="px-3 py-3 text-sm">
                    <Badge variant="outline" className="mr-1">{renderSafe(r.meta?.type, "Standard")}</Badge>
                    {r.meta?.type === "Percentage" || r.meta?.type === "Bulk" ? `${r.meta?.value ?? 0}%` : `₹${Number(r.meta?.value ?? 0).toLocaleString("en-IN")}`}
                  </td>
                  <td className="px-3 py-3 text-sm">{renderSafe(r.meta?.appliesTo)}</td>
                </>)}
                {master.kind === "paymentMode" && (
                  <td className="px-3 py-3 text-sm">
                    <Badge variant="secondary" className="font-semibold text-xs">
                      {renderSafe(r.meta?.paymentType || (["Cash", "UPI", "Bank", "Card"].includes(r.name) ? r.name : "Cash"))}
                    </Badge>
                  </td>
                )}
                {master.kind === "amcPlan" && (
                  <>
                    <td className="px-3 py-3 text-right tabular-nums font-semibold">
                      {r.meta?.price !== undefined && r.meta?.price !== null ? `₹${Number(r.meta.price).toLocaleString("en-IN")}` : "—"}
                    </td>
                    <td className="px-3 py-3 text-sm text-muted-foreground">
                      {r.meta?.validityMonths ? `${r.meta.validityMonths} months` : "12 months"}
                    </td>
                  </>
                )}
                {master.kind === "supplier" && (
                  <>
                    <td className="px-3 py-3 font-mono text-xs">{renderSafe(r.meta?.gstin)}</td>
                    <td className="px-3 py-3 text-sm">{renderSafe(r.meta?.supplierType)}</td>
                  </>
                )}
                {master.kind === "warranty" && (
                  <>
                    <td className="px-3 py-3 text-sm">{renderSafe(r.meta?.duration)}</td>
                    <td className="px-3 py-3 text-sm">
                      <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold border border-blue-100 text-[10px]">
                        {renderSafe(r.meta?.coverage, "Standard")}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums text-sm">
                      {r.meta?.visits ? `${r.meta.visits} visits` : "None"}
                    </td>
                  </>
                )}
                {master.kind === "serviceType" && (
                  <>
                    <td className="px-3 py-3 text-right tabular-nums text-sm">
                      {r.meta?.price !== undefined && r.meta?.price !== null ? `₹${Number(r.meta.price).toLocaleString("en-IN")}` : "—"}
                    </td>
                    <td className="px-3 py-3 text-muted-foreground truncate max-w-[280px]">{renderSafe(r.description)}</td>
                  </>
                )}
                {!isProductish && master.kind !== "tax" && master.kind !== "discount" && master.kind !== "paymentMode" && master.kind !== "amcPlan" && master.kind !== "supplier" && master.kind !== "warranty" && master.kind !== "serviceType" && master.kind !== "barcode" && (
                  <td className="px-3 py-3 text-sm">
                    {master.key === "location" ? (
                      <div className="flex flex-wrap gap-1 max-w-[400px]">
                        {(r.meta?.mainAreas || (typeof r.description === "string" ? r.description.split(/\s*[\+,]\s*/).filter(Boolean) : [])).map((area: string, idx: number) => (
                          <Badge key={idx} variant="outline" className="text-[10px] bg-slate-50 border-slate-200 text-slate-700 px-2 py-0.5 rounded">
                            {renderSafe(area)}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground truncate max-w-[280px] block">{renderSafe(r.description)}</span>
                    )}
                  </td>
                )}
                <td className="px-3 py-3">
                  <StatusBadge tone={r.status === "Active" ? "success" : "muted"}>{renderSafe(r.status, "Active")}</StatusBadge>
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onView(r)} aria-label="View" title="View Details"><Eye className="h-3.5 w-3.5" /></Button>
                    {master.kind !== "tax" && (
                      <>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(r)} aria-label="Edit" title="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
                        {master.kind === "barcode" && (
                          <>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-primary hover:text-primary" onClick={() => onDesign?.(r)} title="Print Barcode"><Printer className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-600 hover:text-emerald-600" onClick={() => onDesign?.(r)} title="Download Barcode"><Download className="h-3.5 w-3.5" /></Button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
        <span>Showing {rows.length} of {totalElements ?? rows.length}</span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange?.(page - 1)}
          >
            Prev
          </Button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
            <Button
              key={p}
              variant="ghost"
              size="sm"
              className={cn(p === page && "bg-primary/10 text-primary font-bold")}
              onClick={() => onPageChange?.(p)}
            >
              {p}
            </Button>
          ))}
          <Button
            variant="ghost"
            size="sm"
            disabled={page >= totalPages || loading}
            onClick={() => onPageChange?.(page + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </Card>
  );
}

function MasterGrid({ master, rows, loading, onView, onEdit, onDelete, onDesign }: {
  master: MasterDef; rows: MasterRow[];
  loading?: boolean;
  onView: (r: MasterRow) => void; onEdit: (r: MasterRow) => void; onDelete: (r: MasterRow) => void;
  onDesign?: (r: MasterRow) => void;
}) {
  const isProductish = master.kind === "product" || master.kind === "sparePart";

  if (loading && rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-16 border rounded-lg bg-card text-muted-foreground gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="text-sm font-medium">Loading {master.name} entries...</span>
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map((r) => (
        <Card key={r.id} className="group relative overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] transition hover:shadow-[var(--shadow-glow)]">
          {isProductish && (
            <div className="relative h-32 overflow-hidden bg-gradient-to-br from-muted to-muted/40">
              <ProductThumb color={r.color} name={r.name} large />
              <StatusBadge tone={r.status === "Active" ? "success" : "muted"}>
                <span className="text-[10px]">{r.status.toUpperCase()}</span>
              </StatusBadge>
              <div className="absolute right-2 top-2">
                <StatusBadge tone={r.status === "Active" ? "success" : "muted"}>{r.status}</StatusBadge>
              </div>
            </div>
          )}
          <div className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {!isProductish && r.color && <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />}
                  <div className="font-semibold truncate">{renderSafe(r.name)}</div>
                  {r.isDefault && <Star className="h-3.5 w-3.5 fill-warning text-warning" />}
                </div>
                <div className="font-mono text-[11px] text-muted-foreground">{renderSafe(r.code)}</div>
              </div>
              {!isProductish && <StatusBadge tone={r.status === "Active" ? "success" : "muted"}>{renderSafe(r.status, "Active")}</StatusBadge>}
            </div>
            {master.kind === "product" && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <MetaTile label="Category" value={r.meta?.category || r.meta?.categoryName || "—"} />
                <MetaTile label="Brand" value={r.meta?.brand || r.meta?.brandName || "—"} />
                <MetaTile label="Sell" value={formatMoney(r.meta?.sell ?? r.meta?.sellPrice ?? r.meta?.price)} />
                <MetaTile label="Stock" value={r.meta?.stock ?? "—"} tone={Number(r.meta?.stock) <= Number(r.meta?.reorderLevel || r.meta?.reorder) ? "warning" : "muted"} />
              </div>
            )}
            {master.kind === "sparePart" && (
              <div className="grid grid-cols-3 gap-2 text-xs">
                <MetaTile label="Parent" value={r.meta?.parentProduct || r.meta?.productName || r.meta?.compatibleProduct || r.meta?.brand || "—"} />
                <MetaTile label="MRP / Sell" value={formatMoney(r.meta?.price ?? r.meta?.sellPrice ?? r.meta?.sell)} tone="primary" />
                <MetaTile label="Stock" value={r.meta?.stock ?? "—"} tone={Number(r.meta?.stock) <= Number(r.meta?.reorderLevel || r.meta?.reorder) ? "warning" : "muted"} />
              </div>
            )}
            {master.kind === "barcode" && (
              <div className="grid grid-cols-3 gap-2 text-xs">
                <MetaTile label="SKU" value={r.meta?.productSku || "—"} />
                <MetaTile label="Barcode" value={r.meta?.barcode || "—"} />
                <MetaTile label="Type" value={r.meta?.type || "Standard"} />
              </div>
            )}
            {master.kind === "tax" && (
              <div className="grid grid-cols-4 gap-2 text-xs">
                <MetaTile label="Rate" value={`${r.meta?.rate ?? 0}%`} tone="primary" />
                <MetaTile label="CGST" value={`${r.meta?.cgst ?? 0}%`} />
                <MetaTile label="SGST" value={`${r.meta?.sgst ?? 0}%`} />
                <MetaTile label="IGST" value={`${r.meta?.igst ?? 0}%`} />
              </div>
            )}
            {master.kind === "discount" && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <MetaTile label={r.meta?.type || "Standard"} value={r.meta?.type === "Flat" ? formatMoney(r.meta?.value) : `${r.meta?.value ?? 0}%`} tone="primary" />
                <MetaTile label="Applies To" value={r.meta?.appliesTo || "—"} />
                <MetaTile label="Min Qty" value={r.meta?.minQty ?? "—"} />
                <MetaTile label="Valid Till" value={r.meta?.validTo || "—"} />
              </div>
            )}
            {master.kind === "paymentMode" && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <MetaTile label="Payment Type" value={r.meta?.paymentType || (["Cash", "UPI", "Bank", "Card"].includes(r.name) ? r.name : "Cash")} />
                <MetaTile label="Currency" value={r.meta?.currency || "INR"} />
                {(r.meta?.paymentType === "UPI" || (!r.meta?.paymentType && r.name === "UPI")) && (
                  <MetaTile label="UPI ID" value={r.meta?.upiId || "—"} />
                )}
                {(r.meta?.paymentType === "Bank" || (!r.meta?.paymentType && r.name === "Bank")) && (
                  <>
                    <MetaTile label="Bank Name" value={r.meta?.bankName || "—"} />
                    <MetaTile label="A/C No" value={r.meta?.accountNo || "—"} />
                  </>
                )}
                {(r.meta?.paymentType === "Card" || (!r.meta?.paymentType && r.name === "Card")) && (
                  <>
                    <MetaTile label="Gateway" value={r.meta?.gateway || "—"} />
                    <MetaTile label="Charge" value={`${r.meta?.charge ?? 0}%`} />
                  </>
                )}
              </div>
            )}
            {master.kind === "amcPlan" && (
              <div className="grid grid-cols-3 gap-2 text-xs">
                <MetaTile label="Visits" value={`${r.meta?.visits ?? 0}/yr`} />
                <MetaTile label="Price" value={formatMoney(r.meta?.price)} />
                <MetaTile label="Validity" value={`${r.meta?.validityMonths ?? 12} mo`} />
              </div>
            )}
            {master.kind === "supplier" && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <MetaTile label="Contact" value={r.meta?.contactPerson || "—"} />
                <MetaTile label="Phone" value={r.meta?.phone || "—"} />
                <MetaTile label="GSTIN" value={r.meta?.gstin || "—"} />
                <MetaTile label="Type" value={r.meta?.supplierType || "—"} />
              </div>
            )}
            {master.kind === "warranty" && (
              <div className="grid grid-cols-3 gap-2 text-xs">
                <MetaTile label="Duration" value={r.meta?.duration || "—"} />
                <MetaTile label="Coverage" value={r.meta?.coverage || "—"} />
                <MetaTile label="Visits" value={r.meta?.visits ? `${r.meta.visits} visits` : "None"} />
              </div>
            )}
            {master.kind === "serviceType" && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <MetaTile label="Standard Price" value={formatMoney(r.meta?.price)} tone="primary" />
              </div>
            )}
            {!isProductish && master.kind !== "tax" && master.kind !== "discount" && master.kind !== "paymentMode" && master.kind !== "amcPlan" && master.kind !== "supplier" && master.kind !== "warranty" && master.kind !== "serviceType" && master.kind !== "barcode" && (
              <div className="mt-1">
                {master.key === "location" ? (
                  <div className="flex flex-wrap gap-1">
                    {(r.meta?.mainAreas || (typeof r.description === "string" ? r.description.split(/\s*[\+,]\s*/).filter(Boolean) : [])).map((area: string, idx: number) => (
                      <Badge key={idx} variant="outline" className="text-[10px] bg-slate-50 border-slate-200 text-slate-700 px-1.5 py-0.5 rounded">
                        {area}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground line-clamp-2">{r.description || "—"}</p>
                )}
              </div>
            )}
            <div className="flex items-center justify-between border-t pt-3">
              <div className="text-[11px] text-muted-foreground">Updated {r.updatedAt || "Recently"}</div>
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => onView(r)}><Eye className="h-3.5 w-3.5" />View</Button>
                {master.kind !== "tax" && (
                  <>
                    <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => onEdit(r)}><Pencil className="h-3.5 w-3.5" /></Button>
                    {master.kind === "barcode" && (
                      <>
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-primary" onClick={() => onDesign?.(r)}><Printer className="h-3.5 w-3.5" />Print</Button>
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-emerald-600" onClick={() => onDesign?.(r)}><Download className="h-3.5 w-3.5" />Download</Button>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

function renderSafe(val: any, fallback = "—"): ReactNode {
  if (val === undefined || val === null || val === "") return fallback;
  if (isValidElement(val)) return val;
  if (typeof val === "object") {
    if (Array.isArray(val)) {
      return val.map((item, idx) => (
        <span key={idx} className="mr-1">
          {renderSafe(item, "")}
        </span>
      ));
    }
    return val.name || val.label || val.title || val.code || val.brand || val.category || fallback;
  }
  return String(val);
}

function ProductThumb({ color = "#3B82F6", name = "", large }: { color?: string; name?: any; large?: boolean }) {
  const safeName = typeof name === "string" ? name.trim() : (typeof name === "object" && name !== null ? (name.name || name.label || name.code || "") : String(name || ""));
  const initial = safeName
    ? safeName.split(/\s+/).filter(Boolean).map((w: string) => w[0]).slice(0, 2).join("").toUpperCase()
    : "SP";
  return (
    <div
      className={cn(
        "grid shrink-0 place-items-center rounded-md text-white font-bold",
        large ? "absolute inset-0 h-full w-full text-4xl" : "h-9 w-9 text-xs",
      )}
      style={{ background: `linear-gradient(135deg, ${color || "#3B82F6"}, ${color || "#3B82F6"}bb)` }}
    >
      {large ? <Package className="h-14 w-14 opacity-90" /> : initial}
    </div>
  );
}

function MetaTile({ label, value, tone = "muted" }: { label: string; value: any; tone?: "muted" | "primary" | "warning" }) {
  const cls = { muted: "", primary: "text-primary", warning: "text-warning" }[tone];
  const displayVal = renderSafe(value, "—");
  return (
    <div className="rounded-md border bg-muted/30 p-2">
      <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={cn("mt-0.5 truncate font-semibold text-sm", cls)}>{displayVal}</div>
    </div>
  );
}

function formatMoney(val: any): string {
  if (val === undefined || val === null || val === "" || isNaN(Number(val))) return "—";
  return `₹${Number(val).toLocaleString("en-IN")}`;
}

/* ---------------- View sheet ---------------- */

function MasterViewSheet({
  open,
  master,
  row,
  onClose,
  onEdit,
  getAuditHistory,
}: {
  open: boolean;
  master: MasterDef;
  row?: MasterRow;
  onClose: () => void;
  onEdit: (r: MasterRow) => void;
  getAuditHistory?: (id: string) => Promise<MasterAuditRecord[]>;
}) {
  const [auditLogs, setAuditLogs] = useState<MasterAuditRecord[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const fetchAuditLogs = useCallback(async () => {
    if (!row?.id || !getAuditHistory || master.kind === "tax") {
      setAuditLogs([]);
      return;
    }
    setAuditLoading(true);
    try {
      const res = await getAuditHistory(row.id);
      setAuditLogs(res || []);
    } catch {
      setAuditLogs([]);
    } finally {
      setAuditLoading(false);
    }
  }, [row?.id, getAuditHistory, master.kind]);

  useEffect(() => {
    if (open && row?.id) {
      fetchAuditLogs();
    } else {
      setAuditLogs([]);
    }
  }, [open, row?.id, fetchAuditLogs]);

  if (!row) return null;
  const isProductish = master.kind === "product" || master.kind === "sparePart";
  const m = row.meta ?? {};

  // Safe parsing of specs
  const rawSpecs = m.specs;
  let specEntries: Array<[string, any]> = [];
  if (Array.isArray(rawSpecs)) {
    specEntries = rawSpecs.map((item) => {
      if (Array.isArray(item)) return [String(item[0] ?? ""), String(item[1] ?? "")];
      if (item && typeof item === "object") {
        return [String(item.label || item.key || item.name || "Spec"), String(item.value ?? item.val ?? "")];
      }
      return ["Spec", String(item)];
    });
  } else if (rawSpecs && typeof rawSpecs === "object") {
    specEntries = Object.entries(rawSpecs).map(([k, v]) => [String(k), String(v)]);
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto p-0">
        <div className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
          <div className="flex items-center justify-between px-6 py-4">
            <button onClick={onClose} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" /> Back to {shortName(master)}
            </button>
            {master.kind !== "tax" && (
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={() => { onEdit(row); }}><Pencil className="h-4 w-4" />Edit</Button>
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-5">
          {/* Header */}
          <div className="flex items-start gap-4">
            {isProductish ? (
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border">
                <ProductThumb color={row.color} name={row.name} large />
              </div>
            ) : (
              <div className="grid h-14 w-14 place-items-center rounded-xl border" style={{ background: row.color ? `${row.color}22` : undefined, color: row.color }}>
                <master.icon className="h-6 w-6" />
              </div>
            )}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold tracking-tight">{renderSafe(row.name)}</h2>
                {row.isDefault && <Badge variant="secondary" className="text-[10px]">DEFAULT</Badge>}
                <StatusBadge tone={row.status === "Active" ? "success" : "muted"}>{row.status || "Active"}</StatusBadge>
              </div>
              <div className="mt-1 font-mono text-xs text-muted-foreground">
                {renderSafe(row.code)}
                {master.kind !== "productCategory" && master.kind !== "product" && master.kind !== "sparePart" && master.key !== "disc-type" && row.order !== undefined && ` · Order ${row.order}`}
              </div>
              {row.description && <p className="mt-1.5 text-sm text-muted-foreground">{renderSafe(row.description)}</p>}
            </div>
          </div>

          <Tabs defaultValue="details" className="mt-6">
            <TabsList className="w-full justify-start overflow-x-auto h-auto py-1 flex-nowrap shrink-0 scrollbar-none">
              <TabsTrigger value="details">Details</TabsTrigger>
              {isProductish && <TabsTrigger value="media">Media</TabsTrigger>}
              {isProductish && <TabsTrigger value="specs">Specifications</TabsTrigger>}
              {isProductish && <TabsTrigger value="inventory">Inventory</TabsTrigger>}
              {master.kind !== "tax" && <TabsTrigger value="history">History</TabsTrigger>}
            </TabsList>

            <TabsContent value="details" className="mt-4 space-y-4">
              <DetailGrid rows={buildDetailRows(master, row)} />
            </TabsContent>

            {isProductish && (
              <TabsContent value="media" className="mt-4">
                <ImageGallery readOnly />
              </TabsContent>
            )}

            {isProductish && (
              <TabsContent value="specs" className="mt-4">
                {specEntries.length > 0 ? (
                  <Card className="divide-y border-border/70">
                    {specEntries.map(([k, v], i) => (
                      <div key={i} className="grid grid-cols-[160px_1fr] gap-3 px-4 py-3 text-sm">
                        <span className="text-muted-foreground">{k}</span>
                        <span className="font-medium">{renderSafe(v, "—")}</span>
                      </div>
                    ))}
                  </Card>
                ) : (
                  <Card className="p-8 text-center border-dashed border-border/70 text-muted-foreground text-sm">
                    No specifications recorded for this item.
                  </Card>
                )}
              </TabsContent>
            )}

            {isProductish && (
              <TabsContent value="inventory" className="mt-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-4">
                  <MetaTile label="On Hand" value={m.stock ?? 0} tone="primary" />
                  <MetaTile label="Reorder Lvl" value={m.reorderLevel ?? m.reorder ?? "—"} tone="warning" />
                  <MetaTile label="UoM" value={m.uom || m.unit || "—"} />
                  <MetaTile label="HSN" value={m.hsn || "—"} />
                </div>
                <Card className="border-border/70 p-4">
                  <div className="text-sm font-semibold">Stock by warehouse</div>
                  <div className="mt-3 space-y-2 text-sm">
                    {["BLR-Main", "HYD-Regional", "CHN-Regional", "Van-01"].map((wh, i) => (
                      <div key={wh} className="flex items-center justify-between border-b pb-1.5 last:border-0">
                        <span>{wh}</span>
                        <span className="tabular-nums font-medium">{Math.max(0, Math.floor((Number(m.stock) || 0) / (i + 2)))}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </TabsContent>
            )}

            {master.kind !== "tax" && (
              <TabsContent value="history" className="mt-4 space-y-3">
                <div className="flex items-center justify-between pb-1">
                  <div>
                    <h3 className="text-sm font-semibold tracking-tight text-foreground">Audit Trail</h3>
                    <p className="text-xs text-muted-foreground">Live change logs & revision history for this record</p>
                  </div>
                  {getAuditHistory && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={fetchAuditLogs}
                      disabled={auditLoading}
                      className="h-7 text-xs gap-1.5"
                    >
                      <RefreshCw className={cn("h-3 w-3", auditLoading && "animate-spin")} />
                      Refresh
                    </Button>
                  )}
                </div>

                {auditLoading ? (
                  <div className="flex flex-col items-center justify-center p-8 text-muted-foreground gap-2 rounded-lg border border-dashed">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    <span className="text-xs font-medium">Fetching audit logs from server...</span>
                  </div>
                ) : auditLogs.length > 0 ? (
                  <div className="space-y-3">
                    {auditLogs.map((log) => {
                      const actionTone =
                        log.action === "INSERT"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                          : log.action === "UPDATE"
                            ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400"
                            : "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400";

                      const formattedDate = log.performedDate
                        ? new Date(log.performedDate > 1e11 ? log.performedDate : log.performedDate * 1000).toLocaleString()
                        : "Just now";

                      const changes = log.fieldChanges ? Object.entries(log.fieldChanges) : [];
                      const performedByName = resolvePerformerName(log);

                      return (
                        <Card key={log.auditId} className="p-3 border text-xs space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className={cn("text-[10px] font-bold uppercase", actionTone)}>
                                {log.action}
                              </Badge>
                              <span className="font-medium text-foreground">{performedByName}</span>
                            </div>
                            <span className="text-[11px] text-muted-foreground">{formattedDate}</span>
                          </div>

                          {changes.length > 0 && (
                            <div className="rounded bg-muted/40 p-2.5 space-y-1.5 font-mono text-[11px]">
                              {changes.map(([field, diff]) => (
                                <div key={field} className="flex items-start justify-between gap-3 border-b border-border/40 pb-1.5 last:border-0 last:pb-0">
                                  <span className="font-semibold text-muted-foreground shrink-0 select-none">{field}:</span>
                                  <div className="text-right break-words flex-1 min-w-0 leading-relaxed">
                                    {diff?.old !== null && diff?.old !== undefined && diff?.old !== "" && (
                                      <span className="line-through text-red-500 mr-2 break-words">{String(diff.old)}</span>
                                    )}
                                    <span className="text-emerald-600 font-semibold break-words">{String(diff?.new ?? diff)}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground space-y-2">
                    <History className="h-6 w-6 mx-auto text-muted-foreground/50" />
                    <p className="font-medium text-foreground/80">No audit events recorded for this entry yet</p>
                    <p className="text-[11px] text-muted-foreground">
                      Created: {row.createdAt ? new Date(row.createdAt).toLocaleDateString() : "Initial sync"}
                      {row.updatedAt && ` · Updated: ${new Date(row.updatedAt).toLocaleDateString()}`}
                    </p>
                  </div>
                )}
              </TabsContent>
            )}
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function DetailGrid({ rows }: { rows: Array<[string, any]> }) {
  return (
    <Card className="divide-y border-border/70">
      {rows.map(([k, v], i) => (
        <div key={i} className="grid grid-cols-[180px_1fr] gap-3 px-4 py-3 text-sm">
          <span className="text-muted-foreground">{k}</span>
          <span className="font-medium">{renderSafe(v, "—")}</span>
        </div>
      ))}
    </Card>
  );
}

function buildDetailRows(master: MasterDef, r: MasterRow): Array<[string, any]> {
  const getSpecificRows = (): Array<[string, any]> => {
    if (master.key === "location") {
      const rawAreas = r.meta?.mainAreas || (typeof r.description === "string" ? r.description.split(/\s*[\+,]\s*/).filter(Boolean) : []);
      const mainAreas = Array.isArray(rawAreas) ? rawAreas : [String(rawAreas)];
      return [
        ["Code", <span className="font-mono">{r.code || "—"}</span>],
        ["Zone", r.name || "—"],
        ["Main Area", (
          <div className="flex flex-wrap gap-1.5 max-w-md">
            {mainAreas.length > 0 ? (
              mainAreas.map((area: string, idx: number) => (
                <Badge key={idx} variant="outline" className="bg-primary/15 text-primary border-primary/20 text-xs font-semibold px-2 py-0.5 rounded">
                  {area}
                </Badge>
              ))
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </div>
        )],
        ["Display Order", r.order ?? 10],
        ["Status", <StatusBadge tone={r.status === "Active" ? "success" : "muted"}>{r.status}</StatusBadge>],
        ["Default", r.isDefault ? "Yes" : "No"],
      ];
    }

    const isDiscount = master.key === "disc-type";
    const base: Array<[string, any]> = [
      ["Code", <span className="font-mono">{r.code || "—"}</span>],
      [isDiscount ? "Discount Name" : "Name", r.name || "—"],
      ["Description", r.description || "—"],
      ...(master.key === "num-series" ? [["Invoice Type", r.meta?.invoiceType ?? "Invoice"] as [string, any]] : []),
      ...(!isDiscount ? [["Display Order", r.order ?? 10] as [string, any]] : []),
      ["Status", <StatusBadge tone={r.status === "Active" ? "success" : "muted"}>{r.status}</StatusBadge>],
      ["Default", r.isDefault ? "Yes" : "No"],
    ];
    const m = r.meta ?? {};
    switch (master.kind) {
      case "product":
        return [
          ...base.filter(([k]) => k !== "Display Order"),
          ["SKU", m.sku || r.code || "—"],
          ["Brand", m.brand || m.brandName || "—"],
          ["Category", m.category || m.categoryName || "—"],
          ["Color", m.colorName || m.color || "—"],
          ["Barcode Option", m.barcodeOption === "manual" ? "Enter Manually" : "Auto Generate"],
          ["Barcode", m.barcode || "—"],
          ["MRP", formatMoney(m.mrp)],
          ["Selling Price", formatMoney(m.sell ?? m.sellPrice ?? m.price)],
          ["Cost", formatMoney(m.cost)],
          ["Tax", m.tax || (m.taxRate ? `${m.taxRate}%` : "—")],
          ["HSN", m.hsn || "—"],
          ["UoM", m.uom || m.unit || "—"],
          ["Warranty", m.warrantyMonths ? `${m.warrantyMonths} months` : "—"],
          ["Stock", m.stock ?? "—"],
          ["Reorder Level", m.reorderLevel ?? m.reorder ?? "—"],
          ["Referral Reward Type", m.referralRewardType || "Fixed Amount"],
          ["Referral Reward Value", m.referralRewardType === "Percentage" ? `${m.referralRewardValue || 0}%` : formatMoney(m.referralRewardValue || 0)],
        ];
      case "sparePart":
        return [
          ...base.filter(([k]) => k !== "Display Order"),
          ["SKU", m.sku || r.code || "—"],
          ["Parent / Compatible Product", m.parentProduct || m.productName || m.compatibleProduct || m.brand || "—"],
          ["Brand", m.brand || m.brandName || "—"],
          ["Category", m.category || m.categoryName || "—"],
          ["Color", m.colorName || m.color || "—"],
          ["Barcode Option", m.barcodeOption === "manual" ? "Enter Manually" : "Auto Generate"],
          ["Barcode", m.barcode || "—"],
          ["MRP", formatMoney(m.mrp)],
          ["Selling Price", formatMoney(m.sellPrice ?? m.price ?? m.sell)],
          ["Cost Price", formatMoney(m.cost)],
          ["Estimated Margin", (m.sellPrice ?? m.price) !== undefined && m.cost !== undefined && !isNaN(Number(m.sellPrice ?? m.price)) && !isNaN(Number(m.cost)) ? formatMoney(Number(m.sellPrice ?? m.price) - Number(m.cost)) : "—"],
          ["Tax Slab", m.tax || (m.taxRate ? `${m.taxRate}%` : "—")],
          ["HSN Code", m.hsn || "—"],
          ["Unit of Measurement (UoM)", m.uom || m.unit || "—"],
          ["Stock on Hand", m.stock ?? "—"],
          ["Reorder Alert Level", m.reorderLevel ?? m.reorder ?? "—"],
          ["Allow Negative Stock", m.negativeStockAllowed ? "Yes" : "No"],
          ["Renewal Period", m.renewalMonths ? `${m.renewalMonths} months (${m.renewalType || "Recurring"})` : "—"],
        ];
      case "barcode":
        return [
          ...base,
          ["Product SKU", m.productSku || "—"],
          ["Barcode", m.barcode || "—"],
          ["Barcode Type", m.type || "—"],
        ];
      case "productCategory":
        return [...base.filter(([k]) => k !== "Display Order"), ["HSN", m.hsn || "—"]];
      case "tax":
        return [
          ...base,
          ["Rate", m.rate !== undefined && m.rate !== null ? `${m.rate}%` : "—"],
          ["CGST", m.cgst !== undefined && m.cgst !== null ? `${m.cgst}%` : "—"],
          ["SGST", m.sgst !== undefined && m.sgst !== null ? `${m.sgst}%` : "—"],
          ["IGST", m.igst !== undefined && m.igst !== null ? `${m.igst}%` : "—"],
          ["Type", m.type || "—"],
          ["HSN", m.hsn || "—"],
        ];
      case "discount":
        return [
          ...base,
          ["Type", m.type || "—"],
          ["Value", m.type === "Flat" ? formatMoney(m.value) : `${m.value ?? 0}%`],
          ["Min Qty", m.minQty ?? "—"],
          ["Max Amount", formatMoney(m.maxAmount)],
          ["Applies To", m.appliesTo || "—"],
          ["Valid From", m.validFrom || "—"],
          ["Valid To", m.validTo || "—"],
        ];
      case "paymentMode":
        const pType = r.meta?.paymentType || (["Cash", "UPI", "Bank", "Card"].includes(r.name) ? r.name : "Cash");
        const baseDetail: Array<[string, any]> = [
          ["Code", <span className="font-mono">{r.code || "—"}</span>],
          ["Display Order", r.order ?? 10],
          ["Description", r.description || "—"],
          ["Status", <StatusBadge tone={r.status === "Active" ? "success" : "muted"}>{r.status}</StatusBadge>],
          ["Default", r.isDefault ? "Yes" : "No"],
          ["Payment Mode Name", r.name || "—"],
          ["Payment Type", <Badge variant="secondary">{pType}</Badge>],
          ["Currency", m.currency ?? "INR"],
        ];
        if (pType === "UPI") {
          return [...baseDetail, ["UPI ID", m.upiId ?? "—"]];
        }
        if (pType === "Bank") {
          return [
            ...baseDetail,
            ["Bank Name", m.bankName ?? "—"],
            ["Account Number", m.accountNo ?? "—"],
            ["IFSC Code", m.ifsc ?? "—"],
          ];
        }
        if (pType === "Card") {
          return [
            ...baseDetail,
            ["Gateway", m.gateway ?? "—"],
            ["Charge %", `${m.charge ?? 0}%`],
            ["Ledger Account", m.account || m.ledgerAccount || "—"],
            ["Instant Settlement", (m.instantSettlement ?? m.instant) ? "Yes" : "No"],
          ];
        }
        return baseDetail;
      case "warehouse":
        return [...base, ["Address", m.address || "—"], ["In-charge", m.incharge || "—"], ["Capacity", m.capacity || "—"]];
      case "amcPlan":
        return [
          ...base,
          ["Visits / year", m.visits ?? "—"],
          ["Price", formatMoney(m.price)],
          ["Coverage", m.coverage || "—"],
          ["Validity", m.validityMonths ? `${m.validityMonths} months` : "—"],
        ];
      case "template":
        return [...base, ["Channel", m.channel || "—"], ["Subject", m.subject || "—"], ["Body", <pre className="whitespace-pre-wrap font-sans">{m.body || "—"}</pre>]];
      case "supplier":
        return [
          ...base,
          ["Contact Person", m.contactPerson || "—"],
          ["Phone", m.phone || "—"],
          ["Email", m.email || "—"],
          ["Address", m.address || "—"],
          ["GSTIN", m.gstin || "—"],
          ["Supplier Type", m.supplierType || "—"],
        ];
      case "warranty":
        return [
          ...base,
          ["Duration Warranty", m.duration || "—"],
          ["Warranty Category", m.coverage || "—"],
          ["Service Visit", m.visits ? `${m.visits} visits` : "None"],
        ];
      case "serviceType":
        return [
          ...base,
          ["Standard Price", formatMoney(m.price)],
        ];
      case "designation":
      case "customerCategory":
      case "customerType":
      case "customerTag":
      case "leadStatus":
      case "brand":
      case "uom":
      case "employeeRole":
      case "skill":
      case "warrantyType":
      case "stockAdjustmentReason":
      case "expenseCategory":
      case "color":
        return base;
      case "leadSource":
        return [
          ...base,
          ["Reference Person", m.referencePerson ?? "—"],
          ["Contact Number", m.referencePhone ?? "—"],
        ];
      default:
        return base;
    }
  };

  const rows = getSpecificRows();
  const createdVal = r.createdAt || (r as any).createdDate || (r as any).created_at || (r as any).meta?.createdAt || (r as any).meta?.createdDate || "—";
  const updatedVal = r.updatedAt || (r as any).updatedDate || (r as any).updated_at || (r as any).meta?.updatedAt || (r as any).meta?.updatedDate || createdVal;

  return [
    ...rows.filter(([k]) => k !== "Created" && k !== "Updated"),
    ["Created", createdVal],
    ["Updated", updatedVal],
  ];
}

/* ---------------- Add / Edit sheet with type-specific fields ---------------- */

interface MasterFormData {
  code: string;
  name: string;
  description: string;
  order: number;
  color?: string;
  icon?: string;
  isDefault?: boolean;
  status: "Active" | "Inactive";
  mainAreas?: string[];
  referencePerson?: string;
  referencePhone?: string;
  meta: Record<string, any>;
  images?: string[];
}

function MasterFormSheet({ open, master, row, onClose, onSave }: {
  open: boolean;
  master: MasterDef;
  row?: MasterRow;
  onClose: () => void;
  onSave: (data: Partial<MasterRow>) => Promise<void>;
}) {
  const isEdit = !!row;
  const isProductish = master.kind === "product" || master.kind === "sparePart";
  const [submitting, setSubmitting] = useState(false);

  const getInitialData = (): MasterFormData => {
    let mainAreas: string[] = [];
    if (master.key === "location") {
      if (row?.meta?.mainAreas && Array.isArray(row.meta.mainAreas)) {
        mainAreas = row.meta.mainAreas;
      } else if (row?.description) {
        mainAreas = row.description.replace(/^Covers:\s*/i, "").split(/\s*[\+,]\s*/).filter(Boolean);
      } else {
        mainAreas = ["Central Area"];
      }
    }

    const initialMeta: Record<string, any> = { ...(row?.meta || {}) };
    if (initialMeta.brand && typeof initialMeta.brand === "object") {
      initialMeta.brandId = initialMeta.brandId || initialMeta.brand.id;
      initialMeta.brand = initialMeta.brand.name || initialMeta.brand.label || initialMeta.brand.code || "";
    }
    if (initialMeta.category && typeof initialMeta.category === "object") {
      initialMeta.categoryId = initialMeta.categoryId || initialMeta.category.id;
      initialMeta.category = initialMeta.category.name || initialMeta.category.label || initialMeta.category.code || "";
    }
    if (initialMeta.color && typeof initialMeta.color === "object") {
      initialMeta.colorId = initialMeta.colorId || initialMeta.color.id;
      initialMeta.color = initialMeta.color.name || initialMeta.color.color || initialMeta.color.hex || "";
    }
    if (initialMeta.warranty && typeof initialMeta.warranty === "object") {
      initialMeta.warrantyId = initialMeta.warrantyId || initialMeta.warranty.id;
      initialMeta.warranty = initialMeta.warranty.name || initialMeta.warranty.label || initialMeta.warranty.code || "";
    }
    if (initialMeta.warrantyType && typeof initialMeta.warrantyType === "object") {
      initialMeta.warrantyTypeId = initialMeta.warrantyTypeId || initialMeta.warrantyType.id;
      initialMeta.warrantyType = initialMeta.warrantyType.name || initialMeta.warrantyType.label || initialMeta.warrantyType.code || "";
    }
    if (initialMeta.parentProduct && typeof initialMeta.parentProduct === "object") {
      initialMeta.parentProductId = initialMeta.parentProductId || initialMeta.parentProduct.id;
      initialMeta.parentProduct = initialMeta.parentProduct.name || initialMeta.parentProduct.label || initialMeta.parentProduct.code || "";
    }

    let initialName = typeof row?.name === "object" && row?.name !== null ? ((row.name as any).name || (row.name as any).title || "") : (row?.name || "");
    if (master.kind === "paymentMode") {
      if (!initialMeta.paymentType) {
        initialMeta.paymentType = ["Cash", "UPI", "Bank", "Card"].includes(initialName) ? initialName : "Cash";
      }
      if (!initialName && !row) {
        initialName = "Cash";
      }
      if (!initialMeta.currency) {
        initialMeta.currency = "INR";
      }
    }

    return {
      code: row?.code || "",
      name: initialName,
      description: row?.description && row.description !== "—" ? row.description : "",
      order: row?.order ?? (master.rows.length + 1) * 10,
      color: row?.color || "#3B82F6",
      icon: (row?.meta?.icon as string) || "",
      isDefault: Boolean(row?.isDefault),
      status: row?.status || "Active",
      mainAreas: master.key === "location" ? mainAreas : undefined,
      referencePerson: master.kind === "leadSource" ? (row?.meta?.referencePerson || "") : undefined,
      referencePhone: master.kind === "leadSource" ? (row?.meta?.referencePhone || "") : undefined,
      meta: initialMeta,
      images: row?.images || [],
    };
  };

  const [formData, setFormData] = useState<MasterFormData>(getInitialData);

  useEffect(() => {
    if (open) {
      setFormData(getInitialData());
    }
  }, [open, row, master]);

  const updateField = <K extends keyof MasterFormData>(key: K, value: MasterFormData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const updateMeta = (key: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      meta: { ...prev.meta, [key]: value },
    }));
  };

  const handleSave = async () => {
    let finalName = formData.name.trim();
    if (!finalName && master.kind === "paymentMode") {
      finalName = (formData.meta?.paymentType as string) || "Cash";
    }
    if (!finalName) {
      toast.error("Please enter a name");
      return;
    }
    setSubmitting(true);
    try {
      let desc = formData.description;
      if (master.key === "location" && formData.mainAreas && formData.mainAreas.length > 0) {
        desc = `Covers: ${formData.mainAreas.join(", ")}`;
      }
      await onSave({
        code: isEdit && formData.code.trim() ? formData.code.trim() : undefined,
        name: finalName,
        description: desc,
        order: formData.order !== undefined && formData.order !== null && !isNaN(Number(formData.order)) ? Number(formData.order) : 10,
        color: formData.color,
        isDefault: Boolean(formData.isDefault),
        status: formData.status,
        mainAreas: master.key === "location" ? formData.mainAreas : undefined,
        referencePerson: master.kind === "leadSource" ? formData.referencePerson : undefined,
        referencePhone: master.kind === "leadSource" ? formData.referencePhone : undefined,
        meta: {
          ...formData.meta,
          ...(master.kind === "paymentMode" ? {
            paymentType: formData.meta?.paymentType || (["Cash", "UPI", "Bank", "Card"].includes(finalName) ? finalName : "Cash"),
          } : {}),
          ...(formData.icon ? { icon: formData.icon } : {}),
          ...(master.key === "location" && formData.mainAreas ? { mainAreas: formData.mainAreas } : {}),
          ...(master.kind === "leadSource" && formData.referencePerson ? { referencePerson: formData.referencePerson } : {}),
          ...(master.kind === "leadSource" && formData.referencePhone ? { referencePhone: formData.referencePhone } : {}),
        },
        images: formData.images,
      });
    } catch (err) {
      // Error handled in hook toast
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && !submitting && onClose()}>
      <SheetContent className="w-full sm:max-w-3xl overflow-y-auto p-0">
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {isEdit ? "Edit" : "New"} · {master.name}
              </div>
              <h2 className="mt-1 text-lg font-semibold">
                {isEdit ? row!.name : `Add ${shortName(master)}`}
              </h2>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
              <Button onClick={handleSave} disabled={submitting} className="gap-1.5 font-semibold">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEdit ? "Save changes" : `Create ${shortName(master)}`}
              </Button>
            </div>
          </div>
        </div>

        <div className="px-6 py-5">
          {isProductish ? (
            <Tabs defaultValue="basics">
              <TabsList className="w-full justify-start overflow-x-auto h-auto py-1 flex-nowrap shrink-0 scrollbar-none">
                <TabsTrigger value="basics">Basics</TabsTrigger>
                <TabsTrigger value="media">Images</TabsTrigger>
                {master.kind === "product" && <TabsTrigger value="pricing">Pricing & Tax</TabsTrigger>}
                {master.kind === "product" && <TabsTrigger value="inventory">Inventory</TabsTrigger>}
                {master.kind === "product" && <TabsTrigger value="specs">Specs & Warranty</TabsTrigger>}
                {master.kind === "product" && <TabsTrigger value="referral">Referral</TabsTrigger>}
                {master.kind === "sparePart" && <TabsTrigger value="pricing">Pricing & Stock</TabsTrigger>}
                {master.kind === "sparePart" && <TabsTrigger value="inventory">Inventory</TabsTrigger>}
                {master.kind === "sparePart" && <TabsTrigger value="specs">Specs & Renewal Period</TabsTrigger>}
              </TabsList>

              <TabsContent value="basics" className="mt-4">
                {master.kind === "sparePart" ? (
                  <SparePartBasicsForm master={master} row={row} formData={formData} updateField={updateField} updateMeta={updateMeta} />
                ) : (
                  <ProductBasicsForm master={master} row={row} formData={formData} updateField={updateField} updateMeta={updateMeta} />
                )}
              </TabsContent>
              <TabsContent value="media" className="mt-4">
                <ImageGallery />
              </TabsContent>
              <TabsContent value="pricing" className="mt-4">
                {master.kind === "product" ? (
                  <ProductPricingForm row={row} formData={formData} updateMeta={updateMeta} />
                ) : (
                  <SparePricingForm row={row} formData={formData} updateMeta={updateMeta} />
                )}
              </TabsContent>
              {(master.kind === "product" || master.kind === "sparePart") && (
                <TabsContent value="inventory" className="mt-4"><ProductInventoryForm row={row} master={master} formData={formData} updateMeta={updateMeta} /></TabsContent>
              )}
              {master.kind === "product" && (
                <TabsContent value="specs" className="mt-4"><ProductSpecsForm row={row} formData={formData} updateMeta={updateMeta} /></TabsContent>
              )}
              {master.kind === "product" && (
                <TabsContent value="referral" className="mt-4"><ReferralForm row={row} formData={formData} updateMeta={updateMeta} /></TabsContent>
              )}
              {master.kind === "sparePart" && (
                <TabsContent value="specs" className="mt-4"><SparePartSpecsForm row={row} formData={formData} updateMeta={updateMeta} /></TabsContent>
              )}
            </Tabs>
          ) : (
            <div className="space-y-6">
              {master.key === "location" ? (
                <LocationForm row={row} master={master} formData={formData} updateField={updateField} />
              ) : master.key === "pay-mode" ? (
                <PaymentModeFormLayout row={row} master={master} formData={formData} updateField={updateField} updateMeta={updateMeta} />
              ) : master.kind === "tax" ? (
                <TaxForm row={row} formData={formData} updateMeta={updateMeta} />
              ) : master.kind === "barcode" ? (
                <BarcodeForm row={row} master={master} formData={formData} updateField={updateField} updateMeta={updateMeta} />
              ) : master.kind === "discount" ? (
                <DiscountForm row={row} formData={formData} updateMeta={updateMeta} />
              ) : master.kind === "warehouse" ? (
                <WarehouseForm row={row} formData={formData} updateMeta={updateMeta} />
              ) : master.kind === "amcPlan" ? (
                <AmcPlanForm row={row} master={master} formData={formData} updateField={updateField} updateMeta={updateMeta} />
              ) : master.kind === "template" ? (
                <TemplateForm row={row} formData={formData} updateMeta={updateMeta} />
              ) : master.kind === "productCategory" ? (
                <CategoryForm row={row} master={master} formData={formData} updateField={updateField} updateMeta={updateMeta} />
              ) : master.kind === "supplier" ? (
                <SupplierForm row={row} master={master} formData={formData} updateField={updateField} updateMeta={updateMeta} />
              ) : master.kind === "warranty" ? (
                <WarrantyForm row={row} master={master} formData={formData} updateField={updateField} updateMeta={updateMeta} />
              ) : master.kind === "serviceType" ? (
                <ServiceTypeForm row={row} master={master} formData={formData} updateField={updateField} updateMeta={updateMeta} />
              ) : master.kind === "leadSource" ? (
                <LeadSourceForm row={row} master={master} formData={formData} updateField={updateField} />
              ) : (
                <GenericBasicsForm master={master} row={row} formData={formData} updateField={updateField} updateMeta={updateMeta} />
              )}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ---------- form fragments ---------- */

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card className="border-border/70 p-4 shadow-[var(--shadow-elegant)]">
      <div className="mb-3">
        <div className="text-sm font-semibold">{title}</div>
        {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
      </div>
      <div className="space-y-3">{children}</div>
    </Card>
  );
}

function ToggleRow({
  label,
  hint,
  defaultChecked,
  checked,
  onCheckedChange,
}: {
  label: string;
  hint?: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-md border bg-muted/20 p-3">
      <div>
        <div className="text-sm font-medium">{label}</div>
        {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
      </div>
      <Switch
        defaultChecked={defaultChecked}
        checked={checked}
        onCheckedChange={onCheckedChange}
      />
    </div>
  );
}

function MasterCodeField({ code, isEdit }: { code?: string; isEdit?: boolean }) {
  const hasCode = Boolean(isEdit && code && code !== "Auto-generated");

  return (
    <Field label="Code">
      <div className="relative">
        <Input
          value={hasCode ? code : "Auto-generated"}
          disabled
          className="bg-muted/50 font-mono cursor-not-allowed text-muted-foreground pr-14"
        />
        {!hasCode && (
          <Badge
            variant="secondary"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20 pointer-events-none"
          >
            Auto
          </Badge>
        )}
      </div>
    </Field>
  );
}

function GenericBasicsForm({
  master,
  row,
  formData,
  updateField,
  updateMeta,
}: {
  master: MasterDef;
  row?: MasterRow;
  formData: MasterFormData;
  updateField: <K extends keyof MasterFormData>(key: K, value: MasterFormData[K]) => void;
  updateMeta: (key: string, value: any) => void;
}) {
  const isDiscount = master.key === "disc-type";
  const nameLabel =
    master.kind === "skill" ? "Expert in" :
    master.kind === "employeeRole" ? "Role" :
    master.kind === "warrantyType" ? "Warranty Type" :
    master.kind === "stockAdjustmentReason" ? "Adjustment Type" :
    master.kind === "expenseCategory" ? "Expense Type" :
    master.kind === "color" ? "Color Name" :
    master.kind === "designation" ? "Designation Name" :
    master.kind === "uom" ? "Unit Name" :
    master.kind === "brand" ? "Brand Name" :
    master.kind === "customerCategory" ? "Category Name" :
    master.kind === "customerType" ? "Customer Type Name" :
    master.kind === "customerTag" ? "Customer Tag Name" :
    master.kind === "leadStatus" ? "Lead Status Name" :
    isDiscount ? "Discount Name" : "Name";

  return (
    <Section title={`${shortName(master)} Configuration`} hint="Required for master entry">
      <div className="grid grid-cols-3 gap-3">
        <MasterCodeField code={row?.code || formData.code} isEdit={Boolean(row?.code)} />
        <Field label={nameLabel} required>
          <Input
            placeholder={`e.g. New ${shortName(master).toLowerCase()}`}
            value={formData.name}
            onChange={(e) => updateField("name", e.target.value)}
          />
        </Field>
        <Field label="Display Order">
          <Input
            type="number"
            placeholder="10"
            value={formData.order ?? 10}
            onChange={(e) => updateField("order", Number(e.target.value))}
          />
        </Field>
      </div>
      {master.key === "num-series" && (
        <Field label="Invoice Type">
          <Select
            value={formData.meta?.invoiceType || "Invoice"}
            onValueChange={(val) => updateMeta("invoiceType", val)}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {["Invoice", "Quotation", "Service", "Purchase"].map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
      <Field label="Description">
        <Textarea
          rows={3}
          placeholder="Short description shown in dropdowns"
          value={formData.description}
          onChange={(e) => updateField("description", e.target.value)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Color">
          <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
            <Palette className="h-4 w-4 text-muted-foreground" />
            <input
              type="color"
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-6 w-10 cursor-pointer bg-transparent"
            />
            <Input
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-7 border-0 bg-transparent p-0 text-xs font-mono"
            />
          </div>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <ToggleRow
          label="Set as default"
          hint="Auto-selected in every new form"
          checked={formData.isDefault}
          onCheckedChange={(checked) => updateField("isDefault", checked)}
        />
        <ToggleRow
          label="Active"
          hint="Show in all dropdowns"
          checked={formData.status === "Active"}
          onCheckedChange={(checked) => updateField("status", checked ? "Active" : "Inactive")}
        />
      </div>
    </Section>
  );
}

interface SearchableOption {
  id?: string;
  name: string;
  code?: string;
  sku?: string;
  color?: string;
  price?: number;
  [key: string]: any;
}

function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  loading = false,
  emptyText = "No results found",
  allowClear = false,
  className,
}: {
  value?: any;
  onChange: (val: string, option?: SearchableOption) => void;
  options: SearchableOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  loading?: boolean;
  emptyText?: string;
  allowClear?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const rawValStr = useMemo(() => {
    if (value === undefined || value === null) return "";
    if (typeof value === "string") return value;
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    if (typeof value === "object") {
      return value.name || value.label || value.title || value.code || value.id || "";
    }
    return String(value || "");
  }, [value]);

  const filtered = useMemo(() => {
    if (!search.trim()) return options;
    const q = search.toLowerCase().trim();
    return options.filter((opt: any) => {
      const optName = typeof opt?.name === "string" ? opt.name : (typeof opt?.name === "object" && opt?.name !== null ? (opt.name.name || opt.name.code || "") : String(opt?.name || ""));
      const optCode = typeof opt?.code === "string" ? opt.code : String(opt?.code || "");
      const optSku = typeof opt?.sku === "string" ? opt.sku : String(opt?.sku || "");
      return (
        optName.toLowerCase().includes(q) ||
        (optCode && optCode.toLowerCase().includes(q)) ||
        (optSku && optSku.toLowerCase().includes(q))
      );
    });
  }, [options, search]);

  const selectedOption = useMemo(
    () =>
      options.find((opt) => {
        if (!opt) return false;
        if (opt.name === rawValStr || opt.id === rawValStr || opt.code === rawValStr) return true;
        if (typeof value === "object" && value !== null) {
          if (opt.id && value.id && opt.id === value.id) return true;
          if (opt.name && value.name && opt.name === value.name) return true;
          if (opt.code && value.code && opt.code === value.code) return true;
        }
        return false;
      }),
    [options, rawValStr, value]
  );

  const displayText = selectedOption?.name ? String(selectedOption.name) : (rawValStr ? String(rawValStr) : placeholder);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "w-full justify-between font-normal text-left h-9 px-3 bg-background border-input hover:bg-muted/50",
            !rawValStr && "text-muted-foreground",
            className
          )}
        >
          <div className="flex items-center gap-2 truncate flex-1 min-w-0">
            {selectedOption?.color && (
              <span
                className="h-2.5 w-2.5 rounded-full border border-border/60 shrink-0"
                style={{ backgroundColor: selectedOption.color }}
              />
            )}
            <span className="truncate">{displayText}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0 ml-2 text-muted-foreground">
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
            ) : (
              <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
            )}
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] min-w-[220px] p-0 shadow-lg z-[100]" align="start">
        <div className="p-2 border-b">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-8 pl-8 text-xs bg-muted/30 focus-visible:ring-1"
              autoFocus
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
        <div className="max-h-[220px] overflow-y-auto p-1 space-y-0.5 text-xs">
          {allowClear && rawValStr && (
            <div
              onClick={() => {
                onChange("");
                setOpen(false);
                setSearch("");
              }}
              className="flex items-center justify-between px-2.5 py-1.5 rounded text-muted-foreground hover:bg-muted cursor-pointer transition-colors"
            >
              <span>— None / Clear —</span>
            </div>
          )}
          {loading ? (
            <div className="py-6 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              <span>Loading options...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">
              {emptyText}
            </div>
          ) : (
            filtered.map((opt: any) => {
              const optName = typeof opt?.name === "object" && opt?.name !== null ? (opt.name.name || opt.name.code || "") : String(opt?.name || "");
              const optSku = typeof opt?.sku === "object" && opt?.sku !== null ? (opt.sku.sku || opt.sku.code || "") : opt?.sku ? String(opt.sku) : undefined;
              const isSelected =
                optName === rawValStr ||
                opt.id === rawValStr ||
                (selectedOption && (opt.id === selectedOption.id || opt.name === selectedOption.name));
              return (
                <div
                  key={opt.id || optName}
                  onClick={() => {
                    onChange(optName, opt);
                    setOpen(false);
                    setSearch("");
                  }}
                  className={cn(
                    "flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer transition-colors text-xs",
                    isSelected
                      ? "bg-primary/10 text-primary font-medium"
                      : "hover:bg-muted text-foreground"
                  )}
                >
                  <div className="flex items-center gap-2 truncate flex-1 min-w-0 mr-2">
                    {opt.color && (
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-border/60 shrink-0"
                        style={{ backgroundColor: opt.color }}
                      />
                    )}
                    <span className="truncate">{optName}</span>
                    {optSku && (
                      <span className="text-[10px] font-mono text-muted-foreground truncate">
                        ({optSku})
                      </span>
                    )}
                  </div>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                </div>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ProductBasicsForm({
  master,
  row,
  formData,
  updateField,
  updateMeta,
}: {
  master: MasterDef;
  row?: MasterRow;
  formData: MasterFormData;
  updateField: <K extends keyof MasterFormData>(key: K, value: MasterFormData[K]) => void;
  updateMeta: (key: string, value: any) => void;
}) {
  const { brands, colors, categories, products, loading: loadingOptions } = useMasterOptions([
    "brands",
    "colors",
    "product-categories",
    "products",
  ]);

  const generatedBarcode = useMemo(() => {
    if (formData.meta?.barcode) return formData.meta.barcode;
    const randomDigits = Math.floor(100000000000 + Math.random() * 900000000000);
    return `BC${randomDigits}`;
  }, [formData.meta?.barcode]);

  const barcodeOption = formData.meta?.barcodeOption || "auto";
  const barcode = formData.meta?.barcode || (barcodeOption === "manual" ? "" : generatedBarcode);

  return (
    <div className="space-y-4">
      <Section title="Product identity" hint="Core naming and classification">
        <div className="grid grid-cols-2 gap-3">
          <Field label="SKU" required>
            <Input
              placeholder="AP-X7-8L"
              value={formData.meta?.sku || ""}
              onChange={(e) => updateMeta("sku", e.target.value)}
            />
          </Field>
          <MasterCodeField code={row?.code || formData.code} isEdit={Boolean(row?.code)} />
        </div>
        <Field label={(master.kind as string) === "sparePart" ? "Spare part name" : "Product name"} required>
          <Input
            placeholder="AquaPure X7"
            value={formData.name}
            onChange={(e) => updateField("name", e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3 border-t pt-3 mt-3">
          <Field label="Barcode Assignment">
            <Select
              value={barcodeOption}
              onValueChange={(val: "auto" | "manual") => {
                updateMeta("barcodeOption", val);
                if (val === "auto") {
                  updateMeta("barcode", generatedBarcode);
                } else {
                  updateMeta("barcode", "");
                }
              }}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Auto Generate (Unique ERP Code)</SelectItem>
                <SelectItem value="manual">Enter Manually (Manufacturer Barcode)</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Barcode Value" required>
            <Input
              value={barcode}
              onChange={(e) => updateMeta("barcode", e.target.value)}
              disabled={barcodeOption === "auto"}
              placeholder={barcodeOption === "auto" ? "ERP Auto-generated" : "Enter manufacturer UPC/EAN"}
            />
          </Field>
        </div>
        <div className={master.kind === "product" ? "grid grid-cols-3 gap-3" : "grid grid-cols-2 gap-3"}>
          {master.kind === "product" && (
            <>
              <Field label="Brand" required>
                <SearchableSelect
                  value={formData.meta?.brand || ""}
                  placeholder={loadingOptions ? "Loading brands..." : "Select brand"}
                  searchPlaceholder="Search brand..."
                  loading={loadingOptions}
                  options={brands}
                  onChange={(val, opt) => {
                    updateMeta("brand", val);
                    updateMeta("brandId", opt?.id);
                  }}
                />
              </Field>
              <Field label="Category" required>
                <SearchableSelect
                  value={formData.meta?.category || ""}
                  placeholder={loadingOptions ? "Loading categories..." : "Select category"}
                  searchPlaceholder="Search category..."
                  loading={loadingOptions}
                  options={categories}
                  onChange={(val, opt) => {
                    updateMeta("category", val);
                    updateMeta("categoryId", opt?.id);
                  }}
                />
              </Field>
              <Field label="Color">
                <Select
                  value={
                    colors.find(
                      (c) =>
                        c.name?.toLowerCase() === (formData.meta?.color || formData.color || "").toLowerCase() ||
                        c.color?.toLowerCase() === (formData.meta?.color || formData.color || "").toLowerCase() ||
                        c.id === formData.meta?.colorId ||
                        c.id === (formData.meta?.color || formData.color)
                    )?.name || formData.meta?.color || formData.color || ""
                  }
                  onValueChange={(val) => {
                    updateMeta("color", val);
                    const matched = colors.find((c) => c.name === val);
                    if (matched) {
                      updateMeta("colorId", matched.id);
                      if (matched.color) updateMeta("colorHex", matched.color);
                      updateField("color", matched.color || val);
                    } else {
                      updateField("color", val);
                    }
                  }}
                >
                  <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading colors..." : "Select color"} /></SelectTrigger>
                  <SelectContent>
                    {colors.map((c) => (
                      <SelectItem key={c.id || c.name} value={c.name}>
                        <div className="flex items-center gap-2">
                          {c.color && (
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-border/80 shadow-xs shrink-0"
                              style={{ backgroundColor: c.color }}
                            />
                          )}
                          <span>{c.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </>
          )}
          {(master.kind as string) === "sparePart" && (
            <Field label="Parent product" required>
              <SearchableSelect
                value={formData.meta?.parentProduct || ""}
                placeholder="Select parent product"
                searchPlaceholder="Search parent product..."
                options={products}
                onChange={(val) => updateMeta("parentProduct", val)}
              />
            </Field>
          )}
        </div>
        <Field label="Short description">
          <Textarea
            rows={3}
            value={formData.description}
            onChange={(e) => updateField("description", e.target.value)}
            placeholder="Marketing tagline shown on cards and quotes"
          />
        </Field>
        <div className={master.kind === "product" ? "grid grid-cols-1 gap-3" : "grid grid-cols-2 gap-3"}>
          {master.kind !== "product" && (
            <ToggleRow
              label="Set as default"
              checked={formData.isDefault}
              onCheckedChange={(checked) => updateField("isDefault", checked)}
            />
          )}
          <ToggleRow
            label="Active"
            checked={formData.status === "Active"}
            onCheckedChange={(checked) => updateField("status", checked ? "Active" : "Inactive")}
          />
        </div>
      </Section>
    </div>
  );
}

function ImageGallery({ readOnly }: { readOnly?: boolean } = {}) {
  const [images, setImages] = useState<{ id: number; hue: number }[]>([
    { id: 1, hue: 210 }, { id: 2, hue: 145 }, { id: 3, hue: 35 },
  ]);
  return (
    <Section title="Product images" hint="Drag & drop or click to upload. First image is used as primary.">
      {!readOnly && (
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/20 p-8 transition hover:border-primary/60 hover:bg-primary/5">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary"><Upload className="h-6 w-6" /></div>
          <div className="text-sm font-medium">Drop images here or <span className="text-primary underline">browse</span></div>
          <div className="text-xs text-muted-foreground">PNG, JPG, WEBP up to 10 MB · up to 8 images</div>
          <input type="file" multiple accept="image/*" className="hidden" onChange={() => setImages((prev) => [...prev, { id: Date.now(), hue: Math.random() * 360 }])} />
        </label>
      )}
      <div className="grid grid-cols-4 gap-3">
        {images.map((img, i) => (
          <div key={img.id} className="group relative aspect-square overflow-hidden rounded-lg border">
            <div className="grid h-full w-full place-items-center" style={{ background: `linear-gradient(135deg, hsl(${img.hue} 65% 55%), hsl(${img.hue} 65% 40%))` }}>
              <Package className="h-10 w-10 text-white/90" />
            </div>
            {i === 0 && <Badge className="absolute left-1.5 top-1.5 h-5 text-[9px]">PRIMARY</Badge>}
            {!readOnly && (
              <button
                type="button"
                onClick={() => setImages((prev) => prev.filter((x) => x.id !== img.id))}
                className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-background/90 text-destructive opacity-0 shadow transition group-hover:opacity-100"
              ><X className="h-3.5 w-3.5" /></button>
            )}
          </div>
        ))}
        {!readOnly && images.length < 8 && (
          <label className="grid aspect-square cursor-pointer place-items-center rounded-lg border-2 border-dashed border-border bg-muted/20 text-muted-foreground transition hover:border-primary/60 hover:text-primary">
            <div className="flex flex-col items-center gap-1"><ImagePlus className="h-6 w-6" /><span className="text-xs">Add</span></div>
            <input type="file" accept="image/*" className="hidden" onChange={() => setImages((prev) => [...prev, { id: Date.now(), hue: Math.random() * 360 }])} />
          </label>
        )}
      </div>
    </Section>
  );
}

function ProductPricingForm({
  row,
  formData,
  updateMeta,
}: {
  row?: MasterRow;
  formData: MasterFormData;
  updateMeta: (key: string, value: any) => void;
}) {
  const { taxes, units, loading: loadingOptions } = useMasterOptions(["taxes", "units"]);
  const mrp = formData.meta?.mrp ?? "";
  const sell = formData.meta?.sell ?? formData.meta?.price ?? "";
  const cost = formData.meta?.cost ?? "";

  return (
    <div className="space-y-4">
      <Section title="Pricing" hint="MRP, selling price and cost drive margins and quotes">
        <div className="grid grid-cols-3 gap-3">
          <Field label="MRP (₹)" required>
            <Input
              type="number"
              placeholder="e.g. 22500"
              value={mrp}
              onChange={(e) => updateMeta("mrp", e.target.value === "" ? "" : Number(e.target.value))}
            />
          </Field>
          <Field label="Selling Price (₹)" required>
            <Input
              type="number"
              placeholder="e.g. 18500"
              value={sell}
              onChange={(e) => {
                const v = e.target.value === "" ? "" : Number(e.target.value);
                updateMeta("sell", v);
                updateMeta("price", v);
              }}
            />
          </Field>
          <Field label="Cost (₹)" required>
            <Input
              type="number"
              placeholder="e.g. 12200"
              value={cost}
              onChange={(e) => updateMeta("cost", e.target.value === "" ? "" : Number(e.target.value))}
            />
          </Field>
        </div>
        <div className="rounded-md border bg-muted/20 p-3 text-xs">
          Estimated margin: <span className="font-semibold text-success">
            {sell !== "" && cost !== "" ? `₹${(Number(sell) - Number(cost)).toLocaleString("en-IN")}` : "—"}
          </span> · {Number(sell) > 0 && cost !== "" ? Math.round(((Number(sell) - Number(cost)) / Number(sell)) * 100) : 0}%
        </div>
      </Section>
      <Section title="Tax & HSN">
        <div className="grid grid-cols-3 gap-3">
          <Field label="Tax slab" required>
            <Select
              value={formData.meta?.tax || ""}
              onValueChange={(val) => {
                updateMeta("tax", val);
                const matched = taxes.find((t) => t.name === val);
                if (matched) {
                  updateMeta("taxId", matched.id);
                  if (matched.rate !== undefined) updateMeta("taxRate", matched.rate);
                }
              }}
            >
              <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading tax slabs..." : "Select tax slab"} /></SelectTrigger>
              <SelectContent>
                {taxes.map((t) => (
                  <SelectItem key={t.id || t.name} value={t.name}>{t.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="HSN code">
            <Input
              placeholder="e.g. 8421"
              value={formData.meta?.hsn || ""}
              onChange={(e) => updateMeta("hsn", e.target.value)}
            />
          </Field>
          <Field label="UoM">
            <Select
              value={formData.meta?.uom || ""}
              onValueChange={(val) => {
                updateMeta("uom", val);
                const matched = units.find((u) => u.name === val);
                if (matched) updateMeta("unitId", matched.id);
              }}
            >
              <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading units..." : "Select UoM"} /></SelectTrigger>
              <SelectContent>
                {units.map((u) => (
                  <SelectItem key={u.id || u.name} value={u.name}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </Section>
    </div>
  );
}

function ProductInventoryForm({
  row,
  master,
  formData,
  updateMeta,
}: {
  row?: MasterRow;
  master?: MasterDef;
  formData: MasterFormData;
  updateMeta: (key: string, value: any) => void;
}) {
  return (
    <Section title="Inventory" hint="Opening stock and reorder configuration">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Opening stock">
          <Input
            type="number"
            placeholder="0"
            value={formData.meta?.stock ?? ""}
            onChange={(e) => updateMeta("stock", e.target.value === "" ? "" : Number(e.target.value))}
          />
        </Field>
        <Field label="Reorder level">
          <Input
            type="number"
            placeholder="e.g. 5"
            value={formData.meta?.reorder ?? ""}
            onChange={(e) => updateMeta("reorder", e.target.value === "" ? "" : Number(e.target.value))}
          />
        </Field>
      </div>
      <ToggleRow
        label="Allow negative stock"
        checked={Boolean(formData.meta?.allowNegative)}
        onCheckedChange={(checked) => updateMeta("allowNegative", checked)}
      />
    </Section>
  );
}

function ProductSpecsForm({
  row,
  formData,
  updateMeta,
}: {
  row?: MasterRow;
  formData: MasterFormData;
  updateMeta: (key: string, value: any) => void;
}) {
  const { spareParts, warranties, warrantyTypes, loading: loadingOptions } = useMasterOptions([
    "spare-parts",
    "warranties",
    "warranty-types",
  ]);

  const rawSpecs = formData.meta?.specs;
  const specs: Array<[string, string]> = useMemo(() => {
    if (Array.isArray(rawSpecs) && rawSpecs.length > 0) {
      return rawSpecs.map((item: any) => {
        if (Array.isArray(item)) {
          const k = typeof item[0] === "object" && item[0] !== null ? (item[0].name || item[0].key || "") : String(item[0] ?? "");
          const v = typeof item[1] === "object" && item[1] !== null ? (item[1].name || item[1].value || "") : String(item[1] ?? "");
          return [k, v] as [string, string];
        }
        if (item && typeof item === "object") {
          return [String(item.key || item.label || item.name || ""), String(item.value || item.val || "")] as [string, string];
        }
        return ["", String(item ?? "")] as [string, string];
      });
    }
    if (rawSpecs && typeof rawSpecs === "object") {
      return Object.entries(rawSpecs).map(([k, v]) => [
        String(k),
        typeof v === "object" && v !== null ? String((v as any).name || (v as any).value || "") : String(v ?? "")
      ] as [string, string]);
    }
    return [["", ""]];
  }, [rawSpecs]);

  const setSpecs = (newSpecs: Array<[string, string]>) => updateMeta("specs", newSpecs);

  const rawSpares = formData.meta?.spares;
  const spares: Array<[string, number, number]> = useMemo(() => {
    if (Array.isArray(rawSpares) && rawSpares.length > 0) {
      return rawSpares.map((sp: any) => {
        if (Array.isArray(sp)) {
          const sName = typeof sp[0] === "object" && sp[0] !== null ? (sp[0].name || sp[0].label || sp[0].code || "") : String(sp[0] || "");
          return [sName, Number(sp[1]) || 1, Number(sp[2]) || 12] as [string, number, number];
        }
        if (sp && typeof sp === "object") {
          const sName = sp.name || sp.sparePartName || sp.label || sp.code || "";
          return [sName, Number(sp.quantity || sp.qty || 1), Number(sp.warrantyMonths || sp.warranty || 12)] as [string, number, number];
        }
        return [String(sp || ""), 1, 12] as [string, number, number];
      });
    }
    return [["", 1, 12]];
  }, [rawSpares]);

  const setSpares = (newSpares: Array<[string, number, number]>) => updateMeta("spares", newSpares);

  const rawWrtInput = formData.meta?.warranty || (formData.meta?.warrantyMonths ? `${formData.meta.warrantyMonths} Months` : "");
  const rawWrtStr = typeof rawWrtInput === "object" && rawWrtInput !== null ? (rawWrtInput.name || rawWrtInput.label || rawWrtInput.code || "") : String(rawWrtInput || "");
  const matchedWarranty = warranties.find(w => w.name?.toLowerCase() === rawWrtStr.toLowerCase() || w.id === rawWrtStr || w.id === formData.meta?.warrantyId || w.code?.toLowerCase() === rawWrtStr.toLowerCase() || (formData.meta?.warrantyMonths && w.meta?.warrantyMonths === Number(formData.meta.warrantyMonths)));
  const rawWarrantyVal = matchedWarranty?.name || rawWrtStr;

  const rawWtyInput = formData.meta?.warrantyType || "Manufacturer";
  const rawWtyStr = typeof rawWtyInput === "object" && rawWtyInput !== null ? (rawWtyInput.name || rawWtyInput.label || rawWtyInput.code || "") : String(rawWtyInput || "");
  const matchedWty = warrantyTypes.find(wt => wt.name?.toLowerCase() === rawWtyStr.toLowerCase() || wt.id === rawWtyStr || wt.id === formData.meta?.warrantyTypeId || wt.code?.toLowerCase() === rawWtyStr.toLowerCase());
  const rawWarrantyTypeVal = matchedWty?.name || rawWtyStr || "Manufacturer";

  return (
    <div className="space-y-4">
      <Section title="Specifications" hint="Repeatable key-value pairs shown on quotes and product page">
        <div className="space-y-2">
          {specs.map((s, i) => (
            <div key={i} className="grid grid-cols-[1fr_1.5fr_auto] gap-2">
              <Input
                placeholder="Key (e.g. Capacity)"
                value={s[0]}
                onChange={(e) => setSpecs(specs.map((x, j) => j === i ? [e.target.value, x[1]] : x))}
              />
              <Input
                placeholder="Value (e.g. 8 L)"
                value={s[1]}
                onChange={(e) => setSpecs(specs.map((x, j) => j === i ? [x[0], e.target.value] : x))}
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSpecs(specs.filter((_, j) => j !== i))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => setSpecs([...specs, ["", ""]])}>
            <Plus className="h-4 w-4" />Add spec
          </Button>
        </div>
      </Section>

      <Section title="Spare Parts" hint="Select compatible spare parts, quantities and warranty coverage for this product">
        <div className="space-y-3">
          {spares.map((sp, i) => (
            <div key={i} className="grid grid-cols-[2fr_1fr_1fr_auto] gap-2 items-end">
              <Field label="Spare Part">
                <SearchableSelect
                  value={sp[0] || ""}
                  placeholder="Select spare part"
                  searchPlaceholder="Search spare part name, SKU..."
                  options={spareParts}
                  allowClear
                  onChange={(val) => setSpares(spares.map((x, j) => (j === i ? [val, x[1], x[2]] : x)))}
                />
              </Field>
              <Field label="Quantity">
                <Input
                  type="number"
                  min="1"
                  placeholder="Qty"
                  value={sp[1]}
                  onChange={(e) => setSpares(spares.map((x, j) => j === i ? [x[0], Number(e.target.value), x[2]] : x))}
                />
              </Field>
              <Field label="Warranty (Months)">
                <Input
                  type="number"
                  min="0"
                  placeholder="Warranty (Months)"
                  value={sp[2]}
                  onChange={(e) => setSpares(spares.map((x, j) => j === i ? [x[0], x[1], Number(e.target.value)] : x))}
                />
              </Field>
              <div className="pb-1.5">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSpares(spares.filter((_, j) => j !== i))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => setSpares([...spares, ["", 1, 12]])}>
            <Plus className="h-4 w-4 mr-1" /> Add spare part
          </Button>
        </div>
      </Section>

      <Section title="Warranty" hint="Standard coverage duration and classification">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Warranty">
            <SearchableSelect
              value={rawWarrantyVal}
              placeholder={loadingOptions ? "Loading warranties..." : "Select warranty"}
              searchPlaceholder="Search warranty plan..."
              loading={loadingOptions}
              options={warranties}
              allowClear
              onChange={(val, opt) => {
                updateMeta("warranty", val);
                updateMeta("warrantyId", opt?.id);
                const months = opt?.meta?.warrantyMonths;
                if (months !== undefined && months !== null) {
                  updateMeta("warrantyMonths", Number(months));
                } else if (val) {
                  const match = val.match(/(\d+)\s*(year|yr|month|mo)/i);
                  if (match) {
                    const num = Number(match[1]);
                    updateMeta("warrantyMonths", match[2].toLowerCase().startsWith("y") ? num * 12 : num);
                  }
                } else {
                  updateMeta("warrantyMonths", undefined);
                }
              }}
            />
          </Field>
          <Field label="Warranty Type">
            <SearchableSelect
              value={rawWarrantyTypeVal}
              placeholder={loadingOptions ? "Loading warranty types..." : "Select warranty type"}
              searchPlaceholder="Search warranty type..."
              loading={loadingOptions}
              options={warrantyTypes}
              allowClear
              onChange={(val, opt) => {
                updateMeta("warrantyType", val);
                updateMeta("warrantyTypeId", opt?.id);
              }}
            />
          </Field>
        </div>
      </Section>
    </div>
  );
}

function ReferralForm({
  row,
  formData,
  updateMeta,
}: {
  row?: MasterRow;
  formData: MasterFormData;
  updateMeta: (key: string, value: any) => void;
}) {
  const rewardType = formData.meta?.referralRewardType || "Fixed Amount";
  const rewardValue = formData.meta?.referralRewardValue ?? 0;

  return (
    <Section title="Referral Settings" hint="Configure referral reward details for this product">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Reward Type" required>
          <Select
            value={rewardType}
            onValueChange={(val) => updateMeta("referralRewardType", val)}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Fixed Amount">Fixed Amount</SelectItem>
              <SelectItem value="Percentage">Percentage (%)</SelectItem>
            </SelectContent>
          </Select>
        </Field>

        <Field label={rewardType === "Percentage" ? "Reward Value (%)" : "Reward Value (₹)"} required>
          <div className="relative">
            {rewardType !== "Percentage" && (
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
            )}
            <Input
              type="number"
              className={rewardType !== "Percentage" ? "pl-7" : "pr-7"}
              value={rewardValue}
              onChange={(e) => updateMeta("referralRewardValue", Number(e.target.value))}
              placeholder="0"
            />
            {rewardType === "Percentage" && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
            )}
          </div>
        </Field>
      </div>
    </Section>
  );
}

function SparePricingForm({
  row,
  formData,
  updateMeta,
}: {
  row?: MasterRow;
  formData: MasterFormData;
  updateMeta: (key: string, value: any) => void;
}) {
  const { taxes, units, loading: loadingOptions } = useMasterOptions(["taxes", "units"]);
  const mrp = formData.meta?.mrp ?? "";
  const sell = formData.meta?.price ?? formData.meta?.sell ?? "";
  const cost = formData.meta?.cost ?? "";

  return (
    <div className="space-y-4">
      <Section title="Pricing" hint="MRP, selling price and cost drive margins and quotes">
        <div className="grid grid-cols-3 gap-3">
          <Field label="MRP (₹)" required>
            <Input
              type="number"
              placeholder="e.g. 1200"
              value={mrp}
              onChange={(e) => updateMeta("mrp", e.target.value === "" ? "" : Number(e.target.value))}
            />
          </Field>
          <Field label="Selling Price (₹)" required>
            <Input
              type="number"
              placeholder="e.g. 850"
              value={sell}
              onChange={(e) => {
                const v = e.target.value === "" ? "" : Number(e.target.value);
                updateMeta("price", v);
                updateMeta("sell", v);
              }}
            />
          </Field>
          <Field label="Cost (₹)">
            <Input
              type="number"
              placeholder="e.g. 520"
              value={cost}
              onChange={(e) => updateMeta("cost", e.target.value === "" ? "" : Number(e.target.value))}
            />
          </Field>
        </div>
        <div className="rounded-md border bg-muted/20 p-3 text-xs">
          Estimated margin: <span className="font-semibold text-success">
            {sell !== "" && cost !== "" ? `₹${(Number(sell) - Number(cost)).toLocaleString("en-IN")}` : "—"}
          </span> · {Number(sell) > 0 && cost !== "" ? Math.round(((Number(sell) - Number(cost)) / Number(sell)) * 100) : 0}%
        </div>
      </Section>

      <Section title="Tax & HSN">
        <div className="grid grid-cols-3 gap-3">
          <Field label="Tax slab" required>
            <Select
              value={formData.meta?.tax || ""}
              onValueChange={(val) => {
                updateMeta("tax", val);
                const matched = taxes.find((t) => t.name === val);
                if (matched) {
                  updateMeta("taxId", matched.id);
                  if (matched.rate !== undefined) updateMeta("taxRate", matched.rate);
                }
              }}
            >
              <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading tax slabs..." : "Select tax slab"} /></SelectTrigger>
              <SelectContent>
                {taxes.map((t) => (
                  <SelectItem key={t.id || t.name} value={t.name}>{t.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="HSN code">
            <Input
              placeholder="e.g. 8421"
              value={formData.meta?.hsn || ""}
              onChange={(e) => updateMeta("hsn", e.target.value)}
            />
          </Field>
          <Field label="UoM">
            <Select
              value={formData.meta?.uom || ""}
              onValueChange={(val) => {
                updateMeta("uom", val);
                const matched = units.find((u) => u.name === val);
                if (matched) updateMeta("unitId", matched.id);
              }}
            >
              <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading units..." : "Select UoM"} /></SelectTrigger>
              <SelectContent>
                {units.map((u) => (
                  <SelectItem key={u.id || u.name} value={u.name}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </Section>
    </div>
  );
}

function TaxForm({
  row,
  formData,
  updateMeta,
}: {
  row?: MasterRow;
  formData: MasterFormData;
  updateMeta: (key: string, value: any) => void;
}) {
  return (
    <Section title="Tax composition" hint="CGST + SGST must equal the total rate for intra-state; IGST for inter-state">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Tax type" required>
          <Select
            value={formData.meta?.type || "GST"}
            onValueChange={(val) => updateMeta("type", val)}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {["GST", "VAT", "Cess", "TDS"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Total rate (%)" required>
          <Input
            type="number"
            step="0.01"
            value={formData.meta?.rate ?? 18}
            onChange={(e) => updateMeta("rate", Number(e.target.value))}
          />
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Field label="CGST %">
          <Input
            type="number"
            step="0.01"
            value={formData.meta?.cgst ?? 9}
            onChange={(e) => updateMeta("cgst", Number(e.target.value))}
          />
        </Field>
        <Field label="SGST %">
          <Input
            type="number"
            step="0.01"
            value={formData.meta?.sgst ?? 9}
            onChange={(e) => updateMeta("sgst", Number(e.target.value))}
          />
        </Field>
        <Field label="IGST %">
          <Input
            type="number"
            step="0.01"
            value={formData.meta?.igst ?? 18}
            onChange={(e) => updateMeta("igst", Number(e.target.value))}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="HSN / SAC">
          <Input
            value={formData.meta?.hsn || "Various"}
            onChange={(e) => updateMeta("hsn", e.target.value)}
          />
        </Field>
        <Field label="Effective from">
          <Input
            type="date"
            value={formData.meta?.effectiveFrom || d(4, 1)}
            onChange={(e) => updateMeta("effectiveFrom", e.target.value)}
          />
        </Field>
      </div>
      <ToggleRow
        label="Apply on shipping charges"
        checked={formData.meta?.applyShipping}
        onCheckedChange={(checked) => updateMeta("applyShipping", checked)}
      />
    </Section>
  );
}

function DiscountForm({
  row,
  formData,
  updateMeta,
}: {
  row?: MasterRow;
  formData: MasterFormData;
  updateMeta: (key: string, value: any) => void;
}) {
  return (
    <Section title="Discount rule">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Type" required>
          <Select
            value={formData.meta?.type || "Percentage"}
            onValueChange={(val) => updateMeta("type", val)}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {["Percentage", "Flat", "Bulk"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Value" required>
          <Input
            type="number"
            value={formData.meta?.value ?? 10}
            onChange={(e) => updateMeta("value", Number(e.target.value))}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Minimum quantity">
          <Input
            type="number"
            value={formData.meta?.minQty ?? 1}
            onChange={(e) => updateMeta("minQty", Number(e.target.value))}
          />
        </Field>
        <Field label="Max discount amount (₹)">
          <Input
            type="number"
            value={formData.meta?.maxAmount ?? 5000}
            onChange={(e) => updateMeta("maxAmount", Number(e.target.value))}
          />
        </Field>
      </div>
      <Field label="Applies to">
        <Select
          value={formData.meta?.appliesTo || "All Products"}
          onValueChange={(val) => updateMeta("appliesTo", val)}
        >
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {["All Products", "Water Purifier", "Solar", "HVAC", "CCTV", "Spare Parts"].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Valid from">
          <Input
            type="date"
            value={formData.meta?.validFrom || d(4, 1)}
            onChange={(e) => updateMeta("validFrom", e.target.value)}
          />
        </Field>
        <Field label="Valid to">
          <Input
            type="date"
            value={formData.meta?.validTo || d(6, 30)}
            onChange={(e) => updateMeta("validTo", e.target.value)}
          />
        </Field>
      </div>
      <ToggleRow
        label="Stackable with other discounts"
        checked={formData.meta?.stackable}
        onCheckedChange={(checked) => updateMeta("stackable", checked)}
      />
      <ToggleRow
        label="Auto-apply at checkout"
        checked={formData.meta?.autoApply ?? true}
        onCheckedChange={(checked) => updateMeta("autoApply", checked)}
      />
    </Section>
  );
}

function PaymentModeFormLayout({
  row,
  master,
  formData,
  updateField,
  updateMeta,
}: {
  row?: MasterRow;
  master: MasterDef;
  formData: MasterFormData;
  updateField: <K extends keyof MasterFormData>(key: K, value: MasterFormData[K]) => void;
  updateMeta: (key: string, value: any) => void;
}) {
  const currentPaymentType = (formData.meta?.paymentType || (["Cash", "UPI", "Bank", "Card"].includes(formData.name) ? formData.name : "Cash")) as "Cash" | "UPI" | "Bank" | "Card";

  return (
    <div className="space-y-6">
      <Section title="Basics" hint="Configure core payment mode parameters">
        <div className="grid grid-cols-3 gap-3">
          <MasterCodeField code={row?.code || formData.code} isEdit={Boolean(row?.code)} />
          <Field label="Payment Type" required>
            <Select
              value={currentPaymentType}
              onValueChange={(val) => {
                updateMeta("paymentType", val);
                if (!formData.name || ["Cash", "UPI", "Bank", "Card"].includes(formData.name)) {
                  updateField("name", val);
                }
              }}
            >
              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Cash">Cash</SelectItem>
                <SelectItem value="UPI">UPI</SelectItem>
                <SelectItem value="Bank">Bank Transfer</SelectItem>
                <SelectItem value="Card">Credit/Debit Card</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Display Order">
            <Input
              type="number"
              placeholder="10"
              value={formData.order ?? 10}
              onChange={(e) => updateField("order", Number(e.target.value))}
            />
          </Field>
        </div>

        <Field label="Payment Mode Name" required hint="Display name for invoices, bills, and payment records">
          <Input
            placeholder="e.g. Cash, Store UPI, HDFC Current Account, POS Terminal"
            value={formData.name}
            onChange={(e) => updateField("name", e.target.value)}
          />
        </Field>

        <Field label="Description">
          <Textarea
            rows={2}
            placeholder="Short description shown in dropdowns"
            value={formData.description}
            onChange={(e) => updateField("description", e.target.value)}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Color">
            <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
              <Palette className="h-4 w-4 text-muted-foreground" />
              <input
                type="color"
                value={formData.color || "#3B82F6"}
                onChange={(e) => updateField("color", e.target.value)}
                className="h-6 w-10 cursor-pointer bg-transparent"
              />
              <Input
                value={formData.color || "#3B82F6"}
                onChange={(e) => updateField("color", e.target.value)}
                className="h-7 border-0 bg-transparent p-0 text-xs font-mono"
              />
            </div>
          </Field>
          <div className="flex items-center justify-between rounded-md border bg-muted/20 p-3 self-end h-[46px]">
            <div className="text-sm font-medium">Active</div>
            <Switch
              checked={formData.status === "Active"}
              onCheckedChange={(checked) => updateField("status", checked ? "Active" : "Inactive")}
            />
          </div>
        </div>

        <div className="my-1">
          <ToggleRow
            label="Set as default"
            hint="Auto-selected in every new form"
            checked={formData.isDefault}
            onCheckedChange={(checked) => updateField("isDefault", checked)}
          />
        </div>
      </Section>

      <Section title="Payment configuration" hint="Define pricing, accounting, and integration details">
        {currentPaymentType === "Cash" && (
          <div className="grid grid-cols-1 gap-3">
            <Field label="Currency" required>
              <Select
                value={formData.meta?.currency || "INR"}
                onValueChange={(val) => updateMeta("currency", val)}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["INR", "USD", "AED", "EUR"].map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        )}

        {currentPaymentType === "UPI" && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Currency" required>
              <Select
                value={formData.meta?.currency || "INR"}
                onValueChange={(val) => updateMeta("currency", val)}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["INR", "USD", "AED", "EUR"].map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="UPI ID" required>
              <Input
                placeholder="e.g. companyname@hdfc"
                value={formData.meta?.upiId || ""}
                onChange={(e) => updateMeta("upiId", e.target.value)}
              />
            </Field>
          </div>
        )}

        {currentPaymentType === "Bank" && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Currency" required>
                <Select
                  value={formData.meta?.currency || "INR"}
                  onValueChange={(val) => updateMeta("currency", val)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["INR", "USD", "AED", "EUR"].map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Bank Name" required>
                <Input
                  placeholder="e.g. HDFC Bank Ltd"
                  value={formData.meta?.bankName || ""}
                  onChange={(e) => updateMeta("bankName", e.target.value)}
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Account Number" required>
                <Input
                  placeholder="e.g. 502000881240"
                  value={formData.meta?.accountNo || ""}
                  onChange={(e) => updateMeta("accountNo", e.target.value)}
                />
              </Field>
              <Field label="IFSC Code" required>
                <Input
                  placeholder="e.g. HDFC0000003"
                  value={formData.meta?.ifsc || ""}
                  onChange={(e) => updateMeta("ifsc", e.target.value)}
                />
              </Field>
            </div>
          </div>
        )}

        {currentPaymentType === "Card" && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Currency" required>
                <Select
                  value={formData.meta?.currency || "INR"}
                  onValueChange={(val) => updateMeta("currency", val)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["INR", "USD", "AED", "EUR"].map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Gateway">
                <Select
                  value={formData.meta?.gateway || "Razorpay"}
                  onValueChange={(val) => updateMeta("gateway", val)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["Razorpay", "Stripe", "Cashfree", "—"].map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Charge (%)">
                <Input
                  type="number"
                  step="0.01"
                  value={formData.meta?.charge ?? 0}
                  onChange={(e) => updateMeta("charge", Number(e.target.value))}
                />
              </Field>
              <Field label="Ledger account">
                <Input
                  placeholder="e.g. HDFC 4421"
                  value={formData.meta?.ledgerAccount || formData.meta?.account || ""}
                  onChange={(e) => {
                    updateMeta("ledgerAccount", e.target.value);
                    updateMeta("account", e.target.value);
                  }}
                />
              </Field>
            </div>
            <div className="my-1">
              <ToggleRow
                label="Instant settlement"
                checked={formData.meta?.instantSettlement ?? formData.meta?.instant ?? true}
                onCheckedChange={(checked) => {
                  updateMeta("instantSettlement", checked);
                  updateMeta("instant", checked);
                }}
              />
            </div>
          </div>
        )}
      </Section>
    </div>
  );
}

function WarehouseForm({
  row,
  formData,
  updateMeta,
}: {
  row?: MasterRow;
  formData: MasterFormData;
  updateMeta: (key: string, value: any) => void;
}) {
  return (
    <Section title="Warehouse details">
      <Field label="Address">
        <Textarea
          rows={2}
          value={formData.meta?.address || ""}
          onChange={(e) => updateMeta("address", e.target.value)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="In-charge">
          <Input
            value={formData.meta?.incharge || ""}
            onChange={(e) => updateMeta("incharge", e.target.value)}
          />
        </Field>
        <Field label="Capacity">
          <Input
            value={formData.meta?.capacity || ""}
            onChange={(e) => updateMeta("capacity", e.target.value)}
          />
        </Field>
      </div>
      <ToggleRow
        label="Allow negative stock"
        checked={formData.meta?.allowNegativeStock}
        onCheckedChange={(checked) => updateMeta("allowNegativeStock", checked)}
      />
    </Section>
  );
}

function AmcPlanForm({
  row,
  master,
  formData,
  updateField,
  updateMeta,
}: {
  row?: MasterRow;
  master: MasterDef;
  formData: MasterFormData;
  updateField: <K extends keyof MasterFormData>(key: K, value: MasterFormData[K]) => void;
  updateMeta: (key: string, value: any) => void;
}) {
  const validityOptions = [
    { label: "6 Months", value: "6" },
    { label: "1 Year", value: "12" },
    { label: "2 Years", value: "24" },
    { label: "3 Years", value: "36" },
    { label: "4 Years", value: "48" },
    { label: "5 Years", value: "60" },
  ];

  return (
    <Section title="AMC Plan Configuration">
      <div className="grid grid-cols-3 gap-3">
        <MasterCodeField code={row?.code || formData.code} isEdit={Boolean(row?.code)} />
        <Field label="AMC Plan Name" required>
          <Input
            placeholder="e.g. Gold — 4 Visits/yr"
            value={formData.name}
            onChange={(e) => updateField("name", e.target.value)}
          />
        </Field>
        <Field label="Display Order">
          <Input
            type="number"
            placeholder="10"
            value={formData.order ?? 10}
            onChange={(e) => updateField("order", Number(e.target.value))}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Visits / year (Optional)">
          <Input
            type="number"
            value={formData.meta?.visits ?? ""}
            onChange={(e) => updateMeta("visits", e.target.value === "" ? undefined : Number(e.target.value))}
            placeholder="e.g. 4"
          />
        </Field>
        <Field label="Price (₹)" required>
          <Input
            type="number"
            value={formData.meta?.price !== undefined && formData.meta?.price !== null && formData.meta?.price !== "" ? formData.meta.price : ""}
            onChange={(e) => updateMeta("price", e.target.value === "" ? undefined : Number(e.target.value))}
            placeholder="Enter amount"
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Validity" required>
          <Select
            value={formData.meta?.validityMonths ? String(formData.meta.validityMonths) : undefined}
            onValueChange={(val) => updateMeta("validityMonths", Number(val))}
          >
            <SelectTrigger><SelectValue placeholder="Select validity" /></SelectTrigger>
            <SelectContent>
              {validityOptions.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Coverage" required>
          <Select
            value={formData.meta?.coverage || undefined}
            onValueChange={(val) => updateMeta("coverage", val)}
          >
            <SelectTrigger><SelectValue placeholder="Select coverage" /></SelectTrigger>
            <SelectContent>
              {["Spare Parts", "Labor", "Both"].map(c => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field label="Description">
        <Textarea
          rows={2}
          placeholder="AMC plan description/details"
          value={formData.description}
          onChange={(e) => updateField("description", e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Color">
          <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
            <Palette className="h-4 w-4 text-muted-foreground" />
            <input
              type="color"
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-6 w-10 cursor-pointer bg-transparent"
            />
            <Input
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-7 border-0 bg-transparent p-0 text-xs font-mono"
            />
          </div>
        </Field>
        <div className="flex items-center justify-between rounded-md border bg-muted/20 p-3 self-end h-[46px]">
          <div className="text-sm font-medium">Active</div>
          <Switch
            checked={formData.status === "Active"}
            onCheckedChange={(checked) => updateField("status", checked ? "Active" : "Inactive")}
          />
        </div>
      </div>

      <div className="my-1">
        <ToggleRow
          label="Set as default"
          hint="Auto-selected in every new contract form"
          checked={formData.isDefault}
          onCheckedChange={(checked) => updateField("isDefault", checked)}
        />
      </div>
    </Section>
  );
}

function TemplateForm({
  row,
  formData,
  updateMeta,
}: {
  row?: MasterRow;
  formData: MasterFormData;
  updateMeta: (key: string, value: any) => void;
}) {
  return (
    <Section title="Template content" hint="Use {{tokens}} for dynamic values like {{customer}}, {{invoice_no}}">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Channel">
          <Select
            value={formData.meta?.channel || "Email"}
            onValueChange={(val) => updateMeta("channel", val)}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {["Email", "SMS", "WhatsApp"].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Language">
          <Select
            value={formData.meta?.language || "English"}
            onValueChange={(val) => updateMeta("language", val)}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {["English", "Hindi", "Kannada", "Tamil", "Telugu"].map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="Subject">
        <Input
          value={formData.meta?.subject || ""}
          onChange={(e) => updateMeta("subject", e.target.value)}
          placeholder="Only for Email"
        />
      </Field>
      <Field label="Body">
        <Textarea
          rows={6}
          value={formData.meta?.body || ""}
          onChange={(e) => updateMeta("body", e.target.value)}
        />
      </Field>
    </Section>
  );
}

function LocationForm({
  row,
  master,
  formData,
  updateField,
}: {
  row?: MasterRow;
  master: MasterDef;
  formData: MasterFormData;
  updateField: <K extends keyof MasterFormData>(key: K, value: MasterFormData[K]) => void;
}) {
  const [newArea, setNewArea] = useState("");
  const mainAreas = formData.mainAreas || [];

  const handleAddArea = () => {
    if (newArea.trim() && !mainAreas.includes(newArea.trim())) {
      const updated = [...mainAreas, newArea.trim()];
      updateField("mainAreas", updated);
      updateField("description", `Covers: ${updated.join(", ")}`);
      setNewArea("");
    }
  };

  const handleRemoveArea = (area: string) => {
    const updated = mainAreas.filter((a) => a !== area);
    updateField("mainAreas", updated);
    updateField("description", updated.length > 0 ? `Covers: ${updated.join(", ")}` : "");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddArea();
    }
  };

  return (
    <Section title="Zone & Main Area Configuration" hint="Configure service territories and zones">
      <div className="grid grid-cols-3 gap-3">
        <MasterCodeField code={row?.code || formData.code} isEdit={Boolean(row?.code)} />
        <Field label="Zone" required>
          <Input
            placeholder="e.g. North Zone"
            value={formData.name}
            onChange={(e) => updateField("name", e.target.value)}
          />
        </Field>
        <Field label="Display Order">
          <Input
            type="number"
            placeholder="10"
            value={formData.order ?? 10}
            onChange={(e) => updateField("order", Number(e.target.value))}
          />
        </Field>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold text-muted-foreground">Main Areas (Multi-chip set)</label>
        <div className="flex gap-2">
          <Input
            placeholder="Type main area and press Enter"
            value={newArea}
            onChange={(e) => setNewArea(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1"
          />
          <Button type="button" variant="outline" size="sm" onClick={handleAddArea} className="h-9.5 text-xs font-bold cursor-pointer">
            Add
          </Button>
        </div>

        {/* Chips list */}
        <div className="flex flex-wrap gap-2 pt-2 border border-dashed rounded-lg p-3 min-h-[50px] bg-muted/5">
          {mainAreas.map((area) => (
            <Badge key={area} className="bg-primary/10 text-primary hover:bg-primary/20 gap-1 pr-1 font-semibold text-xs border border-primary/20">
              {area}
              <button
                type="button"
                onClick={() => handleRemoveArea(area)}
                className="text-primary hover:text-red-650 font-bold ml-1 rounded-full h-4 w-4 inline-flex items-center justify-center cursor-pointer"
              >
                ×
              </button>
            </Badge>
          ))}
          {mainAreas.length === 0 && (
            <span className="text-xs text-muted-foreground italic">No main areas added yet.</span>
          )}
        </div>
      </div>

      <Field label="Description">
        <Textarea
          rows={2}
          placeholder="Zone description"
          value={formData.description || (mainAreas.length > 0 ? `Covers: ${mainAreas.join(", ")}` : "")}
          onChange={(e) => updateField("description", e.target.value)}
          className="bg-muted/10"
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Color">
          <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
            <Palette className="h-4 w-4 text-muted-foreground" />
            <input
              type="color"
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-6 w-10 cursor-pointer bg-transparent"
            />
            <Input
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-7 border-0 bg-transparent p-0 text-xs font-mono"
            />
          </div>
        </Field>
        <div className="flex items-center justify-between rounded-md border bg-muted/20 p-3 self-end h-[46px]">
          <div className="text-sm font-medium">Active</div>
          <Switch
            checked={formData.status === "Active"}
            onCheckedChange={(checked) => updateField("status", checked ? "Active" : "Inactive")}
          />
        </div>
      </div>

      <div className="my-1">
        <ToggleRow
          label="Set as default"
          hint="Auto-selected in every new form"
          checked={formData.isDefault}
          onCheckedChange={(checked) => updateField("isDefault", checked)}
        />
      </div>
    </Section>
  );
}

function CategoryForm({
  row,
  master,
  formData,
  updateField,
  updateMeta,
}: {
  row?: MasterRow;
  master: MasterDef;
  formData: MasterFormData;
  updateField: <K extends keyof MasterFormData>(key: K, value: MasterFormData[K]) => void;
  updateMeta: (key: string, value: any) => void;
}) {
  return (
    <Section title="Product Category Configuration">
      <div className="grid grid-cols-2 gap-3">
        <MasterCodeField code={row?.code || formData.code} isEdit={Boolean(row?.code)} />
        <Field label="Category Name" required>
          <Input
            placeholder="e.g. Water Purifier"
            value={formData.name}
            onChange={(e) => updateField("name", e.target.value)}
          />
        </Field>
      </div>

      <Field label="HSN code">
        <Input
          value={formData.meta?.hsn ?? ""}
          onChange={(e) => updateMeta("hsn", e.target.value)}
          placeholder="e.g. 8421"
        />
      </Field>

      <Field label="Description">
        <Textarea
          rows={3}
          placeholder="Category description"
          value={formData.description}
          onChange={(e) => updateField("description", e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Color">
          <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
            <Palette className="h-4 w-4 text-muted-foreground" />
            <input
              type="color"
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-6 w-10 cursor-pointer bg-transparent"
            />
            <Input
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-7 border-0 bg-transparent p-0 text-xs font-mono"
            />
          </div>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <ToggleRow
          label="Active"
          hint="Show in all dropdowns"
          checked={formData.status === "Active"}
          onCheckedChange={(checked) => updateField("status", checked ? "Active" : "Inactive")}
        />
      </div>
    </Section>
  );
}

function SupplierForm({
  row,
  master,
  formData,
  updateField,
  updateMeta,
}: {
  row?: MasterRow;
  master: MasterDef;
  formData: MasterFormData;
  updateField: <K extends keyof MasterFormData>(key: K, value: MasterFormData[K]) => void;
  updateMeta: (key: string, value: any) => void;
}) {
  return (
    <Section title="Supplier Information">
      <div className="grid grid-cols-3 gap-3">
        <MasterCodeField code={row?.code || formData.code} isEdit={Boolean(row?.code)} />
        <Field label="Supplier Name" required>
          <Input
            placeholder="e.g. A-1 Purifier Spares"
            value={formData.name}
            onChange={(e) => updateField("name", e.target.value)}
          />
        </Field>
        <Field label="Display Order">
          <Input
            type="number"
            placeholder="10"
            value={formData.order ?? 10}
            onChange={(e) => updateField("order", Number(e.target.value))}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Contact Person">
          <Input
            value={formData.meta?.contactPerson || ""}
            onChange={(e) => updateMeta("contactPerson", e.target.value)}
            placeholder="e.g. Ramesh Sharma"
          />
        </Field>
        <Field label="Phone">
          <Input
            value={formData.meta?.phone || ""}
            onChange={(e) => updateMeta("phone", e.target.value)}
            placeholder="e.g. 9876543210"
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Email">
          <Input
            value={formData.meta?.email || ""}
            onChange={(e) => updateMeta("email", e.target.value)}
            placeholder="e.g. contact@supplier.com"
          />
        </Field>
        <Field label="Supplier Type">
          <Select
            value={formData.meta?.supplierType || "Distributor"}
            onValueChange={(val) => updateMeta("supplierType", val)}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {["Manufacturer", "Distributor", "Wholesaler", "Importer", "Sub-contractor"].map(t => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="GSTIN">
          <Input
            value={formData.meta?.gstin || ""}
            onChange={(e) => updateMeta("gstin", e.target.value)}
            placeholder="e.g. 29AAAAA1111A1Z1"
          />
        </Field>
      </div>

      <Field label="Address">
        <Textarea
          rows={2}
          value={formData.meta?.address || ""}
          onChange={(e) => updateMeta("address", e.target.value)}
          placeholder="Supplier office/warehouse address"
        />
      </Field>
      <Field label="Description">
        <Textarea
          rows={2}
          value={formData.description}
          onChange={(e) => updateField("description", e.target.value)}
          placeholder="Supplier notes/remarks"
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Color">
          <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
            <Palette className="h-4 w-4 text-muted-foreground" />
            <input
              type="color"
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-6 w-10 cursor-pointer bg-transparent"
            />
            <Input
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-7 border-0 bg-transparent p-0 text-xs font-mono"
            />
          </div>
        </Field>
        <div className="flex items-center justify-between rounded-md border bg-muted/20 p-3 self-end h-[46px]">
          <div className="text-sm font-medium">Active</div>
          <Switch
            checked={formData.status === "Active"}
            onCheckedChange={(checked) => updateField("status", checked ? "Active" : "Inactive")}
          />
        </div>
      </div>
    </Section>
  );
}

function WarrantyForm({
  row,
  master,
  formData,
  updateField,
  updateMeta,
}: {
  row?: MasterRow;
  master: MasterDef;
  formData: MasterFormData;
  updateField: <K extends keyof MasterFormData>(key: K, value: MasterFormData[K]) => void;
  updateMeta: (key: string, value: any) => void;
}) {
  const durations = [
    "3 months",
    "6 months",
    ...Array.from({ length: 20 }, (_, i) => `${i + 1} year${i === 0 ? "" : "s"}`),
  ];

  return (
    <Section title="Warranty Configuration">
      <div className="grid grid-cols-3 gap-3">
        <MasterCodeField code={row?.code || formData.code} isEdit={Boolean(row?.code)} />
        <Field label="Warranty Name" required>
          <Input
            placeholder="e.g. Standard 1 Year"
            value={formData.name}
            onChange={(e) => updateField("name", e.target.value)}
          />
        </Field>
        <Field label="Display Order">
          <Input
            type="number"
            placeholder="10"
            value={formData.order ?? 10}
            onChange={(e) => updateField("order", Number(e.target.value))}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Duration Warranty" required>
          <Select
            value={formData.meta?.duration || undefined}
            onValueChange={(val) => updateMeta("duration", val)}
          >
            <SelectTrigger><SelectValue placeholder="Select duration" /></SelectTrigger>
            <SelectContent>
              {durations.map((d) => (
                <SelectItem key={d} value={d}>{d}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Warranty Category" required>
          <Select
            value={formData.meta?.coverage || undefined}
            onValueChange={(val) => updateMeta("coverage", val)}
          >
            <SelectTrigger><SelectValue placeholder="Select warranty category" /></SelectTrigger>
            <SelectContent>
              {["parts only", "labor only", "parts plus labor"].map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Service Visit (Optional)">
          <Select
            value={formData.meta?.visits !== undefined && formData.meta?.visits !== null && formData.meta?.visits !== "" ? String(formData.meta.visits) : undefined}
            onValueChange={(val) => updateMeta("visits", val === "none" || val === "" ? undefined : Number(val))}
          >
            <SelectTrigger><SelectValue placeholder="Select service visit" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No free visits</SelectItem>
              {Array.from({ length: 12 }, (_, i) => String(i + 1)).map((v) => (
                <SelectItem key={v} value={v}>{v} visit{v === "1" ? "" : "s"}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field label="Description">
        <Textarea
          rows={3}
          placeholder="Warranty terms and scope description"
          value={formData.description}
          onChange={(e) => updateField("description", e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Color">
          <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
            <Palette className="h-4 w-4 text-muted-foreground" />
            <input
              type="color"
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-6 w-10 cursor-pointer bg-transparent"
            />
            <Input
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-7 border-0 bg-transparent p-0 text-xs font-mono"
            />
          </div>
        </Field>
        <div className="flex items-center justify-between rounded-md border bg-muted/20 p-3 self-end h-[46px]">
          <div className="text-sm font-medium">Active</div>
          <Switch
            checked={formData.status === "Active"}
            onCheckedChange={(checked) => updateField("status", checked ? "Active" : "Inactive")}
          />
        </div>
      </div>
    </Section>
  );
}

function ServiceTypeForm({
  row,
  master,
  formData,
  updateField,
  updateMeta,
}: {
  row?: MasterRow;
  master: MasterDef;
  formData: MasterFormData;
  updateField: <K extends keyof MasterFormData>(key: K, value: MasterFormData[K]) => void;
  updateMeta: (key: string, value: any) => void;
}) {
  return (
    <Section title="Service Type Configuration">
      <div className="grid grid-cols-3 gap-3">
        <MasterCodeField code={row?.code || formData.code} isEdit={Boolean(row?.code)} />
        <Field label="Service Name" required>
          <Input
            placeholder="e.g. Standard Installation"
            value={formData.name}
            onChange={(e) => updateField("name", e.target.value)}
          />
        </Field>
        <Field label="Display Order">
          <Input
            type="number"
            placeholder="10"
            value={formData.order ?? 10}
            onChange={(e) => updateField("order", Number(e.target.value))}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Standard Price (₹)" required>
          <Input
            type="number"
            value={formData.meta?.price ?? 0}
            onChange={(e) => updateMeta("price", Number(e.target.value))}
          />
        </Field>
        <Field label="Color">
          <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
            <Palette className="h-4 w-4 text-muted-foreground" />
            <input
              type="color"
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-6 w-10 cursor-pointer bg-transparent"
            />
            <Input
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-7 border-0 bg-transparent p-0 text-xs font-mono"
            />
          </div>
        </Field>
      </div>

      <Field label="Description">
        <Textarea
          rows={3}
          placeholder="Describe standard scope of service"
          value={formData.description}
          onChange={(e) => updateField("description", e.target.value)}
        />
      </Field>

      <div className="flex items-center justify-between rounded-md border bg-muted/20 p-3 h-[46px] w-[50%]">
        <div className="text-sm font-medium">Active</div>
        <Switch
          checked={formData.status === "Active"}
          onCheckedChange={(checked) => updateField("status", checked ? "Active" : "Inactive")}
        />
      </div>
    </Section>
  );
}

function LeadSourceForm({
  row,
  master,
  formData,
  updateField,
}: {
  row?: MasterRow;
  master: MasterDef;
  formData: MasterFormData;
  updateField: <K extends keyof MasterFormData>(key: K, value: MasterFormData[K]) => void;
}) {
  return (
    <Section title="Lead Source Configuration">
      <div className="grid grid-cols-3 gap-3">
        <MasterCodeField code={row?.code || formData.code} isEdit={Boolean(row?.code)} />
        <Field label="Lead Source Name" required>
          <Input
            placeholder="e.g. Referral"
            value={formData.name}
            onChange={(e) => updateField("name", e.target.value)}
          />
        </Field>
        <Field label="Display Order">
          <Input
            type="number"
            placeholder="10"
            value={formData.order ?? 10}
            onChange={(e) => updateField("order", Number(e.target.value))}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Reference Person">
          <Input
            placeholder="Name of referrer"
            value={formData.referencePerson || ""}
            onChange={(e) => updateField("referencePerson", e.target.value)}
          />
        </Field>
        <Field label="Contact Number">
          <Input
            placeholder="Phone number"
            value={formData.referencePhone || ""}
            onChange={(e) => updateField("referencePhone", e.target.value)}
          />
        </Field>
      </div>

      <Field label="Description">
        <Textarea
          rows={3}
          placeholder="Lead source details"
          value={formData.description}
          onChange={(e) => updateField("description", e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Color">
          <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
            <Palette className="h-4 w-4 text-muted-foreground" />
            <input
              type="color"
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-6 w-10 cursor-pointer bg-transparent"
            />
            <Input
              value={formData.color || "#3B82F6"}
              onChange={(e) => updateField("color", e.target.value)}
              className="h-7 border-0 bg-transparent p-0 text-xs font-mono"
            />
          </div>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <ToggleRow
          label="Active"
          hint="Show in all dropdowns"
          checked={formData.status === "Active"}
          onCheckedChange={(checked) => updateField("status", checked ? "Active" : "Inactive")}
        />
        <ToggleRow
          label="Set as default"
          hint="Auto-selected in every new form"
          checked={formData.isDefault}
          onCheckedChange={(checked) => updateField("isDefault", checked)}
        />
      </div>
    </Section>
  );
}

function BarcodeForm({
  row,
  master,
  formData,
  updateField,
  updateMeta,
}: {
  row?: MasterRow;
  master: MasterDef;
  formData: MasterFormData;
  updateField: <K extends keyof MasterFormData>(key: K, value: MasterFormData[K]) => void;
  updateMeta: (key: string, value: any) => void;
}) {
  const generatedBarcode = useMemo(() => {
    if (formData.meta?.barcode) return formData.meta.barcode;
    const randomDigits = Math.floor(100000000000 + Math.random() * 900000000000);
    return `BC${randomDigits}`;
  }, [formData.meta?.barcode]);

  const barcodeOption = formData.meta?.type === "Enter Manually" ? "manual" : "auto";
  const barcode = formData.meta?.barcode || (barcodeOption === "manual" ? "" : generatedBarcode);

  return (
    <div className="space-y-4">
      <Section title="Barcode Settings" hint="Configure barcode values for this inventory item">
        <div className="grid grid-cols-3 gap-3">
          <MasterCodeField code={row?.code || formData.code} isEdit={Boolean(row?.code)} />
          <Field label="Product / Spare Name" required>
            <Input
              placeholder="e.g. RO Membrane 100 GPD"
              value={formData.name}
              onChange={(e) => updateField("name", e.target.value)}
            />
          </Field>
          <Field label="Display Order">
            <Input
              type="number"
              placeholder="10"
              value={formData.order ?? 10}
              onChange={(e) => updateField("order", Number(e.target.value))}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Product SKU" required>
            <Input
              placeholder="e.g. RM100"
              value={formData.meta?.productSku || ""}
              onChange={(e) => updateMeta("productSku", e.target.value)}
            />
          </Field>
          <Field label="Barcode Option" required>
            <Select
              value={barcodeOption}
              onValueChange={(val: "auto" | "manual") => {
                updateMeta("type", val === "auto" ? "Auto Generated" : "Enter Manually");
                if (val === "auto") {
                  updateMeta("barcode", generatedBarcode);
                } else {
                  updateMeta("barcode", "");
                }
              }}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Auto Generate (ERP)</SelectItem>
                <SelectItem value="manual">Enter Manually</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>

        <Field label="Barcode Value" required>
          <Input
            value={barcode}
            onChange={(e) => updateMeta("barcode", e.target.value)}
            disabled={barcodeOption === "auto"}
            placeholder={barcodeOption === "auto" ? "ERP Auto-generated" : "Enter barcode digit sequence"}
          />
        </Field>
      </Section>
    </div>
  );
}

function SparePartBasicsForm({
  master,
  row,
  formData,
  updateField,
  updateMeta,
}: {
  master: MasterDef;
  row?: MasterRow;
  formData: MasterFormData;
  updateField: <K extends keyof MasterFormData>(key: K, value: MasterFormData[K]) => void;
  updateMeta: (key: string, value: any) => void;
}) {
  const { brands, colors, loading: loadingOptions } = useMasterOptions(["brands", "colors"]);

  const generatedBarcode = useMemo(() => {
    if (formData.meta?.barcode) return formData.meta.barcode;
    const randomDigits = Math.floor(100000000000 + Math.random() * 900000000000);
    return `BC${randomDigits}`;
  }, [formData.meta?.barcode]);

  const barcodeOption = formData.meta?.barcodeOption || "auto";
  const barcode = formData.meta?.barcode || (barcodeOption === "manual" ? "" : generatedBarcode);

  return (
    <div className="space-y-4">
      <Section title="Spare Part Identity" hint="Core identity and classification">
        <div className="grid grid-cols-2 gap-3">
          <Field label="SKU" required>
            <Input
              placeholder="e.g. SP-RO-75"
              value={formData.meta?.sku || ""}
              onChange={(e) => updateMeta("sku", e.target.value)}
            />
          </Field>
          <MasterCodeField code={row?.code || formData.code} isEdit={Boolean(row?.code)} />
        </div>
        <Field label="Spare Part Name" required>
          <Input
            placeholder="e.g. RO Membrane 75GPD"
            value={formData.name}
            onChange={(e) => updateField("name", e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3 border-t pt-3 mt-3">
          <Field label="Barcode Assignment">
            <Select
              value={barcodeOption}
              onValueChange={(val: "auto" | "manual") => {
                updateMeta("barcodeOption", val);
                if (val === "auto") {
                  updateMeta("barcode", generatedBarcode);
                } else {
                  updateMeta("barcode", "");
                }
              }}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Auto Generate (Unique ERP Code)</SelectItem>
                <SelectItem value="manual">Enter Manually (Manufacturer Barcode)</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Barcode Value" required>
            <Input
              value={barcode}
              onChange={(e) => updateMeta("barcode", e.target.value)}
              disabled={barcodeOption === "auto"}
              placeholder={barcodeOption === "auto" ? "ERP Auto-generated" : "Enter manufacturer UPC/EAN"}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Brand (Optional)">
            <SearchableSelect
              value={formData.meta?.brand || ""}
              placeholder={loadingOptions ? "Loading brands..." : "Select brand"}
              searchPlaceholder="Search brand..."
              loading={loadingOptions}
              options={brands}
              allowClear
              onChange={(val, opt) => {
                updateMeta("brand", val);
                updateMeta("brandId", opt?.id);
              }}
            />
          </Field>
          <Field label="Color (Optional)">
            <Select
              value={
                (() => {
                  const raw = formData.meta?.color || formData.color || "";
                  if (!raw || raw === "—") return "—";
                  const matched = colors.find(
                    (c) =>
                      c.name?.toLowerCase() === raw.toLowerCase() ||
                      c.color?.toLowerCase() === raw.toLowerCase() ||
                      c.id === formData.meta?.colorId ||
                      c.id === raw
                  );
                  return matched?.name || raw || "—";
                })()
              }
              onValueChange={(val) => {
                const finalVal = val === "—" ? "" : val;
                updateMeta("color", finalVal);
                const matched = colors.find((c) => c.name === finalVal);
                updateMeta("colorId", matched ? matched.id : undefined);
                updateMeta("colorHex", matched?.color || undefined);
                updateField("color", matched?.color || finalVal || "#3B82F6");
              }}
            >
              <SelectTrigger><SelectValue placeholder={loadingOptions ? "Loading colors..." : "Select color"} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="—">— None —</SelectItem>
                {colors.map((c) => (
                  <SelectItem key={c.id || c.name} value={c.name}>
                    <div className="flex items-center gap-2">
                      {c.color && (
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-border/80 shadow-xs shrink-0"
                          style={{ backgroundColor: c.color }}
                        />
                      )}
                      <span>{c.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Parent / Compatible Product">
            <Input
              placeholder="e.g. RO Water Purifier Pro"
              value={formData.meta?.parentProduct || formData.meta?.productName || ""}
              onChange={(e) => {
                updateMeta("parentProduct", e.target.value);
                updateMeta("productName", e.target.value);
              }}
            />
          </Field>
          <Field label="Category (Optional)">
            <Input
              placeholder="e.g. Filtration"
              value={formData.meta?.category || formData.meta?.categoryName || ""}
              onChange={(e) => {
                updateMeta("category", e.target.value);
                updateMeta("categoryName", e.target.value);
              }}
            />
          </Field>
        </div>

        <Field label="Short description">
          <Textarea
            rows={3}
            value={formData.description}
            onChange={(e) => updateField("description", e.target.value)}
            placeholder="Describe the spare part"
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <ToggleRow
            label="Active"
            checked={formData.status === "Active"}
            onCheckedChange={(checked) => updateField("status", checked ? "Active" : "Inactive")}
          />
        </div>
      </Section>
    </div>
  );
}

function SparePartSpecsForm({
  row,
  formData,
  updateMeta,
}: {
  row?: MasterRow;
  formData: MasterFormData;
  updateMeta: (key: string, value: any) => void;
}) {
  const specs = (formData.meta?.specs as Array<[string, string]>) || [["", ""]];
  const setSpecs = (newSpecs: Array<[string, string]>) => updateMeta("specs", newSpecs);

  return (
    <div className="space-y-4">
      <Section title="Specifications" hint="Repeatable key-value pairs shown on quotes and product page">
        <div className="space-y-2">
          {specs.map((s, i) => (
            <div key={i} className="grid grid-cols-[1fr_1.5fr_auto] gap-2">
              <Input
                placeholder="Key (e.g. Capacity)"
                value={s[0]}
                onChange={(e) => setSpecs(specs.map((x, j) => j === i ? [e.target.value, x[1]] : x))}
              />
              <Input
                placeholder="Value (e.g. 8 L)"
                value={s[1]}
                onChange={(e) => setSpecs(specs.map((x, j) => j === i ? [x[0], e.target.value] : x))}
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSpecs(specs.filter((_, j) => j !== i))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => setSpecs([...specs, ["", ""]])}>
            <Plus className="h-4 w-4" />Add spec
          </Button>
        </div>
      </Section>

      <Section title="Renewal Period">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Renewal Period (months)">
            <Input
              type="number"
              value={formData.meta?.renewalMonths ?? ""}
              onChange={(e) => updateMeta("renewalMonths", e.target.value === "" ? "" : Number(e.target.value))}
              placeholder="e.g. 6"
            />
          </Field>
          <Field label="Renewal Type">
            <Select
              value={formData.meta?.renewalType || ""}
              onValueChange={(val) => updateMeta("renewalType", val === "none" ? "" : val)}
            >
              <SelectTrigger><SelectValue placeholder="Select renewal type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">— None —</SelectItem>
                {["Time-based", "Usage-based"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </Section>
    </div>
  );
}

/* ─────────────────── Invoice Templates Visual Selection Panel ─────────────────── */
interface InvoiceTemplateSelection {
  id: string;
  name: string;
  description: string;
  image: string;
  isDefault: boolean;
  status: string;
  type: "Sales" | "Quotation" | "Purchase";
  layout: "A4" | "Thermal" | "Letter";
  features: string[];
}

const dummyInvoiceData = {
  invoiceNo: "INV-2026-7892",
  date: "2026-08-08",
  dueDate: "2026-08-23",
  gstin: "29AAAAA0000A1Z5",
  clientName: "Sunrise Hospital",
  clientContact: "+91 99887 65432",
  clientAddress: "Road No 2, Banjara Hills, Hyderabad, Telangana",
  items: [
    { desc: "Industrial HVAC Compressor Replacement", hsn: "8415", qty: 1, rate: 85000, gst: 18 },
    { desc: "Copper Piping Installation & Charge", hsn: "7411", qty: 45, rate: 350, gst: 18 },
    { desc: "R410A Refrigerant Gas Top-Up", hsn: "3824", qty: 8, rate: 1200, gst: 18 },
    { desc: "Service visits and technician labor", hsn: "9987", qty: 2, rate: 2500, gst: 18 }
  ],
  bankName: "ICICI Bank Ltd",
  bankBranch: "Banjara Hills, Hyderabad",
  accountNo: "50200012345678",
  ifsc: "ICIC0000084",
  terms: [
    "Payment is due within 15 days of invoice date.",
    "Under warranty service covers only manufacturing defects.",
    "Goods once sold will not be taken back or exchanged."
  ]
};

function MiniatureInvoiceLayout({ templateId }: { templateId: string }) {
  if (templateId === "TPL-01" || templateId === "TPL-Q01" || templateId === "TPL-P01") {
    // Modern GST A4
    return (
      <div className="w-full h-full bg-white border border-slate-200 shadow-xs flex flex-col p-2 text-[6px] text-slate-400 font-sans space-y-1">
        <div className="flex justify-between items-center border-b pb-1 border-slate-100">
          <div className="flex items-center gap-0.5">
            <div className="h-2 w-2 bg-primary rounded-xs shrink-0" />
            <span className="font-bold text-primary text-[7px] leading-none">Synergy</span>
          </div>
          <span className="font-bold text-[6px] text-slate-600">TAX INVOICE</span>
        </div>
        <div className="flex justify-between text-[5px] text-slate-400">
          <div>Bill To: Client Name<br />GSTIN: 29XXXX...</div>
          <div className="text-right font-mono">Inv: INV-2026-9011<br />Date: 2026-08-08</div>
        </div>
        <div className="flex-1 flex flex-col min-h-0">
          <div className="grid grid-cols-[1.5fr_0.5fr_0.5fr_0.8fr] bg-primary text-white p-0.5 rounded-xs font-bold text-[4.5px]">
            <span>Item</span>
            <span className="text-center">Qty</span>
            <span className="text-right">Rate</span>
            <span className="text-right">Total</span>
          </div>
          <div className="divide-y divide-slate-50 flex-1 flex flex-col justify-start">
            <div className="grid grid-cols-[1.5fr_0.5fr_0.5fr_0.8fr] py-0.5 text-[4px] leading-tight">
              <span className="truncate text-slate-600">HVAC Service Visit</span>
              <span className="text-center">1</span>
              <span className="text-right">₹3,500</span>
              <span className="text-right text-slate-600">₹3,500</span>
            </div>
            <div className="grid grid-cols-[1.5fr_0.5fr_0.5fr_0.8fr] py-0.5 text-[4px] leading-tight">
              <span className="truncate text-slate-600">Copper Coil 1/2'</span>
              <span className="text-center">5</span>
              <span className="text-right">₹450</span>
              <span className="text-right text-slate-600">₹2,250</span>
            </div>
          </div>
        </div>
        <div className="border-t pt-1 flex justify-between items-center text-[5px] leading-none">
          <div className="text-slate-300">Bank: ICICI 8812...</div>
          <div className="text-right font-bold text-slate-700">Total: ₹5,750</div>
        </div>
      </div>
    );
  }

  if (templateId === "TPL-02" || templateId === "TPL-Q03" || templateId === "TPL-P03") {
    // Classic Serif
    return (
      <div className="w-full h-full bg-stone-50 border border-stone-200 shadow-xs flex flex-col p-2 text-[6px] text-stone-400 font-serif space-y-1">
        <div className="text-center border-b pb-1 border-stone-200">
          <div className="font-bold text-stone-850 text-[7px] tracking-wide">SYNERGY SALES</div>
          <div className="text-[3.5px] tracking-tight">ESTABLISHED 1998 · COMMERCIAL CONTRACTS</div>
        </div>
        <div className="flex justify-between text-[4.5px] border-b pb-1 border-stone-100">
          <div>DEBTOR: Sunrise Hosp.<br />ADDRESS: Banjara Hills</div>
          <div className="text-right">REF: QT-2026-0044<br />DATE: 08 AUG 2026</div>
        </div>
        <div className="flex-1 flex flex-col min-h-0 space-y-0.5">
          <div className="border-y border-stone-300 grid grid-cols-[2fr_0.5fr_0.8fr] py-0.5 font-bold text-[5px]">
            <span>PARTICULARS</span>
            <span className="text-center">QTY</span>
            <span className="text-right">TOTAL</span>
          </div>
          <div className="flex-1 flex flex-col justify-start">
            <div className="grid grid-cols-[2fr_0.5fr_0.8fr] py-0.5 text-[4px] leading-tight text-stone-650">
              <span className="truncate font-semibold">Chiller Overhaul Charge</span>
              <span className="text-center">1</span>
              <span className="text-right">₹12,000.00</span>
            </div>
          </div>
        </div>
        <div className="border-t border-double border-stone-400 pt-1 flex justify-between items-center text-[5px] font-bold text-stone-850 leading-none">
          <span>BALANCE DUE</span>
          <span className="text-[6.5px]">₹12,000.00</span>
        </div>
      </div>
    );
  }

  if (templateId === "TPL-03" || templateId === "TPL-Q02" || templateId === "TPL-P02") {
    // Elegant Minimalist
    return (
      <div className="w-full h-full bg-white border border-slate-100 shadow-xs flex flex-col p-2 text-[6px] text-slate-400 font-sans space-y-1">
        <div className="flex justify-between items-start">
          <div className="h-2.5 w-2.5 bg-slate-800 rounded-sm shrink-0" />
          <div className="text-right leading-none">
            <span className="font-bold text-slate-850 text-[6.5px] block">Invoice</span>
            <span className="text-[3.5px] text-slate-400"># INV-772910</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[4.5px] text-slate-400 border-t pt-1">
          <div>
            <span className="font-bold text-slate-650 block text-[4px] uppercase">From</span>
            Synergy ERP Inc.
          </div>
          <div>
            <span className="font-bold text-slate-650 block text-[4px] uppercase">To</span>
            Acme Corporation
          </div>
        </div>
        <div className="flex-1 flex flex-col min-h-0 border-t border-slate-100 pt-1">
          <div className="grid grid-cols-[2.2fr_0.8fr] border-b pb-0.5 text-[4.5px] font-bold text-slate-600">
            <span>Description</span>
            <span className="text-right">Amount</span>
          </div>
          <div className="flex-1 flex flex-col justify-start">
            <div className="grid grid-cols-[2.2fr_0.8fr] py-0.5 text-[4px] leading-tight text-slate-700">
              <span className="truncate">Consultation & Planning</span>
              <span className="text-right">₹4,500</span>
            </div>
            <div className="grid grid-cols-[2.2fr_0.8fr] py-0.5 text-[4px] leading-tight text-slate-700">
              <span className="truncate">Integration setup</span>
              <span className="text-right">₹1,500</span>
            </div>
          </div>
        </div>
        <div className="flex justify-between items-center text-[5.5px] pt-1 border-t border-slate-100 font-black text-slate-900 leading-none">
          <span>Total</span>
          <span>₹6,000</span>
        </div>
      </div>
    );
  }

  // Thermal Receipt
  return (
    <div className="w-[110px] h-full bg-amber-50/10 border border-dashed border-slate-300 shadow-xs flex flex-col p-1.5 text-[5px] text-slate-600 font-mono space-y-0.5">
      <div className="text-center leading-tight">
        <span className="font-bold text-slate-800 text-[6px]">** POS RECEIPT **</span>
        <div className="text-[3px]">SYNERGY ERP RETAIL</div>
        <div className="text-[3px]">PH: +91 90000 12345</div>
      </div>
      <div className="border-t border-dashed border-slate-300 pt-0.5 text-[3.5px] leading-none">
        TXN: #PMT-2910 | DATE: 2026-08-08<br />
        CASHIER: Rahul Sharma
      </div>
      <div className="border-t border-dashed border-slate-300 py-0.5 flex-1 flex flex-col justify-start">
        <div className="flex justify-between font-bold">
          <span>ITEM</span>
          <span>TOT</span>
        </div>
        <div className="flex justify-between text-[3.5px] leading-tight">
          <span>Compressor 1.5T x1</span>
          <span>₹8,500</span>
        </div>
        <div className="flex justify-between text-[3.5px] leading-tight">
          <span>Refrigerant Gas x2</span>
          <span>₹1,800</span>
        </div>
      </div>
      <div className="border-t border-dashed border-slate-300 pt-0.5 flex justify-between font-black text-[5.5px] leading-none">
        <span>TOTAL:</span>
        <span>₹10,300</span>
      </div>
      <div className="text-center text-[3px] pt-1">
        === THANK YOU ===
      </div>
    </div>
  );
}

function LiveInvoicePreview({ templateId, data }: { templateId: string; data: typeof dummyInvoiceData }) {
  const subtotal = data.items.reduce((acc, item) => acc + (item.qty * item.rate), 0);
  const gstAmount = data.items.reduce((acc, item) => acc + (item.qty * item.rate * (item.gst / 100)), 0);
  const total = subtotal + gstAmount;

  if (templateId === "TPL-01" || templateId === "TPL-Q01" || templateId === "TPL-P01") {
    // Modern GST A4
    return (
      <div className="w-full bg-white text-slate-800 p-8 font-sans border rounded-xl shadow-md space-y-6">
        {/* Top Header */}
        <div className="flex justify-between items-start border-b pb-4 border-slate-200">
          <div>
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 bg-primary rounded-md flex items-center justify-center text-white font-bold text-sm shrink-0">S</div>
              <h1 className="text-xl font-black text-slate-905 tracking-tight">SYNERGY SALES & SERVICE</h1>
            </div>
            <p className="text-[10px] text-muted-foreground mt-1 max-w-xs leading-normal">
              Plot #14, Electronic City, Bangalore, Karnataka - 560100<br />
              Email: billing@synergyservice.com | Phone: +91 80 4421 9900
            </p>
          </div>
          <div className="text-right space-y-1">
            <Badge className="bg-primary text-white font-black text-[10px] px-2 py-0.5 border-0 rounded uppercase tracking-wide">
              Tax Invoice
            </Badge>
            <div className="text-xs font-mono font-bold text-slate-700 mt-1">Invoice No: {data.invoiceNo}</div>
            <div className="text-[10px] text-slate-505 font-semibold">Date: {data.date}</div>
            <div className="text-[10px] text-slate-505 font-semibold">GSTIN: {data.gstin}</div>
          </div>
        </div>

        {/* Billing details info */}
        <div className="grid grid-cols-2 gap-6 text-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Billed To (Customer)</span>
            <div className="font-bold text-slate-800 text-sm">{data.clientName}</div>
            <div className="text-slate-600 leading-normal">{data.clientAddress}</div>
            <div className="font-semibold text-slate-600">Contact: {data.clientContact}</div>
          </div>
          <div className="space-y-1 text-right sm:text-left sm:pl-8">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Shipping Location</span>
            <div className="font-semibold text-slate-800">{data.clientName} Facility</div>
            <div className="text-slate-600 leading-normal">{data.clientAddress}</div>
            <div className="font-semibold text-slate-500">Due Date: {data.dueDate}</div>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="border border-slate-202 rounded-lg overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-primary text-white font-bold uppercase text-[10px] tracking-wide">
                <th className="p-3 w-10 text-center">S.No</th>
                <th className="p-3">Description</th>
                <th className="p-3 w-16 text-center">HSN</th>
                <th className="p-3 w-14 text-center">Qty</th>
                <th className="p-3 w-24 text-right">Unit Rate</th>
                <th className="p-3 w-16 text-center">GST %</th>
                <th className="p-3 w-28 text-right">Total Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50/50">
                  <td className="p-3 text-center text-slate-400 font-medium">{idx + 1}</td>
                  <td className="p-3 font-semibold text-slate-800">{item.desc}</td>
                  <td className="p-3 text-center font-mono text-slate-500">{item.hsn}</td>
                  <td className="p-3 text-center font-bold text-slate-700">{item.qty}</td>
                  <td className="p-3 text-right font-mono text-slate-600">₹{item.rate.toLocaleString("en-IN")}</td>
                  <td className="p-3 text-center font-mono text-slate-500">{item.gst}%</td>
                  <td className="p-3 text-right font-mono font-bold text-slate-800">
                    ₹{(item.qty * item.rate).toLocaleString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary total section */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-4 border-t border-slate-200 text-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Bank Details</span>
            <div className="font-semibold text-slate-700">Bank Name: {data.bankName}</div>
            <div className="font-semibold text-slate-700">Account No: {data.accountNo}</div>
            <div className="font-mono text-slate-600">IFSC Code: {data.ifsc} | Branch: {data.bankBranch}</div>
          </div>

          <div className="w-full sm:w-64 space-y-2 font-medium">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span className="font-mono">₹{subtotal.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>CGST (9%):</span>
              <span className="font-mono">₹{(gstAmount / 2).toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>SGST (9%):</span>
              <span className="font-mono">₹{(gstAmount / 2).toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-base font-black text-slate-900 border-t pt-2">
              <span>Grand Total:</span>
              <span className="font-mono">₹{total.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>

        {/* Terms and conditions */}
        <div className="border-t pt-4 text-[10px] text-muted-foreground space-y-1">
          <span className="font-bold text-slate-500 uppercase tracking-wide">Terms & Conditions:</span>
          <ol className="list-decimal pl-4 space-y-0.5 leading-relaxed">
            {data.terms.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ol>
        </div>
      </div>
    );
  }

  if (templateId === "TPL-02" || templateId === "TPL-Q03" || templateId === "TPL-P03") {
    // Classic Serif
    return (
      <div className="w-full bg-stone-50 text-stone-950 p-8 font-serif border rounded-xl shadow-md space-y-6">
        {/* Top Header */}
        <div className="text-center border-b-2 pb-4 border-stone-300 space-y-2">
          <h1 className="text-2xl font-black tracking-widest text-stone-900">SYNERGY SALES & SERVICE</h1>
          <p className="text-[10px] text-stone-600 uppercase tracking-widest font-sans">
            ESTABLISHED 1998 · INDUSTRIAL HVAC SPECIALISTS · COMMERCIAL DIVISION
          </p>
          <div className="text-xs text-stone-500 font-sans mt-2">
            Plot #14, Electronic City, Bangalore | Phone: +91 80 4421 9900
          </div>
        </div>

        <div className="flex justify-between items-start text-xs border-b pb-4 border-stone-200">
          <div className="space-y-1">
            <span className="font-bold text-stone-500 uppercase font-sans text-[10px] tracking-wider block">Debtor Invoice details</span>
            <div className="font-bold text-stone-905 text-sm">{data.clientName}</div>
            <div className="text-stone-700 leading-normal">{data.clientAddress}</div>
            <div className="font-semibold text-stone-700">Contact: {data.clientContact}</div>
          </div>
          <div className="text-right space-y-1 font-sans">
            <div className="text-xs font-bold text-stone-800">INVOICE: {data.invoiceNo}</div>
            <div className="text-[10px] text-stone-500">Invoice Date: {data.date}</div>
            <div className="text-[10px] text-stone-500">Corporate GSTIN: {data.gstin}</div>
            <div className="text-[10px] text-stone-500 font-bold">Due Date: {data.dueDate}</div>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-y border-stone-400 font-bold uppercase text-[9px] tracking-wider text-stone-700">
                <th className="py-2 w-10 text-center">S.No</th>
                <th className="py-2">Particulars Description</th>
                <th className="py-2 w-16 text-center">HSN</th>
                <th className="py-2 w-14 text-center">Qty</th>
                <th className="py-2 w-24 text-right">Unit Rate</th>
                <th className="py-2 w-28 text-right font-bold">Total (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {data.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-3 text-center text-stone-400 font-medium">{idx + 1}</td>
                  <td className="py-3 font-semibold text-stone-900">{item.desc}</td>
                  <td className="py-3 text-center font-mono text-stone-500">{item.hsn}</td>
                  <td className="py-3 text-center text-stone-700">{item.qty}</td>
                  <td className="py-3 text-right font-mono text-stone-600">₹{item.rate.toLocaleString("en-IN")}</td>
                  <td className="py-3 text-right font-mono font-bold text-stone-850">
                    ₹{(item.qty * item.rate).toLocaleString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary total section */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-4 border-t border-stone-300 text-xs">
          <div className="space-y-1">
            <span className="font-bold text-stone-500 uppercase font-sans text-[10px] tracking-wider block">Remittance Details</span>
            <div className="font-semibold text-stone-700">Bank: {data.bankName}</div>
            <div className="font-semibold text-stone-700">Account: {data.accountNo}</div>
            <div className="font-mono text-stone-600">IFSC: {data.ifsc} | Branch: {data.bankBranch}</div>
          </div>

          <div className="w-full sm:w-64 space-y-2 font-medium">
            <div className="flex justify-between text-stone-600">
              <span>Gross Subtotal:</span>
              <span className="font-mono">₹{subtotal.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Central GST (9%):</span>
              <span className="font-mono">₹{(gstAmount / 2).toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>State GST (9%):</span>
              <span className="font-mono">₹{(gstAmount / 2).toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-base font-black text-stone-950 border-t border-double border-stone-400 pt-2">
              <span>Balance Remittance:</span>
              <span className="font-mono">₹{total.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (templateId === "TPL-03" || templateId === "TPL-Q02" || templateId === "TPL-P02") {
    // Elegant Minimalist
    return (
      <div className="w-full bg-white text-slate-800 p-8 font-sans border rounded-xl shadow-md space-y-6">
        {/* Top Header */}
        <div className="flex justify-between items-start">
          <div className="h-8 w-8 bg-slate-900 rounded flex items-center justify-center text-white font-bold text-base shrink-0">S</div>
          <div className="text-right leading-none space-y-1.5">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Invoice</h1>
            <span className="text-xs text-slate-500 font-mono block"># {data.invoiceNo}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 text-xs border-y py-4 border-slate-100">
          <div className="space-y-1">
            <span className="font-bold text-slate-400 uppercase text-[9px] tracking-wider block">From Company</span>
            <div className="font-bold text-slate-800 text-sm">Synergy Service Ltd.</div>
            <div className="text-slate-600 leading-normal">Plot #14, Electronic City, Bangalore</div>
            <div className="text-slate-505">GSTIN: {data.gstin}</div>
          </div>
          <div className="space-y-1">
            <span className="font-bold text-slate-400 uppercase text-[9px] tracking-wider block">Billed to Client</span>
            <div className="font-bold text-slate-800 text-sm">{data.clientName}</div>
            <div className="text-slate-600 leading-normal">{data.clientAddress}</div>
            <div className="text-slate-505">Due Date: {data.dueDate}</div>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="space-y-3">
          <div className="grid grid-cols-[2.5fr_0.5fr_0.8fr_1fr] border-b pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <span>Description</span>
            <span className="text-center">Qty</span>
            <span className="text-right">Rate</span>
            <span className="text-right">Amount</span>
          </div>
          <div className="divide-y divide-slate-100">
            {data.items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-[2.5fr_0.5fr_0.8fr_1fr] py-3 text-xs leading-normal">
                <div>
                  <span className="font-semibold text-slate-800 block">{item.desc}</span>
                  <span className="text-[10px] text-slate-400 font-mono">HSN: {item.hsn} | GST: {item.gst}%</span>
                </div>
                <span className="text-center text-slate-700 font-semibold">{item.qty}</span>
                <span className="text-right font-mono text-slate-600">₹{item.rate.toLocaleString("en-IN")}</span>
                <span className="text-right font-mono font-bold text-slate-800">
                  ₹{(item.qty * item.rate).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Summary total section */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-4 border-t border-slate-100 text-xs">
          <div className="space-y-1 text-slate-505">
            <span className="font-bold text-slate-400 uppercase text-[9px] tracking-wider block">Bank Details</span>
            <div>Bank: {data.bankName} | Acc: {data.accountNo}</div>
            <div>IFSC: {data.ifsc} | Branch: {data.bankBranch}</div>
          </div>

          <div className="w-full sm:w-64 space-y-1.5 font-medium">
            <div className="flex justify-between text-slate-600">
              <span>Gross:</span>
              <span className="font-mono">₹{subtotal.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Tax (GST 18%):</span>
              <span className="font-mono">₹{gstAmount.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-base font-black text-slate-900 border-t pt-2">
              <span>Total Payable:</span>
              <span className="font-mono">₹{total.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Thermal Receipt Layout
  return (
    <div className="w-full max-w-[340px] mx-auto bg-amber-50/15 text-slate-800 p-4 font-mono text-xs border border-dashed border-slate-300 shadow-md space-y-4">
      <div className="text-center leading-normal space-y-0.5">
        <span className="font-bold text-sm block">** TAX INVOICE **</span>
        <span className="font-bold text-slate-905 block">SYNERGY SALES & SERVICE</span>
        <div className="text-[10px] text-slate-505">Plot #14, Electronic City, Bangalore</div>
        <div className="text-[10px] text-slate-505">PH: +91 80 4421 9900 | GSTIN: {data.gstin}</div>
      </div>

      <div className="border-t border-dashed border-slate-300 pt-2 text-[10px] space-y-0.5 leading-normal">
        <div>RECEIPT NO: {data.invoiceNo}</div>
        <div>DATE: {data.date}</div>
        <div>CUSTOMER: {data.clientName}</div>
        <div>CONTACT: {data.clientContact}</div>
      </div>

      <div className="border-t border-dashed border-slate-300 py-2 space-y-2">
        <div className="flex justify-between font-bold text-[10px]">
          <span>ITEM DESCRIPTION</span>
          <span>AMOUNT</span>
        </div>
        <div className="space-y-1.5 text-[10px] divide-y divide-slate-100/50">
          {data.items.map((item, idx) => (
            <div key={idx} className="flex justify-between pt-1.5 items-start leading-snug">
              <div>
                <span>{item.desc}</span>
                <div className="text-[9px] text-slate-550">
                  {item.qty} x ₹{item.rate.toLocaleString("en-IN")} (GST {item.gst}%)
                </div>
              </div>
              <span className="font-mono font-bold">
                ₹{(item.qty * item.rate).toLocaleString("en-IN")}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-dashed border-slate-300 pt-2 space-y-1.5 text-[10px]">
        <div className="flex justify-between">
          <span>SUBTOTAL:</span>
          <span className="font-mono">₹{subtotal.toLocaleString("en-IN")}</span>
        </div>
        <div className="flex justify-between">
          <span>TAX (CGST 9%):</span>
          <span className="font-mono">₹{(gstAmount / 2).toLocaleString("en-IN")}</span>
        </div>
        <div className="flex justify-between">
          <span>TAX (SGST 9%):</span>
          <span className="font-mono">₹{(gstAmount / 2).toLocaleString("en-IN")}</span>
        </div>
        <div className="flex justify-between font-black text-sm pt-2 border-t border-dashed border-slate-300">
          <span>GRAND TOTAL:</span>
          <span className="font-mono">₹{total.toLocaleString("en-IN")}</span>
        </div>
      </div>

      <div className="text-center text-[10px] pt-4 leading-normal space-y-1">
        <div>=== THANK YOU FOR YOUR BUSINESS ===</div>
        <div className="text-[8px] text-slate-400">Track your AMC online at www.synergyservice.com</div>
      </div>
    </div>
  );
}

function InvoiceTemplatesVisualPanel() {
  const [templateTab, setTemplateTab] = useState<"Sales" | "Quotation" | "Purchase">("Sales");

  const [templates, setTemplates] = useState<InvoiceTemplateSelection[]>(() => {
    const initialList: InvoiceTemplateSelection[] = [
      // Sales Templates (4 types)
      {
        id: "TPL-01",
        name: "Modern GST A4",
        description: "Sleek modern format with detailed GST calculations, payment QR, and digital signatures. Best for standard business-to-business (B2B) billing.",
        image: "",
        isDefault: true,
        status: "Active",
        type: "Sales",
        layout: "A4",
        features: ["B2B & B2C GST", "Payment Gateway QR", "Authorized Signatory Sign", "HSN/SAC summary"]
      },
      {
        id: "TPL-02",
        name: "Classic Serif",
        description: "An elegant serif-based corporate layout with warm gold accents. Focuses on premium brand styling for premium/VIP clients.",
        image: "",
        isDefault: false,
        status: "Active",
        type: "Sales",
        layout: "A4",
        features: ["Premium Typography", "Dual Currency support", "Custom Header logo block", "Detailed terms list"]
      },
      {
        id: "TPL-03",
        name: "Elegant Minimalist",
        description: "A clean, charcoal grid-based layout prioritizing whitespace and readability. Perfect for creative agencies and consultancy service items.",
        image: "",
        isDefault: false,
        status: "Active",
        type: "Sales",
        layout: "A4",
        features: ["High whitespace design", "Clean borders", "Simple tax grids", "Compact totals summary"]
      },
      {
        id: "TPL-04",
        name: "Thermal 80mm POS",
        description: "Optimized thermal layout designed specifically for retail point-of-sale receipt printers. Highly compact, displaying itemized list and cashier name.",
        image: "",
        isDefault: false,
        status: "Active",
        type: "Sales",
        layout: "Thermal",
        features: ["80mm Roll width", "Compact totals", "Cashier reference info", "Barcoded invoice tracking"]
      },

      // Quotations (3 templates)
      {
        id: "TPL-Q01",
        name: "Professional Quotation",
        description: "Detailed sales bid template including validity period, payment milestones, scope of work summary, and explicit sign-off approvals block.",
        image: "",
        isDefault: true,
        status: "Active",
        type: "Quotation",
        layout: "A4",
        features: ["Terms & Scope blocks", "Validity countdown", "Signature validation", "Itemized breakdown"]
      },
      {
        id: "TPL-Q02",
        name: "Modern Estimate",
        description: "A quick estimate proposal form with minimal terms, intended for fast client confirmations and quick approvals via CRM links.",
        image: "",
        isDefault: false,
        status: "Active",
        type: "Quotation",
        layout: "A4",
        features: ["Interactive approval links", "Simple estimate grids", "Compact overview"]
      },
      {
        id: "TPL-Q03",
        name: "Classic Bid Sheet",
        description: "Formal procurement bid sheet with technical spec specifications references and structured bidding values table.",
        image: "",
        isDefault: false,
        status: "Active",
        type: "Quotation",
        layout: "A4",
        features: ["Structured specifications", "Double column costs", "Procurement format tags"]
      },

      // Purchase Invoices / Orders (3 templates)
      {
        id: "TPL-P01",
        name: "Standard Purchase Order",
        description: "Clean vendor-facing purchase order detailing shipping instructions, tax registration tags, billing office address, and payment terms.",
        image: "",
        isDefault: true,
        status: "Active",
        type: "Purchase",
        layout: "A4",
        features: ["Vendor address block", "Shipping details", "Auto-PO reference numbers", "Tax registration IDs"]
      },
      {
        id: "TPL-P02",
        name: "Material Intake Format",
        description: "Inventory intake template detailing ordered vs received quantities, physical warehouse intake codes, and inspection remarks fields.",
        image: "",
        isDefault: false,
        status: "Active",
        type: "Purchase",
        layout: "A4",
        features: ["Ordered vs Received columns", "Warehouse location tags", "Inspector notes block"]
      },
      {
        id: "TPL-P03",
        name: "Classic Purchase Invoice",
        description: "Internal accounts payable invoice format containing GL code references, cost center allocations, and corporate approval blocks.",
        image: "",
        isDefault: false,
        status: "Active",
        type: "Purchase",
        layout: "A4",
        features: ["Cost center tables", "GL ledger accounts list", "Internal approvals track"]
      }
    ];

    if (typeof window === "undefined") return initialList;
    const saved = localStorage.getItem("service360_invoice_templates");
    return saved ? JSON.parse(saved) : initialList;
  });

  const [previewTemplate, setPreviewTemplate] = useState<InvoiceTemplateSelection | null>(null);

  const handleSetDefault = (id: string, type: "Sales" | "Quotation" | "Purchase") => {
    const updated = templates.map((t) => {
      if (t.type === type) {
        return { ...t, isDefault: t.id === id };
      }
      return t;
    });
    setTemplates(updated);
    localStorage.setItem("service360_invoice_templates", JSON.stringify(updated));
    const selectedName = templates.find((t) => t.id === id)?.name;
    toast.success(`"${selectedName}" has been set as the default template for ${type} documents.`);
  };

  const currentTemplates = templates.filter((t) => t.type === templateTab);

  return (
    <div className="space-y-4">
      {/* Sub-tabs for template types */}
      <div className="flex justify-between items-center bg-card border rounded-xl p-2 shadow-sm">
        <Tabs value={templateTab} onValueChange={(v) => setTemplateTab(v as any)} className="w-full">
          <TabsList className="bg-muted/60 p-1 w-full sm:w-[380px]">
            <TabsTrigger value="Sales" className="flex-1 font-semibold text-xs py-2 cursor-pointer">
              Sales Invoices
            </TabsTrigger>
            <TabsTrigger value="Quotation" className="flex-1 font-semibold text-xs py-2 cursor-pointer">
              Quotations
            </TabsTrigger>
            <TabsTrigger value="Purchase" className="flex-1 font-semibold text-xs py-2 cursor-pointer">
              Purchase Invoices
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <Badge variant="outline" className="hidden sm:inline-flex text-[10px] font-bold text-muted-foreground bg-muted/20 px-2 py-0.5">
          {currentTemplates.length} Layouts Available
        </Badge>
      </div>

      {/* Grid displaying the templates layout */}
      <div className="grid gap-6 sm:grid-cols-2">
        {currentTemplates.map((tpl) => (
          <Card
            key={tpl.id}
            className={cn(
              "group relative overflow-hidden border-border/70 shadow-[var(--shadow-elegant)] hover:shadow-md transition-all duration-200",
              tpl.isDefault && "ring-2 ring-primary border-primary/20"
            )}
          >
            {/* Visual Card Miniature Template Layout Previews */}
            <div className="relative h-64 w-full overflow-hidden border-b flex items-center justify-center p-4 bg-slate-900/5 select-none">
              <MiniatureInvoiceLayout templateId={tpl.id} />

              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <Button
                  size="sm"
                  className="bg-white text-slate-800 hover:bg-slate-50 font-bold text-xs cursor-pointer shadow-sm"
                  onClick={() => setPreviewTemplate(tpl)}
                >
                  <Eye className="h-3.5 w-3.5 mr-1 text-primary" />
                  Full Preview
                </Button>
                <Button
                  size="sm"
                  variant="default"
                  disabled={tpl.isDefault}
                  onClick={() => handleSetDefault(tpl.id, tpl.type)}
                  className="bg-primary text-white hover:bg-primary/90 font-bold text-xs cursor-pointer shadow-sm"
                >
                  <Check className="h-3.5 w-3.5 mr-1" />
                  Set Default
                </Button>
              </div>

              {/* Status & Default Badges */}
              <div className="absolute top-3 left-3 flex gap-1.5">
                {tpl.isDefault && (
                  <Badge className="bg-primary text-primary-foreground font-black text-[9px] px-2 py-0.5 border-0 shadow-sm uppercase tracking-wide">
                    Default
                  </Badge>
                )}
                <Badge className="bg-emerald-500 text-white font-extrabold text-[9px] px-2 py-0.5 border-0 shadow-sm uppercase tracking-wide">
                  {tpl.layout} Layout
                </Badge>
              </div>
            </div>

            {/* Info details */}
            <CardContent className="p-4 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                  {tpl.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                  {tpl.description}
                </p>
              </div>

              {/* Features badges */}
              <div className="flex flex-wrap gap-1.5 pt-1.5">
                {tpl.features.map((f, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center rounded-full bg-slate-50 border border-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-600"
                  >
                    {f}
                  </span>
                ))}
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 justify-end border-t pt-3 mt-2 no-print">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={tpl.isDefault}
                  onClick={() => handleSetDefault(tpl.id, tpl.type)}
                  className="h-8 text-[10px] font-bold border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shadow-xs gap-1"
                >
                  Set as Default
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewTemplate(tpl)}
                  className="h-8 text-[10px] font-bold border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shadow-xs gap-1"
                >
                  <Eye className="h-3 w-3 text-primary" /> View Details
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Large Full Preview Dialog Modal */}
      <Dialog open={!!previewTemplate} onOpenChange={(v) => !v && setPreviewTemplate(null)}>
        <DialogContent className="sm:max-w-2xl bg-card border-border overflow-y-auto max-h-[90vh]">
          <DialogHeader className="pb-3 border-b">
            <div className="flex justify-between items-center pr-6">
              <DialogTitle className="font-black text-lg text-foreground flex items-center gap-2">
                <FileCode2 className="h-5 w-5 text-primary" />
                {previewTemplate?.name} — Live Preview
              </DialogTitle>
              {previewTemplate?.isDefault && (
                <Badge className="bg-primary text-primary-foreground font-black text-[9px] px-2 py-0.5 border-0 uppercase tracking-wide">
                  Default Layout
                </Badge>
              )}
            </div>
          </DialogHeader>

          {previewTemplate && (
            <div className="space-y-4 py-2">
              {/* Actual Live Code-based Layout preview */}
              <div className="rounded-xl border bg-slate-900/5 p-4 flex justify-center items-start shadow-inner overflow-hidden max-h-[550px] overflow-y-auto">
                <LiveInvoicePreview templateId={previewTemplate.id} data={dummyInvoiceData} />
              </div>

              {/* Details & options info */}
              <div className="space-y-3 text-xs">
                <div>
                  <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Layout Description</span>
                  <p className="text-slate-700 mt-1 leading-normal">{previewTemplate.description}</p>
                </div>
                <div>
                  <span className="font-bold text-slate-500 uppercase tracking-wide text-[10px] block">Technical Features Injected</span>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {previewTemplate.features.map((f, i) => (
                      <span key={i} className="inline-flex items-center rounded bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 justify-end border-t pt-4 mt-4">
                <Button
                  variant="outline"
                  onClick={() => setPreviewTemplate(null)}
                  className="cursor-pointer h-9 text-xs font-bold px-4 border-slate-200"
                >
                  Close Preview
                </Button>
                <Button
                  disabled={previewTemplate.isDefault}
                  onClick={() => {
                    handleSetDefault(previewTemplate.id, previewTemplate.type);
                    setPreviewTemplate(null);
                  }}
                  className="cursor-pointer h-9 text-xs font-bold px-5 bg-primary text-white hover:bg-primary/95"
                >
                  Set as Active Default
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ---------------- Lead Form Master Visual Panel ---------------- */

const LEAD_FORM_STORAGE_KEY = "service360_lead_form_product_config";

interface LeadFormProductItem {
  id: string;
  name: string;
  mrp: number;
  description: string;
  badge: string;
  enabled: boolean;
  images: string[];
  specs: Array<{ label: string; value: string }>;
}

interface LeadFormStorageConfig {
  displayMode: "all" | "selected";
  products: LeadFormProductItem[];
  updatedAt: string;
}

const DEFAULT_LEAD_FORM_PRODUCTS: LeadFormProductItem[] = [
  {
    id: "lfp-1",
    name: "Aqua Peral Copper RO+CAA",
    mrp: 18500,
    description: "Advanced active copper charger with alkaline pH balancing booster.",
    badge: "Best Seller",
    enabled: true,
    images: [
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "RO + UV + UF + CAA" },
      { label: "Storage Capacity", value: "8 Litres" },
      { label: "Body Material", value: "ABS Food-Grade Plastic" },
    ],
  },
  {
    id: "lfp-2",
    name: "Aqua Grand+ RO UV UF",
    mrp: 16000,
    description: "Double purification technology with active mineral retention control.",
    badge: "Popular",
    enabled: true,
    images: [
      "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "RO + UV + UF" },
      { label: "Storage Capacity", value: "9 Litres" },
      { label: "Body Material", value: "High-Grade Engineered Plastic" },
    ],
  },
  {
    id: "lfp-3",
    name: "Aqua Bliss RO+UV",
    mrp: 14500,
    description: "Compact wall-mount design optimal for low TDS input sources.",
    badge: "Eco-friendly",
    enabled: true,
    images: [
      "https://images.unsplash.com/photo-1527018601619-a508a2be00cd?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "RO + UV" },
      { label: "Storage Capacity", value: "7 Litres" },
      { label: "Body Material", value: "ABS Food-Grade Plastic" },
    ],
  },
  {
    id: "lfp-4",
    name: "Aqua Active Copper RO+UV",
    mrp: 17500,
    description: "Triple active copper charging nodes for enriched mineral health.",
    badge: "New",
    enabled: true,
    images: [
      "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "RO + UV + Active Copper" },
      { label: "Storage Capacity", value: "8 Litres" },
      { label: "Body Material", value: "ABS Food-Grade Plastic" },
    ],
  },
  {
    id: "lfp-5",
    name: "Aqua Fresh EP RO+UV",
    mrp: 15500,
    description: "High-capacity purification membrane for large family volumes.",
    badge: "Heavy Duty",
    enabled: true,
    images: [
      "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "Double RO + UV" },
      { label: "Storage Capacity", value: "10 Litres" },
      { label: "Body Material", value: "Heavy-Duty ABS Plastic" },
    ],
  },
];

function LeadFormMasterVisualPanel() {
  const [displayMode, setDisplayMode] = useState<"all" | "selected">(() => {
    if (typeof window === "undefined") return "all";
    try {
      const saved = localStorage.getItem(LEAD_FORM_STORAGE_KEY);
      if (saved) {
        const parsed: LeadFormStorageConfig = JSON.parse(saved);
        if (parsed.displayMode) return parsed.displayMode;
      }
    } catch (e) {}
    return "all";
  });

  const [products, setProducts] = useState<LeadFormProductItem[]>(() => {
    if (typeof window === "undefined") return DEFAULT_LEAD_FORM_PRODUCTS;
    try {
      const saved = localStorage.getItem(LEAD_FORM_STORAGE_KEY);
      if (saved) {
        const parsed: LeadFormStorageConfig = JSON.parse(saved);
        if (Array.isArray(parsed.products) && parsed.products.length > 0) {
          return parsed.products;
        }
      }
    } catch (e) {}
    return DEFAULT_LEAD_FORM_PRODUCTS;
  });

  const [search, setSearch] = useState("");
  const [activeBadgeFilter, setActiveBadgeFilter] = useState("all");
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  // New product dialog fields
  const [newName, setNewName] = useState("");
  const [newMrp, setNewMrp] = useState("");
  const [newBadge, setNewBadge] = useState("Popular");
  const [newDescription, setNewDescription] = useState("");
  const [newTech, setNewTech] = useState("RO + UV");
  const [newCapacity, setNewCapacity] = useState("8 Litres");

  // Save changes to localStorage helper
  const persistConfig = (mode: "all" | "selected", prods: LeadFormProductItem[]) => {
    const config: LeadFormStorageConfig = {
      displayMode: mode,
      products: prods,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(LEAD_FORM_STORAGE_KEY, JSON.stringify(config));
      window.dispatchEvent(new Event("storage"));
    } catch (e) {
      console.warn("Error saving lead form config", e);
    }
  };

  const handleModeChange = (mode: "all" | "selected") => {
    setDisplayMode(mode);
    persistConfig(mode, products);
    toast.success(
      mode === "all"
        ? "Display Mode updated: All products will be shown on public lead form."
        : "Display Mode updated: Only selected products will be shown on public lead form."
    );
  };

  const handleToggleProduct = (id: string, enabled: boolean) => {
    const updated = products.map((p) => (p.id === id ? { ...p, enabled } : p));
    setProducts(updated);
    persistConfig(displayMode, updated);
    toast.success("Updated product visibility on public lead form.");
  };

  const handleEnableAll = () => {
    const updated = products.map((p) => ({ ...p, enabled: true }));
    setProducts(updated);
    persistConfig(displayMode, updated);
    toast.success("All products enabled for public lead form.");
  };

  const handleDisableAll = () => {
    const updated = products.map((p) => ({ ...p, enabled: false }));
    setProducts(updated);
    persistConfig(displayMode, updated);
    toast.info("All products disabled for public lead form.");
  };

  const handleResetDefaults = () => {
    setProducts(DEFAULT_LEAD_FORM_PRODUCTS);
    setDisplayMode("all");
    persistConfig("all", DEFAULT_LEAD_FORM_PRODUCTS);
    toast.success("Lead form settings reset to defaults.");
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error("Please enter a product name");
      return;
    }
    const mrpNum = Number(newMrp) || 15000;
    const newProduct: LeadFormProductItem = {
      id: `lfp-${Date.now()}`,
      name: newName.trim(),
      mrp: mrpNum,
      description:
        newDescription.trim() ||
        "Advanced water purification system with multi-stage filtration technology.",
      badge: newBadge.trim() || "New",
      enabled: true,
      images: [
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=80",
      ],
      specs: [
        { label: "Purification Tech", value: newTech.trim() || "RO + UV" },
        { label: "Storage Capacity", value: newCapacity.trim() || "8 Litres" },
      ],
    };

    const updated = [newProduct, ...products];
    setProducts(updated);
    persistConfig(displayMode, updated);
    setAddDialogOpen(false);
    setNewName("");
    setNewMrp("");
    setNewDescription("");
    toast.success(`Product "${newProduct.name}" added to Lead Form Master.`);
  };

  const handleDeleteProduct = (id: string, name: string) => {
    const updated = products.filter((p) => p.id !== id);
    setProducts(updated);
    persistConfig(displayMode, updated);
    toast.info(`Product "${name}" removed.`);
  };

  const enabledCount = products.filter((p) => p.enabled).length;

  const filteredProducts = products.filter((p) => {
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchesSearch =
        p.name.toLowerCase().includes(q) ||
        p.badge.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      if (!matchesSearch) return false;
    }
    if (activeBadgeFilter === "enabled") return p.enabled;
    if (activeBadgeFilter === "disabled") return !p.enabled;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Overview Card */}
      <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <Sparkles className="h-4 w-4" />
              </div>
              <h2 className="text-lg font-bold text-foreground tracking-tight">
                Public Lead Form Product Display Master
              </h2>
            </div>
            <p className="text-xs text-muted-foreground max-w-2xl">
              Control which water purifier models are shown to public visitors requesting a quote on{" "}
              <code className="bg-muted px-1.5 py-0.5 rounded text-foreground font-mono">/leads/public-form</code>.
              Choose between showing all active catalog items or selectively handpicking enabled models.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" asChild className="gap-1.5 font-bold text-xs h-9 cursor-pointer">
              <a href="/leads/public-form" target="_blank" rel="noreferrer">
                <ExternalLink className="h-3.5 w-3.5 text-primary" />
                <span>Open Public Form</span>
              </a>
            </Button>
            <Button
              size="sm"
              onClick={() => {
                persistConfig(displayMode, products);
                toast.success("Lead form product configuration saved successfully!");
              }}
              className="gap-1.5 font-bold text-xs h-9 cursor-pointer shadow-xs"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Save Settings</span>
            </Button>
          </div>
        </div>

        {/* Stats Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border/60">
          <div className="rounded-xl border bg-muted/30 p-3 flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Total Products</span>
            <span className="text-sm font-extrabold text-foreground">{products.length} Models</span>
          </div>

          <div className="rounded-xl border bg-muted/30 p-3 flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Enabled on Form</span>
            <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
              {displayMode === "all" ? `${products.length} (All Visible)` : `${enabledCount} Selected`}
            </span>
          </div>

          <div className="rounded-xl border bg-muted/30 p-3 flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Active Policy</span>
            <Badge
              variant={displayMode === "all" ? "default" : "secondary"}
              className="text-[11px] font-bold"
            >
              {displayMode === "all" ? "Display All" : "Selected Only"}
            </Badge>
          </div>
        </div>
      </div>

      {/* Mode Selection Cards: All vs Selected */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-foreground uppercase tracking-wider block">
          Step 1: Choose Public Form Display Policy
        </label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card 1: Display All Products */}
          <div
            onClick={() => handleModeChange("all")}
            className={cn(
              "relative rounded-xl border p-4 cursor-pointer transition-all duration-150 flex flex-col justify-between gap-3 shadow-xs",
              displayMode === "all"
                ? "bg-primary/5 border-primary ring-2 ring-primary/20 shadow-sm"
                : "bg-card border-border hover:border-primary/40 hover:bg-muted/30"
            )}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={cn(
                    "h-9 w-9 rounded-lg flex items-center justify-center transition-colors",
                    displayMode === "all"
                      ? "bg-primary text-primary-foreground font-bold"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <Globe className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-foreground">Display All Products</h4>
                  <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
                    Show all {products.length} models in the public dropdown
                  </p>
                </div>
              </div>

              <div
                className={cn(
                  "h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                  displayMode === "all"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-muted-foreground/30 bg-transparent"
                )}
              >
                {displayMode === "all" && <Check className="h-3 w-3 stroke-[3]" />}
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Every active water purifier model in the catalog is automatically visible to visitors
              on the public lead quote request form. Recommended when you want to maximize customer
              selection options.
            </p>

            <div className="pt-2 border-t border-border/50 flex items-center justify-between text-[11px] font-semibold">
              <span className="text-muted-foreground">Status:</span>
              <span className={displayMode === "all" ? "text-primary font-bold" : "text-muted-foreground"}>
                {displayMode === "all" ? "✓ Currently Active" : "Click to Activate"}
              </span>
            </div>
          </div>

          {/* Card 2: Display Selected Products */}
          <div
            onClick={() => handleModeChange("selected")}
            className={cn(
              "relative rounded-xl border p-4 cursor-pointer transition-all duration-150 flex flex-col justify-between gap-3 shadow-xs",
              displayMode === "selected"
                ? "bg-primary/5 border-primary ring-2 ring-primary/20 shadow-sm"
                : "bg-card border-border hover:border-primary/40 hover:bg-muted/30"
            )}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={cn(
                    "h-9 w-9 rounded-lg flex items-center justify-center transition-colors",
                    displayMode === "selected"
                      ? "bg-primary text-primary-foreground font-bold"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-foreground">Display Selected Products Only</h4>
                  <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
                    Filter dropdown to {enabledCount} enabled item(s) below
                  </p>
                </div>
              </div>

              <div
                className={cn(
                  "h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                  displayMode === "selected"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-muted-foreground/30 bg-transparent"
                )}
              >
                {displayMode === "selected" && <Check className="h-3 w-3 stroke-[3]" />}
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Only explicitly toggled models below will appear in the public form. Perfect for
              promoting specific featured models, managing out-of-stock items, or tailoring campaigns.
            </p>

            <div className="pt-2 border-t border-border/50 flex items-center justify-between text-[11px] font-semibold">
              <span className="text-muted-foreground">Status:</span>
              <span
                className={
                  displayMode === "selected" ? "text-primary font-bold" : "text-muted-foreground"
                }
              >
                {displayMode === "selected" ? "✓ Currently Active" : "Click to Activate"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Step 2: Product Visibility Controls & Table */}
      <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Step 2: Manage Products & Visibility Toggles
            </h3>
            <p className="text-xs text-muted-foreground">
              {displayMode === "all"
                ? "All products are visible under current 'Display All' mode. You can toggle switches below to prepare a custom selection."
                : `Currently displaying ${enabledCount} of ${products.length} products on the public lead form.`}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={handleEnableAll}
              className="h-8 text-xs font-semibold cursor-pointer"
            >
              Enable All
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDisableAll}
              className="h-8 text-xs font-semibold cursor-pointer"
            >
              Disable All
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetDefaults}
              className="h-8 text-xs font-semibold cursor-pointer"
            >
              Reset
            </Button>
            <Button
              size="sm"
              onClick={() => setAddDialogOpen(true)}
              className="h-8 text-xs font-bold gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Product Model
            </Button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search product model by name, tech or badge..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 pl-8 text-xs bg-background"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {[
              { label: `All (${products.length})`, value: "all" },
              { label: `Enabled (${enabledCount})`, value: "enabled" },
              { label: `Disabled (${products.length - enabledCount})`, value: "disabled" },
            ].map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setActiveBadgeFilter(f.value)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer border",
                  activeBadgeFilter === f.value
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted/40 text-muted-foreground hover:bg-muted border-border"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Product Rows Table */}
        <div className="rounded-xl border overflow-hidden">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-muted/50 border-b text-left text-muted-foreground font-bold">
                <th className="p-3 w-32">Form Status</th>
                <th className="p-3">Product Model</th>
                <th className="p-3 hidden md:table-cell">Specifications</th>
                <th className="p-3">Catalog MRP</th>
                <th className="p-3">Badge</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground italic">
                    No products found matching &ldquo;{search}&rdquo;.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isVisibleOnForm = displayMode === "all" || p.enabled;
                  return (
                    <tr
                      key={p.id}
                      className={cn(
                        "hover:bg-muted/30 transition-colors",
                        !p.enabled && displayMode === "selected" && "opacity-60 bg-muted/10"
                      )}
                    >
                      {/* Toggle Column */}
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={p.enabled}
                            onCheckedChange={(checked) => handleToggleProduct(p.id, checked)}
                            className="cursor-pointer"
                          />
                          <span
                            className={cn(
                              "text-[11px] font-bold",
                              p.enabled ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                            )}
                          >
                            {p.enabled ? "Visible" : "Hidden"}
                          </span>
                        </div>
                      </td>

                      {/* Product Name & Details */}
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-lg overflow-hidden border bg-background shrink-0 shadow-2xs">
                            <img
                              src={p.images[0] || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=200"}
                              alt={p.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="space-y-0.5">
                            <div className="font-bold text-foreground text-xs flex items-center gap-1.5">
                              <span>{p.name}</span>
                              {isVisibleOnForm && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-600 font-semibold border border-emerald-500/20">
                                  Live on Form
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground line-clamp-1 max-w-md">
                              {p.description}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Specs */}
                      <td className="p-3 hidden md:table-cell">
                        <div className="text-[11px] text-muted-foreground space-y-0.5">
                          {p.specs?.slice(0, 2).map((s, idx) => (
                            <div key={idx} className="flex gap-1.5">
                              <span className="font-semibold text-foreground">{s.label}:</span>
                              <span>{s.value}</span>
                            </div>
                          ))}
                        </div>
                      </td>

                      {/* MRP */}
                      <td className="p-3">
                        <span className="font-mono font-bold text-foreground text-xs">
                          ₹{p.mrp.toLocaleString("en-IN")}
                        </span>
                      </td>

                      {/* Badge */}
                      <td className="p-3">
                        {p.badge && (
                          <Badge variant="outline" className="text-[10px] font-bold">
                            {p.badge}
                          </Badge>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="p-3 text-right">
                        {p.id.startsWith("lfp-") && !DEFAULT_LEAD_FORM_PRODUCTS.some((d) => d.id === p.id) ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            className="h-7 w-7 text-destructive hover:bg-destructive/10 cursor-pointer"
                            title="Delete custom model"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        ) : (
                          <span className="text-[10px] text-muted-foreground font-mono">System</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add New Product Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" />
              Add Product Model to Lead Form
            </DialogTitle>
            <DialogDescription className="text-xs">
              Add a new water purifier model with specifications and catalog MRP for the public form.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddProduct} className="space-y-3.5 py-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Product Model Name *</label>
              <Input
                placeholder="e.g. Aqua Prime Alkaline RO+UV"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Catalog MRP (₹) *</label>
                <Input
                  type="number"
                  placeholder="e.g. 17500"
                  value={newMrp}
                  onChange={(e) => setNewMrp(e.target.value)}
                  className="h-9 text-xs font-mono font-bold"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Badge Tag</label>
                <Input
                  placeholder="e.g. Best Seller, New"
                  value={newBadge}
                  onChange={(e) => setNewBadge(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Purification Tech</label>
                <Input
                  placeholder="e.g. RO + UV + Alkaline"
                  value={newTech}
                  onChange={(e) => setNewTech(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Storage Capacity</label>
                <Input
                  placeholder="e.g. 9 Litres"
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Short Description</label>
              <Textarea
                placeholder="Key benefits and feature highlights..."
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                rows={2}
                className="text-xs resize-none"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddDialogOpen(false)}
                className="h-8 text-xs cursor-pointer"
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" className="h-8 text-xs font-bold gap-1 cursor-pointer">
                <Plus className="h-3.5 w-3.5" />
                Add Model
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BarcodeDesignerDialog({ open, row, onClose }: { open: boolean; row: MasterRow | null; onClose: () => void }) {
  const [templateName, setTemplateName] = useState("Standard Product Tag");
  const [width, setWidth] = useState(50);
  const [height, setHeight] = useState(30);
  const [fontSize, setFontSize] = useState<"sm" | "md" | "lg">("md");
  const [alignment, setAlignment] = useState<"left" | "center" | "right">("center");

  const [showLogo, setShowLogo] = useState(true);
  const [showName, setShowName] = useState(true);
  const [showSku, setShowSku] = useState(true);
  const [showBarcode, setShowBarcode] = useState(true);
  const [barcodeType, setBarcodeType] = useState<"code128" | "ean13" | "qr">("code128");
  const [showPrice, setShowPrice] = useState(true);
  const [showBatch, setShowBatch] = useState(false);
  const [showSerial, setShowSerial] = useState(false);
  const [showDates, setShowDates] = useState(true);
  const [showWarranty, setShowWarranty] = useState(false);
  const [customText, setCustomText] = useState("Nexus Quality Certified");

  const [savedTemplates, setSavedTemplates] = useState<string[]>([
    "Standard Product Tag",
    "Compact Spares Label",
    "Shipment Tag 100x150",
  ]);

  const handleSaveTemplate = () => {
    if (!templateName.trim()) {
      toast.error("Please enter a template name");
      return;
    }
    if (!savedTemplates.includes(templateName)) {
      setSavedTemplates([...savedTemplates, templateName]);
    }
    toast.success(`Template Layout "${templateName}" saved successfully!`);
  };

  const handleLoadTemplate = (name: string) => {
    setTemplateName(name);
    if (name === "Compact Spares Label") {
      setWidth(40);
      setHeight(25);
      setFontSize("sm");
      setAlignment("left");
      setShowLogo(false);
      setShowName(true);
      setShowSku(true);
      setShowBarcode(true);
      setBarcodeType("code128");
      setShowPrice(true);
      setShowDates(false);
      setShowWarranty(false);
      setCustomText("");
    } else if (name === "Shipment Tag 100x150") {
      setWidth(100);
      setHeight(150);
      setFontSize("lg");
      setAlignment("center");
      setShowLogo(true);
      setShowName(true);
      setShowSku(true);
      setShowBarcode(true);
      setBarcodeType("qr");
      setShowPrice(false);
      setShowBatch(true);
      setShowSerial(true);
      setShowDates(true);
      setShowWarranty(true);
      setCustomText("Fragile - Handle With Care");
    } else {
      setWidth(50);
      setHeight(30);
      setFontSize("md");
      setAlignment("center");
      setShowLogo(true);
      setShowName(true);
      setShowSku(true);
      setShowBarcode(true);
      setBarcodeType("code128");
      setShowPrice(true);
      setShowBatch(false);
      setShowSerial(false);
      setShowDates(true);
      setShowWarranty(false);
      setCustomText("Nexus Quality Certified");
    }
    toast.success(`Layout template "${name}" loaded!`);
  };

  if (!row) return null;

  const rowName = row.name;
  const rowSku = row.meta?.productSku || row.meta?.sku || "RM100";
  const rowBarcode = row.meta?.barcode || "890123456789";
  const rowPrice = row.meta?.price || row.meta?.sell || 850;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0 border-border bg-card">
        <DialogHeader className="px-6 py-4 border-b bg-muted/20">
          <div className="flex items-center gap-2">
            <Barcode className="h-5 w-5 text-primary" />
            <div>
              <DialogTitle className="text-lg font-bold">Barcode Designer & Label Customizer</DialogTitle>
              <DialogDescription className="text-xs">
                Design, preview, and save reusable label configurations for <b>{rowName}</b>.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-border">
          <div className="md:col-span-7 p-6 space-y-5 overflow-y-auto max-h-[calc(90vh-130px)] scrollbar-none">
            <div className="bg-muted/30 p-3 rounded-lg border border-border space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Layout Templates</div>
              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2">
                  <Select value={templateName} onValueChange={handleLoadTemplate}>
                    <SelectTrigger className="h-9">
                      <SelectValue placeholder="Select template" />
                    </SelectTrigger>
                    <SelectContent>
                      {savedTemplates.map((t) => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-1.5 col-span-2">
                  <Input
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    placeholder="New layout name"
                    className="h-9 text-xs"
                  />
                  <Button size="sm" onClick={handleSaveTemplate} className="h-9 px-3 text-xs gap-1">
                    <Plus className="h-3 w-3" /> Save Layout
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Label Dimensions & Styles</div>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Width (mm)">
                  <Input type="number" value={width} onChange={(e) => setWidth(Number(e.target.value))} className="h-9" />
                </Field>
                <Field label="Height (mm)">
                  <Input type="number" value={height} onChange={(e) => setHeight(Number(e.target.value))} className="h-9" />
                </Field>
                <Field label="Font Size">
                  <Select value={fontSize} onValueChange={(val: any) => setFontSize(val)}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sm">Small</SelectItem>
                      <SelectItem value="md">Medium</SelectItem>
                      <SelectItem value="lg">Large</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Text Alignment">
                  <Select value={alignment} onValueChange={(val: any) => setAlignment(val)}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="left">Left Aligned</SelectItem>
                      <SelectItem value="center">Centered</SelectItem>
                      <SelectItem value="right">Right Aligned</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Barcode Type">
                  <Select value={barcodeType} onValueChange={(val: any) => setBarcodeType(val)}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="code128">Code 128 (1D Barcode)</SelectItem>
                      <SelectItem value="ean13">EAN-13 (Retail Standard)</SelectItem>
                      <SelectItem value="qr">QR Code (2D DataMatrix)</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Customize Printed Elements</div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center justify-between p-2 rounded border bg-muted/10">
                  <span className="text-xs font-medium">Company Logo</span>
                  <Switch checked={showLogo} onCheckedChange={setShowLogo} />
                </div>
                <div className="flex items-center justify-between p-2 rounded border bg-muted/10">
                  <span className="text-xs font-medium">Product Name</span>
                  <Switch checked={showName} onCheckedChange={setShowName} />
                </div>
                <div className="flex items-center justify-between p-2 rounded border bg-muted/10">
                  <span className="text-xs font-medium">Product SKU</span>
                  <Switch checked={showSku} onCheckedChange={setShowSku} />
                </div>
                <div className="flex items-center justify-between p-2 rounded border bg-muted/10">
                  <span className="text-xs font-medium">Render Barcode</span>
                  <Switch checked={showBarcode} onCheckedChange={setShowBarcode} />
                </div>
                <div className="flex items-center justify-between p-2 rounded border bg-muted/10">
                  <span className="text-xs font-medium">Price / MRP Info</span>
                  <Switch checked={showPrice} onCheckedChange={setShowPrice} />
                </div>
                <div className="flex items-center justify-between p-2 rounded border bg-muted/10">
                  <span className="text-xs font-medium">Batch Number</span>
                  <Switch checked={showBatch} onCheckedChange={setShowBatch} />
                </div>
                <div className="flex items-center justify-between p-2 rounded border bg-muted/10">
                  <span className="text-xs font-medium">Serial Number</span>
                  <Switch checked={showSerial} onCheckedChange={setShowSerial} />
                </div>
                <div className="flex items-center justify-between p-2 rounded border bg-muted/10">
                  <span className="text-xs font-medium">Mfg & Expiry Dates</span>
                  <Switch checked={showDates} onCheckedChange={setShowDates} />
                </div>
                <div className="flex items-center justify-between p-2 rounded border bg-muted/10">
                  <span className="text-xs font-medium">Warranty Details</span>
                  <Switch checked={showWarranty} onCheckedChange={setShowWarranty} />
                </div>
              </div>

              <Field label="Custom Text (Footer / Tagline)">
                <Input value={customText} onChange={(e) => setCustomText(e.target.value)} placeholder="Nexus Certified Quality tag" className="h-9 text-xs" />
              </Field>
            </div>
          </div>

          <div className="md:col-span-5 p-6 bg-muted/10 flex flex-col justify-between min-h-[400px]">
            <div className="space-y-4 flex-1 flex flex-col">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Live Label Preview</span>
                <span className="text-[10px] text-muted-foreground font-mono bg-muted px-2 py-0.5 rounded border">
                  {width} x {height} mm
                </span>
              </div>

              <div className="flex-1 flex items-center justify-center p-4 border border-dashed rounded-lg bg-slate-100/50">
                <Card
                  className={cn(
                    "bg-white text-black p-4 border border-slate-900 shadow-md transition-all flex flex-col justify-between select-none overflow-hidden",
                    fontSize === "sm" ? "text-xs gap-1" : fontSize === "lg" ? "text-base gap-2" : "text-sm gap-1.5"
                  )}
                  style={{
                    width: `${Math.min(Math.max(width * 3.5, 140), 280)}px`,
                    minHeight: `${Math.min(Math.max(height * 2.5, 90), 380)}px`,
                    textAlign: alignment,
                  }}
                >
                  {showLogo && (
                    <div className={cn("flex items-center gap-1 font-bold border-b pb-1 text-slate-800 text-[10px]", alignment === "center" ? "justify-center" : alignment === "right" ? "justify-end" : "justify-start")}>
                      <span className="h-3 w-3 rounded-full bg-slate-900 text-white flex items-center justify-center text-[7px]">N</span>
                      <span>NEXUS ENTERPRISES</span>
                    </div>
                  )}

                  {showName && (
                    <div className="font-extrabold uppercase tracking-tight text-slate-900 leading-tight">
                      {rowName}
                    </div>
                  )}

                  {showSku && (
                    <div className="text-[10px] font-mono font-semibold text-slate-600">
                      SKU: <span className="text-slate-900">{rowSku}</span>
                    </div>
                  )}

                  {(showBatch || showSerial) && (
                    <div className={cn("flex flex-wrap gap-2 text-[9px] font-mono text-slate-500", alignment === "center" ? "justify-center" : alignment === "right" ? "justify-end" : "justify-start")}>
                      {showBatch && <span>BCH: <b className="text-slate-800">B26-89A</b></span>}
                      {showSerial && <span>SRN: <b className="text-slate-800">NXS-00817</b></span>}
                    </div>
                  )}

                  {showPrice && (
                    <div className="text-xs font-bold text-slate-900">
                      MRP: <span className="text-sm font-black">₹{rowPrice}</span> <span className="text-[9px] font-normal text-slate-500">(Incl. of taxes)</span>
                    </div>
                  )}

                  {showDates && (
                    <div className={cn("flex gap-2 text-[9px] font-mono text-slate-500", alignment === "center" ? "justify-center" : alignment === "right" ? "justify-end" : "justify-start")}>
                      <span>MFD: <span className="text-slate-800 font-semibold">08/2026</span></span>
                      <span>EXP: <span className="text-slate-800 font-semibold">08/2029</span></span>
                    </div>
                  )}

                  {showWarranty && (
                    <div className="text-[9px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded inline-block max-w-max mx-auto border border-indigo-100">
                      ★ 12 Months Warranty Shield
                    </div>
                  )}

                  {showBarcode && (
                    <div className="py-1">
                      {barcodeType === "qr" ? (
                        <div className="flex justify-center py-1">
                          <div className="h-16 w-16 bg-slate-900 p-1.5 rounded flex flex-col justify-between relative">
                            <div className="flex justify-between h-4 w-full">
                              <div className="h-3 w-3 border-[2px] border-white bg-slate-900 rounded-[1px]" />
                              <div className="h-3 w-3 border-[2px] border-white bg-slate-900 rounded-[1px]" />
                            </div>
                            <div className="absolute inset-0 m-auto h-8 w-8 bg-slate-900 flex flex-wrap gap-[2px] p-0.5 justify-center items-center opacity-85">
                              {Array.from({ length: 16 }).map((_, i) => (
                                <div key={i} className={cn("h-1 w-1 rounded-[0.5px]", i % 3 === 0 ? "bg-white" : "bg-slate-900")} />
                              ))}
                            </div>
                            <div className="flex justify-between h-4 w-full items-end">
                              <div className="h-3 w-3 border-[2px] border-white bg-slate-900 rounded-[1px]" />
                              <div className="h-1.5 w-1.5 bg-white rounded-[0.5px]" />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          <div className={cn("flex gap-[1px] h-9 w-full bg-white", alignment === "center" ? "justify-center" : alignment === "right" ? "justify-end" : "justify-start")}>
                            {Array.from({ length: 42 }).map((_, i) => {
                              const widths = [1, 2, 1, 3, 1, 2, 4, 1, 2, 1];
                              const isBar = i % 2 === 0;
                              const w = widths[i % widths.length];
                              return isBar ? (
                                <div
                                  key={i}
                                  className="bg-slate-950 h-full shrink-0"
                                  style={{ width: `${w}px` }}
                                />
                              ) : (
                                <div
                                  key={i}
                                  className="bg-white h-full shrink-0"
                                  style={{ width: `${w}px` }}
                                />
                              );
                            })}
                          </div>
                          <div className="text-[9px] font-mono font-medium tracking-widest text-slate-800">
                            {rowBarcode}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {customText && (
                    <div className="text-[9px] text-slate-500 font-medium italic border-t pt-1 mt-0.5">
                      {customText}
                    </div>
                  )}
                </Card>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-border flex flex-col sm:flex-row gap-2">
              <Button
                onClick={() => {
                  toast.success(`Printing barcode label to standard POS label printer...`);
                  onClose();
                }}
                className="flex-1 text-xs gap-1.5 h-10 font-bold bg-slate-900 hover:bg-slate-800 text-white"
              >
                <Printer className="h-4 w-4" /> Print Label
              </Button>
              <Button
                onClick={() => {
                  toast.success(`Exporting high-resolution PNG template standard-label.png...`);
                  onClose();
                }}
                variant="outline"
                className="flex-1 text-xs gap-1.5 h-10 border-slate-300 hover:bg-slate-50 font-bold"
              >
                <Download className="h-4 w-4" /> Download Label
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter className="px-6 py-3 border-t bg-muted/20">
          <Button variant="outline" onClick={onClose} className="h-9 text-xs">
            Close Designer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function BulkBarcodeDesignerDialog({ open, onClose, master }: { open: boolean; onClose: () => void; master: MasterDef }) {
  const [templateName, setTemplateName] = useState("Standard Product Tag");
  const [width, setWidth] = useState(50);
  const [height, setHeight] = useState(30);
  const [fontSize, setFontSize] = useState<"sm" | "md" | "lg">("md");
  const [alignment, setAlignment] = useState<"left" | "center" | "right">("center");

  const [showLogo, setShowLogo] = useState(true);
  const [showName, setShowName] = useState(true);
  const [showSku, setShowSku] = useState(true);
  const [showBarcode, setShowBarcode] = useState(true);
  const [barcodeType, setBarcodeType] = useState<"code128" | "ean13" | "qr">("code128");
  const [showPrice, setShowPrice] = useState(true);
  const [showBatch, setShowBatch] = useState(false);
  const [showSerial, setShowOpenSerial] = useState(false);
  const [showDates, setShowDates] = useState(true);
  const [showWarranty, setShowWarranty] = useState(false);
  const [customText, setCustomText] = useState("Nexus Quality Certified");

  const [savedTemplates, setSavedTemplates] = useState<string[]>([
    "Standard Product Tag",
    "Compact Spares Label",
    "Shipment Tag 100x150",
  ]);

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "auto" | "manual">("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewIndex, setPreviewIndex] = useState(0);

  const handleLoadTemplate = (name: string) => {
    setTemplateName(name);
    if (name === "Compact Spares Label") {
      setWidth(40);
      setHeight(25);
      setFontSize("sm");
      setAlignment("left");
      setShowLogo(false);
      setShowName(true);
      setShowSku(true);
      setShowBarcode(true);
      setBarcodeType("code128");
      setShowPrice(true);
      setShowDates(false);
      setShowWarranty(false);
      setCustomText("");
    } else if (name === "Shipment Tag 100x150") {
      setWidth(100);
      setHeight(150);
      setFontSize("lg");
      setAlignment("center");
      setShowLogo(true);
      setShowName(true);
      setShowSku(true);
      setShowBarcode(true);
      setBarcodeType("qr");
      setShowPrice(false);
      setShowBatch(true);
      setShowOpenSerial(true);
      setShowDates(true);
      setShowWarranty(true);
      setCustomText("Fragile - Handle With Care");
    } else {
      setWidth(50);
      setHeight(30);
      setFontSize("md");
      setAlignment("center");
      setShowLogo(true);
      setShowName(true);
      setShowSku(true);
      setShowBarcode(true);
      setBarcodeType("code128");
      setShowPrice(true);
      setShowBatch(false);
      setShowOpenSerial(false);
      setShowDates(true);
      setShowWarranty(false);
      setCustomText("Nexus Quality Certified");
    }
    toast.success(`Layout template "${name}" loaded!`);
  };

  const handleSaveTemplate = () => {
    if (!templateName.trim()) {
      toast.error("Please enter a template name");
      return;
    }
    if (!savedTemplates.includes(templateName)) {
      setSavedTemplates([...savedTemplates, templateName]);
    }
    toast.success(`Template Layout "${templateName}" saved successfully!`);
  };

  const barcodeRows = useMemo(() => {
    if (master.kind !== "barcode") return [];
    return master.rows;
  }, [master]);

  useEffect(() => {
    if (open && barcodeRows.length) {
      setSelectedIds(barcodeRows.map((r) => r.id));
      setPreviewIndex(0);
    }
  }, [open, barcodeRows]);

  const filteredRows = useMemo(() => {
    return barcodeRows.filter((r) => {
      const matchSearch =
        r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.meta?.productSku || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.meta?.barcode || "").toLowerCase().includes(searchQuery.toLowerCase());

      const type = r.meta?.type || "Auto Generated";
      const matchType =
        typeFilter === "all" ||
        (typeFilter === "auto" && type === "Auto Generated") ||
        (typeFilter === "manual" && type === "Enter Manually");

      return matchSearch && matchType;
    });
  }, [barcodeRows, searchQuery, typeFilter]);

  const handleToggleSelectRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      if (previewIndex >= next.length && next.length > 0) {
        setPreviewIndex(next.length - 1);
      }
      return next;
    });
  };

  const isAllFilteredSelected = filteredRows.length > 0 && filteredRows.every((r) => selectedIds.includes(r.id));
  const handleToggleSelectAllFiltered = () => {
    if (isAllFilteredSelected) {
      const filteredIds = filteredRows.map((r) => r.id);
      setSelectedIds((prev) => {
        const next = prev.filter((id) => !filteredIds.includes(id));
        setPreviewIndex(0);
        return next;
      });
    } else {
      const filteredIds = filteredRows.map((r) => r.id);
      setSelectedIds((prev) => {
        const next = Array.from(new Set([...prev, ...filteredIds]));
        return next;
      });
    }
  };

  if (master.kind !== "barcode" || !open) return null;

  const selectedRows = barcodeRows.filter((r) => selectedIds.includes(r.id));
  const previewRow = selectedRows[previewIndex] || selectedRows[0];

  const previewName = previewRow?.name || "No Products Selected";
  const previewSku = previewRow?.meta?.productSku || previewRow?.meta?.sku || "N/A";
  const previewBarcode = previewRow?.meta?.barcode || "000000000000";
  const previewPrice = previewRow?.meta?.price || previewRow?.meta?.sell || 0;

  const handleNextPreview = () => {
    if (selectedRows.length === 0) return;
    setPreviewIndex((prev) => (prev + 1) % selectedRows.length);
  };

  const handlePrevPreview = () => {
    if (selectedRows.length === 0) return;
    setPreviewIndex((prev) => (prev - 1 + selectedRows.length) % selectedRows.length);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[95vw] sm:max-w-6xl max-h-[92vh] overflow-y-auto p-0 border-border bg-card">
        <DialogHeader className="px-6 py-4 border-b bg-muted/20">
          <div className="flex items-center gap-2">
            <Barcode className="h-5 w-5 text-primary" />
            <div>
              <DialogTitle className="text-lg font-bold">Bulk Barcode Designer & Label Customizer</DialogTitle>
              <DialogDescription className="text-xs">
                Design custom templates and perform batch printing or image export for multiple products.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border">
          {/* LEFT PANEL - Product Selector */}
          <div className="lg:col-span-4 p-5 space-y-4 max-h-[calc(92vh-130px)] overflow-y-auto scrollbar-none">
            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                1. Select Barcode Products
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by name, SKU or barcode…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 pl-8 text-xs bg-muted/20 border-border/80"
                />
              </div>

              {/* Filtering Tabs */}
              <div className="grid grid-cols-3 gap-1 rounded bg-muted/40 p-0.5 border text-center">
                <button
                  onClick={() => setTypeFilter("all")}
                  className={cn(
                    "text-[10px] font-semibold py-1 rounded transition",
                    typeFilter === "all" ? "bg-background shadow-xs text-foreground" : "text-muted-foreground"
                  )}
                >
                  All Types
                </button>
                <button
                  onClick={() => setTypeFilter("auto")}
                  className={cn(
                    "text-[10px] font-semibold py-1 rounded transition",
                    typeFilter === "auto" ? "bg-background shadow-xs text-foreground" : "text-muted-foreground"
                  )}
                >
                  Auto Generated
                </button>
                <button
                  onClick={() => setTypeFilter("manual")}
                  className={cn(
                    "text-[10px] font-semibold py-1 rounded transition",
                    typeFilter === "manual" ? "bg-background shadow-xs text-foreground" : "text-muted-foreground"
                  )}
                >
                  Enter Manually
                </button>
              </div>
            </div>

            {/* Checkbox List */}
            <div className="border rounded-lg bg-muted/10 overflow-hidden">
              <div className="flex items-center justify-between border-b bg-muted/30 px-3 py-2 text-xs font-semibold">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isAllFilteredSelected}
                    onChange={handleToggleSelectAllFiltered}
                    className="rounded text-primary focus:ring-primary h-3.5 w-3.5"
                  />
                  <span>Select All ({filteredRows.length})</span>
                </div>
                <div className="text-primary font-bold">
                  {selectedIds.length} Selected
                </div>
              </div>

              <div className="divide-y divide-border/60 max-h-[300px] overflow-y-auto">
                {filteredRows.length === 0 ? (
                  <div className="text-center p-6 text-xs text-muted-foreground italic">
                    No products found matching filters
                  </div>
                ) : (
                  filteredRows.map((r) => {
                    const isSelected = selectedIds.includes(r.id);
                    const type = r.meta?.type || "Auto Generated";
                    return (
                      <div
                        key={r.id}
                        className={cn(
                          "flex items-start gap-3 px-3 py-2 text-xs hover:bg-muted/30 transition cursor-pointer select-none",
                          isSelected && "bg-primary/5"
                        )}
                        onClick={() => handleToggleSelectRow(r.id)}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          readOnly
                          className="rounded text-primary focus:ring-primary h-3.5 w-3.5 mt-0.5"
                        />
                        <div className="flex-1 space-y-0.5">
                          <div className="font-semibold text-foreground">{r.name}</div>
                          <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono">
                            <span>SKU: {r.meta?.productSku || "N/A"}</span>
                            <span>•</span>
                            <span>BC: {r.meta?.barcode || "N/A"}</span>
                          </div>
                          <div>
                            <span className={cn(
                              "inline-block text-[9px] font-semibold px-1 rounded",
                              type === "Auto Generated" ? "bg-blue-50 text-blue-600 border border-blue-100" : "bg-purple-50 text-purple-600 border border-purple-100"
                            )}>
                              {type}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* CENTER PANEL - Designer Options */}
          <div className="lg:col-span-4 p-5 space-y-5 max-h-[calc(92vh-130px)] overflow-y-auto border-t lg:border-t-0 divide-y divide-border/40 scrollbar-none">
            <div className="space-y-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                2. Customize Layout Template
              </div>

              <div className="bg-muted/30 p-3 rounded-lg border space-y-3">
                <div className="text-xs font-semibold text-muted-foreground">Layout Template Presets</div>
                <Select value={templateName} onValueChange={handleLoadTemplate}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Select template" />
                  </SelectTrigger>
                  <SelectContent>
                    {savedTemplates.map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex gap-1.5">
                  <Input
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    placeholder="New layout name"
                    className="h-8 text-xs"
                  />
                  <Button size="sm" onClick={handleSaveTemplate} className="h-8 px-3 text-xs gap-1">
                    Save
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <Field label="Width (mm)">
                  <Input type="number" value={width} onChange={(e) => setWidth(Number(e.target.value))} className="h-8 text-xs" />
                </Field>
                <Field label="Height (mm)">
                  <Input type="number" value={height} onChange={(e) => setHeight(Number(e.target.value))} className="h-8 text-xs" />
                </Field>
                <Field label="Font Size">
                  <Select value={fontSize} onValueChange={(val: any) => setFontSize(val)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sm">Small</SelectItem>
                      <SelectItem value="md">Medium</SelectItem>
                      <SelectItem value="lg">Large</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Alignment">
                  <Select value={alignment} onValueChange={(val: any) => setAlignment(val)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="left">Left</SelectItem>
                      <SelectItem value="center">Center</SelectItem>
                      <SelectItem value="right">Right</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Barcode Type">
                  <Select value={barcodeType} onValueChange={(val: any) => setBarcodeType(val)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="code128">Code 128 (1D)</SelectItem>
                      <SelectItem value="ean13">EAN-13 (Retail)</SelectItem>
                      <SelectItem value="qr">QR Code (2D)</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            </div>

            <div className="space-y-3 pt-4">
              <div className="text-xs font-semibold text-muted-foreground">Toggle Printed Elements</div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center justify-between p-1.5 rounded border bg-muted/10">
                  <span>Logo Header</span>
                  <Switch checked={showLogo} onCheckedChange={setShowLogo} />
                </div>
                <div className="flex items-center justify-between p-1.5 rounded border bg-muted/10">
                  <span>Product Name</span>
                  <Switch checked={showName} onCheckedChange={setShowName} />
                </div>
                <div className="flex items-center justify-between p-1.5 rounded border bg-muted/10">
                  <span>SKU Tag</span>
                  <Switch checked={showSku} onCheckedChange={setShowSku} />
                </div>
                <div className="flex items-center justify-between p-1.5 rounded border bg-muted/10">
                  <span>Render Barcode</span>
                  <Switch checked={showBarcode} onCheckedChange={setShowBarcode} />
                </div>
                <div className="flex items-center justify-between p-1.5 rounded border bg-muted/10">
                  <span>MRP/Price</span>
                  <Switch checked={showPrice} onCheckedChange={setShowPrice} />
                </div>
                <div className="flex items-center justify-between p-1.5 rounded border bg-muted/10">
                  <span>Batch No.</span>
                  <Switch checked={showBatch} onCheckedChange={setShowBatch} />
                </div>
                <div className="flex items-center justify-between p-1.5 rounded border bg-muted/10">
                  <span>Serial No.</span>
                  <Switch checked={showSerial} onCheckedChange={setShowOpenSerial} />
                </div>
                <div className="flex items-center justify-between p-1.5 rounded border bg-muted/10">
                  <span>Dates (MFD/EXP)</span>
                  <Switch checked={showDates} onCheckedChange={setShowDates} />
                </div>
                <div className="flex items-center justify-between p-1.5 rounded border bg-muted/10">
                  <span>Warranty Shield</span>
                  <Switch checked={showWarranty} onCheckedChange={setShowWarranty} />
                </div>
              </div>

              <Field label="Custom Tagline/Footer Text">
                <Input value={customText} onChange={(e) => setCustomText(e.target.value)} placeholder="Nexus Certified Quality tag" className="h-8 text-xs" />
              </Field>
            </div>
          </div>

          {/* RIGHT PANEL - Preview & Actions */}
          <div className="lg:col-span-4 p-5 bg-muted/10 flex flex-col justify-between max-h-[calc(92vh-130px)] overflow-y-auto">
            <div className="space-y-4 flex-1 flex flex-col">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">3. Bulk Preview Verification</span>
                <span className="text-[10px] text-muted-foreground font-mono bg-muted px-2 py-0.5 rounded border">
                  {width} x {height} mm
                </span>
              </div>

              {selectedRows.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 border border-dashed rounded-lg bg-slate-100/50 text-center space-y-2">
                  <AlertOctagon className="h-8 w-8 text-yellow-500" />
                  <span className="text-xs font-semibold">No Products Selected</span>
                  <span className="text-[10px] text-muted-foreground">Select at least one product checkbox in the left panel to verify previews.</span>
                </div>
              ) : (
                <div className="flex-1 flex flex-col justify-between items-center space-y-4">
                  {/* Actual preview card */}
                  <div className="w-full flex-1 flex items-center justify-center p-4 border border-dashed rounded-lg bg-slate-100/50">
                    <Card
                      className={cn(
                        "bg-white text-black p-4 border border-slate-900 shadow-md transition-all flex flex-col justify-between select-none overflow-hidden",
                        fontSize === "sm" ? "text-xs gap-1" : fontSize === "lg" ? "text-base gap-2" : "text-sm gap-1.5"
                      )}
                      style={{
                        width: `${Math.min(Math.max(width * 3.2, 130), 240)}px`,
                        minHeight: `${Math.min(Math.max(height * 2.2, 85), 320)}px`,
                        textAlign: alignment,
                      }}
                    >
                      {showLogo && (
                        <div className={cn("flex items-center gap-1 font-bold border-b pb-1 text-slate-800 text-[10px]", alignment === "center" ? "justify-center" : alignment === "right" ? "justify-end" : "justify-start")}>
                          <span className="h-3 w-3 rounded-full bg-slate-900 text-white flex items-center justify-center text-[7px]">N</span>
                          <span>NEXUS ENTERPRISES</span>
                        </div>
                      )}

                      {showName && (
                        <div className="font-extrabold uppercase tracking-tight text-slate-900 leading-tight text-[11px]">
                          {previewName}
                        </div>
                      )}

                      {showSku && (
                        <div className="text-[9px] font-mono font-semibold text-slate-600">
                          SKU: <span className="text-slate-900">{previewSku}</span>
                        </div>
                      )}

                      {(showBatch || showSerial) && (
                        <div className={cn("flex flex-wrap gap-1.5 text-[8px] font-mono text-slate-500", alignment === "center" ? "justify-center" : alignment === "right" ? "justify-end" : "justify-start")}>
                          {showBatch && <span>BCH: <b className="text-slate-800">B26-89A</b></span>}
                          {showSerial && <span>SRN: <b className="text-slate-800">NXS-00817</b></span>}
                        </div>
                      )}

                      {showPrice && (
                        <div className="text-[10px] font-bold text-slate-900">
                          MRP: <span className="text-xs font-black">₹{previewPrice}</span>
                        </div>
                      )}

                      {showDates && (
                        <div className={cn("flex gap-1.5 text-[8px] font-mono text-slate-500", alignment === "center" ? "justify-center" : alignment === "right" ? "justify-end" : "justify-start")}>
                          <span>MFD: <span className="text-slate-800 font-semibold">08/2026</span></span>
                          <span>EXP: <span className="text-slate-800 font-semibold">08/2029</span></span>
                        </div>
                      )}

                      {showWarranty && (
                        <div className="text-[8px] font-semibold text-indigo-700 bg-indigo-50 px-1 py-0.5 rounded inline-block max-w-max mx-auto border border-indigo-100">
                          ★ 12 Months Warranty Shield
                        </div>
                      )}

                      {showBarcode && (
                        <div className="py-1">
                          {barcodeType === "qr" ? (
                            <div className="flex justify-center py-1">
                              <div className="h-12 w-12 bg-slate-900 p-1 rounded flex flex-col justify-between relative">
                                <div className="flex justify-between h-3.5 w-full">
                                  <div className="h-2 w-2 border-[1.5px] border-white bg-slate-900 rounded-[0.5px]" />
                                  <div className="h-2 w-2 border-[1.5px] border-white bg-slate-900 rounded-[0.5px]" />
                                </div>
                                <div className="absolute inset-0 m-auto h-6 w-6 bg-slate-900 flex flex-wrap gap-[1px] p-0.5 justify-center items-center opacity-85">
                                  {Array.from({ length: 9 }).map((_, i) => (
                                    <div key={i} className={cn("h-1 w-1 rounded-[0.5px]", i % 2 === 0 ? "bg-white" : "bg-slate-900")} />
                                  ))}
                                </div>
                                <div className="flex justify-between h-3.5 w-full items-end">
                                  <div className="h-2 w-2 border-[1.5px] border-white bg-slate-900 rounded-[0.5px]" />
                                  <div className="h-1 w-1 bg-white rounded-[0.5px]" />
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-0.5">
                              <div className={cn("flex gap-[1px] h-7 w-full bg-white", alignment === "center" ? "justify-center" : alignment === "right" ? "justify-end" : "justify-start")}>
                                {Array.from({ length: 32 }).map((_, i) => {
                                  const widths = [1, 2, 1, 3, 1, 2];
                                  const isBar = i % 2 === 0;
                                  const w = widths[i % widths.length];
                                  return isBar ? (
                                    <div
                                      key={i}
                                      className="bg-slate-950 h-full shrink-0"
                                      style={{ width: `${w}px` }}
                                    />
                                  ) : (
                                    <div
                                      key={i}
                                      className="bg-white h-full shrink-0"
                                      style={{ width: `${w}px` }}
                                    />
                                  );
                                })}
                              </div>
                              <div className="text-[8px] font-mono font-medium tracking-widest text-slate-800">
                                {previewBarcode}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {customText && (
                        <div className="text-[8px] text-slate-500 font-medium italic border-t pt-1 mt-0.5">
                          {customText}
                        </div>
                      )}
                    </Card>
                  </div>

                  {/* Navigation footer */}
                  <div className="flex items-center justify-between w-full bg-muted/30 px-3 py-1.5 rounded border">
                    <Button variant="ghost" size="sm" onClick={handlePrevPreview} className="h-7 px-2 text-[11px] gap-1">
                      <ChevronLeft className="h-3.5 w-3.5" /> Prev
                    </Button>
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                      Preview {previewIndex + 1} of {selectedRows.length}
                    </span>
                    <Button variant="ghost" size="sm" onClick={handleNextPreview} className="h-7 px-2 text-[11px] gap-1">
                      Next <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-border flex flex-col sm:flex-row gap-2">
              <Button
                disabled={selectedRows.length === 0}
                onClick={() => {
                  toast.success(`Sent bulk job to standard POS printer for ${selectedRows.length} labels...`);
                  onClose();
                }}
                className="flex-1 text-xs gap-1.5 h-10 font-bold bg-slate-900 hover:bg-slate-800 text-white"
              >
                <Printer className="h-4 w-4" /> Bulk Print ({selectedRows.length})
              </Button>
              <Button
                disabled={selectedRows.length === 0}
                onClick={() => {
                  toast.success(`Generating bulk package nexus-labels-package.zip containing ${selectedRows.length} PNGs...`);
                  onClose();
                }}
                variant="outline"
                className="flex-1 text-xs gap-1.5 h-10 border-slate-300 hover:bg-slate-50 font-bold"
              >
                <Download className="h-4 w-4" /> Bulk Download ({selectedRows.length})
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter className="px-6 py-3 border-t bg-muted/20">
          <Button variant="outline" onClick={onClose} className="h-9 text-xs">
            Close Designer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

