import { useRouter, useLoaderData, useSearch, useParams } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { BackButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Wrench,
  User,
  MapPin,
  Calendar,
  Clock,
  Users,
  X,
  Loader2,
  ShieldCheck,
  FileCheck2,
  AlertCircle,
  AlertOctagon,
} from "lucide-react";
import type { ExtendedCustomer } from "@/features/customers/components/CustomerDetailPage";
import {
  customerProductService,
  type CustomerProductServiceOption,
} from "@/features/customers/services/customer-product.service";
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";
import { staffService } from "@/features/staff/services/staff.service";
import { mastersService } from "@/features/masters/services/masters.service";
import type { StaffOption } from "@/types/staff.types";
import type {
  CustomerServiceRequest,
  ServiceRequestType,
  ServiceRequestPriority,
} from "@/types/customer-service-request.types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function SectionCard({
  icon: Icon,
  title,
  accentClass,
  rightAction,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  accentClass: string;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-0">
        <div className={cn("flex items-center justify-between px-5 py-3.5 border-b border-border/60", accentClass)}>
          <div className="flex items-center gap-2.5">
            <Icon className="h-4 w-4 shrink-0" />
            <span className="text-xs font-black uppercase tracking-widest">{title}</span>
          </div>
          {rightAction}
        </div>
        <div className="p-5">{children}</div>
      </CardContent>
    </Card>
  );
}

