import React, { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import {
  Sparkles,
  ExternalLink,
  Copy,
  RotateCcw,
  Check,
  Plus,
  Trash2,
  Search,
  Eye,
  Sliders,
  ShoppingBag,
  User,
  MapPin,
  Mail,
  FileText,
  Lock,
  CheckCircle2,
  Smartphone,
  Monitor,
  Tag,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  LEAD_FORM_STORAGE_KEY,
  DEFAULT_LEAD_FORM_CONFIG,
  loadLeadFormMasterConfig,
  type LeadFormMasterConfig,
  type LeadFormProductItem,
  type LeadFormManualProduct,
  type LeadFormFieldSettings,
} from "@/types/lead.types";

interface YesNoToggleCardProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (val: boolean) => void;
  disabled?: boolean;
  fixedBadgeText?: string;
  secondaryControl?: React.ReactNode;
}

function YesNoToggleCard({
  icon: Icon,
  title,
  description,
  checked,
  onCheckedChange,
  disabled = false,
  fixedBadgeText,
  secondaryControl,
}: YesNoToggleCardProps) {
  return (
    <div
      className={cn(
        "relative rounded-xl border p-4 transition-all duration-150 flex flex-col justify-between gap-3 shadow-xs bg-card",
        checked ? "border-primary/40 bg-primary/[0.02]" : "border-border/80 bg-muted/10 opacity-80",
        disabled && "opacity-90 bg-muted/20"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "h-9 w-9 rounded-lg flex items-center justify-center shrink-0 transition-colors mt-0.5",
              checked ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
            )}
          >
            <Icon className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-foreground">{title}</h4>
              {fixedBadgeText && (
                <Badge variant="outline" className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border-emerald-200">
                  <Lock className="h-2.5 w-2.5 mr-1 inline" />
                  {fixedBadgeText}
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">{description}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge
            variant={checked ? "default" : "secondary"}
            className={cn(
              "text-[10px] font-black tracking-wider uppercase px-2 py-0.5 select-none",
              checked ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
            )}
          >
            {checked ? "YES" : "NO"}
          </Badge>
          <Switch
            checked={checked}
            onCheckedChange={onCheckedChange}
            disabled={disabled}
            className="cursor-pointer"
          />
        </div>
      </div>

      {secondaryControl && <div className="pt-2.5 border-t border-border/50">{secondaryControl}</div>}
    </div>
  );
}

export function LeadFormMasterPanel() {
  const [config, setConfig] = useState<LeadFormMasterConfig>(loadLeadFormMasterConfig);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [activeTab, setActiveTab] = useState("products");
  const [productSubTab, setProductSubTab] = useState<"catalog" | "manual">("catalog");
  const [searchCatalog, setSearchCatalog] = useState("");
  const [filterCatalogStatus, setFilterCatalogStatus] = useState<"all" | "enabled" | "disabled">("all");

  // Manual Product Dialog state
  const [manualDialogOpen, setManualDialogOpen] = useState(false);
  const [editingManualProduct, setEditingManualProduct] = useState<LeadFormManualProduct | null>(null);
  const [manualName, setManualName] = useState("");
  const [manualMrp, setManualMrp] = useState("");
  const [manualDescription, setManualDescription] = useState("");
  const [manualBadge, setManualBadge] = useState("");

  // Live Preview Device mode
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");

  // Sync external changes if any
  useEffect(() => {
    const handleStorage = () => {
      setConfig(loadLeadFormMasterConfig());
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const saveConfig = (newConfig: LeadFormMasterConfig) => {
    const toSave: LeadFormMasterConfig = {
      ...newConfig,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(LEAD_FORM_STORAGE_KEY, JSON.stringify(toSave));
      window.dispatchEvent(new Event("storage"));
      setConfig(toSave);
      setHasUnsavedChanges(false);
      toast.success("Lead Form Master settings saved successfully!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to save settings to storage.");
    }
  };

  const updateConfig = (updater: (prev: LeadFormMasterConfig) => LeadFormMasterConfig) => {
    setConfig((prev) => {
      const updated = updater(prev);
      setHasUnsavedChanges(true);
      return updated;
    });
  };

  const handleCopyPublicLink = () => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/leads/public-form`;
    navigator.clipboard.writeText(url).then(() => {
      toast.success("Public Lead Form URL copied to clipboard!");
    });
  };

  const handleResetDefaults = () => {
    saveConfig(DEFAULT_LEAD_FORM_CONFIG);
    toast.info("Restored default lead form settings.");
  };

  // Products manipulation
  const handleToggleAllProducts = (allVisible: boolean) => {
    updateConfig((prev) => ({
      ...prev,
      allProductsVisible: allVisible,
      productSelectionMode: allVisible ? "all" : "selected",
    }));
  };

  const handleToggleCatalogItem = (id: string, enabled: boolean) => {
    updateConfig((prev) => ({
      ...prev,
      catalogProducts: prev.catalogProducts.map((p) =>
        p.id === id ? { ...p, enabled } : p
      ),
    }));
  };

  const handleEnableAllCatalog = () => {
    updateConfig((prev) => ({
      ...prev,
      catalogProducts: prev.catalogProducts.map((p) => ({ ...p, enabled: true })),
    }));
    toast.success("All catalog models set to visible.");
  };

  const handleDisableAllCatalog = () => {
    updateConfig((prev) => ({
      ...prev,
      catalogProducts: prev.catalogProducts.map((p) => ({ ...p, enabled: false })),
    }));
    toast.info("All catalog models hidden.");
  };

  // Manual Products handlers
  const handleOpenAddManual = () => {
    setEditingManualProduct(null);
    setManualName("");
    setManualMrp("");
    setManualDescription("");
    setManualBadge("");
    setManualDialogOpen(true);
  };

  const handleSaveManualProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim()) {
      toast.error("Please enter product name");
      return;
    }
    const priceNum = manualMrp.trim() ? Number(manualMrp) || undefined : undefined;

    if (editingManualProduct) {
      updateConfig((prev) => ({
        ...prev,
        manualProducts: prev.manualProducts.map((mp) =>
          mp.id === editingManualProduct.id
            ? {
                ...mp,
                name: manualName.trim(),
                mrp: priceNum,
                description: manualDescription.trim() || undefined,
                badge: manualBadge.trim() || undefined,
              }
            : mp
        ),
      }));
      toast.success(`Custom product "${manualName.trim()}" updated.`);
    } else {
      const newManual: LeadFormManualProduct = {
        id: `custom-prod-${Date.now()}`,
        name: manualName.trim(),
        mrp: priceNum,
        description: manualDescription.trim() || undefined,
        badge: manualBadge.trim() || undefined,
        enabled: true,
      };
      updateConfig((prev) => ({
        ...prev,
        allowManualProducts: true,
        manualProducts: [newManual, ...prev.manualProducts],
      }));
      toast.success(`Custom product "${manualName.trim()}" added.`);
    }
    setManualDialogOpen(false);
  };

  const handleDeleteManualProduct = (id: string, name: string) => {
    updateConfig((prev) => ({
      ...prev,
      manualProducts: prev.manualProducts.filter((mp) => mp.id !== id),
    }));
    toast.info(`Custom product "${name}" removed.`);
  };

  const handleToggleManualProduct = (id: string, enabled: boolean) => {
    updateConfig((prev) => ({
      ...prev,
      manualProducts: prev.manualProducts.map((mp) =>
        mp.id === id ? { ...mp, enabled } : mp
      ),
    }));
  };

  // Field settings updater
  const updateFieldSetting = <K extends keyof LeadFormFieldSettings>(
    key: K,
    val: LeadFormFieldSettings[K]
  ) => {
    updateConfig((prev) => ({
      ...prev,
      fields: {
        ...prev.fields,
        [key]: val,
      },
    }));
  };

  // Computed metrics
  const enabledCatalogCount = config.catalogProducts.filter((p) => p.enabled).length;
  const enabledManualCount = config.manualProducts.filter((p) => p.enabled).length;

  const filteredCatalog = useMemo(() => {
    return config.catalogProducts.filter((p) => {
      if (searchCatalog.trim()) {
        const q = searchCatalog.toLowerCase();
        const matches =
          p.name.toLowerCase().includes(q) ||
          p.badge.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (filterCatalogStatus === "enabled") return p.enabled;
      if (filterCatalogStatus === "disabled") return !p.enabled;
      return true;
    });
  }, [config.catalogProducts, searchCatalog, filterCatalogStatus]);

  return (
    <div className="space-y-5">
      {/* Top Banner & Control Deck */}
      <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <Sparkles className="h-4 w-4" />
              </div>
              <h2 className="text-lg font-bold text-foreground tracking-tight">
                Public Lead Form Master
              </h2>
              <Badge variant="outline" className="ml-1 text-[11px] font-bold border-primary/30 text-primary">
                Fully Customisable
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
              Design the exact quote request experience for customers visiting{" "}
              <code className="bg-muted px-1.5 py-0.5 rounded text-foreground font-mono text-[11px]">
                /leads/public-form
              </code>
              . Easily toggle all vs selected products, add custom manual models, and turn individual fields or pricing controls ON/OFF.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Allow Inquiries (Work) Compact Box */}
            <div
              className={cn(
                "flex items-center gap-3 px-3.5 py-2 rounded-xl border transition-all shadow-xs select-none bg-card",
                config.isPublicFormActive
                  ? "border-emerald-500/40 bg-emerald-500/[0.04]"
                  : "border-rose-500/40 bg-rose-500/[0.04]"
              )}
            >
              <div className="leading-tight">
                <div className="text-xs font-bold text-foreground">
                  Allow Inquiries (Work)
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5">
                  {config.isPublicFormActive ? "Public access enabled" : "Public access disabled"}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge
                  variant={config.isPublicFormActive ? "default" : "secondary"}
                  className={cn(
                    "text-[10px] font-black tracking-wider uppercase px-2 py-0.5 select-none",
                    config.isPublicFormActive
                      ? "bg-emerald-600 text-white hover:bg-emerald-600"
                      : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  )}
                >
                  {config.isPublicFormActive ? "YES" : "NO"}
                </Badge>
                <Switch
                  checked={config.isPublicFormActive}
                  onCheckedChange={(checked) => {
                    updateConfig((prev) => ({ ...prev, isPublicFormActive: checked }));
                    if (checked) {
                      toast.success("Public Lead Form URL is now ACTIVE (Working)");
                    } else {
                      toast.warning("Public Lead Form URL is now DISABLED (Not Working)");
                    }
                  }}
                  className="cursor-pointer"
                />
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyPublicLink}
              className="gap-1.5 font-bold text-xs h-9 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy Link</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              asChild
              className="gap-1.5 font-bold text-xs h-9 cursor-pointer"
            >
              <a href="/leads/public-form" target="_blank" rel="noreferrer">
                <ExternalLink className="h-3.5 w-3.5 text-primary" />
                <span>Open Form</span>
              </a>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleResetDefaults}
              className="gap-1.5 font-bold text-xs h-9 cursor-pointer"
              title="Reset all toggles and products to standard defaults"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </Button>

            <Button
              size="sm"
              onClick={() => saveConfig(config)}
              className={cn(
                "gap-1.5 font-bold text-xs h-9 cursor-pointer transition-all shadow-xs",
                hasUnsavedChanges
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white animate-pulse"
                  : "bg-primary text-primary-foreground"
              )}
            >
              <Check className="h-3.5 w-3.5" />
              <span>{hasUnsavedChanges ? "Save Changes *" : "Save Settings"}</span>
            </Button>
          </div>
        </div>

        {/* Status Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-border/60">
          <div className="rounded-xl border bg-muted/20 p-3">
            <span className="text-[11px] text-muted-foreground font-medium block">Public URL Access</span>
            <span
              className={cn(
                "text-xs font-black mt-0.5 block",
                config.isPublicFormActive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
              )}
            >
              {config.isPublicFormActive ? "Online (Working)" : "Offline (Not Working)"}
            </span>
          </div>

          <div className="rounded-xl border bg-muted/20 p-3">
            <span className="text-[11px] text-muted-foreground font-medium block">Product Policy</span>
            <span className="text-xs font-black text-foreground mt-0.5 block">
              {config.allProductsVisible ? "All Products Visible" : "Selected Only"}
            </span>
          </div>

          <div className="rounded-xl border bg-muted/20 p-3">
            <span className="text-[11px] text-muted-foreground font-medium block">Catalog Models</span>
            <span className="text-xs font-black text-foreground mt-0.5 block">
              {config.allProductsVisible
                ? `${config.catalogProducts.length} (All Active)`
                : `${enabledCatalogCount} of ${config.catalogProducts.length} Enabled`}
            </span>
          </div>

          <div className="rounded-xl border bg-muted/20 p-3">
            <span className="text-[11px] text-muted-foreground font-medium block">Manual Products</span>
            <span className="text-xs font-black text-foreground mt-0.5 block">
              {config.manualProducts.length > 0
                ? `${enabledManualCount} Active (${config.manualProducts.length} Total)`
                : "None Added"}
            </span>
          </div>

          <div className="rounded-xl border bg-muted/20 p-3">
            <span className="text-[11px] text-muted-foreground font-medium block">Optional Fields</span>
            <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 mt-0.5 block">
              {[
                config.fields.showAddress ? "Address" : null,
                config.fields.showEmail ? "Email" : null,
                config.fields.showNotes ? "Notes" : null,
              ]
                .filter(Boolean)
                .join(", ") || "Only Name & Phone"}
            </span>
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-4 w-full h-11 p-1 bg-muted/50 border rounded-xl">
          <TabsTrigger value="products" className="text-xs font-bold gap-1.5">
            <ShoppingBag className="h-4 w-4" />
            <span>1. Product Visibility</span>
          </TabsTrigger>
          <TabsTrigger value="fields" className="text-xs font-bold gap-1.5">
            <User className="h-4 w-4" />
            <span>2. Form Fields</span>
          </TabsTrigger>
          <TabsTrigger value="rowElements" className="text-xs font-bold gap-1.5">
            <Sliders className="h-4 w-4" />
            <span>3. Product Row Elements</span>
          </TabsTrigger>
          <TabsTrigger value="preview" className="text-xs font-bold gap-1.5">
            <Eye className="h-4 w-4 text-primary" />
            <span>4. Live Form Preview</span>
          </TabsTrigger>
        </TabsList>

        {/* ---------------- TAB 1: PRODUCT VISIBILITY ---------------- */}
        <TabsContent value="products" className="space-y-4">
          {/* Section Heading Customization Card */}
          <div className="bg-card border rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <ShoppingBag className="h-4 w-4 text-primary" />
                <span>Product Section Heading / Title</span>
              </label>
              <p className="text-[11px] text-muted-foreground">
                Customize the heading displayed above the product dropdown on the public form (e.g. &ldquo;Select Product&rdquo;, &ldquo;Purifier Model Selection&rdquo;, &ldquo;Select Property&rdquo;).
              </p>
            </div>
            <div className="w-full md:w-80 shrink-0">
              <Input
                value={config.productSectionTitle ?? "Purifier Model Selection"}
                onChange={(e) => updateConfig((prev) => ({ ...prev, productSectionTitle: e.target.value }))}
                placeholder="e.g. Select Product / Purifier Model Selection"
                className="h-9 text-xs font-medium bg-background"
              />
            </div>
          </div>
          {/* Secondary Sub-Tabs Navigation (Clean Underline Style for visual hierarchy) */}
          <div className="flex flex-wrap items-center justify-between border-b border-border/80 px-1 pt-1 pb-0 mb-4 gap-3">
            <nav className="flex items-center gap-6 -mb-px" aria-label="Product Visibility Tabs">
              <button
                type="button"
                onClick={() => setProductSubTab("catalog")}
                className={cn(
                  "group flex items-center gap-2 pb-2.5 pt-1 text-xs font-semibold border-b-2 transition-all cursor-pointer select-none",
                  productSubTab === "catalog"
                    ? "border-primary text-foreground font-bold"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-border/60"
                )}
              >
                <ShoppingBag
                  className={cn(
                    "h-3.5 w-3.5 transition-colors",
                    productSubTab === "catalog" ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                  )}
                />
                <span>Catalog Product Visibility List</span>
                <span
                  className={cn(
                    "ml-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors",
                    productSubTab === "catalog"
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground group-hover:bg-muted/80"
                  )}
                >
                  {config.catalogProducts.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setProductSubTab("manual")}
                className={cn(
                  "group flex items-center gap-2 pb-2.5 pt-1 text-xs font-semibold border-b-2 transition-all cursor-pointer select-none",
                  productSubTab === "manual"
                    ? "border-primary text-foreground font-bold"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-border/60"
                )}
              >
                <Tag
                  className={cn(
                    "h-3.5 w-3.5 transition-colors",
                    productSubTab === "manual" ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                  )}
                />
                <span>Custom / Manual Products</span>
                <span
                  className={cn(
                    "ml-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors",
                    productSubTab === "manual"
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground group-hover:bg-muted/80"
                  )}
                >
                  {config.manualProducts.length}
                </span>
              </button>
            </nav>
          </div>

          {/* Sub Tab 1: Catalog Products Selector Table */}
          {productSubTab === "catalog" && (
            <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-primary" />
                  Catalog Products Visibility List
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {config.allProductsVisible
                    ? "All models visible. Turn off to show selected only."
                    : `Showing ${enabledCatalogCount} of ${config.catalogProducts.length} selected models.`}
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleEnableAllCatalog}
                  className="h-8 text-xs font-semibold cursor-pointer"
                >
                  Enable All
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDisableAllCatalog}
                  className="h-8 text-xs font-semibold cursor-pointer"
                >
                  Disable All
                </Button>

                {/* Show All Products Toggle Box */}
                <div
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-1 rounded-xl border transition-all shadow-2xs select-none bg-card",
                    config.allProductsVisible
                      ? "border-emerald-500/40 bg-emerald-500/[0.04]"
                      : "border-border/80 bg-muted/20"
                  )}
                >
                  <span className="text-xs font-bold text-foreground">
                    Show All Products:
                  </span>
                  <Badge
                    variant={config.allProductsVisible ? "default" : "secondary"}
                    className={cn(
                      "text-[10px] font-black tracking-wider uppercase px-2 py-0.5 select-none",
                      config.allProductsVisible
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    )}
                  >
                    {config.allProductsVisible ? "YES (ALL)" : "NO (SELECTED)"}
                  </Badge>
                  <Switch
                    checked={config.allProductsVisible}
                    onCheckedChange={handleToggleAllProducts}
                    className="cursor-pointer scale-90"
                  />
                </div>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search catalog models by name or badge..."
                  value={searchCatalog}
                  onChange={(e) => setSearchCatalog(e.target.value)}
                  className="h-8.5 pl-8 text-xs bg-background"
                />
              </div>

              <div className="flex items-center gap-1.5">
                {[
                  { label: `All (${config.catalogProducts.length})`, value: "all" as const },
                  { label: `Enabled (${enabledCatalogCount})`, value: "enabled" as const },
                  { label: `Disabled (${config.catalogProducts.length - enabledCatalogCount})`, value: "disabled" as const },
                ].map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setFilterCatalogStatus(f.value)}
                    className={cn(
                      "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer border",
                      filterCatalogStatus === f.value
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted/40 text-muted-foreground hover:bg-muted border-border"
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Table */}
            <div className="rounded-xl border overflow-hidden">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-muted/50 border-b text-left text-muted-foreground font-bold">
                    <th className="p-3 w-36">Visible on Form?</th>
                    <th className="p-3">Model Details</th>
                    <th className="p-3 hidden sm:table-cell">Specifications</th>
                    <th className="p-3">Catalog MRP</th>
                    <th className="p-3">Badge</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredCatalog.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-muted-foreground italic">
                        No models found matching search criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredCatalog.map((p) => {
                      const isLive = config.allProductsVisible || p.enabled;
                      return (
                        <tr
                          key={p.id}
                          className={cn(
                            "hover:bg-muted/30 transition-colors",
                            !p.enabled && !config.allProductsVisible && "opacity-60 bg-muted/10"
                          )}
                        >
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={p.enabled}
                                onCheckedChange={(checked) => handleToggleCatalogItem(p.id, checked)}
                                className="cursor-pointer"
                              />
                              <Badge
                                variant={p.enabled ? "default" : "secondary"}
                                className={cn(
                                  "text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5",
                                  p.enabled ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600"
                                )}
                              >
                                {p.enabled ? "YES" : "NO"}
                              </Badge>
                            </div>
                          </td>

                          <td className="p-3">
                            <div className="flex items-center gap-3">
                              <div className="h-9 w-9 rounded-lg overflow-hidden border bg-background shrink-0 shadow-2xs">
                                <img
                                  src={p.images[0] || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=200"}
                                  alt={p.name}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div className="space-y-0.5">
                                <div className="font-bold text-foreground text-xs flex items-center gap-1.5">
                                  <span>{p.name}</span>
                                  {isLive && (
                                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-600 font-semibold border border-emerald-500/20">
                                      Live
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-muted-foreground line-clamp-1 max-w-xs">
                                  {p.description}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="p-3 hidden sm:table-cell">
                            <div className="text-[11px] text-muted-foreground space-y-0.5">
                              {p.specs?.slice(0, 2).map((s, idx) => (
                                <div key={idx} className="flex gap-1.5">
                                  <span className="font-semibold text-foreground">{s.label}:</span>
                                  <span>{s.value}</span>
                                </div>
                              ))}
                            </div>
                          </td>

                          <td className="p-3">
                            <span className="font-mono font-bold text-foreground text-xs">
                              ₹{p.mrp.toLocaleString("en-IN")}
                            </span>
                          </td>

                          <td className="p-3">
                            {p.badge ? (
                              <Badge variant="outline" className="text-[10px] font-bold">
                                {p.badge}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground">—</span>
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
          )}

          {/* Sub Tab 2: Custom Manual Products Builder */}
          {productSubTab === "manual" && (
            <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Tag className="h-4 w-4 text-primary" />
                  Custom Manual Products (&ldquo;Add Manually&rdquo;)
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Enter custom product options to display on the form without creating a full ERP catalog entry. Price is optional!
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={handleOpenAddManual}
                  className="h-8.5 text-xs font-bold gap-1 cursor-pointer bg-primary text-primary-foreground"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Custom Product</span>
                </Button>
              </div>
            </div>

            {config.manualProducts.length === 0 ? (
              <div className="p-8 text-center border-2 border-dashed rounded-xl bg-muted/10 space-y-2">
                <div className="h-10 w-10 mx-auto rounded-full bg-primary/10 text-primary flex items-center justify-center">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <h4 className="text-xs font-bold text-foreground">No Custom Manual Products Added Yet</h4>
                <p className="text-[11px] text-muted-foreground max-w-md mx-auto">
                  Click &ldquo;Add Custom Product&rdquo; to define special quote items, package deals, or custom water filter models with optional prices.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {config.manualProducts.map((mp) => (
                  <div
                    key={mp.id}
                    className="p-3.5 rounded-xl border bg-muted/20 flex items-start justify-between gap-3 hover:border-primary/40 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-foreground">{mp.name}</span>
                        {mp.badge && (
                          <Badge variant="outline" className="text-[9px] font-bold">
                            {mp.badge}
                          </Badge>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Price:{" "}
                        <span className="font-semibold text-foreground">
                          {mp.mrp ? `₹${mp.mrp.toLocaleString("en-IN")}` : "Optional / On Request"}
                        </span>
                      </div>
                      {mp.description && (
                        <p className="text-[11px] text-muted-foreground line-clamp-1">{mp.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Switch
                        checked={mp.enabled}
                        onCheckedChange={(checked) => handleToggleManualProduct(mp.id, checked)}
                        className="cursor-pointer"
                        title={mp.enabled ? "Visible on form" : "Hidden from form"}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteManualProduct(mp.id, mp.name)}
                        className="h-7 w-7 text-rose-500 hover:bg-rose-50 cursor-pointer"
                        title="Delete product"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}
        </TabsContent>

        {/* ---------------- TAB 2: FORM FIELDS ---------------- */}
        <TabsContent value="fields" className="space-y-4">
          <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Customer Contact Information Fields
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Customize which fields appear on the public form. Full Name and Phone Number are fixed/mandatory to ensure every quote can be fulfilled.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Field 1: Full Name (Fixed) */}
              <YesNoToggleCard
                icon={User}
                title="Full Name"
                description="Visitor's name for identifying the lead and addressing the quotation."
                checked={true}
                disabled={true}
                fixedBadgeText="Fixed (Always Required)"
                onCheckedChange={() => {}}
              />

              {/* Field 2: Phone Number (Fixed) */}
              <YesNoToggleCard
                icon={User}
                title="Phone Number (10 Digits)"
                description="Primary contact number for SMS, WhatsApp quotes, and tele-calling follow-up."
                checked={true}
                disabled={true}
                fixedBadgeText="Fixed (Always Required)"
                onCheckedChange={() => {}}
              />

              {/* Field 3: Installation Address */}
              <YesNoToggleCard
                icon={MapPin}
                title="Installation Address"
                description="Premises address for water purifier installation and geographic zone routing."
                checked={config.fields.showAddress}
                onCheckedChange={(val) => updateFieldSetting("showAddress", val)}
                secondaryControl={
                  config.fields.showAddress ? (
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="text-muted-foreground font-medium">Make Address Mandatory?</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-foreground">
                          {config.fields.addressRequired ? "Required *" : "Optional"}
                        </span>
                        <Switch
                          checked={config.fields.addressRequired}
                          onCheckedChange={(val) => updateFieldSetting("addressRequired", val)}
                          className="cursor-pointer scale-80"
                        />
                      </div>
                    </div>
                  ) : null
                }
              />

              {/* Field 4: Email Address */}
              <YesNoToggleCard
                icon={Mail}
                title="Email Address"
                description="Collect visitor email address to send formal quote proposals and catalogs."
                checked={config.fields.showEmail}
                onCheckedChange={(val) => updateFieldSetting("showEmail", val)}
                secondaryControl={
                  config.fields.showEmail ? (
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="text-muted-foreground font-medium">Make Email Mandatory?</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-foreground">
                          {config.fields.emailRequired ? "Required *" : "Optional"}
                        </span>
                        <Switch
                          checked={config.fields.emailRequired}
                          onCheckedChange={(val) => updateFieldSetting("emailRequired", val)}
                          className="cursor-pointer scale-80"
                        />
                      </div>
                    </div>
                  ) : null
                }
              />

              {/* Field 5: Special Requirements / Notes */}
              <YesNoToggleCard
                icon={FileText}
                title="Special Requirements / Notes Textarea"
                description="Let visitors enter custom notes, water TDS problems, or specific requests."
                checked={config.fields.showNotes}
                onCheckedChange={(val) => updateFieldSetting("showNotes", val)}
              />
            </div>
          </div>
        </TabsContent>

        {/* ---------------- TAB 3: PRODUCT ROW ELEMENTS ---------------- */}
        <TabsContent value="rowElements" className="space-y-4">
          <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Sliders className="h-4 w-4 text-primary" />
                Selected Product Line-Item Elements (Yes / No)
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Every element inside each selected product row on the public form can be turned ON or OFF to keep the form minimal or feature-rich.
              </p>
            </div>

            {/* Section Title Customizer */}
            <div className="rounded-xl border p-3.5 bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <ShoppingBag className="h-3.5 w-3.5 text-primary" />
                  Product Section Heading Text
                </span>
                <p className="text-[11px] text-muted-foreground">
                  The title displayed directly above the product rows (e.g. &ldquo;Select Product&rdquo;, &ldquo;Purifier Model Selection&rdquo;, &ldquo;Select Property&rdquo;).
                </p>
              </div>
              <div className="w-full sm:w-72 shrink-0">
                <Input
                  value={config.productSectionTitle ?? "Purifier Model Selection"}
                  onChange={(e) => updateConfig((prev) => ({ ...prev, productSectionTitle: e.target.value }))}
                  placeholder="e.g. Select Product / Model"
                  className="h-8.5 text-xs font-medium bg-background"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Element 1: View Info Button */}
              <YesNoToggleCard
                icon={Eye}
                title="&ldquo;View Info&rdquo; Modal Button"
                description="Shows a clickable button to inspect purifier specs, stages of filtration, and photo gallery."
                checked={config.fields.showViewInfo}
                onCheckedChange={(val) => updateFieldSetting("showViewInfo", val)}
              />

              {/* Element 2: Quantity Input */}
              <YesNoToggleCard
                icon={Plus}
                title="Product Quantity Selector"
                description="Allows visitors to adjust unit count (e.g. 2, 5 units). If disabled, defaults to 1."
                checked={config.fields.showQuantity}
                onCheckedChange={(val) => updateFieldSetting("showQuantity", val)}
              />

              {/* Element 3: Catalog MRP */}
              <YesNoToggleCard
                icon={Tag}
                title="Catalog MRP Display"
                description="Displays the standard reference MRP tag next to the selected model."
                checked={config.fields.showMrp}
                onCheckedChange={(val) => updateFieldSetting("showMrp", val)}
              />

              {/* Element 4: Offered Price / Budget Input */}
              <YesNoToggleCard
                icon={Tag}
                title="Offered Price / Target Budget Input"
                description="Lets prospective clients propose their own budget or target purchase price for negotiation."
                checked={config.fields.showOfferPrice}
                onCheckedChange={(val) => updateFieldSetting("showOfferPrice", val)}
              />

              {/* Element 5: Add More Button */}
              <YesNoToggleCard
                icon={Plus}
                title="&ldquo;Add More&rdquo; Button"
                description="Enables visitors to add multiple different models in a single quote submission."
                checked={config.fields.showAddMoreProduct}
                onCheckedChange={(val) => updateFieldSetting("showAddMoreProduct", val)}
              />

              {/* Element 6: Product Images / Thumbnail */}
              <YesNoToggleCard
                icon={Eye}
                title="Product Thumbnail & Lightbox"
                description="Renders product photo thumbnails beside the selector with high-res zoom on click."
                checked={config.fields.showProductImages}
                onCheckedChange={(val) => updateFieldSetting("showProductImages", val)}
              />

              {/* Element 7: Net Quote Summary Widget */}
              <YesNoToggleCard
                icon={CheckCircle2}
                title="Net Estimated Quote Summary Box"
                description="Calculates and displays real-time total estimated investment at the bottom of the form."
                checked={config.fields.showNetQuoteSummary}
                onCheckedChange={(val) => updateFieldSetting("showNetQuoteSummary", val)}
              />
            </div>
          </div>
        </TabsContent>

        {/* ---------------- TAB 4: INTERACTIVE LIVE PREVIEW ---------------- */}
        <TabsContent value="preview" className="space-y-4">
          <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Eye className="h-4 w-4 text-primary" />
                  Live Form Interactive Preview
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  See how visitors experience your lead form in real time with your current settings applied.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center bg-muted p-1 rounded-lg border text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("desktop")}
                    className={cn(
                      "px-2.5 py-1 rounded-md font-semibold flex items-center gap-1.5 transition-colors cursor-pointer",
                      previewDevice === "desktop" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground"
                    )}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("mobile")}
                    className={cn(
                      "px-2.5 py-1 rounded-md font-semibold flex items-center gap-1.5 transition-colors cursor-pointer",
                      previewDevice === "mobile" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground"
                    )}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>Mobile</span>
                  </button>
                </div>
              </div>
            </div>

            {!config.isPublicFormActive && (
              <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/90 dark:bg-rose-950/30 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                  <span>
                    <strong>Public URL is currently Not Working (Disabled).</strong> Visitors visiting <code className="font-mono bg-rose-100 dark:bg-rose-900/50 px-1 py-0.5 rounded">/leads/public-form</code> will see the paused notice below instead of the active form.
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    updateConfig((prev) => ({ ...prev, isPublicFormActive: true }));
                    toast.success("Public Lead Form URL is now ACTIVE (Working)");
                  }}
                  className="h-7 text-xs font-bold shrink-0 border-rose-300 hover:bg-rose-100 text-rose-700 cursor-pointer"
                >
                  Turn ON URL
                </Button>
              </div>
            )}

            {/* Embedded Live Simulation Frame */}
            <div className="flex justify-center p-4 bg-slate-100 dark:bg-slate-900/60 rounded-xl border border-dashed">
              <div
                className={cn(
                  "bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 rounded-2xl shadow-xl border overflow-hidden transition-all duration-200",
                  previewDevice === "desktop" ? "w-full max-w-2xl" : "w-[380px]"
                )}
              >
                {!config.isPublicFormActive ? (
                  <div className="p-8 text-center space-y-4">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 ring-4 ring-amber-500/5">
                      <AlertCircle className="h-7 w-7" />
                    </div>
                    <div className="space-y-1.5">
                      <Badge variant="outline" className="text-[10px] font-black uppercase tracking-wider text-amber-600 border-amber-300 bg-amber-50">
                        Form Currently Offline
                      </Badge>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        Inquiries Temporarily Paused
                      </h3>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto">
                        {config.inactiveMessage ||
                          "Our online self-service lead inquiry form is currently not accepting new submissions. Please contact our support desk directly or visit back later."}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 text-left space-y-1.5 text-xs max-w-sm mx-auto">
                      <div className="text-[10px] font-bold text-slate-700 dark:text-slate-300">Need Immediate Assistance?</div>
                      <div className="text-slate-500 flex items-center gap-1.5">
                        <MapPin className="h-3 w-3 text-primary" />
                        <span>Helpline: +91 98765 43210</span>
                      </div>
                      <div className="text-slate-500 flex items-center gap-1.5">
                        <Mail className="h-3 w-3 text-primary" />
                        <span>Email: support@service360.com</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Header */}
                    <div className="h-1.5 w-full bg-primary" />
                    <div className="p-5 pb-3 border-b space-y-1">
                      <div className="flex items-center gap-1 bg-primary/10 px-2 py-0.5 rounded-full text-[9px] font-bold text-primary max-w-max uppercase tracking-wider">
                        <Sparkles className="h-3 w-3 inline mr-1" />
                        Quote Request Form
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        Request a Quote & Demo
                      </h3>
                      <p className="text-xs text-slate-500">
                        Fill in your details below and our specialist will respond with a quote.
                      </p>
                    </div>

                <div className="p-5 space-y-4 text-xs">
                  {/* Contact Fields */}
                  <div className="space-y-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 text-[11px]">
                      <User className="h-3.5 w-3.5 text-primary" /> Contact Information
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Full Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          disabled
                          placeholder="Your full name"
                          className="w-full h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs mt-1"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Phone Number <span className="text-rose-500">*</span>
                        </label>
                        <input
                          disabled
                          placeholder="10-digit mobile number"
                          className="w-full h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs mt-1"
                        />
                      </div>
                    </div>

                    {config.fields.showEmail && (
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Email Address {config.fields.emailRequired && <span className="text-rose-500">*</span>}
                        </label>
                        <input
                          disabled
                          placeholder="your.email@example.com"
                          className="w-full h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs mt-1"
                        />
                      </div>
                    )}

                    {config.fields.showAddress && (
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Installation Address {config.fields.addressRequired && <span className="text-rose-500">*</span>}
                        </label>
                        <input
                          disabled
                          placeholder="Complete installation address with pincode"
                          className="w-full h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs mt-1"
                        />
                      </div>
                    )}
                  </div>

                  {/* Product Rows Preview */}
                  <div className="space-y-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 text-[11px]">
                      <ShoppingBag className="h-3.5 w-3.5 text-primary" />
                      <span>{config.productSectionTitle?.trim() || "Purifier Model Selection"}</span>
                    </span>

                    <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 space-y-2.5">
                      <div className="flex items-center gap-2">
                        {config.fields.showProductImages && (
                          <div className="h-9 w-9 rounded-lg border bg-white dark:bg-slate-900 overflow-hidden shrink-0">
                            <img
                              src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=100"
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between text-xs font-semibold">
                            <span>Aqua Peral Copper RO+CAA</span>
                            <span className="text-slate-400 text-[10px]">▼</span>
                          </div>
                        </div>
                        {config.fields.showViewInfo && (
                          <button
                            type="button"
                            disabled
                            className="h-8 px-2 rounded-md border border-slate-200 bg-white text-slate-700 text-[11px] font-bold shrink-0 flex items-center gap-1"
                          >
                            <Eye className="h-3 w-3 text-primary" /> View Info
                          </button>
                        )}
                      </div>

                      {/* Row 2 attributes */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/50">
                        {config.fields.showQuantity && (
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-slate-500 font-semibold">Qty:</span>
                            <input
                              disabled
                              value="1"
                              className="w-12 h-7 px-2 border rounded bg-white text-center text-xs"
                            />
                          </div>
                        )}
                        {config.fields.showMrp && (
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-slate-500 font-semibold">MRP:</span>
                            <span className="font-bold text-slate-700 text-xs bg-slate-100 px-2 py-0.5 rounded">
                              ₹18,500
                            </span>
                          </div>
                        )}
                        {config.fields.showOfferPrice && (
                          <div className="flex items-center gap-1 flex-1 min-w-[120px]">
                            <span className="text-[10px] text-slate-500 font-semibold">Offer:</span>
                            <input
                              disabled
                              placeholder="Proposed budget"
                              className="flex-1 h-7 px-2 border rounded bg-white text-xs"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {config.fields.showAddMoreProduct && (
                      <div className="h-8 border border-dashed rounded-lg flex items-center justify-center text-[11px] font-bold text-primary bg-primary/5 cursor-not-allowed">
                        + Add More
                      </div>
                    )}
                  </div>

                  {/* Summary & Notes */}
                  {config.fields.showNetQuoteSummary && (
                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border text-xs flex justify-between items-center font-bold">
                      <span className="text-slate-600 dark:text-slate-400">Net Estimated Quote:</span>
                      <span className="text-primary text-sm font-extrabold">₹18,500</span>
                    </div>
                  )}

                  {config.fields.showNotes && (
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        Special Requirements / Notes
                      </label>
                      <textarea
                        disabled
                        rows={2}
                        placeholder="Any additional requirements or water TDS concerns..."
                        className="w-full p-2 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs mt-1 resize-none"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    disabled
                    className="w-full h-9 rounded-lg bg-primary text-primary-foreground font-bold text-xs"
                  >
                    Submit Quote Request →
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </TabsContent>
      </Tabs>

      {/* Add / Edit Custom Manual Product Modal */}
      <Dialog open={manualDialogOpen} onOpenChange={setManualDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" />
              {editingManualProduct ? "Edit Custom Product" : "Add Custom Manual Product"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Define a custom purifier model or package to display in the public lead form dropdown.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveManualProduct} className="space-y-3.5 py-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Product / Model Name <span className="text-destructive">*</span>
              </label>
              <Input
                placeholder="e.g. Nexus Custom Commercial RO 50 LPH"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Price / MRP (₹) <span className="text-muted-foreground font-normal">(Optional)</span>
                </label>
                <Input
                  type="number"
                  placeholder="e.g. 24000 (Optional)"
                  value={manualMrp}
                  onChange={(e) => setManualMrp(e.target.value)}
                  className="h-9 text-xs font-mono font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Badge Tag <span className="text-muted-foreground font-normal">(Optional)</span>
                </label>
                <Input
                  placeholder="e.g. Special Deal, New"
                  value={manualBadge}
                  onChange={(e) => setManualBadge(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Short Description <span className="text-muted-foreground font-normal">(Optional)</span>
              </label>
              <Textarea
                placeholder="Highlights, capacity or warranty details..."
                value={manualDescription}
                onChange={(e) => setManualDescription(e.target.value)}
                rows={2}
                className="text-xs resize-none"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setManualDialogOpen(false)}
                className="h-8 text-xs cursor-pointer"
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" className="h-8 text-xs font-bold gap-1 cursor-pointer">
                <Check className="h-3.5 w-3.5" />
                {editingManualProduct ? "Update Product" : "Add Product"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
