import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CheckCircle2,
  Sparkles,
  MapPin,
  User,
  ArrowRight,
  ShoppingBag,
  Clock,
  HelpCircle,
  Plus,
  Trash2,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  X,
  Eye,
  AlertCircle,
  Mail,
  Phone,
  RotateCcw,
} from "lucide-react";
import { leadService } from "../services/lead.service";
import {
  loadLeadFormMasterConfig,
  type LeadFormMasterConfig,
  type LeadFormProductItem,
  type LeadFormManualProduct,
} from "@/types/lead.types";

interface ProductSpec {
  label: string;
  value: string;
}

interface ProductItem {
  name: string;
  mrp: number;
  description: string;
  badge: string;
  images: string[];
  specs: ProductSpec[];
  isManual?: boolean;
}

const fallbackProductDatabase: ProductItem[] = [
  {
    name: "Aqua Peral Copper RO+CAA",
    mrp: 18500,
    description: "Advanced active copper charger with alkaline pH balancing booster.",
    badge: "Best Seller",
    images: [
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "RO + UV + UF + CAA" },
      { label: "Storage Capacity", value: "8 Litres" },
      { label: "Body Material", value: "ABS Food-Grade Plastic" },
      { label: "Filter Stages", value: "7 Stages of Purification" },
      { label: "Copper Charger", value: "Active Copper Alkaline Booster" },
    ],
  },
  {
    name: "Aqua Grand+ RO UV UF",
    mrp: 16000,
    description: "Double purification technology with active mineral retention control.",
    badge: "Popular",
    images: [
      "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1618575135303-a2d0046bbdcb?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "RO + UV + UF" },
      { label: "Storage Capacity", value: "9 Litres" },
      { label: "Body Material", value: "High-Grade Engineered Plastic" },
      { label: "Filter Stages", value: "6 Stages of Purification" },
      { label: "Mineral Guard", value: "Active Mineral Retention Control" },
    ],
  },
  {
    name: "Aqua Bliss RO+UV",
    mrp: 14500,
    description: "Compact wall-mount design optimal for low TDS input sources.",
    badge: "Eco-friendly",
    images: [
      "https://images.unsplash.com/photo-1527018601619-a508a2be00cd?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "RO + UV" },
      { label: "Storage Capacity", value: "7 Litres" },
      { label: "Body Material", value: "ABS Food-Grade Plastic" },
      { label: "Mount Type", value: "Wall Mount / Countertop" },
    ],
  },
  {
    name: "Aqua Active Copper RO+UV",
    mrp: 17500,
    description: "Triple active copper charging nodes for enriched mineral health.",
    badge: "New",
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
    name: "Aqua Fresh EP RO+UV",
    mrp: 15500,
    description: "High-capacity purification membrane for large family volumes.",
    badge: "Heavy Duty",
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

const getProductsFromConfig = (cfg: LeadFormMasterConfig): ProductItem[] => {
  const result: ProductItem[] = [];

  // 1. Catalog Products (respect allProductsVisible toggle)
  const catalogList = cfg.allProductsVisible
    ? cfg.catalogProducts
    : cfg.catalogProducts.filter((p: LeadFormProductItem) => p.enabled !== false);

  catalogList.forEach((p: LeadFormProductItem) => {
    result.push({
      name: p.name,
      mrp: Number(p.mrp) || 0,
      description: p.description || "",
      badge: p.badge || "",
      images:
        p.images && p.images.length > 0
          ? p.images
          : [
              "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80",
            ],
      specs: p.specs || [],
      isManual: false,
    });
  });

  // 2. Custom Manual Products
  if (Array.isArray(cfg.manualProducts) && cfg.manualProducts.length > 0) {
    cfg.manualProducts
      .filter((m: LeadFormManualProduct) => m.enabled !== false)
      .forEach((m: LeadFormManualProduct) => {
        result.push({
          name: m.name,
          mrp: Number(m.mrp) || 0,
          description: m.description || "Custom specified purifier model.",
          badge: m.badge || "Custom",
          images: [
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=80",
          ],
          specs: [
            { label: "Type", value: "Custom Model" },
            { label: "Status", value: "Available on Request" },
          ],
          isManual: true,
        });
      });
  }

  return result.length > 0 ? result : fallbackProductDatabase;
};

interface ProductRow {
  id: string;
  productName: string;
  mrp: number;
  quantity: number;
  offerPrice: string;
}

export function PublicLeadFormPage() {
  const [config, setConfig] = useState<LeadFormMasterConfig>(loadLeadFormMasterConfig);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [availableProducts, setAvailableProducts] = useState<ProductItem[]>(() =>
    getProductsFromConfig(loadLeadFormMasterConfig())
  );
  const [productRows, setProductRows] = useState<ProductRow[]>([
    { id: "row-1", productName: "", mrp: 0, quantity: 1, offerPrice: "" },
  ]);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedLeadId, setSubmittedLeadId] = useState<string | null>(null);

  // Sync with master management configuration across tabs and windows
  useEffect(() => {
    const handleStorageUpdate = () => {
      const updated = loadLeadFormMasterConfig();
      setConfig(updated);
      setAvailableProducts(getProductsFromConfig(updated));
    };
    window.addEventListener("storage", handleStorageUpdate);
    return () => window.removeEventListener("storage", handleStorageUpdate);
  }, []);

  const [activeLightboxProduct, setActiveLightboxProduct] = useState<{
    name: string;
    images: string[];
    activeIndex: number;
  } | null>(null);

  const [infoModalProduct, setInfoModalProduct] = useState<{
    name: string;
    images: string[];
    description: string;
    mrp: number;
    badge: string;
    specs: ProductSpec[];
    activeIndex: number;
  } | null>(null);

  // Totals calculations
  const totalMrp = productRows.reduce((sum, r) => sum + r.mrp * (config.fields.showQuantity ? r.quantity : 1), 0);

  const totalOfferedPrice = productRows.reduce((sum, r) => {
    const qty = config.fields.showQuantity ? r.quantity : 1;
    const priceVal = r.offerPrice ? Number(r.offerPrice) || 0 : r.mrp * qty;
    return sum + priceVal;
  }, 0);

  // Product row manipulation
  const handleAddRow = () => {
    if (!config.fields.showAddMoreProduct) return;
    setProductRows([
      ...productRows,
      { id: `row-${Date.now()}`, productName: "", mrp: 0, quantity: 1, offerPrice: "" },
    ]);
  };

  const handleRemoveRow = (id: string) => {
    if (productRows.length > 1) {
      setProductRows(productRows.filter((row) => row.id !== id));
    }
  };

  const handleProductChange = (rowId: string, productName: string) => {
    const selectedProd =
      availableProducts.find((p) => p.name === productName) ||
      fallbackProductDatabase.find((p) => p.name === productName);
    const mrp = selectedProd ? selectedProd.mrp : 0;
    setProductRows(
      productRows.map((row) => (row.id === rowId ? { ...row, productName, mrp } : row))
    );
  };

  const handleQuantityChange = (rowId: string, qtyVal: string) => {
    const quantity = Math.max(1, parseInt(qtyVal, 10) || 1);
    setProductRows(
      productRows.map((row) => (row.id === rowId ? { ...row, quantity } : row))
    );
  };

  const handleOfferPriceChange = (rowId: string, offerPrice: string) => {
    setProductRows(
      productRows.map((row) => (row.id === rowId ? { ...row, offerPrice } : row))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (config.isPublicFormActive === false) {
      toast.error("The public form is currently paused and cannot accept new requests.");
      return;
    }
    if (!name.trim()) {
      toast.error("Please enter your name");
      return;
    }
    if (!phone.trim() || phone.trim().length < 10) {
      toast.error("Please enter a valid 10-digit phone number");
      return;
    }
    if (config.fields.showEmail && config.fields.emailRequired && !email.trim()) {
      toast.error("Please enter your email address");
      return;
    }
    if (config.fields.showAddress && config.fields.addressRequired && !address.trim()) {
      toast.error("Please enter your installation address");
      return;
    }
    if (config.fields.showNotes && config.fields.notesRequired && !notes.trim()) {
      toast.error("Please enter your notes / requirements");
      return;
    }

    // Check if any product is not selected
    const unselectedRow = productRows.find((r) => !r.productName);
    if (unselectedRow) {
      toast.error("Please select a product model for all rows");
      return;
    }

    setIsSubmitting(true);

    const newId = `L${Date.now()}`;
    const productsString = productRows
      .map((r) =>
        config.fields.showQuantity && r.quantity > 1
          ? `${r.productName} (x${r.quantity})`
          : r.productName
      )
      .join(", ");

    const finalPrice = totalOfferedPrice || totalMrp;

    const rowsDetailNotes = productRows
      .map(
        (r) =>
          `- ${r.productName}${config.fields.showQuantity ? ` (Qty: ${r.quantity})` : ""}${
            config.fields.showMrp ? `: Unit MRP: ₹${r.mrp}, Row Total: ₹${r.mrp * (config.fields.showQuantity ? r.quantity : 1)}` : ""
          }${config.fields.showOfferPrice && r.offerPrice ? `, Budget: ₹${r.offerPrice}` : ""}`
      )
      .join("\n");

    const fullInitialNote = `Lead self-submitted via Public Web Form. Products selected:\n${rowsDetailNotes}${
      config.fields.showMrp ? `\nTotal Catalog MRP: ₹${totalMrp}.` : ""
    } Combined Value: ₹${finalPrice}.${
      config.fields.showEmail && email.trim() ? `\nEmail: ${email.trim()}` : ""
    }${config.fields.showNotes && notes.trim() ? `\n\nSpecial Requirements: ${notes.trim()}` : ""}`;

    // 1. Post to leadService API
    try {
      await leadService.createLead({
        customerName: name.trim(),
        phone: phone.trim(),
        address: config.fields.showAddress ? address.trim() : "",
        initialNote: fullInitialNote,
        estimatedValue: finalPrice,
      });
    } catch (apiErr) {
      console.warn("[PublicLeadForm] API create lead notice:", apiErr);
    }

    // 2. Also persist locally for offline/demo reliability
    try {
      let currentLeads: Record<string, unknown>[] = [];
      const saved = localStorage.getItem("leads_list");
      const parsed = saved ? JSON.parse(saved) : [];
      currentLeads = Array.isArray(parsed) ? parsed : [];

      const newLeadItem = {
        sl: String(currentLeads.length + 1).padStart(2, "0"),
        id: newId,
        customer: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        product: productsString,
        followUp: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        status: "New",
        source: "Shared Lead Form",
      };

      const newLeadDetail = {
        id: newId,
        customer: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        product: productsString,
        followUp: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        status: "New",
        source: "Shared Lead Form",
        dealValue: finalPrice,
        createdDate: new Date().toISOString().split("T")[0],
        specialRequirements: notes.trim(),
        notes: [
          {
            activity_id: `ACT-${newId}-${Date.now()}`,
            lead_id: newId,
            activity_type: "SYSTEM",
            action: "CREATED",
            description: fullInitialNote,
            reference_type: "LEAD_SOURCE",
            reference_id: "Shared Lead Form",
            performed_by: "Customer",
            created_at: new Date().toLocaleString(),
          },
        ],
        quotations: [],
        tasks: [],
      };

      const updatedLeads = [newLeadItem, ...currentLeads];
      localStorage.setItem("leads_list", JSON.stringify(updatedLeads));
      localStorage.setItem(`lead_${newId}`, JSON.stringify(newLeadDetail));
    } catch (storageErr) {
      console.warn("[PublicLeadForm] LocalStorage save error:", storageErr);
    }

    setSubmittedLeadId(newId);
    setIsSubmitting(false);
    toast.success("Demo/Quote request submitted successfully!");
  };

  const handleReset = () => {
    setName("");
    setPhone("");
    setEmail("");
    setAddress("");
    setProductRows([{ id: "row-1", productName: "", mrp: 0, quantity: 1, offerPrice: "" }]);
    setNotes("");
    setSubmittedLeadId(null);
  };

  if (config.isPublicFormActive === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 font-sans text-slate-800">
        <Card className="w-full max-w-md border-slate-200 shadow-2xl bg-white text-center p-6 sm:p-8 space-y-5 animate-in zoom-in-95 duration-200">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 ring-8 ring-amber-500/5">
            <AlertCircle className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <span className="inline-block bg-amber-50 text-amber-700 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-amber-200">
              Form Currently Offline
            </span>
            <CardTitle className="text-xl font-extrabold text-slate-900 tracking-tight">
              Inquiries Temporarily Paused
            </CardTitle>
            <CardDescription className="text-slate-500 text-xs leading-relaxed max-w-xs mx-auto">
              {config.inactiveMessage ||
                "Our online self-service lead inquiry form is currently not accepting new submissions. Please contact our support desk directly or visit back later."}
            </CardDescription>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-left space-y-2 text-xs">
            <div className="text-[11px] font-bold text-slate-700">Need Immediate Assistance?</div>
            <div className="text-slate-600 flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-primary" />
              <span>Helpline: +91 98765 43210</span>
            </div>
            <div className="text-slate-600 flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-primary" />
              <span>Email: support@service360.com</span>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.reload()}
            className="w-full text-xs font-semibold cursor-pointer h-9 gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Check Again / Refresh
          </Button>
        </Card>
      </div>
    );
  }

  if (submittedLeadId) {
    const productsString = productRows
      .map((r) =>
        config.fields.showQuantity && r.quantity > 1
          ? `${r.productName} (x${r.quantity})`
          : r.productName
      )
      .join(", ");

    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 font-sans text-slate-800">
        <Card className="w-full max-w-lg border-slate-200 shadow-2xl bg-white animate-in zoom-in duration-300">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-4 ring-8 ring-emerald-100/50">
              <CheckCircle2 className="h-10 w-10 animate-bounce" />
            </div>
            <CardTitle className="text-2xl font-bold text-slate-900 tracking-tight">
              Request Submitted!
            </CardTitle>
            <CardDescription className="text-slate-500">
              Your inquiry has been logged. Our representative will contact you shortly.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3.5 text-sm">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500 font-medium">Ticket ID</span>
                <span className="font-mono font-bold text-primary">{submittedLeadId}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500 font-medium">Customer</span>
                <span className="font-semibold text-slate-800">{name}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500 font-medium">Contact</span>
                <span className="font-semibold text-slate-800">{phone}</span>
              </div>
              {config.fields.showEmail && email && (
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500 font-medium">Email</span>
                  <span className="font-semibold text-slate-800">{email}</span>
                </div>
              )}
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500 font-medium">Model(s) Selected</span>
                <span
                  className="font-semibold text-slate-800 max-w-[240px] truncate text-right"
                  title={productsString}
                >
                  {productsString}
                </span>
              </div>
              {config.fields.showNetQuoteSummary && (
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Estimated Budget</span>
                  <span className="font-bold text-emerald-600">
                    ₹{(totalOfferedPrice || totalMrp).toLocaleString("en-IN")}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              <Button
                onClick={handleReset}
                className="w-full bg-primary hover:bg-primary/95 text-white font-bold h-11 rounded-lg cursor-pointer"
              >
                Submit Another Request
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 py-8 font-sans text-slate-800 relative">
      <Card className="w-full max-w-3xl border-slate-200 shadow-2xl bg-white overflow-hidden relative">
        <div className="h-1.5 w-full bg-primary" />

        <CardHeader className="space-y-1.5 pb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 bg-primary/10 px-2.5 py-1 rounded-full text-[10px] font-bold text-primary uppercase tracking-widest">
              <Sparkles className="h-3 w-3" />
              Quote Request Form
            </div>
            <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>Takes 2 min</span>
            </div>
          </div>
          <CardTitle className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Request a Quote & Demo
          </CardTitle>
          <CardDescription className="text-slate-500 text-sm">
            Fill in your preferences, select purifier models, and enter required details below.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Customer Details */}
            <div className="space-y-4 border-b border-slate-100 pb-5">
              <div className="text-sm font-bold text-slate-800 flex items-center gap-1">
                <User className="h-4 w-4 text-primary" />
                Contact Information
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full Name - Fixed & Required */}
                <div className="space-y-1.5">
                  <Label htmlFor="cust-name" className="text-xs font-semibold text-slate-700">
                    Full Name <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="cust-name"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-primary/50"
                    required
                  />
                </div>

                {/* Phone Number - Fixed & Required */}
                <div className="space-y-1.5">
                  <Label htmlFor="cust-phone" className="text-xs font-semibold text-slate-700">
                    Phone Number <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="cust-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="Enter 10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-primary/50"
                    required
                  />
                </div>

                {/* Email - Toggleable & Optional/Required */}
                {config.fields.showEmail && (
                  <div className="space-y-1.5 md:col-span-2">
                    <Label htmlFor="cust-email" className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-primary" />
                      Email Address {config.fields.emailRequired && <span className="text-rose-500">*</span>}
                    </Label>
                    <Input
                      id="cust-email"
                      type="email"
                      placeholder="Enter your email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-primary/50"
                      required={config.fields.emailRequired}
                    />
                  </div>
                )}
              </div>

              {/* Address - Toggleable & Optional/Required */}
              {config.fields.showAddress && (
                <div className="space-y-1.5">
                  <Label
                    htmlFor="cust-address"
                    className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                  >
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    Installation Address {config.fields.addressRequired && <span className="text-rose-500">*</span>}
                  </Label>
                  <Textarea
                    id="cust-address"
                    placeholder="Enter complete address details with pincode"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-primary/50 min-h-[60px] resize-none text-xs"
                    required={config.fields.addressRequired}
                  />
                </div>
              )}
            </div>

            {/* Dynamic Product Selection List */}
            <div className="space-y-4 border-b border-slate-100 pb-5">
              <div className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <ShoppingBag className="h-4 w-4 text-primary" />
                <span>{config.productSectionTitle?.trim() || "Purifier Model Selection"}</span>
              </div>

              <div className="space-y-3">
                {availableProducts.length === 0 && (
                  <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/80 text-amber-800 text-xs flex items-center gap-2.5">
                    <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>
                      Notice: No purifier models are currently active in the form catalog.
                    </span>
                  </div>
                )}
                {productRows.map((row, index) => {
                  const qty = config.fields.showQuantity ? row.quantity : 1;
                  const rowSubtotal = row.mrp * qty;
                  const dbProd =
                    availableProducts.find((p) => p.name === row.productName) ||
                    fallbackProductDatabase.find((p) => p.name === row.productName);
                  const firstImage = dbProd && dbProd.images ? dbProd.images[0] : null;

                  return (
                    <div
                      key={row.id}
                      className="flex flex-col gap-4 p-4 bg-slate-50/60 border border-slate-200/80 rounded-xl animate-in slide-in-from-top-1 duration-150"
                    >
                      {/* Row 1: Dropdown + View Details Button */}
                      <div className="w-full space-y-1.5">
                        <div className="flex items-center gap-2.5 w-full">
                          {/* Image preview box next to select trigger - Toggleable */}
                          {config.fields.showProductImages && (
                            <div className="shrink-0">
                              {firstImage ? (
                                <div
                                  onClick={() => {
                                    if (dbProd && dbProd.images) {
                                      setActiveLightboxProduct({
                                        name: dbProd.name,
                                        images: dbProd.images,
                                        activeIndex: 0,
                                      });
                                    }
                                  }}
                                  className="relative w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shadow-sm bg-white cursor-pointer hover:border-primary/50 group transition-all"
                                  title="Click to view product image gallery"
                                >
                                  <img
                                    src={firstImage}
                                    alt={row.productName}
                                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                  />
                                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                    <ZoomIn className="h-3 w-3 text-white" />
                                  </div>
                                </div>
                              ) : (
                                <div className="w-10 h-10 rounded-lg border border-dashed border-slate-300 bg-slate-100/50 flex flex-col items-center justify-center text-[8px] text-slate-400 font-semibold select-none">
                                  <ShoppingBag className="h-4.5 w-4.5 mb-0.5 text-slate-400" />
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex-1">
                            <Select
                              value={row.productName}
                              onValueChange={(val) => handleProductChange(row.id, val)}
                            >
                              <SelectTrigger className="bg-white border-slate-300 text-slate-900 h-9 w-full">
                                <SelectValue placeholder="Select">
                                  {row.productName ? (
                                    <div className="flex items-center gap-2">
                                      {config.fields.showProductImages && (
                                        <img
                                          src={
                                            (availableProducts.find((p) => p.name === row.productName) ||
                                              fallbackProductDatabase.find((p) => p.name === row.productName))
                                              ?.images[0]
                                          }
                                          className="w-5.5 h-5.5 rounded-md object-cover border border-slate-200"
                                        />
                                      )}
                                      <span className="truncate font-semibold text-xs text-slate-800">
                                        {row.productName}
                                      </span>
                                    </div>
                                  ) : null}
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent className="bg-white border-slate-200 text-slate-900">
                                {availableProducts.length === 0 ? (
                                  <div className="p-3 text-xs text-slate-500 text-center">
                                    No models available
                                  </div>
                                ) : (
                                  availableProducts.map((p) => (
                                    <SelectItem
                                      key={p.name}
                                      value={p.name}
                                      className="hover:bg-slate-50 cursor-pointer"
                                    >
                                      <div className="flex items-center gap-2.5 py-0.5">
                                        {config.fields.showProductImages && (
                                          <img
                                            src={p.images[0]}
                                            className="w-7 h-7 rounded-md object-cover border border-slate-200"
                                            alt={p.name}
                                          />
                                        )}
                                        <div className="flex items-center gap-2">
                                          <span className="font-semibold text-xs text-slate-800">
                                            {p.name}
                                          </span>
                                          {p.badge && (
                                            <span className="text-[9px] px-1.5 py-0.2 bg-primary/10 text-primary rounded font-bold">
                                              {p.badge}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </SelectItem>
                                  ))
                                )}
                              </SelectContent>
                            </Select>
                          </div>

                          {/* View Info button - Toggleable */}
                          {config.fields.showViewInfo && row.productName && dbProd && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setInfoModalProduct({
                                  name: dbProd.name,
                                  images: dbProd.images,
                                  description: dbProd.description,
                                  mrp: dbProd.mrp,
                                  badge: dbProd.badge,
                                  specs: dbProd.specs || [],
                                  activeIndex: 0,
                                });
                              }}
                              className="h-9 gap-1 font-bold shrink-0 text-xs border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5 text-primary" />
                              View Info
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Row 2: Quantity + Catalog MRP + Offered Price + Actions (Toggleable) */}
                      {(config.fields.showQuantity || config.fields.showMrp || config.fields.showOfferPrice) && (
                        <div className="flex flex-wrap items-end gap-3 w-full pt-3 border-t border-slate-200/50">
                          {/* Quantity input - Toggleable */}
                          {config.fields.showQuantity && (
                            <div className="flex-1 min-w-[100px] max-w-[140px] space-y-1.5">
                              <Label className="text-xs font-semibold text-slate-700">Qty</Label>
                              <Input
                                type="number"
                                min="1"
                                value={row.quantity}
                                onChange={(e) => handleQuantityChange(row.id, e.target.value)}
                                className="bg-white border-slate-300 text-slate-900 focus:border-primary/50 text-xs h-9"
                              />
                            </div>
                          )}

                          {/* Readonly Subtotal MRP - Toggleable */}
                          {config.fields.showMrp && (
                            <div className="flex-1 min-w-[130px] max-w-[180px] space-y-1.5">
                              <Label className="text-xs font-semibold text-slate-700">Catalog MRP</Label>
                              <div className="h-9 bg-slate-100 border border-slate-300 rounded-md px-3 flex items-center text-xs font-bold text-slate-600 select-none">
                                {row.mrp ? `₹${rowSubtotal.toLocaleString("en-IN")}` : "Select model"}
                              </div>
                            </div>
                          )}

                          {/* Offered Price - Toggleable */}
                          {config.fields.showOfferPrice && (
                            <div className="flex-1 min-w-[140px] space-y-1.5">
                              <Label className="text-xs font-semibold text-slate-700">
                                Offered Price (₹)
                              </Label>
                              <Input
                                type="number"
                                placeholder={row.mrp ? `Suggested: ₹${rowSubtotal}` : "Offered budget"}
                                value={row.offerPrice}
                                onChange={(e) => handleOfferPriceChange(row.id, e.target.value)}
                                className="bg-white border-slate-300 text-slate-900 focus:border-primary/50 text-xs h-9"
                              />
                            </div>
                          )}

                          {/* Delete row action button */}
                          {productRows.length > 1 && config.fields.showAddMoreProduct && (
                            <div className="ml-auto shrink-0 pb-0.5">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleRemoveRow(row.id)}
                                className="h-9 w-9 text-rose-500 hover:bg-rose-50 hover:text-rose-600 border border-transparent hover:border-rose-100 rounded-lg transition-all cursor-pointer"
                                title="Delete row"
                              >
                                <Trash2 className="h-4.5 w-4.5" />
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add Product Button - Toggleable */}
              {config.fields.showAddMoreProduct && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddRow}
                  className="w-full border-dashed border-slate-300 text-primary hover:bg-slate-50 flex items-center justify-center gap-1.5 h-10 mt-1 font-semibold text-xs cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add More
                </Button>
              )}
            </div>

            {/* Net Quote Summary Card - Toggleable */}
            {config.fields.showNetQuoteSummary && (
              <div className="grid grid-cols-1 gap-4">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-xs text-slate-600 flex flex-col justify-center">
                  {config.fields.showMrp && (
                    <div className="flex justify-between font-semibold">
                      <span>Total Catalog MRP:</span>
                      <span>₹{totalMrp.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-sm text-slate-900 pt-1 border-t border-slate-200">
                    <span>Net Estimated Quote:</span>
                    <span className="text-primary font-extrabold">
                      ₹{(totalOfferedPrice || totalMrp).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Special requirements / notes - Toggleable */}
            {config.fields.showNotes && (
              <div className="space-y-1.5">
                <Label
                  htmlFor="cust-notes"
                  className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-primary" />
                  Special Requirements or Notes {config.fields.notesRequired ? <span className="text-rose-500">*</span> : "(Optional)"}
                </Label>
                <Textarea
                  id="cust-notes"
                  placeholder="Prefer call after 5 PM, request wall-mount installation, specific date preferences, etc."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-primary/50 min-h-[50px] resize-none text-xs"
                  required={config.fields.notesRequired}
                />
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 cursor-pointer bg-primary hover:bg-primary/95 text-white font-bold rounded-lg shadow-md flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Logging Inquiry...
                </>
              ) : (
                <>
                  Submit Request Details
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Lightbox Slider Modal */}
      {activeLightboxProduct && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex flex-col items-center justify-center p-4 md:p-6 animate-in fade-in duration-200">
          <div className="w-full max-w-4xl flex items-center justify-between text-white pb-4 border-b border-white/10 mb-4 shrink-0">
            <div>
              <h3 className="text-lg font-bold tracking-tight">{activeLightboxProduct.name}</h3>
              <p className="text-xs text-white/60">
                Image Gallery ({activeLightboxProduct.activeIndex + 1} of{" "}
                {activeLightboxProduct.images.length})
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setActiveLightboxProduct(null)}
              className="text-white/80 hover:text-white hover:bg-white/15 h-9 w-9 rounded-full cursor-pointer"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          <div className="relative w-full max-w-4xl flex-1 flex items-center justify-center bg-black/40 rounded-2xl overflow-hidden border border-white/5">
            <button
              type="button"
              onClick={() => {
                setActiveLightboxProduct((prev) => {
                  if (!prev) return null;
                  const newIndex =
                    (prev.activeIndex - 1 + prev.images.length) % prev.images.length;
                  return { ...prev, activeIndex: newIndex };
                });
              }}
              className="absolute left-4 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white/90 hover:text-white transition-all border border-white/10 backdrop-blur-sm cursor-pointer"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <img
              src={activeLightboxProduct.images[activeLightboxProduct.activeIndex]}
              alt={`${activeLightboxProduct.name} - slide ${activeLightboxProduct.activeIndex + 1}`}
              className="max-h-[60vh] max-w-full object-contain rounded-xl shadow-2xl transition-all duration-300"
            />

            <button
              type="button"
              onClick={() => {
                setActiveLightboxProduct((prev) => {
                  if (!prev) return null;
                  const newIndex = (prev.activeIndex + 1) % prev.images.length;
                  return { ...prev, activeIndex: newIndex };
                });
              }}
              className="absolute right-4 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white/90 hover:text-white transition-all border border-white/10 backdrop-blur-sm cursor-pointer"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>

          <div className="w-full max-w-4xl py-4 shrink-0 flex flex-col items-center gap-3">
            <div className="flex gap-1.5">
              {activeLightboxProduct.images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setActiveLightboxProduct((prev) =>
                      prev ? { ...prev, activeIndex: i } : null
                    );
                  }}
                  className={cn(
                    "w-2 h-2 rounded-full transition-all cursor-pointer",
                    activeLightboxProduct.activeIndex === i ? "bg-primary w-6" : "bg-white/40"
                  )}
                />
              ))}
            </div>

            <div className="flex gap-2.5 pt-1 overflow-x-auto max-w-full pb-2">
              {activeLightboxProduct.images.map((img, i) => (
                <div
                  key={i}
                  onClick={() => {
                    setActiveLightboxProduct((prev) =>
                      prev ? { ...prev, activeIndex: i } : null
                    );
                  }}
                  className={cn(
                    "w-14 h-14 rounded-lg overflow-hidden border-2 cursor-pointer transition-all bg-white shrink-0",
                    activeLightboxProduct.activeIndex === i
                      ? "border-primary scale-105"
                      : "border-transparent opacity-60 hover:opacity-100"
                  )}
                >
                  <img src={img} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Product Info / Specifications Modal */}
      {infoModalProduct && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 md:p-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                  {infoModalProduct.name}
                </h3>
                {infoModalProduct.badge && (
                  <span className="bg-primary/10 text-primary text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full">
                    {infoModalProduct.badge}
                  </span>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setInfoModalProduct(null)}
                className="h-8 w-8 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-full cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="relative w-full h-56 bg-slate-100 rounded-xl overflow-hidden border border-slate-200/60 group">
                <img
                  src={infoModalProduct.images[infoModalProduct.activeIndex]}
                  alt={`${infoModalProduct.name} - spec ${infoModalProduct.activeIndex + 1}`}
                  className="w-full h-full object-cover"
                />

                <button
                  type="button"
                  onClick={() => {
                    setInfoModalProduct((prev) => {
                      if (!prev) return null;
                      const idx =
                        (prev.activeIndex - 1 + prev.images.length) % prev.images.length;
                      return { ...prev, activeIndex: idx };
                    });
                  }}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/80 hover:bg-white text-slate-800 border border-slate-200/50 shadow-sm backdrop-blur-sm transition-all cursor-pointer"
                >
                  <ChevronLeft className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInfoModalProduct((prev) => {
                      if (!prev) return null;
                      const idx = (prev.activeIndex + 1) % prev.images.length;
                      return { ...prev, activeIndex: idx };
                    });
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/80 hover:bg-white text-slate-800 border border-slate-200/50 shadow-sm backdrop-blur-sm transition-all cursor-pointer"
                >
                  <ChevronRight className="h-4.5 w-4.5" />
                </button>

                <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-1 bg-black/25 px-2 py-1 rounded-full backdrop-blur-sm">
                  {infoModalProduct.images.map((_, i) => (
                    <div
                      key={i}
                      className={cn(
                        "w-1.5 h-1.5 rounded-full transition-all",
                        infoModalProduct.activeIndex === i ? "bg-white w-3" : "bg-white/50"
                      )}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Description
                </span>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  {infoModalProduct.description}
                </p>
              </div>

              <div className="space-y-2.5 border-t border-slate-100 pt-4">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Specifications
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {infoModalProduct.specs.map((s, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-50 border border-slate-200/70 p-2.5 rounded-lg flex flex-col gap-0.5"
                    >
                      <span className="text-[9px] font-bold text-slate-400 uppercase">{s.label}</span>
                      <span className="text-xs font-semibold text-slate-800">{s.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center shrink-0">
              <div className="text-xs">
                {infoModalProduct.mrp > 0 && (
                  <>
                    <span className="text-slate-400 font-medium">Standard MRP:</span>{" "}
                    <span className="font-extrabold text-slate-900 text-sm">
                      ₹{infoModalProduct.mrp.toLocaleString("en-IN")}
                    </span>
                  </>
                )}
              </div>
              <Button
                type="button"
                onClick={() => setInfoModalProduct(null)}
                className="bg-primary hover:bg-primary/95 text-white font-bold h-9 text-xs cursor-pointer"
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
