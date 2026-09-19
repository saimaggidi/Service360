import React, { useState, useCallback, useMemo } from "react";
import { useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Save,
  X,
  User,
  MapPin,
  ShieldCheck,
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
import { toast } from "sonner";

export interface CustomerNewSearchProps {
  name?: string;
  phone?: string;
  address?: string;
  source?: string;
  leadId?: string;
  value?: string;
}

interface DocumentAttachment {
  name: string;
  type: string;
  size: string;
  data?: string;
}

const CUSTOMER_TYPE_OPTIONS = [
  "Individual",
  "Corporate / Commercial",
  "Healthcare",
  "Housing Society",
  "Industrial",
  "Government / Institutional",
] as const;

const ZONE_OPTIONS = [
  "South Zone",
  "North Zone",
  "Central Zone",
  "East Zone",
  "West Zone",
] as const;

const LOCAL_AREA_OPTIONS = [
  "KA",
  "Gowtham Nagar",
  "Hanuman Nagar",
  "Gandhi Chowk",
  "Subhash Nagar",
  "Kanteshwar",
  "Vinayak Nagar",
  "Maruthi Nagar",
  "Armoor Road",
  "Bodhan Road",
  "Koramangala",
  "Indiranagar",
  "Whitefield",
  "HSR Layout",
  "Jayanagar",
] as const;

const REFERENCE_SOURCE_OPTIONS = [
  "Customer Referral",
  "WhatsApp",
  "LinkedIn",
  "Instagram",
  "Reference Person",
  "Website Form",
  "Cold Call",
  "Meta Ads",
  "Google Ads",
  "Direct Walk-in",
  "Existing Client",
] as const;

const SPECIAL_DAY_OPTIONS = [
  { value: "none", label: "None / Not Applicable" },
  { value: "Marriage / Anniversary Day", label: "Marriage / Anniversary Day" },
  { value: "Birthday", label: "Birthday" },
  { value: "Company Foundation Day", label: "Company Foundation Day" },
  { value: "House Warming / Opening", label: "House Warming / Opening" },
  { value: "Other Special Day", label: "Other Special Day" },
] as const;

const FALLBACK_CATEGORIES = [
  "Residential",
  "Commercial",
  "Industrial",
  "Government",
  "Corporate",
  "Healthcare",
  "Hospitality",
  "Education",
];

const FALLBACK_TAGS = [
  "VIP",
  "Repeat Buyer",
  "At Risk",
  "New Lead",
  "High Priority",
  "Regular",
  "Corporate Account",
];

/**
 * Loads dynamic categories from master repository or falls back to system defaults
 */
function useMasterOptions() {
  return useMemo(() => {
    let categories = FALLBACK_CATEGORIES;
    let tags = FALLBACK_TAGS;

    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("system_masters");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const catRows = parsed
              .filter(
                (r: any) =>
                  (r.resourceKey === "customer-categories" ||
                    r.kind === "customerCategory" ||
                    r.code?.startsWith("CCT")) &&
                  r.status !== "Inactive"
              )
              .map((r: any) => r.name)
              .filter(Boolean);

            if (catRows.length > 0) {
              categories = Array.from(new Set([...FALLBACK_CATEGORIES, ...catRows]));
            }

            const tagRows = parsed
              .filter(
                (r: any) =>
                  (r.resourceKey === "customer-tags" ||
                    r.kind === "customerTag" ||
                    r.code?.startsWith("TAG")) &&
                  r.status !== "Inactive"
              )
              .map((r: any) => r.name)
              .filter(Boolean);

            if (tagRows.length > 0) {
              tags = Array.from(new Set([...FALLBACK_TAGS, ...tagRows]));
            }
          }
        }
      } catch {
        // Fallbacks remain intact
      }
    }
    return { categories, tags };
  }, []);
}

/**
 * Maps raw source text from leads into standard source options
 */
