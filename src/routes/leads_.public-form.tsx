import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  CheckCircle2, 
  Sparkles, 
  Smartphone, 
  MapPin, 
  User, 
  Tag, 
  ArrowRight, 
  ShieldCheck,
  ShoppingBag,
  Clock,
  HelpCircle,
  Plus,
  Trash2
} from "lucide-react";

export const Route = createFileRoute("/leads_/public-form")({
  head: () => ({
    meta: [
      { title: "Product Quote & Demo Request — Service360" },
      {
        name: "description",
        content: "Submit your inquiry details and get customized quotes for our water purifier lineup.",
      },
    ],
  }),
  component: PublicLeadFormPage,
});

const productDatabase = [
  { 
    name: "Aqua Peral Copper RO+CAA", 
    mrp: 18500, 
    description: "Advanced active copper charger with alkaline pH balancing booster.",
    badge: "Best Seller"
  },
  { 
    name: "Aqua Grand+ RO UV UF", 
    mrp: 16000, 
    description: "Double purification technology with active mineral retention control.",
    badge: "Popular"
  },
  { 
    name: "Aqua Bliss RO+UV", 
    mrp: 14500, 
    description: "Compact wall-mount design optimal for low TDS input sources.",
    badge: "Eco-friendly"
  },
  { 
    name: "Aqua Active Copper RO+UV", 
    mrp: 17500, 
    description: "Triple active copper charging nodes for enriched mineral health.",
    badge: "New"
  },
  { 
    name: "Aqua Fresh EP RO+UV", 
    mrp: 15500, 
    description: "High-capacity purification membrane for large family volumes.",
    badge: "Heavy Duty"
  }
];

const promoCodes: Record<string, number> = {
  "SAVE10": 0.10,
  "WELCOME20": 0.20,
  "SUPER30": 0.30
};

interface ProductRow {
  id: string;
  productName: string;
  mrp: number; // Unit MRP
  quantity: number;
  offerPrice: string;
}

function PublicLeadFormPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [productRows, setProductRows] = useState<ProductRow[]>([
    { id: "row-1", productName: "", mrp: 0, quantity: 1, offerPrice: "" }
  ]);
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedLeadId, setSubmittedLeadId] = useState<string | null>(null);

  // Totals calculations
  const totalMrp = productRows.reduce((sum, r) => sum + (r.mrp * r.quantity), 0);
  const discountedPrice = totalMrp ? Math.round(totalMrp * (1 - discountPercent)) : 0;
  
  const totalOfferedPrice = productRows.reduce((sum, r) => {
    // If specific row has offer price, use it; otherwise fallback to row's subtotal mrp with promo discount
    const priceVal = r.offerPrice ? Number(r.offerPrice) : Math.round((r.mrp * r.quantity) * (1 - discountPercent));
    return sum + priceVal;
  }, 0);

  // Calculate discount if promo code changes
  useEffect(() => {
    const code = promoCode.trim().toUpperCase();
    if (promoCodes[code] !== undefined) {
      setDiscountPercent(promoCodes[code]);
      setPromoApplied(true);
    } else {
      setDiscountPercent(0);
      setPromoApplied(false);
    }
  }, [promoCode]);

  // Product row manipulation
  const handleAddRow = () => {
    setProductRows([
      ...productRows,
      { id: `row-${Date.now()}`, productName: "", mrp: 0, quantity: 1, offerPrice: "" }
    ]);
  };

  const handleRemoveRow = (id: string) => {
    if (productRows.length > 1) {
      setProductRows(productRows.filter(row => row.id !== id));
    }
  };

  const handleProductChange = (rowId: string, productName: string) => {
    const selectedProd = productDatabase.find(p => p.name === productName);
    const mrp = selectedProd ? selectedProd.mrp : 0;
    setProductRows(productRows.map(row => 
      row.id === rowId ? { ...row, productName, mrp } : row
    ));
  };

  const handleQuantityChange = (rowId: string, qtyVal: string) => {
    const quantity = Math.max(1, parseInt(qtyVal, 10) || 1);
    setProductRows(productRows.map(row => 
      row.id === rowId ? { ...row, quantity } : row
    ));
  };

  const handleOfferPriceChange = (rowId: string, offerPrice: string) => {
    setProductRows(productRows.map(row => 
      row.id === rowId ? { ...row, offerPrice } : row
    ));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter your name");
      return;
    }
    if (!phone.trim() || phone.trim().length < 10) {
      toast.error("Please enter a valid 10-digit phone number");
      return;
    }
    if (!address.trim()) {
      toast.error("Please enter your installation address");
      return;
    }
    
    // Check if any product is not selected
    const unselectedRow = productRows.find(r => !r.productName);
    if (unselectedRow) {
      toast.error("Please select a product model for all rows");
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      const newId = `L${Date.now()}`;
      
      // Load current leads
      let currentLeads = [];
      try {
        const saved = localStorage.getItem("leads_list");
        currentLeads = saved ? JSON.parse(saved) : [];
      } catch (err) {
        currentLeads = [];
      }

      const productsString = productRows.map(r => 
        r.quantity > 1 ? `${r.productName} (x${r.quantity})` : r.productName
      ).join(", ");
      
      const finalPrice = totalOfferedPrice || discountedPrice || totalMrp;

      // Prepend new lead item
      const newLeadItem = {
        sl: String(currentLeads.length + 1).padStart(2, "0"),
        id: newId,
        customer: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        product: productsString,
        followUp: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        status: "New",
        source: "Shared Lead Form"
      };

      const rowsDetailNotes = productRows.map(r => 
        `- ${r.productName} (Qty: ${r.quantity}): Unit MRP: ₹${r.mrp}, Row Total MRP: ₹${r.mrp * r.quantity}, Budget: ₹${r.offerPrice || "Catalog Default"}`
      ).join("\n");

      const newLeadDetail = {
        id: newId,
        customer: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        product: productsString,
        followUp: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        status: "New",
        source: "Shared Lead Form",
        dealValue: finalPrice,
        createdDate: new Date().toISOString().split("T")[0],
        notes: [
          {
            activity_id: `ACT-${newId}-${Date.now()}`,
            lead_id: newId,
            activity_type: "SYSTEM",
            action: "CREATED",
            description: `Lead self-submitted via Public Web Form. Products selected:\n${rowsDetailNotes}\nTotal Catalog MRP: ₹${totalMrp}. Discount applied: ${promoApplied ? `${discountPercent * 100}% (Code: ${promoCode})` : "None"}. Combined Value: ₹${finalPrice}.`,
            reference_type: "LEAD_SOURCE",
            reference_id: "Shared Lead Form",
            performed_by: "Customer",
            created_at: new Date().toLocaleString(),
          }
        ],
        quotations: [],
        tasks: [],
      };

      // Save back to storage
      const updatedLeads = [newLeadItem, ...currentLeads];
      localStorage.setItem("leads_list", JSON.stringify(updatedLeads));
      localStorage.setItem(`lead_${newId}`, JSON.stringify(newLeadDetail));

      setSubmittedLeadId(newId);
      setIsSubmitting(false);
      toast.success("Demo/Quote request submitted successfully!");
    }, 1200);
  };

  const handleReset = () => {
    setName("");
    setPhone("");
    setAddress("");
    setProductRows([{ id: "row-1", productName: "", mrp: 0, quantity: 1, offerPrice: "" }]);
    setPromoCode("");
    setNotes("");
    setSubmittedLeadId(null);
  };

  if (submittedLeadId) {
    const productsString = productRows.map(r => 
      r.quantity > 1 ? `${r.productName} (x${r.quantity})` : r.productName
    ).join(", ");
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 font-sans text-slate-800">
        <Card className="w-full max-w-lg border-slate-200 shadow-2xl bg-white animate-in zoom-in duration-300">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-4 ring-8 ring-emerald-100/50">
              <CheckCircle2 className="h-10 w-10 animate-bounce" />
            </div>
            <CardTitle className="text-2xl font-bold text-slate-900 tracking-tight">Request Submitted!</CardTitle>
            <CardDescription className="text-slate-500">
              Your inquiry has been logged. Our representative will contact you shortly.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3.5 text-sm">
              <div className="flex justify-between border-b border-slate-250/80 pb-2">
                <span className="text-slate-500 font-medium">Ticket ID</span>
                <span className="font-mono font-bold text-primary">{submittedLeadId}</span>
              </div>
              <div className="flex justify-between border-b border-slate-250/80 pb-2">
                <span className="text-slate-500 font-medium">Customer</span>
                <span className="font-semibold text-slate-800">{name}</span>
              </div>
              <div className="flex justify-between border-b border-slate-250/80 pb-2">
                <span className="text-slate-500 font-medium">Model(s) Selected</span>
                <span className="font-semibold text-slate-800 max-w-[240px] truncate text-right" title={productsString}>
                  {productsString}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Estimated Budget</span>
                <span className="font-bold text-emerald-600">
                  ₹{(totalOfferedPrice || discountedPrice || totalMrp).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <Button onClick={handleReset} className="w-full bg-primary hover:bg-primary/95 text-white font-semibold shadow-md">
                Submit Another Request
              </Button>
              <p className="text-center text-xs text-slate-400 font-medium">
                Powered by Service360 Enterprise CRM Hub
              </p>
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
              <Clock className="h-3.5 w-3.5 text-slate-450" />
              <span>Takes 2 min</span>
            </div>
          </div>
          <CardTitle className="text-2xl font-extrabold text-slate-900 tracking-tight">Request a Quote & Demo</CardTitle>
          <CardDescription className="text-slate-500 text-sm">
            Fill in your preferences, select purifier models, specify quantities, and enter offered budget details below.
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

                <div className="space-y-1.5">
                  <Label htmlFor="cust-phone" className="text-xs font-semibold text-slate-700">
                    Phone Number <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="cust-phone"
                    type="tel"
                    placeholder="Enter 10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-primary/50"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cust-address" className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  Installation Address <span className="text-rose-500">*</span>
                </Label>
                <Textarea
                  id="cust-address"
                  placeholder="Enter complete address details with pincode"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-primary/50 min-h-[60px] resize-none text-xs"
                  required
                />
              </div>
            </div>

            {/* Dynamic Product Selection List */}
            <div className="space-y-4 border-b border-slate-100 pb-5">
              <div className="text-sm font-bold text-slate-800 flex items-center gap-1">
                <ShoppingBag className="h-4 w-4 text-primary" />
                Purifier Model Selection
              </div>

              <div className="space-y-3">
                {productRows.map((row, index) => {
                  const rowSubtotal = row.mrp * row.quantity;
                  return (
                    <div key={row.id} className="flex flex-col md:flex-row md:items-end gap-3 p-3 bg-slate-50/50 border border-slate-100 rounded-lg animate-in slide-in-from-top-1 duration-155">
                      
                      {/* Model Select */}
                      <div className="flex-1 space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Product Model {productRows.length > 1 ? `#${index + 1}` : ""} <span className="text-rose-500">*</span>
                        </Label>
                        <Select 
                          value={row.productName} 
                          onValueChange={(val) => handleProductChange(row.id, val)}
                        >
                          <SelectTrigger className="bg-white border-slate-300 text-slate-900">
                            <SelectValue placeholder="Select Product Model" />
                          </SelectTrigger>
                          <SelectContent className="bg-white border-slate-200 text-slate-900">
                            {productDatabase.map((p) => (
                              <SelectItem key={p.name} value={p.name} className="hover:bg-slate-50 cursor-pointer">
                                {p.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Quantity input */}
                      <div className="w-full md:w-20 space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Qty
                        </Label>
                        <Input
                          type="number"
                          min="1"
                          value={row.quantity}
                          onChange={(e) => handleQuantityChange(row.id, e.target.value)}
                          className="bg-white border-slate-300 text-slate-900 focus:border-primary/50 text-xs h-9"
                        />
                      </div>

                      {/* Readonly Subtotal MRP */}
                      <div className="w-full md:w-36 space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Catalog MRP
                        </Label>
                        <div className="h-9 bg-slate-100 border border-slate-300 rounded-md px-3 flex items-center text-xs font-bold text-slate-550 select-none">
                          {row.mrp ? `₹${rowSubtotal.toLocaleString()}` : "Select model"}
                        </div>
                      </div>

                      {/* Offered Price */}
                      <div className="w-full md:w-40 space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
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

                      {/* Delete button (rendered only if > 1 row) */}
                      {productRows.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveRow(row.id)}
                          className="h-9 w-9 shrink-0 hover:bg-rose-50 hover:text-rose-600 text-slate-400 self-end md:mb-0"
                          title="Remove product row"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add Product Button */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddRow}
                className="w-full border-dashed border-slate-300 text-primary hover:bg-slate-50 flex items-center justify-center gap-1.5 h-10 mt-1 font-semibold text-xs"
              >
                <Plus className="h-4 w-4" />
                Add More Product
              </Button>
            </div>

            {/* Promo Code & Offered totals */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Promo input */}
              <div className="space-y-1.5">
                <Label htmlFor="cust-promo" className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-primary" />
                  Promo Code (Try: WELCOME20)
                </Label>
                <Input
                  id="cust-promo"
                  placeholder="Enter coupon code"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  className="bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-primary/50 uppercase"
                />
              </div>

              {/* Totals Summary widget */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-xs text-slate-650 flex flex-col justify-center">
                <div className="flex justify-between font-semibold">
                  <span>Total Catalog MRP:</span>
                  <span>₹{totalMrp.toLocaleString()}</span>
                </div>
                {promoApplied && (
                  <div className="flex justify-between font-semibold text-emerald-600">
                    <span>Coupon Save ({discountPercent * 100}%):</span>
                    <span>-₹{(totalMrp * discountPercent).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm text-slate-900 pt-1 border-t border-slate-200">
                  <span>Net Estimated Quote:</span>
                  <span className="text-primary">
                    ₹{(totalOfferedPrice || discountedPrice || totalMrp).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Promo Code Info message */}
            {promoApplied && totalMrp > 0 && (
              <div className="p-3 rounded-lg border border-emerald-250 bg-emerald-50/50 flex items-center justify-between text-xs text-emerald-800 animate-in slide-in-from-top-1 duration-200 font-medium">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Promo <strong>{promoCode.trim().toUpperCase()}</strong> Applied successfully!</span>
                </div>
              </div>
            )}

            {/* Special requirements / notes */}
            <div className="space-y-1.5">
              <Label htmlFor="cust-notes" className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5 text-primary" />
                Special Requirements or Service Time Prefs (Optional)
              </Label>
              <Textarea
                id="cust-notes"
                placeholder="Prefer call after 5 PM, request wall-mount installation, specific date preferences, etc."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-primary/50 min-h-[50px] resize-none text-xs"
              />
            </div>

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
    </div>
  );
}
