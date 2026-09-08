import React, { useState } from "react";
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
  Smartphone,
  MapPin,
  User,
  ShieldCheck,
  ShoppingBag,
  Plus,
  Trash2,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  X,
  Eye
} from "lucide-react";
import { leadService } from "../services/lead.service";

const productDatabase = [
  {
    name: "Aqua Peral Copper RO+CAA",
    mrp: 18500,
    description: "Advanced active copper charger with alkaline pH balancing booster.",
    badge: "Best Seller",
    images: [
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "RO + UV + UF + CAA" },
      { label: "Storage Capacity", value: "8 Litres" },
    ]
  },
  {
    name: "Aqua Grand+ RO UV UF",
    mrp: 16000,
    description: "Double purification technology with active mineral retention control.",
    badge: "Popular",
    images: [
      "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80",
    ],
    specs: [
      { label: "Purification Tech", value: "RO + UV + UF" },
      { label: "Storage Capacity", value: "9 Litres" },
    ]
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
    ]
  }
];

export function PublicLeadFormPage() {
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(productDatabase[0].name);
  const [notes, setNotes] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim()) {
      toast.error("Please enter your Name and Mobile Number");
      return;
    }

    leadService.createLead({
      customerName,
      phone,
      address,
      productInterest: selectedProduct,
      followUpDate: "—",
      status: "New",
      source: "Website",
      notes,
    });

    setIsSubmitted(true);
    toast.success("Inquiry submitted successfully!");
  };

  if (isSubmitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <Card className="max-w-md w-full p-6 text-center space-y-4">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold">Thank You, {customerName}!</h2>
          <p className="text-sm text-slate-600">
            Your quote and demo request for <span className="font-semibold text-slate-800">{selectedProduct}</span> has been received. Our team will contact you at <span className="font-mono font-medium">{phone}</span> shortly.
          </p>
          <Button className="w-full" onClick={() => setIsSubmitted(false)}>
            Submit Another Request
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Product Quote & Free Demo Request</h1>
          <p className="text-sm text-slate-600">Get customized pricing, official brochure, and doorstep installation consultation.</p>
        </div>

        <Card className="p-6 shadow-md border-slate-200">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Your Full Name *</Label>
              <Input
                placeholder="Enter full name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Mobile Number *</Label>
              <Input
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Select Product Interest</Label>
              <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {productDatabase.map((p) => (
                    <SelectItem key={p.name} value={p.name}>
                      {p.name} — ₹{p.mrp.toLocaleString()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Installation Address / Locality</Label>
              <Input
                placeholder="Door No, Street, City"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Additional Notes / Inquiry Details</Label>
              <Textarea
                placeholder="Specific requirements, preferred callback time..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="text-xs min-h-[80px]"
              />
            </div>

            <Button type="submit" className="w-full h-10 text-sm font-semibold">
              <Sparkles className="h-4 w-4 mr-2" />
              Request Official Quote & Demo
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
