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
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCompanyBranding } from "../hooks/useCompanyBranding";
import {
  DEFAULT_LOGO_SVG,
  DEFAULT_SIGNATURE_SVG,
  DEFAULT_STAMP_SVG,
} from "../services/branding.service";
import { UpiPaymentQrBox } from "./UpiPaymentQrBox";
import type { CompanyBranding, PaymentRemittanceDisplayMode, UpiQrSourceType } from "@/types/branding.types";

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
  invoicePrefix,
  gstRate,
}: DocumentBrandingTabProps) {
  const { branding, updateBranding, resetBranding, processImageUpload } = useCompanyBranding();

  // Subtab navigation inside Branding
  const [activeSubTab, setActiveSubTab] = useState<"address" | "logo" | "banking" | "signatory" | "terms">("address");

  // Local draft state for Company Correspondence & Address
  const [companyName, setCompanyName] = useState(branding.companyName || companyNameProp || "Synergy Sales & Service");
  const [companyTagline, setCompanyTagline] = useState(branding.companyTagline || "Commercial Sales, Maintenance & Industrial Services");
  const [companyEmail, setCompanyEmail] = useState(branding.companyEmail || companyEmailProp || "billing@synergy.com");
  const [companyPhone, setCompanyPhone] = useState(branding.companyPhone || companyPhoneProp || "+91 90000 12345");
  const [addressLine1, setAddressLine1] = useState(branding.addressLine1 || "Plot #44, Hitec City Phase 2");
  const [addressLine2, setAddressLine2] = useState(branding.addressLine2 || "Madhapur, Hyderabad, Telangana - 500081");
  const [gstin, setGstin] = useState(branding.gstin || companyGstProp || "36AAAAA1111A1Z1");
  const [panNumber, setPanNumber] = useState(branding.panNumber || "AAAAA1111A");
  const [websiteUrl, setWebsiteUrl] = useState(branding.websiteUrl || "www.synergy.com");

  // Local draft state for Banking & Remittance
  const [showBankDetails, setShowBankDetails] = useState(branding.showBankDetailsOnInvoice ?? true);
  const [paymentDisplayMode, setPaymentDisplayMode] = useState<PaymentRemittanceDisplayMode>(
    branding.paymentDisplayMode || "both"
  );
  const [upiQrSourceType, setUpiQrSourceType] = useState<UpiQrSourceType>(
    branding.upiQrSourceType || "auto_generated"
  );
  const [customUpiQrUrl, setCustomUpiQrUrl] = useState(branding.customUpiQrUrl || "");
  const [upiId, setUpiId] = useState(branding.upiId || "synergybilling@hdfcbank");
  const [upiPayeeName, setUpiPayeeName] = useState(branding.upiPayeeName || companyName || "Synergy Sales & Service");
  const [bankName, setBankName] = useState(branding.bankName || "HDFC Bank Ltd.");
  const [accountNumber, setAccountNumber] = useState(branding.accountNumber || "50200089123456");
  const [ifscCode, setIfscCode] = useState(branding.ifscCode || "HDFC0000456");
  const [branchName, setBranchName] = useState(branding.branchName || "Hitec City Cyber Towers, Hyderabad");
  const [accountType, setAccountType] = useState<"Current" | "Savings">(branding.accountType || "Current");

  // Local draft states for Signatures & Seal
  const [signatoryName, setSignatoryName] = useState(branding.signatoryName || "Synergy Sales Authority");
  const [signatoryDesignation, setSignatoryDesignation] = useState(branding.signatoryDesignation || "Authorized Signatory");

  // Local draft state for Terms & Legal
  const [invoiceNotes, setInvoiceNotes] = useState(
    branding.invoiceNotes || "This is a computer-generated tax invoice verified by authorized signatory. Receipt valid subject to payment realization."
  );
  const [jurisdiction, setJurisdiction] = useState(branding.jurisdiction || "Subject to Hyderabad Jurisdiction");
  const [invoiceCopyType, setInvoiceCopyType] = useState(branding.invoiceCopyType || "Original for Recipient");

  // Sync draft states whenever branding changes externally
  useEffect(() => {
    if (branding.companyName) setCompanyName(branding.companyName);
    if (branding.companyTagline !== undefined) setCompanyTagline(branding.companyTagline);
    if (branding.companyEmail) setCompanyEmail(branding.companyEmail);
    if (branding.companyPhone) setCompanyPhone(branding.companyPhone);
    if (branding.addressLine1) setAddressLine1(branding.addressLine1);
    if (branding.addressLine2) setAddressLine2(branding.addressLine2);
    if (branding.gstin) setGstin(branding.gstin);
    if (branding.panNumber !== undefined) setPanNumber(branding.panNumber);
    if (branding.websiteUrl !== undefined) setWebsiteUrl(branding.websiteUrl);
    if (branding.showBankDetailsOnInvoice !== undefined) setShowBankDetails(branding.showBankDetailsOnInvoice);
    if (branding.paymentDisplayMode) setPaymentDisplayMode(branding.paymentDisplayMode);
    if (branding.upiQrSourceType) setUpiQrSourceType(branding.upiQrSourceType);
    if (branding.customUpiQrUrl !== undefined) setCustomUpiQrUrl(branding.customUpiQrUrl);
    if (branding.upiId) setUpiId(branding.upiId);
    if (branding.upiPayeeName) setUpiPayeeName(branding.upiPayeeName);
    if (branding.bankName) setBankName(branding.bankName);
    if (branding.accountNumber) setAccountNumber(branding.accountNumber);
    if (branding.ifscCode) setIfscCode(branding.ifscCode);
    if (branding.branchName) setBranchName(branding.branchName);
    if (branding.accountType) setAccountType(branding.accountType);
    if (branding.signatoryName) setSignatoryName(branding.signatoryName);
    if (branding.signatoryDesignation) setSignatoryDesignation(branding.signatoryDesignation);
    if (branding.invoiceNotes !== undefined) setInvoiceNotes(branding.invoiceNotes);
    if (branding.jurisdiction !== undefined) setJurisdiction(branding.jurisdiction);
    if (branding.invoiceCopyType !== undefined) setInvoiceCopyType(branding.invoiceCopyType);
  }, [branding]);

  // Preview options
  const [previewDocType, setPreviewDocType] = useState<"invoice" | "quotation">("invoice");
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
  const handleSaveAll = () => {
    updateBranding({
      companyName: companyName.trim() || "Synergy Sales & Service",
      companyTagline: companyTagline.trim(),
      companyEmail: companyEmail.trim() || "billing@synergy.com",
      companyPhone: companyPhone.trim() || "+91 90000 12345",
      addressLine1: addressLine1.trim() || "Plot #44, Hitec City Phase 2",
      addressLine2: addressLine2.trim() || "Madhapur, Hyderabad, Telangana - 500081",
      gstin: gstin.trim() || "36AAAAA1111A1Z1",
      panNumber: panNumber.trim(),
      websiteUrl: websiteUrl.trim(),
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
      signatoryName: signatoryName.trim() || "Synergy Sales Authority",
      signatoryDesignation: signatoryDesignation.trim() || "Authorized Signatory",
      invoiceNotes: invoiceNotes.trim(),
      jurisdiction: jurisdiction.trim(),
      invoiceCopyType: invoiceCopyType.trim(),
    });
    toast.success("Invoice branding & payment customization saved successfully!");
  };

  const handlePresetLogo = () => {
    updateBranding({ logoUrl: DEFAULT_LOGO_SVG, showLogoOnInvoice: true });
    toast.info("Restored default vector logo preset");
  };

  const handlePresetSignature = () => {
    updateBranding({
      signatureUrl: DEFAULT_SIGNATURE_SVG,
      stampUrl: DEFAULT_STAMP_SVG,
      showSignatureOnInvoice: true,
      showStampOnInvoice: true,
    });
    toast.info("Restored default digital signature & seal preset");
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
    jurisdiction,
    invoiceCopyType,
  };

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
          <Button
            variant="outline"
            size="sm"
            onClick={resetBranding}
            className="text-xs h-8 gap-1.5 cursor-pointer text-muted-foreground hover:text-foreground"
            title="Reset to default logo and signature"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </Button>
          <Button
            size="sm"
            onClick={handleSaveAll}
            className="text-xs h-8 font-bold gap-1.5 shadow-sm"
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </Button>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Form Customization Tabs */}
        <div className="lg:col-span-7 space-y-4">
          <Tabs value={activeSubTab} onValueChange={(val) => setActiveSubTab(val as any)} className="w-full">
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
                        placeholder="e.g. AAAAA1111A"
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
                        placeholder="e.g. www.synergy.com"
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button size="sm" onClick={handleSaveAll} className="text-xs font-bold gap-1.5">
                      <Check className="h-3.5 w-3.5" /> Save Address & Contact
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

                      <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handlePresetLogo}
                          className="text-[11px] h-7 px-2 cursor-pointer text-muted-foreground hover:text-primary"
                        >
                          Use Sample Logo
                        </Button>
                        {branding.logoUrl && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => updateBranding({ logoUrl: undefined })}
                            className="text-[11px] h-7 px-2 text-destructive hover:bg-destructive/10 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3 mr-1" /> Remove
                          </Button>
                        )}
                      </div>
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
                            {paymentDisplayMode === "upi_qr_only" && "✓"}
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
                            {paymentDisplayMode === "both" && "✓"}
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
                            {paymentDisplayMode === "bank_only" && "✓"}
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
                            placeholder="e.g. synergybilling@hdfcbank or 9876543210@paytm"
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
                            placeholder="e.g. Synergy Sales and Service"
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
                              {upiQrSourceType === "auto_generated" && "✓"}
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
                              {upiQrSourceType === "custom_upload" && "✓"}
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
                            placeholder="e.g. HDFC Bank Ltd. / State Bank of India"
                            className="h-9 text-xs"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="bank-acc" className="text-xs font-semibold">Current Account Number</Label>
                          <Input
                            id="bank-acc"
                            value={accountNumber}
                            onChange={(e) => setAccountNumber(e.target.value)}
                            placeholder="e.g. 50200089123456"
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
                            placeholder="e.g. HDFC0000456"
                            className="h-9 text-xs font-mono font-bold"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="bank-branch" className="text-xs font-semibold">Branch Name</Label>
                          <Input
                            id="bank-branch"
                            value={branchName}
                            onChange={(e) => setBranchName(e.target.value)}
                            placeholder="e.g. Hitec City Cyber Towers"
                            className="h-9 text-xs"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="bank-type" className="text-xs font-semibold">Account Type</Label>
                          <Input
                            id="bank-type"
                            value={accountType}
                            onChange={(e) => setAccountType(e.target.value as any)}
                            placeholder="Current Account"
                            className="h-9 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="pt-2 flex justify-end">
                    <Button size="sm" onClick={handleSaveAll} className="text-xs font-bold gap-1.5">
                      <Check className="h-3.5 w-3.5" /> Save Remittance Settings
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

                  <div className="flex items-center justify-between pt-2 border-t text-xs">
                    <span className="text-[11px] text-muted-foreground">Need standard vector presets for quick testing?</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handlePresetSignature}
                      className="text-[11px] h-7 px-2.5 cursor-pointer font-medium"
                    >
                      Load Sample Signature & Seal
                    </Button>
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
                    <Label htmlFor="inv-notes" className="text-xs font-semibold">
                      Invoice Footer Certification & Terms
                    </Label>
                    <Textarea
                      id="inv-notes"
                      rows={3}
                      value={invoiceNotes}
                      onChange={(e) => setInvoiceNotes(e.target.value)}
                      placeholder="e.g. This is a computer-generated tax invoice verified by authorized signatory. Interest @ 18% p.a. charged after 15 days."
                      className="text-xs resize-none"
                    />
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button size="sm" onClick={handleSaveAll} className="text-xs font-bold gap-1.5">
                      <Check className="h-3.5 w-3.5" /> Save Terms & Legal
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
                  <DialogContent className="max-w-3xl p-6 bg-card border-border">
                    <DialogHeader>
                      <DialogTitle className="text-base font-bold flex items-center gap-2">
                        <FileSpreadsheet className="h-4 w-4 text-primary" />
                        Full Scale Document Template Preview
                      </DialogTitle>
                      <DialogDescription className="text-xs">
                        Full representation of {previewDocType === "invoice" ? "Tax Invoice" : "Quotation Proposal"} with your active branding and remittance assets.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="mt-4 max-h-[75vh] overflow-y-auto rounded-lg border bg-slate-100 p-6 dark:bg-slate-950">
                      <InvoiceMiniSheet
                        branding={livePreviewBranding}
                        invoicePrefix={invoicePrefix}
                        gstRate={gstRate}
                        docType={previewDocType}
                        fullScale
                      />
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              {/* Document Type Toggle Tabs */}
              <div className="flex items-center gap-2 pt-2">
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
                <span className="text-[11px] text-muted-foreground ml-auto flex items-center gap-1 font-mono">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live
                </span>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div className="overflow-hidden bg-slate-100 dark:bg-slate-950 p-3 sm:p-4 rounded-b-xl">
                <div className="bg-white dark:bg-slate-900 rounded-lg shadow-md border border-slate-200 dark:border-slate-800 transition-all">
                  <InvoiceMiniSheet
                    branding={livePreviewBranding}
                    invoicePrefix={invoicePrefix}
                    gstRate={gstRate}
                    docType={previewDocType}
                    fullScale={false}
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

