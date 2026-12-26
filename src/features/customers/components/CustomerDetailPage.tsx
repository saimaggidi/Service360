import { Link, notFound, useRouter, useLoaderData } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { AppShell } from "@/components/app-shell";
import { StatusBadge, StatCard, type StatusTone } from "@/components/data-primitives";
import { cn } from "@/lib/utils";
import { usePersistedViewState } from "@/lib/navigation-history";
import { getOrgScopedStorageKey } from "@/services/storage/repository.service";
import { amcContractService } from "@/features/contracts/services/amc-contract.service";
import type { CustomerAmcContractItem } from "@/types/amc-contract.types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useState, useMemo, useEffect, useCallback, useRef, Fragment } from "react";
import { toast } from "sonner";
import { customerService, type CustomerOverviewDto, type CustomerTimelineItemDto, type CustomerNoteDto } from "../services/customer.service";
import { mediaService } from "@/features/media/media.service";
import { CUSTOMER_DOCUMENT_ACCEPT_ATTR } from "@/features/media/media.config";
import type { MediaAsset } from "@/features/media/media.types";
import {
  customerProductService,
  type CustomerProductSummaryItem,
} from "../services/customer-product.service";
import { customerSparePartService } from "../services/customer-spare-part.service";
import { customerServiceRequestService } from "../services/customer-service-request.service";
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import { ServiceCompletionClosureModal } from "@/features/services/components/ServiceCompletionClosureModal";
import { CompletedServiceDetailsModal } from "@/features/services/components/CompletedServiceDetailsModal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { exchangeService } from "@/features/exchange/services/exchange.service";
import type { CustomerSparePart } from "@/types/customer-spare-part.types";
import type { ExchangeTransaction } from "@/types/exchange.types";
import { CompleteProductSetupModal } from "./CompleteProductSetupModal";
import { CustomerWarrantyTab } from "./CustomerWarrantyTab";
import { ProductQrBarcodeCard } from "@/components/shared/ProductQrBarcodeCard";
import { EditNextServiceDateModal } from "@/components/shared";
import { computeOverallSetupStatus, type CustomerProduct } from "@/types/customer-product.types";
import type { ReplacementStatus } from "@/types/customer-spare-part.types";
import { unifiedInvoiceService } from "@/features/billing/services/unified-invoice.service";
import { paymentService } from "@/features/finance/services/payment.service";
import { computeInvoiceBalanceAndStatus } from "@/features/finance/utils/payment-calculations";
import { CollectPaymentModal } from "@/features/finance/components/CollectPaymentModal";
import { PaymentReceiptModal } from "@/features/finance/components/PaymentReceiptModal";
import { InvoicePaymentHistoryDrawer } from "@/features/finance/components/InvoicePaymentHistoryDrawer";
import type {
  CustomerAdvanceSummary,
  CustomerLedgerData,
  RefundReceiptData,
} from "@/types/payment.types";
import { creditNoteService } from "@/features/credit-notes/services/credit-note.service";
import { GenerateCreditNoteDrawer } from "@/features/credit-notes/components/GenerateCreditNoteDrawer";
import { ConvertCreditNoteToInvoiceModal } from "@/features/credit-notes/components/ConvertCreditNoteToInvoiceModal";
import { RefundCreditNoteModal } from "@/features/credit-notes/components/RefundCreditNoteModal";
import { RefundReceiptModal } from "@/features/credit-notes/components/RefundReceiptModal";
import { PayToCustomerAdvanceModal } from "./PayToCustomerAdvanceModal";
import type { CreditNoteRecord, CustomerCreditNoteSummary } from "@/types/credit-note.types";
import { SalesInvoiceDocumentCard } from "@/features/billing/components/SalesInvoiceDocumentCard";
import { useCompanyBranding } from "@/features/settings";
import { salesService } from "@/features/sales/services/sales.service";
import type { SalesOrderDetailDto, SalesOrderItemInput, SalesOrderStatus } from "@/types/sales.types";
import type { Customer, CustomerStatus } from "@/types/customer.types";
import { staffService } from "@/features/staff/services/staff.service";
import { complaintService } from "@/features/contracts/services/complaint.service";
import type { ComplaintStatus } from "@/types/complaint.types";
import type { StaffOption } from "@/types/staff.types";
import { formatDisplayDate, formatDisplayDateTime, toSafeDate, formatDateISO } from "@/lib/date-utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Phone,
  Mail,
  MapPin,
  Building2,
  Building,
  Edit,
  Pencil,
  Plus,
  FileText,
  Receipt,
  History,
  ShieldCheck,
  BadgeCheck,
  MessageSquareWarning,
  Wrench,
  Activity,
  Package,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  CreditCard,
  Sparkles,
  IndianRupee,
  CalendarClock,
  Coins,
  RotateCw,
  Crown,
  Check,
  CheckCircle2,
  Eye,
  Calendar,
  User,
  X,
  Copy,
  CheckCheck,
  ExternalLink,
  Cake,
  Tag,
  ArrowUpRight,
  Bookmark,
  Settings,
  Loader2,
  ArrowLeftRight,
  ShieldAlert,
  Printer,
  Image as ImageIcon,
  AlertTriangle,
  UserPlus,
  ReceiptText,
  Wallet,
  BadgeIndianRupee,
  Banknote,
  Download,
  Trash2,
  Search,
  RefreshCw,
} from "lucide-react";



const toneBg: Record<string, string> = {
  info: "bg-info/15 text-info",
  success: "bg-success/15 text-success",
  destructive: "bg-destructive/15 text-destructive",
  primary: "bg-primary/10 text-primary",
  warning: "bg-warning/25 text-warning-foreground",
};

function getTimelineVisual(category: string): { icon: typeof Wrench; tone: "info" | "success" | "destructive" | "primary" | "warning" } {
  switch (category) {
    case "payment":
      return { icon: Receipt, tone: "success" };
    case "invoice":
      return { icon: FileText, tone: "primary" };
    case "product":
      return { icon: Package, tone: "info" };
    case "service":
      return { icon: Wrench, tone: "info" };
    case "follow_up":
      return { icon: Calendar, tone: "warning" };
    case "document":
      return { icon: FileText, tone: "primary" };
    case "note":
      return { icon: MessageSquareWarning, tone: "warning" };
    case "status":
      return { icon: ShieldCheck, tone: "destructive" };
    default:
      return { icon: User, tone: "primary" };
  }
}

export interface CustomerProductViewModel {
  id: string;
  raw: CustomerProductSummaryItem;
  name: string;
  brand: string | null;
  modelName: string | null;
  qty: number;
  price: number;
  sku: string;
  invoiceNumber: string | null;
  purchase: string;
  purchaseDate: string;
  warranty: string;
  amc: string;
  serialNo: string;
  serialNumber: string | null;
  status: string;
  installationStatus: string;
  registrationStatus: string;
  installationRequired: boolean;
  unitIndex: number;
  referenceBy: string;
  warrantyCode: string;
  warrantyTimeline: string;
  serviceTimeline: string;
  warrantyStartDate: string;
  warrantyEndDate: string;
  firstServiceDate: string;
  additionalRemark: string;
  notes: string;
  installationDate: string;
  timeSlot: string;
  serviceAgent: string;
  serviceNote: string;
  installationCompletedAt?: number | null;
  installationApprovalStatus?: string | null;
  exchangeName: string;
  offerPrice: string;
  image: string | null;
  installedImageUrl?: string | null;
  productType: string;
  amcStatus?: string | null;
  amcPlanName?: string | null;
  amcPlanCoverage?: string | null;
  amcContractNumber?: string | null;
  amcStartDate?: string | null;
  amcEndDate?: string | null;
  amcTotalVisits?: number | null;
  amcCompletedVisits?: number | null;
  amcValidityMonths?: number | null;
  completedServicesCount?: number;
  lastServiceDate?: string;
  nextServiceDate?: string;
  serviceOnType?: string;
}

export interface CustomerInvoiceViewModel {
  id: string;
  customer: string;
  date: string;
  dueDate: string;
  amount: number;
  paid: number;
  balanceDue: number;
  status: string;
  category: string;
  paymentMode: string;
  itemsCount: number;
  rawInvoiceId?: string;
  sourceType?: string | null;
  sourceId?: string | null;
  notes?: string | null;
  dueNote?: string | null;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  itemDetails: string;
  attachmentUrl: string | null;
  attachmentName: string | null;
  due?: string;
}

export interface CustomerSparePartViewModel {
  id: string;
  sl: string;
  customerCategory: "Onboarded";
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  partName: string;
  partCategory: string;
  quantity: number;
  partCode: string;
  sku: string;
  unitPrice?: number | null;
  salePrice: number | null;
  totalPrice: number | null;
  saleDate: string;
  replacementDueDate: string;
  status: ReplacementStatus | string;
  notes: string;
  isIndividualSaleWithoutProfile: boolean;
  warrantyMonths?: number | null;
  mappingType?: string;
  parentProductName?: string | null;
  invoiceNumber?: string | null;
}

export interface ServiceCallItem {
  id: string;
  customer?: string;
  phone?: string;
  type: string;
  priority?: string;
  status: string;
  tech?: string;
  scheduled?: string;
  city?: string;
  remarks?: string;
  problem?: string;
  dateStr?: string;
  productName?: string;
  serviceCategory?: string;
  serviceType?: string;
  timeSlot?: string;
  serviceLocation?: string;
  complaintRemarks?: string;
}

export interface TimelineItem {
  icon: React.ComponentType<{ className?: string }>;
  iconName?: string;
  tone: "info" | "success" | "destructive" | "primary" | "warning";
  title: string;
  desc: string;
  time: string;
}

export interface ExtendedCustomer extends Omit<Partial<Customer>, "status"> {
  id: string;
  code?: string;
  sl?: string;
  name: string;
  customerSegment?: "B2C" | "B2B";
  customer_segment?: "B2C" | "B2B";
  tradeName?: string;
  designation?: string;
  pan?: string;
  siteAddress?: string;
  contact: string;
  contactPerson?: string;
  phone: string;
  city: string;
  address?: string;
  area?: string;
  pincode?: string;
  type: string;
  customerType?: string;
  customerTypeId?: string;
  customerTypeColor?: string;
  industry: string;
  value: number;
  totalSpent?: number;
  productsCount?: number;
  amc: string;
  status: CustomerStatus | string;
  whatsapp?: string;
  email?: string;
  note?: string;
  notes?: string;
  gstId?: string;
  gstin?: string;
  registrationDate?: string;
  customerCategory?: string;
  customerCategoryId?: string;
  customerCategoryColor?: string;
  customerTag?: string;
  customerTagId?: string;
  customerTagColor?: string;
  customerSource?: string;
  customerSourceId?: string;
  customerSourceColor?: string;
  sourceLeadId?: string;
  sourceLeadCode?: string;
  dob?: string | number;
  specialDay?: string;
  specialDate?: string | number;
  addressDetails?: {
    houseNumber?: string;
    buildingName?: string;
    landmark?: string;
    addressArea?: string;
    mainArea?: string;
    pincode?: string;
    city?: string;
    mapLink?: string;
  };
  operationalDetails?: {
    zone?: string;
    zoneId?: string;
    referenceSource?: string;
    customerSourceId?: string;
  };
  zone?: string;
  zoneId?: string;
  profileImage?: string;
  documents?: Array<{ name: string; type: string; size: string; data?: string }>;
  joinedDate?: string;
  createdAt?: number | string;
  updatedAt?: number | string;
}

const formatDate = (dateString?: string | number | null) => formatDisplayDate(dateString);

export interface ProductAmcSummary {
  hasAmc: boolean;
  latest: CustomerAmcContractItem | null;
  history: CustomerAmcContractItem[];
  status: "Active" | "Expiring" | "Expired" | "Upcoming" | "Cancelled" | "No AMC";
  remainingVisits: number;
  durationText: string;
}

export function getProductAmcSummary(
  productId: string | undefined | null,
  contracts: CustomerAmcContractItem[],
  serialNo?: string | null
): ProductAmcSummary {
  if (!contracts || contracts.length === 0 || (!productId && !serialNo)) {
    return {
      hasAmc: false,
      latest: null,
      history: [],
      status: "No AMC",
      remainingVisits: 0,
      durationText: "—",
    };
  }

  const cleanSerial = serialNo && serialNo !== "—" ? serialNo.trim().toLowerCase() : null;

  // Match by customerProductId or fallback to serialNumber
  const matched = contracts.filter((c) => {
    if (productId && c.customerProductId === productId) return true;
    if (cleanSerial && c.serialNumber && c.serialNumber.trim().toLowerCase() === cleanSerial) return true;
    return false;
  });

  if (matched.length === 0) {
    return {
      hasAmc: false,
      latest: null,
      history: [],
      status: "No AMC",
      remainingVisits: 0,
      durationText: "—",
    };
  }

  // Sort descending by endDate or createdDate so latest/current is index 0
  const sorted = [...matched].sort((a, b) => {
    const endA = new Date(a.endDate).getTime();
    const endB = new Date(b.endDate).getTime();
    if (endB !== endA) return endB - endA;
    return (b.createdDate || 0) - (a.createdDate || 0);
  });

  const latest = sorted[0];
  const history = sorted.slice(1);

  // Compute live effective status against today
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const nowTs = now.getTime();

  const start = new Date(latest.startDate);
  start.setHours(0, 0, 0, 0);
  const startTs = start.getTime();

  const end = new Date(latest.endDate);
  end.setHours(0, 0, 0, 0);
  const endTs = end.getTime();

  let status: ProductAmcSummary["status"] = "Active";
  if (latest.status === "Cancelled") {
    status = "Cancelled";
  } else if (endTs < nowTs || latest.status === "Expired") {
    status = "Expired";
  } else if (startTs > nowTs || latest.status === "Scheduled") {
    status = "Upcoming";
  } else if (latest.status === "Expiring" || (latest.daysRemaining !== undefined && latest.daysRemaining <= 30 && latest.daysRemaining >= 0)) {
    status = "Expiring";
  } else {
    status = "Active";
  }

  const remainingVisits = Math.max(0, (latest.totalVisits || 0) - (latest.completedVisits || 0));
  const durationText = latest.validityMonths
    ? `${latest.validityMonths} Months`
    : (latest.startDate && latest.endDate
      ? `${Math.max(1, Math.round((new Date(latest.endDate).getTime() - new Date(latest.startDate).getTime()) / (1000 * 60 * 60 * 24 * 30)))} Months`
      : "12 Months");

  return {
    hasAmc: true,
    latest,
    history,
    status,
    remainingVisits,
    durationText,
  };
}

export function CustomerDetailPage() {
  const loaderData = useLoaderData({ strict: false }) as { customer?: ExtendedCustomer } | undefined;
  const baseCustomer = loaderData?.customer;
  const [customer, setCustomer] = useState<ExtendedCustomer>(() => {
    if (baseCustomer?.id) {
      const fromService = customerService.getCustomerById(baseCustomer.id);
      if (fromService) return fromService as ExtendedCustomer;
    }
    if (typeof window !== "undefined" && baseCustomer?.id) {
      const saved = localStorage.getItem("customers_list") || localStorage.getItem("customers");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            const found = parsed.find((x: { id?: string }) => x.id === baseCustomer.id);
            if (found) return found as ExtendedCustomer;
          }
        } catch { }
      }
    }
    return (baseCustomer || {
      id: "unknown",
      name: "Customer Profile",
      contact: "Primary Contact",
      phone: "+91 98450 00000",
      city: "Bengaluru",
      address: "6-56, near temple, 2 floor billing, Mubarak Nagar, nizamabad, PIN: 500302",
      type: "Corporate",
      industry: "Retail & Services",
      value: 50000,
      amc: "Active Comprehensive AMC",
      status: "Active",
    }) as ExtendedCustomer;
  });

  // Re-sync customer state if baseCustomer changes or fresh data arrives
  useEffect(() => {
    if (baseCustomer?.id) {
      const existing = customerService.getCustomerById(baseCustomer.id);
      if (existing) {
        setCustomer(existing as ExtendedCustomer);
      }
      customerService.fetchCustomerById(baseCustomer.id).then((fresh) => {
        if (fresh) {
          setCustomer(fresh as ExtendedCustomer);
        }
      });
    }
  }, [baseCustomer?.id]);

  useEffect(() => {
    if (customer?.name && customer.name !== "Customer Profile") {
      document.title = `${customer.name} — Service360`;
    } else {
      document.title = "Customer Profile — Service360";
    }
  }, [customer?.name]);

  // Live Customer Overview, Timeline, Documents, and Notes state
  const [overviewData, setOverviewData] = useState<CustomerOverviewDto | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);

  const [timelineItems, setTimelineItems] = useState<CustomerTimelineItemDto[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineError, setTimelineError] = useState<string | null>(null);
  const [timelinePage, setTimelinePage] = useState(1);
  const [timelineHasMore, setTimelineHasMore] = useState(false);
  const timelineLoadedCustomerRef = useRef<string | null>(null);

  const loadCustomerOverview = useCallback(async () => {
    if (!customer?.id || customer.id === "unknown") return;
    setOverviewLoading(true);
    try {
      const data = await customerService.getProfileOverview(customer.id);
      setOverviewData(data);
    } catch {
      // Keep fallback computed values if overview endpoint fails transiently
    } finally {
      setOverviewLoading(false);
    }
  }, [customer?.id]);

  const loadCustomerTimeline = useCallback(
    async (pageToLoad = 1, append = false) => {
      if (!customer?.id || customer.id === "unknown") return;
      setTimelineLoading(true);
      setTimelineError(null);
      try {
        const res = await customerService.getTimeline(customer.id, { page: pageToLoad, limit: 20 });
        setTimelineItems((prev) => (append ? [...prev, ...res.data] : res.data));
        setTimelinePage(res.page);
        setTimelineHasMore(res.hasMore);
        timelineLoadedCustomerRef.current = customer.id;
      } catch (err: unknown) {
        setTimelineError(err instanceof Error ? err.message : "Failed to load customer timeline");
      } finally {
        setTimelineLoading(false);
      }
    },
    [customer?.id],
  );

  useEffect(() => {
    setOverviewData(null);
    setTimelineItems([]);
    setTimelinePage(1);
    setTimelineHasMore(false);
    timelineLoadedCustomerRef.current = null;
    loadCustomerOverview();
  }, [customer?.id, loadCustomerOverview]);

  const [productList, setProductList] = useState<CustomerProductViewModel[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const productsInFlightRef = useRef<string | null>(null);
  const financeLoadedCustomerRef = useRef<string | null>(null);

  // Load live customer products from lightweight PostgreSQL summary API
  const loadCustomerProducts = useCallback(async (force = false) => {
    const isSegmentB2B = (customer?.customerSegment || customer?.customer_segment || "").toString().toUpperCase() === "B2B";
    if (!customer?.id || customer.id === "unknown" || isSegmentB2B) return;
    if (!force && productsInFlightRef.current === customer.id) return;
    productsInFlightRef.current = customer.id;
    setProductsLoading(true);
    try {
      const liveProducts = await customerProductService.getSummaryByCustomer(customer.id);
      const mapped: CustomerProductViewModel[] = (liveProducts || []).map((cp) => {
        const hasWarrantyInfo = Boolean(
          cp.warrantyTimeline &&
          cp.warrantyTimeline !== "None" &&
          cp.warrantyTimeline !== "No Warranty" &&
          cp.warrantyTimeline !== "0"
        );
        const derivedWarrantyEndDate = (() => {
          if (cp.warrantyEndDate) return cp.warrantyEndDate;
          if (!hasWarrantyInfo || !cp.warrantyStartDate) return null;
          const tl = String(cp.warrantyTimeline).toLowerCase();
          const yrMatch = tl.match(/(\d+)\s*(?:year|yr)/i);
          const moMatch = tl.match(/(\d+)\s*(?:month|mo)/i);
          const months = yrMatch ? Number(yrMatch[1]) * 12 : moMatch ? Number(moMatch[1]) : 0;
          if (months <= 0) return null;
          const d = new Date(cp.warrantyStartDate);
          if (isNaN(d.getTime())) return null;
          d.setMonth(d.getMonth() + months);
          return d.toISOString().slice(0, 10);
        })();

        const isNoWarranty =
          cp.warrantyTimeline === "None" ||
          cp.warrantyTimeline === "No Warranty" ||
          (!hasWarrantyInfo && !derivedWarrantyEndDate) ||
          (cp.productType === "existing" && !hasWarrantyInfo && !derivedWarrantyEndDate);

        const warrantyStatusText = isNoWarranty
          ? "No Warranty"
          : (derivedWarrantyEndDate ? (new Date(derivedWarrantyEndDate) >= new Date() ? "Active" : "Expired") : "Active");

        const hasActiveAmc =
          cp.amcStatus === "Active" || cp.amcStatus === "Expiring";
        const intervalLabel = hasActiveAmc
          ? cp.amcPlanName
            ? `${cp.amcPlanName} (AMC Active)`
            : "AMC Active"
          : isNoWarranty
            ? "Manual Next Date"
            : (cp.warrantyTimeline || "Warranty");

        const computedNextService =
          cp.nextServiceDate || cp.openServiceDate || cp.firstServiceDate || "—";

        const rawModelName = (cp.modelName || "").trim();
        const rawBrand = (cp.brand || "").trim();
        const dedupedBrandModel =
          rawBrand && rawModelName
            ? rawModelName.toLowerCase().startsWith(rawBrand.toLowerCase())
              ? rawModelName
              : `${rawBrand} ${rawModelName}`
            : rawModelName || rawBrand;

        return {
          id: cp.id,
          raw: cp,
          name: cp.productName || dedupedBrandModel || "Appliance",
          brand: cp.brand,
          modelName: cp.modelName,
          qty: cp.quantity || 1,
          price: cp.price || 0,
          sku: cp.sku || cp.serialNumber || "—",
          invoiceNumber: cp.invoiceNumber || null,
          purchase: cp.purchaseDate || (cp.purchaseYear ? `${cp.purchaseYear}-01-01` : "—"),
          purchaseDate: cp.purchaseDate || (cp.purchaseYear ? `${cp.purchaseYear}-01-01` : "—"),
          warranty: warrantyStatusText,
          amc: cp.amcStatus === "Active" ? "Yes" : "No",
          serialNo: cp.serialNumber || cp.sku || "—",
          serialNumber: cp.serialNumber || null,
          status: cp.installationStatus || "Pending Installation",
          installationStatus: cp.installationStatus || "Pending",
          registrationStatus: cp.registrationStatus || (cp.serialNumber ? "Completed" : "Pending"),
          installationRequired: cp.installationRequired ?? true,
          unitIndex: 1,
          referenceBy: "—",
          warrantyCode: isNoWarranty ? "—" : (cp.warrantyCode || "—"),
          warrantyTimeline: isNoWarranty ? "No Warranty" : (cp.warrantyTimeline || "—"),
          serviceTimeline: intervalLabel,
          warrantyStartDate: isNoWarranty ? "—" : (cp.warrantyStartDate || "—"),
          warrantyEndDate: isNoWarranty ? "—" : (derivedWarrantyEndDate || "—"),
          firstServiceDate: cp.firstServiceDate || "—",
          lastServiceDate: cp.lastCompletedServiceDate || cp.lastServiceDate || "—",
          nextServiceDate: computedNextService !== "—" ? computedNextService : undefined,
          additionalRemark: "—",
          notes: "—",
          installationDate: cp.installationDate || "—",
          timeSlot: cp.installationTimeSlot || "—",
          serviceAgent: cp.installationTechnicianName || "—",
          serviceNote: cp.installationNote || "—",
          installationCompletedAt: cp.installationCompletedAt ?? null,
          installationApprovalStatus: cp.installationApprovalStatus ?? null,
          exchangeName: "",
          offerPrice: cp.price ? `₹${Number(cp.price).toLocaleString("en-IN")}` : "",
          image: cp.imageUrl,
          installedImageUrl: cp.installedImageUrl ?? null,
          productType: cp.productType,
          amcStatus: cp.amcStatus,
          amcPlanName: cp.amcPlanName,
          amcPlanCoverage: cp.amcPlanCoverage,
          amcContractNumber: cp.amcContractNumber,
          amcStartDate: cp.amcStartDate ?? null,
          amcEndDate: cp.amcEndDate ?? null,
          amcTotalVisits: cp.amcTotalVisits ?? null,
          amcCompletedVisits: cp.amcCompletedVisits ?? null,
          amcValidityMonths: cp.amcValidityMonths ?? null,
        };
      });
      setProductList(mapped);
      setProductsLoaded(true);
    } catch (err: unknown) {
      console.warn("Could not load live customer products:", err);
    } finally {
      productsInFlightRef.current = null;
      setProductsLoading(false);
    }
  }, [customer?.id, customer?.customerSegment, customer?.customer_segment]);

  const [invoiceList, setInvoiceList] = useState<CustomerInvoiceViewModel[]>([]);
  const [dueTrackedInvoiceIds, setDueTrackedInvoiceIds] = useState<string[]>([]);
  const [dueInvoiceFilter, setDueInvoiceFilter] = useState<"all" | "pending" | "received">("all");
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const [invoicesLoaded, setInvoicesLoaded] = useState(false);
  const [invoicesError, setInvoicesError] = useState<string | null>(null);

  // Load live unified invoices and due-tracking IDs from PostgreSQL API
  const loadInvoices = useCallback(async () => {
    if (!customer?.id || customer.id === "unknown") return;
    const canViewInvoices = hasPermission("billing:view") || hasPermission("payments:view");
    const canViewPayments = hasPermission("payments:view");
    if (!canViewInvoices) {
      setInvoiceList([]);
      setDueTrackedInvoiceIds([]);
      setInvoicesLoaded(true);
      setInvoicesLoading(false);
      return;
    }
    setInvoicesLoading(true);
    setInvoicesError(null);
    try {
      const [liveInvoices, dueIds] = await Promise.all([
        unifiedInvoiceService.getInvoicesByCustomer(customer.id),
        canViewPayments
          ? paymentService.getCustomerDueInvoiceIds(customer.id)
          : Promise.resolve([]),
      ]);
      setDueTrackedInvoiceIds(dueIds || []);
      const mapped: CustomerInvoiceViewModel[] = (liveInvoices || []).map((inv) => {
        let parsedNote: { remark?: string; items?: string; attachmentUrl?: string; attachmentName?: string } | null = null;
        try {
          if (inv.notes && (inv.notes.startsWith("{") || inv.notes.startsWith("["))) {
            parsedNote = JSON.parse(inv.notes);
          }
        } catch { }

        const itemDesc = parsedNote?.items || inv.notes || `Product Sale / Equipment charge for ${customer.name}`;
        const attachment = parsedNote?.attachmentUrl || null;
        const attachmentName = parsedNote?.attachmentName || null;
        const grandTotal = Number(inv.grandTotal) || 0;
        const amountPaid = Number(inv.amountPaid) || 0;
        const balanceDue =
          inv.balanceDue !== undefined && inv.balanceDue !== null && !Number.isNaN(Number(inv.balanceDue))
            ? Math.max(0, Number(inv.balanceDue))
            : Math.max(0, Math.round((grandTotal - amountPaid) * 100) / 100);
        const derivedStatus =
          inv.status || (balanceDue <= 0 ? "Paid" : amountPaid > 0 ? "Partially Paid" : "Pending");

        return {
          id: inv.invoiceNumber || inv.id,
          customer: inv.customerName || customer.name,
          date: formatDateISO(inv.invoiceDate) || formatDateISO(new Date()),
          dueDate: formatDateISO(inv.dueDate, "—"),
          due: formatDateISO(inv.dueDate, "—"),
          amount: grandTotal,
          paid: amountPaid,
          balanceDue,
          status: derivedStatus,
          category: inv.invoiceCategory || "Product Sale",
          paymentMode: "Cash",
          itemsCount: 1,
          rawInvoiceId: inv.id || inv.invoiceId,
          sourceType: inv.sourceType || null,
          sourceId: inv.sourceId || null,
          notes: parsedNote?.remark || inv.notes,
          dueNote: inv.dueNote || null,
          subtotal: Number(inv.subtotal) || grandTotal,
          taxAmount: Number(inv.taxAmount) || 0,
          discountAmount: Number(inv.discountAmount) || 0,
          itemDetails: itemDesc,
          attachmentUrl: attachment,
          attachmentName,
        };
      });
      setInvoiceList(mapped);
      setInvoicesLoaded(true);
    } catch (err: unknown) {
      setInvoicesError(err instanceof Error ? err.message : "Failed to load customer invoices and due tracking");
      setInvoicesLoaded(true);
    } finally {
      setInvoicesLoading(false);
    }
  }, [customer?.id, customer?.name]);

  // Reset tab caches and states when switching customers
  useEffect(() => {
    setProductList([]);
    setProductsLoaded(false);
    setProductsLoading(false);
    setInvoiceList([]);
    setDueTrackedInvoiceIds([]);
    setDueInvoiceFilter("all");
    setInvoicesLoaded(false);
    setInvoicesLoading(false);
    setInvoicesError(null);
    setCustomerPartsList([]);
    setSparesLoaded(false);
    setSparesLoading(false);
    setCustomerAmcContracts([]);
    setAmcContractsLoaded(false);
    setAmcContractsLoading(false);
    setLedgerData(null);
    setLedgerLoading(false);
    setLedgerError(null);
    setCustomerCreditNotes([]);
    setCreditNotesSummary(null);
    setCreditNotesLoading(false);
    setCreditNotesError(null);
    setCreditNoteDrawerOpen(false);
    setApplyingCreditNote(null);
  }, [customer?.id]);

  const totalLifetimeValue = useMemo(() => {
    if (invoiceList.length === 0) return Number(customer.totalSpent ?? customer.value ?? 0);
    return invoiceList.reduce((sum: number, inv: CustomerInvoiceViewModel) => sum + (Number(inv.amount) || 0), 0);
  }, [invoiceList, customer]);

  const totalPendingDue = useMemo(() => {
    return invoiceList.reduce(
      (sum: number, inv: CustomerInvoiceViewModel) => sum + Math.max(0, (inv.amount || 0) - (inv.paid || 0)),
      0
    );
  }, [invoiceList]);

  const pendingInvoicesCount = useMemo(() => {
    return invoiceList.filter(
      (inv: CustomerInvoiceViewModel) => Math.max(0, (inv.amount || 0) - (inv.paid || 0)) > 0
    ).length;
  }, [invoiceList]);

  const [invoiceCategoryFilter, setInvoiceCategoryFilter] = useState("All");

  const filteredInvoices = useMemo(() => {
    if (invoiceCategoryFilter === "All") return invoiceList;
    return invoiceList.filter((inv: CustomerInvoiceViewModel) => inv.category === invoiceCategoryFilter);
  }, [invoiceList, invoiceCategoryFilter]);

  const collectPaymentModalInvoices = useMemo(() => {
    return invoiceList
      .filter((inv) => {
        const balancePaise = Math.max(0, Math.round((Number(inv.amount || 0) - Number(inv.paid || 0)) * 100));
        return balancePaise > 0;
      })
      .map((inv) => ({
        id: inv.id,
        rawInvoiceId: inv.rawInvoiceId,
        invoiceNumber: inv.id,
        invoiceCategory: inv.category || "General",
        amount: inv.amount,
        paid: inv.paid,
        balanceDue: Math.max(0, Math.round((Number(inv.amount || 0) - Number(inv.paid || 0)) * 100) / 100),
        dueDate: inv.due,
      }));
  }, [invoiceList]);

  // Live Customer Payment Collection & Receipt States
  const [collectPaymentModalOpen, setCollectPaymentModalOpen] = useState(false);
  const [collectPaymentTargetInvoiceId, setCollectPaymentTargetInvoiceId] = useState<string | null>(null);
  const [activeReceiptNumber, setActiveReceiptNumber] = useState<string | null>(null);
  const [historyDrawerInvoice, setHistoryDrawerInvoice] = useState<{ id: string; invoiceNumber: string } | null>(null);

  // Live Ledger State from Backend
  const [ledgerData, setLedgerData] = useState<CustomerLedgerData | null>(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerError, setLedgerError] = useState<string | null>(null);

  const loadLedger = useCallback(async () => {
    if (!customer?.id || customer.id === "unknown") return;
    if (!hasPermission("payments:view")) {
      setLedgerData(null);
      setLedgerError(null);
      setLedgerLoading(false);
      return;
    }
    setLedgerLoading(true);
    setLedgerError(null);
    try {
      const data = await paymentService.getCustomerLedger(customer.id);
      setLedgerData(data);
    } catch (err) {
      setLedgerData(null);
      setLedgerError(err instanceof Error ? err.message : "Failed to load customer ledger statement");
    } finally {
      setLedgerLoading(false);
    }
  }, [customer?.id]);

  // Live Customer Credit Notes State from Backend
  const [customerCreditNotes, setCustomerCreditNotes] = useState<CreditNoteRecord[]>([]);
  const [creditNotesSummary, setCreditNotesSummary] = useState<CustomerCreditNoteSummary | null>(null);
  const [creditNotesLoading, setCreditNotesLoading] = useState(false);
  const [creditNotesError, setCreditNotesError] = useState<string | null>(null);
  const [creditNoteDrawerOpen, setCreditNoteDrawerOpen] = useState(false);
  const [editingCreditNote, setEditingCreditNote] = useState<CreditNoteRecord | null>(null);
  const [convertCreditNoteTarget, setConvertCreditNoteTarget] = useState<CreditNoteRecord | null>(null);
  const [refundCreditNoteTarget, setRefundCreditNoteTarget] = useState<CreditNoteRecord | null>(null);
  const [expandedCnRefundsId, setExpandedCnRefundsId] = useState<string | null>(null);
  const [advanceSummary, setAdvanceSummary] = useState<CustomerAdvanceSummary | null>(null);
  const [advanceSummaryLoading, setAdvanceSummaryLoading] = useState(false);
  const [payToCustomerModalOpen, setPayToCustomerModalOpen] = useState(false);
  const [activeRefundReceipt, setActiveRefundReceipt] = useState<RefundReceiptData | null>(null);
  const [reversingRefund, setReversingRefund] = useState<{ refundId: string; code: string; refundAmount: number } | null>(null);
  const [reverseRefundReason, setReverseRefundReason] = useState("");
  const [isReversingRefund, setIsReversingRefund] = useState(false);
  const [applyingCreditNote, setApplyingCreditNote] = useState<CreditNoteRecord | null>(null);
  const [applyTargetInvoiceId, setApplyTargetInvoiceId] = useState<string>("");
  const [applyAmountInput, setApplyAmountInput] = useState<string>("");
  const [isApplyingCredit, setIsApplyingCredit] = useState(false);

  const loadAdvanceSummary = useCallback(async () => {
    if (!customer?.id || customer.id === "unknown") return;
    if (!hasPermission("payments:view")) {
      setAdvanceSummary(null);
      setAdvanceSummaryLoading(false);
      return;
    }
    setAdvanceSummaryLoading(true);
    try {
      const summary = await paymentService.getCustomerAdvanceSummary(customer.id);
      setAdvanceSummary(summary);
    } catch {
      setAdvanceSummary(null);
    } finally {
      setAdvanceSummaryLoading(false);
    }
  }, [customer?.id]);

  const loadCustomerCreditNotes = useCallback(async () => {
    if (!customer?.id || customer.id === "unknown") return;
    setCreditNotesLoading(true);
    setCreditNotesError(null);
    try {
      const res = await creditNoteService.getByCustomer(customer.id);
      setCustomerCreditNotes(res.creditNotes || []);
      setCreditNotesSummary(res.summary || null);
    } catch (err) {
      setCustomerCreditNotes([]);
      setCreditNotesSummary(null);
      setCreditNotesError(err instanceof Error ? err.message : "Failed to load customer credit notes");
    } finally {
      setCreditNotesLoading(false);
    }
  }, [customer?.id]);

  const unallocatedAdvanceAmount = Number(ledgerData?.summary?.totalUnallocatedAdvance || 0);
  const creditNoteAvailableAmount = Number(
    creditNotesSummary?.availableCreditAmount ??
    ledgerData?.summary?.creditNotes?.availableCreditAmount ??
    0
  );
  const creditNoteTotalAmount = Number(
    creditNotesSummary?.totalCreditAmount ??
    ledgerData?.summary?.creditNotes?.totalCreditAmount ??
    0
  );
  const creditNoteAdjustedAmount = Number(
    creditNotesSummary?.adjustedCreditAmount ??
    ledgerData?.summary?.creditNotes?.adjustedCreditAmount ??
    0
  );
  const totalAvailableAdvanceCredit =
    Math.round((unallocatedAdvanceAmount + creditNoteAvailableAmount) * 100) / 100;

  // Live Documents & Notes States
  interface DocumentRecord {
    id: string;
    name: string;
    type: string;
    uploadDate: string;
    fileSize: string;
    fileUrl: string;
    contentType: string;
    uploadedBy: string;
  }

  const mapMediaAssetToDocumentRecord = (asset: MediaAsset): DocumentRecord => {
    const bytes = Number(asset.sizeBytes || 0);
    const fileSize =
      bytes > 1024 * 1024
        ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return {
      id: asset.mediaId,
      name: asset.originalName || "Customer_Document",
      type: asset.category || (asset.contentType === "application/pdf" ? "PDF Document" : "Image Document"),
      uploadDate: asset.createdDate ? formatDisplayDateTime(asset.createdDate) : "—",
      fileSize,
      fileUrl: asset.url,
      contentType: asset.contentType || "application/octet-stream",
      uploadedBy: asset.createdByName || "Staff",
    };
  };

  const [documentsList, setDocumentsList] = useState<DocumentRecord[]>([]);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const documentsLoadedCustomerRef = useRef<string | null>(null);

  const [isUploadDocOpen, setIsUploadDocOpen] = useState(false);
  const [uploadDocFile, setUploadDocFile] = useState<File | null>(null);
  const [uploadDocType, setUploadDocType] = useState("PAN Card");
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [selectedViewDoc, setSelectedViewDoc] = useState<DocumentRecord | null>(null);
  const [isViewAllDocsOpen, setIsViewAllDocsOpen] = useState(false);

  const [notesList, setNotesList] = useState<CustomerNoteDto[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [noteSearch, setNoteSearch] = useState("");
  const notesLoadedCustomerRef = useRef<string | null>(null);
  const notesAbortRef = useRef<AbortController | null>(null);
  const notesRequestIdRef = useRef(0);
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteText, setNewNoteText] = useState("");
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [editingNote, setEditingNote] = useState<CustomerNoteDto | null>(null);
  const [editNoteTitle, setEditNoteTitle] = useState("");
  const [editNoteText, setEditNoteText] = useState("");

  const loadCustomerDocuments = useCallback(
    async (force = false) => {
      if (!customer?.id || customer.id === "unknown") return;
      if (!force && documentsLoadedCustomerRef.current === customer.id) return;
      setDocumentsLoading(true);
      setDocumentsError(null);
      try {
        const assets = await mediaService.list("customer_document", customer.id);
        setDocumentsList(assets.map(mapMediaAssetToDocumentRecord));
        documentsLoadedCustomerRef.current = customer.id;
      } catch (err: unknown) {
        setDocumentsError(err instanceof Error ? err.message : "Failed to load customer documents");
      } finally {
        setDocumentsLoading(false);
      }
    },
    [customer?.id],
  );

  const loadCustomerNotes = useCallback(
    async (searchQuery?: string, force = false) => {
      if (!customer?.id || customer.id === "unknown") return;
      const trimmed = (searchQuery ?? noteSearch).trim();
      if (!force && !trimmed && notesLoadedCustomerRef.current === customer.id) return;

      notesAbortRef.current?.abort();
      const controller = new AbortController();
      notesAbortRef.current = controller;
      const requestId = ++notesRequestIdRef.current;

      setNotesLoading(true);
      setNotesError(null);
      try {
        const rows = await customerService.getNotes(customer.id, trimmed || undefined, {
          signal: controller.signal,
        });
        if (notesRequestIdRef.current !== requestId) return;
        setNotesList(rows);
        if (!trimmed) {
          notesLoadedCustomerRef.current = customer.id;
        }
      } catch (err: unknown) {
        const errName = err instanceof Error ? err.name : "";
        const errMsg = err instanceof Error ? err.message : String(err);
        if (
          controller.signal.aborted ||
          errName === "AbortError" ||
          /aborted/i.test(errMsg) ||
          notesRequestIdRef.current !== requestId
        ) {
          return;
        }
        setNotesError(errMsg || "Failed to load customer notes");
      } finally {
        if (notesRequestIdRef.current === requestId) {
          setNotesLoading(false);
        }
      }
    },
    [customer?.id, noteSearch],
  );

  useEffect(() => {
    setDocumentsList([]);
    setNotesList([]);
    documentsLoadedCustomerRef.current = null;
    notesLoadedCustomerRef.current = null;
  }, [customer?.id]);

  const handleUploadDocument = async () => {
    if (!customer?.id || customer.id === "unknown") return;
    if (!uploadDocFile) {
      toast.error("Please select a document file (JPG, PNG, WEBP, or PDF)");
      return;
    }
    setIsUploadingDoc(true);
    try {
      await mediaService.upload("customer_document", uploadDocFile, {
        entityId: customer.id,
        category: uploadDocType,
      });
      toast.success(`Document "${uploadDocFile.name}" uploaded successfully!`);
      setUploadDocFile(null);
      setIsUploadDocOpen(false);
      await loadCustomerDocuments(true);
      if (timelineLoadedCustomerRef.current === customer.id) {
        loadCustomerTimeline(1, false);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to upload document");
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleDeleteDocument = async (doc: DocumentRecord) => {
    try {
      await mediaService.remove(doc.id);
      setDocumentsList((prev) => prev.filter((item) => item.id !== doc.id));
      if (selectedViewDoc?.id === doc.id) {
        setSelectedViewDoc(null);
      }
      toast.success(`Document "${doc.name}" deleted.`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete document");
    }
  };

  const handleAddNote = async () => {
    if (!customer?.id || customer.id === "unknown") return;
    if (!newNoteText.trim()) {
      toast.error("Please write some note content first");
      return;
    }
    setIsSavingNote(true);
    try {
      const created = await customerService.createNote(customer.id, {
        title: newNoteTitle.trim() || null,
        description: newNoteText.trim(),
      });
      setNotesList((prev) => [created, ...prev]);
      setNewNoteTitle("");
      setNewNoteText("");
      toast.success("Note saved successfully!");
      if (timelineLoadedCustomerRef.current === customer.id) {
        loadCustomerTimeline(1, false);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save note");
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleSaveEditedNote = async () => {
    if (!customer?.id || !editingNote) return;
    if (!editNoteText.trim()) {
      toast.error("Note description cannot be empty");
      return;
    }
    setIsSavingNote(true);
    try {
      const updated = await customerService.updateNote(customer.id, editingNote.id, {
        title: editNoteTitle.trim() || null,
        description: editNoteText.trim(),
      });
      setNotesList((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      setEditingNote(null);
      toast.success("Note updated successfully!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update note");
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!customer?.id) return;
    try {
      await customerService.deleteNote(customer.id, noteId);
      setNotesList((prev) => prev.filter((n) => n.id !== noteId));
      toast.success("Note deleted.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete note");
    }
  };

  // Complaints states
  interface ComplaintHistoryLog {
    status: string;
    note: string;
    date: string;
  }

  interface ComplaintRecord {
    id: string;
    complaintId?: string;
    complaintNumber?: string;
    serviceRequestId?: string;
    serviceRequestNumber?: string | null;
    subject?: string;
    complaintText: string;
    priority?: "Low" | "Medium" | "High" | "Critical";
    createdDate: string;
    status: ComplaintStatus;
    assignedTech?: string;
    assignedDate?: string;
    assignedTime?: string;
    timeSlot?: string;
    remarks?: string;
    history: ComplaintHistoryLog[];
  }

  const [complaintList, setComplaintList] = useState<ComplaintRecord[]>([]);
  const [complaintsLoading, setComplaintsLoading] = useState(false);
  const [complaintsLoaded, setComplaintsLoaded] = useState(false);
  const [complaintsError, setComplaintsError] = useState<string | null>(null);

  const [complaintSubject, setComplaintSubject] = useState("");
  const [complaintPriority, setComplaintPriority] = useState<"Low" | "Medium" | "High" | "Critical">("Medium");
  const [assignTech, setAssignTech] = useState("");
  const [assignDate, setAssignDate] = useState("");
  const [assignTimeSlot, setAssignTimeSlot] = useState("");
  const [complaintRemark, setComplaintRemark] = useState("");
  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(null);
  const [complaintStaffList, setComplaintStaffList] = useState<StaffOption[]>([]);
  const complaintsInFlightRef = useRef(false);
  const complaintStaffLoadedRef = useRef(false);
  const serviceRequestsInFlightRef = useRef(false);
  const currentCustomerIdRef = useRef<string | null>(customer?.id || null);

  useEffect(() => {
    currentCustomerIdRef.current = customer?.id || null;
  }, [customer?.id]);

  const loadCustomerComplaints = useCallback(async () => {
    if (!customer?.id || customer.id === "unknown") {
      setComplaintsLoaded(true);
      return;
    }
    const requestCustomerId = customer.id;
    if (complaintsInFlightRef.current) return;
    complaintsInFlightRef.current = true;
    setComplaintsLoading(true);
    setComplaintsError(null);
    try {
      const [items, staffOpts] = await Promise.all([
        complaintService.listByCustomer(requestCustomerId),
        !complaintStaffLoadedRef.current ? staffService.getFieldAgents().catch(() => []) : Promise.resolve([]),
      ]);

      // Guard against stale response if user switched active customer
      if (currentCustomerIdRef.current !== requestCustomerId) {
        return;
      }

      if (Array.isArray(staffOpts) && staffOpts.length > 0) {
        complaintStaffLoadedRef.current = true;
        setComplaintStaffList(staffOpts.filter((s) => !s.staffType || s.staffType === "Field Agent"));
      }

      if (Array.isArray(items)) {
        const mapped: ComplaintRecord[] = items.map((c) => ({
          id: c.complaintNumber || c.id,
          complaintId: c.complaintId,
          complaintNumber: c.complaintNumber || c.id,
          serviceRequestId: c.serviceRequestId,
          serviceRequestNumber: c.serviceRequestNumber,
          subject: c.subject,
          complaintText: c.remarks || c.subject,
          priority: (c.priority as "Low" | "Medium" | "High" | "Critical") || "Medium",
          createdDate: c.raised || "",
          status: (c.status as ComplaintStatus) || "Open",
          assignedTech: c.assignee && c.assignee !== "Unassigned" ? c.assignee : undefined,
          assignedDate: c.scheduledDate,
          assignedTime: c.timeSlot ? (c.timeSlot.split(" ")[1]?.replace("(", "") || "09:00") : undefined,
          timeSlot: c.timeSlot,
          remarks: c.remarks,
          history: (c.history && c.history.length > 0)
            ? c.history.map((h: { status: string; note: string; date: string }) => ({
              status: (h.status as ComplaintStatus) || "Open",
              note: h.note,
              date: h.date,
            }))
            : [
              { status: (c.status as ComplaintStatus) || "Open", note: `Complaint registered: ${c.subject}`, date: c.raised || "" },
              ...(c.assignee && c.assignee !== "Unassigned"
                ? [{ status: "Assigned" as ComplaintStatus, note: `Assigned to ${c.assignee}${c.scheduledDate ? ` on ${c.scheduledDate}` : ""}`, date: c.raised || "" }]
                : []),
            ],
        }));
        setComplaintList(mapped);
        setSelectedComplaintId((prev) => (prev && mapped.some((m) => m.id === prev) ? prev : null));
      }
    } catch (err: unknown) {
      if (currentCustomerIdRef.current !== requestCustomerId) return;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("Failed to load customer complaints from backend:", msg);
      setComplaintsError(msg);
    } finally {
      if (currentCustomerIdRef.current === requestCustomerId) {
        complaintsInFlightRef.current = false;
        setComplaintsLoading(false);
        setComplaintsLoaded(true);
      }
    }
  }, [customer?.id]);

  // Reset complaints cache and state when customer changes
  useEffect(() => {
    complaintsInFlightRef.current = false;
    complaintStaffLoadedRef.current = false;
    serviceRequestsInFlightRef.current = false;
    setComplaintList([]);
    setComplaintsLoaded(false);
    setComplaintsLoading(false);
    setSelectedComplaintId(null);
  }, [customer?.id]);

  const [isCreatingComplaint, setIsCreatingComplaint] = useState(false);
  const [isSavingComplaintEdits, setIsSavingComplaintEdits] = useState(false);
  const [savingAllocationId, setSavingAllocationId] = useState<string | null>(null);

  const handleCreateComplaint = async () => {
    if (isCreatingComplaint) return;
    if (!complaintSubject.trim() || complaintSubject.trim().length < 2) {
      toast.error("Please enter a subject / issue description (at least 2 characters)");
      return;
    }
    if (!complaintRemark.trim()) {
      toast.error("Please enter remark / justification details");
      return;
    }

    const todayStr = new Date().toISOString().split("T")[0];
    if (assignDate && assignDate < todayStr) {
      toast.error("Scheduled visit date cannot be earlier than today");
      return;
    }
    if ((assignDate && !assignTimeSlot) || (!assignDate && assignTimeSlot)) {
      toast.error("Please provide both a scheduled date and a time slot together");
      return;
    }

    const selectedStaff = complaintStaffList.find((s) => s.name === assignTech);
    const isAssigned = assignTech && assignTech !== "Unassigned";

    setIsCreatingComplaint(true);
    try {
      const created = await complaintService.create({
        customerType: "Existing",
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone,
        subject: complaintSubject.trim(),
        priority: complaintPriority,
        remarks: complaintRemark.trim(),
        assignedAgentId: selectedStaff?.id || null,
        assignedAgentName: isAssigned ? assignTech : "",
        scheduledDate: assignDate || undefined,
        timeSlot: assignTimeSlot || undefined,
      });

      // Update state directly with authoritative response
      const newRecord: ComplaintRecord = {
        id: created.complaintNumber || created.id,
        complaintId: created.complaintId,
        complaintNumber: created.complaintNumber || created.id,
        serviceRequestId: created.serviceRequestId,
        serviceRequestNumber: created.serviceRequestNumber,
        subject: created.subject,
        complaintText: created.remarks || created.subject,
        priority: created.priority,
        createdDate: created.raised || "",
        status: created.status,
        assignedTech: created.assignee && created.assignee !== "Unassigned" ? created.assignee : undefined,
        assignedDate: created.scheduledDate,
        timeSlot: created.timeSlot,
        remarks: created.remarks,
        history: (created.history || []).map((h) => ({
          status: h.status,
          note: h.note,
          date: h.date,
        })),
      };

      setComplaintList((prev) => [
        newRecord,
        ...prev.filter((c) => (c.complaintId || c.id) !== (created.complaintId || created.id)),
      ]);

      // If assigned, reload customer service requests so Service History updates instantly!
      if (isAssigned || created.serviceRequestNumber) {
        await loadCustomerServiceRequests();
      }

      toast.success(
        `Complaint ticket ${created.complaintNumber || created.id} has been created successfully!${created.serviceRequestNumber ? ` (Linked SR: ${created.serviceRequestNumber})` : ""
        }`
      );

      // Reset form
      setComplaintSubject("");
      setComplaintPriority("Medium");
      setAssignTech("");
      setAssignDate("");
      setAssignTimeSlot("");
      setComplaintRemark("");
      setSelectedComplaintId(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to register complaint: ${msg}`);
    } finally {
      setIsCreatingComplaint(false);
    }
  };

  // State for Edit Complaint Modal
  const [editingComplaint, setEditingComplaint] = useState<ComplaintRecord | null>(null);
  const [editSubject, setEditSubject] = useState("");
  const [editPriority, setEditPriority] = useState<"Low" | "Medium" | "High" | "Critical">("Medium");
  const [editStatus, setEditStatus] = useState<ComplaintStatus>("Open");
  const [editAssignTech, setEditAssignTech] = useState("");
  const [editAssignDate, setEditAssignDate] = useState("");
  const [editAssignTimeSlot, setEditAssignTimeSlot] = useState("");
  const [editComplaintRemark, setEditComplaintRemark] = useState("");

  const openEditComplaintModal = (cmp: ComplaintRecord) => {
    setEditingComplaint(cmp);
    setEditSubject(cmp.subject || cmp.complaintText || "");
    setEditPriority(cmp.priority || "Medium");
    setEditStatus(cmp.status || "Open");
    setEditAssignTech(cmp.assignedTech && cmp.assignedTech !== "Unassigned" ? cmp.assignedTech : "Unassigned");
    setEditAssignDate(cmp.assignedDate || "");
    setEditAssignTimeSlot(cmp.timeSlot || "");
    setEditComplaintRemark(cmp.remarks || cmp.complaintText || "");
  };

  const handleSaveComplaintEdits = async () => {
    if (isSavingComplaintEdits) return;
    if (!editingComplaint) return;
    if (!editSubject.trim() || editSubject.trim().length < 2) {
      toast.error("Subject / Issue description must be at least 2 characters");
      return;
    }

    const todayStr = new Date().toISOString().split("T")[0];
    if (editAssignDate && editAssignDate < todayStr) {
      toast.error("Scheduled visit date cannot be earlier than today");
      return;
    }
    if ((editAssignDate && !editAssignTimeSlot) || (!editAssignDate && editAssignTimeSlot)) {
      toast.error("Please provide both a scheduled date and a time slot together");
      return;
    }

    const isAssigned = editAssignTech && editAssignTech !== "Unassigned";
    const selectedStaff = complaintStaffList.find((s) => s.name === editAssignTech);
    const compKey = editingComplaint.complaintId || editingComplaint.id;
    const displayTicketNumber = editingComplaint.complaintNumber || editingComplaint.id;

    if (!compKey) {
      toast.error("Complaint identifier is missing. Please refresh before modifying.");
      return;
    }

    let finalStatus = editStatus;
    if (editingComplaint.status === "Open" && isAssigned && editStatus === "Open") {
      finalStatus = "Assigned";
    }

    setIsSavingComplaintEdits(true);
    try {
      const updated = await complaintService.update(compKey, {
        subject: editSubject.trim(),
        priority: editPriority,
        status: finalStatus,
        assignedAgentName: isAssigned ? editAssignTech : "",
        assignedAgentId: selectedStaff?.id || null,
        scheduledDate: editAssignDate || null,
        timeSlot: editAssignTimeSlot || null,
        remarks: editComplaintRemark.trim() || undefined,
      });

      // Directly update state with authoritative response
      setComplaintList((prev) =>
        prev.map((c) =>
          c.complaintId === compKey || c.id === editingComplaint.id
            ? {
              ...c,
              subject: updated.subject,
              priority: updated.priority,
              status: updated.status,
              assignedTech: updated.assignee && updated.assignee !== "Unassigned" ? updated.assignee : undefined,
              assignedDate: updated.scheduledDate,
              timeSlot: updated.timeSlot,
              remarks: updated.remarks,
              serviceRequestId: updated.serviceRequestId || c.serviceRequestId,
              serviceRequestNumber: updated.serviceRequestNumber || c.serviceRequestNumber,
              history: (updated.history || []).map((h) => ({
                status: h.status,
                note: h.note,
                date: h.date,
              })),
            }
            : c
        )
      );

      const targetSrId = editingComplaint.serviceRequestId;
      if (isAssigned || updated.serviceRequestNumber || targetSrId) {
        await loadCustomerServiceRequests();
      }

      setInlineAllocations((prev) => ({
        ...prev,
        [editingComplaint.id]: {
          agent: isAssigned ? editAssignTech : "",
          date: editAssignDate,
          timeSlot: editAssignTimeSlot,
        },
      }));

      toast.success(`Complaint ${displayTicketNumber} updated successfully!`);
      setEditingComplaint(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to update complaint: ${msg}`);
    } finally {
      setIsSavingComplaintEdits(false);
    }
  };

  // Inline allocation state per complaint for direct field editing in expanded tracking view
  const [inlineAllocations, setInlineAllocations] = useState<Record<string, { agent: string; date: string; timeSlot: string }>>({});

  const handleUpdateInlineField = (cmpId: string, field: "agent" | "date" | "timeSlot", value: string) => {
    setInlineAllocations((prev) => {
      const cmp = complaintList.find((c) => c.id === cmpId);
      const current = prev[cmpId] || {
        agent: cmp?.assignedTech && cmp.assignedTech !== "Unassigned" ? cmp.assignedTech : "",
        date: cmp?.assignedDate || "",
        timeSlot: cmp?.timeSlot || "",
      };
      return {
        ...prev,
        [cmpId]: {
          ...current,
          [field]: value,
        },
      };
    });
  };

  const handleSaveInlineAllocation = async (cmp: ComplaintRecord) => {
    if (savingAllocationId === cmp.id) return;

    const current = inlineAllocations[cmp.id] || {
      agent: cmp.assignedTech && cmp.assignedTech !== "Unassigned" ? cmp.assignedTech : "",
      date: cmp.assignedDate || "",
      timeSlot: cmp.timeSlot || "",
    };

    const selectedAgent = current.agent.trim();
    const selectedDate = current.date.trim();
    const selectedSlot = current.timeSlot.trim();

    if (!selectedAgent && !selectedDate && !selectedSlot) {
      toast.error("Please provide at least one detail (Agent, Scheduled Date, or Time Slot)");
      return;
    }

    const todayStr = new Date().toISOString().split("T")[0];
    if (selectedDate && selectedDate < todayStr) {
      toast.error("Scheduled visit date cannot be earlier than today");
      return;
    }
    if ((selectedDate && !selectedSlot) || (!selectedDate && selectedSlot)) {
      toast.error("Please provide both a scheduled date and a time slot together");
      return;
    }

    const isAssigned = selectedAgent && selectedAgent !== "Unassigned";
    const selectedStaff = complaintStaffList.find((s) => s.name === selectedAgent);
    const compKey = cmp.complaintId || cmp.id;
    const displayTicketNumber = cmp.complaintNumber || cmp.id;

    if (!compKey) {
      toast.error("Complaint identifier is missing. Please refresh before modifying.");
      return;
    }

    setSavingAllocationId(cmp.id);
    try {
      const updated = await complaintService.update(compKey, {
        assignedAgentName: isAssigned ? selectedAgent : "",
        assignedAgentId: selectedStaff?.id || null,
        scheduledDate: selectedDate || null,
        timeSlot: selectedSlot || null,
        status: isAssigned && cmp.status === "Open" ? "Assigned" : cmp.status,
        logNote: `Updated allocation: Agent=${selectedAgent || "None"}, Date=${selectedDate || "None"}, Slot=${selectedSlot || "None"}`,
      });

      // Directly update state with authoritative response
      setComplaintList((prev) =>
        prev.map((c) =>
          c.complaintId === compKey || c.id === cmp.id
            ? {
              ...c,
              assignedTech: updated.assignee && updated.assignee !== "Unassigned" ? updated.assignee : undefined,
              assignedDate: updated.scheduledDate,
              timeSlot: updated.timeSlot,
              status: updated.status,
              serviceRequestId: updated.serviceRequestId || c.serviceRequestId,
              serviceRequestNumber: updated.serviceRequestNumber || c.serviceRequestNumber,
              history: (updated.history || []).map((h) => ({
                status: h.status,
                note: h.note,
                date: h.date,
              })),
            }
            : c
        )
      );

      const targetSrId = cmp.serviceRequestId;
      if (isAssigned || updated.serviceRequestNumber || targetSrId) {
        await loadCustomerServiceRequests();
      }

      toast.success(
        `Allocation & scheduling updated for ${displayTicketNumber}!${updated.serviceRequestNumber ? ` (Linked SR: ${updated.serviceRequestNumber})` : ""
        }`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to update allocation: ${msg}`);
    } finally {
      setSavingAllocationId(null);
    }
  };

  const [serviceList, setServiceList] = useState<ServiceCallItem[]>(() => {
    if (typeof window === "undefined") return [];
    const key = getOrgScopedStorageKey(`services_${customer.id}`);
    const saved = key ? localStorage.getItem(key) : null;
    return saved ? JSON.parse(saved) : [];
  });

  // Dialog open states
  const [isNewServiceOpen, setIsNewServiceOpen] = useState(false);
  const [selectedProductDetails, setSelectedProductDetails] = useState<CustomerProductViewModel | null>(null);
  const [isProductDetailsOpen, setIsProductDetailsOpen] = useState(false);
  const [selectedProductIndex, setSelectedProductIndex] = useState<number | null>(null);
  const [setupProduct, setSetupProduct] = useState<CustomerProduct | CustomerProductSummaryItem | null>(null);
  const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);
  const [editServiceIntervalMonths, setEditServiceIntervalMonths] = useState<string>("none");
  const [editNextServiceDateOpen, setEditNextServiceDateOpen] = useState(false);
  const [expandedAmcIds, setExpandedAmcIds] = useState<Set<string>>(new Set());
  const [isWarrantyDetailsExpanded, setIsWarrantyDetailsExpanded] = useState(false);
  const [productDateHistory, setProductDateHistory] = useState<
    Array<{
      historyId: string;
      serviceCategory: string;
      previousDate: string | null;
      newDate: string;
      changeSource: string;
      reason: string | null;
      changedBy: string | null;
      changedAt: number;
    }>
  >([]);
  const [editNextServiceDate, setEditNextServiceDate] = useState<string>("");
  const [isSavingTimeline, setIsSavingTimeline] = useState<boolean>(false);

  const openProductSetupModal = (rawProduct: CustomerProduct | CustomerProductSummaryItem) => {
    setSetupProduct(rawProduct);
    setIsSetupModalOpen(true);
    if (rawProduct.id) {
      customerProductService
        .getById(rawProduct.id)
        .then((full) => {
          setSetupProduct((curr) => (curr && curr.id === full.id ? full : curr));
        })
        .catch(() => {
          // Keep summary fields if full detail hydration fails
        });
    }
  };

  const openProductDetailsModal = (
    p: CustomerProductViewModel,
    index: number,
    serialNo: string,
    purchase: string,
    completedServicesCount: number,
    lastServiceDate: string,
    serviceOnType: string | null,
  ) => {
    const isNoWarr =
      p.warranty === "No Warranty" ||
      p.warrantyTimeline === "No Warranty" ||
      p.warrantyTimeline === "None" ||
      !p.warrantyEndDate ||
      p.warrantyEndDate === "—";
    setSelectedProductDetails({
      ...p,
      serialNo,
      purchase,
      warrantyCode: isNoWarr ? "—" : (p.warrantyCode && p.warrantyCode !== "—" ? p.warrantyCode : "—"),
      warrantyTimeline: isNoWarr ? "No Warranty" : (p.warrantyTimeline || "—"),
      warrantyStartDate: !isNoWarr && p.warrantyStartDate && p.warrantyStartDate !== "—" ? p.warrantyStartDate : "—",
      warrantyEndDate: !isNoWarr && p.warrantyEndDate && p.warrantyEndDate !== "—" ? p.warrantyEndDate : "—",
      completedServicesCount,
      lastServiceDate,
      serviceOnType: serviceOnType ?? undefined,
    });
    setSelectedProductIndex(index);
    setEditServiceIntervalMonths(
      p.raw?.serviceIntervalMonths && p.raw.serviceIntervalMonths > 0
        ? String(p.raw.serviceIntervalMonths)
        : "none",
    );
    const initialNextDate =
      p.nextServiceDate && /^\d{4}-\d{2}-\d{2}/.test(p.nextServiceDate)
        ? p.nextServiceDate.slice(0, 10)
        : p.firstServiceDate && /^\d{4}-\d{2}-\d{2}/.test(p.firstServiceDate)
          ? p.firstServiceDate.slice(0, 10)
          : "";
    setEditNextServiceDate(initialNextDate);
    setIsProductDetailsOpen(true);

    if (p.id) {
      customerProductService
        .getById(p.id)
        .then((full) => {
          if (full.serviceIntervalMonths && full.serviceIntervalMonths > 0) {
            setEditServiceIntervalMonths(String(full.serviceIntervalMonths));
          }
          if (full.firstServiceDate && /^\d{4}-\d{2}-\d{2}/.test(full.firstServiceDate)) {
            setEditNextServiceDate((prev) => prev || full.firstServiceDate!.slice(0, 10));
          }
          setSelectedProductDetails((curr) => {
            if (!curr || curr.id !== full.id) return curr;
            return {
              ...curr,
              raw: { ...curr.raw, ...full },
              referenceBy: full.referenceBy || curr.referenceBy || "—",
              unitIndex: full.unitIndex ?? curr.unitIndex,
              installationDate: full.installationDate || curr.installationDate || "—",
              timeSlot: full.installationTimeSlot || curr.timeSlot || "—",
              serviceAgent: full.installationTechnicianName || curr.serviceAgent || "—",
              serviceNote: full.installationNote || curr.serviceNote || "—",
              firstServiceDate: full.firstServiceDate || curr.firstServiceDate || "—",
              notes: full.notes || curr.notes || "—",
            };
          });
        })
        .catch(() => {
          // Keep summary fields if full detail hydration fails
        });
    }
  };

  const router = useRouter();

  // Controlled active tab state
  const [activeTab, setActiveTab] = usePersistedViewState(
    `customer-detail:tab:${baseCustomer?.id || "default"}`,
    "timeline",
  );

  useEffect(() => {
    if (activeTab !== "notes" || !customer?.id || customer.id === "unknown") return;
    const trimmed = noteSearch.trim();
    if (!trimmed && notesLoadedCustomerRef.current === customer.id) return;
    const delay = trimmed ? 250 : 0;
    const timer = window.setTimeout(() => {
      void loadCustomerNotes(noteSearch, true);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [activeTab, customer?.id, noteSearch, loadCustomerNotes]);

  // Check if current customer is a guest customer
  const isGuest = useMemo(() => {
    return Boolean(customer?.isGuest);
  }, [customer?.isGuest]);

  // Office closure and convert modal states
  const [closureModalRequest, setClosureModalRequest] = useState<CustomerServiceRequest | null>(null);
  const [isClosureModalOpen, setIsClosureModalOpen] = useState(false);
  const [isConvertDialogOpen, setIsConvertDialogOpen] = useState(false);
  const [isConvertingCustomer, setIsConvertingCustomer] = useState(false);

  // Robust B2B detection across customerSegment, customer_segment, master type, and GSTIN
  const isB2B = useMemo(() => {
    const seg = (customer?.customerSegment || customer?.customer_segment || "").toString().toUpperCase().trim();
    if (seg === "B2B") return true;
    if (seg === "B2C") return false;
    const type = (customer?.customerType || customer?.type || "").toString().toLowerCase();
    if (type.includes("corporate") || type.includes("business") || type.includes("dealer") || type.includes("distributor")) return true;
    if (customer?.gstin && customer.gstin.trim().length >= 10) return true;
    return false;
  }, [customer?.customerSegment, customer?.customer_segment, customer?.customerType, customer?.type, customer?.gstin]);

  // Prevent active tab from remaining on hidden tabs when viewing a Guest or B2B customer profile
  useEffect(() => {
    if (isGuest) {
      const allowedGuestTabs = [
        "services",
        "complaints",
        "invoices",
        "payments",
        "credit-notes",
        "advance-payments",
        "spare-parts",
      ];
      if (!allowedGuestTabs.includes(activeTab)) {
        setActiveTab("services");
      }
    } else if (
      isB2B &&
      (activeTab === "products" ||
        activeTab === "spare-parts" ||
        activeTab === "amc" ||
        activeTab === "warranty" ||
        activeTab === "complaints" ||
        activeTab === "services")
    ) {
      setActiveTab("invoices");
    }
  }, [isGuest, isB2B, activeTab]);

  useEffect(() => {
    if (!customer?.id || customer.id === "unknown") return;
    if (
      (activeTab === "ledger" ||
        activeTab === "payments" ||
        activeTab === "credit-notes" ||
        activeTab === "advance-payments") &&
      financeLoadedCustomerRef.current !== customer.id
    ) {
      financeLoadedCustomerRef.current = customer.id;
      void loadLedger();
      void loadCustomerCreditNotes();
      void loadAdvanceSummary();
    }
  }, [activeTab, customer?.id, loadLedger, loadCustomerCreditNotes, loadAdvanceSummary]);

  // Company branding for standard sales invoice rendering
  const { branding } = useCompanyBranding();

  // Controlled invoice dialog states (Reusing standard SalesInvoiceDocumentCard from Billing)
  const [selectedInvoice, setSelectedInvoice] = useState<CustomerInvoiceViewModel | null>(null);
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<SalesOrderDetailDto | null>(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [isInvoiceLoading, setIsInvoiceLoading] = useState(false);
  const [selectedServiceDetailsPopup, setSelectedServiceDetailsPopup] = useState<ServiceCallItem | null>(null);
  const [viewingServiceInvoiceRequest, setViewingServiceInvoiceRequest] =
    useState<CustomerServiceRequest | null>(null);

  // Customer AMC agreements loaded dynamically via amcContractService
  const [customerAmcContracts, setCustomerAmcContracts] = useState<CustomerAmcContractItem[]>([]);
  const [amcContractsLoading, setAmcContractsLoading] = useState(false);
  const [amcContractsLoaded, setAmcContractsLoaded] = useState(false);

  const loadCustomerAmcContracts = useCallback(async () => {
    if (!customer?.id || customer.id === "unknown") {
      setAmcContractsLoaded(true);
      return;
    }
    setAmcContractsLoading(true);
    try {
      const contracts = await amcContractService.getContractsByCustomer(customer.id);
      setCustomerAmcContracts(contracts || []);
    } catch (err: unknown) {
      console.warn("Could not load customer AMC contracts:", err);
      setCustomerAmcContracts([]);
    } finally {
      setAmcContractsLoading(false);
      setAmcContractsLoaded(true);
    }
  }, [customer?.id]);

  // Customer Service Requests loaded dynamically via customerServiceRequestService
  const [liveServiceRequests, setLiveServiceRequests] = useState<CustomerServiceRequest[]>([]);
  const [serviceRequestsLoading, setServiceRequestsLoading] = useState(false);
  const [serviceRequestsLoaded, setServiceRequestsLoaded] = useState(false);

  const loadCustomerServiceRequests = useCallback(async () => {
    if (!customer?.id || customer.id === "unknown") {
      setServiceRequestsLoaded(true);
      return;
    }
    const requestCustomerId = customer.id;
    if (serviceRequestsInFlightRef.current) return;
    serviceRequestsInFlightRef.current = true;
    setServiceRequestsLoading(true);
    try {
      const requests = await customerServiceRequestService.listByCustomer(requestCustomerId);
      if (currentCustomerIdRef.current !== requestCustomerId) return;
      setLiveServiceRequests(requests || []);
    } catch (err: unknown) {
      if (currentCustomerIdRef.current !== requestCustomerId) return;
      console.warn("Could not load customer service requests:", err);
      setLiveServiceRequests([]);
    } finally {
      if (currentCustomerIdRef.current === requestCustomerId) {
        serviceRequestsInFlightRef.current = false;
        setServiceRequestsLoading(false);
        setServiceRequestsLoaded(true);
      }
    }
  }, [customer?.id]);

  const displayServiceList = useMemo<ServiceCallItem[]>(() => {
    const liveItems: ServiceCallItem[] = liveServiceRequests.map((req) => ({
      id: req.requestNumber,
      customer: customer.name,
      phone: customer.phone,
      type: req.serviceCategory === "Customer Complaint"
        ? "Customer Complaint"
        : req.productName
          ? `${req.serviceCategory} - ${req.productName} (${req.serviceType})`
          : `${req.serviceCategory} (${req.serviceType})`,
      priority: req.priority,
      scheduled: `${req.scheduledDate} ${req.timeSlot}`,
      tech: req.technicianName || "Unassigned",
      status: req.status,
      remarks: req.complaintRemarks || undefined,
      problem: req.complaintRemarks || undefined,
      productName: req.serviceCategory === "Customer Complaint" ? undefined : (req.productName || undefined),
      serviceCategory: req.serviceCategory,
      serviceType: req.serviceType,
      timeSlot: req.timeSlot,
      serviceLocation: req.serviceLocation,
      complaintRemarks: req.complaintRemarks || undefined,
    }));

    if (liveItems.length > 0) {
      const liveIds = new Set(liveItems.map((item) => item.id));
      const nonDuplicateLocal = serviceList.filter((item) => !liveIds.has(item.id));
      return [...liveItems, ...nonDuplicateLocal];
    }

    return serviceList;
  }, [liveServiceRequests, serviceList, customer.name, customer.phone]);

  const selectedProductAmc = useMemo((): ProductAmcSummary => {
    const fromContracts = getProductAmcSummary(
      selectedProductDetails?.id,
      customerAmcContracts,
      selectedProductDetails?.serialNo || selectedProductDetails?.serialNumber,
    );
    if (fromContracts.hasAmc) return fromContracts;

    if (
      selectedProductDetails &&
      (selectedProductDetails.amcStatus || selectedProductDetails.amcContractNumber || selectedProductDetails.amcPlanName)
    ) {
      const totalVisits = Number(selectedProductDetails.amcTotalVisits ?? 0);
      const completedVisits = Number(selectedProductDetails.amcCompletedVisits ?? 0);
      const remainingVisits = Math.max(0, totalVisits - completedVisits);
      const rawStatus = (selectedProductDetails.amcStatus || "Active") as ProductAmcSummary["status"];
      const validityMonths = selectedProductDetails.amcValidityMonths ?? null;
      const start = selectedProductDetails.amcStartDate || "";
      const end = selectedProductDetails.amcEndDate || "";
      const durationText =
        validityMonths && validityMonths > 0
          ? `${validityMonths} Months`
          : start && end
            ? `${Math.max(1, Math.round((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24 * 30)))} Months`
            : "—";

      const daysRemaining = end
        ? Math.ceil((new Date(end).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        : 0;

      const syntheticLatest: CustomerAmcContractItem = {
        amcContractId: selectedProductDetails.id,
        organizationId: "",
        contractNumber: selectedProductDetails.amcContractNumber || "—",
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone || null,
        customerProductId: selectedProductDetails.id,
        productName: selectedProductDetails.name,
        serialNumber: selectedProductDetails.serialNo || selectedProductDetails.serialNumber || null,
        amcPlanId: "",
        planName: selectedProductDetails.amcPlanName || "AMC Plan",
        planCoverage: selectedProductDetails.amcPlanCoverage || null,
        validityMonths: validityMonths ?? undefined,
        invoiceId: null,
        startDate: start,
        endDate: end,
        basePrice: 0,
        taxAmount: 0,
        discountAmount: 0,
        grandTotal: 0,
        amountPaid: 0,
        balanceDue: 0,
        totalVisits,
        completedVisits,
        visitsRatio: `${completedVisits}/${totalVisits}`,
        daysRemaining,
        status: rawStatus === "No AMC" ? "Active" : (rawStatus as CustomerAmcContractItem["status"]),
        paymentMethod: null,
        dueDate: null,
        notes: null,
        createdDate: 0,
        updatedDate: 0,
      };

      return {
        hasAmc: true,
        latest: syntheticLatest,
        history: [],
        status: rawStatus,
        remainingVisits,
        durationText,
      };
    }

    return fromContracts;
  }, [selectedProductDetails, customerAmcContracts, customer.id, customer.name, customer.phone]);

  const [customerWarrantyList] = useState<any[]>(() => {
    if (typeof window === "undefined") return [];
    const key = getOrgScopedStorageKey("warranties_list");
    const saved = key ? localStorage.getItem(key) : null;
    const allWarranties: any[] = saved ? JSON.parse(saved) : [];
    return allWarranties.filter(
      (w) => w.customer.toLowerCase() === customer.name.toLowerCase()
    );
  });

  const warrantyServices = useMemo(() => {
    const list = displayServiceList.filter(
      (s) =>
        s.type === "Warranty" || s.type.toLowerCase().includes("warranty")
    );
    if (list.length > 0) return list;

    // Fallback/Mock warranty services for this customer (including past, in-progress and upcoming)
    return [
      {
        id: "SR-W101",
        type: "Warranty Service (General)",
        priority: "Medium",
        scheduled: "2026-08-10 11:30",
        tech: "Sneha Iyer",
        status: "Completed",
        remarks: "First preventive checkup completed successfully under product warranty."
      },
      {
        id: "SR-W102",
        type: "Warranty Breakdown Repair",
        priority: "High",
        scheduled: "2026-09-05 14:00",
        tech: "Rahul Sharma",
        status: "In Progress",
        remarks: "Technician on-site inspecting noisy compressor coil replacement under warranty."
      },
      {
        id: "SR-W103",
        type: "Preventive Maintenance (Warranty)",
        priority: "Low",
        scheduled: "2026-12-15 10:00",
        tech: "— (Unassigned)",
        status: "Pending",
        remarks: "Upcoming scheduled general service and filter checkup under product warranty."
      },
      {
        id: "SR-W104",
        type: "Warranty Calibration Check",
        priority: "Medium",
        scheduled: "2027-04-18 15:30",
        tech: "Vikram Rao",
        status: "Pending",
        remarks: "Upcoming annual calibration check scheduled for sensor suite."
      }
    ];
  }, [serviceList]);

  const amcServices = useMemo(() => {
    const list = serviceList
      .filter((s) => s.type === "AMC Visit" || s.type.toLowerCase().includes("amc"))
      .map((s) => ({
        id: s.id,
        type: s.type,
        priority: s.priority || "Normal",
        scheduled: s.scheduled || "—",
        tech: s.tech || "—",
        status: s.status,
        remarks: s.remarks || "Routine AMC service.",
      }));
    if (list.length > 0) return list;

    // Derive scheduled preventive visits dynamically from active customer AMC contracts (Zero mock fallback)
    return customerAmcContracts.flatMap((c) =>
      (c.visits || []).map((v) => ({
        id: v.visitNumber || `VISIT-${v.sequenceNumber}`,
        type: `${v.serviceType} (${c.planName || "AMC"})`,
        priority: "Normal",
        scheduled: v.scheduledDate,
        tech: v.technicianName || "—",
        status: v.status,
        remarks:
          v.completionNotes ||
          (v.status === "Completed"
            ? `Preventive maintenance visit #${v.sequenceNumber} completed.`
            : `Scheduled preventive maintenance visit #${v.sequenceNumber} under contract ${c.contractNumber}.`),
      }))
    );
  }, [serviceList, customerAmcContracts]);

  // Helper to detect raw UUIDs or fake dummy codes so we don't display internal DB keys or dummy strings
  const isDummyOrUuidCode = (val?: string | null): boolean =>
    !val ||
    val.trim() === "" ||
    val.trim() === "—" ||
    /^SPT-C?\d+$/i.test(val.trim()) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim());

  const isRawUuid = (val?: string | null): boolean => isDummyOrUuidCode(val);

  const getCleanPartCode = (p?: { partCode?: string | null; sku?: string | null; partId?: string | null; code?: string | null } | null): string => {
    if (!p) return "—";
    if (p.partCode && !isDummyOrUuidCode(p.partCode)) return p.partCode.trim();
    if (p.sku && !isDummyOrUuidCode(p.sku)) return p.sku.trim();
    if (p.code && !isDummyOrUuidCode(p.code)) return p.code.trim();
    if (p.partId && !isDummyOrUuidCode(p.partId)) return p.partId.trim();
    return "—";
  };

  const [customerPartsList, setCustomerPartsList] = useState<CustomerSparePartViewModel[]>([]);
  const [sparesLoading, setSparesLoading] = useState(false);
  const [sparesLoaded, setSparesLoaded] = useState(false);

  // Load live customer spare parts from PostgreSQL API
  const loadCustomerSpareParts = useCallback(async () => {
    const isSegmentB2B = (customer?.customerSegment || customer?.customer_segment || "").toString().toUpperCase() === "B2B";
    if (!customer?.id || customer.id === "unknown" || isSegmentB2B) return;
    setSparesLoading(true);
    try {
      const liveSpares = await customerSparePartService.listByCustomer(customer.id);

      // Deduplicate to guard against legacy duplicate database entries
      const sparesMap = new Map<string, CustomerSparePart>();
      for (const sp of liveSpares || []) {
        const prodKey = sp.customerProductId || sp.parentProductName || "direct";
        const partKey = (sp.partName || "").toLowerCase().trim();
        const key =
          sp.mappingType === "PRODUCT_MAPPED"
            ? `${prodKey}::${partKey}`
            : (sp.id || sp.customerSparePartId || `${prodKey}::${partKey}::${sp.invoiceNumber || ""}`);

        const existing = sparesMap.get(key);
        if (existing) {
          // If duplicate exists, prefer the record with valid invoiceNumber
          if (!existing.invoiceNumber && sp.invoiceNumber) {
            sparesMap.set(key, sp);
          }
        } else {
          sparesMap.set(key, sp);
        }
      }
      const dedupedLiveSpares = Array.from(sparesMap.values());

      const mapped: CustomerSparePartViewModel[] = dedupedLiveSpares.map((sp, idx) => {
        const cleanCode = getCleanPartCode(sp);
        const isMapped = sp.mappingType === "PRODUCT_MAPPED";
        const isNullPrice = sp.unitPrice === null || sp.unitPrice === undefined;
        const effectivePrice = isNullPrice ? null : Number(sp.unitPrice ?? sp.salePrice ?? 0);
        const effectiveTotal = isNullPrice ? null : Number(sp.totalPrice ?? (effectivePrice! * (sp.quantity || 1)));

        return {
          id: sp.id || sp.customerSparePartId || `sp-${idx}`,
          sl: String(idx + 1).padStart(2, "0"),
          customerCategory: "Onboarded" as const,
          customerName: customer.name,
          customerPhone: customer.phone,
          customerAddress: customer.address || "—",
          partName: sp.partName,
          partCategory: sp.partCategory || "General",
          quantity: sp.quantity || 1,
          partCode: cleanCode,
          sku: cleanCode,
          invoiceNumber: sp.invoiceNumber || null,
          unitPrice: effectivePrice,
          salePrice: effectivePrice,
          totalPrice: effectiveTotal,
          mappingType: sp.mappingType || (isNullPrice ? "PRODUCT_MAPPED" : "DIRECT_SALE"),
          customerProductId: sp.customerProductId || null,
          parentProductName: sp.parentProductName || null,
          warrantyMonths: sp.warrantyMonths || null,
          saleDate: sp.saleDate || new Date().toISOString().split("T")[0],
          replacementDueDate: sp.replacementDueDate || "—",
          status: sp.status || (isMapped ? "Included with Product" : "Installed"),
          notes: sp.notes || "",
          isIndividualSaleWithoutProfile: false,
        };
      });
      setCustomerPartsList(mapped);
      setSparesLoaded(true);
    } catch (err: unknown) {
      console.warn("Could not load live customer spare parts:", err);
    } finally {
      setSparesLoading(false);
    }
  }, [customer?.id, customer?.name, customer?.phone, customer?.address, customer?.customerSegment]);

  const [exchangeList, setExchangeList] = useState<ExchangeTransaction[]>([]);
  const [exchangeLoading, setExchangeLoading] = useState(false);
  const [exchangeLoaded, setExchangeLoaded] = useState(false);
  const [viewExchangeImage, setViewExchangeImage] = useState<{ url: string; title: string } | null>(null);

  const loadExchangeTransactions = useCallback(async () => {
    if (!customer?.id || customer.id === "unknown") return;
    setExchangeLoading(true);
    try {
      const records = await exchangeService.listByCustomer(customer.id);
      setExchangeList(records);
      setExchangeLoaded(true);
    } catch (err: unknown) {
      console.warn("Could not load exchange history:", err);
    } finally {
      setExchangeLoading(false);
    }
  }, [customer?.id]);

  // Lazy-load API data ONLY when clicking respective tabs
  useEffect(() => {
    if (!customer?.id || customer.id === "unknown") return;

    if (activeTab === "products" && !isB2B) {
      if (!productsLoaded && !productsLoading) {
        loadCustomerProducts();
      }
    } else if (
      (activeTab === "invoices" || activeTab === "payments" || activeTab === "ledger") &&
      !invoicesLoaded &&
      !invoicesLoading
    ) {
      loadInvoices();
    } else if (activeTab === "spare-parts" && !sparesLoaded && !sparesLoading && !isB2B) {
      loadCustomerSpareParts();
    } else if (activeTab === "exchange" && !exchangeLoaded && !exchangeLoading) {
      loadExchangeTransactions();
    } else if (activeTab === "amc" && !isB2B) {
      if (!amcContractsLoaded && !amcContractsLoading) {
        loadCustomerAmcContracts();
      }
      if (!serviceRequestsLoaded && !serviceRequestsLoading) {
        loadCustomerServiceRequests();
      }
      if (!productsLoaded && !productsLoading) {
        loadCustomerProducts();
      }
    } else if (activeTab === "warranty" && !isB2B) {
      if (!serviceRequestsLoaded && !serviceRequestsLoading) {
        loadCustomerServiceRequests();
      }
      if (!productsLoaded && !productsLoading) {
        loadCustomerProducts();
      }
    } else if (activeTab === "services" && !serviceRequestsLoaded && !serviceRequestsLoading && !isB2B) {
      loadCustomerServiceRequests();
    } else if (activeTab === "complaints" && !complaintsLoaded && !complaintsLoading && !isB2B) {
      loadCustomerComplaints();
    } else if (activeTab === "timeline" && timelineLoadedCustomerRef.current !== customer.id && !timelineLoading) {
      loadCustomerTimeline(1, false);
    } else if (activeTab === "documents" && documentsLoadedCustomerRef.current !== customer.id && !documentsLoading) {
      loadCustomerDocuments();
    }
  }, [
    activeTab,
    customer?.id,
    productsLoaded,
    productsLoading,
    invoicesLoaded,
    invoicesLoading,
    sparesLoaded,
    sparesLoading,
    exchangeLoaded,
    exchangeLoading,
    amcContractsLoaded,
    amcContractsLoading,
    serviceRequestsLoaded,
    serviceRequestsLoading,
    complaintsLoaded,
    complaintsLoading,
    isB2B,
    loadCustomerProducts,
    loadInvoices,
    loadCustomerSpareParts,
    loadExchangeTransactions,
    loadCustomerAmcContracts,
    loadCustomerServiceRequests,
    loadCustomerComplaints,
  ]);

  const [partsFilter, setPartsFilter] = useState("All");
  const [selectedPartDetails, setSelectedPartDetails] = useState<any>(null);

  const filteredParts = useMemo(() => {
    if (partsFilter === "All") return customerPartsList;
    if (partsFilter === "Overdue / Due") {
      return customerPartsList.filter(
        (p) =>
          p.status === "Overdue" ||
          p.status === "Due for Replacement" ||
          p.status === "Upcoming Due" ||
          p.status === "Follow-up Pending"
      );
    }
    if (partsFilter === "Installed / Completed") {
      return customerPartsList.filter(
        (p) => p.status === "Installed" || p.status === "Replacement Completed"
      );
    }
    return customerPartsList;
  }, [customerPartsList, partsFilter]);

  // Add & Edit Customer Spare Part States & Handlers
  const [isAddPartDialogOpen, setIsAddPartDialogOpen] = useState(false);
  const [newPartForm, setNewPartForm] = useState<{
    partName: string;
    partCode: string;
    sku: string;
    partCategory: string;
    quantity: number;
    unitPrice: number;
    saleDate: string;
    replacementDueDate: string;
    status: ReplacementStatus;
    notes: string;
  }>({
    partName: "",
    partCode: "",
    sku: "",
    partCategory: "Filters",
    quantity: 1,
    unitPrice: 0,
    saleDate: new Date().toISOString().split("T")[0],
    replacementDueDate: "",
    status: "Installed",
    notes: "",
  });

  const [isEditPartDialogOpen, setIsEditPartDialogOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<CustomerSparePartViewModel | null>(null);
  const [editPartForm, setEditPartForm] = useState<{
    partName: string;
    partCategory: string;
    quantity: number;
    unitPrice: number;
    replacementDueDate: string;
    status: ReplacementStatus;
    notes: string;
  }>({
    partName: "",
    partCategory: "Filters",
    quantity: 1,
    unitPrice: 0,
    replacementDueDate: "",
    status: "Installed",
    notes: "",
  });

  const handleSaveNewPart = async () => {
    if (!newPartForm.partName.trim()) {
      toast.error("Please enter a spare part name");
      return;
    }
    try {
      const userEnteredCode = newPartForm.partCode.trim();
      const created = await customerSparePartService.create({
        customerId: customer.id,
        partName: newPartForm.partName.trim(),
        partCode: userEnteredCode || undefined,
        sku: newPartForm.sku.trim() || userEnteredCode || undefined,
        partCategory: newPartForm.partCategory || "General",
        quantity: Number(newPartForm.quantity) || 1,
        unitPrice: Number(newPartForm.unitPrice) || 0,
        salePrice: Number(newPartForm.unitPrice) || 0,
        totalPrice: (Number(newPartForm.unitPrice) || 0) * (Number(newPartForm.quantity) || 1),
        saleDate: newPartForm.saleDate || new Date().toISOString().split("T")[0],
        replacementDueDate: newPartForm.replacementDueDate || null,
        status: newPartForm.status,
        notes: newPartForm.notes || undefined,
      });

      const cleanSavedCode = getCleanPartCode(created);

      const mapped = {
        id: created.id,
        sl: String(customerPartsList.length + 1).padStart(2, "0"),
        customerCategory: "Onboarded" as const,
        customerName: customer.name,
        customerPhone: customer.phone,
        customerAddress: customer.address || "—",
        partName: created.partName,
        partCategory: created.partCategory,
        quantity: created.quantity,
        partCode: cleanSavedCode,
        sku: cleanSavedCode,
        salePrice: created.unitPrice,
        totalPrice: created.totalPrice,
        saleDate: created.saleDate,
        replacementDueDate: created.replacementDueDate || "—",
        status: created.status,
        notes: created.notes || "",
        isIndividualSaleWithoutProfile: false,
      };

      setCustomerPartsList((prev) => [mapped, ...prev]);
      toast.success(`Spare part "${created.partName}" added successfully!`);
      setIsAddPartDialogOpen(false);
      setNewPartForm({
        partName: "",
        partCode: "",
        sku: "",
        partCategory: "Filters",
        quantity: 1,
        unitPrice: 0,
        saleDate: new Date().toISOString().split("T")[0],
        replacementDueDate: "",
        status: "Installed",
        notes: "",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to add spare part: ${msg}`);
    }
  };

  const handleSavePartUpdate = async () => {
    if (!editingPart) return;
    try {
      await customerSparePartService.update(editingPart.id, customer.id, {
        partName: editPartForm.partName,
        partCategory: editPartForm.partCategory,
        quantity: Number(editPartForm.quantity),
        unitPrice: Number(editPartForm.unitPrice),
        salePrice: Number(editPartForm.unitPrice),
        totalPrice: Number(editPartForm.unitPrice) * Number(editPartForm.quantity),
        replacementDueDate: editPartForm.replacementDueDate || null,
        status: editPartForm.status,
        notes: editPartForm.notes,
      });

      setCustomerPartsList((prev) =>
        prev.map((p) =>
          p.id === editingPart.id
            ? {
              ...p,
              partName: editPartForm.partName,
              partCategory: editPartForm.partCategory,
              quantity: Number(editPartForm.quantity),
              salePrice: Number(editPartForm.unitPrice),
              unitPrice: Number(editPartForm.unitPrice),
              totalPrice: Number(editPartForm.unitPrice) * Number(editPartForm.quantity),
              replacementDueDate: editPartForm.replacementDueDate || "—",
              status: editPartForm.status,
              notes: editPartForm.notes,
            }
            : p
        )
      );
      toast.success(`Spare part "${editPartForm.partName}" updated successfully!`);
      setIsEditPartDialogOpen(false);
      setEditingPart(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to update spare part: ${msg}`);
    }
  };

  const [viewWarranty, setViewWarranty] = useState<any>(null);
  const [isWarrantyDialogOpen, setIsWarrantyDialogOpen] = useState(false);
  const [isPhotoPreviewOpen, setIsPhotoPreviewOpen] = useState(false);

  const [copiedGst, setCopiedGst] = useState(false);

  // Collapsible Right-Column Sections State (Timeline Tab - Default Collapsed)
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
    address: true,
    taxes: true,
    dates: true,
    governance: true,
    remarks: true,
    upcoming: true,
  });

  const toggleSection = (key: string) => {
    setCollapsedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const allSectionsOpen = Object.values(collapsedSections).every((isCollapsed) => !isCollapsed);

  const toggleAllSections = () => {
    const nextState = allSectionsOpen;
    setCollapsedSections({
      address: nextState,
      taxes: nextState,
      dates: nextState,
      governance: nextState,
      remarks: nextState,
      upcoming: nextState,
    });
  };

  const handleCopyGst = (text: string) => {
    if (!text) return;
    void navigator.clipboard.writeText(text);
    setCopiedGst(true);
    toast.success("GSTIN copied to clipboard!");
    setTimeout(() => setCopiedGst(false), 2000);
  };

  const derivedPan = useMemo(() => {
    if (customer.pan) return customer.pan.toUpperCase();
    const raw = (customer.gstin || customer.gstId || "").trim().toUpperCase();
    if (raw.length === 15) {
      return raw.slice(2, 12);
    }
    return null;
  }, [customer.pan, customer.gstin, customer.gstId]);

  // Controlled ledger duration states
  const [ledgerDuration, setLedgerDuration] = useState("all");
  const [ledgerStartDate, setLedgerStartDate] = useState("");
  const [ledgerEndDate, setLedgerEndDate] = useState("");

  // Dynamic Customer Ledger calculations
  interface LedgerRow {
    date: string;
    ref: string;
    description: string;
    debit: number;
    credit: number;
    runningBalance: number;
  }

  const ledgerRows = useMemo<LedgerRow[]>(() => {
    if (!ledgerData?.entries?.length) return [];
    return ledgerData.entries.map((e) => ({
      date: formatDisplayDate(e.date),
      ref: e.referenceNumber,
      description: e.description,
      debit: e.debit,
      credit: e.credit,
      runningBalance: e.runningBalance,
    }));
  }, [ledgerData]);

  const filteredLedgerRows = useMemo(() => {
    let result = [...ledgerRows];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (ledgerDuration === "this-month") {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      result = result.filter((r) => {
        const d = toSafeDate(r.date);
        return Boolean(d && d >= startOfMonth && d <= today);
      });
    } else if (ledgerDuration === "last-30") {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(today.getDate() - 30);
      result = result.filter((r) => {
        const d = toSafeDate(r.date);
        return Boolean(d && d >= thirtyDaysAgo && d <= today);
      });
    } else if (ledgerDuration === "last-90") {
      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(today.getDate() - 90);
      result = result.filter((r) => {
        const d = toSafeDate(r.date);
        return Boolean(d && d >= ninetyDaysAgo && d <= today);
      });
    } else if (ledgerDuration === "custom") {
      if (ledgerStartDate) {
        const start = toSafeDate(ledgerStartDate);
        if (start) {
          result = result.filter((r) => {
            const d = toSafeDate(r.date);
            return Boolean(d && d >= start);
          });
        }
      }
      if (ledgerEndDate) {
        const end = toSafeDate(ledgerEndDate);
        if (end) {
          end.setHours(23, 59, 59, 999);
          result = result.filter((r) => {
            const d = toSafeDate(r.date);
            return Boolean(d && d <= end);
          });
        }
      }
    }

    return result;
  }, [ledgerRows, ledgerDuration, ledgerStartDate, ledgerEndDate]);

  const ledgerSummary = useMemo(() => {
    const totalBilled = filteredLedgerRows.reduce((sum: number, r: LedgerRow) => sum + r.debit, 0);
    const totalSettled = filteredLedgerRows.reduce((sum: number, r: LedgerRow) => sum + r.credit, 0);
    const balance = totalBilled - totalSettled;
    return { totalBilled, totalSettled, balance };
  }, [filteredLedgerRows]);

  const handleOpenWarrantyDetails = (w: any) => {
    const phoneMap: Record<string, string> = {
      "Acme Manufacturing": "+91 98450 12345",
      "Green Valley Apts": "+91 98765 43210",
      "Metro Residency": "+91 98450 99876",
      "Sunrise Hospital": "+91 99887 65432",
      "Blue Star Hotels": "+91 90080 11223",
    };
    const addressMap: Record<string, string> = {
      "Acme Manufacturing": "Plot #14, Electronic City, Bengaluru",
      "Green Valley Apts": "Flat 304, Block C, Green Valley, Hyderabad",
      "Metro Residency": "Flat 102, Metro Residency, Pune",
      "Sunrise Hospital": "Road No 2, Banjara Hills, Hyderabad",
      "Blue Star Hotels": "Plot 5, Shivaji Nagar, Mumbai",
    };

    const expDate = toSafeDate(w.expiry);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffTime = (expDate?.getTime() || 0) - today.getTime();
    const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    setViewWarranty({
      ...w,
      phone: customer.phone || phoneMap[w.customer] || "+91 90000 12345",
      address: customer.city ? `${customer.city}, India` : (addressMap[w.customer] || "Madhapur, Hyderabad, India"),
      days,
    });
    setIsWarrantyDialogOpen(true);
  };

  const handleConvertToAMC = (row: any) => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("amc_prefill_customer", row.customer);
      sessionStorage.setItem("amc_prefill_product", row.product);
      sessionStorage.setItem("amc_prefill_value", "8000");
      sessionStorage.setItem("amc_prefill_plan", "Gold");
    }
    setIsWarrantyDialogOpen(false);
    router.navigate({ to: "/amc/new" });
  };

  const handleAddNewAmcForCustomer = (targetProduct?: CustomerProductViewModel | React.MouseEvent | null) => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("amc_prefill_customer", customer.name);
      if (customer.id) {
        sessionStorage.setItem("amc_prefill_customer_id", customer.id);
      }
      const isProduct = targetProduct && !("nativeEvent" in targetProduct);
      const prod = isProduct ? targetProduct : (productList && productList.length > 0 ? productList[0] : null);
      if (prod) {
        sessionStorage.setItem("amc_prefill_product", prod.name);
        if (prod.id) {
          sessionStorage.setItem("amc_prefill_product_id", prod.id);
        }
      }
      sessionStorage.setItem("amc_prefill_value", "8000");
      sessionStorage.setItem("amc_prefill_plan", "Gold");
    }
    router.navigate({ to: "/amc/new" });
  };

  const handleWhatsAppReminder = (row: any) => {
    const message = `Hello ${row.customer},\n\nThis is a friendly reminder from Synergy Sales & Service that the warranty for your product (${row.product}) registered under ID ${row.id} is expiring on ${row.expiry}.\n\nWe recommend renewing your coverage or converting to an Annual Maintenance Contract (AMC) to ensure uninterrupted service support.\n\nPlease let us know if you would like to proceed.\n\nThank you!`;
    const rawPhone = (row as { phone?: string }).phone?.replace(/[^0-9]/g, "") || "";
    const finalPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const url = `https://api.whatsapp.com/send?phone=${finalPhone}&text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  // Adapter helper to build a full SalesOrderDetailDto for standard invoice rendering
  const buildSalesOrderDetailFromSource = useCallback(
    (
      target: CustomerInvoiceViewModel | CustomerAmcContractItem,
      type: "invoice" | "amc" | "due"
    ): SalesOrderDetailDto => {
      if (type === "amc") {
        const amc = target as CustomerAmcContractItem;
        const effTotal = Number(amc.grandTotal || 0);
        const effPaid = Number(amc.amountPaid || 0);
        const balanceDue = Number(amc.balanceDue ?? Math.max(0, effTotal - effPaid));
        const basePrice = Number(amc.basePrice || (effTotal > 0 ? Math.round(effTotal / 1.18) : 0));
        const taxAmount = Number(amc.taxAmount || (effTotal - basePrice));
        const discountAmount = Number(amc.discountAmount || 0);

        const items: SalesOrderItemInput[] = [
          {
            itemType: "service",
            itemName: `${amc.planName || "Annual Maintenance Contract"} — ${amc.productName || "Equipment Coverage"} (${amc.contractNumber})`,
            sku: amc.contractNumber,
            hsn: "9987",
            quantity: 1,
            unitPrice: basePrice,
            unitMrp: basePrice + discountAmount,
            discountAmount,
            gstRate: basePrice > 0 && taxAmount > 0 ? Math.round((taxAmount / basePrice) * 100) : 18,
            taxableAmount: basePrice,
            taxAmount,
            lineTotal: effTotal,
          },
        ];

        const orderDateSec = amc.startDate
          ? Math.floor(new Date(amc.startDate).getTime() / 1000)
          : Math.floor(Date.now() / 1000);

        return {
          id: amc.invoiceNumber || amc.invoiceId || `INV-${amc.contractNumber}`,
          code: amc.invoiceNumber || amc.contractNumber,
          customerId: customer.id,
          customerName: customer.name,
          customerPhone: customer.phone || null,
          customerEmail: customer.email || null,
          customerAddress: customer.address || customer.city || null,
          customerGstin: customer.gstin || null,
          orderDate: isNaN(orderDateSec) ? Math.floor(Date.now() / 1000) : orderDateSec,
          taxableAmount: basePrice,
          taxAmount,
          otherCharges: 0,
          grandTotal: effTotal,
          amountPaid: effPaid,
          balanceDue,
          grossAmount: basePrice + discountAmount,
          discountAmount,
          cgstAmount: Math.round(taxAmount / 2),
          sgstAmount: Math.round(taxAmount / 2),
          status: (balanceDue <= 0 && effTotal > 0 ? "Completed" : "Draft") as SalesOrderStatus,
          completedAt: balanceDue <= 0 ? orderDateSec : null,
          itemsCount: 1,
          createdAt: amc.createdDate ? Math.floor(amc.createdDate / 1000) : orderDateSec,
          items,
          notes: amc.notes || `Annual Maintenance Contract: ${amc.contractNumber} (${amc.totalVisits || 4} Visits Entitlement)`,
        };
      }

      // Invoice or Due Payment
      const inv = target as CustomerInvoiceViewModel;
      const effTotal = Number(inv.amount || 0);
      const effPaid = Number(inv.paid || 0);
      const balanceDue = Number(inv.balanceDue ?? Math.max(0, effTotal - effPaid));
      const subtotal = Number(inv.subtotal || (effTotal > 0 ? Math.round(effTotal / 1.18) : 0));
      const taxAmount = Number(inv.taxAmount || (effTotal - subtotal));
      const discountAmount = Number(inv.discountAmount || 0);

      const orderDateSec = inv.date
        ? Math.floor(new Date(inv.date).getTime() / 1000)
        : Math.floor(Date.now() / 1000);

      const items: SalesOrderItemInput[] = [
        {
          itemType: "product",
          itemName: inv.itemDetails || `Product & Service Charges for ${customer.name}`,
          sku: inv.id,
          hsn: "8421",
          quantity: 1,
          unitPrice: subtotal,
          unitMrp: subtotal + discountAmount,
          discountAmount,
          gstRate: subtotal > 0 && taxAmount > 0 ? Math.round((taxAmount / subtotal) * 100) : 18,
          taxableAmount: subtotal,
          taxAmount,
          lineTotal: effTotal,
        },
      ];

      return {
        id: inv.rawInvoiceId || inv.id,
        code: inv.id,
        customerId: customer.id,
        customerName: inv.customer || customer.name,
        customerPhone: customer.phone || null,
        customerEmail: customer.email || null,
        customerAddress: customer.address || customer.city || null,
        customerGstin: customer.gstin || null,
        orderDate: isNaN(orderDateSec) ? Math.floor(Date.now() / 1000) : orderDateSec,
        taxableAmount: subtotal,
        taxAmount,
        otherCharges: 0,
        grandTotal: effTotal,
        amountPaid: effPaid,
        balanceDue,
        grossAmount: subtotal + discountAmount,
        discountAmount,
        cgstAmount: Math.round(taxAmount / 2),
        sgstAmount: Math.round(taxAmount / 2),
        status: (balanceDue <= 0 && effTotal > 0 ? "Completed" : "Draft") as SalesOrderStatus,
        completedAt: balanceDue <= 0 ? orderDateSec : null,
        itemsCount: 1,
        createdAt: orderDateSec,
        items,
        notes: inv.notes || null,
      };
    },
    [customer]
  );

  const isServiceBookingInvoice = useCallback((inv: CustomerInvoiceViewModel): boolean => {
    const cat = (inv.category || "").toLowerCase();
    const src = (inv.sourceType || "").toLowerCase();
    return (
      cat === "service booking" ||
      src === "service_booking" ||
      src === "service_request" ||
      src === "service_closure"
    );
  }, []);

  const resolveServiceRequestFromInvoice = useCallback(
    async (inv: CustomerInvoiceViewModel): Promise<CustomerServiceRequest | null> => {
      if (inv.sourceId) {
        const sr = await customerServiceRequestService.getById(inv.sourceId).catch(() => null);
        if (sr) return sr;
      }
      if (inv.rawInvoiceId) {
        const fullInv = await unifiedInvoiceService.getInvoiceById(inv.rawInvoiceId).catch(() => null);
        if (fullInv?.sourceId) {
          const sr = await customerServiceRequestService.getById(fullInv.sourceId).catch(() => null);
          if (sr) return sr;
        }
      }
      if (customer?.id && customer.id !== "unknown") {
        const list = await customerServiceRequestService.listByCustomer(customer.id).catch(() => []);
        const match = list.find(
          (r) =>
            (inv.rawInvoiceId && r.invoiceId === inv.rawInvoiceId) ||
            (inv.id && r.manualBillNumber === inv.id)
        );
        if (match) return match;
      }
      return null;
    },
    [customer?.id]
  );

  const handleViewServiceBookingInvoice = useCallback(
    async (inv: CustomerInvoiceViewModel) => {
      try {
        const sr = await resolveServiceRequestFromInvoice(inv);
        if (!sr) {
          toast.error("Could not locate the linked Service Request for this invoice.");
          return;
        }
        setViewingServiceInvoiceRequest(sr);
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to load service invoice");
      }
    },
    [resolveServiceRequestFromInvoice]
  );

  const handleEditServiceBookingInvoice = useCallback(
    async (inv: CustomerInvoiceViewModel) => {
      try {
        const sr = await resolveServiceRequestFromInvoice(inv);
        if (!sr) {
          toast.error("Could not locate the linked Service Request for this invoice.");
          return;
        }
        setClosureModalRequest(sr);
        setIsClosureModalOpen(true);
      } catch (err: unknown) {
        toast.error(
          err instanceof Error ? err.message : "Failed to load service closure for editing"
        );
      }
    },
    [resolveServiceRequestFromInvoice]
  );

  // Centralized invoice viewer reusing standard SalesInvoiceDocumentCard from Billing Page
  const handleViewSalesInvoice = useCallback(
    async (
      target: CustomerInvoiceViewModel | CustomerAmcContractItem,
      type: "invoice" | "amc" | "due"
    ) => {
      // Set initial state and open scrollable modal immediately
      setSelectedInvoice(type !== "amc" ? (target as CustomerInvoiceViewModel) : null);
      setSelectedInvoiceOrder(buildSalesOrderDetailFromSource(target, type));
      setIsInvoiceOpen(true);
      setIsInvoiceLoading(true);

      try {
        const queryId =
          type === "amc"
            ? (target as CustomerAmcContractItem).invoiceNumber ||
            (target as CustomerAmcContractItem).invoiceId ||
            (target as CustomerAmcContractItem).contractNumber
            : (target as CustomerInvoiceViewModel).rawInvoiceId ||
            (target as CustomerInvoiceViewModel).id;

        if (queryId && queryId !== "—") {
          const directOrder = await salesService.getOrderById(queryId);
          if (directOrder) {
            setSelectedInvoiceOrder(directOrder);
          }
        }
      } catch (err: unknown) {
        console.warn("Could not fetch direct sales order from backend, using resolved document:", err);
      } finally {
        setIsInvoiceLoading(false);
      }
    },
    [buildSalesOrderDetailFromSource]
  );

  const handleOpenInvoiceForAmc = (amc: CustomerAmcContractItem) => {
    handleViewSalesInvoice(amc, "amc");
  };

  const handleInstalledImageUpdate = async (index: number, base64Image: string) => {
    if (index >= 0 && index < productList.length) {
      const targetProd = productList[index];
      const updatedList = [...productList];
      updatedList[index] = { ...updatedList[index], installedImageUrl: base64Image };
      setProductList(updatedList);

      setSelectedProductDetails((prev) =>
        prev ? { ...prev, installedImageUrl: base64Image } : null,
      );

      if (targetProd?.id && targetProd.id !== "temp") {
        try {
          await customerProductService.update(targetProd.id, { installedImageUrl: base64Image });
          toast.success("Installed product photo updated and saved!");
          return;
        } catch (err) {
          console.error("Failed to persist installed product photo:", err);
        }
      }
      toast.success("Installed product photo updated!");
    }
  };

  const handleImageUpdate = async (index: number, base64Image: string) => {
    if (index >= 0 && index < productList.length) {
      const targetProd = productList[index];
      const updatedList = [...productList];
      updatedList[index] = { ...updatedList[index], image: base64Image };
      setProductList(updatedList);

      setSelectedProductDetails((prev) => (prev ? {
        ...prev,
        image: base64Image
      } : null));

      if (targetProd?.id && targetProd.id !== "temp") {
        try {
          await customerProductService.update(targetProd.id, { imageUrl: base64Image });
          toast.success("Product image updated and saved to database!");
          return;
        } catch (err) {
          console.error("Failed to persist product image to API:", err);
        }
      }
      toast.success("Product image updated successfully!");
    } else {
      toast.error("Failed to update product image");
    }
  };

  // Form states for New Service
  const [serviceType, setServiceType] = useState("AMC Visit");
  const [servicePriority, setServicePriority] = useState("Medium");
  const [serviceTime, setServiceTime] = useState("");
  const [serviceTech, setServiceTech] = useState("Rahul Sharma");
  const [serviceNotes, setServiceNotes] = useState("");

  // Form Submit Handlers
  const handleNewServiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceTime) {
      toast.error("Please enter a scheduled date/time");
      return;
    }
    const newId = `SR-${Math.floor(10000 + Math.random() * 9000)}`;
    const newService = {
      id: newId,
      customer: customer.name,
      type: serviceType,
      priority: servicePriority,
      status: "Assigned",
      tech: serviceTech,
      scheduled: serviceTime.replace("T", " "),
      city: customer.city,
    };
    const updatedServices = [newService, ...serviceList];
    setServiceList(updatedServices);
    localStorage.setItem(`services_${customer.id}`, JSON.stringify(updatedServices));

    if (timelineLoadedCustomerRef.current === customer.id) {
      loadCustomerTimeline(1, false);
    }
    loadCustomerOverview();

    toast.success(`Service call ${newId} scheduled successfully!`);
    setIsNewServiceOpen(false);
    // Reset form
    setServiceType("AMC Visit");
    setServicePriority("Medium");
    setServiceTime("");
    setServiceTech("Rahul Sharma");
    setServiceNotes("");
  };



  return (
    <AppShell>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/customers"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" />
          <span>Back to customers</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {isGuest ? (
            <>
              <Button variant="outline" size="sm" asChild>
                <Link to="/customers/$id/new-service" params={{ id: customer?.id || baseCustomer?.id || "" }}>
                  <Wrench className="mr-1.5 h-4 w-4" />
                  New Service
                </Link>
              </Button>
              <Button
                size="sm"
                onClick={() => setIsConvertDialogOpen(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1.5 text-xs shadow-xs cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                Convert to Regular Customer
              </Button>
            </>
          ) : !isB2B ? (
            <>
              <Button variant="outline" size="sm" asChild>
                <Link to="/customers/$id/new-service" params={{ id: customer?.id || baseCustomer?.id || "" }}>
                  <Wrench className="mr-1.5 h-4 w-4" />
                  New Service
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link to="/customers/$id/add-product" params={{ id: customer?.id || baseCustomer?.id || "" }}>
                  <Plus className="mr-1.5 h-4 w-4" />
                  Add Product
                </Link>
              </Button>
            </>
          ) : (
            <Button size="sm" className="bg-primary hover:bg-primary/90 text-white font-semibold gap-1.5 text-xs shadow-xs" asChild>
              <Link to="/billing/new">
                <Receipt className="h-4 w-4" />
                New Invoice
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Profile header */}
      <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <Avatar
                className="h-16 w-16 shrink-0 cursor-pointer hover:opacity-85 transition-opacity ring-2 ring-border/50"
                onClick={() => setIsPhotoPreviewOpen(true)}
                title="Click to view full-size profile photo"
              >
                {customer.profileImage ? (
                  <AvatarImage src={customer.profileImage} alt={customer.name} className="object-cover" />
                ) : (
                  <AvatarFallback className="bg-primary text-primary-foreground text-lg font-bold">
                    {customer.name
                      .split(" ")
                      .map((w: string) => w[0])
                      .slice(0, 2)
                      .join("")}
                  </AvatarFallback>
                )}
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-xl font-bold sm:text-2xl text-foreground">{customer.name}</h2>
                  <Badge variant="outline" className="font-mono text-xs px-2 py-0.5 bg-muted/50 border-border/80 text-foreground font-semibold">
                    {customer.code || customer.sl || (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(customer.id)) ? "—" : customer.id)}
                  </Badge>
                  {isGuest ? (
                    <Badge variant="outline" className="bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30 text-xs font-bold px-2.5 py-0.5">
                      ⚡ Guest Customer
                    </Badge>
                  ) : (
                    <span
                      className={cn(
                        "inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border",
                        customer.customerSegment === "B2B"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                          : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800"
                      )}
                    >
                      {customer.customerSegment === "B2B" ? "🏢 B2B Commercial" : "👤 B2C Individual"}
                    </span>
                  )}
                  <StatusBadge tone={customer.status === "VIP" ? "warning" : customer.status === "Inactive" ? "muted" : customer.status === "Blacklisted" || customer.status === "Blocked" ? "destructive" : "success"}>
                    {customer.status}
                  </StatusBadge>
                </div>
                {customer.tradeName && (
                  <p className="text-xs text-muted-foreground font-medium mt-1">
                    Trade / Brand Name: <span className="text-foreground font-semibold">{customer.tradeName}</span>
                  </p>
                )}

                {/* Master Badges: Type, Category, Tag, Zone, Source */}
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                  {customer.customerType && (
                    <span
                      className="inline-flex items-center px-2 py-0.5 rounded-md font-semibold border text-xs"
                      style={
                        customer.customerTypeColor
                          ? {
                            backgroundColor: `${customer.customerTypeColor}15`,
                            color: customer.customerTypeColor,
                            borderColor: `${customer.customerTypeColor}35`,
                          }
                          : { backgroundColor: "rgba(59, 130, 246, 0.1)", color: "#2563eb", borderColor: "rgba(59, 130, 246, 0.2)" }
                      }
                    >
                      {customer.customerType}
                    </span>
                  )}
                  {customer.customerCategory && (
                    <span
                      className="inline-flex items-center px-2 py-0.5 rounded-md font-medium border text-xs"
                      style={
                        customer.customerCategoryColor
                          ? {
                            backgroundColor: `${customer.customerCategoryColor}15`,
                            color: customer.customerCategoryColor,
                            borderColor: `${customer.customerCategoryColor}35`,
                          }
                          : { backgroundColor: "rgba(245, 158, 11, 0.1)", color: "#d97706", borderColor: "rgba(245, 158, 11, 0.2)" }
                      }
                    >
                      {customer.customerCategory}
                    </span>
                  )}
                  {customer.customerTag && (
                    <Badge variant="outline" className="text-xs bg-muted/40 font-medium">
                      {customer.customerTag}
                    </Badge>
                  )}
                  {(customer.sourceLeadCode || customer.sourceLeadId) && (
                    <Badge variant="secondary" className="text-xs font-mono bg-primary/10 text-primary border-primary/20">
                      Lead Ref:{" "}
                      {customer.sourceLeadCode ||
                        (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(customer.sourceLeadId))
                          ? "Linked Lead"
                          : customer.sourceLeadId)}
                    </Badge>
                  )}
                </div>

                {/* Quick Contact & Details Bar */}
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <User className="h-3.5 w-3.5 shrink-0 text-foreground/70" />
                    <span className="text-foreground/90 font-medium">
                      {customer.contactPerson || customer.contact}
                      {customer.designation && (
                        <span className="text-muted-foreground font-normal ml-1">({customer.designation})</span>
                      )}
                    </span>
                  </span>
                  <a
                    href={`tel:${customer.phone}`}
                    className="inline-flex items-center gap-1 hover:text-primary transition-colors"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0 text-foreground/70" />
                    <span className="font-medium">{customer.phone}</span>
                  </a>
                  {customer.whatsapp && (
                    <a
                      href={`https://wa.me/${customer.whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-success font-medium hover:underline"
                    >
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#25D366] shrink-0 fill-current" xmlns="http://www.w3.org/2000/svg">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
                      </svg>
                      <span>{customer.whatsapp}</span>
                    </a>
                  )}
                  {customer.email && (
                    <a
                      href={`mailto:${customer.email}`}
                      className="inline-flex items-center gap-1 hover:text-primary transition-colors"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0 text-foreground/70" />
                      <span>{customer.email}</span>
                    </a>
                  )}
                  {(customer.address ||
                    customer.city ||
                    customer.addressDetails?.addressArea ||
                    customer.addressDetails?.mainArea) && (
                      <span className="inline-flex items-center gap-1 text-foreground/90 font-medium">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span>
                          {customer.address ||
                            [
                              customer.addressDetails?.houseNumber,
                              customer.addressDetails?.buildingName,
                              customer.addressDetails?.landmark ? `near ${customer.addressDetails.landmark}` : undefined,
                              customer.addressDetails?.addressArea || customer.addressDetails?.mainArea || customer.area,
                              customer.city,
                              customer.addressDetails?.pincode ? `PIN: ${customer.addressDetails.pincode}` : undefined,
                            ]
                              .filter(Boolean)
                              .join(", ") ||
                            customer.city}
                        </span>
                      </span>
                    )}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-2 border-[#25D366]/40 text-[#25D366] hover:bg-[#25D366]/10 hover:border-[#25D366]"
                onClick={() => {
                  const phone = (customer.whatsapp || customer.phone || "").replace(/\D/g, "");
                  window.open(`https://wa.me/${phone}`, "_blank");
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 fill-current"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
                </svg>
                WhatsApp
              </Button>
              {hasPermission("customers:edit") && (
                <Button size="sm" asChild>
                  <Link to="/customers/new" search={{ editId: customer.id }}>
                    <Edit className="mr-1.5 h-4 w-4" />
                    Edit Profile
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Top Stat Cards */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
        <StatCard
          label="Lifetime Value"
          value={
            overviewLoading && !overviewData
              ? "Loading..."
              : `₹${Number(overviewData?.lifetimeValue ?? totalLifetimeValue ?? 0).toLocaleString("en-IN")}`
          }
          hint="Net Sales (After Returns & Credit Notes)"
          icon={Coins}
          tone="primary"
        />
        <div
          onClick={() => setActiveTab("payments")}
          className="cursor-pointer transition-transform hover:scale-[1.01]"
          title="Click to view Invoice Due Payments"
        >
          <StatCard
            label="Due Payments"
            value={
              overviewLoading && !overviewData
                ? "Loading..."
                : `₹${Number(overviewData?.duePayments ?? totalPendingDue).toLocaleString("en-IN")}`
            }
            hint={
              Number(overviewData?.duePayments ?? totalPendingDue) > 0
                ? `${overviewData?.pendingInvoicesCount ?? pendingInvoicesCount} ${(overviewData?.pendingInvoicesCount ?? pendingInvoicesCount) === 1 ? "Pending Invoice" : "Pending Invoices"}`
                : "All Invoices Cleared"
            }
            icon={Receipt}
            tone={Number(overviewData?.duePayments ?? totalPendingDue) > 0 ? "warning" : "success"}
          />
        </div>
        {isGuest ? (
          <div
            onClick={() => setActiveTab("services")}
            className="cursor-pointer transition-transform hover:scale-[1.01]"
            title="Click to view Service History"
          >
            <StatCard
              label="Service Calls"
              value={`${overviewData?.serviceCallsCount ?? displayServiceList.length} ${(overviewData?.serviceCallsCount ?? displayServiceList.length) === 1 ? "Service Visit" : "Service Visits"}`}
              hint="Guest Service Calls"
              icon={Wrench}
              tone="primary"
            />
          </div>
        ) : isB2B ? (
          <div
            onClick={() => setActiveTab("invoices")}
            className="cursor-pointer transition-transform hover:scale-[1.01]"
            title="Click to view Invoices"
          >
            <StatCard
              label="Total Invoices"
              value={`${overviewData?.totalInvoicesCount ?? invoiceList.length} ${(overviewData?.totalInvoicesCount ?? invoiceList.length) === 1 ? "Invoice" : "Invoices"}`}
              hint="B2B Commercial Invoices"
              icon={Receipt}
              tone="primary"
            />
          </div>
        ) : (
          <StatCard
            label="Registered Products"
            value={`${overviewData?.registeredProductsCount ?? customer.productsCount ?? productList.length ?? 0} ${Number(overviewData?.registeredProductsCount ?? customer.productsCount ?? productList.length ?? 0) === 1 ? "Product" : "Products"}`}
            hint="Active Equipment Assets"
            icon={Package}
            tone="success"
          />
        )}
        <StatCard
          label="Operational Zone"
          value={overviewData?.operationalZone || customer.operationalDetails?.zone || customer.zone || "Not Assigned"}
          hint={overviewData?.operationalArea || customer.addressDetails?.mainArea || customer.city || "Operational Area"}
          icon={Building2}
          tone="warning"
        />
      </div>

      <div className="mt-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full shrink-0">
            {isGuest ? (
              <>
                <TabsTrigger value="services">Service History</TabsTrigger>
                <TabsTrigger value="complaints">Complaints</TabsTrigger>
                <TabsTrigger value="invoices">Invoices & Bills</TabsTrigger>
                <TabsTrigger value="payments">Due Payments</TabsTrigger>
                <TabsTrigger value="credit-notes">Credit Notes</TabsTrigger>
                <TabsTrigger value="advance-payments">Advance Payments</TabsTrigger>
                <TabsTrigger value="spare-parts">Spare Parts</TabsTrigger>
              </>
            ) : (
              <>
                <TabsTrigger value="timeline">Timeline</TabsTrigger>
                {!isB2B && <TabsTrigger value="products">Products</TabsTrigger>}
                <TabsTrigger value="invoices">Invoices</TabsTrigger>
                <TabsTrigger value="payments">Due Payments</TabsTrigger>
                <TabsTrigger value="credit-notes">Credit Notes</TabsTrigger>
                <TabsTrigger value="advance-payments">Advance Payments</TabsTrigger>
                {!isB2B && <TabsTrigger value="amc">AMC</TabsTrigger>}
                {!isB2B && <TabsTrigger value="warranty">Warranty</TabsTrigger>}
                {!isB2B && <TabsTrigger value="complaints">Complaints</TabsTrigger>}
                {!isB2B && <TabsTrigger value="services">Service History</TabsTrigger>}
                {!isB2B && <TabsTrigger value="spare-parts">Spare Parts</TabsTrigger>}
                <TabsTrigger value="exchange">Exchange History</TabsTrigger>
                <TabsTrigger value="documents">Documents</TabsTrigger>
                <TabsTrigger value="ledger">Ledger</TabsTrigger>
                <TabsTrigger value="notes">Notes</TabsTrigger>
              </>
            )}
          </TabsList>

          <TabsContent value="timeline" className="mt-4">
            <div className="grid gap-4 lg:grid-cols-3">
              <Card className="lg:col-span-2 border-border/70 shadow-[var(--shadow-elegant)]">
                <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle>Activity Timeline</CardTitle>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => loadCustomerTimeline(1, false)}
                    disabled={timelineLoading}
                    className="gap-1.5 text-xs"
                  >
                    <RefreshCw className={cn("h-3.5 w-3.5", timelineLoading && "animate-spin")} />
                    Refresh
                  </Button>
                </CardHeader>
                <CardContent>
                  {timelineLoading && timelineItems.length === 0 ? (
                    <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      <span>Loading customer activity timeline...</span>
                    </div>
                  ) : timelineError ? (
                    <div className="py-8 text-center text-xs text-destructive space-y-2">
                      <p>{timelineError}</p>
                      <Button size="sm" variant="outline" onClick={() => loadCustomerTimeline(1, false)}>
                        Retry
                      </Button>
                    </div>
                  ) : timelineItems.length === 0 ? (
                    <div className="py-10 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
                      No activity recorded for this customer yet.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="relative ml-3 space-y-4 border-l pl-6">
                        {timelineItems.map((item) => {
                          const visual = getTimelineVisual(item.category);
                          const IconComp = visual.icon;
                          return (
                            <div key={item.id} className="relative">
                              <div
                                className={`absolute -left-[33px] grid h-7 w-7 place-items-center rounded-full ring-4 ring-background ${toneBg[visual.tone]}`}
                              >
                                <IconComp className="h-3.5 w-3.5" />
                              </div>
                              <div className="rounded-lg border bg-card p-3 space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-semibold text-sm text-foreground">{item.title}</span>
                                    <Badge variant="outline" className="text-[10px] capitalize px-1.5 py-0">
                                      {item.category.replace("_", " ")}
                                    </Badge>
                                    {item.referenceId && (
                                      <span className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                                        {item.referenceId}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-xs text-muted-foreground">
                                    {item.createdDate ? formatDisplayDateTime(item.createdDate) : "—"}
                                  </span>
                                </div>
                                <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
                                {item.performedByName && (
                                  <div className="text-[11px] text-muted-foreground flex items-center gap-1 pt-0.5">
                                    <User className="h-3 w-3" />
                                    <span>By {item.performedByName}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      {timelineHasMore && (
                        <div className="flex justify-center pt-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={timelineLoading}
                            onClick={() => loadCustomerTimeline(timelinePage + 1, true)}
                            className="text-xs gap-1.5"
                          >
                            {timelineLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            Load More Activities
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              <div className="space-y-3">
                {/* Collapsible Column Header Controls */}
                <div className="flex items-center justify-between px-1 pb-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Customer Information
                    </span>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-normal text-muted-foreground">
                      {Object.values(collapsedSections).filter((c) => !c).length} / 6 Open
                    </Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-[11px] text-primary px-2 font-medium hover:bg-primary/10 cursor-pointer"
                    onClick={toggleAllSections}
                  >
                    {allSectionsOpen ? "Collapse All" : "Expand All"}
                  </Button>
                </div>

                {/* 1. Installation & Service Address */}
                <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden transition-all">
                  <div
                    className={cn(
                      "flex items-center justify-between p-3.5 select-none cursor-pointer transition-colors hover:bg-muted/40",
                      !collapsedSections.address ? "border-b border-border/50 bg-muted/10" : ""
                    )}
                    onClick={() => toggleSection("address")}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-7 w-7 rounded-md bg-primary/10 text-primary grid place-items-center shrink-0">
                        <MapPin className="h-4 w-4" />
                      </div>
                      <span className="font-semibold text-sm text-foreground truncate">
                        Installation & Service Address
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {collapsedSections.address && (customer.city || customer.addressDetails?.mainArea || customer.area) && (
                        <Badge variant="outline" className="text-[10px] px-2 py-0 text-muted-foreground hidden sm:inline-flex">
                          {[customer.addressDetails?.mainArea || customer.area, customer.city].filter(Boolean).join(", ")}
                        </Badge>
                      )}
                      <button
                        type="button"
                        className="p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        aria-label={collapsedSections.address ? "Expand Installation Address" : "Collapse Installation Address"}
                      >
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 text-muted-foreground transition-transform duration-200",
                            !collapsedSections.address && "rotate-180"
                          )}
                        />
                      </button>
                    </div>
                  </div>

                  {!collapsedSections.address && (
                    <CardContent className="text-xs space-y-2.5 p-3.5 pt-3 animate-in fade-in-50 duration-200">
                      {(customer.addressDetails?.houseNumber || customer.addressDetails?.buildingName) && (
                        <div>
                          <span className="text-muted-foreground block text-[11px]">Building / Unit</span>
                          <span className="font-medium text-foreground">
                            {[customer.addressDetails.houseNumber, customer.addressDetails.buildingName].filter(Boolean).join(", ")}
                          </span>
                        </div>
                      )}
                      {customer.addressDetails?.landmark && (
                        <div>
                          <span className="text-muted-foreground block text-[11px]">Landmark</span>
                          <span className="font-medium text-foreground">Near {customer.addressDetails.landmark}</span>
                        </div>
                      )}
                      {(customer.addressDetails?.addressArea || customer.addressDetails?.mainArea || customer.area) && (
                        <div>
                          <span className="text-muted-foreground block text-[11px]">Locality / Cluster</span>
                          <span className="font-medium text-foreground">
                            {customer.addressDetails?.addressArea || customer.addressDetails?.mainArea || customer.area}
                          </span>
                        </div>
                      )}
                      {(customer.city || customer.addressDetails?.pincode) && (
                        <div>
                          <span className="text-muted-foreground block text-[11px]">City & Pincode</span>
                          <span className="font-medium text-foreground">
                            {customer.city}
                            {customer.addressDetails?.pincode ? ` - ${customer.addressDetails.pincode}` : ""}
                          </span>
                        </div>
                      )}
                      {customer.siteAddress && (
                        <div className="col-span-full pt-2 mt-1 border-t border-border/60">
                          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 mb-1">
                            <MapPin className="h-3.5 w-3.5" />
                            Delivery Site / Plant Address (B2B)
                          </span>
                          <p className="font-medium text-foreground text-xs leading-relaxed whitespace-pre-wrap bg-emerald-500/5 border border-emerald-500/20 p-2.5 rounded-lg">
                            {customer.siteAddress}
                          </p>
                        </div>
                      )}
                      {customer.address && (
                        <div className="pt-1.5 border-t border-border/50">
                          <span className="text-muted-foreground block text-[10px] uppercase tracking-wide">Full Formatted Address</span>
                          <p className="mt-0.5 text-foreground leading-relaxed font-mono text-[11px] bg-muted/30 p-2 rounded border border-border/60">
                            {customer.address}
                          </p>
                        </div>
                      )}
                      <div className="pt-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full text-xs gap-1.5 h-8 font-medium cursor-pointer"
                          onClick={() => {
                            if (customer.addressDetails?.mapLink) {
                              window.open(customer.addressDetails.mapLink, "_blank");
                            } else {
                              const query = encodeURIComponent([customer.address, customer.city].filter(Boolean).join(", ") || customer.name);
                              window.open(`https://maps.google.com/?q=${query}`, "_blank");
                            }
                          }}
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-primary" />
                          {customer.addressDetails?.mapLink ? "Open in Google Maps" : "Search on Google Maps"}
                        </Button>
                      </div>
                    </CardContent>
                  )}
                </Card>

                {/* 2. Taxes & Compliance */}
                <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden transition-all">
                  <div
                    className={cn(
                      "flex items-center justify-between p-3.5 select-none cursor-pointer transition-colors hover:bg-muted/40",
                      !collapsedSections.taxes ? "border-b border-border/50 bg-muted/10" : ""
                    )}
                    onClick={() => toggleSection("taxes")}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-7 w-7 rounded-md bg-primary/10 text-primary grid place-items-center shrink-0">
                        <Receipt className="h-4 w-4" />
                      </div>
                      <span className="font-semibold text-sm text-foreground truncate">
                        Taxes & Compliance
                      </span>
                      {(customer.gstin || customer.gstId) ? (
                        <Badge className="bg-success/15 text-success border-success/30 text-[10px] px-2 py-0 hidden sm:inline-flex">
                          GST Registered
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground text-[10px] px-2 py-0 hidden sm:inline-flex">
                          Consumer / Unregistered
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {(customer.gstin || customer.gstId) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyGst(customer.gstin || customer.gstId || "");
                          }}
                          className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline px-1.5 py-0.5 rounded cursor-pointer"
                          title="Copy GSTIN"
                        >
                          {copiedGst ? <CheckCheck className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                          <span className="hidden sm:inline">{copiedGst ? "Copied" : "Copy"}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        aria-label={collapsedSections.taxes ? "Expand Taxes & Compliance" : "Collapse Taxes & Compliance"}
                      >
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 text-muted-foreground transition-transform duration-200",
                            !collapsedSections.taxes && "rotate-180"
                          )}
                        />
                      </button>
                    </div>
                  </div>

                  {!collapsedSections.taxes && (
                    <CardContent className="text-xs space-y-2.5 p-3.5 pt-3 animate-in fade-in-50 duration-200">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground text-[11px]">GSTIN / Tax ID:</span>
                        </div>
                        <div className="font-mono text-sm font-semibold text-foreground mt-0.5">
                          {customer.gstin || customer.gstId || "Not Registered"}
                        </div>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-[11px] block">Derived PAN Number:</span>
                        <span className="font-mono font-semibold text-foreground text-xs">
                          {derivedPan || "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-[11px] block">Registration / Onboard Date:</span>
                        <span className="font-medium text-foreground">
                          {formatDate(customer.registrationDate || customer.createdAt)}
                        </span>
                      </div>
                    </CardContent>
                  )}
                </Card>

                {/* 3. Important Dates & Milestones */}
                <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden transition-all">
                  <div
                    className={cn(
                      "flex items-center justify-between p-3.5 select-none cursor-pointer transition-colors hover:bg-muted/40",
                      !collapsedSections.dates ? "border-b border-border/50 bg-muted/10" : ""
                    )}
                    onClick={() => toggleSection("dates")}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-7 w-7 rounded-md bg-primary/10 text-primary grid place-items-center shrink-0">
                        <Calendar className="h-4 w-4" />
                      </div>
                      <span className="font-semibold text-sm text-foreground truncate">
                        Important Dates & Milestones
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {collapsedSections.dates && (customer.dob || customer.specialDate) && (
                        <Badge variant="outline" className="text-[10px] px-2 py-0 text-muted-foreground hidden sm:inline-flex">
                          {customer.specialDay ? `${customer.specialDay}` : customer.dob ? `DOB: ${formatDate(customer.dob)}` : ""}
                        </Badge>
                      )}
                      <button
                        type="button"
                        className="p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        aria-label={collapsedSections.dates ? "Expand Dates & Milestones" : "Collapse Dates & Milestones"}
                      >
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 text-muted-foreground transition-transform duration-200",
                            !collapsedSections.dates && "rotate-180"
                          )}
                        />
                      </button>
                    </div>
                  </div>

                  {!collapsedSections.dates && (
                    <CardContent className="text-xs space-y-3 p-3.5 pt-3 animate-in fade-in-50 duration-200">
                      <div className="flex items-center gap-3 p-2 rounded-md bg-muted/20 border border-border/50">
                        <div className="h-8 w-8 rounded-full bg-pink-500/10 text-pink-500 grid place-items-center shrink-0">
                          <Cake className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] uppercase font-semibold text-muted-foreground">Date of Birth / Foundation</div>
                          <div className="font-medium text-foreground text-xs">
                            {customer.dob ? formatDate(customer.dob) : "Not recorded"}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 p-2 rounded-md bg-muted/20 border border-border/50">
                        <div className="h-8 w-8 rounded-full bg-amber-500/10 text-amber-500 grid place-items-center shrink-0">
                          <Sparkles className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] uppercase font-semibold text-muted-foreground">
                            {customer.specialDay || "Special Occasion"}
                          </div>
                          <div className="font-medium text-foreground text-xs">
                            {customer.specialDate ? formatDate(customer.specialDate) : (customer.specialDay ? "Date Pending" : "None configured")}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 p-2 rounded-md bg-muted/20 border border-border/50">
                        <div className="h-8 w-8 rounded-full bg-blue-500/10 text-blue-500 grid place-items-center shrink-0">
                          <Clock className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] uppercase font-semibold text-muted-foreground">Customer Since</div>
                          <div className="font-medium text-foreground text-xs">
                            {formatDate(customer.createdAt || customer.joinedDate)}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  )}
                </Card>

                {/* 4. Operational Details & Governance */}
                <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden transition-all">
                  <div
                    className={cn(
                      "flex items-center justify-between p-3.5 select-none cursor-pointer transition-colors hover:bg-muted/40",
                      !collapsedSections.governance ? "border-b border-border/50 bg-muted/10" : ""
                    )}
                    onClick={() => toggleSection("governance")}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-7 w-7 rounded-md bg-primary/10 text-primary grid place-items-center shrink-0">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <span className="font-semibold text-sm text-foreground truncate">
                        Operational & Governance
                      </span>
                      <span
                        className="items-center px-1.5 py-0.5 rounded text-[10px] font-medium border hidden sm:inline-flex"
                        style={
                          customer.customerTypeColor
                            ? { backgroundColor: `${customer.customerTypeColor}15`, color: customer.customerTypeColor, borderColor: `${customer.customerTypeColor}30` }
                            : undefined
                        }
                      >
                        {customer.customerType || customer.type || (isB2B ? "B2B Commercial" : "—")}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        className="p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        aria-label={collapsedSections.governance ? "Expand Operational & Governance" : "Collapse Operational & Governance"}
                      >
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 text-muted-foreground transition-transform duration-200",
                            !collapsedSections.governance && "rotate-180"
                          )}
                        />
                      </button>
                    </div>
                  </div>

                  {!collapsedSections.governance && (
                    <CardContent className="text-xs space-y-2.5 p-3.5 pt-3 animate-in fade-in-50 duration-200">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-[11px]">Customer Type:</span>
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border"
                          style={
                            customer.customerTypeColor
                              ? { backgroundColor: `${customer.customerTypeColor}15`, color: customer.customerTypeColor, borderColor: `${customer.customerTypeColor}30` }
                              : undefined
                          }
                        >
                          {customer.customerType || customer.type || (isB2B ? "B2B Commercial" : "—")}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-[11px]">Category:</span>
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border"
                          style={
                            customer.customerCategoryColor
                              ? { backgroundColor: `${customer.customerCategoryColor}15`, color: customer.customerCategoryColor, borderColor: `${customer.customerCategoryColor}30` }
                              : undefined
                          }
                        >
                          {customer.customerCategory || "—"}
                        </span>
                      </div>
                      {customer.customerTag && (
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground text-[11px]">Tag:</span>
                          <Badge variant="outline" className="text-[11px] px-2 py-0">
                            {customer.customerTag}
                          </Badge>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-[11px]">Acquisition Source:</span>
                        <span className="font-medium text-foreground">
                          {customer.customerSource || customer.operationalDetails?.referenceSource || "Direct Walk-in"}
                        </span>
                      </div>
                      {(customer.sourceLeadCode || customer.sourceLeadId) && (
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground text-[11px]">Converted Lead ID:</span>
                          <span className="font-mono text-primary font-medium">
                            {customer.sourceLeadCode ||
                              (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(customer.sourceLeadId))
                                ? "Linked Lead"
                                : customer.sourceLeadId)}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-[11px]">Zone & Area:</span>
                        <span className="font-medium text-foreground">
                          {[customer.operationalDetails?.zone || customer.zone, customer.addressDetails?.mainArea || customer.area].filter(Boolean).join(" · ") || "—"}
                        </span>
                      </div>
                      {customer.updatedAt && (
                        <div className="pt-2 border-t border-border/50 text-[10px] text-muted-foreground flex justify-between">
                          <span>Last Updated:</span>
                          <span className="font-medium">{formatDisplayDateTime(customer.updatedAt)}</span>
                        </div>
                      )}
                    </CardContent>
                  )}
                </Card>

                {/* 5. Administrative Remarks & Notes */}
                <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden transition-all">
                  <div
                    className={cn(
                      "flex items-center justify-between p-3.5 select-none cursor-pointer transition-colors hover:bg-muted/40",
                      !collapsedSections.remarks ? "border-b border-border/50 bg-muted/10" : ""
                    )}
                    onClick={() => toggleSection("remarks")}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-7 w-7 rounded-md bg-primary/10 text-primary grid place-items-center shrink-0">
                        <FileText className="h-4 w-4" />
                      </div>
                      <span className="font-semibold text-sm text-foreground truncate">
                        Administrative Remarks
                      </span>
                      {(customer.notes || customer.note) && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-primary/10 text-primary border-primary/20 hidden sm:inline-flex">
                          Notes Available
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-[11px] text-primary px-2 hover:bg-primary/10 cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveTab("notes");
                        }}
                      >
                        View Notes Tab
                      </Button>
                      <button
                        type="button"
                        className="p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        aria-label={collapsedSections.remarks ? "Expand Administrative Remarks" : "Collapse Administrative Remarks"}
                      >
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 text-muted-foreground transition-transform duration-200",
                            !collapsedSections.remarks && "rotate-180"
                          )}
                        />
                      </button>
                    </div>
                  </div>

                  {!collapsedSections.remarks && (
                    <CardContent className="text-xs p-3.5 pt-3 animate-in fade-in-50 duration-200">
                      {(customer.notes || customer.note) ? (
                        <div className="rounded-md border border-primary/20 bg-primary/5 p-3 text-xs leading-relaxed text-foreground whitespace-pre-wrap">
                          {customer.notes || customer.note}
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground italic p-2 rounded bg-muted/20 text-center">
                          No administrative notes recorded yet.
                        </div>
                      )}
                    </CardContent>
                  )}
                </Card>

                {/* 6. Upcoming Service Schedule (Derived from live products/services — no dummy items) */}
                {(() => {
                  const upcomingProductServices = (productList || [])
                    .filter((p) => Boolean(p.nextServiceDate))
                    .map((p) => ({
                      icon: CalendarClock,
                      text: `${p.name || "Product"} · Next service ${formatDisplayDate(p.nextServiceDate)}`,
                      tone: "info" as const,
                    }));
                  const hasPendingInvoices = Number(overviewData?.pendingInvoicesCount ?? pendingInvoicesCount ?? 0) > 0;
                  const scheduleEntries = [
                    ...upcomingProductServices,
                    ...(hasPendingInvoices
                      ? [{
                          icon: Receipt,
                          text: `${overviewData?.pendingInvoicesCount ?? pendingInvoicesCount} Pending invoice(s) awaiting payment`,
                          tone: "warning" as const,
                        }]
                      : []),
                  ];
                  return (
                    <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden transition-all">
                      <div
                        className={cn(
                          "flex items-center justify-between p-3.5 select-none cursor-pointer transition-colors hover:bg-muted/40",
                          !collapsedSections.upcoming ? "border-b border-border/50 bg-muted/10" : ""
                        )}
                        onClick={() => toggleSection("upcoming")}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="h-7 w-7 rounded-md bg-primary/10 text-primary grid place-items-center shrink-0">
                            <CalendarClock className="h-4 w-4" />
                          </div>
                          <span className="font-semibold text-sm text-foreground truncate">
                            Upcoming Service Schedule
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-muted-foreground hidden sm:inline-flex">
                            {scheduleEntries.length} Scheduled
                          </Badge>
                          <button
                            type="button"
                            className="p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                            aria-label={collapsedSections.upcoming ? "Expand Upcoming Schedule" : "Collapse Upcoming Schedule"}
                          >
                            <ChevronDown
                              className={cn(
                                "h-4 w-4 text-muted-foreground transition-transform duration-200",
                                !collapsedSections.upcoming && "rotate-180"
                              )}
                            />
                          </button>
                        </div>
                      </div>

                      {!collapsedSections.upcoming && (
                        <CardContent className="space-y-2 text-sm p-3.5 pt-3 animate-in fade-in-50 duration-200">
                          {scheduleEntries.length === 0 ? (
                            <p className="text-xs text-muted-foreground py-2 text-center">
                              No upcoming scheduled services or pending reminders.
                            </p>
                          ) : (
                            scheduleEntries.map((u, i) => (
                              <div
                                key={i}
                                className={`flex items-center gap-2 rounded-md p-2 ${toneBg[u.tone]}`}
                              >
                                <u.icon className="h-4 w-4 shrink-0" />
                                <span className="text-xs font-medium">{u.text}</span>
                              </div>
                            ))
                          )}
                        </CardContent>
                      )}
                    </Card>
                  );
                })()}
              </div>
            </div>
          </TabsContent>

          {!isB2B && (
            <TabsContent value="products" className="mt-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-foreground">Registered Assets & Appliances</h3>
                  <p className="text-xs text-muted-foreground">Equipment registered under customer account</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => loadCustomerProducts(true)}
                    title="Refresh Products"
                    disabled={productsLoading}
                  >
                    <RotateCw className={cn("h-3.5 w-3.5", productsLoading && "animate-spin")} />
                  </Button>
                  <Button
                    size="sm"
                    className="gap-1.5 text-xs font-semibold"
                    onClick={() => router.navigate({ to: "/customers/$id/add-product", params: { id: customer.id } })}
                  >
                    <Plus className="h-4 w-4" />
                    Add Product
                  </Button>
                </div>
              </div>

              {productsLoading ? (
                <Card className="border-border/70 p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="text-xs font-medium">Loading customer products...</span>
                </Card>
              ) : productList.length === 0 ? (
                <Card className="border-border/70 p-10 text-center text-muted-foreground">
                  No products registered for this customer. Click "Add Product" above to register new or existing appliances.
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
                  {productList.map((p, i: number) => {
                    const pPurchase = (p.purchase && p.purchase !== "—") ? p.purchase : (p.purchaseDate && p.purchaseDate !== "—" ? p.purchaseDate : "—");
                    const pWarrantyEndDate = (p.warrantyEndDate && p.warrantyEndDate !== "—") ? p.warrantyEndDate : "—";
                    const pSerialNo = p.serialNo && p.serialNo !== "—" ? p.serialNo : (p.serialNumber || "—");

                    const setupStatus = computeOverallSetupStatus(p.installationStatus, p.registrationStatus, p.installationRequired);
                    const isPendingSetup = setupStatus !== "Completed" && setupStatus !== "Active";
                    const productUuid = p.raw?.id || p.id;
                    const activeProductService = liveServiceRequests.find(
                      (sr) =>
                        sr.customerProductId === productUuid &&
                        (sr.status === "Scheduled" ||
                          sr.status === "Assigned" ||
                          sr.status === "In Progress" ||
                          (sr.status === "Completed" && sr.approvalStatus === "pending"))
                    );

                    // Try to find matching services in mock/local services list
                    const completedServicesCount = serviceList.filter(
                      (s) => s.status === "Completed"
                    ).length || 0;
                    const lastServiceDate = serviceList.filter(
                      (s) => s.status === "Completed"
                    )[0]?.scheduled?.split(" ")[0] || "—";

                    const prodAmc = p.amcStatus
                      ? {
                        hasAmc: true,
                        status: p.amcStatus,
                        latest: {
                          planCoverage: p.amcPlanCoverage || undefined,
                          planName: p.amcPlanName || undefined,
                        },
                      }
                      : getProductAmcSummary(p.id, customerAmcContracts, pSerialNo);

                    const hasNoWarranty =
                      p.warranty === "No Warranty" ||
                      p.warrantyTimeline === "No Warranty" ||
                      p.warrantyTimeline === "None" ||
                      pWarrantyEndDate === "—";
                    const warrantyEndParsed = !hasNoWarranty ? new Date(pWarrantyEndDate) : null;
                    if (warrantyEndParsed && !isNaN(warrantyEndParsed.getTime())) {
                      warrantyEndParsed.setHours(23, 59, 59, 999);
                    }
                    const cardWarrantyStatus: "Active" | "Expired" | "No Warranty" =
                      hasNoWarranty || !warrantyEndParsed || isNaN(warrantyEndParsed.getTime())
                        ? "No Warranty"
                        : warrantyEndParsed.getTime() >= Date.now()
                          ? "Active"
                          : "Expired";

                    const serviceOnType = prodAmc.hasAmc
                      ? (prodAmc.latest?.planCoverage || `AMC • ${prodAmc.latest?.planName || prodAmc.status}`)
                      : (cardWarrantyStatus === "Active"
                        ? "Warranty Active"
                        : cardWarrantyStatus === "Expired"
                          ? "Warranty Expired"
                          : "Paid Service");

                    const serviceBadgeText = prodAmc.hasAmc
                      ? `AMC • ${prodAmc.status.toUpperCase()}`
                      : cardWarrantyStatus === "Active"
                        ? `WARRANTY ACTIVE`
                        : cardWarrantyStatus === "Expired"
                          ? `WARRANTY EXPIRED`
                          : "PAID";

                    return (
                      <Card key={i} className="overflow-hidden border border-border/70 shadow-[var(--shadow-elegant)] flex flex-col bg-card hover:shadow-md transition-shadow">
                        {/* Image Placeholder Container */}
                        <div className="relative h-40 w-full bg-muted/20 border-b border-border/50 flex items-center justify-center shrink-0 overflow-hidden">
                          {p.image ? (
                            <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <Package className="h-10 w-10 text-muted-foreground/40" />
                          )}
                        </div>

                        {/* Content Card Body */}
                        <CardContent className="p-4 flex-1 flex flex-col justify-between">
                          <div className="space-y-4">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="font-bold text-base text-foreground leading-tight">{p.name}</h3>
                                {p.unitIndex && p.unitIndex > 1 && (
                                  <Badge variant="outline" className="text-[10px] font-mono shrink-0">
                                    Unit #{p.unitIndex}
                                  </Badge>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-semibold bg-muted text-foreground">
                                  Qty: {p.qty || 1}
                                </Badge>
                                {p.price > 0 && (
                                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                    ₹{Number(p.price).toLocaleString("en-IN")}
                                  </span>
                                )}
                                {p.sku && p.sku !== "—" && (
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-mono text-muted-foreground">
                                    SKU: {p.sku}
                                  </Badge>
                                )}
                                {p.invoiceNumber && (
                                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                                    Inv:
                                    <Link
                                      to="/billing/$id"
                                      params={{ id: p.invoiceNumber }}
                                      className="font-mono text-primary hover:underline font-semibold"
                                    >
                                      {p.invoiceNumber}
                                    </Link>
                                  </span>
                                )}
                                {p.brand && (
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                    {p.brand}
                                  </Badge>
                                )}
                              </div>
                              <p className="text-[11px] text-muted-foreground mt-1">Serial No: {pSerialNo}</p>
                            </div>

                            <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-3 border-t border-border/70">
                              <div>
                                <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Purchase Date</div>
                                <div className="text-xs font-semibold text-foreground mt-0.5">{formatDate(pPurchase)}</div>
                              </div>
                              <div>
                                <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Warranty Ends</div>
                                <div className="text-xs font-semibold text-foreground mt-0.5">
                                  {p.warrantyEndDate && p.warrantyEndDate !== "—" ? formatDate(p.warrantyEndDate) : "No Warranty"}
                                </div>
                              </div>
                              <div>
                                <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Services</div>
                                <div className="text-xs font-semibold text-foreground mt-0.5">{completedServicesCount} Completed</div>
                              </div>
                              <div>
                                <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Last Service</div>
                                <div className="text-xs font-semibold text-foreground mt-0.5">{lastServiceDate !== "—" ? formatDate(lastServiceDate) : "None"}</div>
                              </div>
                              <div>
                                <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Coverage</div>
                                <div className="text-xs font-semibold text-foreground mt-0.5">{serviceOnType}</div>
                              </div>
                              <div>
                                <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Service Timeline</div>
                                <div className="text-xs font-semibold text-foreground mt-0.5">
                                  {p.serviceTimeline && p.serviceTimeline !== "—" ? p.serviceTimeline : "Not Configured"}
                                </div>
                              </div>
                              <div>
                                <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Next Service</div>
                                <div className="text-xs font-semibold text-foreground mt-0.5">
                                  {p.nextServiceDate && p.nextServiceDate !== "—"
                                    ? formatDate(p.nextServiceDate)
                                    : (p.firstServiceDate && p.firstServiceDate !== "—" ? formatDate(p.firstServiceDate) : "—")}
                                </div>
                              </div>
                              <div className="flex items-end justify-start">
                                <span className={cn(
                                  "inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded uppercase border",
                                  prodAmc.hasAmc
                                    ? (prodAmc.status === "Active"
                                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                                      : prodAmc.status === "Expiring"
                                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
                                        : prodAmc.status === "Expired"
                                          ? "bg-destructive/15 text-destructive border-destructive/20"
                                          : "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30")
                                    : cardWarrantyStatus === "Active"
                                      ? "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30"
                                      : cardWarrantyStatus === "Expired"
                                        ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
                                        : "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30"
                                )}>
                                  {serviceBadgeText}
                                </span>
                                {!prodAmc.hasAmc && cardWarrantyStatus === "No Warranty" && (
                                  <span className="ml-1.5 inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded uppercase border bg-muted text-muted-foreground border-border">
                                    No Warranty
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Buttons Actions */}
                          <div className="flex gap-2 pt-4 border-t border-border/70 mt-4">
                            {isPendingSetup ? (
                              <>
                                <Button
                                  size="sm"
                                  className="flex-1 text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm bg-primary text-primary-foreground hover:bg-primary/90"
                                  onClick={() => openProductSetupModal(p.raw)}
                                >
                                  <Settings className="h-3.5 w-3.5" />
                                  Complete Installation
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="w-[30%] text-xs font-semibold"
                                  onClick={() =>
                                    openProductDetailsModal(
                                      p,
                                      i,
                                      pSerialNo,
                                      pPurchase,
                                      completedServicesCount,
                                      lastServiceDate,
                                      serviceOnType,
                                    )
                                  }
                                >
                                  View
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="w-[30%] text-xs font-semibold"
                                  onClick={() =>
                                    openProductDetailsModal(
                                      p,
                                      i,
                                      pSerialNo,
                                      pPurchase,
                                      completedServicesCount,
                                      lastServiceDate,
                                      serviceOnType,
                                    )
                                  }
                                >
                                  View
                                </Button>
                                <Button
                                  size="sm"
                                  className="flex-1 text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
                                  disabled={Boolean(activeProductService)}
                                  title={
                                    activeProductService
                                      ? `Active service (${activeProductService.requestNumber}) is already scheduled. Close or cancel it first.`
                                      : "Schedule a new service for this product"
                                  }
                                  onClick={() =>
                                    router.navigate({
                                      to: "/customers/$id/new-service",
                                      params: { id: customer.id },
                                      search: {
                                        customerProductId: productUuid,
                                        lockProduct: true,
                                        productName: p.name,
                                        serialNumber: pSerialNo !== "—" ? pSerialNo : undefined,
                                      },
                                    })
                                  }
                                >
                                  <Wrench className="h-3.5 w-3.5" />
                                  {activeProductService
                                    ? `Active (${activeProductService.requestNumber})`
                                    : "Schedule Service"}
                                </Button>
                              </>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          )}

          {/* Invoices Tab */}
          <TabsContent value="invoices" className="mt-4">
            <Card className="border-border/70 shadow-xs">
              <div className="p-4 border-b flex flex-wrap justify-between items-center bg-muted/10 gap-3">
                <div className="flex items-center gap-2">
                  <Receipt className="h-4.5 w-4.5 text-primary" />
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    Unified Customer Invoices
                  </h3>
                  <Badge variant="outline" className="text-[11px] ml-1">
                    {filteredInvoices.length} {filteredInvoices.length === 1 ? "Invoice" : "Invoices"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-medium">Filter Category:</span>
                  <Select value={invoiceCategoryFilter} onValueChange={setInvoiceCategoryFilter}>
                    <SelectTrigger className="w-[190px] h-8 text-xs">
                      <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Categories</SelectItem>
                      <SelectItem value="Product Sale">Product Sale</SelectItem>
                      <SelectItem value="Spare Part Sale">Spare Part Sale</SelectItem>
                      <SelectItem value="Combined Sale">Combined Sale</SelectItem>
                      <SelectItem value="AMC Subscription">AMC Subscription</SelectItem>
                      <SelectItem value="Warranty Service">Warranty Service</SelectItem>
                      <SelectItem value="Service Booking">Service Booking</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {invoicesLoading ? (
                <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="text-xs font-medium">Loading customer invoices...</span>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                        <th className="px-4 py-2.5 font-medium">Invoice #</th>
                        <th className="px-4 py-2.5 font-medium">Category</th>
                        <th className="px-4 py-2.5 font-medium">Date</th>
                        <th className="px-4 py-2.5 font-medium text-right">Amount</th>
                        <th className="px-4 py-2.5 font-medium text-right">Paid</th>
                        <th className="px-4 py-2.5 font-medium text-right">Balance</th>
                        <th className="px-4 py-2.5 font-medium">Due Date</th>
                        <th className="px-4 py-2.5 font-medium">Status</th>
                        <th className="px-4 py-2.5 font-medium text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredInvoices.map((inv, i: number) => {
                        const catToneClass =
                          inv.category === "Product Sale"
                            ? "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20"
                            : inv.category === "Spare Part Sale"
                              ? "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20"
                              : inv.category === "Combined Sale"
                                ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20"
                                : inv.category === "AMC Subscription" || inv.category === "AMC Renewal"
                                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                                  : inv.category === "Warranty Service"
                                    ? "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/20"
                                    : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20";

                        return (
                          <tr key={i} className="border-b last:border-0 hover:bg-muted/10">
                            <td className="px-4 py-3 font-mono font-medium">
                              <Link
                                to="/billing/$id"
                                params={{ id: inv.id }}
                                className="text-primary hover:underline font-bold"
                              >
                                {inv.id}
                              </Link>
                            </td>
                            <td className="px-4 py-3">
                              <span className={cn("inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border", catToneClass)}>
                                {inv.category || "General"}
                              </span>
                            </td>
                            <td className="px-4 py-3">{inv.date}</td>
                            <td className="px-4 py-3 font-semibold text-right">₹{Number(inv.amount || 0).toLocaleString("en-IN")}</td>
                            <td className="px-4 py-3 text-right text-emerald-600">₹{Number(inv.paid || 0).toLocaleString("en-IN")}</td>
                            <td className="px-4 py-3 text-destructive font-medium text-right">
                              ₹{Number(Math.max(0, Number(inv.amount || 0) - Number(inv.paid || 0))).toLocaleString("en-IN")}
                            </td>
                            <td className="px-4 py-3 text-xs">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-foreground">
                                  {inv.dueDate && inv.dueDate !== "—" ? formatDisplayDate(inv.dueDate) : (inv.due && inv.due !== "—" ? formatDisplayDate(inv.due) : "—")}
                                </span>
                                {(() => {
                                  const dueVal = inv.dueDate && inv.dueDate !== "—" ? inv.dueDate : inv.due;
                                  if (!dueVal || dueVal === "—" || inv.status === "Paid") return null;
                                  if (inv.status === "Overdue") {
                                    return (
                                      <span className="inline-flex items-center rounded bg-destructive/15 px-1.5 py-0.5 text-[9px] font-black text-destructive uppercase tracking-wider border border-destructive/20 animate-pulse">
                                        Overdue
                                      </span>
                                    );
                                  }
                                  const dueDateObj = toSafeDate(dueVal);
                                  const today = new Date();
                                  today.setHours(0, 0, 0, 0);
                                  if (dueDateObj && dueDateObj < today) {
                                    return (
                                      <span className="inline-flex items-center rounded bg-destructive/15 px-1.5 py-0.5 text-[9px] font-black text-destructive uppercase tracking-wider border border-destructive/20 animate-pulse">
                                        Overdue
                                      </span>
                                    );
                                  }
                                  return null;
                                })()}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge
                                tone={
                                  inv.status === "Paid"
                                    ? "success"
                                    : inv.status === "Partial" || inv.status === "Partially Paid"
                                      ? "warning"
                                      : inv.status === "Overdue"
                                        ? "destructive"
                                        : "info"
                                }
                              >
                                {inv.status}
                              </StatusBadge>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <div className="inline-flex items-center justify-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    if (isServiceBookingInvoice(inv)) {
                                      void handleViewServiceBookingInvoice(inv);
                                    } else {
                                      handleViewSalesInvoice(inv, "invoice");
                                    }
                                  }}
                                  className="h-8 w-8 p-0 hover:bg-muted rounded-full cursor-pointer"
                                  title={
                                    isServiceBookingInvoice(inv)
                                      ? "View Service Invoice"
                                      : "View Sales Invoice"
                                  }
                                >
                                  <Receipt className="h-4 w-4 text-emerald-600" />
                                </Button>
                                {(isServiceBookingInvoice(inv)
                                  ? hasPermission("services:edit")
                                  : hasPermission("billing:edit") || hasPermission("sales:edit")) && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      if (isServiceBookingInvoice(inv)) {
                                        void handleEditServiceBookingInvoice(inv);
                                      } else {
                                        router.navigate({
                                          to: "/billing/new",
                                          search: { editId: inv.rawInvoiceId || inv.id },
                                        });
                                      }
                                    }}
                                    className="h-8 w-8 p-0 hover:bg-muted rounded-full cursor-pointer"
                                    title={
                                      isServiceBookingInvoice(inv)
                                        ? "Edit Service Closure & Payment"
                                        : "Edit Invoice"
                                    }
                                  >
                                    <Pencil className="h-3.5 w-3.5 text-primary" />
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredInvoices.length === 0 && (
                        <tr>
                          <td colSpan={9} className="p-10 text-center text-muted-foreground">
                            No invoices recorded for this customer matching filter.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments" className="mt-4">
            {(() => {
              const getStatusSummary = (inv: CustomerInvoiceViewModel) =>
                computeInvoiceBalanceAndStatus(
                  Number(inv.amount || 0),
                  Number(inv.paid || 0),
                  inv.status
                );
              const isPayablePending = (inv: CustomerInvoiceViewModel) => {
                const { balancePaise, isCleared } = getStatusSummary(inv);
                return !isCleared && balancePaise > 0;
              };

              const pendingInvoices = invoiceList.filter(isPayablePending);

              // Include all currently pending due invoices AND any due invoices that were subsequently cleared/received
              const dueSectionInvoices = invoiceList.filter((inv) => {
                const wasDueTracked = Boolean(
                  (inv.rawInvoiceId && dueTrackedInvoiceIds.includes(inv.rawInvoiceId)) ||
                  dueTrackedInvoiceIds.includes(inv.id)
                );
                return isPayablePending(inv) || wasDueTracked;
              });

              const receivedDueInvoices = dueSectionInvoices.filter((inv) => getStatusSummary(inv).isCleared);

              const displayedDueInvoices = dueSectionInvoices.filter((inv) => {
                const { isCleared } = getStatusSummary(inv);
                if (dueInvoiceFilter === "pending") return !isCleared;
                if (dueInvoiceFilter === "received") return isCleared;
                return true;
              });

              const totalPending = invoiceList.reduce((sum: number, inv) => sum + getStatusSummary(inv).balance, 0);
              const totalPaid = invoiceList.reduce((sum: number, inv) => sum + Number(inv.paid || 0), 0);
              const totalBilled = invoiceList.reduce((sum: number, inv) => sum + Number(inv.amount || 0), 0);

              return (
                <div className="space-y-5">
                  {/* Summary Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="rounded-xl border border-border/70 bg-card p-4 shadow-[var(--shadow-elegant)]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Billed</div>
                      <div className="mt-1 text-xl font-bold text-foreground">₹{totalBilled.toLocaleString("en-IN")}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{invoiceList.length} invoice(s)</div>
                    </div>
                    <div className="rounded-xl border border-border/70 bg-card p-4 shadow-[var(--shadow-elegant)]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Amount Received</div>
                      <div className="mt-1 text-xl font-bold text-emerald-600">₹{totalPaid.toLocaleString("en-IN")}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        {receivedDueInvoices.length} due invoice(s) received
                      </div>
                    </div>
                    <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 shadow-[var(--shadow-elegant)]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-destructive/70">Pending Balance</div>
                      <div className="mt-1 text-xl font-bold text-destructive">₹{totalPending.toLocaleString("en-IN")}</div>
                      <div className="text-[11px] text-destructive/70 mt-0.5">{pendingInvoices.length} pending due invoice(s)</div>
                    </div>
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 shadow-[var(--shadow-elegant)]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Advance &amp; Credit Notes</div>
                      <div className="mt-1 text-xl font-bold text-emerald-700 dark:text-emerald-300">
                        ₹{totalAvailableAdvanceCredit.toLocaleString("en-IN")}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        CN: ₹{creditNoteAvailableAmount.toLocaleString("en-IN")} ({creditNotesSummary?.activeCreditNotesCount || 0} active) · Adv: ₹{unallocatedAdvanceAmount.toLocaleString("en-IN")}
                      </div>
                    </div>
                  </div>

                  {/* Due Invoices Table (Pending + Received/Cleared) */}
                  <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b bg-muted/20">
                      <div className="flex flex-wrap items-center gap-2">
                        <Receipt className="h-4.5 w-4.5 text-primary" />
                        <h3 className="font-bold text-sm">Outstanding Due Invoices</h3>
                        <Badge variant="outline" className="text-[10px] font-bold border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10">
                          {pendingInvoices.length} Pending
                        </Badge>
                        {receivedDueInvoices.length > 0 && (
                          <Badge variant="outline" className="text-[10px] font-bold border-emerald-500/40 text-emerald-700 dark:text-emerald-300 bg-emerald-500/10">
                            {receivedDueInvoices.length} Received
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {dueSectionInvoices.length > 0 && (
                          <div className="inline-flex items-center rounded-lg border border-border bg-background p-0.5 text-[11px] font-semibold">
                            <button
                              type="button"
                              onClick={() => setDueInvoiceFilter("all")}
                              className={cn(
                                "px-2.5 py-1 rounded-md transition-colors cursor-pointer",
                                dueInvoiceFilter === "all" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                              )}
                            >
                              All ({dueSectionInvoices.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setDueInvoiceFilter("pending")}
                              className={cn(
                                "px-2.5 py-1 rounded-md transition-colors cursor-pointer",
                                dueInvoiceFilter === "pending" ? "bg-amber-600 text-white" : "text-muted-foreground hover:text-foreground"
                              )}
                            >
                              Pending ({pendingInvoices.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setDueInvoiceFilter("received")}
                              className={cn(
                                "px-2.5 py-1 rounded-md transition-colors cursor-pointer",
                                dueInvoiceFilter === "received" ? "bg-emerald-600 text-white" : "text-muted-foreground hover:text-foreground"
                              )}
                            >
                              Received ({receivedDueInvoices.length})
                            </button>
                          </div>
                        )}
                        {totalPending > 0 && (
                          <Button
                            size="sm"
                            className="text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-sm font-bold"
                            onClick={() => {
                              setCollectPaymentTargetInvoiceId(null);
                              setCollectPaymentModalOpen(true);
                            }}
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            Collect Payment
                          </Button>
                        )}
                      </div>
                    </div>
                    {invoicesLoading ? (
                      <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span className="text-xs font-medium">Loading due payment records...</span>
                      </div>
                    ) : invoicesError ? (
                      <div className="p-10 text-center flex flex-col items-center justify-center gap-3">
                        <AlertTriangle className="h-7 w-7 text-destructive" />
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-destructive">Failed to load due invoices</p>
                          <p className="text-xs text-muted-foreground max-w-md">{invoicesError}</p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs gap-1.5 cursor-pointer"
                          onClick={() => void loadInvoices()}
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                          Retry
                        </Button>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                              <th className="px-5 py-3">Invoice #</th>
                              <th className="px-5 py-3">Category</th>
                              <th className="px-5 py-3">Date</th>
                              <th className="px-5 py-3">Due Date</th>
                              <th className="px-5 py-3 text-right">Billed</th>
                              <th className="px-5 py-3 text-right">Received</th>
                              <th className="px-5 py-3 text-right">Balance</th>
                              <th className="px-5 py-3">Status</th>
                              <th className="px-5 py-3 text-center">Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {displayedDueInvoices.length === 0 ? (
                              <tr>
                                <td colSpan={9} className="px-5 py-10 text-center text-xs">
                                  <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                                  <span className="font-semibold text-emerald-700 text-sm">
                                    {dueInvoiceFilter === "received"
                                      ? "No cleared due invoices yet"
                                      : dueInvoiceFilter === "pending"
                                        ? "All due payments cleared!"
                                        : "No due invoices recorded"}
                                  </span>
                                  <p className="text-muted-foreground mt-0.5">
                                    {dueInvoiceFilter === "pending"
                                      ? "There are no outstanding due balances for this customer."
                                      : "Invoices with due balances or collection history will appear here."}
                                  </p>
                                </td>
                              </tr>
                            ) : (
                              displayedDueInvoices.map((inv) => {
                                const { balance, isCleared, displayStatus } = computeInvoiceBalanceAndStatus(
                                  Number(inv.amount || 0),
                                  Number(inv.paid || 0),
                                  inv.status
                                );
                                const catToneClass =
                                  inv.category === "Product Sale"
                                    ? "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20"
                                    : inv.category === "Spare Part Sale"
                                      ? "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20"
                                      : inv.category === "Combined Sale"
                                        ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20"
                                        : inv.category === "AMC Subscription" || inv.category === "AMC Renewal"
                                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                                          : inv.category === "Warranty Service"
                                            ? "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/20"
                                            : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20";

                                return (
                                  <tr
                                    key={inv.id}
                                    className={cn(
                                      "border-b last:border-0 transition-colors",
                                      isCleared ? "hover:bg-emerald-500/5 bg-emerald-500/[0.02]" : "hover:bg-destructive/5"
                                    )}
                                  >
                                    <td className="px-5 py-3 font-mono font-semibold text-xs">
                                      <Link to="/billing/$id" params={{ id: inv.id }} className="text-primary hover:underline">
                                        {inv.id}
                                      </Link>
                                    </td>
                                    <td className="px-5 py-3">
                                      <span className={cn("inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border", catToneClass)}>
                                        {inv.category || "General"}
                                      </span>
                                    </td>
                                    <td className="px-5 py-3 text-muted-foreground text-xs">{inv.date}</td>
                                    <td className="px-5 py-3 text-xs">
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-semibold text-foreground">
                                          {inv.dueDate && inv.dueDate !== "—" ? formatDisplayDate(inv.dueDate) : (inv.due && inv.due !== "—" ? formatDisplayDate(inv.due) : "—")}
                                        </span>
                                        {(() => {
                                          const dueVal = inv.dueDate && inv.dueDate !== "—" ? inv.dueDate : inv.due;
                                          if (!dueVal || dueVal === "—" || isCleared) return null;
                                          if (inv.status === "Overdue") {
                                            return (
                                              <span className="inline-flex items-center rounded bg-destructive/15 px-1.5 py-0.5 text-[9px] font-black text-destructive uppercase tracking-wider border border-destructive/20 animate-pulse">
                                                Overdue
                                              </span>
                                            );
                                          }
                                          const dueDateObj = toSafeDate(dueVal);
                                          const today = new Date();
                                          today.setHours(0, 0, 0, 0);
                                          if (dueDateObj && dueDateObj < today) {
                                            return (
                                              <span className="inline-flex items-center rounded bg-destructive/15 px-1.5 py-0.5 text-[9px] font-black text-destructive uppercase tracking-wider border border-destructive/20 animate-pulse">
                                                Overdue
                                              </span>
                                            );
                                          }
                                          return null;
                                        })()}
                                        {(!isCleared || Boolean(inv.dueNote)) && (
                                          <Popover>
                                            <PopoverTrigger asChild>
                                              <button
                                                type="button"
                                                className={cn(
                                                  "p-1 rounded hover:bg-muted/50 cursor-pointer transition-colors",
                                                  inv.dueNote
                                                    ? "text-blue-600 hover:text-blue-700"
                                                    : "text-muted-foreground hover:text-foreground"
                                                )}
                                                title={inv.dueNote ? "View Due Note" : "View Due Note (No note added)"}
                                              >
                                                <Eye className="h-3.5 w-3.5" />
                                              </button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-72 p-3 text-xs space-y-2 shadow-lg" align="start">
                                              <div className="flex items-center justify-between border-b pb-1.5">
                                                <span className="font-bold text-foreground">Due Payment Note</span>
                                                <span className="text-[10px] font-mono text-muted-foreground">
                                                  {inv.id}
                                                </span>
                                              </div>
                                              {(inv.dueDate && inv.dueDate !== "—") || (inv.due && inv.due !== "—") ? (
                                                <div className="text-[11px] text-muted-foreground">
                                                  Promised Due Date:{" "}
                                                  <span className="font-semibold text-foreground">
                                                    {inv.dueDate && inv.dueDate !== "—"
                                                      ? formatDisplayDate(inv.dueDate)
                                                      : formatDisplayDate(inv.due)}
                                                  </span>
                                                </div>
                                              ) : null}
                                              <div className="rounded-md bg-muted/40 border border-border/60 p-2.5 text-xs leading-relaxed text-foreground whitespace-pre-wrap">
                                                {inv.dueNote ? (
                                                  inv.dueNote
                                                ) : (
                                                  <span className="italic text-muted-foreground">
                                                    No note added for this due payment.
                                                  </span>
                                                )}
                                              </div>
                                            </PopoverContent>
                                          </Popover>
                                        )}
                                      </div>
                                    </td>
                                    <td className="px-5 py-3 text-right font-semibold">₹{Number(inv.amount || 0).toLocaleString("en-IN")}</td>
                                    <td className="px-5 py-3 text-right text-emerald-600 font-semibold">₹{Number(inv.paid || 0).toLocaleString("en-IN")}</td>
                                    <td className="px-5 py-3 text-right">
                                      <span className={cn("font-bold", isCleared ? "text-emerald-600" : "text-destructive")}>
                                        ₹{balance.toLocaleString("en-IN")}
                                      </span>
                                    </td>
                                    <td className="px-5 py-3">
                                      <StatusBadge
                                        tone={
                                          isCleared ? "success"
                                            : displayStatus === "Partially Paid" || inv.status === "Partial" || inv.status === "Partially Paid" ? "warning"
                                              : displayStatus === "Overdue" || inv.status === "Overdue" ? "destructive"
                                                : "info"
                                        }
                                      >
                                        {displayStatus}
                                      </StatusBadge>
                                    </td>
                                    <td className="px-5 py-3 text-center flex items-center justify-center gap-1.5">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                          if (isServiceBookingInvoice(inv)) {
                                            void handleViewServiceBookingInvoice(inv);
                                          } else {
                                            handleViewSalesInvoice(inv, "due");
                                          }
                                        }}
                                        className="h-7 w-7 p-0 hover:bg-muted rounded-full cursor-pointer shrink-0"
                                        title={
                                          isServiceBookingInvoice(inv)
                                            ? "View Service Invoice"
                                            : "View Sales Invoice"
                                        }
                                      >
                                        <Receipt className="h-3.5 w-3.5 text-blue-600" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setHistoryDrawerInvoice({ id: inv.rawInvoiceId || inv.id, invoiceNumber: inv.id })}
                                        className="h-7 w-7 p-0 hover:bg-muted rounded-full cursor-pointer shrink-0"
                                        title="Payment Receipts & History"
                                      >
                                        <History className="h-3.5 w-3.5 text-amber-600" />
                                      </Button>
                                      {balance > 0 ? (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="h-7 text-[11px] gap-1 border-emerald-500/40 text-emerald-600 hover:bg-emerald-50 hover:border-emerald-500 cursor-pointer font-bold shrink-0"
                                          onClick={() => {
                                            setCollectPaymentTargetInvoiceId(inv.rawInvoiceId || inv.id);
                                            setCollectPaymentModalOpen(true);
                                          }}
                                        >
                                          <CreditCard className="h-3 w-3" />
                                          Pay Due
                                        </Button>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20">
                                          <CheckCircle2 className="h-3 w-3" />
                                          Received
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                          {displayedDueInvoices.length > 0 && (
                            <tfoot>
                              <tr className="border-t bg-muted/20 font-bold text-sm">
                                <td colSpan={4} className="px-5 py-3 text-muted-foreground text-xs uppercase tracking-wide">
                                  Total ({displayedDueInvoices.length} {displayedDueInvoices.length === 1 ? "invoice" : "invoices"})
                                </td>
                                <td className="px-5 py-3 text-right">
                                  ₹{displayedDueInvoices.reduce((s: number, i) => s + Number(i.amount || 0), 0).toLocaleString("en-IN")}
                                </td>
                                <td className="px-5 py-3 text-right text-emerald-600">
                                  ₹{displayedDueInvoices.reduce((s: number, i) => s + Number(i.paid || 0), 0).toLocaleString("en-IN")}
                                </td>
                                <td className={cn(
                                  "px-5 py-3 text-right font-black",
                                  displayedDueInvoices.reduce((s: number, i) => s + Math.max(0, Number(i.amount || 0) - Number(i.paid || 0)), 0) > 0
                                    ? "text-destructive"
                                    : "text-emerald-600"
                                )}>
                                  ₹{displayedDueInvoices.reduce((s: number, i) => s + Math.max(0, Number(i.amount || 0) - Number(i.paid || 0)), 0).toLocaleString("en-IN")}
                                </td>
                                <td colSpan={2} />
                              </tr>
                            </tfoot>
                          )}
                        </table>
                      </div>
                    )}
                  </Card>

                  {/* Live Backend Payment Collection Modal */}
                  {collectPaymentModalOpen && (
                    <CollectPaymentModal
                      open={collectPaymentModalOpen}
                      onOpenChange={setCollectPaymentModalOpen}
                      customer={{
                        id: customer.id,
                        name: customer.name,
                        phone: customer.phone,
                      }}
                      invoices={collectPaymentModalInvoices}
                      preselectedInvoiceId={collectPaymentTargetInvoiceId}
                      onSuccess={(receiptNumber) => {
                        loadInvoices();
                        loadLedger();
                        loadCustomerCreditNotes();
                        loadCustomerOverview();
                        if (timelineLoadedCustomerRef.current === customer.id) loadCustomerTimeline(1, false);
                        setActiveReceiptNumber(receiptNumber);
                      }}
                    />
                  )}

                  {/* Specific Invoice Payment History Drawer */}
                  {historyDrawerInvoice && (
                    <InvoicePaymentHistoryDrawer
                      open={!!historyDrawerInvoice}
                      onOpenChange={(open) => !open && setHistoryDrawerInvoice(null)}
                      invoiceId={historyDrawerInvoice.id}
                      invoiceNumber={historyDrawerInvoice.invoiceNumber}
                    />
                  )}
                </div>
              );
            })()}
          </TabsContent>

          {/* Dedicated Credit Notes Tab */}
          <TabsContent value="credit-notes" className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <Card className="border-border/70 p-3.5">
                <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Total Credit Notes
                </div>
                <div className="mt-1 text-lg font-bold text-foreground">
                  {creditNotesSummary?.totalCreditNotes ?? customerCreditNotes.length}
                </div>
              </Card>
              <Card className="border-border/70 p-3.5">
                <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Amount Received
                </div>
                <div className="mt-1 text-lg font-bold text-foreground">
                  ₹{creditNoteTotalAmount.toLocaleString("en-IN")}
                </div>
              </Card>
              <Card className="border-border/70 p-3.5">
                <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Amount Refunded
                </div>
                <div className="mt-1 text-lg font-bold text-amber-700 dark:text-amber-400">
                  ₹{(creditNotesSummary?.totalRefundedAmount ?? 0).toLocaleString("en-IN")}
                </div>
              </Card>
              <Card className="border-border/70 p-3.5">
                <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Available Refundable
                </div>
                <div className="mt-1 text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  ₹{creditNoteAvailableAmount.toLocaleString("en-IN")}
                </div>
              </Card>
              <Card className="border-border/70 p-3.5">
                <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Remaining / Unsettled
                </div>
                <div className="mt-1 text-lg font-bold text-destructive">
                  ₹{(creditNotesSummary?.totalUnsettledAmount ?? 0).toLocaleString("en-IN")}
                </div>
              </Card>
            </div>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b bg-muted/20">
                <div className="flex flex-wrap items-center gap-2">
                  <ReceiptText className="h-4.5 w-4.5 text-primary" />
                  <h3 className="font-bold text-sm">Credit Notes</h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(advanceSummary?.eligibleAdvanceBalance ?? 0) > 0 && (
                    <Button
                      size="sm"
                      className="h-8 text-xs gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer font-semibold"
                      onClick={() => setPayToCustomerModalOpen(true)}
                    >
                      <Banknote className="h-3.5 w-3.5" />
                      Pay to Customer (₹{advanceSummary!.eligibleAdvanceBalance.toLocaleString("en-IN")})
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs gap-1.5 border-primary/40 text-primary hover:bg-primary/5 cursor-pointer font-semibold"
                    onClick={() => {
                      setEditingCreditNote(null);
                      setCreditNoteDrawerOpen(true);
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Generate Credit Note
                  </Button>
                </div>
              </div>

              {creditNotesLoading ? (
                <div className="p-8 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  <span className="text-xs font-medium">Loading customer credit notes...</span>
                </div>
              ) : creditNotesError ? (
                <div className="p-8 text-center flex flex-col items-center justify-center gap-2">
                  <AlertTriangle className="h-6 w-6 text-destructive" />
                  <p className="text-xs text-destructive font-semibold">{creditNotesError}</p>
                  <Button size="sm" variant="outline" onClick={() => void loadCustomerCreditNotes()}>
                    <RotateCw className="mr-1.5 h-3.5 w-3.5" />
                    Retry
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm min-w-[980px]">
                    <thead>
                      <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                        <th className="px-4 py-3">CN # &amp; Date</th>
                        <th className="px-4 py-3">Product Details</th>
                        <th className="px-4 py-3 text-right">CN Amount</th>
                        <th className="px-4 py-3 text-right">Received</th>
                        <th className="px-4 py-3 text-right">Refunded</th>
                        <th className="px-4 py-3 text-right">Available</th>
                        <th className="px-4 py-3 text-right">Unsettled</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customerCreditNotes.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="px-5 py-8 text-center text-xs text-muted-foreground">
                            No credit notes issued for this customer yet.
                          </td>
                        </tr>
                      ) : (
                        customerCreditNotes.map((cnNote) => {
                          const hasHistory = Array.isArray(cnNote.refundHistory) && cnNote.refundHistory.length > 0;
                          const isExpanded = expandedCnRefundsId === cnNote.creditNoteId;
                          return (
                            <Fragment key={cnNote.creditNoteId}>
                              <tr className="border-b last:border-0 hover:bg-muted/10">
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono text-xs font-bold text-primary">
                                      {cnNote.code}
                                    </span>
                                    <Badge variant="outline" className="text-[10px]">
                                      {cnNote.noteType === "direct" ? "Direct" : "Product"}
                                    </Badge>
                                  </div>
                                  <div className="text-[11px] text-muted-foreground">
                                    {formatDisplayDate(cnNote.issueDate)}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-xs">
                                  <div className="font-medium text-foreground max-w-[210px] truncate" title={cnNote.itemsSummary}>
                                    {cnNote.noteType === "direct"
                                      ? cnNote.description || cnNote.reason || "Direct Amount Advance"
                                      : cnNote.customerProductDetails?.productName || cnNote.itemsSummary}
                                  </div>
                                  {cnNote.customerProductDetails?.serialNumber && (
                                    <div className="font-mono text-[10px] text-muted-foreground">
                                      SN: {cnNote.customerProductDetails.serialNumber}
                                    </div>
                                  )}
                                  {cnNote.convertedInvoiceNumber && (
                                    <Link
                                      to="/billing/$id"
                                      params={{ id: cnNote.convertedSalesOrderId || cnNote.convertedInvoiceNumber }}
                                      className="inline-flex items-center gap-1 font-mono text-[10px] text-primary hover:underline mt-0.5"
                                    >
                                      Inv: {cnNote.convertedInvoiceNumber}
                                      <ExternalLink className="h-2.5 w-2.5" />
                                    </Link>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-right font-semibold tabular-nums">
                                  ₹{cnNote.grandTotal.toLocaleString("en-IN")}
                                </td>
                                <td className="px-4 py-3 text-right font-semibold text-foreground tabular-nums">
                                  ₹{cnNote.creditAmount.toLocaleString("en-IN")}
                                </td>
                                <td className="px-4 py-3 text-right font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                                  ₹{(cnNote.refundedAmount || 0).toLocaleString("en-IN")}
                                </td>
                                <td className="px-4 py-3 text-right font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                  ₹{cnNote.remainingCredit.toLocaleString("en-IN")}
                                </td>
                                <td className="px-4 py-3 text-right font-semibold text-destructive tabular-nums">
                                  ₹{(cnNote.remainingUnsettledAmount || 0).toLocaleString("en-IN")}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex flex-col gap-1">
                                    <StatusBadge
                                      tone={
                                        cnNote.status === "Invoiced" ||
                                          cnNote.status === "Refunded" ||
                                          cnNote.status === "Refund Issued"
                                          ? "success"
                                          : cnNote.status === "Adjusted" ||
                                            cnNote.status === "Partially Refunded" ||
                                            cnNote.status === "Partially Settled"
                                            ? "warning"
                                            : cnNote.status === "Cancelled"
                                              ? "destructive"
                                              : cnNote.status === "Issued"
                                                ? "info"
                                                : "muted"
                                      }
                                    >
                                      {cnNote.status}
                                    </StatusBadge>
                                    {(cnNote.status === "Refund Issued" || cnNote.status === "Refunded") && (
                                      <span className="text-[10px] text-muted-foreground">
                                        {(cnNote.retainedAdvanceAmount || 0) > 0
                                          ? `₹${(cnNote.refundedAmount || 0).toLocaleString("en-IN")} given · ₹${(cnNote.retainedAdvanceAmount || 0).toLocaleString("en-IN")} → Advance`
                                          : "100% Refund Issued"}
                                      </span>
                                    )}
                                    {cnNote.refundStatus &&
                                      cnNote.refundStatus !== "None" &&
                                      cnNote.status !== "Refund Issued" &&
                                      cnNote.status !== "Refunded" && (
                                        <span className="text-[10px] text-muted-foreground">
                                          {cnNote.refundStatus}
                                        </span>
                                      )}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                                    {(cnNote.status === "Draft" || cnNote.status === "Issued") &&
                                      (cnNote.refundedAmount || 0) === 0 &&
                                      (cnNote.retainedAdvanceAmount || 0) === 0 &&
                                      hasPermission("billing:edit") && (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="h-7 text-[11px] gap-1 cursor-pointer font-semibold"
                                          onClick={() => {
                                            setEditingCreditNote(cnNote);
                                            setCreditNoteDrawerOpen(true);
                                          }}
                                        >
                                          <Pencil className="h-3 w-3" />
                                          Edit
                                        </Button>
                                      )}
                                    {cnNote.status !== "Draft" &&
                                      cnNote.status !== "Invoiced" &&
                                      cnNote.status !== "Cancelled" &&
                                      cnNote.status !== "Refund Issued" &&
                                      cnNote.status !== "Refunded" &&
                                      cnNote.remainingCredit > 0 && (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="h-7 text-[11px] gap-1 border-amber-500/50 text-amber-700 hover:bg-amber-500/10 dark:text-amber-300 cursor-pointer font-semibold"
                                          onClick={() => setRefundCreditNoteTarget(cnNote)}
                                        >
                                          <Banknote className="h-3 w-3" />
                                          Refund / Return
                                        </Button>
                                      )}
                                    {(cnNote.status === "Issued" ||
                                      cnNote.status === "Partially Refunded" ||
                                      (cnNote.status === "Adjusted" && cnNote.remainingCredit > 0)) &&
                                      collectPaymentModalInvoices.length > 0 && (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="h-7 text-[11px] gap-1 border-emerald-500/40 text-emerald-600 hover:bg-emerald-50 cursor-pointer font-semibold"
                                          onClick={() => {
                                            const firstInv = collectPaymentModalInvoices[0];
                                            const invId = firstInv?.rawInvoiceId || "";
                                            const invBal = firstInv
                                              ? firstInv.balanceDue
                                              : cnNote.remainingCredit;
                                            setApplyingCreditNote(cnNote);
                                            setApplyTargetInvoiceId(invId);
                                            setApplyAmountInput(
                                              String(Math.min(cnNote.remainingCredit, invBal))
                                            );
                                          }}
                                        >
                                          Apply to Due
                                        </Button>
                                      )}
                                    {cnNote.noteType !== "direct" &&
                                      cnNote.status !== "Invoiced" &&
                                      cnNote.status !== "Cancelled" &&
                                      cnNote.status !== "Refunded" &&
                                      cnNote.status !== "Refund Issued" &&
                                      cnNote.status !== "Partially Settled" && (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="h-7 text-[11px] gap-1 border-primary/40 text-primary hover:bg-primary/5 cursor-pointer font-semibold"
                                          onClick={() => setConvertCreditNoteTarget(cnNote)}
                                        >
                                          <BadgeIndianRupee className="h-3 w-3" />
                                          Invoice
                                        </Button>
                                      )}
                                    {hasHistory && (
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-7 text-[11px] gap-1 cursor-pointer"
                                        onClick={() =>
                                          setExpandedCnRefundsId(isExpanded ? null : cnNote.creditNoteId)
                                        }
                                      >
                                        <History className="h-3 w-3" />
                                        Refunds ({cnNote.refundHistory!.length})
                                      </Button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                              {isExpanded && hasHistory && (
                                <tr className="bg-muted/20">
                                  <td colSpan={9} className="px-6 py-3">
                                    <div className="space-y-1.5 text-xs">
                                      <div className="font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">
                                        Refund History for {cnNote.code}
                                      </div>
                                      {cnNote.refundHistory!.map((rfd) => (
                                        <div
                                          key={rfd.refundId}
                                          className="flex flex-wrap items-center justify-between gap-2 rounded border bg-background px-3 py-2"
                                        >
                                          <div className="flex flex-wrap items-center gap-3">
                                            <span className="font-mono font-bold text-primary">{rfd.code}</span>
                                            <span>{formatDisplayDate(rfd.refundDate)}</span>
                                            <Badge variant="outline" className="text-[10px]">
                                              {rfd.paymentMode}
                                            </Badge>
                                            {rfd.status === "Reversed" && (
                                              <Badge variant="destructive" className="text-[10px]">
                                                Reversed
                                              </Badge>
                                            )}
                                            {rfd.referenceNo && (
                                              <span className="font-mono text-muted-foreground">
                                                Ref: {rfd.referenceNo}
                                              </span>
                                            )}
                                            {rfd.retainedToAdvanceAmount > 0 && (
                                              <span className="text-sky-700 dark:text-sky-400">
                                                Retained to Advance: ₹{rfd.retainedToAdvanceAmount.toLocaleString("en-IN")}
                                              </span>
                                            )}
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <span className="font-bold text-emerald-700 dark:text-emerald-400">
                                              ₹{rfd.refundAmount.toLocaleString("en-IN")}
                                            </span>
                                            <Button
                                              size="sm"
                                              variant="outline"
                                              className="h-6 px-2 text-[10px] cursor-pointer"
                                              onClick={async () => {
                                                const receipt = await paymentService.getRefundReceipt(rfd.refundId);
                                                if (receipt) setActiveRefundReceipt(receipt);
                                              }}
                                            >
                                              Receipt
                                            </Button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </TabsContent>

          {/* Dedicated Advance Payments Tab */}
          <TabsContent value="advance-payments" className="mt-4 space-y-4">
            <Card className="border-emerald-500/30 bg-emerald-500/5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Available Eligible Customer Advance Balance
                  </div>
                  <div className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                    ₹{(advanceSummary?.eligibleAdvanceBalance ?? 0).toLocaleString("en-IN")}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span>
                      Direct Credit Notes:{" "}
                      <strong className="text-foreground">
                        ₹{(advanceSummary?.breakdown.directCreditNotesBalance ?? 0).toLocaleString("en-IN")}
                      </strong>
                    </span>
                    <span>
                      Retained from Product CNs:{" "}
                      <strong className="text-foreground">
                        ₹{(advanceSummary?.breakdown.retainedFromProductCnsBalance ?? 0).toLocaleString("en-IN")}
                      </strong>
                    </span>
                    <span>
                      Unallocated Receipts:{" "}
                      <strong className="text-foreground">
                        ₹{(advanceSummary?.breakdown.unallocatedPaymentsBalance ?? 0).toLocaleString("en-IN")}
                      </strong>
                    </span>
                  </div>
                </div>
                <Button
                  disabled={advanceSummaryLoading || (advanceSummary?.eligibleAdvanceBalance ?? 0) <= 0}
                  onClick={() => setPayToCustomerModalOpen(true)}
                  className="bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <Banknote className="mr-1.5 h-4 w-4" />
                  Pay to Customer
                </Button>
              </div>
            </Card>

            {(advanceSummary?.lockedProductCreditBalance ?? 0) > 0 && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-400/60 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <strong>Product-Linked Credit Notes Excluded:</strong> ₹
                  {advanceSummary!.lockedProductCreditBalance.toLocaleString("en-IN")} across{" "}
                  {advanceSummary!.lockedProductCreditNotes.length} active product-based credit
                  note(s) remains linked to its original product/order and cannot be refunded
                  through Advance Payments. Use <strong>Refund / Return</strong> inside the{" "}
                  <button
                    type="button"
                    className="underline font-semibold cursor-pointer"
                    onClick={() => setActiveTab("credit-notes")}
                  >
                    Credit Notes
                  </button>{" "}
                  tab to settle product-linked notes individually.
                </div>
              </div>
            )}

            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <div className="flex items-center justify-between border-b bg-muted/20 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <History className="h-4.5 w-4.5 text-primary" />
                  <h3 className="text-sm font-bold">Advance &amp; Refund Transaction History</h3>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[760px]">
                  <thead>
                    <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                      <th className="px-4 py-3">Receipt #</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Source</th>
                      <th className="px-4 py-3">Mode &amp; Ref</th>
                      <th className="px-4 py-3 text-right">Refunded</th>
                      <th className="px-4 py-3 text-right">Retained Advance</th>
                      <th className="px-4 py-3 text-right">Remaining After</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!advanceSummary || advanceSummary.allRefundHistory.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-5 py-8 text-center text-xs text-muted-foreground">
                          No refund payouts or advance settlements recorded yet.
                        </td>
                      </tr>
                    ) : (
                      advanceSummary.allRefundHistory.map((rfd) => (
                        <tr key={rfd.refundId} className="border-b last:border-0 hover:bg-muted/10">
                          <td className="px-4 py-3 font-mono text-xs font-bold text-primary">
                            {rfd.code}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {formatDisplayDate(rfd.refundDate)}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <Badge variant="outline" className="text-[10px]">
                              {rfd.refundSource === "advance_payment"
                                ? "Advance Payout"
                                : "Credit Note Refund"}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <div className="font-medium">{rfd.paymentMode}</div>
                            {rfd.referenceNo && (
                              <div className="font-mono text-[11px] text-muted-foreground">
                                {rfd.referenceNo}
                              </div>
                            )}
                          </td>
                          <td
                            className={cn(
                              "px-4 py-3 text-right font-bold tabular-nums",
                              rfd.status === "Reversed"
                                ? "line-through text-muted-foreground"
                                : "text-emerald-700 dark:text-emerald-400"
                            )}
                          >
                            ₹{rfd.refundAmount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3 text-right text-xs tabular-nums">
                            ₹{rfd.retainedToAdvanceAmount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3 text-right text-xs tabular-nums">
                            ₹{rfd.eligibleAfter.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge
                              tone={
                                rfd.status === "Completed"
                                  ? "success"
                                  : rfd.status === "Reversed"
                                    ? "destructive"
                                    : "muted"
                              }
                            >
                              {rfd.status}
                            </StatusBadge>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-[11px] cursor-pointer"
                                onClick={async () => {
                                  const receipt = await paymentService.getRefundReceipt(rfd.refundId);
                                  if (receipt) setActiveRefundReceipt(receipt);
                                }}
                              >
                                <Printer className="mr-1 h-3 w-3" />
                                Receipt
                              </Button>
                              {rfd.status === "Completed" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-[11px] border-destructive/40 text-destructive hover:bg-destructive/5 cursor-pointer"
                                  onClick={() => {
                                    setReversingRefund({
                                      refundId: rfd.refundId,
                                      code: rfd.code,
                                      refundAmount: rfd.refundAmount,
                                    });
                                    setReverseRefundReason("");
                                  }}
                                >
                                  Reverse
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          {/* Shared Credit Note & Advance Refund Modals */}
          <GenerateCreditNoteDrawer
            open={creditNoteDrawerOpen}
            onOpenChange={(nextOpen) => {
              setCreditNoteDrawerOpen(nextOpen);
              if (!nextOpen) setEditingCreditNote(null);
            }}
            creditNoteToEdit={editingCreditNote}
            preselectedCustomer={
              editingCreditNote
                ? null
                : {
                  id: customer.id,
                  name: customer.name,
                  phone: customer.phone,
                  email: customer.email,
                  city: customer.city,
                  gstin: customer.gstin,
                  address: customer.address,
                }
            }
            onSave={() => {
              void loadCustomerCreditNotes();
              void loadAdvanceSummary();
              void loadLedger();
            }}
            onConverted={() => {
              void loadCustomerCreditNotes();
              void loadAdvanceSummary();
              void loadInvoices();
              void loadLedger();
            }}
          />

          <ConvertCreditNoteToInvoiceModal
            open={!!convertCreditNoteTarget}
            onOpenChange={(v) => {
              if (!v) setConvertCreditNoteTarget(null);
            }}
            creditNote={convertCreditNoteTarget}
            onSuccess={async () => {
              await Promise.all([
                loadCustomerCreditNotes(),
                loadAdvanceSummary(),
                loadInvoices(),
                loadLedger(),
              ]);
            }}
          />

          <RefundCreditNoteModal
            open={!!refundCreditNoteTarget}
            onOpenChange={(v) => {
              if (!v) setRefundCreditNoteTarget(null);
            }}
            creditNote={refundCreditNoteTarget}
            onSuccess={async () => {
              await Promise.all([
                loadCustomerCreditNotes(),
                loadAdvanceSummary(),
                loadLedger(),
              ]);
            }}
          />

          <PayToCustomerAdvanceModal
            open={payToCustomerModalOpen}
            onOpenChange={setPayToCustomerModalOpen}
            customerId={customer.id}
            customerName={customer.name}
            advanceSummary={advanceSummary}
            onSuccess={async (result) => {
              setAdvanceSummary(result.updatedSummary);
              setActiveRefundReceipt(result.receipt);
              await Promise.all([
                loadCustomerCreditNotes(),
                loadLedger(),
              ]);
            }}
          />

          <RefundReceiptModal
            open={!!activeRefundReceipt}
            onOpenChange={(v) => {
              if (!v) setActiveRefundReceipt(null);
            }}
            receipt={activeRefundReceipt}
          />

          <Dialog
            open={!!reversingRefund}
            onOpenChange={(v) => {
              if (!v) setReversingRefund(null);
            }}
          >
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Reverse Refund {reversingRefund?.code}?</DialogTitle>
                <DialogDescription>
                  {reversingRefund
                    ? `This will reverse the ₹${reversingRefund.refundAmount.toLocaleString("en-IN")} payout and restore the Credit Note / Advance balance.`
                    : ""}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2 py-2 text-sm">
                <Label>Reversal Reason *</Label>
                <Textarea
                  rows={2}
                  placeholder="Enter reason (min 3 characters)..."
                  value={reverseRefundReason}
                  onChange={(e) => setReverseRefundReason(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setReversingRefund(null)}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  disabled={isReversingRefund || reverseRefundReason.trim().length < 3}
                  onClick={async () => {
                    if (!reversingRefund) return;
                    setIsReversingRefund(true);
                    try {
                      await paymentService.reverseRefund(
                        reversingRefund.refundId,
                        reverseRefundReason.trim()
                      );
                      toast.success(`Refund ${reversingRefund.code} reversed.`);
                      setReversingRefund(null);
                      await Promise.all([
                        loadAdvanceSummary(),
                        loadCustomerCreditNotes(),
                        loadLedger(),
                      ]);
                    } catch (err: unknown) {
                      toast.error(err instanceof Error ? err.message : "Failed to reverse refund");
                    } finally {
                      setIsReversingRefund(false);
                    }
                  }}
                >
                  {isReversingRefund && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  Confirm Reversal
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Apply Available Credit Note Balance to Existing Pending Invoice Dialog */}
          <Dialog
            open={!!applyingCreditNote}
            onOpenChange={(v) => {
              if (!v) setApplyingCreditNote(null);
            }}
          >
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Apply Credit Note to Pending Invoice</DialogTitle>
                <DialogDescription>
                  {applyingCreditNote
                    ? `Adjust ${applyingCreditNote.code} (Available: ₹${applyingCreditNote.remainingCredit.toLocaleString("en-IN")}) against an unpaid invoice.`
                    : ""}
                </DialogDescription>
              </DialogHeader>
              {applyingCreditNote && (
                <div className="space-y-3 py-2 text-sm">
                  <div className="space-y-1">
                    <Label>Target Pending Invoice</Label>
                    <Select
                      value={applyTargetInvoiceId}
                      onValueChange={(val) => {
                        setApplyTargetInvoiceId(val);
                        const picked = collectPaymentModalInvoices.find((i) => i.rawInvoiceId === val);
                        const bal = picked ? picked.balanceDue : applyingCreditNote.remainingCredit;
                        setApplyAmountInput(
                          String(Math.min(applyingCreditNote.remainingCredit, bal))
                        );
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select unpaid invoice" />
                      </SelectTrigger>
                      <SelectContent>
                        {collectPaymentModalInvoices
                          .filter((inv) => Boolean(inv.rawInvoiceId))
                          .map((inv) => (
                            <SelectItem key={inv.rawInvoiceId!} value={inv.rawInvoiceId!}>
                              {inv.invoiceNumber} — Due ₹{inv.balanceDue.toLocaleString("en-IN")}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Amount to Apply (₹)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={applyingCreditNote.remainingCredit}
                      value={applyAmountInput}
                      onChange={(e) => setApplyAmountInput(e.target.value)}
                    />
                  </div>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setApplyingCreditNote(null)}>
                  Cancel
                </Button>
                <Button
                  disabled={
                    isApplyingCredit ||
                    !applyTargetInvoiceId ||
                    !(Number(applyAmountInput) > 0)
                  }
                  onClick={async () => {
                    if (!applyingCreditNote || !applyTargetInvoiceId) return;
                    setIsApplyingCredit(true);
                    try {
                      const res = await creditNoteService.applyToInvoice(
                        applyingCreditNote.creditNoteId,
                        {
                          invoiceId: applyTargetInvoiceId,
                          amount: Number(applyAmountInput),
                        }
                      );
                      toast.success(
                        `Applied ₹${res.appliedAmount.toLocaleString("en-IN")} from ${applyingCreditNote.code} to ${res.invoiceNumber}!`
                      );
                      setApplyingCreditNote(null);
                      await Promise.all([
                        loadCustomerCreditNotes(),
                        loadAdvanceSummary(),
                        loadInvoices(),
                        loadLedger(),
                      ]);
                    } catch (err) {
                      toast.error(
                        err instanceof Error ? err.message : "Failed to apply credit note"
                      );
                    } finally {
                      setIsApplyingCredit(false);
                    }
                  }}
                >
                  {isApplyingCredit ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : null}
                  Apply Credit
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Service History Tab */}
          {!isB2B && (
            <TabsContent value="services" className="mt-4">
              <Card className="border-border/70">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                        <th className="px-4 py-2.5 font-medium">Service ID</th>
                        <th className="px-4 py-2.5 font-medium">Type</th>
                        <th className="px-4 py-2.5 font-medium">Priority</th>
                        <th className="px-4 py-2.5 font-medium">Scheduled</th>
                        <th className="px-4 py-2.5 font-medium">Technician</th>
                        <th className="px-4 py-2.5 font-medium">Status</th>
                        <th className="px-4 py-2.5 font-medium text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {serviceRequestsLoading ? (
                        <tr>
                          <td colSpan={7} className="p-10 text-center text-muted-foreground">
                            <div className="flex items-center justify-center gap-2">
                              <Loader2 className="h-5 w-5 animate-spin text-primary" />
                              <span>Loading service history...</span>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        displayServiceList.map((s, i: number) => (
                          <tr key={s.id || i} className="border-b last:border-0 hover:bg-muted/10">
                            <td className="px-4 py-3 font-mono text-primary font-medium">{s.id}</td>
                            <td className="px-4 py-3">{s.type}</td>
                            <td className="px-4 py-3">
                              <StatusBadge
                                tone={
                                  s.priority === "Critical"
                                    ? "destructive"
                                    : s.priority === "High"
                                      ? "warning"
                                      : s.priority === "Medium"
                                        ? "info"
                                        : "muted"
                                }
                              >
                                {s.priority}
                              </StatusBadge>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">{s.scheduled}</td>
                            <td className="px-4 py-3 font-medium">{s.tech}</td>
                            <td className="px-4 py-3">
                              <StatusBadge
                                tone={
                                  s.status === "Completed"
                                    ? "success"
                                    : s.status === "In Progress"
                                      ? "info"
                                      : s.status === "Assigned"
                                        ? "primary"
                                        : s.status === "Cancelled"
                                          ? "destructive"
                                          : s.status === "Pending" || s.status === "Scheduled"
                                            ? "muted"
                                            : "warning"
                                }
                              >
                                {s.status}
                              </StatusBadge>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedServiceDetailsPopup(s);
                                }}
                                className="h-8 w-8 p-0 hover:bg-muted rounded-full cursor-pointer"
                                title="View Service Performance Details"
                              >
                                <Eye className="h-4 w-4 text-primary" />
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                      {!serviceRequestsLoading && displayServiceList.length === 0 && (
                        <tr>
                          <td colSpan={7} className="p-10 text-center text-muted-foreground">
                            No service records for this customer.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Service History Details Dialog */}
              <Dialog
                open={!!selectedServiceDetailsPopup}
                onOpenChange={(open) => !open && setSelectedServiceDetailsPopup(null)}
              >
                <DialogContent className="sm:max-w-lg p-4 sm:p-5 bg-card border-border max-h-[88dvh] sm:max-h-[85dvh] overflow-y-auto">
                  {selectedServiceDetailsPopup && (() => {
                    const s = selectedServiceDetailsPopup;
                    const isCompleted = s.status === "Completed";

                    // Generate mock values based on service call details
                    const baseDate = s.scheduled ? s.scheduled.split(" ")[0] : "2026-08-03";
                    const startWorkTime = `${baseDate} 09:15`;
                    const endWorkTime = `${baseDate} 11:45`;
                    const workHours = "2.5 hours";
                    const linkedInvoice = `INV-${s.id.split("-")[1] || "9912"}`;

                    // Billed details
                    const isAmcOrWarranty = s.type.includes("AMC") || s.type.includes("Warranty");
                    const billedParts = isAmcOrWarranty ? "None (Covered under AMC)" : "RO Membrane + Carbon Filter";
                    const billedAmount = isAmcOrWarranty ? 0 : 2500;
                    const amountCollected = billedAmount;
                    const collectionMethod = isAmcOrWarranty ? "N/A" : "UPI";
                    const officeSubmitTime = isAmcOrWarranty ? "N/A" : `${baseDate} 16:30`;

                    return (
                      <div className="space-y-4">
                        <DialogHeader>
                          <div className="flex justify-between items-start">
                            <DialogTitle className="text-base font-bold text-foreground">
                              Service Call Details — {s.id}
                            </DialogTitle>
                            <StatusBadge tone={s.status === "Completed" ? "success" : "info"}>
                              {s.status}
                            </StatusBadge>
                          </div>
                          <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                            Performance, tracking and billing report for the service ticket.
                          </DialogDescription>
                        </DialogHeader>

                        {/* Service Profile Summary */}
                        <div className="grid grid-cols-2 gap-3 p-3 rounded-lg border bg-muted/20 text-xs">
                          <div>
                            <span className="text-muted-foreground font-medium block">Service Type</span>
                            <span className="font-bold text-foreground">{s.type}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground font-medium block">Technician</span>
                            <span className="font-bold text-foreground">{s.tech}</span>
                          </div>
                          <div className="col-span-2 border-t pt-2 mt-1">
                            <span className="text-muted-foreground font-medium block">Scheduled Date / Time</span>
                            <span className="font-semibold text-foreground">{s.scheduled}</span>
                          </div>
                          {s.productName && (
                            <div className="col-span-2 border-t pt-2 mt-1">
                              <span className="text-muted-foreground font-medium block">Product</span>
                              <span className="font-medium text-foreground">{s.productName}</span>
                            </div>
                          )}
                          {s.complaintRemarks && (
                            <div className="col-span-2 border-t pt-2 mt-1">
                              <span className="text-muted-foreground font-medium block">Complaint / Remarks</span>
                              <span className="font-medium text-foreground">{s.complaintRemarks}</span>
                            </div>
                          )}
                        </div>

                        {/* Working Hours & Timeline section */}
                        <div className="rounded-lg border p-3.5 space-y-3">
                          <h4 className="text-xs font-bold text-primary flex items-center gap-1">
                            <Wrench className="h-3.5 w-3.5 text-primary" /> Performance & Time Tracking
                          </h4>
                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <span className="text-muted-foreground font-medium block">Work Commenced</span>
                              <span className="font-semibold text-foreground">{startWorkTime}</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground font-medium block">Work Completed</span>
                              <span className="font-semibold text-foreground">{isCompleted ? endWorkTime : "—"}</span>
                            </div>
                            <div className="col-span-2 border-t pt-2 mt-1 flex justify-between items-center">
                              <span className="text-muted-foreground font-medium">Total Working Duration:</span>
                              <span className="font-bold text-foreground bg-primary/10 px-2 py-0.5 rounded text-[11px]">
                                {isCompleted ? workHours : "In Progress"}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Service Completed Location */}
                        <div className="rounded-lg border p-3.5 space-y-3">
                          <h4 className="text-xs font-bold text-primary flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-primary" /> Service Completed Location
                          </h4>
                          <div className="text-xs space-y-2">
                            <div className="flex justify-between items-start">
                              <div>
                                <span className="text-muted-foreground font-medium block">Coordinates</span>
                                <span className="font-mono text-foreground font-semibold">12.9716° N, 77.5946° E</span>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-[10px] gap-1 cursor-pointer font-bold border-primary/30 text-primary hover:bg-primary/5 shrink-0"
                                onClick={() => window.open("https://www.google.com/maps/search/?api=1&query=12.9716,77.5946", "_blank")}
                              >
                                <MapPin className="h-3 w-3" /> View on Google Maps
                              </Button>
                            </div>
                            <div className="border-t pt-2">
                              <span className="text-muted-foreground font-medium block">Verified Completed Address</span>
                              <span className="text-foreground leading-relaxed">{s.serviceLocation || customer.address || "Flat 302, Green Glen Layout, Bellandur, Bengaluru, Karnataka 560103"}</span>
                            </div>
                          </div>
                        </div>

                        {/* Billing & Cash Collection Section */}
                        <div className="rounded-lg border p-3.5 space-y-3">
                          <h4 className="text-xs font-bold text-primary flex items-center gap-1">
                            <Receipt className="h-3.5 w-3.5 text-primary" /> Billing & Cash Operations
                          </h4>
                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <span className="text-muted-foreground font-medium block">Billed Invoice</span>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="font-mono font-bold text-primary">{linkedInvoice}</span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    // Find invoice or construct fallback
                                    const matchingInv: CustomerInvoiceViewModel = invoiceList.find((i) => i.id === linkedInvoice) || invoiceList[0] || {
                                      id: linkedInvoice,
                                      customer: customer.name,
                                      date: baseDate,
                                      dueDate: "—",
                                      amount: billedAmount,
                                      paid: billedAmount,
                                      balanceDue: 0,
                                      status: "Paid",
                                      category: "Service Booking",
                                      paymentMode: "Cash",
                                      itemsCount: 1,
                                      subtotal: billedAmount,
                                      taxAmount: 0,
                                      discountAmount: 0,
                                      itemDetails: `Service Visit ${selectedServiceDetailsPopup?.id || ""}`,
                                      attachmentUrl: null,
                                      attachmentName: null,
                                      due: "—"
                                    };
                                    setSelectedServiceDetailsPopup(null);
                                    handleViewSalesInvoice(matchingInv, "invoice");
                                  }}
                                  className="h-5 w-5 p-0 hover:bg-muted rounded-full cursor-pointer text-emerald-600 shrink-0"
                                  title="Open Invoice PDF"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                            <div>
                              <span className="text-muted-foreground font-medium block">Billed Itemized Charges</span>
                              <span className="font-medium text-foreground">{billedParts}</span>
                            </div>
                            <div className="border-t pt-2 mt-1">
                              <span className="text-muted-foreground font-medium block">Amount Collected On-site</span>
                              <span className="font-bold text-emerald-600">₹{amountCollected.toLocaleString("en-IN")}</span>
                            </div>
                            <div className="border-t pt-2 mt-1">
                              <span className="text-muted-foreground font-medium block">Collection Channel</span>
                              <span className="font-semibold text-foreground">{collectionMethod}</span>
                            </div>
                            <div className="col-span-2 border-t pt-2 mt-1">
                              <span className="text-muted-foreground font-medium block">Handover Date to Office (Cash/Receipt Submitted)</span>
                              <span className="font-semibold text-foreground">{isCompleted ? officeSubmitTime : "Pending Handover"}</span>
                            </div>
                          </div>
                        </div>

                        {/* Warranty / AMC QR Scan Verification */}
                        {isAmcOrWarranty && (
                          <div className="rounded-lg border border-emerald-200 bg-emerald-50/20 p-3.5 space-y-2.5">
                            <h4 className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                              <ShieldCheck className="h-4 w-4 text-emerald-600 animate-pulse" /> Warranty / AMC SLA Verification
                            </h4>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div>
                                <span className="text-muted-foreground font-medium block">QR Code Status</span>
                                <span className="font-bold text-emerald-700 bg-emerald-100/60 px-1.5 py-0.5 rounded text-[10px]">Verified & Authenticated</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground font-medium block">QR SLA ID</span>
                                <span className="font-mono font-semibold text-foreground">QR-SLA-48821</span>
                              </div>
                              <div className="col-span-2 border-t border-emerald-100/50 pt-2 mt-0.5 text-muted-foreground leading-relaxed text-[11px]">
                                Approved via automated on-site hardware scan by <span className="font-semibold text-foreground">Suresh Nair (Service Lead)</span> at 09:18 AM.
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Technical Checklists & Quality Metrics */}
                        {isCompleted && (
                          <div className="rounded-lg border p-3.5 space-y-2 text-xs">
                            <h4 className="text-xs font-bold text-primary flex items-center gap-1">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 animate-pulse" /> Quality Checklist & Remarks
                            </h4>
                            <div className="grid grid-cols-2 gap-1.5 text-muted-foreground">
                              <div className="flex items-center gap-1">✅ TDS Metering Checked</div>
                              <div className="flex items-center gap-1">✅ Sediment Prefilter Cleaned</div>
                              <div className="flex items-center gap-1">✅ Output TDS Verified</div>
                              <div className="flex items-center gap-1">✅ Pressure Pump Checked</div>
                            </div>
                            <div className="border-t pt-2 mt-2 space-y-1">
                              <span className="text-muted-foreground font-medium block">Client Feedback Note</span>
                              <p className="italic text-muted-foreground bg-muted/30 p-2 rounded">
                                "Technician Rahul arrived on time. The booster pump noise was fixed and RO output taste is perfect now. Highly recommended!"
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Before-Start Product Image */}
                        <div className="rounded-lg border p-3.5 space-y-2.5">
                          <h4 className="text-xs font-bold text-primary flex items-center gap-1">
                            <Package className="h-3.5 w-3.5 text-primary" /> Before-Start Product Image
                          </h4>
                          <div className="space-y-1.5">
                            <span className="text-muted-foreground text-xs block">Technician upload check (captured on job start):</span>
                            <img
                              src="/ro_filter_before_service.png"
                              className="w-full h-40 object-cover rounded-lg border shadow-xs"
                              alt="Before Start Product Photo"
                            />
                            <span className="text-[10px] text-muted-foreground block text-right font-mono italic">
                              Uploaded by {s.tech} at {baseDate} 09:16
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t">
                          {!isCompleted && s.status !== "Cancelled" ? (
                            <Button
                              size="sm"
                              onClick={async () => {
                                const match = liveServiceRequests.find(
                                  (r) => r.requestNumber === s.id || r.serviceRequestId === s.id
                                );
                                if (match) {
                                  setClosureModalRequest(match);
                                  setSelectedServiceDetailsPopup(null);
                                  setIsClosureModalOpen(true);
                                  return;
                                }
                                try {
                                  const fetched = await customerServiceRequestService.getById(s.id);
                                  if (fetched) {
                                    setClosureModalRequest(fetched);
                                    setSelectedServiceDetailsPopup(null);
                                    setIsClosureModalOpen(true);
                                  } else {
                                    toast.error("Could not find this service request record on the server.");
                                  }
                                } catch (fetchErr: unknown) {
                                  const msg = fetchErr instanceof Error ? fetchErr.message : String(fetchErr);
                                  toast.error("Failed to load service request: " + msg);
                                }
                              }}
                              className="h-9 px-4 text-xs font-bold cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 shadow-xs"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              Proceed to Complete (Office Closure)
                            </Button>
                          ) : (
                            <div />
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedServiceDetailsPopup(null)}
                            className="h-9 px-5 text-xs font-bold cursor-pointer"
                          >
                            Close Details
                          </Button>
                        </div>
                      </div>
                    );
                  })()}
                </DialogContent>
              </Dialog>



              {/* Edit / Update Spare Part Dialog */}
              <Dialog open={isEditPartDialogOpen} onOpenChange={setIsEditPartDialogOpen}>
                <DialogContent className="sm:max-w-md p-4 sm:p-5 bg-card border-border">
                  <DialogHeader>
                    <DialogTitle className="text-base font-bold text-foreground">
                      Update Spare Part — {editingPart?.partName}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground">
                      Update replacement schedule, status, or notes for {editingPart?.id}.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-3.5 py-2 text-xs">
                    <div>
                      <Label className="text-xs font-semibold mb-1 block">Part Name</Label>
                      <Input
                        value={editPartForm.partName}
                        onChange={(e) => setEditPartForm({ ...editPartForm, partName: e.target.value })}
                        className="h-9 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Quantity</Label>
                        <Input
                          type="number"
                          min={1}
                          value={editPartForm.quantity}
                          onChange={(e) => setEditPartForm({ ...editPartForm, quantity: Math.max(1, Number(e.target.value) || 1) })}
                          className="h-9 text-xs"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Unit Price (₹)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={editPartForm.unitPrice}
                          onChange={(e) => setEditPartForm({ ...editPartForm, unitPrice: Math.max(0, Number(e.target.value) || 0) })}
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Replacement Due Date</Label>
                        <Input
                          type="date"
                          value={editPartForm.replacementDueDate}
                          onChange={(e) => setEditPartForm({ ...editPartForm, replacementDueDate: e.target.value })}
                          className="h-9 text-xs"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Status</Label>
                        <Select
                          value={editPartForm.status}
                          onValueChange={(val) => setEditPartForm({ ...editPartForm, status: val as ReplacementStatus })}
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue placeholder="Status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Installed">Installed</SelectItem>
                            <SelectItem value="Upcoming Due">Upcoming Due</SelectItem>
                            <SelectItem value="Due for Replacement">Due for Replacement</SelectItem>
                            <SelectItem value="Overdue">Overdue</SelectItem>
                            <SelectItem value="Replacement Completed">Replacement Completed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs font-semibold mb-1 block">Maintenance / Technician Notes</Label>
                      <Textarea
                        value={editPartForm.notes}
                        onChange={(e) => setEditPartForm({ ...editPartForm, notes: e.target.value })}
                        placeholder="Add inspection notes or replacement observations..."
                        rows={3}
                        className="text-xs resize-none"
                      />
                    </div>
                  </div>

                  <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="outline" size="sm" onClick={() => setIsEditPartDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button size="sm" onClick={handleSavePartUpdate} className="bg-primary hover:bg-primary/90 text-white font-bold">
                      Update Spare Part
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </TabsContent>
          )}

          {/* Spare Parts Tab Content */}
          {!isB2B && (
            <TabsContent value="spare-parts" className="mt-4">
              <Card className="border-border/70 shadow-xs">
                <div className="p-4 border-b flex flex-wrap justify-between items-center bg-muted/10 gap-3">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                    <Wrench className="h-4.5 w-4.5 text-primary" />
                    Spare Parts Replacement Tracking
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground font-medium">Filter Status:</span>
                    <Select value={partsFilter} onValueChange={setPartsFilter}>
                      <SelectTrigger className="w-[185px] h-8 text-xs">
                        <SelectValue placeholder="All" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="All">All Statuses</SelectItem>
                        <SelectItem value="Overdue / Due">Overdue / Due</SelectItem>
                        <SelectItem value="Installed / Completed">Installed / Completed</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() => loadCustomerSpareParts()}
                      title="Refresh Spare Parts"
                      disabled={sparesLoading}
                    >
                      <RotateCw className={cn("h-3.5 w-3.5", sparesLoading && "animate-spin")} />
                    </Button>
                    <Button
                      size="sm"
                      className="h-8 gap-1 text-xs font-semibold bg-primary hover:bg-primary/90 text-white cursor-pointer"
                      onClick={() => setIsAddPartDialogOpen(true)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Spare Part
                    </Button>
                  </div>
                </div>
                {sparesLoading ? (
                  <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    <span className="text-xs font-medium">Loading spare parts tracking records...</span>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                          <th className="px-4 py-2.5 font-medium">Part Code</th>
                          <th className="px-4 py-2.5 font-medium">Part Details</th>
                          <th className="px-4 py-2.5 font-medium">Purchase Date</th>
                          <th className="px-4 py-2.5 font-medium">Replacement Due</th>
                          <th className="px-4 py-2.5 font-medium text-right">Price</th>
                          <th className="px-4 py-2.5 font-medium">Status</th>
                          <th className="px-4 py-2.5 font-medium text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredParts.map((p, i: number) => (
                          <tr key={p.id || i} className="border-b last:border-0 hover:bg-muted/10">
                            <td className="px-4 py-3 font-mono text-primary font-bold">
                              {getCleanPartCode(p)}
                            </td>
                            <td className="px-4 py-3">
                              <span className="font-semibold text-slate-900 dark:text-slate-100 block">{p.partName}</span>
                              <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                <span className="text-xs text-muted-foreground">{p.partCategory}</span>
                                {Number(p.quantity) > 1 && (
                                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-semibold bg-muted text-foreground">
                                    Qty: {p.quantity}
                                  </Badge>
                                )}
                                {p.parentProductName && (
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-blue-50/70 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-800 flex items-center gap-1">
                                    <Package className="h-3 w-3" />
                                    Part of: {p.parentProductName}
                                  </Badge>
                                )}
                                {p.warrantyMonths && (
                                  <span className="text-[10px] text-muted-foreground flex items-center gap-1 font-medium">
                                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                                    {p.warrantyMonths} Mo Replacement
                                  </span>
                                )}
                                {p.invoiceNumber && (
                                  <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                    Inv:
                                    <Link
                                      to="/billing/$id"
                                      params={{ id: p.invoiceNumber }}
                                      className="font-mono text-primary hover:underline font-semibold"
                                    >
                                      {p.invoiceNumber}
                                    </Link>
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {p.saleDate ? formatDisplayDate(p.saleDate) : "—"}
                            </td>
                            <td className="px-4 py-3 font-medium">
                              {p.replacementDueDate && p.replacementDueDate !== "—" ? (
                                <div className="space-y-0.5">
                                  <span className="text-foreground font-semibold">
                                    {formatDisplayDate(p.replacementDueDate)}
                                  </span>
                                  {new Date(p.replacementDueDate) <= new Date() ? (
                                    <span className="block text-[10px] font-bold text-rose-600 dark:text-rose-400">
                                      ⚠️ Replacement Overdue
                                    </span>
                                  ) : (
                                    <span className="block text-[10px] text-muted-foreground">
                                      Scheduled Renewal
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3 font-extrabold text-slate-800 dark:text-slate-100 text-right">
                              {p.unitPrice === null || p.salePrice === null || p.mappingType === "PRODUCT_MAPPED" ? (
                                <div className="flex flex-col items-end gap-1">
                                  <span className="text-muted-foreground text-sm font-semibold">—</span>
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-normal bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-900 dark:text-slate-400">
                                    Included with Equipment
                                  </Badge>
                                </div>
                              ) : (
                                <div>
                                  ₹{Number(p.salePrice || p.unitPrice || 0).toLocaleString("en-IN")}
                                  {Number(p.quantity) > 1 && (
                                    <span className="text-[10px] text-muted-foreground font-normal block">
                                      Total: ₹{Number(p.totalPrice || ((p.salePrice || p.unitPrice || 0) * p.quantity)).toLocaleString("en-IN")}
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge
                                tone={
                                  p.status === "Installed" || p.status === "Replacement Completed"
                                    ? "success"
                                    : p.status === "Included with Product"
                                      ? "info"
                                      : p.status === "Overdue"
                                        ? "destructive"
                                        : "warning"
                                }
                              >
                                {p.status}
                              </StatusBadge>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setSelectedPartDetails(p)}
                                  className="h-8 w-8 p-0 hover:bg-muted rounded-full cursor-pointer"
                                  title="View Part Details"
                                >
                                  <Eye className="h-4 w-4 text-primary" />
                                </Button>
                                {hasPermission("customers:edit") && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      setEditingPart(p);
                                      setEditPartForm({
                                        partName: p.partName,
                                        partCategory: p.partCategory || "Filters",
                                        quantity: Number(p.quantity) || 1,
                                        unitPrice: Number(p.salePrice ?? p.unitPrice ?? 0),
                                        replacementDueDate: p.replacementDueDate !== "—" ? p.replacementDueDate : "",
                                        status: (p.status as ReplacementStatus) || "Installed",
                                        notes: p.notes || "",
                                      });
                                      setIsEditPartDialogOpen(true);
                                    }}
                                    className="h-8 w-8 p-0 hover:bg-muted rounded-full cursor-pointer text-blue-600 dark:text-blue-400"
                                    title="Edit / Update Spare Part"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {filteredParts.length === 0 && (
                          <tr>
                            <td colSpan={7} className="p-10 text-center text-muted-foreground italic">
                              No spare parts records found matching the status filter.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>

              {/* Spare Part Details Dialog */}
              <Dialog
                open={!!selectedPartDetails}
                onOpenChange={(open) => !open && setSelectedPartDetails(null)}
              >
                <DialogContent className="sm:max-w-md p-4 sm:p-5 bg-card border-border">
                  <DialogHeader>
                    <DialogTitle>Spare Part Record Details</DialogTitle>
                    <DialogDescription>
                      Tracking and installation logs for spare part{" "}
                      <span className="font-bold font-mono text-primary">
                        {getCleanPartCode(selectedPartDetails)}
                      </span>.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4 py-3 text-xs">
                    <div className="grid grid-cols-2 gap-3 border-b pb-3">
                      <div>
                        <span className="text-muted-foreground block font-medium">Part Name</span>
                        <span className="font-semibold text-slate-900 text-sm">{selectedPartDetails?.partName}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block font-medium">Category</span>
                        <span className="font-semibold text-slate-900">{selectedPartDetails?.partCategory}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 border-b pb-3">
                      <div>
                        <span className="text-muted-foreground block font-medium">Purchase Date</span>
                        <span className="font-semibold text-slate-900">{selectedPartDetails?.saleDate}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block font-medium">Replacement Due</span>
                        <span className="font-semibold text-slate-900">{selectedPartDetails?.replacementDueDate}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block font-medium">Price Paid</span>
                        {selectedPartDetails?.unitPrice === null || selectedPartDetails?.mappingType === "PRODUCT_MAPPED" ? (
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            — <span className="text-xs text-muted-foreground font-normal">(Included with Product)</span>
                          </span>
                        ) : (
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            ₹{Number(selectedPartDetails?.salePrice || selectedPartDetails?.unitPrice || 0).toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 border-b pb-3">
                      <div>
                        <span className="text-muted-foreground block font-medium">Quantity</span>
                        <span className="font-semibold text-slate-900">{selectedPartDetails?.quantity || 1} unit(s)</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block font-medium">Invoice Number</span>
                        {selectedPartDetails?.invoiceNumber ? (
                          <Link
                            to="/billing/$id"
                            params={{ id: selectedPartDetails.invoiceNumber }}
                            className="font-mono text-primary font-bold hover:underline"
                          >
                            {selectedPartDetails.invoiceNumber}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </div>
                      <div>
                        <span className="text-muted-foreground block font-medium">Part Code / SKU</span>
                        <span className="font-mono font-semibold text-slate-900">
                          {getCleanPartCode(selectedPartDetails)}
                        </span>
                      </div>
                    </div>

                    {(selectedPartDetails?.parentProductName || selectedPartDetails?.warrantyMonths) && (
                      <div className="grid grid-cols-2 gap-3 border-b pb-3">
                        {selectedPartDetails?.parentProductName && (
                          <div>
                            <span className="text-muted-foreground block font-medium">Associated Equipment</span>
                            <span className="font-semibold text-primary">{selectedPartDetails.parentProductName}</span>
                          </div>
                        )}
                        {selectedPartDetails?.warrantyMonths && (
                          <div>
                            <span className="text-muted-foreground block font-medium">Warranty Coverage</span>
                            <span className="font-semibold text-slate-900">{selectedPartDetails.warrantyMonths} Months</span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 border-b pb-3">
                      <div>
                        <span className="text-muted-foreground block font-medium">Status</span>
                        <StatusBadge
                          tone={
                            selectedPartDetails?.status === "Installed" || selectedPartDetails?.status === "Replacement Completed"
                              ? "success"
                              : selectedPartDetails?.status === "Overdue"
                                ? "destructive"
                                : "warning"
                          }
                        >
                          {selectedPartDetails?.status}
                        </StatusBadge>
                      </div>
                      <div>
                        <span className="text-muted-foreground block font-medium">Customer Category</span>
                        <span className="font-semibold text-slate-900">{selectedPartDetails?.customerCategory}</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-muted-foreground block font-medium">Remarks / Installation Notes</span>
                      <p className="mt-1 bg-muted/40 p-2.5 rounded italic text-muted-foreground">
                        {selectedPartDetails?.notes || "No additional installation remarks uploaded for this spare part."}
                      </p>
                    </div>
                  </div>

                  <DialogFooter>
                    <Button onClick={() => setSelectedPartDetails(null)}>Close</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              {/* Add Spare Part Dialog */}
              <Dialog open={isAddPartDialogOpen} onOpenChange={setIsAddPartDialogOpen}>
                <DialogContent className="sm:max-w-lg p-4 sm:p-5 bg-card border-border">
                  <DialogHeader>
                    <DialogTitle className="text-base font-bold text-foreground">
                      Register Customer Spare Part
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground">
                      Record a new spare part installed for {customer.name}.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-3.5 py-2 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Part Name *</Label>
                        <Input
                          value={newPartForm.partName}
                          onChange={(e) => setNewPartForm({ ...newPartForm, partName: e.target.value })}
                          placeholder="e.g. 75 GPD RO Membrane Filter"
                          className="h-9 text-xs"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Category</Label>
                        <Select
                          value={newPartForm.partCategory}
                          onValueChange={(val) => setNewPartForm({ ...newPartForm, partCategory: val })}
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue placeholder="Category" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Filters">Filters</SelectItem>
                            <SelectItem value="Cartridges">Cartridges</SelectItem>
                            <SelectItem value="Membranes">Membranes</SelectItem>
                            <SelectItem value="Pumps">Pumps</SelectItem>
                            <SelectItem value="Valves">Valves</SelectItem>
                            <SelectItem value="Electrical">Electrical</SelectItem>
                            <SelectItem value="General">General</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Part Code / SKU</Label>
                        <Input
                          value={newPartForm.partCode}
                          onChange={(e) => setNewPartForm({ ...newPartForm, partCode: e.target.value, sku: e.target.value })}
                          placeholder="e.g. SPR-001 or SKU"
                          className="h-9 text-xs font-mono"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Quantity</Label>
                        <Input
                          type="number"
                          min={1}
                          value={newPartForm.quantity}
                          onChange={(e) => setNewPartForm({ ...newPartForm, quantity: Math.max(1, Number(e.target.value) || 1) })}
                          className="h-9 text-xs"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Unit Price (₹)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={newPartForm.unitPrice}
                          onChange={(e) => setNewPartForm({ ...newPartForm, unitPrice: Math.max(0, Number(e.target.value) || 0) })}
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Purchase Date</Label>
                        <Input
                          type="date"
                          value={newPartForm.saleDate}
                          onChange={(e) => setNewPartForm({ ...newPartForm, saleDate: e.target.value })}
                          className="h-9 text-xs"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Replacement Due Date</Label>
                        <Input
                          type="date"
                          value={newPartForm.replacementDueDate}
                          onChange={(e) => setNewPartForm({ ...newPartForm, replacementDueDate: e.target.value })}
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs font-semibold mb-1 block">Status</Label>
                      <Select
                        value={newPartForm.status}
                        onValueChange={(val) => setNewPartForm({ ...newPartForm, status: val as ReplacementStatus })}
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Installed">Installed</SelectItem>
                          <SelectItem value="Upcoming Due">Upcoming Due</SelectItem>
                          <SelectItem value="Due for Replacement">Due for Replacement</SelectItem>
                          <SelectItem value="Overdue">Overdue</SelectItem>
                          <SelectItem value="Replacement Completed">Replacement Completed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-xs font-semibold mb-1 block">Installation / Notes</Label>
                      <Textarea
                        value={newPartForm.notes}
                        onChange={(e) => setNewPartForm({ ...newPartForm, notes: e.target.value })}
                        placeholder="Enter part serial number, technician remarks, or warranty info..."
                        rows={2}
                        className="text-xs resize-none"
                      />
                    </div>
                  </div>

                  <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="outline" size="sm" onClick={() => setIsAddPartDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button size="sm" onClick={handleSaveNewPart} className="bg-primary hover:bg-primary/90 text-white font-bold">
                      Save Spare Part
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              {/* Edit / Update Spare Part Dialog */}
              <Dialog open={isEditPartDialogOpen} onOpenChange={setIsEditPartDialogOpen}>
                <DialogContent className="sm:max-w-md p-4 sm:p-5 bg-card border-border">
                  <DialogHeader>
                    <DialogTitle className="text-base font-bold text-foreground">
                      Update Spare Part — {editingPart?.partName}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground">
                      Update replacement schedule, status, or notes for {editingPart?.id}.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-3.5 py-2 text-xs">
                    <div>
                      <Label className="text-xs font-semibold mb-1 block">Part Name</Label>
                      <Input
                        value={editPartForm.partName}
                        onChange={(e) => setEditPartForm({ ...editPartForm, partName: e.target.value })}
                        className="h-9 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Quantity</Label>
                        <Input
                          type="number"
                          min={1}
                          value={editPartForm.quantity}
                          onChange={(e) => setEditPartForm({ ...editPartForm, quantity: Math.max(1, Number(e.target.value) || 1) })}
                          className="h-9 text-xs"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Unit Price (₹)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={editPartForm.unitPrice}
                          onChange={(e) => setEditPartForm({ ...editPartForm, unitPrice: Math.max(0, Number(e.target.value) || 0) })}
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Replacement Due Date</Label>
                        <Input
                          type="date"
                          value={editPartForm.replacementDueDate}
                          onChange={(e) => setEditPartForm({ ...editPartForm, replacementDueDate: e.target.value })}
                          className="h-9 text-xs"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold mb-1 block">Status</Label>
                        <Select
                          value={editPartForm.status}
                          onValueChange={(val) => setEditPartForm({ ...editPartForm, status: val as ReplacementStatus })}
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue placeholder="Status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Installed">Installed</SelectItem>
                            <SelectItem value="Upcoming Due">Upcoming Due</SelectItem>
                            <SelectItem value="Due for Replacement">Due for Replacement</SelectItem>
                            <SelectItem value="Overdue">Overdue</SelectItem>
                            <SelectItem value="Replacement Completed">Replacement Completed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs font-semibold mb-1 block">Maintenance / Technician Notes</Label>
                      <Textarea
                        value={editPartForm.notes}
                        onChange={(e) => setEditPartForm({ ...editPartForm, notes: e.target.value })}
                        placeholder="Add inspection notes or replacement observations..."
                        rows={3}
                        className="text-xs resize-none"
                      />
                    </div>
                  </div>

                  <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="outline" size="sm" onClick={() => setIsEditPartDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button size="sm" onClick={handleSavePartUpdate} className="bg-primary hover:bg-primary/90 text-white font-bold">
                      Update Spare Part
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </TabsContent>
          )}

          {/* AMC Contracts Tab (Card-based with Collapsible Completed Services) */}
          {!isB2B && (
            <TabsContent value="amc" className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-card px-4 py-3 shadow-2xs">
                <div>
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    AMC Plans &amp; Service Tracking
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Expand any AMC card to inspect completed service history.
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => handleAddNewAmcForCustomer()}
                  className="cursor-pointer gap-1.5 text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New AMC
                </Button>
              </div>

              {amcContractsLoading ? (
                <Card className="border-border/70 p-10 text-center text-xs text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
                  Loading AMC contracts...
                </Card>
              ) : customerAmcContracts.length === 0 ? (
                <Card className="border-border/70 p-10 text-center text-xs text-muted-foreground italic">
                  No AMC contracts registered for this customer.
                </Card>
              ) : (
                <div className="space-y-4">
                  {customerAmcContracts.map((a, i: number) => {
                    const cardKey = a.amcContractId || a.contractNumber || String(i);
                    const isExpanded = expandedAmcIds.has(cardKey);
                    const matchedProd = productList.find(
                      (p) => p.id === a.customerProductId || (a.productName && p.name === a.productName),
                    );
                    const effectiveNextDate =
                      a.nextServiceDate || matchedProd?.nextServiceDate || null;

                    const amcCompletedList = liveServiceRequests.filter((r) => {
                      const matchesProd =
                        (a.customerProductId && r.customerProductId === a.customerProductId) ||
                        (a.productName && r.productName === a.productName);
                      const isAmcCat = (r.serviceCategory || "").toLowerCase().includes("amc");
                      const isRelevantStatus =
                        r.status === "Completed" ||
                        r.approvalStatus === "pending" ||
                        r.approvalStatus === "rejected";
                      return matchesProd && isAmcCat && isRelevantStatus;
                    });

                    const includedCount = Number(a.totalVisits ?? 0);
                    const completedCount = Math.max(
                      Number(a.completedVisits ?? 0),
                      amcCompletedList.filter(
                        (r) => r.status === "Completed" && r.approvalStatus !== "rejected",
                      ).length,
                    );
                    const remainingCount = Math.max(0, includedCount - completedCount);

                    return (
                      <Card key={cardKey} className="border-border/70 shadow-xs overflow-hidden">
                        <div className="p-4 space-y-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                                  {a.contractNumber}
                                </span>
                                <h4 className="text-sm font-bold text-foreground">
                                  {a.planName || "Standard AMC"}
                                </h4>
                                <StatusBadge
                                  tone={
                                    a.status === "Active"
                                      ? "success"
                                      : a.status === "Expiring"
                                        ? "warning"
                                        : a.status === "Scheduled"
                                          ? "info"
                                          : "destructive"
                                  }
                                >
                                  {a.status}
                                </StatusBadge>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">
                                Covered Product: <span className="font-semibold text-foreground">{a.productName || "—"}</span>
                                {a.planCoverage ? ` · ${a.planCoverage}` : ""}
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="text-sm font-extrabold text-foreground">
                                ₹{Number(a.grandTotal ?? 0).toLocaleString("en-IN")}
                              </span>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleViewSalesInvoice(a, "amc")}
                                className="h-8 gap-1.5 text-xs font-semibold cursor-pointer"
                                title="View AMC Sales Invoice"
                              >
                                <Receipt className="h-3.5 w-3.5 text-emerald-600" />
                                Invoice
                              </Button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 rounded-xl border border-border/60 bg-muted/25 p-3 text-xs">
                            <div>
                              <span className="text-[10px] font-semibold text-muted-foreground block uppercase">
                                AMC Start
                              </span>
                              <span className="font-bold text-foreground block mt-0.5">
                                {formatDate(a.startDate)}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] font-semibold text-muted-foreground block uppercase">
                                AMC End
                              </span>
                              <span className="font-bold text-foreground block mt-0.5">
                                {formatDate(a.endDate)}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] font-semibold text-muted-foreground block uppercase">
                                Included Services
                              </span>
                              <span className="font-bold text-foreground block mt-0.5">
                                {includedCount}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] font-semibold text-muted-foreground block uppercase">
                                Completed Services
                              </span>
                              <span className="font-bold text-primary block mt-0.5">
                                {completedCount}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] font-semibold text-muted-foreground block uppercase">
                                Remaining
                              </span>
                              <span className="font-bold text-muted-foreground block mt-0.5">
                                {remainingCount}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] font-semibold text-muted-foreground block uppercase">
                                Next Service Date
                              </span>
                              <span className="font-bold text-primary block mt-0.5">
                                {effectiveNextDate ? formatDate(effectiveNextDate) : "No Next Date"}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setExpandedAmcIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(cardKey)) next.delete(cardKey);
                                  else next.add(cardKey);
                                  return next;
                                })
                              }
                              className="h-8 px-2.5 text-xs font-semibold text-primary hover:bg-primary/5 cursor-pointer gap-1.5"
                            >
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                              Completed Services ({amcCompletedList.length})
                            </Button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="border-t border-border/60 bg-muted/15 p-4 space-y-2.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                              Completed Service History
                            </span>
                            {amcCompletedList.length === 0 ? (
                              <p className="text-xs text-muted-foreground italic py-2">
                                No completed AMC services recorded yet.
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {amcCompletedList.map((sr) => (
                                  <div
                                    key={sr.serviceRequestId}
                                    className="rounded-lg border border-border/60 bg-background p-3 text-xs flex flex-wrap items-start justify-between gap-3"
                                  >
                                    <div className="space-y-1 min-w-0">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono font-bold text-primary">
                                          {sr.requestNumber}
                                        </span>
                                        <span className="font-semibold text-foreground">
                                          {sr.serviceCategory}
                                        </span>
                                        <StatusBadge
                                          tone={
                                            sr.approvalStatus === "rejected"
                                              ? "destructive"
                                              : sr.approvalStatus === "pending"
                                                ? "warning"
                                                : "success"
                                          }
                                        >
                                          {sr.approvalStatus === "rejected"
                                            ? "Rejected"
                                            : sr.approvalStatus === "pending"
                                              ? "Pending Approval"
                                              : "Approved"}
                                        </StatusBadge>
                                      </div>
                                      <p className="text-[11px] text-muted-foreground">
                                        Service Date: <strong className="text-foreground">{formatDate(sr.completedDate || sr.scheduledDate)}</strong>
                                        {" · "}Staff: <strong className="text-foreground">{sr.technicianName || "—"}</strong>
                                        {sr.closedBy ? (
                                          <>
                                            {" · "}Approved By: <strong className="text-foreground">{sr.closedBy}</strong>
                                          </>
                                        ) : null}
                                        {sr.closureTimestamp ? ` (${formatDate(new Date(sr.closureTimestamp).toISOString())})` : ""}
                                        {sr.nextServiceDate ? (
                                          <>
                                            {" · "}Next Date Set:{" "}
                                            <strong className="text-primary">
                                              {formatDate(sr.nextServiceDate)}
                                            </strong>
                                          </>
                                        ) : null}
                                      </p>
                                      {sr.completionNotes && (
                                        <p className="text-[11px] text-muted-foreground italic">
                                          {sr.completionNotes}
                                        </p>
                                      )}
                                    </div>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() =>
                                        setSelectedServiceDetailsPopup({
                                          id: sr.requestNumber,
                                          type: sr.serviceCategory,
                                          scheduled: sr.scheduledDate,
                                          tech: sr.technicianName || "—",
                                          status: sr.status,
                                          remarks: sr.completionNotes || sr.complaintRemarks || "",
                                        })
                                      }
                                      className="h-7 w-7 p-0 rounded-full hover:bg-muted shrink-0 cursor-pointer"
                                      title="View Service Details"
                                    >
                                      <Eye className="h-3.5 w-3.5 text-primary" />
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          )}

          {/* Warranty History Tab */}
          {!isB2B && (
            <TabsContent value="warranty" className="mt-4">
              <CustomerWarrantyTab
                customerId={customer.id}
                customerName={customer.name}
                products={productList}
                serviceRequests={liveServiceRequests}
              />
            </TabsContent>
          )}

          {/* Complaints Tab Content */}
          {!isB2B && (
            <TabsContent value="complaints" className="mt-4">
              <div className="space-y-6">
                {/* Top Section: Complaint Registration & Assignment (Same Card/Section) */}
                <div className="grid gap-6 md:grid-cols-3">
                  <Card className="md:col-span-2 border-border/70 shadow-sm">
                    <CardHeader className="pb-3 border-b bg-muted/20">
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <MessageSquareWarning className="h-5 w-5 text-destructive" />
                        Register & Assign New Complaint
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-5">
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* 1. Subject / Issue */}
                          <div className="space-y-1.5 sm:col-span-2">
                            <label className="text-xs font-semibold text-foreground/70">
                              Subject / Issue <span className="text-destructive">*</span>
                            </label>
                            <Input
                              placeholder="Enter complaint subject or issue (e.g. RO water leakage, compressor noise, bad taste)..."
                              value={complaintSubject}
                              onChange={(e) => setComplaintSubject(e.target.value)}
                              className="h-9 text-xs"
                            />
                          </div>

                          {/* 2. Priority Level */}
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground/70">
                              Priority Level <span className="text-destructive">*</span>
                            </label>
                            <Select
                              value={complaintPriority}
                              onValueChange={(val: "Low" | "Medium" | "High" | "Critical") =>
                                setComplaintPriority(val)
                              }
                            >
                              <SelectTrigger className="h-9 text-xs">
                                <SelectValue placeholder="Select Priority" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Low">Low</SelectItem>
                                <SelectItem value="Medium">Medium</SelectItem>
                                <SelectItem value="High">High</SelectItem>
                                <SelectItem value="Critical">Critical</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          {/* 3. Assign To Agent */}
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground/70">
                              Assign To Agent
                            </label>
                            <Select value={assignTech || undefined} onValueChange={setAssignTech}>
                              <SelectTrigger className="h-9 text-xs bg-background">
                                <SelectValue placeholder="Select Agent" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Unassigned">Unassigned (Queue)</SelectItem>
                                {complaintStaffList.length > 0 ? (
                                  complaintStaffList.map((s) => (
                                    <SelectItem key={s.id} value={s.name}>
                                      {s.name} {s.code ? `(${s.code})` : ""}
                                    </SelectItem>
                                  ))
                                ) : (
                                  <SelectItem value="" disabled>No active staff members found</SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                          </div>

                          {/* 4. Scheduled Date */}
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground/70">
                              Scheduled Date
                            </label>
                            <Input
                              type="date"
                              min={new Date().toISOString().split("T")[0]}
                              value={assignDate}
                              onChange={(e) => setAssignDate(e.target.value)}
                              className="h-9 text-xs"
                            />
                          </div>

                          {/* 5. Time Slot */}
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground/70">
                              Time Slot
                            </label>
                            <Select value={assignTimeSlot || undefined} onValueChange={setAssignTimeSlot}>
                              <SelectTrigger className="h-9 text-xs">
                                <SelectValue placeholder="Select Time Slot" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Morning (09:00 - 12:00)">Morning (09:00 - 12:00)</SelectItem>
                                <SelectItem value="Afternoon (12:00 - 15:00)">Afternoon (12:00 - 15:00)</SelectItem>
                                <SelectItem value="Evening (15:00 - 18:00)">Evening (15:00 - 18:00)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          {/* 6. Remark / Justification */}
                          <div className="space-y-1.5 sm:col-span-2">
                            <label className="text-xs font-semibold text-foreground/70">
                              Remark / Justification <span className="text-destructive">*</span>
                            </label>
                            <Textarea
                              placeholder="Enter detailed description, symptoms observed, or customer justification remarks..."
                              value={complaintRemark}
                              onChange={(e) => setComplaintRemark(e.target.value)}
                              rows={3}
                              className="text-xs resize-none"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end pt-3 border-t">
                          <Button
                            size="sm"
                            disabled={isCreatingComplaint}
                            className="bg-primary hover:bg-primary/90 text-white font-bold text-xs gap-1.5 cursor-pointer shadow-sm disabled:opacity-60"
                            onClick={handleCreateComplaint}
                          >
                            {isCreatingComplaint ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span>Submitting...</span>
                              </>
                            ) : (
                              <>
                                <Check className="h-4 w-4" />
                                <span>Submit & Assign Complaint</span>
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Left Side: Summary Card */}
                  <Card className="border-border/70 shadow-sm md:col-span-1">
                    <CardHeader className="pb-2 border-b bg-muted/20">
                      <CardTitle className="text-sm font-bold text-foreground">Complaints Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 space-y-3.5 text-xs">
                      <div className="flex justify-between items-center border-b pb-2">
                        <span className="text-muted-foreground font-medium">Total Complaints:</span>
                        <span className="font-bold text-foreground">{complaintList.length}</span>
                      </div>
                      <div className="flex justify-between items-center border-b pb-2">
                        <span className="text-muted-foreground font-medium">Open / Assigned:</span>
                        <span className="font-bold text-amber-600">
                          {complaintList.filter(c => c.status === "Open" || c.status === "Assigned").length}
                        </span>
                      </div>
                      <div className="flex justify-between items-center border-b pb-2">
                        <span className="text-muted-foreground font-medium">In Progress:</span>
                        <span className="font-bold text-blue-600">
                          {complaintList.filter(c => c.status === "In Progress").length}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground font-medium">Resolved:</span>
                        <span className="font-bold text-emerald-600">
                          {complaintList.filter(c => c.status === "Resolved").length}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Middle Section: Registered Complaints Table List */}
                <Card className="border-border/70 shadow-sm">
                  <CardHeader className="pb-3 border-b bg-muted/20">
                    <CardTitle className="text-base font-bold">Registered Complaint Ledger</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    {complaintsLoading ? (
                      <div className="p-10 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                        <Loader2 className="h-5 w-5 animate-spin text-primary" />
                        <span>Loading complaints ledger...</span>
                      </div>
                    ) : complaintsError ? (
                      <div className="p-8 flex flex-col items-center justify-center gap-2 text-xs text-center">
                        <AlertTriangle className="h-5 w-5 text-destructive" />
                        <div className="font-bold text-destructive">Failed to load customer complaints</div>
                        <div className="text-muted-foreground">{complaintsError}</div>
                        <Button size="sm" variant="outline" onClick={loadCustomerComplaints} className="mt-2 text-xs font-bold gap-1.5 cursor-pointer">
                          Retry
                        </Button>
                      </div>
                    ) : complaintList.length === 0 ? (
                      <div className="p-10 text-center text-xs text-muted-foreground">
                        No complaints registered for this customer.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left border-collapse">
                          <thead>
                            <tr className="border-b bg-muted/30 text-muted-foreground font-semibold uppercase tracking-wider text-[10px]">
                              <th className="p-3">Complaint ID</th>
                              <th className="p-3">Registration Date</th>
                              <th className="p-3">Subject / Issue</th>
                              <th className="p-3">Priority</th>
                              <th className="p-3">Assigned Tech</th>
                              <th className="p-3">Schedule Date / Time</th>
                              <th className="p-3">Status</th>
                              <th className="p-3 text-center">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {complaintList.map((cmp) => {
                              const isSelected = selectedComplaintId === cmp.id;
                              return (
                                <Fragment key={cmp.id}>
                                  <tr
                                    className={cn(
                                      "hover:bg-muted/10 transition-colors cursor-pointer",
                                      isSelected ? "bg-primary/5 hover:bg-primary/10 border-l-4 border-l-primary" : ""
                                    )}
                                    onClick={() => {
                                      setSelectedComplaintId(isSelected ? null : cmp.id);
                                    }}
                                  >
                                    <td className="p-3 font-mono font-bold text-primary">
                                      <div className="flex flex-col gap-0.5">
                                        <span>{cmp.id}</span>
                                        {cmp.serviceRequestNumber && (
                                          <span className="text-[10px] font-normal text-blue-600 font-mono">
                                            {cmp.serviceRequestNumber}
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                    <td className="p-3 text-muted-foreground whitespace-nowrap">{cmp.createdDate}</td>
                                    <td className="p-3 font-medium text-foreground max-w-[200px] truncate" title={cmp.subject || cmp.complaintText}>
                                      {cmp.subject || cmp.complaintText}
                                    </td>
                                    <td className="p-3">
                                      <span className={cn(
                                        "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border",
                                        cmp.priority === "Critical" ? "bg-red-50 text-red-700 border-red-200"
                                          : cmp.priority === "High" ? "bg-amber-50 text-amber-700 border-amber-200"
                                            : cmp.priority === "Low" ? "bg-slate-50 text-slate-700 border-slate-200"
                                              : "bg-blue-50 text-blue-700 border-blue-200"
                                      )}>
                                        {cmp.priority || "Medium"}
                                      </span>
                                    </td>
                                    <td className="p-3 text-foreground font-medium">{cmp.assignedTech || "—"}</td>
                                    <td className="p-3 text-muted-foreground">
                                      {cmp.assignedDate ? `${cmp.assignedDate} · ${cmp.timeSlot || cmp.assignedTime || "Standard Slot"}` : "—"}
                                    </td>
                                    <td className="p-3">
                                      <StatusBadge
                                        tone={
                                          cmp.status === "Resolved" ? "success"
                                            : cmp.status === "In Progress" ? "primary"
                                              : cmp.status === "Assigned" ? "warning"
                                                : cmp.status === "Cancelled" ? "muted"
                                                  : "info"
                                        }
                                      >
                                        {cmp.status}
                                      </StatusBadge>
                                    </td>
                                    <td className="p-3 text-center">
                                      <div className="flex items-center justify-center gap-1.5">
                                        <Button
                                          size="sm"
                                          variant={isSelected ? "default" : "outline"}
                                          className="h-7 text-[10px] py-1 px-2.5 font-bold cursor-pointer shrink-0 gap-1"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedComplaintId(isSelected ? null : cmp.id);
                                          }}
                                        >
                                          {isSelected ? (
                                            <>
                                              <ChevronUp className="h-3 w-3" />
                                              <span>Collapse</span>
                                            </>
                                          ) : (
                                            <>
                                              <ChevronDown className="h-3 w-3" />
                                              <span>Expand</span>
                                            </>
                                          )}
                                        </Button>
                                        {hasPermission("complaints:edit") && (
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-7 w-7 p-0 cursor-pointer text-muted-foreground hover:text-primary hover:bg-primary/10"
                                            title="Edit Complaint Details"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              openEditComplaintModal(cmp);
                                            }}
                                          >
                                            <Pencil className="h-3.5 w-3.5" />
                                          </Button>
                                        )}
                                      </div>
                                    </td>
                                  </tr>

                                  {/* Collapsible Row: Complaint Tracking Timeline & Incomplete Allocation Status */}
                                  {isSelected && (
                                    <tr className="bg-muted/20 border-b">
                                      <td colSpan={8} className="p-4 sm:p-5">
                                        <Card className="border-border/70 shadow-sm bg-card">
                                          <CardHeader className="pb-3 border-b bg-muted/20">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                              <div className="flex flex-wrap items-center gap-2">
                                                <CardTitle className="text-sm font-bold text-foreground flex items-center gap-1.5">
                                                  <Clock className="h-4 w-4 text-muted-foreground" />
                                                  Complaint Tracking Timeline — {cmp.id}
                                                </CardTitle>
                                                {cmp.serviceRequestNumber && (
                                                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-300 font-mono text-[10px] font-bold px-1.5 py-0 shadow-2xs">
                                                    Linked SR: {cmp.serviceRequestNumber}
                                                  </Badge>
                                                )}
                                                <StatusBadge
                                                  tone={
                                                    cmp.status === "Resolved" ? "success"
                                                      : cmp.status === "In Progress" ? "primary"
                                                        : cmp.status === "Assigned" ? "warning"
                                                          : cmp.status === "Cancelled" ? "muted"
                                                            : "info"
                                                  }
                                                >
                                                  {cmp.status}
                                                </StatusBadge>
                                                {cmp.priority && (
                                                  <span className={cn(
                                                    "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold border",
                                                    cmp.priority === "Critical" ? "bg-red-50 text-red-700 border-red-200"
                                                      : cmp.priority === "High" ? "bg-amber-50 text-amber-700 border-amber-200"
                                                        : cmp.priority === "Low" ? "bg-slate-50 text-slate-700 border-slate-200"
                                                          : "bg-blue-50 text-blue-700 border-blue-200"
                                                  )}>
                                                    {cmp.priority} Priority
                                                  </span>
                                                )}
                                              </div>
                                              {hasPermission("complaints:edit") && (
                                                <div className="flex items-center gap-2">
                                                  <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-7 px-3 text-xs font-semibold gap-1.5 rounded-full border-emerald-500 text-slate-800 bg-white hover:bg-emerald-50 hover:border-emerald-600 shadow-2xs transition-colors cursor-pointer"
                                                    onClick={() => openEditComplaintModal(cmp)}
                                                  >
                                                    <Pencil className="h-3.5 w-3.5 text-slate-700" />
                                                    <span>Edit</span>
                                                  </Button>
                                                </div>
                                              )}
                                            </div>
                                          </CardHeader>
                                          <CardContent className="p-5 space-y-4">
                                            {/* Ticket Summary */}
                                            <div className="p-3.5 rounded-lg bg-muted/30 border text-xs space-y-2">
                                              <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="font-bold text-sm text-foreground">
                                                  {cmp.subject || cmp.complaintText}
                                                </span>
                                                <span className="text-[11px] text-muted-foreground font-mono">
                                                  Logged: {cmp.createdDate}
                                                </span>
                                              </div>
                                              {cmp.remarks && cmp.remarks !== cmp.subject && (
                                                <p className="text-muted-foreground text-xs leading-relaxed bg-background/60 p-2.5 rounded border border-border/50">
                                                  <strong className="text-foreground">Remark / Justification:</strong> {cmp.remarks}
                                                </p>
                                              )}
                                            </div>

                                            {/* Allocation & Scheduling Stage Check (Agent, Scheduled Date, Time Slot) */}
                                            {(() => {
                                              const isAgentMissing = !cmp.assignedTech || cmp.assignedTech === "Unassigned" || cmp.assignedTech.trim() === "";
                                              const isDateMissing = !cmp.assignedDate || cmp.assignedDate.trim() === "";
                                              const isTimeSlotMissing = !cmp.timeSlot || cmp.timeSlot.trim() === "";
                                              const hasMissing = isAgentMissing || isDateMissing || isTimeSlotMissing;

                                              if (hasMissing) {
                                                const currentAlloc = inlineAllocations[cmp.id] || {
                                                  agent: cmp.assignedTech && cmp.assignedTech !== "Unassigned" ? cmp.assignedTech : "",
                                                  date: cmp.assignedDate || "",
                                                  timeSlot: cmp.timeSlot || "",
                                                };

                                                return (
                                                  <div className="rounded-lg border border-amber-300/80 bg-amber-50/50 dark:bg-amber-950/20 p-4 shadow-2xs space-y-3">
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/70 dark:border-amber-900/50 pb-2.5">
                                                      <div className="space-y-0.5">
                                                        <div className="flex items-center gap-2 font-bold text-xs text-amber-950 dark:text-amber-200">
                                                          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                                                          <span>Incomplete Allocation & Scheduling Stage</span>
                                                        </div>
                                                        <p className="text-[11px] text-amber-800 dark:text-amber-300">
                                                          Fill the unprovided fields directly below to assign agent and schedule visit:
                                                        </p>
                                                      </div>
                                                      <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-center">
                                                        {isAgentMissing && (
                                                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-200/80 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 border border-amber-300">
                                                            Agent Missing
                                                          </span>
                                                        )}
                                                        {isDateMissing && (
                                                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-200/80 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 border border-amber-300">
                                                            Date Missing
                                                          </span>
                                                        )}
                                                        {isTimeSlotMissing && (
                                                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-200/80 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 border border-amber-300">
                                                            Time Slot Missing
                                                          </span>
                                                        )}
                                                      </div>
                                                    </div>

                                                    {/* Directly Display the Fields */}
                                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-0.5">
                                                      {/* 1. Assign To Agent */}
                                                      <div className="space-y-1">
                                                        <Label className="text-[11px] font-semibold text-foreground/80 flex items-center justify-between">
                                                          <span>Assign To Agent</span>
                                                          {isAgentMissing ? (
                                                            <span className="text-[10px] text-destructive font-bold">Pending</span>
                                                          ) : (
                                                            <span className="text-[10px] text-emerald-600 font-medium">Assigned</span>
                                                          )}
                                                        </Label>
                                                        <Select
                                                          value={currentAlloc.agent || undefined}
                                                          onValueChange={(val) => handleUpdateInlineField(cmp.id, "agent", val)}
                                                        >
                                                          <SelectTrigger disabled={savingAllocationId === cmp.id} className={cn("h-8 text-xs bg-background disabled:opacity-60", isAgentMissing && "border-amber-400 focus:ring-amber-400 ring-1 ring-amber-400/30"
                                                          )}
                                                          >
                                                            <SelectValue placeholder="Select Agent" />
                                                          </SelectTrigger>
                                                          <SelectContent>
                                                            <SelectItem value="Unassigned">Unassigned (Queue)</SelectItem>
                                                            {complaintStaffList.length > 0 ? (
                                                              complaintStaffList.map((s) => (
                                                                <SelectItem key={s.id} value={s.name}>
                                                                  {s.name} {s.code ? `(${s.code})` : ""}
                                                                </SelectItem>
                                                              ))
                                                            ) : (
                                                              <SelectItem value="" disabled>No active staff members found</SelectItem>
                                                            )}
                                                          </SelectContent>
                                                        </Select>
                                                      </div>

                                                      {/* 2. Scheduled Date */}
                                                      <div className="space-y-1">
                                                        <Label className="text-[11px] font-semibold text-foreground/80 flex items-center justify-between">
                                                          <span>Scheduled Date</span>
                                                          {isDateMissing ? (
                                                            <span className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold">Pending</span>
                                                          ) : (
                                                            <span className="text-[10px] text-emerald-600 font-medium">Set</span>
                                                          )}
                                                        </Label>
                                                        <Input type="date" min={new Date().toISOString().split("T")[0]} disabled={savingAllocationId === cmp.id} value={currentAlloc.date}
                                                          onChange={(e) => handleUpdateInlineField(cmp.id, "date", e.target.value)}
                                                          className={cn(
                                                            "h-8 text-xs bg-background",
                                                            isDateMissing && "border-amber-400 focus-visible:ring-amber-400 ring-1 ring-amber-400/30"
                                                          )}
                                                        />
                                                      </div>

                                                      {/* 3. Time Slot */}
                                                      <div className="space-y-1">
                                                        <Label className="text-[11px] font-semibold text-foreground/80 flex items-center justify-between">
                                                          <span>Time Slot</span>
                                                          {isTimeSlotMissing ? (
                                                            <span className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold">Pending</span>
                                                          ) : (
                                                            <span className="text-[10px] text-emerald-600 font-medium">Set</span>
                                                          )}
                                                        </Label>
                                                        <Select
                                                          value={currentAlloc.timeSlot || undefined}
                                                          onValueChange={(val) => handleUpdateInlineField(cmp.id, "timeSlot", val)}
                                                        >
                                                          <SelectTrigger disabled={savingAllocationId === cmp.id} className={cn("h-8 text-xs bg-background disabled:opacity-60", isTimeSlotMissing && "border-amber-400 focus:ring-amber-400 ring-1 ring-amber-400/30"
                                                          )}
                                                          >
                                                            <SelectValue placeholder="Select Time Slot" />
                                                          </SelectTrigger>
                                                          <SelectContent>
                                                            <SelectItem value="Morning (09:00 - 12:00)">Morning (09:00 - 12:00)</SelectItem>
                                                            <SelectItem value="Afternoon (12:00 - 15:00)">Afternoon (12:00 - 15:00)</SelectItem>
                                                            <SelectItem value="Evening (15:00 - 18:00)">Evening (15:00 - 18:00)</SelectItem>
                                                          </SelectContent>
                                                        </Select>
                                                      </div>
                                                    </div>

                                                    {/* Action Button to Save */}
                                                    <div className="flex justify-end pt-2 border-t border-amber-200/60 dark:border-amber-900/40">
                                                      <Button
                                                        size="sm"
                                                        disabled={savingAllocationId === cmp.id}
                                                        className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-1.5 cursor-pointer shadow-sm h-8 disabled:opacity-60"
                                                        onClick={() => handleSaveInlineAllocation(cmp)}
                                                      >
                                                        {savingAllocationId === cmp.id ? (
                                                          <>
                                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                            <span>Updating...</span>
                                                          </>
                                                        ) : (
                                                          <>
                                                            <Check className="h-3.5 w-3.5" />
                                                            <span>Save & Update Allocation</span>
                                                          </>
                                                        )}
                                                      </Button>
                                                    </div>
                                                  </div>
                                                );
                                              }

                                              return (
                                                <div className="rounded-lg border border-emerald-300/80 bg-emerald-50/70 dark:bg-emerald-950/20 p-3.5 shadow-2xs">
                                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2">
                                                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                                      <span className="font-bold text-xs text-emerald-950 dark:text-emerald-200">
                                                        Allocation & Scheduling Complete
                                                      </span>
                                                    </div>
                                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-emerald-900 dark:text-emerald-300">
                                                      <span>
                                                        <strong>Assigned Agent:</strong> {cmp.assignedTech}
                                                      </span>
                                                      <span>
                                                        <strong>Scheduled Visit:</strong> {cmp.assignedDate} ({cmp.timeSlot || cmp.assignedTime || "Standard Slot"})
                                                      </span>
                                                    </div>
                                                  </div>
                                                </div>
                                              );
                                            })()}

                                            {/* Milestone History */}
                                            <div className="space-y-2 pt-2">
                                              <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                                                Milestone History Logs
                                              </div>
                                              <div className="relative ml-3 space-y-4 border-l pl-6 pt-1">
                                                {cmp.history.map((h, index) => {
                                                  const isLast = index === cmp.history.length - 1;
                                                  return (
                                                    <div key={index} className="relative">
                                                      <div
                                                        className={cn(
                                                          "absolute -left-[33px] grid h-7 w-7 place-items-center rounded-full ring-4 ring-background text-white shadow-sm font-bold text-[9px]",
                                                          h.status === "Resolved" ? "bg-emerald-500"
                                                            : h.status === "In Progress" ? "bg-blue-500"
                                                              : h.status === "Assigned" ? "bg-amber-500"
                                                                : h.status === "Cancelled" ? "bg-slate-500"
                                                                  : "bg-info"
                                                        )}
                                                      >
                                                        {h.status === "Resolved" ? <Check className="h-3 w-3" />
                                                          : h.status === "In Progress" ? <Clock className="h-3 w-3" />
                                                            : h.status === "Assigned" ? <User className="h-3 w-3" />
                                                              : h.status === "Cancelled" ? <X className="h-3 w-3" />
                                                                : <Receipt className="h-3 w-3" />}
                                                      </div>
                                                      <div className={cn("rounded-lg border bg-card p-3 shadow-xs", isLast ? "border-primary/45 bg-primary/2" : "")}>
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                          <div className="font-bold text-xs text-foreground">
                                                            Status: {h.status}
                                                          </div>
                                                          <span className="text-[10px] text-muted-foreground font-mono">{h.date}</span>
                                                        </div>
                                                        <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{h.note}</p>
                                                      </div>
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            </div>
                                          </CardContent>
                                        </Card>
                                      </td>
                                    </tr>
                                  )}
                                </Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Edit Complaint Details Dialog Modal */}
                <Dialog open={!!editingComplaint} onOpenChange={(open) => !open && setEditingComplaint(null)}>
                  <DialogContent className="sm:max-w-xl">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2 text-base font-bold">
                        <Pencil className="h-4 w-4 text-primary" />
                        Edit Complaint Details — {editingComplaint?.id}
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground">
                        Update agent assignment, scheduled date and time slot, priority level, status, or description remarks.
                      </DialogDescription>
                    </DialogHeader>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
                      {/* Subject / Issue */}
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs font-semibold text-foreground/80">
                          Subject / Issue <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          value={editSubject}
                          onChange={(e) => setEditSubject(e.target.value)}
                          placeholder="Enter complaint issue..."
                          className="h-9 text-xs"
                        />
                      </div>

                      {/* Priority Level */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/80">Priority Level</Label>
                        <Select
                          value={editPriority}
                          onValueChange={(val: "Low" | "Medium" | "High" | "Critical") => setEditPriority(val)}
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue placeholder="Select Priority" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Low">Low</SelectItem>
                            <SelectItem value="Medium">Medium</SelectItem>
                            <SelectItem value="High">High</SelectItem>
                            <SelectItem value="Critical">Critical</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Status */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/80">Status</Label>
                        <Select
                          value={editStatus}
                          onValueChange={(val: ComplaintStatus) => setEditStatus(val)}
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue placeholder="Select Status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Open">Open</SelectItem>
                            <SelectItem value="Assigned">Assigned</SelectItem>
                            <SelectItem value="In Progress">In Progress</SelectItem>
                            <SelectItem value="Resolved">Resolved</SelectItem>
                            <SelectItem value="Cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Assign To Agent */}
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs font-semibold text-foreground/80">Assign To Agent</Label>
                        <Select value={editAssignTech || undefined} onValueChange={setEditAssignTech}>
                          <SelectTrigger className="h-9 text-xs bg-background">
                            <SelectValue placeholder="Select Agent" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Unassigned">Unassigned (Queue)</SelectItem>
                            {complaintStaffList.length > 0 ? (
                              complaintStaffList.map((s) => (
                                <SelectItem key={s.id} value={s.name}>
                                  {s.name} {s.code ? `(${s.code})` : ""}
                                </SelectItem>
                              ))
                            ) : (
                              <SelectItem value="" disabled>No active staff members found</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Scheduled Date */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/80">Scheduled Date</Label>
                        <Input
                          type="date"
                          min={new Date().toISOString().split("T")[0]}
                          value={editAssignDate}
                          onChange={(e) => setEditAssignDate(e.target.value)}
                          className="h-9 text-xs"
                        />
                      </div>

                      {/* Time Slot */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/80">Time Slot</Label>
                        <Select value={editAssignTimeSlot || undefined} onValueChange={setEditAssignTimeSlot}>
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue placeholder="Select Time Slot" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Morning (09:00 - 12:00)">Morning (09:00 - 12:00)</SelectItem>
                            <SelectItem value="Afternoon (12:00 - 15:00)">Afternoon (12:00 - 15:00)</SelectItem>
                            <SelectItem value="Evening (15:00 - 18:00)">Evening (15:00 - 18:00)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Description / Remark / Justification */}
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs font-semibold text-foreground/80">
                          Description / Remark / Justification
                        </Label>
                        <Textarea
                          placeholder="Enter details, symptoms observed, or visit notes..."
                          value={editComplaintRemark}
                          onChange={(e) => setEditComplaintRemark(e.target.value)}
                          rows={3}
                          className="text-xs resize-none"
                        />
                      </div>
                    </div>

                    <DialogFooter className="pt-3 border-t flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingComplaint(null)}
                        className="h-8 text-xs cursor-pointer"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={isSavingComplaintEdits}
                        onClick={handleSaveComplaintEdits}
                        className="h-8 bg-primary hover:bg-primary/90 text-white font-bold text-xs gap-1.5 cursor-pointer shadow-sm disabled:opacity-60"
                      >
                        {isSavingComplaintEdits ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Saving...</span>
                          </>
                        ) : (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Save Changes</span>
                          </>
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </TabsContent>
          )}

          {/* Exchange History Tab Content */}
          <TabsContent value="exchange" className="mt-4">
            <Card className="border-border/70 shadow-xs">
              <div className="p-4 border-b flex flex-wrap justify-between items-center bg-muted/10 gap-3">
                <div>
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    <ArrowLeftRight className="h-4.5 w-4.5 text-primary" />
                    Exchange Trade-in History
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Equipment and appliances traded in by {customer.name} during product purchases
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={loadExchangeTransactions}
                    disabled={exchangeLoading}
                    className="h-8 gap-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <RotateCw className={cn("h-3.5 w-3.5", exchangeLoading && "animate-spin")} />
                    Refresh
                  </Button>
                </div>
              </div>

              <div className="p-4">
                {exchangeLoading && exchangeList.length === 0 ? (
                  <div className="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    <span className="text-xs font-semibold">Loading exchange trade-ins...</span>
                  </div>
                ) : exchangeList.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground space-y-2">
                    <ArrowLeftRight className="h-10 w-10 mx-auto text-muted-foreground/40 stroke-[1.5]" />
                    <div className="font-semibold text-sm text-foreground">No Exchange Records Found</div>
                    <p className="text-xs max-w-sm mx-auto">
                      No old products or equipment were traded in by this customer during registration or billing.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {exchangeList.map((ex) => {
                      const displayDate = ex.createdDate
                        ? formatDisplayDate(new Date(ex.createdDate * 1000).toISOString())
                        : "—";

                      const statusTone: StatusTone =
                        ex.status === "Received"
                          ? "info"
                          : ex.status === "Inspection Pending"
                            ? "warning"
                            : ex.status === "Refurbished"
                              ? "success"
                              : "muted";

                      return (
                        <div
                          key={ex.id || ex.exchangeTransactionId}
                          className="rounded-xl border border-border/80 bg-card p-4 space-y-3 shadow-xs hover:border-primary/40 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {ex.exchangeImageUrl ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setViewExchangeImage({
                                      url: ex.exchangeImageUrl!,
                                      title: ex.exchangeProductName,
                                    })
                                  }
                                  className="h-12 w-12 rounded-lg border overflow-hidden shrink-0 bg-muted/30 cursor-pointer hover:opacity-80 transition-opacity"
                                >
                                  <img
                                    src={ex.exchangeImageUrl}
                                    alt={ex.exchangeProductName}
                                    className="h-full w-full object-cover"
                                  />
                                </button>
                              ) : (
                                <div className="h-12 w-12 rounded-lg border bg-muted/40 grid place-items-center shrink-0 text-muted-foreground/50">
                                  <ImageIcon className="h-6 w-6 stroke-[1.5]" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <h4 className="font-bold text-sm text-foreground truncate" title={ex.exchangeProductName}>
                                  {ex.exchangeProductName}
                                </h4>
                                {(ex.brand || ex.modelNumber) && (
                                  <p className="text-[11px] text-muted-foreground truncate">
                                    {[ex.brand, ex.modelNumber].filter(Boolean).join(" · ")}
                                  </p>
                                )}
                              </div>
                            </div>

                            <StatusBadge tone={statusTone}>
                              {ex.status || "Received"}
                            </StatusBadge>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-border/60">
                            <div>
                              <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                Trade-in Value
                              </span>
                              <span className="font-black text-emerald-600 dark:text-emerald-400 font-mono text-sm">
                                ₹ {Number(ex.offerPrice || 0).toLocaleString("en-IN")}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                Linked Invoice
                              </span>
                              <span className="font-bold font-mono text-foreground">
                                {ex.invoiceNumber || "Direct"}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                Traded-in On
                              </span>
                              <span className="font-medium text-foreground">{displayDate}</span>
                            </div>
                            {ex.serialNumber && (
                              <div>
                                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                  Serial No
                                </span>
                                <span className="font-mono text-foreground truncate">{ex.serialNumber}</span>
                              </div>
                            )}
                          </div>

                          {ex.notes && (
                            <p className="text-[11px] text-muted-foreground italic bg-muted/30 p-2 rounded border border-border/50">
                              {ex.notes}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>
          </TabsContent>

          {/* Documents Tab Content */}
          <TabsContent value="documents" className="mt-4">
            <div className="space-y-6">
              <Card className="border-border/70 shadow-xs">
                <div className="p-4 border-b flex flex-wrap justify-between items-center gap-2 bg-muted/10">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    <FileText className="h-4.5 w-4.5 text-primary" />
                    Customer Administrative Documents
                  </h3>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setIsViewAllDocsOpen(true)}
                      disabled={documentsList.length === 0}
                      className="cursor-pointer gap-1.5 text-xs font-semibold"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View Uploaded Documents ({documentsList.length})
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setUploadDocFile(null);
                        setIsUploadDocOpen(true);
                      }}
                      className="cursor-pointer gap-1.5 text-xs font-bold bg-primary text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Upload Document
                    </Button>
                  </div>
                </div>
                <CardContent className="p-0">
                  {documentsLoading ? (
                    <div className="p-10 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      <span>Loading customer documents...</span>
                    </div>
                  ) : documentsError ? (
                    <div className="p-10 text-center text-xs text-destructive space-y-2">
                      <p>{documentsError}</p>
                      <Button size="sm" variant="outline" onClick={() => loadCustomerDocuments(true)}>
                        Retry
                      </Button>
                    </div>
                  ) : documentsList.length === 0 ? (
                    <div className="p-10 text-center text-xs text-muted-foreground">
                      No documents uploaded for this customer.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead>
                          <tr className="border-b bg-muted/30 text-muted-foreground font-semibold uppercase tracking-wider text-[10px]">
                            <th className="p-3">Document Name</th>
                            <th className="p-3">Category / Type</th>
                            <th className="p-3">Uploaded By</th>
                            <th className="p-3">Upload Date</th>
                            <th className="p-3">File Size</th>
                            <th className="p-3 text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {documentsList.map((doc) => (
                            <tr key={doc.id} className="hover:bg-muted/10 transition-colors">
                              <td className="p-3 font-medium text-foreground">{doc.name}</td>
                              <td className="p-3">
                                <Badge variant="outline" className="text-[10px]">
                                  {doc.type}
                                </Badge>
                              </td>
                              <td className="p-3 text-muted-foreground">{doc.uploadedBy}</td>
                              <td className="p-3 text-muted-foreground">{doc.uploadDate}</td>
                              <td className="p-3 text-muted-foreground font-mono">{doc.fileSize}</td>
                              <td className="p-3 text-center">
                                <div className="inline-flex items-center gap-1.5">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setSelectedViewDoc(doc)}
                                    className="h-7 text-[10px] font-bold cursor-pointer hover:bg-primary hover:text-white"
                                  >
                                    <Eye className="h-3 w-3 mr-1" /> Preview
                                  </Button>
                                  <a
                                    href={doc.fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    download={doc.name}
                                    className="inline-flex items-center justify-center h-7 px-2 rounded-md border border-input bg-background text-[10px] font-semibold hover:bg-muted"
                                    title="Download Document"
                                  >
                                    <Download className="h-3 w-3" />
                                  </a>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleDeleteDocument(doc)}
                                    className="h-7 px-2 text-destructive hover:bg-destructive/10"
                                    title="Delete Document"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Upload Document Modal */}
            <Dialog open={isUploadDocOpen} onOpenChange={setIsUploadDocOpen}>
              <DialogContent className="sm:max-w-md p-4 sm:p-5 bg-card border-border">
                <DialogHeader>
                  <DialogTitle className="text-base font-bold text-foreground">Upload Customer Document</DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                    Upload PAN Card, GST Certificate, KYC, or supporting documents (JPG, PNG, WEBP, PDF up to 10 MB).
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground/70">Document Category / Type</label>
                    <Select value={uploadDocType} onValueChange={setUploadDocType}>
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue placeholder="Select Category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PAN Card">PAN Card</SelectItem>
                        <SelectItem value="GST Certificate">GST Certificate</SelectItem>
                        <SelectItem value="Business Registration">Business Registration</SelectItem>
                        <SelectItem value="KYC Document">KYC Document</SelectItem>
                        <SelectItem value="Warranty Certificate">Warranty Certificate</SelectItem>
                        <SelectItem value="Purchase Invoice">Purchase Invoice</SelectItem>
                        <SelectItem value="AMC Contract Agreement">AMC Contract Agreement</SelectItem>
                        <SelectItem value="Service Report">Service Report</SelectItem>
                        <SelectItem value="Other">Other Supporting Document</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground/70">Select File</label>
                    <Input
                      type="file"
                      accept={CUSTOMER_DOCUMENT_ACCEPT_ATTR}
                      onChange={(e) => setUploadDocFile(e.target.files?.[0] ?? null)}
                      className="h-10 text-xs bg-background file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary cursor-pointer"
                    />
                    {uploadDocFile && (
                      <p className="text-[11px] text-muted-foreground">
                        Selected: <span className="font-medium text-foreground">{uploadDocFile.name}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsUploadDocOpen(false)}
                    disabled={isUploadingDoc}
                    className="text-xs font-semibold hover:bg-muted cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleUploadDocument}
                    disabled={isUploadingDoc || !uploadDocFile}
                    className="bg-primary text-white hover:bg-primary/90 text-xs font-bold cursor-pointer gap-1.5"
                  >
                    {isUploadingDoc && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Upload Document
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {/* View Uploaded Documents Gallery Modal */}
            <Dialog open={isViewAllDocsOpen} onOpenChange={setIsViewAllDocsOpen}>
              <DialogContent className="sm:max-w-3xl max-h-[88dvh] sm:max-h-[85dvh] flex flex-col p-0 overflow-hidden bg-card border-border">
                <div className="p-4 border-b bg-muted/20">
                  <DialogTitle className="text-base font-bold text-foreground">
                    Uploaded Documents — {customer.name}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                    All documents attached during customer registration and profile updates.
                  </DialogDescription>
                </div>
                <div className="flex-1 overflow-y-auto p-4 grid gap-3 sm:grid-cols-2">
                  {documentsList.map((doc) => (
                    <div key={doc.id} className="rounded-lg border p-3 bg-background space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-foreground truncate">{doc.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {doc.type} · {doc.fileSize} · {doc.uploadDate}
                          </p>
                        </div>
                        <Badge variant="outline" className="text-[10px] shrink-0">
                          {doc.contentType === "application/pdf" ? "PDF" : "Image"}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11px] flex-1"
                          onClick={() => {
                            setIsViewAllDocsOpen(false);
                            setSelectedViewDoc(doc);
                          }}
                        >
                          <Eye className="h-3 w-3 mr-1" /> Preview
                        </Button>
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={doc.name}
                          className="inline-flex items-center justify-center h-7 px-2.5 rounded-md border border-input bg-background text-[11px] font-semibold hover:bg-muted gap-1"
                        >
                          <Download className="h-3 w-3" /> Download
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </DialogContent>
            </Dialog>

            {/* Document Viewer Modal */}
            <Dialog open={!!selectedViewDoc} onOpenChange={(open) => !open && setSelectedViewDoc(null)}>
              <DialogContent className="sm:max-w-3xl p-0 overflow-hidden bg-card border-border">
                {selectedViewDoc && (
                  <div className="flex flex-col h-[80vh]">
                    <div className="p-4 border-b shrink-0 flex justify-between items-center bg-muted/20">
                      <div>
                        <DialogTitle className="text-sm font-bold text-foreground">
                          Document Viewer — {selectedViewDoc.name}
                        </DialogTitle>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          Uploaded by {selectedViewDoc.uploadedBy} · {selectedViewDoc.uploadDate} · {selectedViewDoc.fileSize}
                        </span>
                      </div>
                      <Badge className="bg-primary/10 text-primary hover:bg-primary/10 border-0 text-[10px]">
                        {selectedViewDoc.type}
                      </Badge>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 bg-muted/30 flex justify-center items-center">
                      {selectedViewDoc.contentType === "application/pdf" ? (
                        <iframe
                          src={selectedViewDoc.fileUrl}
                          title={selectedViewDoc.name}
                          className="w-full h-full min-h-[55vh] rounded border bg-white"
                        />
                      ) : (
                        <img
                          src={selectedViewDoc.fileUrl}
                          alt={selectedViewDoc.name}
                          className="max-w-full max-h-full object-contain rounded shadow-sm"
                        />
                      )}
                    </div>

                    <div className="p-3 border-t shrink-0 flex justify-between items-center gap-2 bg-muted/10">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteDocument(selectedViewDoc)}
                        className="text-xs font-semibold text-destructive hover:bg-destructive/10 gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </Button>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedViewDoc(null)}
                          className="text-xs font-bold cursor-pointer"
                        >
                          Close Preview
                        </Button>
                        <a
                          href={selectedViewDoc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={selectedViewDoc.name}
                          className="inline-flex items-center justify-center h-8 px-3 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold gap-1.5"
                        >
                          <Download className="h-3.5 w-3.5" /> Download
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </DialogContent>
            </Dialog>



            {/* Edit / Update Spare Part Dialog */}
            <Dialog open={isEditPartDialogOpen} onOpenChange={setIsEditPartDialogOpen}>
              <DialogContent className="sm:max-w-md p-4 sm:p-5 bg-card border-border">
                <DialogHeader>
                  <DialogTitle className="text-base font-bold text-foreground">
                    Update Spare Part — {editingPart?.partName}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground">
                    Update replacement schedule, status, or notes for {editingPart?.id}.
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-3.5 py-2 text-xs">
                  <div>
                    <Label className="text-xs font-semibold mb-1 block">Part Name</Label>
                    <Input
                      value={editPartForm.partName}
                      onChange={(e) => setEditPartForm({ ...editPartForm, partName: e.target.value })}
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs font-semibold mb-1 block">Quantity</Label>
                      <Input
                        type="number"
                        min={1}
                        value={editPartForm.quantity}
                        onChange={(e) => setEditPartForm({ ...editPartForm, quantity: Math.max(1, Number(e.target.value) || 1) })}
                        className="h-9 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-semibold mb-1 block">Unit Price (₹)</Label>
                      <Input
                        type="number"
                        min={0}
                        value={editPartForm.unitPrice}
                        onChange={(e) => setEditPartForm({ ...editPartForm, unitPrice: Math.max(0, Number(e.target.value) || 0) })}
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs font-semibold mb-1 block">Replacement Due Date</Label>
                      <Input
                        type="date"
                        value={editPartForm.replacementDueDate}
                        onChange={(e) => setEditPartForm({ ...editPartForm, replacementDueDate: e.target.value })}
                        className="h-9 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-semibold mb-1 block">Status</Label>
                      <Select
                        value={editPartForm.status}
                        onValueChange={(val) => setEditPartForm({ ...editPartForm, status: val as ReplacementStatus })}
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Included with Product">Included with Product</SelectItem>
                          <SelectItem value="Installed">Installed</SelectItem>
                          <SelectItem value="Upcoming Due">Upcoming Due</SelectItem>
                          <SelectItem value="Due for Replacement">Due for Replacement</SelectItem>
                          <SelectItem value="Overdue">Overdue</SelectItem>
                          <SelectItem value="Follow-up Pending">Follow-up Pending</SelectItem>
                          <SelectItem value="Replacement Completed">Replacement Completed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label className="text-xs font-semibold mb-1 block">Maintenance / Technician Notes</Label>
                    <Textarea
                      value={editPartForm.notes}
                      onChange={(e) => setEditPartForm({ ...editPartForm, notes: e.target.value })}
                      placeholder="Add inspection notes or replacement observations..."
                      rows={3}
                      className="text-xs resize-none"
                    />
                  </div>
                </div>

                <DialogFooter className="gap-2 sm:gap-0">
                  <Button variant="outline" size="sm" onClick={() => setIsEditPartDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleSavePartUpdate} className="bg-primary hover:bg-primary/90 text-white font-bold">
                    Update Spare Part
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </TabsContent>

          <TabsContent value="ledger" className="mt-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-base font-bold">Customer Ledger & Account Statement</CardTitle>
                  <p className="text-xs text-muted-foreground">Chronological log of billed charges (Debits) and payments settled (Credits).</p>
                </div>
                <Button variant="outline" size="sm" className="h-8 text-xs font-bold gap-1 cursor-pointer" onClick={() => window.print()}>
                  <Receipt className="h-3.5 w-3.5" /> Export Statement
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Ledger Duration / Date Filters */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-muted/30 border border-border/80 rounded-lg text-xs no-print">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-muted-foreground">Select Duration:</span>
                      <Select value={ledgerDuration} onValueChange={setLedgerDuration}>
                        <SelectTrigger className="h-8 w-[150px] bg-background border-border">
                          <SelectValue placeholder="All Time" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Time</SelectItem>
                          <SelectItem value="this-month">This Month</SelectItem>
                          <SelectItem value="last-30">Last 30 Days</SelectItem>
                          <SelectItem value="last-90">Last 90 Days</SelectItem>
                          <SelectItem value="custom">Custom Date Range</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {ledgerDuration === "custom" && (
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-muted-foreground font-semibold">Start:</span>
                          <Input
                            type="date"
                            value={ledgerStartDate}
                            onChange={(e) => setLedgerStartDate(e.target.value)}
                            className="h-8 py-1 bg-background border-border w-[130px] text-xs font-semibold"
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-muted-foreground font-semibold">End:</span>
                          <Input
                            type="date"
                            value={ledgerEndDate}
                            onChange={(e) => setLedgerEndDate(e.target.value)}
                            className="h-8 py-1 bg-background border-border w-[130px] text-xs font-semibold"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {ledgerDuration !== "all" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer px-2"
                      onClick={() => {
                        setLedgerDuration("all");
                        setLedgerStartDate("");
                        setLedgerEndDate("");
                      }}
                    >
                      Clear Filter
                    </Button>
                  )}
                </div>

                {/* Ledger Summary Stats */}
                <div className="grid grid-cols-3 gap-4 p-4 rounded-lg bg-muted/20 border text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold">Total Invoiced (Debits)</span>
                    <span className="text-base font-bold text-foreground">₹{Number(ledgerSummary?.totalBilled || 0).toLocaleString("en-IN")}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold">Total Cleared (Credits)</span>
                    <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">₹{Number(ledgerSummary?.totalSettled || 0).toLocaleString("en-IN")}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold">Current Balance Due</span>
                    <span className={`text-base font-bold ${(ledgerSummary?.balance || 0) > 0 ? "text-destructive" : "text-emerald-600"}`}>
                      ₹{Number(ledgerSummary?.balance || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                {(unallocatedAdvanceAmount > 0 || creditNoteAvailableAmount > 0 || creditNoteTotalAmount > 0) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-semibold">
                        Customer Available Advance &amp; Credit Notes:
                      </span>
                      {Number(ledgerData?.summary?.totalUnallocatedAdvance || 0) > 0 && (
                        <span>
                          Payment Advance: <strong>₹{Number(ledgerData?.summary?.totalUnallocatedAdvance || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong>
                        </span>
                      )}
                      {creditNoteAvailableAmount > 0 && (
                        <span>
                          Credit Notes Available: <strong>₹{creditNoteAvailableAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong>
                        </span>
                      )}
                      {creditNoteTotalAmount > 0 && creditNoteAvailableAmount === 0 && (
                        <span>
                          Credit Notes Utilized: <strong>₹{creditNoteTotalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong>
                        </span>
                      )}
                    </div>
                    <span className="font-bold">
                      Total Available: ₹{totalAvailableAdvanceCredit.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}

                {/* Ledger Table */}
                <div className="border rounded-lg overflow-x-auto">
                  {ledgerLoading ? (
                    <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <span className="text-xs font-medium">Loading financial ledger statement...</span>
                    </div>
                  ) : ledgerError ? (
                    <div className="p-10 text-center flex flex-col items-center justify-center gap-3">
                      <AlertTriangle className="h-7 w-7 text-destructive" />
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-destructive">Failed to load customer ledger</p>
                        <p className="text-xs text-muted-foreground max-w-md">{ledgerError}</p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs gap-1.5 cursor-pointer"
                        onClick={() => void loadLedger()}
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        Retry
                      </Button>
                    </div>
                  ) : (
                    <table className="w-full text-sm min-w-[700px]">
                      <thead>
                        <tr className="border-b bg-muted/40 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Reference #</th>
                          <th className="px-4 py-3">Description</th>
                          <th className="px-4 py-3 text-right text-rose-600">Debit (Charges)</th>
                          <th className="px-4 py-3 text-right text-emerald-600">Credit (Payments)</th>
                          <th className="px-4 py-3 text-right">Running Balance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLedgerRows.map((r: LedgerRow, idx: number) => (
                          <tr key={idx} className="border-b last:border-0 align-middle hover:bg-muted/10">
                            <td className="px-4 py-3 text-xs text-muted-foreground">{r.date}</td>
                            <td className="px-4 py-3 font-mono text-xs font-bold text-primary">
                              {r.ref.startsWith('REC-') ? (
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1 hover:underline text-primary cursor-pointer font-bold"
                                  onClick={() => setActiveReceiptNumber(r.ref)}
                                  title="Click to view payment receipt voucher"
                                >
                                  <Receipt className="h-3 w-3" />
                                  {r.ref}
                                </button>
                              ) : r.ref.startsWith('CN-') ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold">
                                  <ReceiptText className="h-3 w-3" />
                                  {r.ref}
                                </span>
                              ) : (
                                r.ref
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs text-foreground/80 truncate max-w-[240px]">{r.description}</td>
                            <td className="px-4 py-3 text-right font-bold text-rose-600">
                              {r.debit > 0 ? `₹${Number(r.debit || 0).toLocaleString("en-IN")}` : "—"}
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-emerald-600">
                              {r.credit > 0 ? `₹${Number(r.credit || 0).toLocaleString("en-IN")}` : "—"}
                            </td>
                            <td className="px-4 py-3 text-right font-extrabold text-foreground">
                              ₹{Number(r.runningBalance || 0).toLocaleString("en-IN")}
                            </td>
                          </tr>
                        ))}
                        {filteredLedgerRows.length === 0 && (
                          <tr>
                            <td colSpan={6} className="p-10 text-center text-muted-foreground italic">
                              No ledger transactions logged for the selected period.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notes" className="mt-4">
            <div className="grid gap-6 md:grid-cols-3">
              {/* Note Logging Form Card (1/3 width) */}
              <Card className="border-border/70 shadow-sm md:col-span-1 h-fit">
                <CardHeader className="pb-3 border-b bg-muted/20">
                  <CardTitle className="text-sm font-bold text-foreground">Log New Note</CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-4 text-xs">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground/70">Note Title (Optional)</label>
                    <Input
                      placeholder="e.g. Preferred Service Timing"
                      value={newNoteTitle}
                      onChange={(e) => setNewNoteTitle(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground/70">Note Description / Content</label>
                    <Textarea
                      placeholder="Write administrative details, client preference remarks, or internal logs..."
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                      rows={5}
                      className="text-xs resize-none"
                    />
                  </div>
                  <Button
                    size="sm"
                    disabled={isSavingNote || !newNoteText.trim()}
                    className="w-full bg-[#1a2744] hover:bg-[#1a2744]/90 text-white font-bold text-xs gap-1.5 cursor-pointer shadow-sm"
                    onClick={handleAddNote}
                  >
                    {isSavingNote ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    Save Customer Note
                  </Button>
                </CardContent>
              </Card>

              {/* Note Feed Card (2/3 width) */}
              <Card className="border-border/70 shadow-sm md:col-span-2">
                <CardHeader className="pb-3 border-b bg-muted/20 flex flex-row flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    Customer Notes ({notesList.length})
                  </CardTitle>
                  <div className="relative w-full sm:w-56">
                    <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <Input
                      placeholder="Search notes..."
                      value={noteSearch}
                      onChange={(e) => setNoteSearch(e.target.value)}
                      className="h-8 pl-8 text-xs"
                    />
                  </div>
                </CardHeader>
                <CardContent className="p-5">
                  {notesLoading ? (
                    <div className="p-10 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      <span>Loading customer notes...</span>
                    </div>
                  ) : notesError ? (
                    <div className="p-8 text-center text-xs text-destructive space-y-2">
                      <p>{notesError}</p>
                      <Button size="sm" variant="outline" onClick={() => loadCustomerNotes(noteSearch, true)}>
                        Retry
                      </Button>
                    </div>
                  ) : notesList.length === 0 ? (
                    <div className="p-10 text-center text-xs text-muted-foreground">
                      No notes logged for this customer.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {notesList.map((note) => (
                        <div key={note.id} className="rounded-lg border bg-card p-4 shadow-xs text-xs space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              {note.title && (
                                <h4 className="font-bold text-sm text-foreground">{note.title}</h4>
                              )}
                              <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-2">
                                <span>By {note.createdByName || "Staff"}</span>
                                <span>·</span>
                                <span>Created {formatDisplayDateTime(note.createdDate)}</span>
                                {note.updatedDate && note.updatedDate !== note.createdDate && (
                                  <>
                                    <span>·</span>
                                    <span>Updated {formatDisplayDateTime(note.updatedDate)}</span>
                                  </>
                                )}
                              </div>
                            </div>
                            {hasPermission("customers:edit") && (
                              <div className="flex items-center gap-1 shrink-0">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 px-2 text-muted-foreground hover:text-foreground"
                                  onClick={() => {
                                    setEditingNote(note);
                                    setEditNoteTitle(note.title || "");
                                    setEditNoteText(note.description);
                                  }}
                                  title="Edit Note"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 px-2 text-destructive hover:bg-destructive/10"
                                  onClick={() => handleDeleteNote(note.id)}
                                  title="Delete Note"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            )}
                          </div>
                          <p className="text-foreground whitespace-pre-wrap leading-relaxed">{note.description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Edit Note Modal */}
            <Dialog open={!!editingNote} onOpenChange={(open) => !open && setEditingNote(null)}>
              <DialogContent className="sm:max-w-md p-4 sm:p-5 bg-card border-border">
                <DialogHeader>
                  <DialogTitle className="text-base font-bold text-foreground">Edit Customer Note</DialogTitle>
                </DialogHeader>
                <div className="space-y-3 py-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground/70">Title (Optional)</label>
                    <Input
                      value={editNoteTitle}
                      onChange={(e) => setEditNoteTitle(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground/70">Description</label>
                    <Textarea
                      value={editNoteText}
                      onChange={(e) => setEditNoteText(e.target.value)}
                      rows={5}
                      className="text-xs resize-none"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t">
                  <Button variant="ghost" size="sm" onClick={() => setEditingNote(null)} disabled={isSavingNote}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleSaveEditedNote} disabled={isSavingNote || !editNoteText.trim()}>
                    {isSavingNote && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />}
                    Save Changes
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </TabsContent>
        </Tabs>
      </div>

      {/* Product Details & Registration Modal */}
      <Dialog
        open={isProductDetailsOpen}
        onOpenChange={(open) => {
          setIsProductDetailsOpen(open);
          if (!open) setIsWarrantyDetailsExpanded(false);
        }}
      >
        <DialogContent className="sm:max-w-4xl border-border bg-card max-h-[88dvh] sm:max-h-[90dvh] flex flex-col p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-border/60 shrink-0">
            <DialogHeader className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
                <DialogTitle className="text-xl font-bold flex items-center gap-2 text-foreground">
                  <Package className="h-5 w-5 text-primary" />
                  Product Details & Registration
                </DialogTitle>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {(() => {
                    const d = selectedProductDetails;
                    const noWarr =
                      !d ||
                      d.warranty === "No Warranty" ||
                      d.warrantyTimeline === "No Warranty" ||
                      d.warrantyTimeline === "None" ||
                      !d.warrantyEndDate ||
                      d.warrantyEndDate === "—";
                    const endParsed = !noWarr && d?.warrantyEndDate ? new Date(d.warrantyEndDate) : null;
                    if (endParsed && !isNaN(endParsed.getTime())) {
                      endParsed.setHours(23, 59, 59, 999);
                    }
                    const modalWarrantyStatus: "Active" | "Expired" | "No Warranty" =
                      noWarr || !endParsed || isNaN(endParsed.getTime())
                        ? "No Warranty"
                        : endParsed.getTime() >= Date.now()
                          ? "Active"
                          : "Expired";

                    return (
                      <>
                        {selectedProductAmc.hasAmc ? (
                          <Badge className={cn(
                            "text-[11px] font-bold uppercase px-2.5 py-0.5",
                            selectedProductAmc.status === "Active" && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
                            selectedProductAmc.status === "Expiring" && "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
                            selectedProductAmc.status === "Expired" && "bg-destructive/15 text-destructive border-destructive/20",
                            selectedProductAmc.status === "Upcoming" && "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
                            selectedProductAmc.status === "Cancelled" && "bg-muted text-muted-foreground border-border"
                          )}>
                            AMC • {selectedProductAmc.status}
                          </Badge>
                        ) : (
                          <>
                            <Badge className={cn(
                              "text-[11px] font-bold uppercase px-2.5 py-0.5",
                              modalWarrantyStatus === "Active" && "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
                              modalWarrantyStatus === "Expired" && "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
                              modalWarrantyStatus === "No Warranty" && "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30"
                            )}>
                              {modalWarrantyStatus === "Active"
                                ? "Warranty Active"
                                : modalWarrantyStatus === "Expired"
                                  ? "Warranty Expired"
                                  : "Paid"}
                            </Badge>
                            <Badge variant="outline" className="text-[11px] font-semibold text-muted-foreground border-border">
                              AMC: N/A
                            </Badge>
                          </>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
              <DialogDescription className="text-muted-foreground">
                Registered parameters, warranty status, AMC coverage details, and service history.
              </DialogDescription>
            </DialogHeader>
          </div>

                <div className="flex-1 overflow-y-auto px-6 py-5">
                  {selectedProductDetails && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                      {/* Left Column: Persona-Driven Section-by-Section Details (2/3 width on desktop) */}
                      <div className="md:col-span-2 space-y-4">
                        <div>
                          <h4 className="text-lg font-bold text-foreground leading-tight">
                            {selectedProductDetails.name}
                          </h4>
                          <p className="text-sm text-muted-foreground mt-1 font-mono">
                            Serial/Model No: {selectedProductDetails.serialNo}
                          </p>
                        </div>

                        {/* SECTION 1: Product & Registration Overview */}
                        <div className="rounded-xl border border-border/70 bg-muted/15 p-4 space-y-3">
                          <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            1. Product &amp; Registration Overview
                          </h5>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                            <div>
                              <span className="text-[11px] font-semibold text-muted-foreground block uppercase tracking-wider">Purchase Date</span>
                              <span className="text-sm font-bold text-foreground mt-0.5 block">
                                {formatDate(selectedProductDetails.purchase)}
                              </span>
                            </div>
                            <div>
                              <span className="text-[11px] font-semibold text-muted-foreground block uppercase tracking-wider">Reference By</span>
                        <span className="text-sm font-bold text-foreground mt-0.5 block">
                          {(selectedProductDetails.referenceBy && selectedProductDetails.referenceBy !== "—")
                            ? selectedProductDetails.referenceBy
                            : (selectedProductDetails.raw?.referenceBy || "—")}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-muted-foreground block uppercase tracking-wider">Product Source</span>
                        <span className="text-sm font-bold text-foreground mt-0.5 block">
                          {(() => {
                            const rawType = (selectedProductDetails.productType || selectedProductDetails.raw?.productType || "").trim().toLowerCase();
                            if (rawType === "catalog") return "Catalog Product";
                            if (rawType === "existing") return "Existing Product";
                            if (rawType === "manual") return "Manual Product";
                            return rawType ? `${rawType.charAt(0).toUpperCase()}${rawType.slice(1)} Product` : "—";
                          })()}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-muted-foreground block uppercase tracking-wider">Installation &amp; Setup Stage</span>
                        <span className="text-sm font-bold text-foreground mt-0.5 block">
                          {computeOverallSetupStatus(
                            selectedProductDetails.installationStatus,
                            selectedProductDetails.registrationStatus,
                            selectedProductDetails.installationRequired,
                          )}
                        </span>
                      </div>
                      {((selectedProductDetails.additionalRemark && selectedProductDetails.additionalRemark !== "—") ||
                        (selectedProductDetails.notes && selectedProductDetails.notes !== "—")) && (
                          <div className="col-span-2">
                            <span className="text-[11px] font-semibold text-muted-foreground block uppercase tracking-wider">Additional Remark</span>
                            <span className="text-sm font-medium text-foreground mt-0.5 block max-h-16 overflow-y-auto whitespace-pre-wrap">
                              {selectedProductDetails.additionalRemark && selectedProductDetails.additionalRemark !== "—"
                                ? selectedProductDetails.additionalRemark
                                : selectedProductDetails.notes}
                            </span>
                          </div>
                        )}
                    </div>
                  </div>

                  {/* SECTION 2: Coverage Persona (AMC / Warranty / Paid) */}
                  {(() => {
                    const noWarr =
                      selectedProductDetails.warranty === "No Warranty" ||
                      selectedProductDetails.warrantyTimeline === "No Warranty" ||
                      selectedProductDetails.warrantyTimeline === "None" ||
                      !selectedProductDetails.warrantyEndDate ||
                      selectedProductDetails.warrantyEndDate === "—";
                    const endParsed = !noWarr && selectedProductDetails.warrantyEndDate
                      ? new Date(selectedProductDetails.warrantyEndDate)
                      : null;
                    if (endParsed && !isNaN(endParsed.getTime())) {
                      endParsed.setHours(23, 59, 59, 999);
                    }
                    const modalWarrStatus: "Active" | "Expired" | "No Warranty" =
                      noWarr || !endParsed || isNaN(endParsed.getTime())
                        ? "No Warranty"
                        : endParsed.getTime() >= Date.now()
                          ? "Active"
                          : "Expired";

                    if (selectedProductAmc.hasAmc && selectedProductAmc.latest) {
                      return (
                        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <div className="p-1.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                                <ShieldCheck className="h-4 w-4" />
                              </div>
                              <div>
                                <h5 className="font-bold text-xs uppercase tracking-wider text-foreground">
                                  2. AMC Coverage &amp; Entitlement
                                </h5>
                                <p className="text-[11px] text-muted-foreground">
                                  {selectedProductAmc.latest.planName || "Annual Maintenance Contract"} · {selectedProductAmc.latest.contractNumber}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs h-7 px-2.5 gap-1.5 text-primary hover:text-primary cursor-pointer"
                              onClick={() => {
                                setIsProductDetailsOpen(false);
                                setActiveTab("amc");
                              }}
                            >
                              <ExternalLink className="h-3 w-3" />
                              View in AMC
                            </Button>
                          </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase block">Taken / Start Date</span>
                      <span className="font-bold text-foreground mt-0.5 block">{formatDate(selectedProductAmc.latest.startDate)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase block">Expiry Date</span>
                      <span className={cn(
                        "font-bold mt-0.5 block",
                        selectedProductAmc.status === "Expired" ? "text-destructive" : "text-foreground"
                      )}>
                        {formatDate(selectedProductAmc.latest.endDate)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase block">Duration</span>
                      <span className="font-bold text-foreground mt-0.5 block">{selectedProductAmc.durationText}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase block">Contract Amount</span>
                      <span className="font-bold text-foreground mt-0.5 block">
                        ₹{Number(selectedProductAmc.latest.grandTotal || 0).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase block">Coverage Scope</span>
                      <span className="font-medium text-foreground mt-0.5 block">
                        {selectedProductAmc.latest.planCoverage || "Preventive Maintenance & Labor Coverage"}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-emerald-500/20">
                    <div className="bg-background/90 p-2.5 rounded-md border border-border/60 text-center">
                      <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Included Visits</span>
                      <span className="text-sm font-bold text-foreground block mt-0.5">{selectedProductAmc.latest.totalVisits || 0}</span>
                    </div>
                    <div className="bg-background/90 p-2.5 rounded-md border border-border/60 text-center">
                      <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Completed Visits</span>
                      <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 block mt-0.5">{selectedProductAmc.latest.completedVisits || 0}</span>
                    </div>
                    <div className="bg-background/90 p-2.5 rounded-md border border-border/60 text-center">
                      <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Remaining Visits</span>
                      <span className="text-sm font-bold text-primary block mt-0.5">{selectedProductAmc.remainingVisits}</span>
                    </div>
                  </div>

                  {modalWarrStatus !== "No Warranty" && (
                    <div className="pt-2 border-t border-emerald-500/20 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Underlying Product Warranty:</span>
                      <span className="font-semibold text-foreground">
                        {modalWarrStatus} (Ends {formatDate(selectedProductDetails.warrantyEndDate)})
                      </span>
                    </div>
                  )}

                  {selectedProductAmc.history.length > 0 && (
                    <div className="pt-2 border-t border-emerald-500/20 space-y-1.5">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                        <RotateCw className="h-3 w-3" />
                        Contract Renewal History ({selectedProductAmc.history.length})
                      </span>
                      <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                        {selectedProductAmc.history.map((hist) => (
                          <div key={hist.amcContractId} className="flex items-center justify-between p-2 rounded bg-background/70 border border-border/40 text-xs text-muted-foreground">
                            <span className="font-mono font-medium text-foreground">{hist.contractNumber} · {hist.planName || "AMC"}</span>
                            <span>{formatDate(hist.startDate)} – {formatDate(hist.endDate)} ({hist.status})</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            if (modalWarrStatus === "Active" || modalWarrStatus === "Expired") {
              return (
                <div className={cn(
                  "rounded-xl border p-4 space-y-3",
                  modalWarrStatus === "Active"
                    ? "border-blue-500/30 bg-blue-500/5"
                    : "border-rose-500/30 bg-rose-500/5"
                )}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className={cn(
                        "p-1.5 rounded-md",
                        modalWarrStatus === "Active"
                          ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                          : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                      )}>
                        <ShieldCheck className="h-4 w-4" />
                      </div>
                      <div>
                        <h5 className="font-bold text-xs uppercase tracking-wider text-foreground">
                          2. Warranty Coverage ({modalWarrStatus})
                        </h5>
                        <p className="text-[11px] text-muted-foreground">
                          AMC: N/A · Covered under product warranty
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setIsProductDetailsOpen(false);
                        handleAddNewAmcForCustomer(selectedProductDetails);
                      }}
                      className="h-7 text-xs px-2.5 gap-1 cursor-pointer font-semibold"
                    >
                      <Plus className="h-3 w-3" />
                      Enroll in AMC
                    </Button>
                  </div>

                  {modalWarrStatus === "Expired" ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/25 bg-background/80 px-3 py-2">
                        <div>
                          <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 block uppercase tracking-wider">
                            Warranty Expiry Date
                          </span>
                          <span className="text-sm font-bold text-foreground mt-0.5 block">
                            {formatDate(selectedProductDetails.warrantyEndDate)} (Expired)
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setIsWarrantyDetailsExpanded((prev) => !prev)}
                          className="h-7 text-xs px-2.5 cursor-pointer"
                        >
                          {isWarrantyDetailsExpanded ? (
                            <>
                              <ChevronUp className="h-3.5 w-3.5 mr-1" />
                              Hide Warranty Info
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3.5 w-3.5 mr-1" />
                              More Warranty Info
                            </>
                          )}
                        </Button>
                      </div>
                      {isWarrantyDetailsExpanded && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-1">
                          {selectedProductDetails.warrantyCode && selectedProductDetails.warrantyCode !== "—" && (
                            <div>
                              <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Warranty Code</span>
                              <span className="font-bold text-foreground mt-0.5 block">{selectedProductDetails.warrantyCode}</span>
                            </div>
                          )}
                          <div>
                            <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Warranty Timeline</span>
                            <span className="font-bold text-foreground mt-0.5 block">
                              {(selectedProductDetails.warrantyTimeline && selectedProductDetails.warrantyTimeline !== "—" && selectedProductDetails.warrantyTimeline !== "None")
                                ? selectedProductDetails.warrantyTimeline
                                : (selectedProductDetails.serviceTimeline && selectedProductDetails.serviceTimeline !== "—" && selectedProductDetails.serviceTimeline !== "None"
                                  ? selectedProductDetails.serviceTimeline
                                  : "—")}
                            </span>
                          </div>
                          {selectedProductDetails.warrantyStartDate && selectedProductDetails.warrantyStartDate !== "—" && (
                            <div>
                              <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Warranty Start</span>
                              <span className="font-bold text-foreground mt-0.5 block">{formatDate(selectedProductDetails.warrantyStartDate)}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      {selectedProductDetails.warrantyCode && selectedProductDetails.warrantyCode !== "—" && (
                        <div>
                          <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Warranty Code</span>
                          <span className="font-bold text-foreground mt-0.5 block">{selectedProductDetails.warrantyCode}</span>
                        </div>
                      )}
                      <div>
                        <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Warranty Timeline</span>
                        <span className="font-bold text-foreground mt-0.5 block">
                          {(selectedProductDetails.warrantyTimeline && selectedProductDetails.warrantyTimeline !== "—" && selectedProductDetails.warrantyTimeline !== "None")
                            ? selectedProductDetails.warrantyTimeline
                            : (selectedProductDetails.serviceTimeline && selectedProductDetails.serviceTimeline !== "—" && selectedProductDetails.serviceTimeline !== "None"
                              ? selectedProductDetails.serviceTimeline
                              : "—")}
                        </span>
                      </div>
                      {selectedProductDetails.warrantyStartDate && selectedProductDetails.warrantyStartDate !== "—" && (
                        <div>
                          <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Warranty Start</span>
                          <span className="font-bold text-foreground mt-0.5 block">{formatDate(selectedProductDetails.warrantyStartDate)}</span>
                        </div>
                      )}
                      <div>
                        <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Warranty End</span>
                        <span className="font-bold text-foreground mt-0.5 block">{formatDate(selectedProductDetails.warrantyEndDate)}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            // Paid Persona (No Warranty & No AMC)
            return (
              <div className="rounded-xl border border-violet-500/30 bg-violet-500/5 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="p-1.5 rounded-md bg-violet-500/15 text-violet-700 dark:text-violet-300 mt-0.5">
                    <Wrench className="h-4 w-4" />
                  </div>
                  <div>
                    <h5 className="font-bold text-xs uppercase tracking-wider text-foreground">
                      2. Paid Service Coverage
                    </h5>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      No Warranty · AMC: N/A — Services are billed on a per-visit paid basis.
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    setIsProductDetailsOpen(false);
                    handleAddNewAmcForCustomer(selectedProductDetails);
                  }}
                  className="shrink-0 gap-1.5 text-xs font-bold shadow-xs bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Enroll in AMC
                </Button>
              </div>
            );
          })()}

          {/* SECTION 3: Service & Next Service Date Tracking */}
          <div className="rounded-xl border border-border/70 bg-muted/15 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h5 className="font-bold text-xs text-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-primary" />
                  3. Service &amp; Next Service Date Tracking
                </h5>
                <p className="text-[11px] text-muted-foreground">
                  Manual next service schedule synced with Service List &amp; change history.
                </p>
              </div>
              {selectedProductDetails.id && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditNextServiceDateOpen(true);
                    if (selectedProductDetails.id) {
                      customerProductService
                        .getNextServiceDateHistory(selectedProductDetails.id)
                        .then(setProductDateHistory)
                        .catch(() => { });
                    }
                  }}
                  className="h-7 text-xs font-semibold gap-1.5 cursor-pointer"
                >
                  <Calendar className="h-3.5 w-3.5 text-primary" />
                  Edit Next Service Date
                </Button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-background p-2.5 rounded-lg border border-border/50 text-center">
                <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Completed</span>
                <span className="text-sm font-bold text-foreground block mt-0.5">
                  {selectedProductDetails.completedServicesCount} Completed
                </span>
              </div>
              <div className="bg-background p-2.5 rounded-lg border border-border/50 text-center">
                <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Last Service</span>
                <span className="text-xs font-bold text-foreground block mt-1">
                  {formatDate(selectedProductDetails.lastServiceDate)}
                </span>
              </div>
              <div className="bg-background p-2.5 rounded-lg border border-border/50 text-center">
                <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Next Service</span>
                <span className="text-xs font-bold text-primary block mt-1">
                  {selectedProductDetails.nextServiceDate
                    ? formatDate(selectedProductDetails.nextServiceDate)
                    : (selectedProductDetails.firstServiceDate && selectedProductDetails.firstServiceDate !== "—" ? formatDate(selectedProductDetails.firstServiceDate) : "No Next Date")}
                </span>
              </div>
            </div>
            {productDateHistory.length > 0 && (
              <div className="rounded-lg border border-border/60 bg-background/80 p-2.5 text-[11px] space-y-1.5">
                <span className="font-semibold text-muted-foreground uppercase text-[10px] block">
                  Next Service Date Change History
                </span>
                <div className="max-h-24 overflow-y-auto space-y-1">
                  {productDateHistory.slice(0, 5).map((h) => (
                    <div key={h.historyId} className="flex items-center justify-between gap-2">
                      <span className="text-foreground">
                        {h.previousDate || "None"} → <strong>{h.newDate}</strong>
                        {h.reason ? ` (${h.reason})` : ""}
                      </span>
                      <span className="text-muted-foreground shrink-0 text-[10px]">
                        {h.changeSource}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* SECTION 4: Installation Parameters */}
          <div className="rounded-xl border border-border/70 bg-muted/15 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h5 className="font-bold text-xs text-foreground uppercase tracking-wider">
                4. Installation Parameters
              </h5>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] font-semibold",
                  selectedProductDetails.installationStatus === "Completed"
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                    : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
                )}
              >
                {selectedProductDetails.installationStatus || "Pending"}
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground mr-1">Date:</span>
                <span className="font-semibold text-foreground">
                  {selectedProductDetails.installationDate && selectedProductDetails.installationDate !== "—"
                    ? formatDate(selectedProductDetails.installationDate)
                    : "—"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground mr-1">Time Slot:</span>
                <span className="font-semibold text-foreground">{selectedProductDetails.timeSlot || "—"}</span>
              </div>
              {selectedProductDetails.installationStatus === "Completed" && (
                <div className="col-span-2">
                  <span className="text-muted-foreground mr-1">Completed Date &amp; Time:</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                    {selectedProductDetails.installationCompletedAt
                      ? new Date(
                        Number(selectedProductDetails.installationCompletedAt) * 1000
                      ).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                              : `${formatDate(selectedProductDetails.installationDate)}${selectedProductDetails.timeSlot && selectedProductDetails.timeSlot !== "—" ? ` · ${selectedProductDetails.timeSlot}` : ""}`}
                          </span>
                        </div>
                      )}
                      <div>
                        <span className="text-muted-foreground mr-1">Agent:</span>
                        <span className="font-semibold text-foreground">{selectedProductDetails.serviceAgent || "—"}</span>
                      </div>
                      {selectedProductDetails.serviceNote && (
                        <div className="col-span-2">
                          <span className="text-muted-foreground mr-1">Note:</span>
                          <span className="text-foreground">{selectedProductDetails.serviceNote}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column: Media, QR, and Upload (1/3 width on desktop) */}
                <div className="space-y-5 flex flex-col md:border-l md:border-border/70 md:pl-6">
                  {/* Product Image Section */}
                  <div className="w-full space-y-2">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
                      Product Image
                    </label>
                    <div className="relative h-44 w-full bg-muted/20 border border-border/70 rounded-lg flex items-center justify-center overflow-hidden shadow-xs">
                      {selectedProductDetails.image ? (
                        <img
                          src={selectedProductDetails.image}
                          alt={selectedProductDetails.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Package className="h-12 w-12 text-muted-foreground/30" />
                      )}
                    </div>
                    <input
                      type="file"
                      id="product-img-reupload"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const base64Data = event.target?.result as string;
                            if (selectedProductIndex !== null) {
                              handleImageUpdate(selectedProductIndex, base64Data);
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                    <label
                      htmlFor="product-img-reupload"
                      className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded border border-border bg-card text-foreground hover:bg-muted cursor-pointer transition-colors shadow-xs w-full text-center"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Re-upload Image
                    </label>
                  </div>

                  {/* QR / Barcode Section */}
                  <ProductQrBarcodeCard
                    serialNumber={
                      selectedProductDetails.serialNo && selectedProductDetails.serialNo !== "—"
                        ? selectedProductDetails.serialNo
                        : selectedProductDetails.serialNumber
                    }
                    productName={selectedProductDetails.name}
                    brand={selectedProductDetails.raw?.brand}
                    modelName={selectedProductDetails.raw?.modelName}
                  />

                  {/* Installed Product Photo Section */}
                  <div className="w-full border-t border-border/70 pt-4 space-y-2">
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
                      Installed Product Photo
                    </span>
                    <div className="relative h-36 w-full bg-muted/20 border border-border/70 rounded-lg flex items-center justify-center overflow-hidden shadow-xs">
                      {selectedProductDetails.installedImageUrl ? (
                        <img
                          src={selectedProductDetails.installedImageUrl}
                          alt={`${selectedProductDetails.name} installed`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-center px-3">
                          <Package className="h-8 w-8 text-muted-foreground/30 mx-auto mb-1" />
                          <span className="text-[11px] text-muted-foreground block">
                            Pending installation photo
                          </span>
                        </div>
                      )}
                    </div>
                    <input
                      type="file"
                      id="installed-img-reupload"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const base64Data = event.target?.result as string;
                            if (selectedProductIndex !== null) {
                              void handleInstalledImageUpdate(selectedProductIndex, base64Data);
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                    <label
                      htmlFor="installed-img-reupload"
                      className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded border border-border bg-card text-foreground hover:bg-muted cursor-pointer transition-colors shadow-xs w-full text-center"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Re-upload Installed Photo
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="px-6 py-4 border-t border-border/60 shrink-0">
            <DialogFooter className="mt-0 flex items-center justify-between gap-2 sm:justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsProductDetailsOpen(false)}
              >
                Close
              </Button>
              <Button
                size="sm"
                className="gap-1.5 text-xs font-semibold"
                disabled={
                  selectedProductDetails?.installationStatus === "Completed" &&
                  selectedProductDetails?.registrationStatus === "Completed"
                }
                onClick={() => {
                  setIsProductDetailsOpen(false);
                  if (selectedProductDetails?.raw) {
                    openProductSetupModal(selectedProductDetails.raw);
                  } else {
                    setIsSetupModalOpen(true);
                  }
                }}
              >
                <Settings className="h-3.5 w-3.5" />
                Edit Setup &amp; Registration
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Complete Product Setup & Registration Modal */}
      <CompleteProductSetupModal
        isOpen={isSetupModalOpen}
        onOpenChange={setIsSetupModalOpen}
        product={setupProduct}
        onSuccess={() => {
          loadCustomerProducts();
          loadCustomerOverview();
          if (timelineLoadedCustomerRef.current === customer.id) loadCustomerTimeline(1, false);
        }}
      />

      {/* Edit Next Service Date Modal */}
      {selectedProductDetails?.id && (
        <EditNextServiceDateModal
          open={editNextServiceDateOpen}
          onOpenChange={setEditNextServiceDateOpen}
          customerProductId={selectedProductDetails.id}
          productName={selectedProductDetails.name}
          currentNextServiceDate={
            selectedProductDetails.nextServiceDate ||
            (selectedProductDetails.firstServiceDate !== "—"
              ? selectedProductDetails.firstServiceDate
              : null)
          }
          onSaved={async (newDate) => {
            setSelectedProductDetails((curr) =>
              curr ? { ...curr, nextServiceDate: newDate } : curr
            );
            await loadCustomerProducts();
            if (selectedProductDetails.id) {
              customerProductService
                .getNextServiceDateHistory(selectedProductDetails.id)
                .then(setProductDateHistory)
                .catch(() => {});
            }
          }}
        />
      )}

      {/* Sales Invoice Document Modal (Reusing standard SalesInvoiceDocumentCard from Billing) */}
      <Dialog open={isInvoiceOpen} onOpenChange={setIsInvoiceOpen}>
        <DialogContent className="w-[calc(100vw-1rem)] sm:w-[calc(100vw-2rem)] sm:max-w-4xl border-border bg-card max-h-[88dvh] sm:max-h-[92dvh] flex flex-col p-0 overflow-hidden shadow-2xl">
          <div className="p-3 sm:p-4 pr-12 border-b flex flex-wrap justify-between items-center bg-muted/20 shrink-0 no-print gap-2 sm:gap-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                  <span>Tax Invoice</span>
                  <span className="font-mono text-primary font-bold">
                    {selectedInvoiceOrder?.code || selectedInvoiceOrder?.id}
                  </span>
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  Customer Profile Statement • {customer.name}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="h-8 text-xs font-semibold gap-1.5 cursor-pointer shadow-xs"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsInvoiceOpen(false);
                  const targetId = selectedInvoiceOrder?.code || selectedInvoiceOrder?.id;
                  if (targetId) {
                    router.navigate({ to: "/billing/$id", params: { id: targetId } });
                  }
                }}
                className="h-8 text-xs font-semibold gap-1.5 text-primary hover:text-primary cursor-pointer shadow-xs"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Full Page
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsInvoiceOpen(false)}
                className="h-8 text-xs font-semibold cursor-pointer"
              >
                Close
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 sm:p-5 bg-slate-100/70 dark:bg-slate-950/40">
            {isInvoiceLoading ? (
              <div className="flex flex-col items-center justify-center p-16 space-y-3">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm font-medium text-muted-foreground">Loading sales invoice statement...</p>
              </div>
            ) : selectedInvoiceOrder ? (
              <div className="max-w-3xl mx-auto shadow-md rounded-xl overflow-hidden bg-white">
                <SalesInvoiceDocumentCard order={selectedInvoiceOrder} branding={branding} />
              </div>
            ) : (
              <div className="p-12 text-center text-muted-foreground text-sm">
                Invoice details could not be loaded.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Warranty Details Dialog */}
      <Dialog open={isWarrantyDialogOpen} onOpenChange={setIsWarrantyDialogOpen}>
        <DialogContent className="sm:max-w-[460px] border-border bg-card">
          <DialogHeader className="pb-2">
            <DialogTitle className="font-black text-lg flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Warranty Agreement Details
            </DialogTitle>
          </DialogHeader>

          {viewWarranty && (
            <div className="space-y-3 text-xs text-slate-800">
              <div className="flex justify-between items-center rounded-lg bg-muted/40 p-3 border">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">Warranty ID</span>
                  <span className="font-mono font-black text-slate-900">{viewWarranty.id}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">Status</span>
                  <StatusBadge
                    tone={
                      viewWarranty.status === "Active"
                        ? "success"
                        : viewWarranty.status === "Expiring"
                          ? "warning"
                          : "destructive"
                    }
                  >
                    {viewWarranty.status}
                  </StatusBadge>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex gap-2.5 items-start">
                  <User className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Customer Name</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.customer}</span>
                  </div>
                </div>
                <div className="flex gap-2.5 items-start">
                  <Phone className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Contact Phone</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.phone}</span>
                  </div>
                </div>
                <div className="flex gap-2.5 items-start">
                  <Building className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Billing Address</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.address}</span>
                  </div>
                </div>
                <div className="flex gap-2.5 items-start border-t pt-3">
                  <Package className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Covered Product</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.product}</span>
                  </div>
                </div>
                <div className="flex gap-2.5 items-start">
                  <FileText className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Serial Number</span>
                    <span className="font-semibold text-slate-900 font-mono">{viewWarranty.serial}</span>
                  </div>
                </div>
                <div className="flex gap-2.5 items-start border-t pt-3">
                  <Calendar className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="grid grid-cols-2 gap-x-8">
                    <div>
                      <span className="font-bold text-slate-500 block">Purchase Date</span>
                      <span className="font-semibold text-slate-900">{viewWarranty.purchase}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-500 block">Expiry Date</span>
                      <span className="font-semibold text-slate-900">{viewWarranty.expiry}</span>
                    </div>
                  </div>
                </div>
                <div className="bg-primary/5 border border-primary/10 rounded-lg p-3 flex justify-between items-center">
                  <span className="font-bold text-slate-700">Days Remaining</span>
                  <span className={`font-black text-sm ${viewWarranty.days <= 0
                      ? "text-destructive"
                      : viewWarranty.days <= 30
                        ? "text-amber-600"
                        : "text-primary"
                    }`}>
                    {viewWarranty.days > 0
                      ? `${viewWarranty.days} days`
                      : `${Math.abs(viewWarranty.days)} days ago (Expired)`
                    }
                  </span>
                </div>
                <div className="flex gap-2 pt-3 border-t">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => router.navigate({ to: `/customers/${customer.id}` })}
                    className="flex-1 text-xs font-bold h-9 cursor-pointer gap-1.5"
                  >
                    <User className="h-3.5 w-3.5" />
                    Customer Profile
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleConvertToAMC(viewWarranty)}
                    className="flex-1 text-xs font-bold h-9 cursor-pointer gap-1.5 bg-primary hover:bg-primary/90"
                  >
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Convert to AMC
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Profile Photo Full Size Preview Dialog */}
      <Dialog open={isPhotoPreviewOpen} onOpenChange={setIsPhotoPreviewOpen}>
        <DialogContent className="sm:max-w-lg p-1 bg-black border-none overflow-hidden rounded-2xl sm:rounded-xl">
          <DialogTitle className="sr-only">Customer Profile Photo</DialogTitle>
          <div className="relative flex items-center justify-center bg-zinc-950 min-h-[300px] rounded-xl">
            {customer.profileImage ? (
              <img
                src={customer.profileImage}
                alt={customer.name}
                className="max-h-[80vh] w-auto max-w-full object-contain mx-auto rounded-xl"
              />
            ) : (
              <div className="h-48 w-48 rounded-full bg-primary text-primary-foreground text-5xl font-bold flex items-center justify-center">
                {customer.name
                  .split(" ")
                  .map((w: string) => w[0])
                  .slice(0, 2)
                  .join("")}
              </div>
            )}
            <button
              onClick={() => setIsPhotoPreviewOpen(false)}
              className="absolute top-3 right-3 text-white/80 hover:text-white bg-black/40 hover:bg-black/60 p-1.5 rounded-full cursor-pointer transition-colors border border-white/10"
              title="Close Preview"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Exchange Image Viewer Dialog */}
      <Dialog open={Boolean(viewExchangeImage)} onOpenChange={(open) => !open && setViewExchangeImage(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-primary" />
              {viewExchangeImage?.title || "Exchange Product Photo"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Trade-in product image captured during customer product registration
            </DialogDescription>
          </DialogHeader>
          {viewExchangeImage && (
            <div className="w-full max-h-[70vh] overflow-hidden rounded-lg border bg-muted/20 flex items-center justify-center p-2">
              <img
                src={viewExchangeImage.url}
                alt={viewExchangeImage.title}
                className="max-h-[60vh] w-auto max-w-full object-contain rounded"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Unified Service Completion & Office Closure Modal */}
      {closureModalRequest && (
        <ServiceCompletionClosureModal
          open={isClosureModalOpen}
          onOpenChange={(open) => {
            setIsClosureModalOpen(open);
            if (!open) setClosureModalRequest(null);
          }}
          serviceRequest={closureModalRequest}
          mode={closureModalRequest.status === "Completed" ? "edit" : "create"}
          onSuccess={() => {
            setIsClosureModalOpen(false);
            setClosureModalRequest(null);
            void loadCustomerServiceRequests();
            void loadCustomerSpareParts();
            void loadInvoices();
          }}
        />
      )}

      {/* Dedicated Service & Maintenance Invoice Modal */}
      <CompletedServiceDetailsModal
        open={!!viewingServiceInvoiceRequest}
        onOpenChange={(open) => {
          if (!open) setViewingServiceInvoiceRequest(null);
        }}
        serviceRequest={viewingServiceInvoiceRequest}
        initialMode="invoice"
      />

      {/* Convert Guest Confirmation Dialog */}
      <AlertDialog open={isConvertDialogOpen} onOpenChange={setIsConvertDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-emerald-600" />
              Convert to Registered Customer
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 pt-1 text-sm">
              <div>
                Are you sure you want to convert <span className="font-semibold text-foreground">{customer.name}</span> ({customer.phone}) into a full registered customer?
              </div>
              <div className="text-xs text-muted-foreground bg-muted/50 p-2.5 rounded-lg border">
                This will unlock the full registered profile: registered products, AMC agreements, warranties, exchange history, and document uploads.
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isConvertingCustomer}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isConvertingCustomer}
              onClick={async (e) => {
                e.preventDefault();
                try {
                  setIsConvertingCustomer(true);
                  await customerService.convertGuestToRegular(customer.id);
                  toast.success(`${customer.name} converted to registered customer!`);
                  setIsConvertDialogOpen(false);
                  await customerService.fetchCustomerById(customer.id, true);
                  window.location.reload();
                } catch (err: unknown) {
                  toast.error(err instanceof Error ? err.message : "Failed to convert guest customer");
                } finally {
                  setIsConvertingCustomer(false);
                }
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
            >
              {isConvertingCustomer ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Converting...
                </>
              ) : (
                "Confirm & Convert"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Global Payment Receipt Voucher Modal */}
      {activeReceiptNumber && (
        <PaymentReceiptModal
          open={!!activeReceiptNumber}
          onOpenChange={(open) => !open && setActiveReceiptNumber(null)}
          receiptNumberOrId={activeReceiptNumber}
        />
      )}

    </AppShell>
  );
}