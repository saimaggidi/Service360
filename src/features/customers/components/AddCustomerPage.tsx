import React, { useState, useCallback, useMemo, useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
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
  MapPin,
  Settings,
  UploadCloud,
  FileCheck,
  Tag,
  Tags,
  Calendar,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { customerService } from "../services/customer.service";
import type { CreateCustomerApiInput, UpdateCustomerApiInput } from "@/types/customer.types";
import { formatDateISO, toSafeDate } from "@/lib/date-utils";
import { useMasterOptions } from "@/features/masters";
import { toast } from "sonner";

export interface CustomerNewSearchProps {
  name?: string;
  phone?: string;
  address?: string;
  source?: string;
  leadId?: string;
  value?: string;
  id?: string;
  editId?: string;
}

interface DocumentAttachment {
  name: string;
  type: string;
  size: string;
  data?: string;
}

const SPECIAL_DAY_OPTIONS = [
  { value: "none", label: "None / Not Applicable" },
  { value: "Marriage / Anniversary Day", label: "Marriage / Anniversary Day" },
  { value: "Birthday", label: "Birthday" },
  { value: "Company Foundation Day", label: "Company Foundation Day" },
  { value: "House Warming / Opening", label: "House Warming / Opening" },
  { value: "Other Special Day", label: "Other Special Day" },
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

  // Form State
  const [formData, setFormData] = useState(() => ({
    // Customer Profile
    customerName: initialValues?.name || "",
    contactPerson: initialValues?.name || "",
    customerType: "",
    customerTypeId: "",
    customerCategory: "",
    customerCategoryId: "",
    customerTag: "",
    customerTagId: "",
    phone: initialValues?.phone || "",
    whatsapp: initialValues?.phone || "",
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
    customerSourceId: "",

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
    if (apiLeadSources.length > 0) {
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
  }, [apiLeadSources, formData.customerSourceId, formData.referenceSource, initialValues?.source]);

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
        const c = await customerService.resolveCustomer(targetId);
        if (!active || !c) return;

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

        setFormData({
          customerName: c.name || "",
          contactPerson: c.contactPerson || c.contact || "",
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
          referenceSource: c.customerSource || c.operationalDetails?.referenceSource || "",
          customerSourceId: c.customerSourceId || c.operationalDetails?.customerSourceId || "",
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

  const handleDocsUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const uploadedList: DocumentAttachment[] = [];
    Array.from(files).forEach((file) => {
      const sizeStr =
        file.size > 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.round(file.size / 1024)} KB`;

      const reader = new FileReader();
      reader.onload = () => {
        uploadedList.push({
          name: file.name,
          type: file.type || "Document",
          size: sizeStr,
          data: reader.result as string,
        });
        if (uploadedList.length === files.length) {
          setDocuments((prev) => [...prev, ...uploadedList]);
        }
      };
      reader.readAsDataURL(file);
    });
  }, []);

  const removeDocument = useCallback((index: number) => {
    setDocuments((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // Form Submit Handler connecting to POST /api/customers
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const {
      customerName,
      contactPerson,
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
      customerSourceId,
      houseNumber,
      buildingName,
      landmark,
      addressMainArea,
      pincode,
      city,
      mapLink,
    } = formData;

    if (!customerName.trim()) {
      toast.error("Customer / Company Name is required.");
      return;
    }
    if (!phone.trim()) {
      toast.error("Phone Number is required.");
      return;
    }
    if (!city.trim()) {
      toast.error("City is required.");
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

      const isUuid = (val?: string): boolean =>
        Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val.trim()));

      if (isEditMode && editCustomerId) {
        // Strictly typed payload according to OpenAPI PUT /api/customers/{id} schema
        const updatePayload: UpdateCustomerApiInput = {
          name: customerName.trim(),
          phone: phone.trim(),
          contactPerson: contactPerson.trim() || customerName.trim(),
          email: email.trim(),
          whatsapp: whatsapp.trim() || phone.trim(),
          gstin: gstId.trim(),
          dob: parseDateToTimestamp(dob),
          specialDay: chosenSpecialDay,
          specialDate: specialDay !== "none" ? parseDateToTimestamp(specialDate) : 0,
          notes: notes.trim(),
          customerTypeId: resolvedCustomerTypeId,
          ...(isUuid(resolvedCustomerCategoryId) ? { customerCategoryId: resolvedCustomerCategoryId } : {}),
          ...(isUuid(resolvedCustomerTagId) ? { customerTagId: resolvedCustomerTagId } : {}),
          zoneId: resolvedZoneId,
          mainArea: mainArea.trim(),
          ...(isUuid(resolvedCustomerSourceId) ? { customerSourceId: resolvedCustomerSourceId } : {}),
          houseNumber: houseNumber.trim(),
          buildingName: buildingName.trim(),
          landmark: landmark.trim(),
          addressArea: (addressMainArea || mainArea).trim(),
          pincode: pincode.trim(),
          city: city.trim(),
          mapLink: mapLink.trim(),
          address: consolidatedAddress,
          status: formData.status || "Active",
        };

        const updatedCustomer = await customerService.updateCustomerViaApi(editCustomerId, updatePayload, {
          profileImage: photoPreview || undefined,
          documents: documents.length > 0 ? documents : undefined,
          customerType: customerType || apiCustomerTypes.find((t) => t.id === resolvedCustomerTypeId)?.name,
          customerCategory: customerCategory || apiCustomerCategories.find((c) => c.id === resolvedCustomerCategoryId)?.name,
          customerTag: customerTag || apiCustomerTags.find((tg) => tg.id === resolvedCustomerTagId)?.name,
          referenceSource: referenceSource || apiLeadSources.find((s) => s.id === resolvedCustomerSourceId)?.name,
          zone: zone || zoneOptionsList.find((z) => z.id === resolvedZoneId)?.name,
        });

        toast.success(`Customer profile "${updatedCustomer.name}" updated successfully!`);
        router.navigate({ to: "/customers/$id", params: { id: editCustomerId } });
        return;
      }

      // Strictly typed payload according to OpenAPI POST /api/customers schema
      const payload: CreateCustomerApiInput = {
        name: customerName.trim(),
        phone: phone.trim(),
        contactPerson: contactPerson.trim() || customerName.trim(),
        email: email.trim(),
        whatsapp: whatsapp.trim() || phone.trim(),
        gstin: gstId.trim(),
        dob: parseDateToTimestamp(dob),
        specialDay: chosenSpecialDay,
        specialDate: specialDay !== "none" ? parseDateToTimestamp(specialDate) : 0,
        notes: notes.trim(),
        customerTypeId: resolvedCustomerTypeId,
        ...(isUuid(resolvedCustomerCategoryId) ? { customerCategoryId: resolvedCustomerCategoryId } : {}),
        ...(isUuid(resolvedCustomerTagId) ? { customerTagId: resolvedCustomerTagId } : {}),
        zoneId: resolvedZoneId,
        mainArea: mainArea.trim(),
        ...(isUuid(resolvedCustomerSourceId) ? { customerSourceId: resolvedCustomerSourceId } : {}),
        houseNumber: houseNumber.trim(),
        buildingName: buildingName.trim(),
        landmark: landmark.trim(),
        addressArea: (addressMainArea || mainArea).trim(),
        pincode: pincode.trim(),
        city: city.trim(),
        mapLink: mapLink.trim(),
        address: consolidatedAddress,
        status: "Active",
        ...(initialValues?.leadId && isUuid(initialValues.leadId) ? { sourceLeadId: initialValues.leadId } : {}),
      };

      const createdCustomer = await customerService.createCustomer(payload, {
        profileImage: photoPreview || undefined,
        documents: documents.length > 0 ? documents : undefined,
        totalSpent: initialValues?.value ? parseFloat(initialValues.value) || 0 : 0,
        customerType: customerType || apiCustomerTypes.find((t) => t.id === resolvedCustomerTypeId)?.name,
        customerCategory: customerCategory || apiCustomerCategories.find((c) => c.id === resolvedCustomerCategoryId)?.name,
        customerTag: customerTag || apiCustomerTags.find((tg) => tg.id === resolvedCustomerTagId)?.name,
        referenceSource: referenceSource || apiLeadSources.find((s) => s.id === resolvedCustomerSourceId)?.name,
        zone: zone || zoneOptionsList.find((z) => z.id === resolvedZoneId)?.name,
      });

      toast.success(`Customer profile "${createdCustomer.name}" created successfully!`);
      router.navigate({ to: "/customers/$id", params: { id: createdCustomer.id } });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An error occurred while saving customer profile.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
            onClick={() => router.navigate({ to: isEditMode && editCustomerId ? `/customers/${editCustomerId}` : "/customers" })}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-bold tracking-tight">
            {isEditMode ? "Edit Customer Profile" : "Create Customer Profile"}
          </span>
        </div>
      }
      subtitle={
        isEditMode
          ? "Update client details, contact information, tax, and address records."
          : "Register a new client account with full tax, contact, and address details."
      }
    >
      <div className="space-y-5 pb-28">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* 1. Customer Profile Card */}
          <SectionCard icon={User} title="1. Customer Profile & Identity" accentClass="bg-primary/5 text-primary">
            <div className="space-y-4">
              {/* Row 1: Customer / Company Name & Contact Person (2-column grid) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    Customer / Company Name <span className="text-destructive font-bold">*</span>
                  </Label>
                  <Input
                    placeholder="Enter company name or individual full name"
                    value={formData.customerName}
                    onChange={(e) => updateField("customerName", e.target.value)}
                    className="h-10 text-sm bg-background"
                    required
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    Contact Person
                  </Label>
                  <Input
                    placeholder="Full name of primary contact person"
                    value={formData.contactPerson}
                    onChange={(e) => updateField("contactPerson", e.target.value)}
                    className="h-10 text-sm bg-background"
                  />
                </div>
              </div>

              {/* Row 2: Customer Type & Customer Category (from Masters) */}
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

              {/* Row 3: Customer Tag (from Masters) & Phone Number */}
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
                    placeholder="Primary phone number (10-digit)"
                    value={formData.phone}
                    onChange={(e) => {
                      const phone = e.target.value;
                      setFormData((prev) => ({ ...prev, phone, ...(sameWhatsApp ? { whatsapp: phone } : {}) }));
                    }}
                    className="h-10 text-sm bg-background"
                    required
                  />
                </div>
              </div>

              {/* Row 4: WhatsApp Number & Email ID (2-column grid) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    WhatsApp Number
                  </Label>
                  <Input
                    placeholder="WhatsApp number (leave blank if same)"
                    value={formData.whatsapp}
                    onChange={(e) => {
                      const whatsapp = e.target.value;
                      if (whatsapp !== formData.phone) setSameWhatsApp(false);
                      updateField("whatsapp", whatsapp);
                    }}
                    className="h-10 text-sm bg-background"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    Email ID
                  </Label>
                  <Input
                    type="email"
                    placeholder="email@example.com"
                    value={formData.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    className="h-10 text-sm bg-background"
                  />
                </div>
              </div>

              {/* Row 5: GST ID (GSTIN) & Status (Status visible in Edit Mode only) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    GST ID (GSTIN)
                  </Label>
                  <Input
                    placeholder="15-character GSTIN (e.g. 29ABCDE1234F1Z5)"
                    maxLength={15}
                    value={formData.gstId}
                    onChange={(e) => updateField("gstId", e.target.value.toUpperCase())}
                    className="h-10 text-sm bg-background uppercase font-mono"
                  />
                </div>

                {isEditMode && (
                  <div>
                    <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                      Account Status
                    </Label>
                    <Select
                      value={formData.status}
                      onValueChange={(val) => updateField("status", val)}
                    >
                      <SelectTrigger className="h-10 text-sm bg-background">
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

              {/* Row 6: Date of Birth & Special Day Dropdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    <span>Special Day</span>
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
              </div>

              {/* Dynamic Row: Special Day Date & Custom Occasion Name */}
              {formData.specialDay !== "none" && (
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

              {/* Additional Note */}
              <div>
                <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                  Additional Note
                </Label>
                <Textarea
                  placeholder="Add special instructions, client background info, or internal notes..."
                  value={formData.notes}
                  onChange={(e) => updateField("notes", e.target.value)}
                  className="min-h-[80px] text-sm bg-background resize-y"
                  rows={3}
                />
              </div>
            </div>
          </SectionCard>

          {/* 2. Operational Details Card */}
          <SectionCard
            icon={Settings}
            title="2. Operational & Territory Allocation"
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
                <Select
                  value={formData.customerSourceId || (apiLeadSources.find((s) => s.name === formData.referenceSource)?.id || "")}
                  onValueChange={(val) => {
                    const match = apiLeadSources.find((s) => s.id === val);
                    setFormData((prev) => ({
                      ...prev,
                      customerSourceId: val,
                      referenceSource: match ? match.name : prev.referenceSource,
                    }));
                  }}
                >
                  <SelectTrigger className="h-10 text-sm bg-background">
                    <SelectValue placeholder="Select Source" />
                  </SelectTrigger>
                  <SelectContent>
                    {apiLeadSources.map((source) => (
                      <SelectItem key={source.id} value={source.id}>
                        {source.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </SectionCard>

          {/* 3. Address Card */}
          <SectionCard
            icon={MapPin}
            title="3. Installation & Billing Address"
            accentClass="bg-emerald-500/5 text-emerald-700"
          >
            <div className="space-y-4">
              {/* Room / Flat / House Number & Building / Apartment / Plot */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    Room / Flat / House Number
                  </Label>
                  <Input
                    placeholder="e.g. F-No 101, H-No 4-2-98"
                    value={formData.houseNumber}
                    onChange={(e) => updateField("houseNumber", e.target.value)}
                    className="h-10 text-sm bg-background"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    Building / Apartment / Plot
                  </Label>
                  <Input
                    placeholder="e.g. Sai Shakti Towers, Plot 24"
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
                    placeholder="e.g. Near Hanuman Temple"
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
                    onChange={(e) => updateField("pincode", e.target.value)}
                    className="h-10 text-sm bg-background"
                    maxLength={6}
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    City <span className="text-destructive font-bold">*</span>
                  </Label>
                  <Input
                    placeholder="City name"
                    value={formData.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    className="h-10 text-sm bg-background"
                    required
                  />
                </div>
              </div>

              {/* Google Map Link */}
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
            </div>
          </SectionCard>

          {/* 4. Optional Attachments & Photos Card */}
          <SectionCard
            icon={UploadCloud}
            title="4. Optional Attachments & Documents"
            accentClass="bg-amber-500/5 text-amber-700"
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

              <div>
                <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                  Upload Identity Documents (Aadhaar, PAN, etc.)
                </Label>
                <Input
                  type="file"
                  multiple
                  accept="image/*,application/pdf"
                  onChange={handleDocsUpload}
                  className="h-10 text-xs bg-background file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer"
                />
                {documents.length > 0 && (
                  <div className="mt-2.5 space-y-1.5">
                    {documents.map((doc, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 rounded-lg border bg-muted/20 text-xs"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <FileCheck className="h-4 w-4 text-primary shrink-0" />
                          <span className="font-medium truncate">{doc.name}</span>
                          <span className="text-[10px] text-muted-foreground">({doc.size})</span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-muted-foreground hover:text-destructive"
                          onClick={() => removeDocument(idx)}
                          aria-label={`Remove ${doc.name}`}
                        >
                          <X className="h-3 w-3" />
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
