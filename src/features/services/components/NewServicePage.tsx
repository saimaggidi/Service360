import { useRouter } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { AppShell } from "@/components/app-shell";
import { BackButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { sanitizePhoneInput } from "@/lib/phone";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Wrench,
  User,
  Phone,
  MapPin,
  Calendar,
  Clock,
  Users,
  Loader2,
  ShieldCheck,
  FileCheck2,
  AlertCircle,
  AlertOctagon,
  Save,
  CheckCircle2,
} from "lucide-react";
import { customerService } from "@/features/customers/services/customer.service";
import { customerProductService } from "@/features/customers/services/customer-product.service";
import { customerWarrantyService } from "@/features/customers/services/customer-warranty.service";
import { amcContractService } from "@/features/contracts/services/amc-contract.service";
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";
import { staffService } from "@/features/staff/services/staff.service";
import { mastersService } from "@/features/masters/services/masters.service";
import type { CustomerOptionItem } from "@/types/customer.types";
import type { CustomerProduct } from "@/types/customer-product.types";
import type { ProductWarranty } from "@/types/customer-warranty.types";
import type { CustomerAmcContractItem } from "@/types/amc-contract.types";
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

export function NewServicePage() {
  const router = useRouter();

  // ─────────────────────────────────────────────────────────────
  // 1. Customer Identification & Live Search States
  // ─────────────────────────────────────────────────────────────
  const [customerId, setCustomerId] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [customerName, setCustomerName] = useState<string>("");
  const [customerCity, setCustomerCity] = useState<string>("");
  const [customerType, setCustomerType] = useState<string>("Customer");
  const [selectedCustomerIsGuest, setSelectedCustomerIsGuest] = useState<boolean>(false);

  const [isSearchingCustomer, setIsSearchingCustomer] = useState<boolean>(false);
  const [showSuggestions, setShowSuggestions] = useState<boolean>(false);
  const [customerSuggestions, setCustomerSuggestions] = useState<CustomerOptionItem[]>([]);

  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const suggestionsContainerRef = useRef<HTMLDivElement | null>(null);
  const activeCustomerIdRef = useRef<string>("");

  // ─────────────────────────────────────────────────────────────
  // 2. Asynchronous Domain Data States
  // ─────────────────────────────────────────────────────────────
  const [products, setProducts] = useState<CustomerProduct[]>([]);
  const [warranties, setWarranties] = useState<ProductWarranty[]>([]);
  const [amcContracts, setAmcContracts] = useState<CustomerAmcContractItem[]>([]);
  const [activeServiceByProduct, setActiveServiceByProduct] = useState<
    Record<string, CustomerServiceRequest>
  >({});
  const [serviceCategories, setServiceCategories] = useState<Array<{ name: string; price: number }>>([]);
  const [productCategories, setProductCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [techniciansList, setTechniciansList] = useState<StaffOption[]>([]);

  const [isLoadingCustomerAssets, setIsLoadingCustomerAssets] = useState<boolean>(false);
  const [isLoadingMasterData, setIsLoadingMasterData] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // ─────────────────────────────────────────────────────────────
  // 3. Service Details & Scheduling Form States
  // ─────────────────────────────────────────────────────────────
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [customEquipmentName, setCustomEquipmentName] = useState<string>("");
  const [selectedProductCategoryId, setSelectedProductCategoryId] = useState<string>("");
  const [serviceCategory, setServiceCategory] = useState<string>("");
  const [serviceType, setServiceType] = useState<ServiceRequestType>("Paid Service");
  const [availableCoverageTypes, setAvailableCoverageTypes] = useState<ServiceRequestType[]>([
    "Paid Service",
  ]);
  const [coverageInfo, setCoverageInfo] = useState<{
    label: string;
    tone: "warranty" | "amc" | "out-of-warranty";
    reason: string;
  }>({
    label: "Coverage Pending",
    tone: "out-of-warranty",
    reason: "Select or enter a customer to evaluate asset coverage.",
  });

  const [serviceLocation, setServiceLocation] = useState<string>("");
  const [scheduledDate, setScheduledDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [timeSlot, setTimeSlot] = useState<string>("Afternoon (13:00 - 16:00)");
  const [priority, setPriority] = useState<ServiceRequestPriority>("Medium");
  const [complaintRemark, setComplaintRemark] = useState<string>(
    "Customer reports equipment inspection and service requirement."
  );

  // ─────────────────────────────────────────────────────────────
  // 4. Technician Assignment Form States
  // ─────────────────────────────────────────────────────────────
  const [selectedTechId, setSelectedTechId] = useState<string>("");
  const [internalNote, setInternalNote] = useState<string>(
    "Please carry standard diagnostic toolset and equipment spare kits."
  );

  // Close suggestions dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        suggestionsContainerRef.current &&
        !suggestionsContainerRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Cleanup pending search debounce
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      if (searchAbortRef.current) searchAbortRef.current.abort();
    };
  }, []);

  // Evaluate Coverage & Preselect Service Type based on Warranty & AMC validity
  const evaluateCoverage = useCallback(
    (
      prodId: string,
      currentProducts: CustomerProduct[],
      currentWarranties: ProductWarranty[],
      currentAmcs: CustomerAmcContractItem[]
    ) => {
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

      // 1. Check Active Warranty
      const matchingWarranty = currentWarranties.find((w) => w.customerProductId === prod.id);
      const isWarrantyActive =
        matchingWarranty?.status === "Active" ||
        Boolean(
          prod.warrantyEndDate &&
          prod.warrantyEndDate >= todayStr &&
          (!prod.warrantyStartDate || prod.warrantyStartDate <= todayStr)
        );

      // 2. Check Active AMC Contract
      const matchingAmc = currentAmcs.find(
        (c) =>
          c.customerProductId === prod.id &&
          (c.status === "Active" || (c.startDate <= todayStr && c.endDate >= todayStr))
      );
      const isAmcActive = Boolean(matchingAmc);

      // Scenario A: Product has Active Warranty AND AMC
      if (isWarrantyActive && isAmcActive && matchingAmc) {
        setAvailableCoverageTypes(["Warranty", "AMC", "Paid Service"]);
        setServiceType("Warranty");
        setPriority("High");
        setCoverageInfo({
          label: "Covered Under Warranty & AMC",
          tone: "warranty",
          reason: `Manufacturer warranty active until ${matchingWarranty?.endDate || prod.warrantyEndDate} · AMC Contract #${matchingAmc.contractNumber} active until ${matchingAmc.endDate}.`,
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
          reason: `Manufacturer warranty active until ${matchingWarranty?.endDate || prod.warrantyEndDate || "valid period"}.`,
        });
        return;
      }

      // Scenario C: Product is under AMC (No Warranty)
      if (isAmcActive && matchingAmc) {
        setAvailableCoverageTypes(["AMC", "Paid Service"]);
        setServiceType("AMC");
        setPriority("Medium");
        setCoverageInfo({
          label: `Covered Under AMC (${matchingAmc.planName || "Active Plan"})`,
          tone: "amc",
          reason: `AMC Contract #${matchingAmc.contractNumber} valid until ${matchingAmc.endDate}.`,
        });
        return;
      }

      // Scenario D: Product has No AMC and No Warranty
      setAvailableCoverageTypes(["Paid Service"]);
      setServiceType("Paid Service");
      setPriority("Medium");
      setCoverageInfo({
        label: "Out of Warranty / No Active AMC",
        tone: "out-of-warranty",
        reason: "",
      });
    },
    []
  );

  // Load customer's registered equipment, warranties, and AMC contracts
  const loadCustomerAssetData = useCallback(
    async (targetCustomerId: string) => {
      if (!targetCustomerId) return;
      activeCustomerIdRef.current = targetCustomerId;
      setIsLoadingCustomerAssets(true);
      try {
        const [loadedProducts, loadedWarranties, loadedAmcs, loadedProfile, loadedRequests] =
          await Promise.allSettled([
            customerProductService.listByCustomer(targetCustomerId),
            customerWarrantyService.getWarrantiesByCustomer(targetCustomerId),
            amcContractService.getContractsByCustomer(targetCustomerId),
            customerService.resolveCustomer(targetCustomerId),
            customerServiceRequestService.listByCustomer(targetCustomerId),
          ]);

        // Stale check: verify response still belongs to the latest selected customer
        if (activeCustomerIdRef.current !== targetCustomerId) {
          return;
        }

        const prods = loadedProducts.status === "fulfilled" ? loadedProducts.value : [];
        setProducts(prods);

        const warns = loadedWarranties.status === "fulfilled" ? loadedWarranties.value : [];
        setWarranties(warns);

        const amcs = loadedAmcs.status === "fulfilled" ? loadedAmcs.value : [];
        setAmcContracts(amcs);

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

        if (loadedProfile.status === "fulfilled" && loadedProfile.value) {
          const profile = loadedProfile.value;
          if (profile.address && !serviceLocation) {
            setServiceLocation(profile.address);
          }
          if (profile.city) {
            setCustomerCity(profile.city);
          }
          if (profile.type) {
            setCustomerType(profile.type);
          }
        }

        if (prods.length > 0) {
          const firstProdId = prods[0].id;
          setSelectedProductId(firstProdId);
          evaluateCoverage(firstProdId, prods, warns, amcs);
        } else {
          setAvailableCoverageTypes(["Paid Service"]);
          setServiceType("Paid Service");
          setPriority("Medium");
          setCoverageInfo({
            label: "No Registered Asset",
            tone: "out-of-warranty",
            reason: "No registered products on record for this customer. Enter equipment details below.",
          });
        }
      } catch (err: unknown) {
        console.warn("[CustomerAssetData] Failed to load customer asset records:", err);
      } finally {
        setIsLoadingCustomerAssets(false);
      }
    },
    [evaluateCoverage, serviceLocation]
  );

  // Initial Master Data Load (Service Categories & Staff Members)
  useEffect(() => {
    let isMounted = true;

    async function loadMasterData() {
      setIsLoadingMasterData(true);
      try {
        const [loadedPricing, loadedStaff, loadedProductCategories] = await Promise.allSettled([
          mastersService.getOptions("service-types"),
          staffService.getFieldAgents(),
          mastersService.getOptions("product-categories"),
        ]);

        if (!isMounted) return;

        // 1. Process Service Categories strictly from Inventory -> Service & Pricing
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

        // 1b. Process Product Categories for manual / new-person equipment entry
        if (loadedProductCategories.status === "fulfilled") {
          const rows = Array.isArray(loadedProductCategories.value)
            ? loadedProductCategories.value
            : [];
          setProductCategories(
            rows
              .filter((r) => r.isActive !== false && r.id && String(r.name || "").trim() !== "")
              .map((r) => ({ id: String(r.id), name: String(r.name).trim() })),
          );
        }

        // 2. Process Staff Fleet (Field Agents only via /api/staff/options)
        const staffMembers =
          loadedStaff.status === "fulfilled" && Array.isArray(loadedStaff.value)
            ? loadedStaff.value
            : [];
        setTechniciansList(staffMembers);
      } catch (err: unknown) {
        console.warn("[NewServicePage] Failed to load master data:", err);
      } finally {
        if (isMounted) setIsLoadingMasterData(false);
      }
    }

    loadMasterData();

    return () => {
      isMounted = false;
    };
  }, []);

  // ─────────────────────────────────────────────────────────────
  // 5. Customer Mobile Number Search with 300ms Debounce
  // ─────────────────────────────────────────────────────────────
  const handlePhoneChange = (val: string) => {
    setCustomerPhone(val);

    // Completely clear customer and asset state on mobile input edit to avoid stale linkage
    activeCustomerIdRef.current = "";
    setCustomerId("");
    setSelectedCustomerIsGuest(false);
    setSelectedProductId("");
    setCustomEquipmentName("");
    setProducts([]);
    setWarranties([]);
    setAmcContracts([]);
    setAvailableCoverageTypes(["Paid Service"]);
    setServiceType("Paid Service");
    setCoverageInfo({
      label: "Coverage Pending",
      tone: "out-of-warranty",
      reason: "Select or enter a customer to evaluate asset coverage.",
    });

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }

    const trimmed = val.trim();
    if (!trimmed) {
      setCustomerSuggestions([]);
      setIsSearchingCustomer(false);
      setShowSuggestions(false);
      return;
    }

    setIsSearchingCustomer(true);
    setShowSuggestions(true);

    searchTimeoutRef.current = setTimeout(async () => {
      const abortCtrl = new AbortController();
      searchAbortRef.current = abortCtrl;
      try {
        const apiResults = await customerService.getOptions(
          { search: trimmed, includeGuests: true },
          { signal: abortCtrl.signal }
        );

        if (abortCtrl.signal.aborted) return;

        setCustomerSuggestions(apiResults || []);
        setIsSearchingCustomer(false);
        setShowSuggestions((apiResults || []).length > 0);
      } catch (err: unknown) {
        if (!abortCtrl.signal.aborted) {
          const msg = err instanceof Error ? err.message : String(err);
          console.warn("[CustomerSearch] Phone search error:", msg);
          setIsSearchingCustomer(false);
        }
      }
    }, 300);
  };

  // ─────────────────────────────────────────────────────────────
  // 6. Customer Name Search with 300ms Debounce
  // ─────────────────────────────────────────────────────────────
  const handleNameChange = (val: string) => {
    setCustomerName(val);

    // Completely clear customer and asset state on customer name edit to avoid stale linkage
    activeCustomerIdRef.current = "";
    setCustomerId("");
    setSelectedCustomerIsGuest(false);
    setSelectedProductId("");
    setCustomEquipmentName("");
    setProducts([]);
    setWarranties([]);
    setAmcContracts([]);
    setAvailableCoverageTypes(["Paid Service"]);
    setServiceType("Paid Service");
    setCoverageInfo({
      label: "Coverage Pending",
      tone: "out-of-warranty",
      reason: "Select or enter a customer to evaluate asset coverage.",
    });

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }

    const trimmed = val.trim();
    if (trimmed.length < 2) {
      setCustomerSuggestions([]);
      setIsSearchingCustomer(false);
      setShowSuggestions(false);
      return;
    }

    setIsSearchingCustomer(true);
    setShowSuggestions(true);

    searchTimeoutRef.current = setTimeout(async () => {
      const abortCtrl = new AbortController();
      searchAbortRef.current = abortCtrl;
      try {
        const apiResults = await customerService.getOptions(
          { search: trimmed, includeGuests: true },
          { signal: abortCtrl.signal }
        );

        if (abortCtrl.signal.aborted) return;

        setCustomerSuggestions(apiResults || []);
        setIsSearchingCustomer(false);
        setShowSuggestions((apiResults || []).length > 0);
      } catch (err: unknown) {
        if (!abortCtrl.signal.aborted) {
          const msg = err instanceof Error ? err.message : String(err);
          console.warn("[CustomerSearch] Name search error:", msg);
          setIsSearchingCustomer(false);
        }
      }
    }, 300);
  };

  // Select an existing customer: auto-populates name and mobile, fetches assets
  const selectExistingCustomer = (c: CustomerOptionItem) => {
    activeCustomerIdRef.current = c.id;
    setCustomerId(c.id);
    setSelectedCustomerIsGuest(Boolean(c.isGuest));
    setCustomerType(c.isGuest ? "Guest" : "Customer");
    setSelectedProductId("");
    setActiveServiceByProduct({});
    setCustomEquipmentName("");
    setCustomerName(c.name || "");
    if (c.phone) {
      setCustomerPhone(c.phone);
    }
    if (c.city) {
      setCustomerCity(c.city);
    }
    setShowSuggestions(false);
    setCustomerSuggestions([]);
    loadCustomerAssetData(c.id);
  };

  const isManualProduct = selectedProductId === "__manual__";

  // Handle product selection change
  const handleProductChange = (productId: string) => {
    setSelectedProductId(productId);
    if (productId === "__manual__") {
      setCustomEquipmentName("");
      setSelectedProductCategoryId("");
      setAvailableCoverageTypes(["Paid Service"]);
      setServiceType("Paid Service");
      setCoverageInfo({
        label: "Paid Service (Manual Entry)",
        tone: "out-of-warranty",
        reason: "Enter a new product name and category for this guest service call.",
      });
      return;
    }
    evaluateCoverage(productId, products, warranties, amcContracts);
  };

  // Active technicians list (exclusively Field Agents)
  const activeTechnicians = techniciansList;

  // Selected technician profile details - only when technician is explicitly selected
  const selectedTech = useMemo(() => {
    if (!selectedTechId || selectedTechId === "unassigned") return null;
    return activeTechnicians.find((t) => t.id === selectedTechId) || null;
  }, [activeTechnicians, selectedTechId]);

  const activeProductService = selectedProductId
    ? activeServiceByProduct[selectedProductId] ?? null
    : null;

  // ─────────────────────────────────────────────────────────────
  // 7. Form Submission & Scheduling
  // ─────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!customerPhone.trim() && !customerName.trim()) {
      toast.error("Please enter a customer mobile number or name.");
      return;
    }
    if (!customerPhone.trim()) {
      toast.error("Please enter customer mobile number.");
      return;
    }
    if (!customerName.trim()) {
      toast.error("Please enter customer name.");
      return;
    }
    if (!serviceLocation.trim()) {
      toast.error("Service location / address is required");
      return;
    }
    if (!scheduledDate) {
      toast.error("Scheduled date is required");
      return;
    }

    const currentProduct =
      selectedProductId === "__manual__"
        ? undefined
        : products.find((p) => p.id === selectedProductId) || products[0];
    if (!currentProduct && !customEquipmentName.trim()) {
      toast.error("Equipment / appliance name is required. Please specify the equipment to be serviced.");
      return;
    }
    if (currentProduct && activeServiceByProduct[currentProduct.id]) {
      const existing = activeServiceByProduct[currentProduct.id];
      toast.error(
        `An active service (${existing.requestNumber}, status: ${existing.status}) is already scheduled for this customer and product.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      let targetCustomerId = customerId;
      let matchedExistingGuest = selectedCustomerIsGuest;

      // 1. Resolve / Create Customer if not an existing ID
      if (!targetCustomerId) {
        // Prevent duplicate customer: check by normalized phone digits first
        const rawDigits = customerPhone.replace(/\D/g, "").slice(-10);
        if (rawDigits.length >= 10) {
          try {
            const matches = await customerService.getOptions({ search: rawDigits, limit: 5, includeGuests: true });
            const matchedCustomer = matches.find((m) => {
              const mDigits = (m.phone || "").replace(/\D/g, "").slice(-10);
              return mDigits === rawDigits;
            });
            if (matchedCustomer?.id) {
              targetCustomerId = matchedCustomer.id;
              setCustomerId(matchedCustomer.id);
              if (matchedCustomer.isGuest) {
                matchedExistingGuest = true;
                setSelectedCustomerIsGuest(true);
                setCustomerType("Guest");
              }
              if (matchedCustomer.name && !customerName.trim()) {
                setCustomerName(matchedCustomer.name);
              }
            }
          } catch {
            // lookup error is non-fatal; continue to register
          }
        }
      }

      let isNewGuestCustomer = false;
      if (!targetCustomerId) {
        try {
          const createdCust = await customerService.createCustomer({
            name: customerName.trim(),
            phone: customerPhone.trim(),
            address: serviceLocation.trim(),
            city: customerCity || "Bengaluru",
            customerSegment: "B2C",
            isGuest: true,
          });
          targetCustomerId = createdCust.id;
          setCustomerId(createdCust.id);
          isNewGuestCustomer = true;
        } catch (custErr: unknown) {
          const msg = custErr instanceof Error ? custErr.message : String(custErr);
          toast.error(`Customer registration failed: ${msg}`);
          setIsSubmitting(false);
          return;
        }
      }

      if (!targetCustomerId) {
        toast.error("Could not resolve customer record. Please check phone number.");
        setIsSubmitting(false);
        return;
      }

      // Validate service category & technician BEFORE creating any manual product
      if (!currentProduct) {
        if (!customEquipmentName.trim()) {
          toast.error("Equipment name is required. Please specify the appliance to be serviced.");
          setIsSubmitting(false);
          return;
        }
        if (!selectedProductCategoryId) {
          toast.error("Product Category is required. Please select a product category.");
          setIsSubmitting(false);
          return;
        }
      }

      if (!serviceCategory.trim()) {
        toast.error("Please select a Service Category from Inventory → Service & Pricing.");
        setIsSubmitting(false);
        return;
      }

      if (!selectedTech) {
        toast.error("Please assign a field technician.");
        setIsSubmitting(false);
        return;
      }

      // 2. Resolve / Register Product
      let targetProductId = selectedProductId;
      let createdManualProductId: string | null = null;
      if (currentProduct) {
        targetProductId = currentProduct.id;
      } else {
        try {
          const newProduct = await customerProductService.create({
            customerId: targetCustomerId,
            productName: customEquipmentName.trim(),
            productType: "existing",
            categoryId: selectedProductCategoryId,
          });
          targetProductId = newProduct.id;
          createdManualProductId = newProduct.id;
        } catch (prodErr: unknown) {
          const msg = prodErr instanceof Error ? prodErr.message : String(prodErr);
          toast.error(`Equipment asset registration failed: ${msg}`);
          setIsSubmitting(false);
          return;
        }
      }

      if (!targetProductId) {
        toast.error("Please select or specify the equipment for this service request.");
        setIsSubmitting(false);
        return;
      }

      // 3. Create Service Request via API (rollback manual product if request fails)
      let res: Awaited<ReturnType<typeof customerServiceRequestService.createServiceRequest>>;
      try {
        res = await customerServiceRequestService.createServiceRequest({
          customerType: (isNewGuestCustomer || matchedExistingGuest) ? "Guest" : "Existing",
          customerId: targetCustomerId,
          customerProductId: targetProductId,
          serviceCategory,
          serviceType,
          serviceLocation: serviceLocation.trim(),
          scheduledDate,
          timeSlot,
          priority,
          technicianId: selectedTech?.id || null,
          technicianName: selectedTech?.name || null,
          complaintRemarks: complaintRemark,
          internalNotes: internalNote,
        });
      } catch (srErr: unknown) {
        if (createdManualProductId) {
          await customerProductService.delete(createdManualProductId).catch(() => {});
        }
        throw srErr;
      }

      // 4. Synchronize with legacy service calls list cache for backward compatibility
      try {
        const savedCalls = localStorage.getItem("service_calls_list");
        const list = savedCalls ? JSON.parse(savedCalls) : [];
        const newCallItem = {
          id: res.requestNumber,
          customer: customerName.trim(),
          product: currentProduct?.productName || customEquipmentName || "General Equipment",
          type: `${serviceCategory} (${serviceType})`,
          priority: priority,
          status: selectedTech ? "Assigned" : "Scheduled",
          tech: selectedTech?.name || "Unassigned",
          scheduled: `${scheduledDate} ${timeSlot}`,
          city: customerCity || "Bengaluru",
          remarks: complaintRemark,
        };
        list.unshift(newCallItem);
        localStorage.setItem("service_calls_list", JSON.stringify(list));
      } catch {
        // ignore local storage cache error
      }

      // 5. Synchronize with customer timeline
      try {
        const savedTimeline = localStorage.getItem(`timeline_${targetCustomerId}`);
        const timelineList = savedTimeline ? JSON.parse(savedTimeline) : [];
        const newTimelineItem = {
          iconName: "Wrench",
          tone: "info",
          title: `Service Request Created (${res.requestNumber})`,
          desc: `${serviceCategory} (${serviceType}) scheduled on ${scheduledDate}. Assigned to ${selectedTech?.name || "Field Agent"}. Notes: ${complaintRemark}`,
          time: "Just now",
        };
        timelineList.unshift(newTimelineItem);
        localStorage.setItem(`timeline_${targetCustomerId}`, JSON.stringify(timelineList));
      } catch {
        // ignore timeline localstorage cache error
      }

      toast.success(`Service request ${res.requestNumber} scheduled successfully!`);
      router.navigate({ to: "/services", search: { tab: "assigned" } as never });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Failed to schedule service request: ${msg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <BackButton fallbackTo="/service-list" />
          <span className="font-bold tracking-tight">Create Service Request & Schedule Call</span>
        </div>
      }
    >
      <div className="max-w-5xl mx-auto space-y-6 pb-16">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* ─────────────────────────────────────────────────────────────
              SECTION 1: Customer Information & Search
          ───────────────────────────────────────────────────────────── */}
          <SectionCard
            icon={User}
            title="1. Customer Information"
            accentClass="bg-primary/5 text-primary"
            rightAction={
              Boolean(customerId) ? (
                <Badge
                  variant="outline"
                  className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 text-[11px] font-bold px-2 py-0.5 flex items-center gap-1 shadow-2xs"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  Existing Customer Profile
                </Badge>
              ) : customerPhone.trim().length >= 7 && !isSearchingCustomer && customerSuggestions.length === 0 ? (
                <Badge
                  variant="outline"
                  className="bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-300 text-[11px] font-bold px-2 py-0.5 shadow-2xs"
                >
                  New Customer
                </Badge>
              ) : null
            }
          >
            <div className="space-y-4">
              {/* Customer Mobile & Name Search Grid matching Create Sales Invoice */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                {/* 1. Customer Mobile Number */}
                <div ref={suggestionsContainerRef} className="relative space-y-1.5">
                  <div className="flex items-center justify-between min-h-[20px]">
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 text-primary" />
                      <span>Customer Mobile Number</span>{" "}
                      <span className="text-destructive font-bold">*</span>
                    </label>
                  </div>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="Enter mobile number..."
                      value={customerPhone}
                      onChange={(e) => handlePhoneChange(sanitizePhoneInput(e.target.value))}
                      onFocus={() => {
                        if (customerSuggestions.length > 0) {
                          setShowSuggestions(true);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setShowSuggestions(false);
                        } else if (e.key === "Enter" && customerSuggestions.length > 0) {
                          e.preventDefault();
                          selectExistingCustomer(customerSuggestions[0]);
                        }
                      }}
                      className="pl-9 pr-8 h-10 text-sm font-medium bg-background"
                      required
                    />
                    {isSearchingCustomer && (
                      <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      </div>
                    )}
                  </div>

                  {/* Autocomplete Suggestions Dropdown */}
                  {showSuggestions && customerSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto rounded-lg border border-border bg-popover text-popover-foreground shadow-lg">
                      <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/40">
                        Matching Customers ({customerSuggestions.length})
                      </div>
                      {customerSuggestions.map((c) => (
                        <div
                          key={c.id}
                          onClick={() => selectExistingCustomer(c)}
                          className="flex items-center justify-between px-3.5 py-2.5 hover:bg-muted/70 cursor-pointer border-b border-border/40 last:border-0 transition-colors"
                        >
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-semibold text-foreground">{c.name}</p>
                              {c.isGuest && (
                                <Badge
                                  variant="outline"
                                  className="text-[9px] px-1.5 py-0 font-bold uppercase bg-amber-500/10 text-amber-700 border-amber-300"
                                >
                                  Guest
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                              <span>{c.phone || "No phone"}</span>
                              {c.city && <span>• {c.city}</span>}
                            </p>
                          </div>
                          <Badge variant="outline" className="text-[10px] font-semibold">
                            Select
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Customer Name */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between min-h-[20px]">
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                      <User className="h-3.5 w-3.5 text-primary" />
                      <span>Customer Name</span>{" "}
                      <span className="text-destructive font-bold">*</span>
                    </label>
                  </div>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Enter customer name..."
                      value={customerName}
                      onChange={(e) => handleNameChange(e.target.value)}
                      onFocus={() => {
                        if (customerSuggestions.length > 0) {
                          setShowSuggestions(true);
                        }
                      }}
                      className="pl-9 pr-8 h-10 text-sm font-medium bg-background"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Selected Customer Summary Card */}
              {Boolean(customerId) && (
                <div className="bg-muted/30 border border-border/70 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0 border border-primary/20">
                      {getInitials(customerName)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground">{customerName}</span>
                        <span
                          className={
                            selectedCustomerIsGuest
                              ? "text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 border border-amber-300 uppercase"
                              : "text-[10px] font-bold px-2 py-0.5 rounded-full bg-muted text-muted-foreground uppercase"
                          }
                        >
                          {selectedCustomerIsGuest ? "Guest" : customerType}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {customerPhone} {customerCity ? `• ${customerCity}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                      Registered Equipment
                    </span>
                    <span className="text-xs font-semibold text-primary">
                      {isLoadingCustomerAssets
                        ? "Loading equipment..."
                        : `${products.length} Products on File`}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </SectionCard>

          {/* ─────────────────────────────────────────────────────────────
              SECTION 2 & 3: Two-Column Form Layout
          ───────────────────────────────────────────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Service Information (lg:col-span-2) */}
            <div className="lg:col-span-2 space-y-5">
              <SectionCard
                icon={Wrench}
                title="2. Service Details & Scheduling"
                accentClass="bg-primary/5 text-primary"
                rightAction={
                  coverageInfo.tone === "warranty" ? (
                    <Badge
                      variant="outline"
                      className="text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-[11px] font-bold flex items-center gap-1"
                    >
                      <ShieldCheck className="h-3 w-3" />
                      {coverageInfo.label}
                    </Badge>
                  ) : coverageInfo.tone === "amc" ? (
                    <Badge
                      variant="outline"
                      className="text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border-blue-300 text-[11px] font-bold flex items-center gap-1"
                    >
                      <FileCheck2 className="h-3 w-3" />
                      {coverageInfo.label}
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="text-muted-foreground bg-muted/60 border-border text-[11px] font-semibold flex items-center gap-1"
                    >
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
                        <span>
                          {isManualProduct ? "Manual Product Name" : "Select Registered Product"}{" "}
                          <span className="text-destructive font-bold">*</span>
                        </span>
                        {products.length > 0 && isManualProduct && (
                          <button
                            type="button"
                            onClick={() => {
                              const firstId = products[0]?.id || "";
                              setSelectedProductId(firstId);
                              setCustomEquipmentName("");
                              if (firstId) {
                                evaluateCoverage(firstId, products, warranties, amcContracts);
                              }
                            }}
                            className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                          >
                            Select existing
                          </button>
                        )}
                      </label>
                      {products.length > 0 && !isManualProduct ? (
                        <Select
                          value={selectedProductId}
                          onValueChange={handleProductChange}
                          disabled={isLoadingCustomerAssets}
                        >
                          <SelectTrigger className="h-10 text-sm bg-background">
                            <SelectValue
                              placeholder={
                                isLoadingCustomerAssets
                                  ? "Loading products..."
                                  : "Select Product"
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {products.map((p) => {
                              const activeSvc = activeServiceByProduct[p.id];
                              return (
                                <SelectItem key={p.id} value={p.id}>
                                  {p.productName}{" "}
                                  {p.serialNumber ? `(S/N: ${p.serialNumber})` : ""}
                                  {activeSvc ? ` · Active: ${activeSvc.requestNumber}` : ""}
                                </SelectItem>
                              );
                            })}
                            {selectedCustomerIsGuest && (
                              <SelectItem
                                value="__manual__"
                                className="font-semibold text-primary border-t border-border/60 mt-1 pt-2"
                              >
                                + Enter manual product
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          placeholder="e.g. HVAC Split AC 2 Ton / RO System"
                          value={customEquipmentName}
                          onChange={(e) => setCustomEquipmentName(e.target.value)}
                          className="h-10 text-sm bg-background"
                        />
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
                            <strong>{activeProductService.status}</strong>) is already scheduled for this product.
                            Complete/close or cancel it before scheduling another.
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Highlighted Product Category (read-only from selected product, or mandatory dropdown for new/manual equipment) */}
                    {(() => {
                      const selProd = isManualProduct
                        ? undefined
                        : products.find((p) => p.id === selectedProductId) || products[0];
                      if (!selProd) {
                        return (
                          <div>
                            <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                              Product Category <span className="text-destructive font-bold">*</span>
                            </label>
                            <Select
                              value={selectedProductCategoryId}
                              onValueChange={setSelectedProductCategoryId}
                              disabled={isLoadingMasterData || productCategories.length === 0}
                            >
                              <SelectTrigger className="h-10 text-sm bg-background border-primary/40">
                                <SelectValue
                                  placeholder={
                                    isLoadingMasterData
                                      ? "Loading categories..."
                                      : productCategories.length === 0
                                        ? "No product categories found"
                                        : "Select Product Category"
                                  }
                                />
                              </SelectTrigger>
                              <SelectContent>
                                {productCategories.map((cat) => (
                                  <SelectItem key={cat.id} value={cat.id}>
                                    {cat.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        );
                      }
                      return (
                        <div>
                          <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                            Product Category
                          </label>
                          <Input
                            readOnly
                            value={
                              (selProd as { categoryName?: string | null }).categoryName ||
                              (selProd as { productCategoryName?: string | null }).productCategoryName ||
                              productCategories.find((c) => c.id === selProd.categoryId)?.name ||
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
                        disabled={isLoadingMasterData || serviceCategories.length === 0}
                      >
                        <SelectTrigger className="h-10 text-sm bg-background">
                          <SelectValue
                            placeholder={
                              isLoadingMasterData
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
                      {serviceCategories.length === 0 && !isLoadingMasterData ? (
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

                  {/* Row 2: Service Coverage Type pills selector */}
                  <div>
                    <label className="text-xs font-semibold text-foreground flex items-center justify-between mb-1.5">
                      <span>
                        Service Coverage Type <span className="text-destructive font-bold">*</span>
                      </span>
                      <span className="text-[10px] text-muted-foreground font-normal">
                        {availableCoverageTypes.length === 1
                          ? "Applicable for this product"
                          : "Preselected based on asset coverage"}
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
                        placeholder="Enter full customer service address..."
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
                        <span>Scheduled Date</span>{" "}
                        <span className="text-destructive font-bold">*</span>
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
                        <span>Time Slot</span>{" "}
                        <span className="text-destructive font-bold">*</span>
                      </label>
                      <Select value={timeSlot} onValueChange={setTimeSlot}>
                        <SelectTrigger className="h-10 text-sm bg-background">
                          <SelectValue placeholder="Select Time Slot" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Morning (09:00 - 12:00)">
                            Morning (09:00 - 12:00)
                          </SelectItem>
                          <SelectItem value="Afternoon (13:00 - 16:00)">
                            Afternoon (13:00 - 16:00)
                          </SelectItem>
                          <SelectItem value="Evening (16:00 - 19:00)">
                            Evening (16:00 - 19:00)
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                        <AlertOctagon className="h-3.5 w-3.5 text-primary" />
                        <span>Priority</span>{" "}
                        <span className="text-destructive font-bold">*</span>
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

            {/* Right Column: Technician Assignment (lg:col-span-1) */}
            <div className="space-y-5">
              <SectionCard
                icon={Users}
                title="3. Technician Assignment"
                accentClass="bg-blue-500/5 text-blue-600 dark:text-blue-400"
              >
                <div className="space-y-4">
                  {/* Select Technician */}
                  <div>
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      Assign Field Technician <span className="text-destructive font-bold">*</span>
                    </label>
                    <Select
                      value={selectedTechId || undefined}
                      onValueChange={(val) => setSelectedTechId(val)}
                      disabled={isLoadingMasterData}
                    >
                      <SelectTrigger className="h-10 text-sm bg-background">
                        <SelectValue
                          placeholder={
                            isLoadingMasterData ? "Loading fleet..." : "Select Technician"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {activeTechnicians.map((tech) => (
                          <SelectItem key={tech.id} value={tech.id}>
                            {tech.name} ({tech.role?.name || tech.staffType})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Selected Tech Profile Card */}
                  {selectedTech && (
                    <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5 flex items-center gap-3">
                      <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-base border border-primary/20 shrink-0">
                        {getInitials(selectedTech.name)}
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-bold text-foreground text-sm truncate">
                          {selectedTech.name}
                        </div>
                        <div className="text-xs text-muted-foreground font-semibold">
                          Emp ID: {selectedTech.code || `#TECH-${selectedTech.id.substring(0, 4)}`}
                        </div>
                        <div className="text-[10px] uppercase font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded w-fit">
                          {selectedTech.role?.name || selectedTech.staffType || "Field Engineer"}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Internal Fleet Instructions */}
                  <div>
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      Technician Instructions / Fleet Notes
                    </label>
                    <Textarea
                      value={internalNote}
                      onChange={(e) => setInternalNote(e.target.value)}
                      placeholder="Special instructions for field agent, required tools..."
                      rows={3}
                      className="text-sm bg-background resize-none"
                    />
                  </div>
                </div>
              </SectionCard>
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────────
              SECTION 4: Submission Actions
          ───────────────────────────────────────────────────────────── */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.navigate({ to: "/service-list" })}
              disabled={isSubmitting}
              className="h-10 px-6 font-semibold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || Boolean(activeProductService)}
              className="h-10 px-8 font-bold bg-primary hover:bg-primary/95 text-primary-foreground shadow-md cursor-pointer gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Scheduling Service...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Schedule & Dispatch</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