function getInitials(name: string): string {
  if (!name) return "TC";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function NewCustomerServicePage() {
  const router = useRouter();
  const loaderData = useLoaderData({ strict: false }) as { customer?: ExtendedCustomer } | undefined;
  const routeParams = useParams({ strict: false }) as { id?: string } | undefined;
  const searchParams = useSearch({ strict: false }) as {
    customerProductId?: string;
    lockProduct?: boolean;
    productName?: string;
    serialNumber?: string;
  };
  const preselectedProductId = searchParams?.customerProductId;
  const isProductLocked = Boolean(searchParams?.lockProduct && preselectedProductId);
  const baseCustomer = loaderData?.customer;
  const fallbackCustomer: ExtendedCustomer = {
    id: routeParams?.id || "unknown",
    name: "Customer Profile",
    contact: "Primary Contact",
    phone: "+91 98450 00000",
    city: "Bengaluru",
    type: "Corporate",
    industry: "Retail & Services",
    value: 50000,
    amc: "Active Comprehensive AMC",
    status: "Active",
  };
  const customer = baseCustomer || fallbackCustomer;

  // Asynchronous Domain Data States
  const [products, setProducts] = useState<CustomerProductServiceOption[]>([]);
  const [activeServiceByProduct, setActiveServiceByProduct] = useState<
    Record<string, CustomerServiceRequest>
  >({});
  const [serviceCategories, setServiceCategories] = useState<Array<{ name: string; price: number }>>([]);
  const [techniciansList, setTechniciansList] = useState<StaffOption[]>([]);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Form Fields - Service Information
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [serviceCategory, setServiceCategory] = useState<string>("");
  const [serviceType, setServiceType] = useState<ServiceRequestType>("Warranty");
  const [availableCoverageTypes, setAvailableCoverageTypes] = useState<ServiceRequestType[]>([
    "Warranty",
    "Out-of-Warranty",
  ]);
  const [coverageInfo, setCoverageInfo] = useState<{
    label: string;
    tone: "warranty" | "amc" | "out-of-warranty";
    reason: string;
  }>({
    label: "Checking Coverage...",
    tone: "out-of-warranty",
    reason: "",
  });

  const [serviceLocation, setServiceLocation] = useState<string>(
    customer.address || "124, Rose Garden Apartments, Sector 45"
  );
  const [scheduledDate, setScheduledDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [timeSlot, setTimeSlot] = useState<string>("Afternoon (13:00 - 16:00)");
  const [priority, setPriority] = useState<ServiceRequestPriority>("Medium");
  const [complaintRemark, setComplaintRemark] = useState<string>(
    "Customer reports intermittent issues. Requires thorough inspection and diagnostic testing."
  );

  // Form Fields - Technician Fleet
  const [selectedTechId, setSelectedTechId] = useState<string>("");
  const [internalNote, setInternalNote] = useState<string>(
    "Please carry standard repair toolset and relevant replacement spare kits."
  );

  // Evaluate Coverage & Preselect Service Type based on Warranty & AMC validity
  const evaluateCoverage = useCallback(
    (prodId: string, currentProducts: CustomerProductServiceOption[]) => {
      const prod = currentProducts.find((p) => p.id === prodId);
      if (!prod) {
        setAvailableCoverageTypes(["Paid Service"]);
        setServiceType("Paid Service");
        setPriority("Medium");
        setCoverageInfo({
          label: "No Registered Asset",
          tone: "out-of-warranty",
          reason: "No registered products on record for this customer.",
        });
        return;
      }

      const todayStr = new Date().toISOString().slice(0, 10);

      // 1. Check Active Warranty (expiry date strictly takes priority over unused visits)
      const isWarrantyDateValid =
        !prod.warrantyEndDate || prod.warrantyEndDate.slice(0, 10) >= todayStr;
      const isWarrantyActive =
        isWarrantyDateValid &&
        (prod.warrantyStatus === "Active" ||
          Boolean(
            prod.warrantyEndDate &&
              prod.warrantyEndDate.slice(0, 10) >= todayStr &&
              (!prod.warrantyStartDate || prod.warrantyStartDate.slice(0, 10) <= todayStr)
          ));
      const isWarrantyExpired =
        prod.warrantyStatus === "Expired" ||
        Boolean(prod.warrantyEndDate && prod.warrantyEndDate.slice(0, 10) < todayStr);

      // 2. Check Active AMC Contract (expiry date strictly takes priority over unused visits)
      const normalizedAmcStatus = (prod.amcStatus || "").trim().toLowerCase();
      const isWithinAmcDates =
        (!prod.amcStartDate || prod.amcStartDate.slice(0, 10) <= todayStr) &&
        (!prod.amcEndDate || prod.amcEndDate.slice(0, 10) >= todayStr);
      const isAmcActive =
        Boolean(prod.amcContractNumber) &&
        normalizedAmcStatus !== "cancelled" &&
        normalizedAmcStatus !== "expired" &&
        isWithinAmcDates &&
        (normalizedAmcStatus === "active" ||
          normalizedAmcStatus === "expiring" ||
          Boolean(prod.amcStartDate && prod.amcEndDate));
      const isAmcExpired =
        Boolean(prod.amcContractNumber) &&
        (normalizedAmcStatus === "expired" ||
          Boolean(prod.amcEndDate && prod.amcEndDate.slice(0, 10) < todayStr));

      // Scenario A: Product has Active Warranty AND AMC
      if (isWarrantyActive && isAmcActive) {
        setAvailableCoverageTypes(["Warranty", "AMC", "Paid Service"]);
        setServiceType("Warranty");
        setPriority("High");
        setCoverageInfo({
          label: "Covered Under Warranty & AMC",
          tone: "warranty",
          reason: `Manufacturer warranty active until ${prod.warrantyEndDate || "valid period"} · AMC Contract #${prod.amcContractNumber} active until ${prod.amcEndDate || "valid period"}.`,
        });
        return;
      }

      // Scenario B: Product has Active Warranty (No AMC)
      if (isWarrantyActive) {
        setAvailableCoverageTypes(["Warranty", "Out-of-Warranty"]);
        setServiceType("Warranty");
        setPriority("High");
        setCoverageInfo({
          label: "Covered Under Warranty",
          tone: "warranty",
          reason: `Manufacturer warranty active until ${prod.warrantyEndDate || "valid period"}.`,
        });
        return;
      }

      // Scenario C: Product is under AMC (No Warranty)
      if (isAmcActive) {
        setAvailableCoverageTypes(["AMC", "Paid Service"]);
        setServiceType("AMC");
        setPriority("Medium");
        setCoverageInfo({
          label: `Covered Under AMC (${prod.amcPlanName || "Active Plan"})`,
          tone: "amc",
          reason: `AMC Contract #${prod.amcContractNumber} valid until ${prod.amcEndDate || "valid period"}.`,
        });
        return;
      }

      // Scenario D: Product has No Active AMC and No Active Warranty (including Expired contracts)
      const expiredReasons: string[] = [];
      if (isAmcExpired) {
        const unusedAmc = Math.max(0, Number(prod.amcTotalVisits || 0) - Number(prod.amcCompletedVisits || 0));
        expiredReasons.push(
          unusedAmc > 0
            ? `AMC #${prod.amcContractNumber} expired on ${prod.amcEndDate} (${unusedAmc} unused visit${unusedAmc > 1 ? "s" : ""} expired)`
            : `AMC #${prod.amcContractNumber} expired on ${prod.amcEndDate}`
        );
      }
      if (isWarrantyExpired) {
        const unusedWarr = Math.max(0, Number(prod.warrantyTotalVisits || 0) - Number(prod.warrantyCompletedVisits || 0));
        expiredReasons.push(
          unusedWarr > 0
            ? `Warranty expired on ${prod.warrantyEndDate} (${unusedWarr} unused service${unusedWarr > 1 ? "s" : ""} expired)`
            : `Warranty expired on ${prod.warrantyEndDate}`
        );
      }
      const expiredLabel =
        isAmcExpired && isWarrantyExpired
          ? "Warranty & AMC Expired — Paid Service"
          : isAmcExpired
            ? "AMC Expired — Paid Service"
            : isWarrantyExpired
              ? "Warranty Expired — Paid Service"
              : "Out of Warranty / No Active AMC";

      setAvailableCoverageTypes(["Paid Service"]);
      setServiceType("Paid Service");
      setPriority("Medium");
      setCoverageInfo({
        label: expiredLabel,
        tone: "out-of-warranty",
        reason:
          expiredReasons.length > 0
            ? `${expiredReasons.join(" · ")}. Post-expiry services are chargeable as Paid Service.`
            : "",
      });
    },
    []
  );

  // Load live data from backend APIs
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setIsLoadingData(true);
      try {
        const [loadedProducts, loadedPricing, loadedStaff, loadedRequests] =
          await Promise.allSettled([
            customer.id && customer.id !== "unknown"
              ? customerProductService.getOptionsByCustomer(customer.id)
              : Promise.resolve([]),
            mastersService.getOptions("service-types"),
            staffService.getFieldAgents(),
            customer.id && customer.id !== "unknown"
              ? customerServiceRequestService.listByCustomer(customer.id)
              : Promise.resolve([]),
          ]);

        if (!isMounted) return;

        // Process Products + Coverage
        const prods = loadedProducts.status === "fulfilled" ? loadedProducts.value : [];
        setProducts(prods);

        const reqs = loadedRequests.status === "fulfilled" ? loadedRequests.value : [];
        const activeMap: Record<string, CustomerServiceRequest> = {};
        for (const r of reqs) {
          if (
            r.customerProductId &&
            (r.status === "Scheduled" ||
              r.status === "Assigned" ||
              r.status === "In Progress" ||
              (r.status === "Completed" && r.approvalStatus === "pending")) &&
            !activeMap[r.customerProductId]
          ) {
            activeMap[r.customerProductId] = r;
          }
        }
        setActiveServiceByProduct(activeMap);

        // Process Service Categories strictly from Inventory -> Service & Pricing
        let categories: Array<{ name: string; price: number }> = [];
        if (loadedPricing.status === "fulfilled") {
          const rows = Array.isArray(loadedPricing.value) ? loadedPricing.value : [];
          categories = rows
            .filter((r) => r.isActive !== false && String(r.name || "").trim() !== "")
            .map((r) => ({
              name: String(r.name).trim(),
              price: Number((r as { price?: number | string }).price ?? 0),
            }));
        }
        setServiceCategories(categories);
        setServiceCategory(categories[0]?.name ?? "");

        // Process Staff Fleet (Field Agents only via /api/staff/options)
        const staffMembers =
          loadedStaff.status === "fulfilled" && Array.isArray(loadedStaff.value)
            ? loadedStaff.value
            : [];
        setTechniciansList(staffMembers);

        // Initialize Selected Product & Evaluate Coverage
        if (prods.length > 0) {
          const matchedProd = preselectedProductId
            ? prods.find((p) => p.id === preselectedProductId)
            : undefined;
          const initialProdId = matchedProd ? matchedProd.id : prods[0].id;
          setSelectedProductId(initialProdId);
          evaluateCoverage(initialProdId, prods);
        } else {
          setAvailableCoverageTypes(["Paid Service"]);
          setServiceType("Paid Service");
          setCoverageInfo({
            label: "No Registered Asset",
            tone: "out-of-warranty",
            reason: "No registered products on record for this customer.",
          });
        }
      } catch (err: unknown) {
        console.warn("Failed to load service request master data:", err);
      } finally {
        if (isMounted) setIsLoadingData(false);
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, [customer.id, evaluateCoverage, preselectedProductId]);

  // Handle product selection change
  const handleProductChange = (productId: string) => {
    setSelectedProductId(productId);
    evaluateCoverage(productId, products);
  };

  // Active technicians list (exclusively Field Agents)
  const activeTechnicians = techniciansList;

  // Selected technician profile details - only when technician is explicitly selected
  const selectedTech = useMemo(() => {
    if (!selectedTechId) return null;
    return activeTechnicians.find((t) => t.id === selectedTechId) || null;
  }, [activeTechnicians, selectedTechId]);

  const activeProductService = selectedProductId
    ? activeServiceByProduct[selectedProductId] ?? null
    : null;

  // Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!serviceLocation.trim()) {
      toast.error("Service location is required");
      return;
    }

    if (!scheduledDate) {
      toast.error("Scheduled date is required");
      return;
    }

    if (!selectedTechId) {
      toast.error("Please assign a field technician for this service request");
      return;
    }

    if (!serviceCategory.trim()) {
      toast.error("Please select a Service Category from Inventory → Service & Pricing.");
      return;
    }

    const currentProduct = products.find((p) => p.id === selectedProductId) || products[0];
    if (!currentProduct || !currentProduct.id) {
      toast.error("A registered product asset is required for scheduling a service request. Please register an equipment product for this customer first.");
      return;
    }
    if (activeServiceByProduct[currentProduct.id]) {
      const existing = activeServiceByProduct[currentProduct.id];
      toast.error(
        `An active service (${existing.requestNumber}, status: ${existing.status}) is already scheduled for this customer and product.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await customerServiceRequestService.createServiceRequest({
        customerId: customer.id,
        customerProductId: currentProduct.id,
        serviceCategory,
        serviceType,
        serviceLocation,
        scheduledDate,
        timeSlot,
        priority,
        technicianId: selectedTech?.id || null,
        technicianName: selectedTech?.name || null,
        complaintRemarks: complaintRemark,
        internalNotes: internalNote,
      });

      // Synchronize with customer timeline
      try {
        const savedTimeline = localStorage.getItem(`timeline_${customer.id}`);
        const timelineList = savedTimeline ? JSON.parse(savedTimeline) : [];
        const newTimelineItem = {
          iconName: "Wrench",
          tone: "info",
          title: `Service Request Created (${res.requestNumber})`,
          desc: `${serviceCategory} (${serviceType}) scheduled for ${currentProduct?.productName || "Equipment"} on ${scheduledDate}. Assigned to ${selectedTech?.name || "Field Agent"}. Notes: ${complaintRemark}`,
          time: "Just now",
        };
        timelineList.unshift(newTimelineItem);
        localStorage.setItem(`timeline_${customer.id}`, JSON.stringify(timelineList));
      } catch {
        // ignore timeline localstorage cache error
      }

      toast.success(`Service request ${res.requestNumber} created successfully!`);
      router.navigate({ to: "/services", search: { tab: "assigned" } as never });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to create service request: ${msg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <BackButton fallbackTo={`/customers/${customer.id}`} />
          <span className="font-bold tracking-tight">Create Service Request</span>
        </div>
      }
    >
      <div className="max-w-5xl mx-auto space-y-6 pb-12">
        {/* Customer Header Summary Card */}
        <div className="bg-card border border-border/70 rounded-xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0 border border-primary/20">
              <User className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-sm text-foreground">{customer.name}</h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-muted text-muted-foreground uppercase">
                  {customer.type || "Customer"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {customer.phone} • {customer.city}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
              Registered Equipment
            </span>
            <span className="text-xs font-semibold text-primary">
              {isLoadingData ? "Loading products..." : `${products.length} Products on File`}
            </span>
          </div>
        </div>

        {/* Create Service Request Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Service Information (lg:col-span-2) */}
            <div className="lg:col-span-2 space-y-5">
              <SectionCard
                icon={Wrench}
                title="1. Service Details & Scheduling"
                accentClass="bg-primary/5 text-primary"
                rightAction={
                  coverageInfo.tone === "warranty" ? (
                    <Badge variant="outline" className="text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-[11px] font-bold flex items-center gap-1">
                      <ShieldCheck className="h-3 w-3" />
                      {coverageInfo.label}
                    </Badge>
                  ) : coverageInfo.tone === "amc" ? (
                    <Badge variant="outline" className="text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border-blue-300 text-[11px] font-bold flex items-center gap-1">
                      <FileCheck2 className="h-3 w-3" />
                      {coverageInfo.label}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground bg-muted/60 border-border text-[11px] font-semibold flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {coverageInfo.label}
                    </Badge>
                  )
                }
              >
                <div className="space-y-4">
                  {/* Row 1: Product & Service Category */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Select Product */}
                    <div>
                      <label className="text-xs font-semibold text-foreground flex items-center justify-between mb-1.5">
                        <span>Select Registered Product <span className="text-destructive font-bold">*</span></span>
                        {isProductLocked && (
                          <Badge variant="secondary" className="text-[10px] font-semibold">
                            Locked to selected product
                          </Badge>
                        )}
                      </label>
                      {isProductLocked ? (
                        (() => {
                          const matched = products.find((p) => p.id === (selectedProductId || preselectedProductId));
                          const pName = matched?.productName || searchParams?.productName || "Selected Product";
                          const pSerial = matched?.serialNumber || searchParams?.serialNumber;
                          const displayValue = pSerial ? `${pName} (S/N: ${pSerial})` : pName;
                          return (
                            <Input
                              readOnly
                              value={displayValue}
                              className="h-10 text-sm bg-muted/40 font-medium text-foreground cursor-not-allowed"
                            />
                          );
                        })()
                      ) : (
                        <Select
                          value={selectedProductId}
                          onValueChange={handleProductChange}
                          disabled={isLoadingData || products.length === 0}
                        >
                          <SelectTrigger className="h-10 text-sm bg-background">
                            <SelectValue placeholder={isLoadingData ? "Loading products..." : products.length === 0 ? "No products registered" : "Select Product"} />
                          </SelectTrigger>
                          <SelectContent>
                            {products.map((p) => {
                              const activeSvc = activeServiceByProduct[p.id];
                              return (
                                <SelectItem key={p.id} value={p.id}>
                                  {p.productName} {p.serialNumber ? `(S/N: ${p.serialNumber})` : ""}
                                  {activeSvc ? ` · Active: ${activeSvc.requestNumber}` : ""}
                                </SelectItem>
                              );
                            })}
                            {products.length === 0 && (
                              <SelectItem value="manual-asset">General Equipment / Asset</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      )}
                      {coverageInfo.reason && (
                        <p className="text-[11px] text-muted-foreground mt-1 italic">
                          ℹ️ {coverageInfo.reason}
                        </p>
                      )}
                      {activeProductService && (
                        <div className="mt-2 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                          <AlertOctagon className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                          <span>
                            An active service (<strong>{activeProductService.requestNumber}</strong>, status:{" "}
                            <strong>{activeProductService.status}</strong>) is already scheduled for this customer and
                            product. Complete/close or cancel it before scheduling a new service.
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Highlighted Product Category (read-only from selected product) */}
                    {(() => {
                      const selProd = products.find((p) => p.id === selectedProductId) || products[0];
                      if (!selProd) return null;
                      return (
                        <div>
                          <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                            Product Category
                          </label>
                          <Input
                            readOnly
                            value={
                              (selProd as { categoryName?: string | null }).categoryName ||
                              "Uncategorized"
                            }
                            className="h-10 text-sm font-semibold border-primary/40 bg-primary/5 text-primary focus-visible:ring-0 cursor-default"
                          />
                        </div>
                      );
                    })()}

                    {/* Service Category */}
                    <div>
                      <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                        Service Category <span className="text-destructive font-bold">*</span>
                      </label>
                      <Select
                        value={serviceCategory}
                        onValueChange={setServiceCategory}
                        disabled={isLoadingData || serviceCategories.length === 0}
                      >
                        <SelectTrigger className="h-10 text-sm bg-background">
                          <SelectValue
                            placeholder={
                              isLoadingData
                                ? "Loading services..."
                                : serviceCategories.length === 0
                                  ? "No services in Inventory → Service & Pricing"
                                  : "Select Category"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {serviceCategories.map((cat) => (
                            <SelectItem key={cat.name} value={cat.name}>
                              {cat.name} — ₹{Number(cat.price || 0).toLocaleString("en-IN")}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {serviceCategories.length === 0 && !isLoadingData ? (
                        <p className="mt-1 text-[11px] font-medium text-destructive">
                          Add services in Inventory → Service &amp; Pricing to create a service request.
                        </p>
                      ) : serviceCategory ? (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Standard Service Charge:{" "}
                          <strong className="text-foreground">
                            ₹{Number(serviceCategories.find((c) => c.name === serviceCategory)?.price ?? 0).toLocaleString("en-IN")}
                          </strong>
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {/* Row 2: Service Type pills selector */}
                  <div>
                    <label className="text-xs font-semibold text-foreground flex items-center justify-between mb-1.5">
                      <span>Service Coverage Type <span className="text-destructive font-bold">*</span></span>
                      <span className="text-[10px] text-muted-foreground font-normal">
                        {availableCoverageTypes.length === 1 ? "Applicable for this product" : "Preselected based on asset coverage"}
                      </span>
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      {availableCoverageTypes.map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setServiceType(type)}
                          className={cn(
                            "px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer",
                            serviceType === type
                              ? "bg-primary/10 border-primary text-primary font-bold shadow-2xs"
                              : "bg-background border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Row 3: Service Location */}
                  <div>
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      Service Location / Address <span className="text-destructive font-bold">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                      </span>
                      <Input
                        value={serviceLocation}
                        onChange={(e) => setServiceLocation(e.target.value)}
                        placeholder="Enter service address"
                        className="h-10 pl-9 text-sm bg-background"
                        required
                      />
                    </div>
                  </div>

                  {/* Row 4: Scheduled Date, Time Slot & Priority */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                        <Calendar className="h-3.5 w-3.5 text-primary" />
                        <span>Scheduled Date</span> <span className="text-destructive font-bold">*</span>
                      </label>
                      <Input
                        type="date"
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        className="h-10 text-sm bg-background"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        <span>Time Slot</span> <span className="text-destructive font-bold">*</span>
                      </label>
                      <Select value={timeSlot} onValueChange={setTimeSlot}>
                        <SelectTrigger className="h-10 text-sm bg-background">
                          <SelectValue placeholder="Select Time Slot" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Morning (09:00 - 12:00)">Morning (09:00 - 12:00)</SelectItem>
                          <SelectItem value="Afternoon (13:00 - 16:00)">Afternoon (13:00 - 16:00)</SelectItem>
                          <SelectItem value="Evening (16:00 - 19:00)">Evening (16:00 - 19:00)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                        <AlertOctagon className="h-3.5 w-3.5 text-primary" />
                        <span>Priority</span> <span className="text-destructive font-bold">*</span>
                      </label>
                      <Select
                        value={priority}
                        onValueChange={(val: ServiceRequestPriority) => setPriority(val)}
                      >
                        <SelectTrigger className="h-10 text-sm bg-background">
                          <SelectValue placeholder="Select Priority" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Low">
                            <span className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full bg-slate-400" />
                              Low
                            </span>
                          </SelectItem>
                          <SelectItem value="Medium">
                            <span className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full bg-blue-500" />
                              Medium
                            </span>
                          </SelectItem>
                          <SelectItem value="High">
                            <span className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full bg-amber-500" />
                              High
                            </span>
                          </SelectItem>
                          <SelectItem value="Critical">
                            <span className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full bg-rose-500" />
                              Critical
                            </span>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Row 5: Complaint / Remark */}
                  <div>
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      Complaint Symptoms & Instructions
                    </label>
                    <Textarea
                      value={complaintRemark}
                      onChange={(e) => setComplaintRemark(e.target.value)}
                      placeholder="Describe the complaint symptoms or customer issue..."
                      rows={3}
                      className="text-sm bg-background resize-none"
                    />
                  </div>
                </div>
              </SectionCard>
            </div>

            {/* Right Column: Technician Fleet (lg:col-span-1) */}
            <div className="space-y-5">
              <SectionCard
                icon={Users}
                title="2. Technician Assignment"
                accentClass="bg-blue-500/5 text-blue-600 dark:text-blue-400"
              >
                <div className="space-y-4">
                  {/* Select Technician */}
                  <div>
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      Assign Field Technician <span className="text-destructive font-bold">*</span>
                    </label>
                    <Select
                      value={selectedTechId}
                      onValueChange={setSelectedTechId}
                      disabled={isLoadingData || activeTechnicians.length === 0}
                    >
                      <SelectTrigger className="h-10 text-sm bg-background">
                        <SelectValue placeholder={isLoadingData ? "Loading technicians..." : activeTechnicians.length === 0 ? "No technicians found" : "Select Technician"} />
                      </SelectTrigger>
                      <SelectContent>
                        {activeTechnicians.map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name} ({t.role?.name || t.staffType})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Technician Profile Card */}
                  {selectedTech && (
                    <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5 flex items-center gap-3">
                      <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-base border border-primary/20 shrink-0">
                        {getInitials(selectedTech.name)}
                      </div>

                      <div className="space-y-0.5 min-w-0">
                        <div className="font-bold text-foreground text-sm truncate">{selectedTech.name}</div>
                        <div className="text-xs text-muted-foreground font-semibold">
                          Emp ID: {selectedTech.code || `#TECH-${selectedTech.id.substring(0, 4)}`}
                        </div>
                        <div className="text-[10px] uppercase font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded w-fit">
                          {selectedTech.role?.name || selectedTech.staffType || "Field Engineer"}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Technician Internal Note */}
                  <div>
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      Technician Dispatch Notes
                    </label>
                    <Textarea
                      value={internalNote}
                      onChange={(e) => setInternalNote(e.target.value)}
                      placeholder="Add internal dispatch note or equipment instructions..."
                      rows={3}
                      className="text-sm bg-background resize-none"
                    />
                  </div>
                </div>
              </SectionCard>
            </div>
          </div>

          {/* Action Buttons Footer matching AddCustomerPage */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => router.navigate({ to: "/customers/$id", params: { id: customer.id } })}
              className="h-10 px-5 text-xs font-semibold gap-1.5 border-border/70 hover:bg-muted cursor-pointer"
            >
              <X className="h-4 w-4" />
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isLoadingData || Boolean(activeProductService)}
              className="h-10 px-6 text-xs font-bold gap-1.5 bg-primary hover:bg-primary/95 text-white shadow-md cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Scheduling...
                </>
              ) : (
                <>
                  <Wrench className="h-4 w-4" />
                  Confirm & Schedule Service
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