function mapReferenceSource(source?: string): string {
  if (!source) return "Customer Referral";
  const s = source.toLowerCase();
  if (s.includes("whatsapp")) return "WhatsApp";
  if (s.includes("linkedin")) return "LinkedIn";
  if (s.includes("instagram")) return "Instagram";
  if (s.includes("referral") || s.includes("reference")) return "Customer Referral";
  if (s.includes("person")) return "Reference Person";
  if (s.includes("form") || s.includes("website")) return "Website Form";
  if (s.includes("cold") || s.includes("call")) return "Cold Call";
  if (s.includes("meta") || s.includes("facebook")) return "Meta Ads";
  if (s.includes("google")) return "Google Ads";
  return "Customer Referral";
}

/**
 * Intelligently decomposes unstructured address strings into discrete fields
 */
function parseInitialAddress(rawAddress?: string) {
  if (!rawAddress) {
    return {
      houseNumber: "",
      buildingName: "",
      landmark: "",
      mainArea: "KA",
      city: "Nizamabad",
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
  let mainArea = "KA";
  let city = "Nizamabad";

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
    } else if (mainArea === "KA" || !mainArea) {
      mainArea = third.replace(/\b\d{6}\b/, "").trim();
    }
  }

  return {
    houseNumber: houseNumber || (parts[0] && parts[0] !== city ? parts[0] : ""),
    buildingName: buildingName || (parts[1] && parts[1] !== city ? parts[1] : ""),
    landmark: landmark || "",
    mainArea: mainArea || "KA",
    city: city || "Nizamabad",
    pincode: pincode || "",
  };
}

