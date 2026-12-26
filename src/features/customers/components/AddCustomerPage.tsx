import React, { useState, useCallback, useMemo, useEffect } from "react";
import { useRouter, Link } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { AppShell } from "@/components/app-shell";
import { BackButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ArrowLeft,
  Save,
  X,
  User,
  Building2,
  Briefcase,
  CreditCard,
  ShieldCheck,
  Check,
  MapPin,
  Settings,
  UploadCloud,
  FileCheck,
  Tag,
  Tags,
  Calendar,
  Sparkles,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { customerService } from "../services/customer.service";
import { mediaService } from "@/features/media/media.service";
import { CUSTOMER_DOCUMENT_ACCEPT_ATTR } from "@/features/media/media.config";
import { leadService } from "@/features/leads/services/lead.service";
import { CombinedLeadSourceSelect } from "@/components/shared/CombinedLeadSourceSelect";
import type { CombinedLeadSourceType } from "@/types/referral.types";
import type { CreateCustomerApiInput, UpdateCustomerApiInput } from "@/types/customer.types";
import { formatDateISO, toSafeDate } from "@/lib/date-utils";
import { useMasterOptions } from "@/features/masters";
import { toast } from "sonner";
import { isValidTenDigitPhone, sanitizePhoneInput } from "@/lib/phone";

export interface CustomerNewSearchProps {
  name?: string;
  phone?: string;
  address?: string;
  source?: string;
  leadId?: string;
  value?: string;
  id?: string;
  editId?: string;
  segment?: string;
  customerSegment?: string;
}

interface DocumentAttachment {
  mediaId?: string;
  name: string;
  type: string;
  category?: string;
  size: string;
  url?: string;
  data?: string;
}

const SPECIAL_DAY_OPTIONS = [
  { value: "none", label: "None / Not Applicable" },
  { value: "Company Foundation Day", label: "🏢 Company Foundation Day (B2B)" },
  { value: "Annual Contract Renewal", label: "📋 Annual Contract / AMC Renewal (B2B)" },
  { value: "Birthday", label: "🎂 Birthday (B2C)" },
  { value: "Marriage / Anniversary Day", label: "💍 Marriage / Anniversary Day (B2C)" },
  { value: "House Warming / Opening", label: "🏡 House Warming / Office Opening" },
  { value: "Other Special Day", label: "✨ Other Special Day" },
] as const;

/**
 * Intelligently decomposes unstructured address strings into discrete fields
 */
function parseInitialAddress(rawAddress?: string) {
  if (!rawAddress) {
    return {
      houseNumber: "",
      buildingName: "",
      landmark: "",
      mainArea: "",
      city: "",
      pincode: "",
    };
  }

  const text = rawAddress.trim();
  const pinMatch = text.match(/\b(\d{6})\b/);
  const pincode = pinMatch ? pinMatch[1] : "";
  const parts = text.split(",").map((p) => p.trim()).filter(Boolean);

  let houseNumber = "";
  let buildingName = "";
  let landmark = "";
  let mainArea = "";
  let city = "";

  const knownCities = [
    "Nizamabad",
    "Bengaluru",
    "Bangalore",
    "Hyderabad",
    "Secunderabad",
    "Warangal",
    "Karimnagar",
    "Mumbai",
    "Pune",
    "Delhi",
    "Chennai",
  ];

  for (const part of parts) {
    const clean = part.replace(/\b\d{6}\b/, "").trim();
    for (const c of knownCities) {
      if (clean.toLowerCase().includes(c.toLowerCase())) {
        city = c;
        break;
      }
    }
  }

  if (parts.length >= 1) {
    const first = parts[0];
    if (/f-no|h-no|door|flat|plot|house|no\./i.test(first) || parts.length > 2) {
      houseNumber = first;
    } else {
      buildingName = first;
    }
  }

  if (parts.length >= 2) {
    const second = parts[1];
    if (/near|opp|behind|beside/i.test(second)) {
      landmark = second;
    } else if (!buildingName) {
      buildingName = second;
    } else {
      mainArea = second;
    }
  }

  if (parts.length >= 3) {
    const third = parts[2];
    if (/near|opp|behind|beside/i.test(third)) {
      landmark = third;
    } else if (!mainArea) {
      mainArea = third.replace(/\b\d{6}\b/, "").trim();
    }
  }

  return {
    houseNumber: houseNumber || (parts[0] && parts[0] !== city ? parts[0] : ""),
    buildingName: buildingName || (parts[1] && parts[1] !== city ? parts[1] : ""),
    landmark: landmark || "",
    mainArea: mainArea || "",
    city: city || "",
    pincode: pincode || "",
  };
}

/* ──────────────── Section Card component matching NewBillingPage ──────────────── */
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

export function AddCustomerPage({ initialValues }: { initialValues?: CustomerNewSearchProps }) {
  const router = useRouter();
  const editCustomerId = initialValues?.editId || initialValues?.id;
  const isEditMode = Boolean(editCustomerId);
  const parsedAddress = useMemo(() => parseInitialAddress(initialValues?.address), [initialValues?.address]);

  // Customer Segment: "B2C" (Individual / Retail) vs "B2B" (Business / Commercial)
  const [customerSegment, setCustomerSegment] = useState<"B2C" | "B2B">(() => {
    const explicitSegment = (initialValues?.customerSegment || initialValues?.segment || "").toUpperCase();
    if (explicitSegment === "B2B") return "B2B";
    if (explicitSegment === "B2C") return "B2C";
    if (initialValues?.name && /(?:pvt|ltd|llp|inc|corp|industries|solutions|enterprises|agency|technologies)/i.test(initialValues.name)) {
      return "B2B";
    }
    return "B2C";
  });

  const [validationErrors, setValidationErrors] = useState<{
    customerName?: string;
    contactPerson?: string;
    phone?: string;
    pincode?: string;
    city?: string;
  }>({});

  useEffect(() => {
    document.title = isEditMode ? "Edit Customer — Service360" : "Add New Customer — Service360";
  }, [isEditMode]);

  // Form State
  const cleanInitialPhone = String(initialValues?.phone || "").replace(/^"|"$/g, "").trim();
  const [formData, setFormData] = useState(() => ({
    // Customer Profile & B2B / B2C Metadata
    customerName: initialValues?.name || "",
    tradeName: "",
    contactPerson: customerSegment === "B2B" ? (initialValues?.name || "") : "",
    designation: "",
    pan: "",
    siteAddress: "",
    differentSiteAddress: false,
    customerType: "",
    customerTypeId: "",
    customerCategory: "",
    customerCategoryId: "",
    customerTag: "",
    customerTagId: "",
    phone: cleanInitialPhone,
    whatsapp: cleanInitialPhone,
    email: "",
    dob: "",
    specialDay: "none",
    customSpecialDayName: "",
    specialDate: "",
    notes: "",

    gstId: "",
    status: "Active",

    // Operational Details
    zone: "",
    zoneId: "",
    mainArea: parsedAddress.mainArea || "",
    referenceSource: initialValues?.source || "",
    customerSourceType: "lead_source" as CombinedLeadSourceType,
    customerSourceId: "",
    referralId: "",

    // Address
    houseNumber: parsedAddress.houseNumber || "",
    buildingName: parsedAddress.buildingName || "",
    landmark: parsedAddress.landmark || "",
    addressMainArea: parsedAddress.mainArea || "",
    pincode: parsedAddress.pincode || "",
    city: parsedAddress.city || "",
    mapLink: "",
  }));

  const [sameWhatsApp, setSameWhatsApp] = useState(true);

  // Master Dropdown Options loaded via APIs
  const {
    customerTypes: apiCustomerTypes,
    customerCategories: apiCustomerCategories,
    customerTags: apiCustomerTags,
    leadSources: apiLeadSources,
    locations: apiLocations,
  } = useMasterOptions([
    "customer-types",
    "customer-categories",
    "customer-tags",
    "lead-sources",
    "locations",
  ]);

  const zoneOptionsList = useMemo(() => {
    if (apiLocations && apiLocations.length > 0) {
      return apiLocations.map((loc) => ({
        id: loc.id,
        name: loc.name,
      }));
    }
    return [];
  }, [apiLocations]);

  // Find the selected location item based on zoneId or zone name
  const selectedZoneItem = useMemo(() => {
    return apiLocations.find((loc) => {
      if (formData.zoneId && loc.id === formData.zoneId) return true;
      if (formData.zone && loc.name.toLowerCase() === formData.zone.toLowerCase()) return true;
      return false;
    });
  }, [apiLocations, formData.zoneId, formData.zone]);

  // Dynamic Main Areas for the currently selected Zone from the API
  const mainAreaOptions = useMemo<string[]>(() => {
    if (selectedZoneItem?.mainAreas && selectedZoneItem.mainAreas.length > 0) {
      return selectedZoneItem.mainAreas;
    }
    const metaAreas = selectedZoneItem?.meta?.mainAreas;
    if (Array.isArray(metaAreas) && metaAreas.length > 0) {
      return metaAreas.map((a: unknown) => String(a).trim()).filter(Boolean);
    }
    return [];
  }, [selectedZoneItem]);

  // Synchronize master IDs when API options or initial values resolve
  useEffect(() => {
    if (apiCustomerTypes.length > 0 && !formData.customerTypeId && formData.customerType) {
      const match = apiCustomerTypes.find(
        (t) => t.name.toLowerCase() === formData.customerType.toLowerCase() || t.id === formData.customerType
      );
      if (match) {
        setFormData((prev) => ({ ...prev, customerTypeId: match.id, customerType: match.name }));
      }
    }
  }, [apiCustomerTypes, formData.customerTypeId, formData.customerType]);

  useEffect(() => {
    if (apiCustomerCategories.length > 0 && !formData.customerCategoryId && formData.customerCategory) {
      const match = apiCustomerCategories.find(
        (c) => c.name.toLowerCase() === formData.customerCategory.toLowerCase() || c.id === formData.customerCategory
      );
      if (match) {
        setFormData((prev) => ({ ...prev, customerCategoryId: match.id, customerCategory: match.name }));
      }
    }
  }, [apiCustomerCategories, formData.customerCategoryId, formData.customerCategory]);

  useEffect(() => {
    if (apiCustomerTags.length > 0 && !formData.customerTagId && formData.customerTag) {
      const match = apiCustomerTags.find(
        (tg) => tg.name.toLowerCase() === formData.customerTag.toLowerCase() || tg.id === formData.customerTag
      );
      if (match) {
        setFormData((prev) => ({ ...prev, customerTagId: match.id, customerTag: match.name }));
      }
    }
  }, [apiCustomerTags, formData.customerTagId, formData.customerTag]);

  useEffect(() => {
    if (formData.customerSourceType !== "referral" && apiLeadSources.length > 0) {
      const targetSource = formData.referenceSource || initialValues?.source;
      if (!formData.customerSourceId && targetSource) {
        const match = apiLeadSources.find(
          (s) => s.name.toLowerCase() === targetSource.toLowerCase() || s.id === targetSource
        );
        if (match) {
          setFormData((prev) => ({ ...prev, customerSourceId: match.id, referenceSource: match.name }));
        }
      }
    }
  }, [apiLeadSources, formData.customerSourceId, formData.customerSourceType, formData.referenceSource, initialValues?.source]);

  useEffect(() => {
    if (zoneOptionsList.length > 0 && !formData.zoneId && formData.zone) {
      const match = zoneOptionsList.find(
        (z) => z.name.toLowerCase() === formData.zone.toLowerCase() || z.id === formData.zone
      );
      if (match) {
        setFormData((prev) => ({ ...prev, zoneId: match.id, zone: match.name }));
      }
    }
  }, [zoneOptionsList, formData.zoneId, formData.zone]);

  // Synchronize mainArea with the selected zone's mainAreas
  useEffect(() => {
    if (mainAreaOptions.length > 0) {
      if (!formData.mainArea || !mainAreaOptions.includes(formData.mainArea)) {
        setFormData((prev) => ({
          ...prev,
          mainArea: mainAreaOptions[0],
          addressMainArea:
            !prev.addressMainArea || !mainAreaOptions.includes(prev.addressMainArea)
              ? mainAreaOptions[0]
              : prev.addressMainArea,
        }));
      }
    }
  }, [mainAreaOptions, formData.mainArea]);

  // Attachments State
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFileName, setPhotoFileName] = useState("");
  const [documents, setDocuments] = useState<DocumentAttachment[]>([]);
  const [docCategory, setDocCategory] = useState<string>("PAN Card");
  const [isUploadingDocs, setIsUploadingDocs] = useState(false);
  const [removingDocId, setRemovingDocId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingCustomer, setIsLoadingCustomer] = useState(false);

  // Fetch existing customer data in edit mode
  useEffect(() => {
    if (!editCustomerId) return;
    const targetId = editCustomerId;
    let active = true;

    async function loadCustomer() {
      setIsLoadingCustomer(true);
      try {
        const c =
          (await customerService.fetchCustomerById(targetId, true)) ||
          (await customerService.resolveCustomer(targetId));
        if (!active || !c) return;

        try {
          const existingDocs = await mediaService.list("customer_document", targetId);
          if (active && existingDocs.length > 0) {
            setDocuments(
              existingDocs.map((asset) => {
                const bytes = Number(asset.sizeBytes || 0);
                const sizeStr =
                  bytes > 1024 * 1024
                    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
                    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
                return {
                  mediaId: asset.mediaId,
                  name: asset.originalName || "Customer Document",
                  type: asset.contentType || "Document",
                  category: asset.category || undefined,
                  size: sizeStr,
                  url: asset.url,
                };
              }),
            );
          }
        } catch {
          // Keep empty documents list if media fetch fails transiently
        }

        let parsedSpecialDay = "none";
        let customOccasion = "";
        if (c.specialDay) {
          const known = SPECIAL_DAY_OPTIONS.find((opt) => opt.value === c.specialDay);
          if (known) {
            parsedSpecialDay = known.value;
          } else {
            parsedSpecialDay = "Other Special Day";
            customOccasion = c.specialDay;
          }
        }

        const explicitSegment = (c.customerSegment || "").toString().trim().toUpperCase();
        const isB2B =
          explicitSegment === "B2B"
            ? true
            : explicitSegment === "B2C"
              ? false
              : Boolean(c.gstin || c.gstId) ||
                Boolean(c.pan) ||
                Boolean(c.designation) ||
                /(?:business|commercial|dealer|distributor)/i.test(c.customerType || c.type || "");
        setCustomerSegment(isB2B ? "B2B" : "B2C");

        setFormData({
          customerName: c.name || "",
          tradeName: c.tradeName || "",
          contactPerson: c.contactPerson || c.contact || "",
          designation: c.designation || "",
          pan: c.pan || (c.gstin && c.gstin.length >= 12 ? c.gstin.substring(2, 12).toUpperCase() : ""),
          siteAddress: c.siteAddress || "",
          differentSiteAddress: Boolean(c.siteAddress && c.siteAddress.trim().length > 0),
          customerType: c.customerType || c.type || "",
          customerTypeId: c.customerTypeId || "",
          customerCategory: c.customerCategory || "",
          customerCategoryId: c.customerCategoryId || "",
          customerTag: c.customerTag || "",
          customerTagId: c.customerTagId || "",
          phone: c.phone || "",
          whatsapp: c.whatsapp || c.phone || "",
          email: c.email || "",
          dob: formatDateISO(c.dob),
          specialDay: parsedSpecialDay,
          customSpecialDayName: customOccasion,
          specialDate: formatDateISO(c.specialDate),
          notes: c.notes || c.note || "",
          gstId: c.gstin || c.gstId || "",
          status: c.status || "Active",
          zone: c.operationalDetails?.zone || "",
          zoneId: c.operationalDetails?.zoneId || "",
          mainArea: c.addressDetails?.mainArea || c.area || "",
          referenceSource: c.referralName || c.customerSource || c.operationalDetails?.referenceSource || "",
          customerSourceType: c.customerSourceType || (c.referralId ? "referral" : "lead_source"),
          customerSourceId: c.customerSourceId || c.operationalDetails?.customerSourceId || "",
          referralId: c.referralId || "",
          houseNumber: c.addressDetails?.houseNumber || "",
          buildingName: c.addressDetails?.buildingName || "",
          landmark: c.addressDetails?.landmark || "",
          addressMainArea: c.addressDetails?.addressArea || c.addressDetails?.mainArea || c.area || "",
          pincode: c.addressDetails?.pincode || c.pincode || "",
          city: c.city || c.addressDetails?.city || "",
          mapLink: c.addressDetails?.mapLink || "",
        });

        if (c.phone) setSameWhatsApp(!c.whatsapp || c.whatsapp === c.phone);

        if (c.profileImage) {
          setPhotoPreview(c.profileImage);
        }
        if (c.documents && c.documents.length > 0) {
          setDocuments(c.documents);
        }
      } catch (err) {
        console.error("Failed to load customer for edit:", err);
        toast.error("Could not load customer details for editing.");
      } finally {
        if (active) {
          setIsLoadingCustomer(false);
        }
      }
    }

    void loadCustomer();
    return () => {
      active = false;
    };
  }, [editCustomerId]);

  // Generic Field Updater
  const updateField = useCallback(<K extends keyof typeof formData>(field: K, value: (typeof formData)[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  // Segment Switcher: B2C <-> B2B
  const handleSegmentChange = useCallback(
    (segment: "B2C" | "B2B") => {
      setCustomerSegment(segment);
      if (segment === "B2B") {
        setFormData((prev) => ({
          ...prev,
          customerTypeId: "",
          customerType: "",
          customerCategoryId: "",
          customerCategory: "",
          zoneId: "",
          zone: "",
          mapLink: "",
          specialDay:
            prev.specialDay === "none" || prev.specialDay === "Birthday"
              ? "Company Foundation Day"
              : prev.specialDay,
        }));
      } else {
        const b2cType = apiCustomerTypes.find((t) =>
          /(?:individual|retail|consumer)/i.test(t.name)
        );
        if (b2cType) {
          setFormData((prev) => ({
            ...prev,
            customerTypeId: b2cType.id,
            customerType: b2cType.name,
            specialDay: prev.specialDay === "Company Foundation Day" ? "none" : prev.specialDay,
          }));
        }
      }
    },
    [apiCustomerTypes]
  );

  // Handle GSTIN change with automatic PAN extraction and B2B auto-suggest
  const handleGstChange = useCallback(
    (val: string) => {
      const cleanGst = val.toUpperCase().replace(/\s+/g, "");
      setFormData((prev) => {
        let derivedPan = prev.pan;
        if (cleanGst.length >= 12) {
          const extracted = cleanGst.substring(2, 12);
          if (/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(extracted)) {
            derivedPan = !derivedPan || derivedPan.length < 10 ? extracted : derivedPan;
          }
        }
        return {
          ...prev,
          gstId: cleanGst,
          pan: derivedPan,
        };
      });

      if (!isEditMode && cleanGst.length >= 3 && customerSegment === "B2C") {
        setCustomerSegment("B2B");
      }
    },
    [customerSegment, isEditMode]
  );

  // Live GSTIN & PAN format checks
  const isGstValid = useMemo(() => {
    if (!formData.gstId) return null;
    return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(formData.gstId);
  }, [formData.gstId]);

  const isPanValid = useMemo(() => {
    if (!formData.pan) return null;
    return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(formData.pan);
  }, [formData.pan]);

  // Handlers for File Attachments
  const handlePhotoUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDocsUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;

      const selectedFiles = Array.from(files);
      e.target.value = "";
      setIsUploadingDocs(true);

      try {
        const uploadedList: DocumentAttachment[] = [];
        for (const file of selectedFiles) {
          const asset = await mediaService.upload("customer_document", file, {
            category: docCategory,
          });
          const bytes = asset.sizeBytes ?? file.size;
          const sizeStr =
            bytes > 1024 * 1024
              ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
              : `${Math.max(1, Math.round(bytes / 1024))} KB`;
          uploadedList.push({
            mediaId: asset.mediaId,
            name: asset.originalName || file.name,
            type: asset.contentType || file.type || "Document",
            category: asset.category || docCategory,
            size: sizeStr,
            url: asset.url,
          });
        }
        setDocuments((prev) => [...prev, ...uploadedList]);
        toast.success(`${uploadedList.length} document${uploadedList.length === 1 ? "" : "s"} uploaded.`);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to upload document";
        toast.error(msg);
      } finally {
        setIsUploadingDocs(false);
      }
    },
    [docCategory],
  );

  const removeDocument = useCallback(
    async (index: number) => {
      const target = documents[index];
      if (!target) return;
      if (target.mediaId) {
        setRemovingDocId(target.mediaId);
        try {
          await mediaService.remove(target.mediaId);
        } catch (err: unknown) {
          toast.error(err instanceof Error ? err.message : "Failed to remove document");
          setRemovingDocId(null);
          return;
        }
        setRemovingDocId(null);
      }
      setDocuments((prev) => prev.filter((_, i) => i !== index));
    },
    [documents],
  );

  const attachCustomerDocuments = async (customerId: string, mediaIds: string[]): Promise<boolean> => {
    if (mediaIds.length === 0) return true;
    try {
      await mediaService.attach("customer_document", customerId, mediaIds);
      return true;
    } catch {
      try {
        await mediaService.attach("customer_document", customerId, mediaIds);
        return true;
      } catch {
        return false;
      }
    }
  };

  // Form Submit Handler connecting to POST /api/customers
  useEffect(() => {
    if (isEditMode || !initialValues?.leadId) return;
    let active = true;
    leadService
      .getLeadById(initialValues.leadId)
      .then((lead) => {
        if (!active || !lead) return;
        const type: CombinedLeadSourceType =
          lead.sourceType === "referral" || lead.referral?.id ? "referral" : "lead_source";
        setFormData((prev) => ({
          ...prev,
          customerSourceType: type,
          customerSourceId: type === "lead_source" ? (lead.source?.id || lead.leadSourceId || "") : "",
          referralId: type === "referral" ? (lead.referral?.id || lead.referralId || "") : "",
          referenceSource: lead.referral?.name || lead.source?.name || prev.referenceSource,
        }));
      })
      .catch(() => {
        // Fallback to backend sourceLeadId inheritance on submit
      });
    return () => {
      active = false;
    };
  }, [isEditMode, initialValues?.leadId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const {
      customerName,
      tradeName,
      contactPerson,
      designation,
      pan,
      siteAddress,
      differentSiteAddress,
      phone,
      whatsapp,
      email,
      notes,
      customerType,
      customerTypeId,
      customerCategory,
      customerCategoryId,
      customerTag,
      customerTagId,
      dob,
      specialDay,
      customSpecialDayName,
      specialDate,
      gstId,
      zone,
      zoneId,
      mainArea,
      referenceSource,
      customerSourceType,
      customerSourceId,
      referralId,
      houseNumber,
      buildingName,
      landmark,
      addressMainArea,
      pincode,
      city,
      mapLink,
    } = formData;

    const isB2B = customerSegment === "B2B";
    const nextErrors: {
      customerName?: string;
      contactPerson?: string;
      phone?: string;
      pincode?: string;
      city?: string;
    } = {};

    if (!customerName.trim()) {
      nextErrors.customerName = isB2B
        ? "Company / Business Legal Name is required."
        : "Customer Full Name is required.";
    }
    if (isB2B && !contactPerson.trim()) {
      nextErrors.contactPerson = "Primary Contact Person is required for B2B accounts.";
    }
    if (!phone.trim()) {
      nextErrors.phone = "Phone Number is required.";
    } else if (!isValidTenDigitPhone(phone)) {
      nextErrors.phone = "Primary phone number must be exactly 10 digits.";
    }
    if (pincode.trim() && !/^\d{6}$/.test(pincode.trim())) {
      nextErrors.pincode = "Pincode must be exactly 6 digits.";
    }
    if (!city.trim()) {
      nextErrors.city = "City is required.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setValidationErrors(nextErrors);
      const firstErr =
        nextErrors.customerName ||
        nextErrors.contactPerson ||
        nextErrors.phone ||
        nextErrors.pincode ||
        nextErrors.city ||
        "Please fix the highlighted errors.";
      toast.error(firstErr);
      return;
    }
    setValidationErrors({});

    const isUuid = (val?: string): boolean =>
      Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim()));

    if (whatsapp.trim() && !isValidTenDigitPhone(whatsapp)) {
      toast.error("WhatsApp number must be exactly 10 digits.");
      return;
    }

    if (!isB2B && customerSourceType === "referral" && !isUuid(referralId)) {
      toast.error("Please select a valid referral partner.");
      return;
    }

    setIsSubmitting(true);

    try {
      const fullAddressParts = [
        houseNumber.trim(),
        buildingName.trim(),
        landmark.trim(),
        (addressMainArea || mainArea).trim(),
        city.trim(),
        pincode.trim() ? `PIN: ${pincode.trim()}` : "",
      ].filter(Boolean);

      const consolidatedAddress = fullAddressParts.join(", ") || city.trim();

      const chosenSpecialDay =
        specialDay !== "none"
          ? specialDay === "Other Special Day" && customSpecialDayName.trim()
            ? customSpecialDayName.trim()
            : specialDay
          : "";

      const parseDateToTimestamp = (dateStr?: string): number => {
        if (!dateStr) return 0;
        return toSafeDate(dateStr)?.getTime() || 0;
      };

      const resolvedCustomerTypeId =
        customerTypeId ||
        (apiCustomerTypes.find((t) => t.name === customerType || t.id === customerType)?.id || "");

      const resolvedCustomerCategoryId =
        customerCategoryId ||
        (apiCustomerCategories.find((c) => c.name === customerCategory || c.id === customerCategory)?.id || "");

      const resolvedCustomerTagId =
        customerTagId ||
        (apiCustomerTags.find((tg) => tg.name === customerTag || tg.id === customerTag)?.id || "");

      const resolvedZoneId =
        zoneId ||
        (zoneOptionsList.find((z) => z.name === zone || z.id === zone)?.id || zone || "");

      const resolvedCustomerSourceId =
        customerSourceId ||
        (apiLeadSources.find((s) => s.name === referenceSource || s.id === referenceSource)?.id || "");

      if (isEditMode && editCustomerId) {
        // Strictly typed payload according to OpenAPI PUT /api/customers/{id} schema
        const updatePayload: UpdateCustomerApiInput = {
          name: customerName.trim(),
          tradeName: tradeName.trim() || undefined,
          contactPerson: contactPerson.trim() || customerName.trim(),
          designation: designation.trim() || undefined,
          pan: pan.trim() || (gstId.trim().length >= 12 ? gstId.trim().substring(2, 12).toUpperCase() : undefined),
          siteAddress: differentSiteAddress ? siteAddress.trim() : undefined,
          phone: phone.trim(),
          email: email.trim(),
          whatsapp: whatsapp.trim() || phone.trim(),
          gstin: gstId.trim(),
          dob: parseDateToTimestamp(dob),
          specialDay: chosenSpecialDay || undefined,
          specialDate: chosenSpecialDay && specialDate ? parseDateToTimestamp(specialDate) : undefined,
          notes: notes.trim(),
          customerTypeId: !isB2B && isUuid(resolvedCustomerTypeId) ? resolvedCustomerTypeId : undefined,
          ...(!isB2B && isUuid(resolvedCustomerCategoryId) ? { customerCategoryId: resolvedCustomerCategoryId } : {}),
          ...(isUuid(resolvedCustomerTagId) ? { customerTagId: resolvedCustomerTagId } : {}),
          zoneId: !isB2B && isUuid(resolvedZoneId) ? resolvedZoneId : undefined,
          mainArea: !isB2B && isUuid(resolvedZoneId) && mainArea.trim() ? mainArea.trim() : undefined,
          ...(!isB2B && customerSourceType === "referral" && isUuid(referralId)
            ? { customerSourceType: "referral" as const, referralId, customerSourceId: null }
            : !isB2B && isUuid(resolvedCustomerSourceId)
              ? { customerSourceType: "lead_source" as const, customerSourceId: resolvedCustomerSourceId, referralId: null }
              : {}),
          houseNumber: houseNumber.trim(),
          buildingName: buildingName.trim(),
          landmark: landmark.trim(),
          addressArea: (addressMainArea || (!isB2B ? mainArea : "")).trim(),
          pincode: pincode.trim() || undefined,
          city: city.trim(),
          mapLink: !isB2B ? mapLink.trim() : undefined,
          address: consolidatedAddress,
          status: formData.status || "Active",
        };

        const updatedCustomer = await customerService.updateCustomerViaApi(editCustomerId, updatePayload, {
          customerSegment,
          tradeName: tradeName.trim() || undefined,
          designation: designation.trim() || undefined,
          pan: pan.trim() || undefined,
          siteAddress: differentSiteAddress ? siteAddress.trim() : undefined,
          profileImage: photoPreview || undefined,
          documents: documents.length > 0 ? documents : undefined,
          customerType: !isB2B ? (customerType || apiCustomerTypes.find((t) => t.id === resolvedCustomerTypeId)?.name) : undefined,
          customerCategory: !isB2B ? (customerCategory || apiCustomerCategories.find((c) => c.id === resolvedCustomerCategoryId)?.name) : undefined,
          customerTag: customerTag || apiCustomerTags.find((tg) => tg.id === resolvedCustomerTagId)?.name,
          referenceSource: !isB2B
            ? (referenceSource || (customerSourceType !== "referral" ? apiLeadSources.find((s) => s.id === resolvedCustomerSourceId)?.name : undefined))
            : undefined,
          zone: !isB2B ? (zone || zoneOptionsList.find((z) => z.id === resolvedZoneId)?.name) : undefined,
        });

        const mediaIds = documents.map((d) => d.mediaId).filter((id): id is string => Boolean(id));
        if (mediaIds.length > 0 || isEditMode) {
          const attached = await attachCustomerDocuments(editCustomerId, mediaIds);
          if (!attached) {
            toast.warning("Customer updated, but some documents could not be linked.");
          }
        }
        toast.success(`Customer profile "${updatedCustomer.name}" updated successfully!`);
        router.navigate({ to: "/customers/$id", params: { id: editCustomerId }, replace: true });
        return;
      }

      // Strictly typed payload according to OpenAPI POST /api/customers schema
      const payload: CreateCustomerApiInput = {
        name: customerName.trim(),
        customerSegment,
        tradeName: tradeName.trim() || undefined,
        contactPerson: contactPerson.trim() || customerName.trim(),
        designation: designation.trim() || undefined,
        pan: pan.trim() || (gstId.trim().length >= 12 ? gstId.trim().substring(2, 12).toUpperCase() : undefined),
        siteAddress: differentSiteAddress ? siteAddress.trim() : undefined,
        phone: phone.trim(),
        email: email.trim(),
        whatsapp: whatsapp.trim() || phone.trim(),
        gstin: gstId.trim(),
        dob: parseDateToTimestamp(dob),
        specialDay: chosenSpecialDay || undefined,
        specialDate: chosenSpecialDay && specialDate ? parseDateToTimestamp(specialDate) : undefined,
        notes: notes.trim(),
        customerTypeId: !isB2B && isUuid(resolvedCustomerTypeId) ? resolvedCustomerTypeId : undefined,
        ...(!isB2B && isUuid(resolvedCustomerCategoryId) ? { customerCategoryId: resolvedCustomerCategoryId } : {}),
        ...(isUuid(resolvedCustomerTagId) ? { customerTagId: resolvedCustomerTagId } : {}),
        zoneId: !isB2B && isUuid(resolvedZoneId) ? resolvedZoneId : undefined,
        mainArea: !isB2B && isUuid(resolvedZoneId) && mainArea.trim() ? mainArea.trim() : undefined,
        ...(!isB2B && customerSourceType === "referral" && isUuid(referralId)
          ? { customerSourceType: "referral" as const, referralId, customerSourceId: null }
          : !isB2B && isUuid(resolvedCustomerSourceId)
            ? { customerSourceType: "lead_source" as const, customerSourceId: resolvedCustomerSourceId, referralId: null }
            : {}),
        houseNumber: houseNumber.trim(),
        buildingName: buildingName.trim(),
        landmark: landmark.trim(),
        addressArea: (addressMainArea || (!isB2B ? mainArea : "")).trim(),
        pincode: pincode.trim() || undefined,
        city: city.trim(),
        mapLink: !isB2B ? mapLink.trim() : undefined,
        address: consolidatedAddress,
        status: "Active",
        ...(initialValues?.leadId && isUuid(initialValues.leadId) ? { sourceLeadId: initialValues.leadId } : {}),
      };

      const createdCustomer = await customerService.createCustomer(payload, {
        customerSegment,
        tradeName: tradeName.trim() || undefined,
        designation: designation.trim() || undefined,
        pan: pan.trim() || undefined,
        siteAddress: differentSiteAddress ? siteAddress.trim() : undefined,
        profileImage: photoPreview || undefined,
        documents: documents.length > 0 ? documents : undefined,
        totalSpent: initialValues?.value ? parseFloat(initialValues.value) || 0 : 0,
        customerType: !isB2B ? (customerType || apiCustomerTypes.find((t) => t.id === resolvedCustomerTypeId)?.name) : undefined,
        customerCategory: !isB2B ? (customerCategory || apiCustomerCategories.find((c) => c.id === resolvedCustomerCategoryId)?.name) : undefined,
        customerTag: customerTag || apiCustomerTags.find((tg) => tg.id === resolvedCustomerTagId)?.name,
        referenceSource: !isB2B
          ? (referenceSource || (customerSourceType !== "referral" ? apiLeadSources.find((s) => s.id === resolvedCustomerSourceId)?.name : undefined))
          : undefined,
        zone: !isB2B ? (zone || zoneOptionsList.find((z) => z.id === resolvedZoneId)?.name) : undefined,
      });

      const mediaIds = documents.map((d) => d.mediaId).filter((id): id is string => Boolean(id));
      if (mediaIds.length > 0) {
        const attached = await attachCustomerDocuments(createdCustomer.id, mediaIds);
        if (!attached) {
          toast.warning("Customer created, but some documents could not be linked. You can re-upload them in Documents.");
        }
      }

      toast.success(`Customer profile "${createdCustomer.name}" created successfully!`);
      router.navigate({ to: "/customers/$id", params: { id: createdCustomer.id }, replace: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An error occurred while saving customer profile.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const canAccessForm = isEditMode
    ? hasPermission("customers:edit")
    : hasPermission("customers:create") || hasPermission("leads:convert");

  if (!canAccessForm) {
    return (
      <AppShell
        title={
          <div className="flex items-center gap-3">
            <BackButton fallbackTo={isEditMode && editCustomerId ? `/customers/${editCustomerId}` : "/customers"} />
            <span className="font-bold tracking-tight">
              {isEditMode ? "Edit Customer Profile" : "Create Customer Profile"}
            </span>
          </div>
        }
      >
        <div className="mx-auto max-w-md rounded-xl border bg-card p-8 text-center shadow-sm mt-10 space-y-3">
          <div className="text-lg font-bold text-destructive">Access Restricted</div>
          <p className="text-xs text-muted-foreground">
            Your role does not have permission to {isEditMode ? "edit customer profiles" : "create customer profiles"}. Contact your administrator if you need access.
          </p>
          <Link
            to="/customers"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Back to Customers
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <BackButton fallbackTo={isEditMode && editCustomerId ? `/customers/${editCustomerId}` : "/customers"} />
          <span className="font-bold tracking-tight">
            {isEditMode ? "Edit Customer Profile" : "Create Customer Profile"}
          </span>
        </div>
      }
    >
      <div className="space-y-5 pb-28">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* 0. Customer Segment Selector: B2C vs B2B */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-border/80 bg-card shadow-sm">
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-foreground flex items-center gap-2">
                {customerSegment === "B2B" ? (
                  <Building2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <User className="h-4 w-4 text-primary" />
                )}
                <span>Account Classification & Segment</span>
                <span
                  className={cn(
                    "text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border",
                    customerSegment === "B2B"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                      : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800"
                  )}
                >
                  {customerSegment === "B2B" ? "B2B Commercial Account" : "B2C Individual Account"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {customerSegment === "B2B"
                  ? "Configured for Corporate entities, GST tax compliance, Dealerships, and multi-contact structures."
                  : "Configured for Residential consumers, Walk-in retail clients, Family, and personal servicing."}
              </p>
            </div>

            {!isEditMode && (
              <div className="flex items-center gap-1.5 p-1 bg-muted/60 rounded-lg border border-border/60 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSegmentChange("B2C")}
                  className={cn(
                    "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer",
                    customerSegment === "B2C"
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                  )}
                >
                  <User className="h-3.5 w-3.5" />
                  <span>B2C (Individual)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSegmentChange("B2B")}
                  className={cn(
                    "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer",
                    customerSegment === "B2B"
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                  )}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  <span>B2B (Business / Commercial)</span>
                </button>
              </div>
            )}
          </div>

          {/* 1. Customer Profile Card */}
          <SectionCard
            icon={customerSegment === "B2B" ? Building2 : User}
            title={customerSegment === "B2B" ? "1. Enterprise Identity & Commercial Profile" : "1. Customer Profile & Identity"}
            accentClass={customerSegment === "B2B" ? "bg-emerald-500/5 text-emerald-700" : "bg-primary/5 text-primary"}
          >
            <div className="space-y-4">
              {/* Row 1: Legal Name & Trade / Alternative Name */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    {customerSegment === "B2B" ? "Company / Business Legal Name" : "Customer Full Name"}{" "}
                    <span className="text-destructive font-bold">*</span>
                  </Label>
                  <Input
                    placeholder={
                      customerSegment === "B2B"
                        ? "e.g. Acme Industrial Technologies Pvt Ltd"
                        : "e.g. Rajesh Sharma"
                    }
                    value={formData.customerName}
                    onChange={(e) => {
                      updateField("customerName", e.target.value);
                      if (validationErrors.customerName) setValidationErrors((p) => ({ ...p, customerName: undefined }));
                    }}
                    className={
                      validationErrors.customerName
                        ? "h-10 text-sm bg-background font-medium border-destructive focus-visible:ring-destructive"
                        : "h-10 text-sm bg-background font-medium"
                    }
                    required
                  />
                  {validationErrors.customerName && (
                    <p className="text-[11px] font-medium text-destructive mt-1">{validationErrors.customerName}</p>
                  )}
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    {customerSegment === "B2B" ? "Trade Name / Brand (Optional)" : "Alternative / Reference Contact"}
                  </Label>
                  <Input
                    placeholder={
                      customerSegment === "B2B"
                        ? "e.g. Acme Tech (as known in market)"
                        : "Spouse or secondary contact name"
                    }
                    value={customerSegment === "B2B" ? formData.tradeName : formData.contactPerson}
                    onChange={(e) =>
                      customerSegment === "B2B"
                        ? updateField("tradeName", e.target.value)
                        : updateField("contactPerson", e.target.value)
                    }
                    className="h-10 text-sm bg-background"
                  />
                </div>
              </div>

              {/* Row 2: Contact Person & Designation (Dedicated for B2B) */}
              {customerSegment === "B2B" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5">
                  <div>
                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Primary Contact Person</span> <span className="text-destructive font-bold">*</span>
                    </Label>
                    <Input
                      placeholder="Authorized contact person (e.g. Mr. Anil Verma)"
                      value={formData.contactPerson}
                      onChange={(e) => {
                        updateField("contactPerson", e.target.value);
                        if (validationErrors.contactPerson) setValidationErrors((p) => ({ ...p, contactPerson: undefined }));
                      }}
                      className={
                        validationErrors.contactPerson
                          ? "h-10 text-sm bg-background border-destructive focus-visible:ring-destructive"
                          : "h-10 text-sm bg-background"
                      }
                      required={customerSegment === "B2B"}
                    />
                    {validationErrors.contactPerson && (
                      <p className="text-[11px] font-medium text-destructive mt-1">{validationErrors.contactPerson}</p>
                    )}
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      <span>Designation / Role</span>
                    </Label>
                    <Input
                      placeholder="e.g. Purchase Head, Managing Director, Plant Incharge"
                      value={formData.designation}
                      onChange={(e) => updateField("designation", e.target.value)}
                      className="h-10 text-sm bg-background"
                    />
                  </div>
                </div>
              )}

              {/* Row 3: Customer Type & Customer Category (B2C only) */}
              {customerSegment === "B2C" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      Customer Type <span className="text-destructive font-bold">*</span>
                    </Label>
                    <Select
                      value={formData.customerTypeId || (apiCustomerTypes.find((t) => t.name === formData.customerType)?.id || "")}
                      onValueChange={(val) => {
                        const match = apiCustomerTypes.find((t) => t.id === val);
                        setFormData((prev) => ({
                          ...prev,
                          customerTypeId: val,
                          customerType: match ? match.name : prev.customerType,
                        }));
                      }}
                    >
                      <SelectTrigger className="h-10 text-sm bg-background">
                        <SelectValue placeholder="Select Customer Type" />
                      </SelectTrigger>
                      <SelectContent>
                        {apiCustomerTypes.map((type) => (
                          <SelectItem key={type.id} value={type.id}>
                            {type.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                      <Tag className="h-3.5 w-3.5 text-primary" />
                      <span>Customer Category</span>
                    </Label>
                    <Select
                      value={formData.customerCategoryId || (apiCustomerCategories.find((c) => c.name === formData.customerCategory)?.id || "")}
                      onValueChange={(val) => {
                        const match = apiCustomerCategories.find((c) => c.id === val);
                        setFormData((prev) => ({
                          ...prev,
                          customerCategoryId: val,
                          customerCategory: match ? match.name : prev.customerCategory,
                        }));
                      }}
                    >
                      <SelectTrigger className="h-10 text-sm bg-background">
                        <SelectValue placeholder="Select Category" />
                      </SelectTrigger>
                      <SelectContent>
                        {apiCustomerCategories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* Row 4: Customer Tag & Phone Number */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                    <Tags className="h-3.5 w-3.5 text-primary" />
                    <span>Customer Tag</span>
                  </Label>
                  <Select
                    value={formData.customerTagId || (apiCustomerTags.find((tg) => tg.name === formData.customerTag)?.id || "")}
                    onValueChange={(val) => {
                      const match = apiCustomerTags.find((tg) => tg.id === val);
                      setFormData((prev) => ({
                        ...prev,
                        customerTagId: val,
                        customerTag: match ? match.name : prev.customerTag,
                      }));
                    }}
                  >
                    <SelectTrigger className="h-10 text-sm bg-background">
                      <SelectValue placeholder="Select Tag" />
                    </SelectTrigger>
                    <SelectContent>
                      {apiCustomerTags.map((tg) => (
                        <SelectItem key={tg.id} value={tg.id}>
                          {tg.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1">
                      Phone Number <span className="text-destructive font-bold">*</span>
                    </Label>
                    <div className="flex items-center gap-1.5">
                      <Checkbox
                        id="sameWhatsApp"
                        checked={sameWhatsApp}
                        onCheckedChange={(checked) => {
                          const isChecked = Boolean(checked);
                          setSameWhatsApp(isChecked);
                          if (isChecked) setFormData((prev) => ({ ...prev, whatsapp: prev.phone }));
                        }}
                      />
                      <Label
                        htmlFor="sameWhatsApp"
                        className="text-xs font-normal text-muted-foreground hover:text-foreground cursor-pointer select-none"
                      >
                        Same number has WhatsApp
                      </Label>
                    </div>
                  </div>
                  <Input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="Primary contact number (10-digit)"
                    value={formData.phone}
                    onChange={(e) => {
                      const phone = sanitizePhoneInput(e.target.value);
                      setFormData((prev) => ({ ...prev, phone, ...(sameWhatsApp ? { whatsapp: phone } : {}) }));
                      if (validationErrors.phone) setValidationErrors((p) => ({ ...p, phone: undefined }));
                    }}
                    className={
                      validationErrors.phone
                        ? "h-10 text-sm bg-background border-destructive focus-visible:ring-destructive"
                        : "h-10 text-sm bg-background"
                    }
                    required
                  />
                  {validationErrors.phone && (
                    <p className="text-[11px] font-medium text-destructive mt-1">{validationErrors.phone}</p>
                  )}
                </div>
              </div>

              {/* Row 5: WhatsApp Number & Email ID */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    WhatsApp Number
                  </Label>
                  <Input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="WhatsApp number (leave blank if same)"
                    value={formData.whatsapp}
                    onChange={(e) => {
                      const whatsapp = sanitizePhoneInput(e.target.value);
                      if (whatsapp !== formData.phone) setSameWhatsApp(false);
                      updateField("whatsapp", whatsapp);
                    }}
                    className="h-10 text-sm bg-background"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    {customerSegment === "B2B" ? "Official Business Email ID" : "Personal Email ID"}
                  </Label>
                  <Input
                    type="email"
                    placeholder={
                      customerSegment === "B2B"
                        ? "purchase@company.com or accounts@company.com"
                        : "email@example.com"
                    }
                    value={formData.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    className="h-10 text-sm bg-background"
                  />
                </div>
              </div>
            </div>
          </SectionCard>

          {/* 2. Tax Identification & Statutory Compliance (GST & PAN) */}
          <SectionCard
            icon={CreditCard}
            title="2. Tax Identification & Statutory Compliance"
            accentClass="bg-blue-500/5 text-blue-700"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                      <span>GST ID (GSTIN)</span>
                      {customerSegment === "B2B" && (
                        <span className="text-[11px] text-muted-foreground font-normal">
                          (Required / Recommended for B2B)
                        </span>
                      )}
                    </Label>
                    {isGstValid === true && (
                      <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                        <Check className="h-3 w-3" /> Valid 15-char GSTIN
                      </span>
                    )}
                    {isGstValid === false && (
                      <span className="text-[10px] text-amber-600">
                        15 alphanumeric chars
                      </span>
                    )}
                  </div>
                  <Input
                    placeholder="15-character GSTIN (e.g. 29ABCDE1234F1Z5)"
                    maxLength={15}
                    value={formData.gstId}
                    onChange={(e) => handleGstChange(e.target.value)}
                    className="h-10 text-sm bg-background uppercase font-mono tracking-wider"
                  />
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Characters 3 to 12 automatically synchronize with the Business PAN below.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <span>Business PAN Number</span>
                    </Label>
                    {isPanValid === true && (
                      <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                        <Check className="h-3 w-3" /> Valid PAN format
                      </span>
                    )}
                    {isPanValid === false && (
                      <span className="text-[10px] text-amber-600">
                        10 chars (e.g. ABCDE1234F)
                      </span>
                    )}
                  </div>
                  <Input
                    placeholder="10-character PAN (e.g. ABCDE1234F)"
                    maxLength={10}
                    value={formData.pan}
                    onChange={(e) => updateField("pan", e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="h-10 text-sm bg-background uppercase font-mono tracking-wider"
                  />
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Used for TDS compliance, ledger mapping, and enterprise tax invoices.
                  </p>
                </div>
              </div>

              {isEditMode && (
                <div className="pt-2 border-t border-border/60">
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    Account Status
                  </Label>
                  <Select
                    value={formData.status}
                    onValueChange={(val) => updateField("status", val)}
                  >
                    <SelectTrigger className="h-10 text-sm bg-background max-w-xs">
                      <SelectValue placeholder="Select Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                      <SelectItem value="VIP">VIP</SelectItem>
                      <SelectItem value="Blocked">Blocked</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </SectionCard>

          {/* 3. Operational Details Card (B2C only) */}
          {customerSegment === "B2C" && (
            <SectionCard
              icon={Settings}
              title="3. Operational & Territory Allocation"
              accentClass="bg-purple-500/5 text-purple-700"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    Select Zone <span className="text-destructive font-bold">*</span>
                  </Label>
                  <Select
                    value={formData.zoneId || (zoneOptionsList.find((z) => z.name === formData.zone)?.id || formData.zone)}
                    onValueChange={(val) => {
                      const match = zoneOptionsList.find((z) => z.id === val || z.name === val);
                      const newZoneId = match ? match.id : val;
                      const newZoneName = match ? match.name : val;
                      const loc = apiLocations.find(
                        (l) => l.id === newZoneId || l.name.toLowerCase() === newZoneName.toLowerCase()
                      );
                      const rawAreas = loc?.mainAreas ?? (loc?.meta as Record<string, unknown> | undefined)?.mainAreas;
                      const areas = Array.isArray(rawAreas)
                        ? rawAreas.map((item: unknown) => String(item).trim()).filter(Boolean)
                        : [];
                      const defaultArea = areas.length > 0 ? areas[0] : "";

                      setFormData((prev) => ({
                        ...prev,
                        zoneId: newZoneId,
                        zone: newZoneName,
                        mainArea: defaultArea,
                        addressMainArea: defaultArea || prev.addressMainArea,
                      }));
                    }}
                  >
                    <SelectTrigger className="h-10 text-sm bg-background">
                      <SelectValue placeholder="Select Zone" />
                    </SelectTrigger>
                    <SelectContent>
                      {zoneOptionsList.map((z) => (
                        <SelectItem key={z.id} value={z.id}>
                          {z.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    Main Area <span className="text-destructive font-bold">*</span>
                  </Label>
                  <Select
                    value={formData.mainArea}
                    onValueChange={(val) => {
                      updateField("mainArea", val);
                      updateField("addressMainArea", val);
                    }}
                    disabled={mainAreaOptions.length === 0}
                  >
                    <SelectTrigger className="h-10 text-sm bg-background">
                      <SelectValue
                        placeholder={
                          mainAreaOptions.length === 0 ? "No areas in this zone" : "Select Area"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {mainAreaOptions.map((area) => (
                        <SelectItem key={area} value={area}>
                          {area}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    Reference Source
                  </Label>
                  <CombinedLeadSourceSelect
                    sourceType={formData.customerSourceType}
                    leadSourceId={
                      formData.customerSourceType === "lead_source"
                        ? (formData.customerSourceId || (apiLeadSources.find((s) => s.name === formData.referenceSource)?.id || null))
                        : null
                    }
                    referralId={formData.customerSourceType === "referral" ? (formData.referralId || null) : null}
                    fallbackLabel={formData.referenceSource || null}
                    allowClear
                    clearLabel="None"
                    onChange={(sel) => {
                      setFormData((prev) => ({
                        ...prev,
                        customerSourceType: sel.sourceType,
                        customerSourceId: sel.leadSourceId || "",
                        referralId: sel.referralId || "",
                        referenceSource: sel.label,
                      }));
                    }}
                    className="h-10 text-sm bg-background"
                  />
                </div>
              </div>
            </SectionCard>
          )}

          {/* 4. Address Card */}
          <SectionCard
            icon={MapPin}
            title={customerSegment === "B2B" ? "3. Registered Office & Billing Address" : "4. Installation & Residential Address"}
            accentClass="bg-emerald-500/5 text-emerald-700"
          >
            <div className="space-y-4">
              {/* Room / Flat / House Number & Building / Apartment / Plot */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    {customerSegment === "B2B" ? "Door / Unit / Suite Number" : "Room / Flat / House Number"}
                  </Label>
                  <Input
                    placeholder={customerSegment === "B2B" ? "e.g. Unit 402, Block B" : "e.g. F-No 101, H-No 4-2-98"}
                    value={formData.houseNumber}
                    onChange={(e) => updateField("houseNumber", e.target.value)}
                    className="h-10 text-sm bg-background"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    {customerSegment === "B2B" ? "Building / Tech Park / Industrial Estate" : "Building / Apartment / Plot"}
                  </Label>
                  <Input
                    placeholder={customerSegment === "B2B" ? "e.g. Cyber City Tech Zone, Plot 14" : "e.g. Sai Shakti Towers, Plot 24"}
                    value={formData.buildingName}
                    onChange={(e) => updateField("buildingName", e.target.value)}
                    className="h-10 text-sm bg-background"
                  />
                </div>
              </div>

              {/* Landmark / Nearby Area & Main Area / Locality */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    Landmark / Nearby Area
                  </Label>
                  <Input
                    placeholder="e.g. Near Toll Gate or Metro Station"
                    value={formData.landmark}
                    onChange={(e) => updateField("landmark", e.target.value)}
                    className="h-10 text-sm bg-background"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    Main Area / Locality
                  </Label>
                  <Input
                    placeholder="Area or locality"
                    value={formData.addressMainArea}
                    onChange={(e) => updateField("addressMainArea", e.target.value)}
                    className="h-10 text-sm bg-background"
                  />
                </div>
              </div>

              {/* Pincode & City */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    Pincode
                  </Label>
                  <Input
                    placeholder="6-digit pincode"
                    value={formData.pincode}
                    onChange={(e) => {
                      updateField("pincode", sanitizePhoneInput(e.target.value).slice(0, 6));
                      if (validationErrors.pincode) setValidationErrors((p) => ({ ...p, pincode: undefined }));
                    }}
                    className={
                      validationErrors.pincode
                        ? "h-10 text-sm bg-background border-destructive focus-visible:ring-destructive"
                        : "h-10 text-sm bg-background"
                    }
                    maxLength={6}
                  />
                  {validationErrors.pincode && (
                    <p className="text-[11px] font-medium text-destructive mt-1">{validationErrors.pincode}</p>
                  )}
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    City <span className="text-destructive font-bold">*</span>
                  </Label>
                  <Input
                    placeholder="City name"
                    value={formData.city}
                    onChange={(e) => {
                      updateField("city", e.target.value);
                      if (validationErrors.city) setValidationErrors((p) => ({ ...p, city: undefined }));
                    }}
                    className={
                      validationErrors.city
                        ? "h-10 text-sm bg-background border-destructive focus-visible:ring-destructive"
                        : "h-10 text-sm bg-background"
                    }
                    required
                  />
                  {validationErrors.city && (
                    <p className="text-[11px] font-medium text-destructive mt-1">{validationErrors.city}</p>
                  )}
                </div>
              </div>

              {/* Google Map Link (B2C only) */}
              {customerSegment === "B2C" && (
                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    Google Map Link
                  </Label>
                  <Input
                    placeholder="https://maps.google.com/?q=..."
                    value={formData.mapLink}
                    onChange={(e) => updateField("mapLink", e.target.value)}
                    className="h-10 text-sm bg-background"
                  />
                </div>
              )}

              {/* For B2B: Separate Installation Site / Warehouse Address Option */}
              {customerSegment === "B2B" && (
                <div className="pt-3 border-t border-border/60 space-y-3">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="differentSiteAddress"
                      checked={formData.differentSiteAddress}
                      onCheckedChange={(checked) => updateField("differentSiteAddress", Boolean(checked))}
                    />
                    <Label
                      htmlFor="differentSiteAddress"
                      className="text-xs font-semibold text-foreground cursor-pointer select-none"
                    >
                      Installation Site / Plant / Warehouse address is different from Billing Address
                    </Label>
                  </div>

                  {formData.differentSiteAddress && (
                    <div className="p-3.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 space-y-2">
                      <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Site / Factory / Delivery Location Address</span>
                      </Label>
                      <Textarea
                        placeholder="Enter physical plant gate, warehouse unit, site supervisor contact, or machine delivery location..."
                        value={formData.siteAddress}
                        onChange={(e) => updateField("siteAddress", e.target.value)}
                        className="min-h-[70px] text-sm bg-background resize-y"
                        rows={2}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </SectionCard>

          {/* 5. Occasions, Milestones & Additional Notes */}
          <SectionCard
            icon={Calendar}
            title={customerSegment === "B2B" ? "4. Occasions, Milestones & Additional Notes" : "5. Occasions, Milestones & Additional Notes"}
            accentClass="bg-amber-500/5 text-amber-700"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {customerSegment === "B2C" ? (
                  <div>
                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      <span>Date of Birth</span>
                    </Label>
                    <Input
                      type="date"
                      value={formData.dob}
                      onChange={(e) => updateField("dob", e.target.value)}
                      className="h-10 text-sm bg-background"
                    />
                  </div>
                ) : (
                  <div>
                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                      <Building2 className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Key Business Milestone / Occasion</span>
                    </Label>
                    <Select
                      value={formData.specialDay}
                      onValueChange={(val) => updateField("specialDay", val)}
                    >
                      <SelectTrigger className="h-10 text-sm bg-background">
                        <SelectValue placeholder="Select Milestone" />
                      </SelectTrigger>
                      <SelectContent>
                        {SPECIAL_DAY_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {customerSegment === "B2C" ? (
                  <div>
                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                      <span>Special Day / Occasion</span>
                    </Label>
                    <Select
                      value={formData.specialDay}
                      onValueChange={(val) => updateField("specialDay", val)}
                    >
                      <SelectTrigger className="h-10 text-sm bg-background">
                        <SelectValue placeholder="Select Special Day" />
                      </SelectTrigger>
                      <SelectContent>
                        {SPECIAL_DAY_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div>
                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      <span>Date of {formData.specialDay === "none" ? "Occasion" : formData.specialDay}</span>
                    </Label>
                    <Input
                      type="date"
                      value={formData.specialDate}
                      onChange={(e) => updateField("specialDate", e.target.value)}
                      className="h-10 text-sm bg-background"
                      disabled={formData.specialDay === "none"}
                    />
                  </div>
                )}
              </div>

              {customerSegment === "B2C" && formData.specialDay !== "none" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3.5 rounded-lg border border-primary/20 bg-primary/5">
                  {formData.specialDay === "Other Special Day" ? (
                    <div>
                      <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                        Special Occasion Name
                      </Label>
                      <Input
                        placeholder="e.g. Inauguration Day, Founders Day"
                        value={formData.customSpecialDayName}
                        onChange={(e) => updateField("customSpecialDayName", e.target.value)}
                        className="h-10 text-sm bg-background"
                      />
                    </div>
                  ) : (
                    <div>
                      <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                        Selected Occasion
                      </Label>
                      <Input
                        value={formData.specialDay}
                        disabled
                        className="h-10 text-sm bg-background/60 font-medium"
                      />
                    </div>
                  )}

                  <div>
                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      Enter {formData.specialDay === "Other Special Day" ? "Occasion" : formData.specialDay} Date
                    </Label>
                    <Input
                      type="date"
                      value={formData.specialDate}
                      onChange={(e) => updateField("specialDate", e.target.value)}
                      className="h-10 text-sm bg-background"
                    />
                  </div>
                </div>
              )}

              {/* Additional Notes */}
              <div>
                <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                  {customerSegment === "B2B" ? "Enterprise Terms & Client Notes" : "Additional Servicing Notes"}
                </Label>
                <Textarea
                  placeholder={
                    customerSegment === "B2B"
                      ? "Add payment terms (e.g. Net 30), PO reference, designated factory hours, or special commercial instructions..."
                      : "Add servicing instructions, gate pass requirements, preferred calling hours, or client notes..."
                  }
                  value={formData.notes}
                  onChange={(e) => updateField("notes", e.target.value)}
                  className="min-h-[80px] text-sm bg-background resize-y"
                  rows={3}
                />
              </div>
            </div>
          </SectionCard>

          {/* 6. Optional Attachments & Documents */}
          <SectionCard
            icon={UploadCloud}
            title={customerSegment === "B2B" ? "5. Optional Attachments & Documents" : "6. Optional Attachments & Documents"}
            accentClass="bg-zinc-500/5 text-zinc-700"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                  Upload Customer Photo (JPEG, PNG)
                </Label>
                <Input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  className="h-10 text-xs bg-background file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer"
                />
                {photoPreview && (
                  <div className="mt-2.5 flex items-center gap-2.5 p-2 rounded-lg border bg-muted/20">
                    <img
                      src={photoPreview}
                      alt="Customer Preview"
                      className="h-10 w-10 object-cover rounded-md border"
                    />
                    <div className="text-xs truncate flex-1">
                      <p className="font-medium truncate">{photoFileName || "Customer Photo"}</p>
                      <p className="text-[10px] text-success flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Image attached
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-xs font-semibold text-foreground block">
                    Upload Identity Documents (PAN Card, GST, KYC, etc.)
                  </Label>
                  <Select value={docCategory} onValueChange={setDocCategory}>
                    <SelectTrigger className="h-8 w-[180px] text-xs">
                      <SelectValue placeholder="Document Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PAN Card">PAN Card</SelectItem>
                      <SelectItem value="GST Certificate">GST Certificate</SelectItem>
                      <SelectItem value="Business Registration">Business Registration</SelectItem>
                      <SelectItem value="KYC Document">KYC Document</SelectItem>
                      <SelectItem value="Other">Other Document</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="relative">
                  <Input
                    type="file"
                    multiple
                    disabled={isUploadingDocs}
                    accept={CUSTOMER_DOCUMENT_ACCEPT_ATTR}
                    onChange={handleDocsUpload}
                    className="h-10 text-xs bg-background file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer disabled:opacity-60"
                  />
                  {isUploadingDocs && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-primary font-medium">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Uploading documents...
                    </div>
                  )}
                </div>
                {documents.length > 0 && (
                  <div className="mt-2.5 space-y-1.5">
                    {documents.map((doc, idx) => (
                      <div
                        key={doc.mediaId ?? idx}
                        className="flex items-center justify-between p-2 rounded-lg border bg-muted/20 text-xs"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <FileCheck className="h-4 w-4 text-primary shrink-0" />
                          <span className="font-medium truncate">{doc.name}</span>
                          {doc.category && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-semibold shrink-0">
                              {doc.category}
                            </span>
                          )}
                          <span className="text-[10px] text-muted-foreground">({doc.size})</span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={Boolean(doc.mediaId && removingDocId === doc.mediaId)}
                          className="h-6 w-6 text-muted-foreground hover:text-destructive disabled:opacity-50"
                          onClick={() => void removeDocument(idx)}
                          aria-label={`Remove ${doc.name}`}
                        >
                          {doc.mediaId && removingDocId === doc.mediaId ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <X className="h-3 w-3" />
                          )}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </SectionCard>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.navigate({ to: isEditMode && editCustomerId ? `/customers/${editCustomerId}` : "/customers" })}
              className="h-10 px-5 text-xs font-semibold gap-1.5 border-border/70 hover:bg-muted cursor-pointer"
            >
              <X className="h-4 w-4" />
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isLoadingCustomer}
              className="h-10 px-6 text-xs font-bold gap-1.5 bg-primary hover:bg-primary/95 text-white shadow-md cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {isSubmitting ? "Saving..." : isEditMode ? "Update Customer Profile" : "Save Customer Profile"}
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