// -------------------------------------------------------------
// Interactive Mini Sheet rendering live documents
// -------------------------------------------------------------
interface InvoiceMiniSheetProps {
  branding: CompanyBranding;
  invoicePrefix: string;
  gstRate: string;
  docType: "invoice" | "quotation";
  fullScale?: boolean;
}

function InvoiceMiniSheet({
  branding,
  invoicePrefix,
  gstRate,
  docType,
  fullScale = false,
}: InvoiceMiniSheetProps) {
  const isInvoice = docType === "invoice";
  const docNumber = isInvoice ? `${invoicePrefix}2026-0891` : "QUO-2026-0412";

  return (
    <div className={cn("p-4 sm:p-5 text-slate-800 dark:text-slate-200 select-none", fullScale ? "p-8 text-sm space-y-6" : "space-y-4 text-xs")}>
      
      {/* 1. Header Row */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        {/* Left: Logo & Company Address */}
        <div className="space-y-1.5 max-w-[65%]">
          {branding.showLogoOnInvoice && branding.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt="Company Logo"
              style={{ maxHeight: fullScale ? `${branding.logoHeight * 1.2}px` : `${Math.min(branding.logoHeight, 38)}px` }}
              className="object-contain filter drop-shadow-xs"
            />
          ) : (
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-md bg-primary flex items-center justify-center text-primary-foreground font-black text-xs">
                {branding.companyName.charAt(0) || "S"}
              </div>
              <span className="font-extrabold text-sm tracking-tight text-slate-900 dark:text-white uppercase">
                {branding.companyName || "Service360 Enterprises"}
              </span>
            </div>
          )}

          {branding.companyTagline && (
            <p className="text-[10px] text-muted-foreground font-medium italic">
              {branding.companyTagline}
            </p>
          )}

          <div className={cn("text-[10px] text-slate-500 space-y-0.5 pt-0.5", fullScale && "text-xs")}>
            <p className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
              <MapPin className="h-2.5 w-2.5 text-primary shrink-0" />
              <span>{branding.addressLine1 || "Plot #44, Hitec City Phase 2"}</span>
            </p>
            {branding.addressLine2 && <p className="pl-3.5">{branding.addressLine2}</p>}
            <p className="flex items-center gap-1">
              <Mail className="h-2.5 w-2.5 text-muted-foreground" /> {branding.companyEmail || "billing@synergy.com"}
              <span className="mx-1 text-slate-300">|</span>
              <Phone className="h-2.5 w-2.5 text-muted-foreground" /> {branding.companyPhone || "+91 90000 12345"}
            </p>
            <p className="font-semibold text-slate-700 dark:text-slate-300 mt-1">
              GSTIN: {branding.gstin || "36AAAAA1111A1Z1"}
              {branding.panNumber && <span className="ml-2 font-normal text-slate-400">| PAN: {branding.panNumber}</span>}
            </p>
          </div>
        </div>

        {/* Right: Document Tag & Details */}
        <div className="text-right space-y-1">
          <Badge
            variant="outline"
            className={cn(
              "text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded",
              isInvoice
                ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-400"
                : "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950 dark:text-blue-400"
            )}
          >
            {isInvoice ? (branding.invoiceCopyType || "TAX INVOICE") : "COMMERCIAL QUOTATION"}
          </Badge>
          <div className={cn("font-mono font-bold text-slate-900 dark:text-white pt-0.5", fullScale ? "text-xl" : "text-sm")}>
            {docNumber}
          </div>
          <div className={cn("text-[10px] text-slate-500", fullScale && "text-xs")}>
            <p><span className="font-semibold text-slate-600 dark:text-slate-400">Date:</span> {new Date().toLocaleDateString("en-IN")}</p>
            <p><span className="font-semibold text-slate-600 dark:text-slate-400">State:</span> Telangana (36)</p>
          </div>
        </div>
      </div>

      {/* 2. Customer Billed To */}
      <div className="grid grid-cols-2 gap-4 text-[11px] bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-md border border-slate-200/70 dark:border-slate-800">
        <div>
          <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider block">Billed To (Client)</span>
          <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs mt-0.5">Apollo Diagnostics Centre</span>
          <span className="text-[10px] text-slate-500 block">Indiranagar 100ft Road, Bengaluru</span>
        </div>
        <div className="text-right">
          <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider block">Payment Terms</span>
          <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs mt-0.5">Immediate Clearance</span>
          <span className="text-[10px] text-slate-500 block">GST Rate: {gstRate}%</span>
        </div>
      </div>

      {/* 3. Sample Line Items Table */}
      <div className="overflow-x-auto rounded border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-[10px] border-collapse">
          <thead>
            <tr className="bg-slate-100/80 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <th className="p-1.5 w-7 text-center">#</th>
              <th className="p-1.5">Description</th>
              <th className="p-1.5 text-center w-12">Qty</th>
              <th className="p-1.5 text-right w-20">Amount (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            <tr>
              <td className="p-1.5 text-center text-slate-400">1</td>
              <td className="p-1.5 font-medium">Commercial RO 250 LPH Plant (SS-304)</td>
              <td className="p-1.5 text-center">1</td>
              <td className="p-1.5 text-right font-semibold">45,000</td>
            </tr>
            <tr>
              <td className="p-1.5 text-center text-slate-400">2</td>
              <td className="p-1.5 font-medium">High Pressure Booster Pump 1.5 HP</td>
              <td className="p-1.5 text-center">1</td>
              <td className="p-1.5 text-right font-semibold">12,500</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 4. Remittance & Calculations Row */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-1">
        {/* Left: Remittance Box (Based on paymentDisplayMode) */}
        {branding.showBankDetailsOnInvoice ? (
          <div className="flex-1 w-full max-w-sm">
            {branding.paymentDisplayMode === "upi_qr_only" ? (
              // Mode 1: Only UPI QR Code & ID
              <UpiPaymentQrBox
                upiId={branding.upiId || "synergybilling@hdfcbank"}
                payeeName={branding.upiPayeeName || branding.companyName}
                customQrUrl={branding.customUpiQrUrl}
                sourceType={branding.upiQrSourceType}
                size={fullScale ? 90 : 72}
                variant="compact"
              />
            ) : branding.paymentDisplayMode === "both" ? (
              // Mode 2: Both Bank Details & UPI QR Code side-by-side
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 text-[9px] space-y-2">
                <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 uppercase tracking-wider text-[8.5px]">
                  <CreditCard className="h-2.5 w-2.5 text-primary" /> Remittance & Scan to Pay:
                </span>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                  <div className="md:col-span-7 grid grid-cols-2 gap-x-2 gap-y-0.5 text-slate-500">
                    <p><span className="font-semibold text-slate-600 dark:text-slate-400">Bank:</span> {branding.bankName}</p>
                    <p><span className="font-semibold text-slate-600 dark:text-slate-400">A/C:</span> {branding.accountNumber}</p>
                    <p><span className="font-semibold text-slate-600 dark:text-slate-400">IFSC:</span> {branding.ifscCode}</p>
                    <p><span className="font-semibold text-slate-600 dark:text-slate-400">Branch:</span> {branding.branchName || "Main"}</p>
                  </div>
                  <div className="md:col-span-5 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-700 pt-1 md:pt-0 md:pl-2 flex items-center justify-center">
                    <UpiPaymentQrBox
                      upiId={branding.upiId || "synergybilling@hdfcbank"}
                      payeeName={branding.upiPayeeName || branding.companyName}
                      customQrUrl={branding.customUpiQrUrl}
                      sourceType={branding.upiQrSourceType}
                      size={fullScale ? 75 : 60}
                      variant="inline"
                    />
                  </div>
                </div>
              </div>
            ) : (
              // Mode 3: Bank Account Only
              <div className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 text-[9px] space-y-1">
                <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 uppercase tracking-wider text-[8.5px]">
                  <CreditCard className="h-2.5 w-2.5 text-primary" /> Bank Wire Details:
                </span>
                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-slate-500">
                  <p><span className="font-semibold text-slate-600 dark:text-slate-400">Bank:</span> {branding.bankName}</p>
                  <p><span className="font-semibold text-slate-600 dark:text-slate-400">A/C:</span> {branding.accountNumber}</p>
                  <p><span className="font-semibold text-slate-600 dark:text-slate-400">IFSC:</span> {branding.ifscCode}</p>
                  <p><span className="font-semibold text-slate-600 dark:text-slate-400">Type:</span> {branding.accountType || "Current"}</p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="max-w-[220px] text-[9px] text-slate-500 leading-tight">
            <span className="font-bold text-slate-600 dark:text-slate-400 block mb-0.5">Terms:</span>
            {branding.invoiceNotes || "Standard commercial warranty terms apply."}
          </div>
        )}

        {/* Right: Calculations */}
        <div className="w-36 sm:w-40 text-right space-y-1 text-[10px] ml-auto shrink-0">
          <div className="flex justify-between text-slate-500">
            <span>Taxable Amount</span>
            <span>₹ 57,500</span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>GST ({gstRate}%)</span>
            <span>₹ {Math.round(57500 * (Number(gstRate) / 100)).toLocaleString("en-IN")}</span>
          </div>
          <div className="flex justify-between font-extrabold text-slate-900 dark:text-white pt-1 border-t text-xs">
            <span>Grand Total</span>
            <span className="text-primary">₹ {Math.round(57500 * (1 + Number(gstRate) / 100)).toLocaleString("en-IN")}</span>
          </div>
        </div>
      </div>

      {/* Jurisdiction clause */}
      {branding.jurisdiction && (
        <p className="text-[8.5px] text-slate-400 italic">
          * {branding.jurisdiction}
        </p>
      )}

      {/* 5. Footer Signatures Row */}
      <div className="pt-6 border-t border-slate-200 dark:border-slate-800 mt-4 flex items-end justify-between">
        {/* Customer Acknowledgement */}
        <div className="text-left space-y-1">
          <div className="h-6 w-28 border-b border-dashed border-slate-300 dark:border-slate-700" />
          <p className="text-[10px] font-bold text-slate-700 dark:text-slate-300">Customer Signature</p>
          <p className="text-[8px] text-slate-400">Accepted terms & receipt of goods</p>
        </div>

        {/* Authorized Signatory Block */}
        <div className="text-right flex flex-col items-end space-y-1">
          <div className="flex items-center gap-2 justify-end min-h-[44px]">
            {/* Optional Official Stamp */}
            {branding.showStampOnInvoice && branding.stampUrl && (
              <img
                src={branding.stampUrl}
                alt="Official Seal"
                className="h-10 w-10 object-contain opacity-85 rotate-[-6deg] drop-shadow-xs"
              />
            )}

            {/* Authorized Signature Image */}
            {branding.showSignatureOnInvoice && branding.signatureUrl ? (
              <img
                src={branding.signatureUrl}
                alt="Authorized Signature"
                className="h-9 max-w-[130px] object-contain filter contrast-125"
              />
            ) : (
              <div className="h-6 w-32 border-b border-dashed border-slate-300 dark:border-slate-700" />
            )}
          </div>

          <div className="border-t border-slate-300 dark:border-slate-700 w-36 pt-1">
            <p className="text-[10px] font-bold text-slate-800 dark:text-slate-200 truncate">
              {branding.signatoryName || "Synergy Sales Authority"}
            </p>
            <p className="text-[8px] text-slate-500 uppercase tracking-wider font-semibold">
              {branding.signatoryDesignation || "Authorized Signatory"}
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}