export function AddCustomerPage({ initialValues }: { initialValues?: CustomerNewSearchProps }) {
  const router = useRouter();
  const { categories, tags } = useMasterOptions();
  const parsedAddress = useMemo(() => parseInitialAddress(initialValues?.address), [initialValues?.address]);

  // Form State
  const [formData, setFormData] = useState(() => ({
    // Customer Profile
    customerName: initialValues?.name || "",
    contactPerson: initialValues?.name || "",
    customerType: "Individual",
    customerCategory: "Residential",
    customerTag: "New Lead",
    phone: initialValues?.phone || "",
    whatsapp: initialValues?.phone || "",
    email: "",
    dob: "",
    specialDay: "none",
    customSpecialDayName: "",
    specialDate: "",
    notes: "",

    // Taxes & Compliance
    gstId: "",
    registrationDate: "",

    // Operational Details
    zone: "South Zone",
    mainArea: parsedAddress.mainArea || "KA",
    referenceSource: mapReferenceSource(initialValues?.source),

    // Address
    houseNumber: parsedAddress.houseNumber || "",
    buildingName: parsedAddress.buildingName || "",
    landmark: parsedAddress.landmark || "",
    addressMainArea: parsedAddress.mainArea || "KA",
    pincode: parsedAddress.pincode || "",
    city: parsedAddress.city || "Nizamabad",
    mapLink: "",
  }));

  // Attachments State
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFileName, setPhotoFileName] = useState("");
  const [documents, setDocuments] = useState<DocumentAttachment[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  // Form Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const {
      customerName,
      contactPerson,
      phone,
      whatsapp,
      email,
      notes,
      customerType,
      customerCategory,
      customerTag,
      dob,
      specialDay,
      customSpecialDayName,
      specialDate,
      gstId,
      registrationDate,
      zone,
      mainArea,
      referenceSource,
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
    if (!contactPerson.trim()) {
      toast.error("Contact Person is required.");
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
        houseNumber,
        buildingName,
        landmark,
        addressMainArea || mainArea,
        city,
        pincode ? `PIN: ${pincode}` : "",
      ].filter(Boolean);

      const consolidatedAddress = fullAddressParts.join(", ") || `${city}, India`;

      const chosenSpecialDay =
        specialDay !== "none"
          ? specialDay === "Other Special Day" && customSpecialDayName.trim()
            ? customSpecialDayName.trim()
            : specialDay
          : undefined;

      const createdCustomer = customerService.createCustomer({
        name: customerName.trim(),
        contact: contactPerson.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim() || phone.trim(),
        email: email.trim() || undefined,
        note: notes.trim() || undefined,
        customerType,
        type: customerType,
        customerCategory,
        customerTag,
        dob: dob || undefined,
        specialDay: chosenSpecialDay,
        specialDate: specialDay !== "none" && specialDate ? specialDate : undefined,
        status: "Active",
        joinedDate: new Date().toISOString().split("T")[0],
        address: consolidatedAddress,
        city: city.trim(),
        pincode: pincode.trim() || undefined,
        area: addressMainArea || mainArea,
        gstId: gstId.trim() || undefined,
        registrationDate: registrationDate || undefined,
        addressDetails: {
          houseNumber: houseNumber.trim() || undefined,
          buildingName: buildingName.trim() || undefined,
          landmark: landmark.trim() || undefined,
          mainArea: (addressMainArea || mainArea).trim() || undefined,
          pincode: pincode.trim() || undefined,
          mapLink: mapLink.trim() || undefined,
        },
        operationalDetails: {
          zone,
          referenceSource,
        },
        profileImage: photoPreview || undefined,
        documents: documents.length > 0 ? documents : undefined,
        totalSpent: initialValues?.value ? parseFloat(initialValues.value) || 0 : 0,
        productsCount: 0,
      });

      toast.success(`Customer profile "${createdCustomer.name}" created successfully!`);
      router.navigate({ to: "/customers/$id", params: { id: createdCustomer.id } });
    } catch {
      toast.error("An error occurred while saving customer profile.");
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-6 max-w-5xl mx-auto px-4 py-4">
        {/* Top Header Card */}
        <div className="rounded-xl border bg-card p-4 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-9 w-9 rounded-full bg-background hover:bg-muted text-muted-foreground hover:text-foreground shadow-none"
              onClick={() => router.navigate({ to: "/customers" })}
              aria-label="Back to customer list"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                Create Customer Profile
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Register a new client account with full tax, contact, and address details.
              </p>
            </div>
          </div>
        </div>

        {/* Main Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. Customer Profile Card */}
          <div className="rounded-xl border bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border/50 text-foreground font-bold text-sm">
              <User className="h-4 w-4 text-primary" />
              <span>Customer Profile</span>
            </div>

            <div className="space-y-4 pt-1">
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
                    Contact Person <span className="text-destructive font-bold">*</span>
                  </Label>
                  <Input
                    placeholder="Full name of primary contact person"
                    value={formData.contactPerson}
                    onChange={(e) => updateField("contactPerson", e.target.value)}
                    className="h-10 text-sm bg-background"
                    required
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
                    value={formData.customerType}
                    onValueChange={(val) => updateField("customerType", val)}
                  >
                    <SelectTrigger className="h-10 text-sm bg-background">
                      <SelectValue placeholder="Select Customer Type" />
                    </SelectTrigger>
                    <SelectContent>
                      {CUSTOMER_TYPE_OPTIONS.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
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
                    value={formData.customerCategory}
                    onValueChange={(val) => updateField("customerCategory", val)}
                  >
                    <SelectTrigger className="h-10 text-sm bg-background">
                      <SelectValue placeholder="Select Category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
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
                    value={formData.customerTag}
                    onValueChange={(val) => updateField("customerTag", val)}
                  >
                    <SelectTrigger className="h-10 text-sm bg-background">
                      <SelectValue placeholder="Select Tag" />
                    </SelectTrigger>
                    <SelectContent>
                      {tags.map((tg) => (
                        <SelectItem key={tg} value={tg}>
                          {tg}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    Phone Number <span className="text-destructive font-bold">*</span>
                  </Label>
                  <Input
                    placeholder="Primary phone number (10-digit)"
                    value={formData.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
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
                    onChange={(e) => updateField("whatsapp", e.target.value)}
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

              {/* Row 5: Date of Birth & Special Day Dropdown */}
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
          </div>

          {/* 2 & 3: Taxes & Compliance + Operational Details (2 Columns) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Taxes & Compliance Card */}
            <div className="rounded-xl border bg-card p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-border/50 text-foreground font-bold text-sm">
                <ShieldCheck className="h-4 w-4 text-primary" />
                <span>Taxes & Compliance</span>
              </div>

              <div className="space-y-4 pt-1">
                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    GST ID (GSTIN)
                  </Label>
                  <Input
                    placeholder="15-character GSTIN (e.g. 29ABCDE1234F1Z5)"
                    value={formData.gstId}
                    onChange={(e) => updateField("gstId", e.target.value)}
                    className="h-10 text-sm bg-background uppercase font-mono"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                    Registration Date
                  </Label>
                  <Input
                    type="date"
                    placeholder="dd-mm-yyyy"
                    value={formData.registrationDate}
                    onChange={(e) => updateField("registrationDate", e.target.value)}
                    className="h-10 text-sm bg-background"
                  />
                </div>
              </div>
            </div>

            {/* Operational Details Card */}
            <div className="rounded-xl border bg-card p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-border/50 text-foreground font-bold text-sm">
                <Settings className="h-4 w-4 text-primary" />
                <span>Operational Details</span>
              </div>

              <div className="space-y-4 pt-1">
                <div>
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                    Select Zone <span className="text-destructive font-bold">*</span>
                  </Label>
                  <Select
                    value={formData.zone}
                    onValueChange={(val) => updateField("zone", val)}
                  >
                    <SelectTrigger className="h-10 text-sm bg-background">
                      <SelectValue placeholder="Select Zone" />
                    </SelectTrigger>
                    <SelectContent>
                      {ZONE_OPTIONS.map((z) => (
                        <SelectItem key={z} value={z}>
                          {z}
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
                      if (!formData.addressMainArea || formData.addressMainArea === "KA") {
                        updateField("addressMainArea", val);
                      }
                    }}
                  >
                    <SelectTrigger className="h-10 text-sm bg-background">
                      <SelectValue placeholder="Select Area" />
                    </SelectTrigger>
                    <SelectContent>
                      {LOCAL_AREA_OPTIONS.map((area) => (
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
                    value={formData.referenceSource}
                    onValueChange={(val) => updateField("referenceSource", val)}
                  >
                    <SelectTrigger className="h-10 text-sm bg-background">
                      <SelectValue placeholder="Select Source" />
                    </SelectTrigger>
                    <SelectContent>
                      {REFERENCE_SOURCE_OPTIONS.map((source) => (
                        <SelectItem key={source} value={source}>
                          {source}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>

          {/* 4. Address Card */}
          <div className="rounded-xl border bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border/50 text-foreground font-bold text-sm">
              <MapPin className="h-4 w-4 text-primary" />
              <span>Address</span>
            </div>

            <div className="space-y-4 pt-1">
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
                    placeholder="KA"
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
                    placeholder="Nizamabad"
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
          </div>

          {/* 5. Optional Attachments & Photos Card */}
          <div className="rounded-xl border bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border/50 text-foreground font-bold text-sm">
              <UploadCloud className="h-4 w-4 text-primary" />
              <span>Optional Attachments & Photos</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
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
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.navigate({ to: "/customers" })}
              className="h-10 px-5 text-xs font-semibold gap-1.5"
            >
              <X className="h-4 w-4" />
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-6 text-xs font-semibold gap-1.5 bg-[#1e293b] hover:bg-[#0f172a] text-white dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90 shadow-sm"
            >
              <Save className="h-4 w-4" />
              {isSubmitting ? "Saving..." : "Save Customer"}
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
