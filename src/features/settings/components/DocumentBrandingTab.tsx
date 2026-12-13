import React, { useState, useRef, ChangeEvent, DragEvent, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Upload,
  Image as ImageIcon,
  FileText,
  CheckCircle2,
  Trash2,
  RotateCcw,
  Eye,
  Sparkles,
  Building,
  Phone,
  Mail,
  ShieldCheck,
  Check,
  Maximize2,
  FileSpreadsheet,
  MapPin,
  CreditCard,
  QrCode,
  Globe,
  Scale,
  Save,
  Smartphone,
  Landmark,
  Radio,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { isAdministrator } from "@/lib/permissions";
import { useCompanyBranding } from "../hooks/useCompanyBranding";
import { UpiPaymentQrBox } from "./UpiPaymentQrBox";
import type { CompanyBranding, PaymentRemittanceDisplayMode, UpiQrSourceType } from "@/types/branding.types";
import {
  INVOICE_TEMPLATES,
  InvoiceTemplateRenderer,
  getSampleTemplateData,
  resolveTemplateForKind,
} from "@/features/invoice-templates";

interface DocumentBrandingTabProps {
  companyName: string;
  companyGst: string;
  companyEmail: string;
  companyPhone: string;
  invoicePrefix: string;
  gstRate: string;
}

export function DocumentBrandingTab({
  companyName: companyNameProp,
  companyGst: companyGstProp,
  companyEmail: companyEmailProp,
  companyPhone: companyPhoneProp,
  invoicePrefix: invoicePrefixProp,
  gstRate: gstRateProp,
}: DocumentBrandingTabProps) {
  const { branding, isSaving, updateBranding, persistBranding, resetBranding, processImageUpload } =
    useCompanyBranding();
  const canEditOrgBranding = isAdministrator();

  // Subtab navigation inside Branding
  const [activeSubTab, setActiveSubTab] = useState<"address" | "logo" | "banking" | "signatory" | "terms">("address");

  // Local draft state for Company Correspondence & Address
  const [companyName, setCompanyName] = useState(branding.companyName || companyNameProp || "");
  const [companyTagline, setCompanyTagline] = useState(branding.companyTagline || "");
  const [companyEmail, setCompanyEmail] = useState(branding.companyEmail || companyEmailProp || "");
  const [companyPhone, setCompanyPhone] = useState(branding.companyPhone || companyPhoneProp || "");
  const [addressLine1, setAddressLine1] = useState(branding.addressLine1 || "");
  const [addressLine2, setAddressLine2] = useState(branding.addressLine2 || "");
  const [gstin, setGstin] = useState(branding.gstin || companyGstProp || "");
  const [panNumber, setPanNumber] = useState(branding.panNumber || "");
  const [websiteUrl, setWebsiteUrl] = useState(branding.websiteUrl || "");
  const [stateName, setStateName] = useState(branding.stateName || "");
  const [stateCode, setStateCode] = useState(branding.stateCode || "");
  const [invoicePrefix, setInvoicePrefix] = useState(branding.invoicePrefix || invoicePrefixProp || "INV-");
  const [defaultGstRate, setDefaultGstRate] = useState(branding.defaultGstRate || gstRateProp || "");

  // Local draft state for Banking & Remittance
  const [showBankDetails, setShowBankDetails] = useState(branding.showBankDetailsOnInvoice ?? true);
  const [paymentDisplayMode, setPaymentDisplayMode] = useState<PaymentRemittanceDisplayMode>(
    branding.paymentDisplayMode || "both"
  );
  const [upiQrSourceType, setUpiQrSourceType] = useState<UpiQrSourceType>(
    branding.upiQrSourceType || "auto_generated"
  );
  const [customUpiQrUrl, setCustomUpiQrUrl] = useState(branding.customUpiQrUrl || "");
  const [upiId, setUpiId] = useState(branding.upiId || "");
  const [upiPayeeName, setUpiPayeeName] = useState(branding.upiPayeeName || "");
  const [bankName, setBankName] = useState(branding.bankName || "");
  const [accountNumber, setAccountNumber] = useState(branding.accountNumber || "");
  const [ifscCode, setIfscCode] = useState(branding.ifscCode || "");
  const [branchName, setBranchName] = useState(branding.branchName || "");
  const [accountType, setAccountType] = useState<"Current" | "Savings" | "">(branding.accountType || "");

  // Local draft states for Signatures & Seal
  const [signatoryName, setSignatoryName] = useState(branding.signatoryName || "");
  const [signatoryDesignation, setSignatoryDesignation] = useState(branding.signatoryDesignation || "");

  // Local draft state for Terms & Legal
  const [invoiceNotes, setInvoiceNotes] = useState(branding.invoiceNotes || "");
  const [termsAndConditions, setTermsAndConditions] = useState(branding.termsAndConditions || "");
  const [footerText, setFooterText] = useState(branding.footerText || "");
  const [jurisdiction, setJurisdiction] = useState(branding.jurisdiction || "");
  const [invoiceCopyType, setInvoiceCopyType] = useState(branding.invoiceCopyType || "Original for Recipient");

  // Sync draft states whenever branding changes externally
  useEffect(() => {
    if (branding.companyName) setCompanyName(branding.companyName);
    if (branding.companyTagline !== undefined) setCompanyTagline(branding.companyTagline);
    if (branding.companyEmail !== undefined) setCompanyEmail(branding.companyEmail);
    if (branding.companyPhone !== undefined) setCompanyPhone(branding.companyPhone);
    if (branding.addressLine1 !== undefined) setAddressLine1(branding.addressLine1);
    if (branding.addressLine2 !== undefined) setAddressLine2(branding.addressLine2);
    if (branding.gstin !== undefined) setGstin(branding.gstin);
    if (branding.panNumber !== undefined) setPanNumber(branding.panNumber);
    if (branding.websiteUrl !== undefined) setWebsiteUrl(branding.websiteUrl);
    if (branding.stateName !== undefined) setStateName(branding.stateName);
    if (branding.stateCode !== undefined) setStateCode(branding.stateCode);
    if (branding.invoicePrefix !== undefined) setInvoicePrefix(branding.invoicePrefix);
    if (branding.defaultGstRate !== undefined) setDefaultGstRate(branding.defaultGstRate);
    if (branding.showBankDetailsOnInvoice !== undefined) setShowBankDetails(branding.showBankDetailsOnInvoice);
    if (branding.paymentDisplayMode) setPaymentDisplayMode(branding.paymentDisplayMode);
    if (branding.upiQrSourceType) setUpiQrSourceType(branding.upiQrSourceType);
    if (branding.customUpiQrUrl !== undefined) setCustomUpiQrUrl(branding.customUpiQrUrl);
    if (branding.upiId !== undefined) setUpiId(branding.upiId);
    if (branding.upiPayeeName !== undefined) setUpiPayeeName(branding.upiPayeeName);
    if (branding.bankName !== undefined) setBankName(branding.bankName);
    if (branding.accountNumber !== undefined) setAccountNumber(branding.accountNumber);
    if (branding.ifscCode !== undefined) setIfscCode(branding.ifscCode);
    if (branding.branchName !== undefined) setBranchName(branding.branchName);
    if (branding.accountType !== undefined) setAccountType(branding.accountType);
    if (branding.signatoryName !== undefined) setSignatoryName(branding.signatoryName);
    if (branding.signatoryDesignation !== undefined) setSignatoryDesignation(branding.signatoryDesignation);
    if (branding.invoiceNotes !== undefined) setInvoiceNotes(branding.invoiceNotes);
    if (branding.termsAndConditions !== undefined) setTermsAndConditions(branding.termsAndConditions);
    if (branding.footerText !== undefined) setFooterText(branding.footerText);
    if (branding.jurisdiction !== undefined) setJurisdiction(branding.jurisdiction);
    if (branding.invoiceCopyType !== undefined) setInvoiceCopyType(branding.invoiceCopyType);
  }, [branding]);

  // Preview options
  const [previewDocType, setPreviewDocType] = useState<"invoice" | "quotation" | "service_maintenance">("invoice");
  const [previewBgDark, setPreviewBgDark] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  // Hidden file inputs
  const logoInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);
  const qrInputRef = useRef<HTMLInputElement>(null);

  // Drag over states
  const [isLogoDragging, setIsLogoDragging] = useState(false);
  const [isSigDragging, setIsSigDragging] = useState(false);
  const [isStampDragging, setIsStampDragging] = useState(false);
  const [isQrDragging, setIsQrDragging] = useState(false);

  // Upload handlers
  const handleLogoFile = async (file: File) => {
    try {
      const dataUrl = await processImageUpload(file);
      updateBranding({ logoUrl: dataUrl, showLogoOnInvoice: true });
      toast.success("Company logo uploaded and updated successfully!");
    } catch {
      // Handled in processImageUpload
    }
  };

  const handleSignatureFile = async (file: File) => {
    try {
      const dataUrl = await processImageUpload(file);
      updateBranding({ signatureUrl: dataUrl, showSignatureOnInvoice: true });
      toast.success("Authorized signature uploaded successfully!");
    } catch {
      // Handled
    }
  };

  const handleStampFile = async (file: File) => {
    try {
      const dataUrl = await processImageUpload(file);
      updateBranding({ stampUrl: dataUrl, showStampOnInvoice: true });
      toast.success("Official stamp / seal uploaded successfully!");
    } catch {
      // Handled
    }
  };

  const handleQrFile = async (file: File) => {
    try {
      const dataUrl = await processImageUpload(file);
      setCustomUpiQrUrl(dataUrl);
      setUpiQrSourceType("custom_upload");
      updateBranding({ customUpiQrUrl: dataUrl, upiQrSourceType: "custom_upload" });
      toast.success("Custom Merchant UPI QR code uploaded successfully!");
    } catch {
      // Handled
    }
  };

  const onDropFile = (
    e: DragEvent<HTMLDivElement>,
    type: "logo" | "signature" | "stamp" | "qr"
  ) => {
    e.preventDefault();
    if (type === "logo") setIsLogoDragging(false);
    if (type === "signature") setIsSigDragging(false);
    if (type === "stamp") setIsStampDragging(false);
    if (type === "qr") setIsQrDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (type === "logo") handleLogoFile(file);
      if (type === "signature") handleSignatureFile(file);
      if (type === "stamp") handleStampFile(file);
      if (type === "qr") handleQrFile(file);
    }
  };

  // Save all custom configurations
  const handleSaveAll = async () => {
    if (!canEditOrgBranding) {
      toast.error("Only Administrators can modify organization branding and invoice defaults.");
      return;
    }
    const trimmedCompany = companyName.trim();
    if (!trimmedCompany) {
      toast.error("Company Name is required before saving branding settings.");
      return;
    }
    const payload = {
      companyName: trimmedCompany,
      companyTagline: companyTagline.trim(),
      companyEmail: companyEmail.trim(),
      companyPhone: companyPhone.trim(),
      addressLine1: addressLine1.trim(),
      addressLine2: addressLine2.trim(),
      gstin: gstin.trim(),
      panNumber: panNumber.trim(),
      websiteUrl: websiteUrl.trim(),
      stateName: stateName.trim(),
      stateCode: stateCode.trim(),
      invoicePrefix: invoicePrefix.trim() || "INV-",
      defaultGstRate: defaultGstRate.trim(),
      showBankDetailsOnInvoice: showBankDetails,
      paymentDisplayMode,
      upiQrSourceType,
      customUpiQrUrl,
      upiId: upiId.trim(),
      upiPayeeName: upiPayeeName.trim(),
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim(),
      ifscCode: ifscCode.trim(),
      branchName: branchName.trim(),
      accountType,
      signatoryName: signatoryName.trim(),
      signatoryDesignation: signatoryDesignation.trim(),
      invoiceNotes: invoiceNotes.trim(),
      termsAndConditions: termsAndConditions.trim(),
      footerText: footerText.trim(),
      jurisdiction: jurisdiction.trim(),
      invoiceCopyType: invoiceCopyType.trim(),
    };
    try {
      await persistBranding(payload);
      toast.success("Invoice branding & payment customization saved successfully!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to sync with server";
      toast.error(`Failed to save branding: ${msg}`);
    }
  };

  // Compile draft branding object for real-time live preview
  const livePreviewBranding: CompanyBranding = {
    ...branding,
    companyName,
    companyTagline,
    companyEmail,
    companyPhone,
    addressLine1,
    addressLine2,
    gstin,
    panNumber,
    websiteUrl,
    stateName,
    stateCode,
    invoicePrefix,
    defaultGstRate,
    showBankDetailsOnInvoice: showBankDetails,
    paymentDisplayMode,
    upiQrSourceType,
    customUpiQrUrl,
    upiId,
    upiPayeeName,
    bankName,
    accountNumber,
    ifscCode,
    branchName,
    accountType,
    signatoryName,
    signatoryDesignation,
    invoiceNotes,
    termsAndConditions,
    footerText,
    jurisdiction,
    invoiceCopyType,
  };

  const previewKind =
    previewDocType === "quotation"
      ? "quotation"
      : previewDocType === "service_maintenance"
        ? "service_maintenance"
        : "sales";
  const activeTemplateName = resolveTemplateForKind(livePreviewBranding, previewKind);
  const activeTemplateDef = INVOICE_TEMPLATES.find((t) => t.id === activeTemplateName);
  const previewSampleData = getSampleTemplateData(previewKind, livePreviewBranding);

  return (
    <div className="space-y-6">
      {/* Top Banner Guide & Save Button */}
      <div className="rounded-xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-primary/20 text-primary shrink-0 mt-0.5">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              Invoice & Document Branding Center
              <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20 font-bold">
                Commercial Profile
              </Badge>
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl leading-relaxed">
              Configure company address, email, phone, logo, signature, and choose between full bank wire details or **Only UPI QR Code** scan-and-pay for customer invoices.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!canEditOrgBranding && (
            <Badge variant="outline" className="text-[10px] border-amber-300 bg-amber-50 text-amber-800 gap-1">
              <ShieldAlert className="h-3 w-3" /> Read-Only
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={!canEditOrgBranding || isSaving}
            onClick={() => void resetBranding()}
            className="text-xs h-8 gap-1.5 cursor-pointer text-muted-foreground hover:text-foreground"
            title="Reset to default logo and signature"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </Button>
          <Button
            size="sm"
            disabled={!canEditOrgBranding || isSaving}
            onClick={() => void handleSaveAll()}
            className="text-xs h-8 font-bold gap-1.5 shadow-sm"
          >
            {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Form Customization Tabs */}
        <div className="lg:col-span-7 space-y-4">
          <Tabs
            value={activeSubTab}
            onValueChange={(val) =>
              setActiveSubTab(val as "address" | "logo" | "banking" | "signatory" | "terms")
            }
            className="w-full"
          >
            <TabsList className="w-full grid grid-cols-5 h-auto p-1 bg-muted/60 border rounded-lg text-xs">
              <TabsTrigger value="address" className="gap-1 text-[11px] py-1.5 px-2">
                <MapPin className="h-3 w-3" /> Address & Info
              </TabsTrigger>
              <TabsTrigger value="logo" className="gap-1 text-[11px] py-1.5 px-2">
                <ImageIcon className="h-3 w-3" /> Logo & Size
              </TabsTrigger>
              <TabsTrigger value="banking" className="gap-1 text-[11px] py-1.5 px-2 font-semibold">
                <QrCode className="h-3 w-3 text-primary" /> Bank & UPI QR
              </TabsTrigger>
              <TabsTrigger value="signatory" className="gap-1 text-[11px] py-1.5 px-2">
                <ShieldCheck className="h-3 w-3" /> Sign & Seal
              </TabsTrigger>
              <TabsTrigger value="terms" className="gap-1 text-[11px] py-1.5 px-2">
                <Scale className="h-3 w-3" /> Terms & Legal
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: Company Header, Contact & Address Info */}
            <TabsContent value="address" className="mt-3 space-y-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                <CardHeader className="pb-3 border-b bg-muted/20">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Building className="h-4 w-4 text-primary" />
                    Company Profile, Address & Contact Details
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    This information appears in the top header of all customer invoices, proposals, and delivery challans.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="company-name" className="text-xs font-semibold">Registered Company Name</Label>
                      <Input
                        id="company-name"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Synergy Sales & Service Pvt. Ltd."
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="company-tagline" className="text-xs font-semibold">Tagline / Business Line</Label>
                      <Input
                        id="company-tagline"
                        value={companyTagline}
                        onChange={(e) => setCompanyTagline(e.target.value)}
                        placeholder="e.g. Industrial Automation & Water Purification"
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="company-email" className="text-xs font-semibold flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-primary" /> Invoicing / Billing Email
                      </Label>
                      <Input
                        id="company-email"
                        type="email"
                        value={companyEmail}
                        onChange={(e) => setCompanyEmail(e.target.value)}
                        placeholder="e.g. billing@synergy.com"
                        className="h-9 text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Customers send payment proof & queries here</span>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="company-phone" className="text-xs font-semibold flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-primary" /> Billing Hotline / Phone
                      </Label>
                      <Input
                        id="company-phone"
                        value={companyPhone}
                        onChange={(e) => setCompanyPhone(e.target.value)}
                        placeholder="e.g. +91 90000 12345 / 040-2345678"
                        className="h-9 text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Appears prominently on invoice header</span>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2 border-t">
                    <Label className="text-xs font-semibold flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-primary" /> Registered Business Address
                    </Label>
                    <div className="space-y-2">
                      <div className="space-y-1">
                        <Label htmlFor="addr-1" className="text-[11px] text-muted-foreground">Address Line 1 (Building / Plot / Street)</Label>
                        <Input
                          id="addr-1"
                          value={addressLine1}
                          onChange={(e) => setAddressLine1(e.target.value)}
                          placeholder="e.g. Plot #44, Hitec City Phase 2"
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="addr-2" className="text-[11px] text-muted-foreground">Address Line 2 (Area, City, State, PIN)</Label>
                        <Input
                          id="addr-2"
                          value={addressLine2}
                          onChange={(e) => setAddressLine2(e.target.value)}
                          placeholder="e.g. Madhapur, Hyderabad, Telangana - 500081"
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t">
                    <div className="space-y-1.5">
                      <Label htmlFor="company-gst" className="text-xs font-semibold">GSTIN Code</Label>
                      <Input
                        id="company-gst"
                        value={gstin}
                        onChange={(e) => setGstin(e.target.value.toUpperCase())}
                        placeholder="e.g. 36AAAAA1111A1Z1"
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="company-pan" className="text-xs font-semibold">PAN / Tax ID</Label>
                      <Input
                        id="company-pan"
                        value={panNumber}
                        onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                        placeholder="Enter PAN / Tax ID"
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="company-web" className="text-xs font-semibold flex items-center gap-1">
                        <Globe className="h-3 w-3 text-muted-foreground" /> Website URL
                      </Label>
                      <Input
                        id="company-web"
                        value={websiteUrl}
                        onChange={(e) => setWebsiteUrl(e.target.value)}
                        placeholder="Enter website URL"
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t">
                    <div className="space-y-1.5">
                      <Label htmlFor="company-state" className="text-xs font-semibold">State Name</Label>
                      <Input
                        id="company-state"
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        placeholder="e.g. Telangana"
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="company-state-code" className="text-xs font-semibold">State Code</Label>
                      <Input
                        id="company-state-code"
                        value={stateCode}
                        onChange={(e) => setStateCode(e.target.value)}
                        placeholder="e.g. 36"
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="branding-inv-prefix" className="text-xs font-semibold">Invoice Prefix</Label>
                      <Input
                        id="branding-inv-prefix"
                        value={invoicePrefix}
                        onChange={(e) => setInvoicePrefix(e.target.value)}
                        placeholder="e.g. INV-"
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="branding-gst-rate" className="text-xs font-semibold">Default GST (%)</Label>
                      <Input
                        id="branding-gst-rate"
                        value={defaultGstRate}
                        onChange={(e) => setDefaultGstRate(e.target.value)}
                        placeholder="Enter GST %"
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button
                      size="sm"
                      disabled={!canEditOrgBranding || isSaving}
                      onClick={() => void handleSaveAll()}
                      className="text-xs font-bold gap-1.5"
                    >
                      {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                      {isSaving ? "Saving..." : "Save Address & Contact"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 2: Company Logo Upload & Sizing */}
            <TabsContent value="logo" className="mt-3 space-y-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
                <CardHeader className="pb-3 border-b bg-muted/20">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-sm font-bold flex items-center gap-2">
                        <ImageIcon className="h-4 w-4 text-primary" />
                        Company Brand Logo
                      </CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        High-resolution brand emblem displayed in the top header of documents.
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-muted-foreground">Print on Invoices</span>
                      <Switch
                        checked={branding.showLogoOnInvoice}
                        onCheckedChange={(val) => updateBranding({ showLogoOnInvoice: val })}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Logo Drag-Drop Area */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsLogoDragging(true);
                      }}
                      onDragLeave={() => setIsLogoDragging(false)}
                      onDrop={(e) => onDropFile(e, "logo")}
                      onClick={() => logoInputRef.current?.click()}
                      className={cn(
                        "border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[140px] group",
                        isLogoDragging
                          ? "border-primary bg-primary/10"
                          : "border-border/80 hover:border-primary/50 hover:bg-muted/30 bg-muted/10"
                      )}
                    >
                      <input
                        type="file"
                        ref={logoInputRef}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => {
                          if (e.target.files && e.target.files[0]) {
                            handleLogoFile(e.target.files[0]);
                          }
                        }}
                        accept="image/png,image/jpeg,image/jpg,image/svg+xml,image/webp"
                        className="hidden"
                      />
                      <div className="p-2.5 rounded-full bg-primary/10 text-primary mb-2 group-hover:scale-110 transition-transform">
                        <Upload className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-bold text-foreground">Click to upload or drag logo</span>
                      <span className="text-[10px] text-muted-foreground mt-1">
                        PNG, SVG, WebP, JPG (Max 2.5MB)
                      </span>
                      <span className="text-[10px] text-primary/80 font-medium mt-0.5">
                        Recommended: Transparent PNG, 3:1 or 4:1 ratio
                      </span>
                    </div>

                    {/* Logo Live Visual Box */}
                    <div className="border rounded-xl p-3 flex flex-col justify-between bg-card">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground mb-2">
                        <span>Active Logo Preview</span>
                        <button
                          type="button"
                          onClick={() => setPreviewBgDark(!previewBgDark)}
                          className="text-[10px] underline hover:text-foreground cursor-pointer"
                        >
                          {previewBgDark ? "Switch to Light Canvas" : "Test on Dark Canvas"}
                        </button>
                      </div>

                      <div
                        className={cn(
                          "flex-1 min-h-[85px] rounded-lg border flex items-center justify-center p-3 relative overflow-hidden transition-colors",
                          previewBgDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
                        )}
                      >
                        {branding.logoUrl ? (
                          <img
                            src={branding.logoUrl}
                            alt="Company Logo Preview"
                            style={{ maxHeight: `${branding.logoHeight}px` }}
                            className="object-contain max-w-full drop-shadow-sm transition-all"
                          />
                        ) : (
                          <div className="text-center text-xs text-muted-foreground italic">
                            No logo uploaded yet
                          </div>
                        )}
                      </div>

                      {branding.logoUrl && (
                        <div className="flex items-center justify-end gap-2 mt-3 pt-2 border-t">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => updateBranding({ logoUrl: undefined })}
                            className="text-[11px] h-7 px-2 text-destructive hover:bg-destructive/10 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3 mr-1" /> Remove
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Logo Height Selector */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t text-xs">
                    <div>
                      <span className="font-semibold text-foreground block">Logo Display Height</span>
                      <span className="text-[11px] text-muted-foreground">Adjust scale on generated documents</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[
                        { label: "Compact", val: 36 },
                        { label: "Standard", val: 44 },
                        { label: "Prominent", val: 52 },
                        { label: "Large", val: 60 },
                      ].map((size) => (
                        <Button
                          key={size.val}
                          type="button"
                          variant={branding.logoHeight === size.val ? "default" : "outline"}
                          size="sm"
                          onClick={() => updateBranding({ logoHeight: size.val })}
                          className={cn(
                            "h-7 text-[11px] px-2.5 cursor-pointer font-medium",
                            branding.logoHeight === size.val && "font-bold shadow-sm"
                          )}
                        >
                          {size.label} ({size.val}px)
                        </Button>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 3: Bank Remittance & UPI QR Code Customization */}
            <TabsContent value="banking" className="mt-3 space-y-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                <CardHeader className="pb-3 border-b bg-muted/20">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-sm font-bold flex items-center gap-2">
                        <QrCode className="h-4 w-4 text-primary" />
                        Bank Account & UPI QR Code Remittance
                      </CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        Choose whether to show Bank Account details, UPI QR Code only, or both on invoices.
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-muted-foreground">Print on Invoices</span>
                      <Switch
                        checked={showBankDetails}
                        onCheckedChange={setShowBankDetails}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 space-y-5">
                  
                  {/* Remittance Display Mode Selector Cards */}
                  <div className="space-y-2">
                    <Label className="text-xs font-bold text-foreground block">
                      Invoice Remittance Format / Display Option
                    </Label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {/* Option 1: Only UPI QR Code & ID */}
                      <div
                        onClick={() => setPaymentDisplayMode("upi_qr_only")}
                        className={cn(
                          "rounded-xl border p-3 cursor-pointer transition-all flex flex-col justify-between space-y-2",
                          paymentDisplayMode === "upi_qr_only"
                            ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary"
                            : "border-border/70 hover:border-primary/50 bg-card"
                        )}
                      >
                        <div className="flex items-start justify-between">
                          <div className="p-2 rounded-lg bg-primary/20 text-primary">
                            <Smartphone className="h-4 w-4" />
                          </div>
                          <span className={cn(
                            "h-4 w-4 rounded-full border flex items-center justify-center text-[10px]",
                            paymentDisplayMode === "upi_qr_only" ? "border-primary bg-primary text-primary-foreground font-bold" : "border-muted-foreground/40"
                          )}>
                            {paymentDisplayMode === "upi_qr_only" && "âœ“"}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-foreground">Only UPI QR Code & ID</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                            Hides bank numbers; displays scannable QR & UPI VPA only. Best for quick mobile scan payments.
                          </p>
                        </div>
                        <Badge variant="outline" className="w-fit text-[9px] bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-semibold border-emerald-300">
                          Recommended for Quick Pay
                        </Badge>
                      </div>

                      {/* Option 2: Both Bank Details & UPI QR */}
                      <div
                        onClick={() => setPaymentDisplayMode("both")}
                        className={cn(
                          "rounded-xl border p-3 cursor-pointer transition-all flex flex-col justify-between space-y-2",
                          paymentDisplayMode === "both"
                            ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary"
                            : "border-border/70 hover:border-primary/50 bg-card"
                        )}
                      >
                        <div className="flex items-start justify-between">
                          <div className="p-2 rounded-lg bg-primary/20 text-primary">
                            <Landmark className="h-4 w-4" />
                          </div>
                          <span className={cn(
                            "h-4 w-4 rounded-full border flex items-center justify-center text-[10px]",
                            paymentDisplayMode === "both" ? "border-primary bg-primary text-primary-foreground font-bold" : "border-muted-foreground/40"
                          )}>
                            {paymentDisplayMode === "both" && "âœ“"}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-foreground">Both Bank Details & UPI QR</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                            Displays full wire transfer details (A/C, IFSC) alongside QR code for B2B & corporate payments.
                          </p>
                        </div>
                        <Badge variant="outline" className="w-fit text-[9px] bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-semibold border-blue-300">
                          Standard B2B Invoicing
                        </Badge>
                      </div>

                      {/* Option 3: Only Bank Account Details */}
                      <div
                        onClick={() => setPaymentDisplayMode("bank_only")}
                        className={cn(
                          "rounded-xl border p-3 cursor-pointer transition-all flex flex-col justify-between space-y-2",
                          paymentDisplayMode === "bank_only"
                            ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary"
                            : "border-border/70 hover:border-primary/50 bg-card"
                        )}
                      >
                        <div className="flex items-start justify-between">
                          <div className="p-2 rounded-lg bg-muted text-muted-foreground">
                            <CreditCard className="h-4 w-4" />
                          </div>
                          <span className={cn(
                            "h-4 w-4 rounded-full border flex items-center justify-center text-[10px]",
                            paymentDisplayMode === "bank_only" ? "border-primary bg-primary text-primary-foreground font-bold" : "border-muted-foreground/40"
                          )}>
                            {paymentDisplayMode === "bank_only" && "âœ“"}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-foreground">Only Bank Account</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                            Shows traditional NEFT / RTGS wire details without any UPI QR code.
                          </p>
                        </div>
                        <Badge variant="outline" className="w-fit text-[9px] font-semibold">
                          Wire Transfer Only
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Section A: UPI ID & QR Code Settings (if mode includes UPI) */}
                  {(paymentDisplayMode === "upi_qr_only" || paymentDisplayMode === "both") && (
                    <div className="rounded-xl border p-4 bg-muted/20 space-y-4">
                      <div className="flex items-center justify-between border-b pb-2.5">
                        <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                          <QrCode className="h-4 w-4 text-primary" />
                          UPI Payment Gateway & QR Configuration
                        </span>
                        <Badge variant="secondary" className="text-[10px]">
                          Active on Invoices
                        </Badge>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="upi-vpa" className="text-xs font-semibold flex items-center gap-1">
                            UPI VPA / ID <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            id="upi-vpa"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            placeholder="Enter UPI VPA / ID"
                            className="h-9 text-xs font-mono font-bold"
                          />
                          <span className="text-[10px] text-muted-foreground">
                            Clients scan to pay or copy this VPA in GPay, PhonePe, Paytm
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor="upi-payee" className="text-xs font-semibold">
                            UPI Registered Payee Name
                          </Label>
                          <Input
                            id="upi-payee"
                            value={upiPayeeName}
                            onChange={(e) => setUpiPayeeName(e.target.value)}
                            placeholder="Enter registered payee name"
                            className="h-9 text-xs"
                          />
                          <span className="text-[10px] text-muted-foreground">
                            Verified merchant name shown to customers on payment confirmation
                          </span>
                        </div>
                      </div>

                      {/* QR Code Generation Options */}
                      <div className="pt-2 border-t space-y-3">
                        <Label className="text-xs font-semibold block">QR Code Source</Label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {/* Option 1: Auto-generate */}
                          <div
                            onClick={() => setUpiQrSourceType("auto_generated")}
                            className={cn(
                              "border rounded-lg p-3 cursor-pointer transition-all flex items-start gap-2.5",
                              upiQrSourceType === "auto_generated"
                                ? "border-primary bg-primary/10 shadow-xs"
                                : "hover:border-primary/50 bg-card"
                            )}
                          >
                            <span className={cn(
                              "h-4 w-4 mt-0.5 rounded-full border flex items-center justify-center text-[9px] shrink-0",
                              upiQrSourceType === "auto_generated" ? "border-primary bg-primary text-primary-foreground font-bold" : "border-muted-foreground/40"
                            )}>
                              {upiQrSourceType === "auto_generated" && "âœ“"}
                            </span>
                            <div>
                              <p className="text-xs font-bold text-foreground">Auto-Generate Dynamic QR</p>
                              <p className="text-[10px] text-muted-foreground mt-0.5">
                                Automatically creates a certified NPCI standard UPI QR linked to your UPI ID.
                              </p>
                            </div>
                          </div>

                          {/* Option 2: Upload Custom Merchant QR Standee */}
                          <div
                            onClick={() => setUpiQrSourceType("custom_upload")}
                            className={cn(
                              "border rounded-lg p-3 cursor-pointer transition-all flex items-start gap-2.5",
                              upiQrSourceType === "custom_upload"
                                ? "border-primary bg-primary/10 shadow-xs"
                                : "hover:border-primary/50 bg-card"
                            )}
                          >
                            <span className={cn(
                              "h-4 w-4 mt-0.5 rounded-full border flex items-center justify-center text-[9px] shrink-0",
                              upiQrSourceType === "custom_upload" ? "border-primary bg-primary text-primary-foreground font-bold" : "border-muted-foreground/40"
                            )}>
                              {upiQrSourceType === "custom_upload" && "âœ“"}
                            </span>
                            <div>
                              <p className="text-xs font-bold text-foreground">Upload Merchant Standee QR</p>
                              <p className="text-[10px] text-muted-foreground mt-0.5">
                                Upload your official PhonePe, GPay, Paytm, or BharatPe QR code image.
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Custom QR Dropzone (if custom upload selected) */}
                        {upiQrSourceType === "custom_upload" && (
                          <div
                            onDragOver={(e) => {
                              e.preventDefault();
                              setIsQrDragging(true);
                            }}
                            onDragLeave={() => setIsQrDragging(false)}
                            onDrop={(e) => onDropFile(e, "qr")}
                            onClick={() => qrInputRef.current?.click()}
                            className={cn(
                              "border-2 border-dashed rounded-xl p-3 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[100px] group bg-card",
                              isQrDragging ? "border-primary bg-primary/10" : "border-border/80 hover:border-primary/50"
                            )}
                          >
                            <input
                              type="file"
                              ref={qrInputRef}
                              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                                if (e.target.files && e.target.files[0]) {
                                  handleQrFile(e.target.files[0]);
                                }
                              }}
                              accept="image/png,image/jpeg,image/jpg,image/webp"
                              className="hidden"
                            />
                            {customUpiQrUrl ? (
                              <div className="flex items-center gap-3">
                                <img
                                  src={customUpiQrUrl}
                                  alt="Custom Merchant QR"
                                  className="h-16 w-16 object-contain rounded border p-1 bg-white"
                                />
                                <div className="text-left">
                                  <span className="text-xs font-bold text-foreground block">Merchant QR Active</span>
                                  <span className="text-[10px] text-primary group-hover:underline">Click to replace image</span>
                                </div>
                              </div>
                            ) : (
                              <>
                                <Upload className="h-4 w-4 text-primary mb-1 group-hover:scale-110 transition-transform" />
                                <span className="text-xs font-bold text-foreground">Upload Merchant QR Code Image</span>
                                <span className="text-[10px] text-muted-foreground">PNG, JPG, WebP from your payment provider</span>
                              </>
                            )}
                          </div>
                        )}

                        {/* Live UPI QR Box Preview */}
                        <div className="mt-2 pt-2 border-t">
                          <span className="text-[11px] font-semibold text-muted-foreground block mb-2">
                            UPI QR Code Render Preview:
                          </span>
                          <div className="max-w-md">
                            <UpiPaymentQrBox
                              upiId={upiId}
                              payeeName={upiPayeeName}
                              customQrUrl={customUpiQrUrl}
                              sourceType={upiQrSourceType}
                              size={100}
                              variant="compact"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Section B: Bank Account Details (if mode includes Bank) */}
                  {(paymentDisplayMode === "bank_only" || paymentDisplayMode === "both") && (
                    <div className="rounded-xl border p-4 bg-muted/20 space-y-4">
                      <div className="flex items-center justify-between border-b pb-2">
                        <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                          <Landmark className="h-4 w-4 text-primary" />
                          Bank Account Wire Transfer Information (RTGS / NEFT / IMPS)
                        </span>
                        <Badge variant="secondary" className="text-[10px]">
                          Wire Transfer
                        </Badge>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="bank-name" className="text-xs font-semibold">Bank Name</Label>
                          <Input
                            id="bank-name"
                            value={bankName}
                            onChange={(e) => setBankName(e.target.value)}
                            placeholder="Enter bank name"
                            className="h-9 text-xs"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="bank-acc" className="text-xs font-semibold">Current Account Number</Label>
                          <Input
                            id="bank-acc"
                            value={accountNumber}
                            onChange={(e) => setAccountNumber(e.target.value)}
                            placeholder="Enter account number"
                            className="h-9 text-xs font-mono font-bold"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                          <Label htmlFor="bank-ifsc" className="text-xs font-semibold">IFSC Code</Label>
                          <Input
                            id="bank-ifsc"
                            value={ifscCode}
                            onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                            placeholder="Enter IFSC code"
                            className="h-9 text-xs font-mono font-bold"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="bank-branch" className="text-xs font-semibold">Branch Name</Label>
                          <Input
                            id="bank-branch"
                            value={branchName}
                            onChange={(e) => setBranchName(e.target.value)}
                            placeholder="Enter branch name"
                            className="h-9 text-xs"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="bank-type" className="text-xs font-semibold">Account Type</Label>
                          <Input
                            id="bank-type"
                            value={accountType}
                            onChange={(e) => setAccountType(e.target.value as "Current" | "Savings" | "")}
                            placeholder="Enter account type"
                            className="h-9 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="pt-2 flex justify-end">
                    <Button
                      size="sm"
                      disabled={!canEditOrgBranding || isSaving}
                      onClick={() => void handleSaveAll()}
                      className="text-xs font-bold gap-1.5"
                    >
                      {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                      {isSaving ? "Saving..." : "Save Remittance Settings"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 4: Authorized Signatures & Seal Stamp */}
            <TabsContent value="signatory" className="mt-3 space-y-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden">
                <CardHeader className="pb-3 border-b bg-muted/20">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-sm font-bold flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        Authorized Digital Signature & Seal Stamp
                      </CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        Printed at the bottom right of Tax Invoices and Quotations to legally validate commercial documents.
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-muted-foreground">Print Signature</span>
                      <Switch
                        checked={branding.showSignatureOnInvoice}
                        onCheckedChange={(val) => updateBranding({ showSignatureOnInvoice: val })}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="sig-name" className="text-xs font-semibold">Signatory Authority Name</Label>
                      <Input
                        id="sig-name"
                        value={signatoryName}
                        onChange={(e) => setSignatoryName(e.target.value)}
                        placeholder="e.g. Synergy Sales Authority or Signer Name"
                        className="h-9 text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Shown above the signature line</span>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="sig-title" className="text-xs font-semibold">Official Designation / Title</Label>
                      <Input
                        id="sig-title"
                        value={signatoryDesignation}
                        onChange={(e) => setSignatoryDesignation(e.target.value)}
                        placeholder="e.g. Authorized Signatory / Branch Manager"
                        className="h-9 text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Shown directly under the signature line</span>
                    </div>
                  </div>

                  {/* Upload Dropzones: Signature and Stamp */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    {/* 1. Signature Upload */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <Label className="text-xs font-semibold flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-primary" /> Digital Signature Image
                        </Label>
                        {branding.signatureUrl && (
                          <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5">
                            <CheckCircle2 className="h-3 w-3" /> Active
                          </span>
                        )}
                      </div>

                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsSigDragging(true);
                        }}
                        onDragLeave={() => setIsSigDragging(false)}
                        onDrop={(e) => onDropFile(e, "signature")}
                        onClick={() => signatureInputRef.current?.click()}
                        className={cn(
                          "border-2 border-dashed rounded-xl p-3 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[120px] bg-muted/10 group",
                          isSigDragging
                            ? "border-primary bg-primary/10"
                            : "border-border/80 hover:border-primary/50 hover:bg-muted/30"
                        )}
                      >
                        <input
                          type="file"
                          ref={signatureInputRef}
                          onChange={(e: ChangeEvent<HTMLInputElement>) => {
                            if (e.target.files && e.target.files[0]) {
                              handleSignatureFile(e.target.files[0]);
                            }
                          }}
                          accept="image/png,image/jpeg,image/jpg,image/svg+xml,image/webp"
                          className="hidden"
                        />

                        {branding.signatureUrl ? (
                          <div className="space-y-1.5 w-full flex flex-col items-center">
                            <div className="h-12 w-full max-w-[200px] flex items-center justify-center bg-white dark:bg-slate-900 border rounded-md p-1 shadow-sm">
                              <img
                                src={branding.signatureUrl}
                                alt="Digital Signature"
                                className="max-h-full max-w-full object-contain filter contrast-125"
                              />
                            </div>
                            <span className="text-[10px] text-primary font-semibold group-hover:underline">
                              Click to replace signature
                            </span>
                          </div>
                        ) : (
                          <>
                            <Upload className="h-4 w-4 text-primary mb-1 group-hover:scale-110 transition-transform" />
                            <span className="text-xs font-bold text-foreground">Upload signature</span>
                            <span className="text-[10px] text-muted-foreground">Scanned PNG or SVG (transparent)</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* 2. Official Seal / Stamp Upload */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <Label className="text-xs font-semibold flex items-center gap-1.5">
                          <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Company Stamp / Seal
                        </Label>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-muted-foreground">Print Stamp</span>
                          <Switch
                            checked={branding.showStampOnInvoice}
                            onCheckedChange={(val) => updateBranding({ showStampOnInvoice: val })}
                          />
                        </div>
                      </div>

                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsStampDragging(true);
                        }}
                        onDragLeave={() => setIsStampDragging(false)}
                        onDrop={(e) => onDropFile(e, "stamp")}
                        onClick={() => stampInputRef.current?.click()}
                        className={cn(
                          "border-2 border-dashed rounded-xl p-3 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[120px] bg-muted/10 group",
                          isStampDragging
                            ? "border-primary bg-primary/10"
                            : "border-border/80 hover:border-primary/50 hover:bg-muted/30"
                        )}
                      >
                        <input
                          type="file"
                          ref={stampInputRef}
                          onChange={(e: ChangeEvent<HTMLInputElement>) => {
                            if (e.target.files && e.target.files[0]) {
                              handleStampFile(e.target.files[0]);
                            }
                          }}
                          accept="image/png,image/jpeg,image/jpg,image/svg+xml,image/webp"
                          className="hidden"
                        />

                        {branding.stampUrl ? (
                          <div className="space-y-1.5 w-full flex flex-col items-center">
                            <div className="h-12 w-full max-w-[120px] flex items-center justify-center bg-white dark:bg-slate-900 border rounded-md p-1 shadow-sm">
                              <img
                                src={branding.stampUrl}
                                alt="Company Official Seal"
                                className="max-h-full max-w-full object-contain opacity-90"
                              />
                            </div>
                            <span className="text-[10px] text-primary font-semibold group-hover:underline">
                              Click to replace stamp
                            </span>
                          </div>
                        ) : (
                          <>
                            <Upload className="h-4 w-4 text-primary mb-1 group-hover:scale-110 transition-transform" />
                            <span className="text-xs font-bold text-foreground">Upload official stamp</span>
                            <span className="text-[10px] text-muted-foreground">Circular / rectangular PNG seal</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 5: Terms, Disclaimers & Legal Jurisdiction */}
            <TabsContent value="terms" className="mt-3 space-y-4">
              <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                <CardHeader className="pb-3 border-b bg-muted/20">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Scale className="h-4 w-4 text-primary" />
                    Legal Jurisdiction, Copy Marking & Terms
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Customize legal disclaimers, payment warranties, and court jurisdiction statements printed on invoices.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="inv-copy-type" className="text-xs font-semibold">Invoice Copy Label</Label>
                      <Input
                        id="inv-copy-type"
                        value={invoiceCopyType}
                        onChange={(e) => setInvoiceCopyType(e.target.value)}
                        placeholder="e.g. Original for Recipient / Duplicate for Transporter"
                        className="h-9 text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Required for GST e-Invoices and transportation bills</span>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="jurisdiction-text" className="text-xs font-semibold">Court Jurisdiction Statement</Label>
                      <Input
                        id="jurisdiction-text"
                        value={jurisdiction}
                        onChange={(e) => setJurisdiction(e.target.value)}
                        placeholder="e.g. Subject to Hyderabad Jurisdiction"
                        className="h-9 text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Standard dispute settlement jurisdiction clause</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t">
                    <Label htmlFor="inv-terms" className="text-xs font-semibold">
                      Terms & Conditions
                    </Label>
                    <Textarea
                      id="inv-terms"
                      rows={3}
                      value={termsAndConditions}
                      onChange={(e) => setTermsAndConditions(e.target.value)}
                      placeholder="1. Goods once sold will not be taken back.&#10;2. Payment due within 15 days."
                      className="text-xs resize-none"
                    />
                  </div>

                  <div className="space-y-1.5 pt-2 border-t">
                    <Label htmlFor="inv-notes" className="text-xs font-semibold">
                      Invoice Certification / Notes
                    </Label>
                    <Textarea
                      id="inv-notes"
                      rows={2}
                      value={invoiceNotes}
                      onChange={(e) => setInvoiceNotes(e.target.value)}
                      placeholder="e.g. This is a computer-generated tax invoice verified by authorized signatory."
                      className="text-xs resize-none"
                    />
                  </div>

                  <div className="space-y-1.5 pt-2 border-t">
                    <Label htmlFor="inv-footer" className="text-xs font-semibold">
                      Footer Information
                    </Label>
                    <Input
                      id="inv-footer"
                      value={footerText}
                      onChange={(e) => setFooterText(e.target.value)}
                      placeholder="e.g. Thank you for your business! | Support: support@company.com"
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button
                      size="sm"
                      disabled={!canEditOrgBranding || isSaving}
                      onClick={() => void handleSaveAll()}
                      className="text-xs font-bold gap-1.5"
                    >
                      {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                      {isSaving ? "Saving..." : "Save Terms & Legal"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Column: Real-Time Interactive Live A4 Document Preview */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] sticky top-6">
            <CardHeader className="pb-3 border-b bg-muted/20">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                    <Eye className="h-4 w-4 text-primary" />
                    Live Real-Time Document Preview
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Instant rendering of your customized header, address, bank info, and signature.
                  </CardDescription>
                </div>

                <Dialog open={fullscreenOpen} onOpenChange={setFullscreenOpen}>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-xs gap-1 cursor-pointer">
                      <Maximize2 className="h-3.5 w-3.5" /> Expand
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-4xl p-4 sm:p-6 bg-card border-border">
                    <DialogHeader>
                      <DialogTitle className="text-base font-bold flex items-center gap-2">
                        <FileSpreadsheet className="h-4 w-4 text-primary" />
                        Full Scale A4 Preview Â· {activeTemplateDef?.name || "Professional Corporate"}
                      </DialogTitle>
                      <DialogDescription className="text-xs">
                        Full representation of {previewDocType === "invoice" ? "Tax Invoice" : "Quotation Proposal"} using your selected Masters template and live branding.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="mt-4 max-h-[75vh] overflow-y-auto rounded-lg border bg-slate-100 p-6 dark:bg-slate-950">
                      <InvoiceTemplateRenderer
                        templateName={activeTemplateName}
                        data={previewSampleData}
                        branding={livePreviewBranding}
                        posWidth={branding.posPaperWidth || "80mm"}
                      />
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              {/* Document Type Toggle Tabs */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <Button
                  type="button"
                  variant={previewDocType === "invoice" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPreviewDocType("invoice")}
                  className={cn("h-7 text-xs px-3 font-semibold", previewDocType === "invoice" && "font-bold")}
                >
                  Tax Invoice
                </Button>
                <Button
                  type="button"
                  variant={previewDocType === "quotation" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPreviewDocType("quotation")}
                  className={cn("h-7 text-xs px-3 font-semibold", previewDocType === "quotation" && "font-bold")}
                >
                  Sales Quotation
                </Button>
                <Button
                  type="button"
                  variant={previewDocType === "service_maintenance" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPreviewDocType("service_maintenance")}
                  className={cn(
                    "h-7 text-xs px-3 font-semibold",
                    previewDocType === "service_maintenance" && "font-bold"
                  )}
                >
                  Service &amp; Maintenance
                </Button>
                <div className="ml-auto flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] font-semibold bg-primary/5 text-primary border-primary/20">
                    {activeTemplateDef?.name || "Professional Corporate"}
                  </Badge>
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-mono">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live
                  </span>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div className="overflow-x-auto bg-slate-100 dark:bg-slate-950 p-3 sm:p-4 rounded-b-xl flex justify-center">
                <div className="w-[794px] bg-white rounded-lg shadow-md transition-all" style={{ zoom: 0.56 }}>
                  <InvoiceTemplateRenderer
                    templateName={activeTemplateName}
                    data={previewSampleData}
                    branding={livePreviewBranding}
                    posWidth={branding.posPaperWidth || "80mm"}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}


