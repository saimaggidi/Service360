import { Link, useRouter, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/data-primitives";
import { toast } from "sonner";
import {
  ChevronLeft,
  Plus,
  Trash2,
  Save,
  User,
  Phone,
  Building,
  FileText,
  MapPin,
  Calendar,
  Percent,
  ArrowLeft,
} from "lucide-react";
import { quotations } from "@/lib/mock-data";

const productCatalog = [
  "Aqua Peral Copper RO+CAA",
  "Aqua Grand+ RO UV UF",
  "Aqua Bliss RO+UV",
  "Aqua Active Copper RO+UV",
  "Aqua Fresh EP RO+UV",
  "Commercial RO Plant 250 LPH",
  "Commercial RO Plant 500 LPH",
  "Industrial RO System 1000 LPH",
  "Whole House Automatic Water Softener",
  "Solar Water Heating System 300L",
];

// Map products to typical standard MRPs to make form entry faster and premium
const productMrpMap: Record<string, number> = {
  "Aqua Peral Copper RO+CAA": 24000,
  "Aqua Grand+ RO UV UF": 18500,
  "Aqua Bliss RO+UV": 15000,
  "Aqua Active Copper RO+UV": 16500,
  "Aqua Fresh EP RO+UV": 12500,
  "Commercial RO Plant 250 LPH": 185000,
  "Commercial RO Plant 500 LPH": 275000,
  "Industrial RO System 1000 LPH": 500000,
  "Whole House Automatic Water Softener": 45000,
  "Solar Water Heating System 300L": 65000,
};

const defaultLeadRows = [
  {
    id: "L1",
    sl: "01",
    customer: "Krishna",
    phone: "9182029042",
    address: "F-NO: 101, SAI SHAKTI TOWERS, GOWTHAM NAGAR, GOWTHAM NAGAR, NIZAMABAD, 503165 Gowtham Nagar",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "01/01/2026",
    status: "Interested",
  },
  {
    id: "L2",
    sl: "02",
    customer: "Ramesh Kumar",
    phone: "9848012345",
    address: "H-NO: 4-2-88, HANUMAN NAGAR, KHAMMAM, 507002 Hanuman Nagar",
    product: "Aqua Grand+ RO UV UF",
    followUp: "05/01/2026",
    status: "Quotation Shared",
  },
  {
    id: "L3",
    sl: "03",
    customer: "Suresh Reddy",
    phone: "9701234567",
    address: "PLOT 12, JUBILEE HILLS, ROAD NO 5, HYDERABAD, 500033 Jubilee Hills",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "08/01/2026",
    status: "Follow-up",
  },
  {
    id: "L4",
    sl: "04",
    customer: "Lakshmi Devi",
    phone: "9963321100",
    address: "D.NO 22-15, GANDHI STREET, WARANGAL, 506002 Gandhi Nagar",
    product: "Aqua Bliss RO+UV",
    followUp: "10/01/2026",
    status: "Converted",
  },
  {
    id: "L5",
    sl: "05",
    customer: "Ravi Teja",
    phone: "9885544332",
    address: "H.NO 5-6-77, SR NAGAR, KARIMNAGAR, 505001 SR Nagar",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "12/01/2026",
    status: "Interested",
  },
  {
    id: "L6",
    sl: "06",
    customer: "Anitha Rao",
    phone: "9440011223",
    address: "FLAT 202, PRASHANTH RESIDENCY, NIZAMABAD, 503001 Khaleelwadi",
    product: "Aqua Grand+ RO UV UF",
    followUp: "15/01/2026",
    status: "Not Interested",
  },
  {
    id: "L7",
    sl: "07",
    customer: "Prakash M.",
    phone: "9391122334",
    address: "PLOT 45, INDUSTRIAL AREA, MEDAK, 502110 IDA Medak",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "18/01/2026",
    status: "Quotation Shared",
  },
  {
    id: "L8",
    sl: "08",
    customer: "Sridevi",
    phone: "9866778899",
    address: "H.NO 12-3-45, MAIN ROAD, ADILABAD, 504001 Main Road",
    product: "Aqua Bliss RO+UV",
    followUp: "20/01/2026",
    status: "Follow-up",
  },
];

const initialLeads = [
  {
    id: "L1",
    customer: "Krishna",
    phone: "9182029042",
    address: "F-NO: 101, SAI SHAKTI TOWERS, GOWTHAM NAGAR, NIZAMABAD, 503165 Gowtham Nagar",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "2026-01-01 10:00 AM",
    status: "Interested" as const,
    source: "Website Form",
    dealValue: 24000,
    createdDate: "2025-12-20",
    notes: [
      { id: 1, type: "system", content: "Lead created via Website Form.", date: "2025-12-20 10:15 AM" },
      { id: 2, type: "call", content: "Called customer, interested in demo on 1st Jan.", date: "2025-12-22 04:30 PM" },
    ],
    quotations: [] as any[],
  },
  {
    id: "L2",
    customer: "Ramesh Kumar",
    phone: "9848012345",
    address: "H-NO: 4-2-88, HANUMAN NAGAR, KHAMMAM, 507002 Hanuman Nagar",
    product: "Aqua Grand+ RO UV UF",
    followUp: "2026-01-05 11:30 AM",
    status: "Quotation Shared" as const,
    source: "Customer Referral",
    dealValue: 18500,
    createdDate: "2025-12-22",
    notes: [
      { id: 1, type: "system", content: "Lead created from Customer Referral.", date: "2025-12-22 11:00 AM" },
      { id: 2, type: "system", content: "Shared quotation QT-8091 for Aqua Grand+.", date: "2025-12-24 02:15 PM" },
    ],
    quotations: [
      { id: "QT-8091", amount: 18500, date: "2025-12-24", status: "Sent" },
    ],
  },
  {
    id: "L3",
    customer: "Suresh Reddy",
    phone: "9701234567",
    address: "PLOT 12, JUBILEE HILLS, ROAD NO 5, HYDERABAD, 500033 Jubilee Hills",
    product: "Aqua Peral Copper RO+CAA",
    followUp: "2026-01-08 06:00 PM",
    status: "Follow-up" as const,
    source: "Social Media",
    dealValue: 24000,
    createdDate: "2025-12-23",
    notes: [
      { id: 1, type: "system", content: "Lead created via Instagram Campaign.", date: "2025-12-23 09:20 AM" },
      { id: 2, type: "note", content: "Customer requested callbacks only after 6 PM.", date: "2025-12-24 06:10 PM" },
    ],
    quotations: [] as any[],
  },
];

type QuotationSearch = {
  leadId?: string;
  name?: string;
  phone?: string;
  address?: string;
  source?: string;
  referrerName?: string;
  referrerPhone?: string;
  product?: string;
  dealValue?: string | number;
};



type ItemRow = {
  product: string;
  quantity: number;
  mrp: number;
  offerPrice: number;
};

export function NewQuotationPage() {
  const router = useRouter();
  const search: any = useSearch({ strict: false }) || {};

  // Customer & Lead Details
  const [customerName, setCustomerName] = useState(search.name || "");
  const [customerPhone, setCustomerPhone] = useState(search.phone || "");
  const [leadSource, setLeadSource] = useState(() => {
    if (search.source) {
      if (search.source.startsWith("Referral:")) return "Reference Person";
      return search.source;
    }
    return "WhatsApp";
  });
  const [referrerName, setReferrerName] = useState(() => {
    if (search.referrerName) return search.referrerName;
    if (search.source && search.source.startsWith("Referral:")) {
      return search.source.replace("Referral:", "").trim();
    }
    return "";
  });
  const [referrerPhone, setReferrerPhone] = useState(search.referrerPhone || "");
  const [address, setAddress] = useState(search.address || "");
  const [quoteDate, setQuoteDate] = useState(new Date().toISOString().split("T")[0]);
  const [validUntil, setValidUntil] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30); // 30 days validity default
    return d.toISOString().split("T")[0];
  });

  // GST settings
  const [gstOption, setGstOption] = useState<"Included" | "Excluded">("Excluded");
  const [gstPercent, setGstPercent] = useState("18");

  // Terms & Conditions note
  const [terms, setTerms] = useState(
    "1. Tax Invoice will be generated upon completion of services.\n2. Interest at 18% per annum will be charged on all delayed payments.\n3. Manufacturer warranties apply directly as per standard terms."
  );

  // Line Items with negotiated dealValue support
  const [items, setItems] = useState<ItemRow[]>(() => {
    if (search.product) {
      const rawProds = search.product.split(",").map((p: any) => p.trim()).filter(Boolean);
      if (rawProds.length > 0) {
        const parsedItems = rawProds.map((rawName: string) => {
          let name = rawName;
          let qty = 1;
          const match = rawName.match(/^(.*?)\s*\(x(\d+)\)$/);
          if (match) {
            name = match[1].trim();
            qty = parseInt(match[2], 10) || 1;
          }
          const standardProduct = productCatalog.find((p: string) => p.toLowerCase() === name.toLowerCase()) || name;
          const mrp = productMrpMap[standardProduct] || 20000;
          return {
            product: standardProduct,
            quantity: qty,
            mrp: mrp,
          };
        });

        const totalMrp = parsedItems.reduce((sum: number, item: { mrp: number; quantity: number }) => sum + (item.mrp * item.quantity), 0);
        const targetDealVal = search.dealValue ? Number(search.dealValue) : null;
        const discountRatio = (targetDealVal && targetDealVal > 0 && totalMrp > 0)
          ? targetDealVal / totalMrp
          : null;

        return parsedItems.map((item: { product: string; quantity: number; mrp: number }) => ({
          ...item,
          offerPrice: discountRatio !== null
            ? Math.round(item.mrp * discountRatio)
            : Math.max(0, item.mrp - (item.mrp >= 100000 ? 10000 : 2000)),
        }));
      }
    }
    return [
      { product: productCatalog[0], quantity: 1, mrp: productMrpMap[productCatalog[0]], offerPrice: productMrpMap[productCatalog[0]] - 2000 }
    ];
  });

  const handleAddItemRow = () => {
    const nextProd = productCatalog[items.length % productCatalog.length];
    setItems([
      ...items,
      { product: nextProd, quantity: 1, mrp: productMrpMap[nextProd], offerPrice: productMrpMap[nextProd] - 2000 }
    ]);
  };

  const handleRemoveItemRow = (index: number) => {
    if (items.length === 1) {
      toast.warning("Please keep at least one quotation line item");
      return;
    }
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleUpdateItem = (index: number, key: keyof ItemRow, val: any) => {
    const updated = [...items];
    
    if (key === "product") {
      const prodName = val as string;
      updated[index] = {
        ...updated[index],
        product: prodName,
        mrp: productMrpMap[prodName] || 15000,
        offerPrice: (productMrpMap[prodName] || 15000) - 2000,
      };
    } else {
      updated[index] = {
        ...updated[index],
        [key]: val,
      };
    }
    setItems(updated);
  };

  // Calculations
  const subtotal = items.reduce((acc, x) => acc + (x.quantity * x.offerPrice), 0);
  const gstRateNum = gstOption === "Excluded" ? (Number(gstPercent) || 18) : 0;
  const totalTax = Math.floor((subtotal * gstRateNum) / 100);
  const grandTotal = subtotal + totalTax;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName.trim()) {
      toast.error("Customer Name is required");
      return;
    }
    if (!customerPhone.trim()) {
      toast.error("Customer Phone is required");
      return;
    }

    // Generate quotation ID
    const newQuoteId = `QT-${Math.floor(8000 + Math.random() * 1999)}`;

    const newQuotation = {
      id: newQuoteId,
      customer: customerName.trim(),
      phone: customerPhone.trim(),
      address: address.trim(),
      source: leadSource,
      referrerName: leadSource === "Reference Person" ? referrerName.trim() : "",
      referrerPhone: leadSource === "Reference Person" ? referrerPhone.trim() : "",
      date: quoteDate,
      validUntil: validUntil,
      amount: grandTotal,
      status: "Sent",
      gstOption,
      gstPercent: Number(gstPercent) || 18,
      terms: terms.trim(),
      itemsList: items.map(x => ({
        name: x.product,
        qty: x.quantity,
        rate: x.offerPrice,
        mrp: x.mrp,
        total: x.quantity * x.offerPrice,
      })),
    };

    // Save quotation directly and save to list
    if (typeof window !== "undefined") {
      localStorage.setItem(`quotation_${newQuoteId}`, JSON.stringify(newQuotation));

      const savedList = localStorage.getItem("quotations_list");
      let list = savedList ? JSON.parse(savedList) : [...quotations];
      list.unshift({
        id: newQuoteId,
        customer: customerName.trim(),
        date: quoteDate,
        items: items.length,
        amount: grandTotal,
        validity: validUntil,
        status: "Sent",
      });
      localStorage.setItem("quotations_list", JSON.stringify(list));

      // CRM LEAD SYNCHRONIZER
      const savedLeads = localStorage.getItem("leads_list");
      let leads = savedLeads ? JSON.parse(savedLeads) : defaultLeadRows;

      const existingLeadIdx = leads.findIndex((x: any) => 
        (search.leadId && x.id === search.leadId) || 
        (!search.leadId && x.phone === customerPhone.trim())
      );
      const selectedProductsStr = items.map(x => x.product).join(", ");
      
      const newLeadQuoteEntry = {
        id: newQuoteId,
        amount: grandTotal,
        date: quoteDate,
        status: "Sent",
      };

      if (existingLeadIdx !== -1) {
        // 1. Update existing lead profile
        const targetLeadId = leads[existingLeadIdx].id;
        const savedLeadDetails = localStorage.getItem(`lead_${targetLeadId}`);
        let leadDetails = savedLeadDetails ? JSON.parse(savedLeadDetails) : null;

        if (!leadDetails) {
          // Find in mock details or construct fallback
          const mockDetail = initialLeads.find(x => x.id === targetLeadId);
          if (mockDetail) {
            leadDetails = { ...mockDetail };
          } else {
            const rowData = leads[existingLeadIdx];
            leadDetails = {
              id: targetLeadId,
              customer: rowData.customer,
              phone: rowData.phone,
              address: rowData.address,
              product: rowData.product,
              followUp: rowData.followUp || "—",
              status: rowData.status,
              source: "Database Import",
              dealValue: grandTotal,
              createdDate: quoteDate,
              notes: [{ id: 1, type: "system", content: "Lead details initialized.", date: new Date().toLocaleString() }],
              quotations: [],
            };
          }
        }

        // Merge products
        const currentProds = leadDetails.product ? leadDetails.product.split(",").map((p: any) => p.trim()) : [];
        items.forEach(x => {
          if (!currentProds.includes(x.product)) {
            currentProds.push(x.product);
          }
        });

        leadDetails = {
          ...leadDetails,
          product: currentProds.join(", "),
          dealValue: grandTotal,
          status: "Quotation Shared",
          quotations: [...(leadDetails.quotations || []), newLeadQuoteEntry],
          notes: [
            {
              activity_id: `ACT-${targetLeadId}-${Date.now()}`,
              lead_id: targetLeadId,
              activity_type: "QUOTATION",
              action: "CREATED",
              description: `Generated quotation ${newQuoteId} for ₹${grandTotal.toLocaleString("en-IN")}.`,
              reference_type: "QUOTATION",
              reference_id: newQuoteId,
              performed_by: "USER_ID",
              created_at: new Date().toLocaleString(),
            },
            ...leadDetails.notes,
          ]
        };

        // Save detail and list row
        localStorage.setItem(`lead_${targetLeadId}`, JSON.stringify(leadDetails));
        leads[existingLeadIdx] = {
          ...leads[existingLeadIdx],
          product: leadDetails.product,
          status: "Quotation Shared",
          followUp: leadDetails.followUp,
        };
      } else {
        // 2. Auto-generate new Lead CRM Profile
        const autoLeadId = `L-${Math.floor(1000 + Math.random() * 9000)}`;
        const leadSourceFormatted = leadSource === "Reference Person" ? `Referral: ${referrerName}` : leadSource;
        
        const newLeadDetails = {
          id: autoLeadId,
          customer: customerName.trim(),
          phone: customerPhone.trim(),
          address: address.trim(),
          product: selectedProductsStr,
          followUp: "—",
          status: "Quotation Shared" as const,
          source: leadSourceFormatted,
          dealValue: grandTotal,
          createdDate: quoteDate,
          notes: [
            {
              activity_id: `ACT-${autoLeadId}-${Date.now()}`,
              lead_id: autoLeadId,
              activity_type: "SYSTEM",
              action: "CREATED",
              description: `Lead auto-created via quotation ${newQuoteId} generation.`,
              reference_type: "QUOTATION",
              reference_id: newQuoteId,
              performed_by: "System",
              created_at: new Date().toLocaleString(),
            }
          ],
          quotations: [newLeadQuoteEntry],
        };

        localStorage.setItem(`lead_${autoLeadId}`, JSON.stringify(newLeadDetails));
        leads.unshift({
          id: autoLeadId,
          sl: String(leads.length + 1).padStart(2, "0"),
          customer: customerName.trim(),
          phone: customerPhone.trim(),
          address: address.trim(),
          product: selectedProductsStr,
          followUp: "—",
          status: "Quotation Shared",
        });
      }
      localStorage.setItem("leads_list", JSON.stringify(leads));
    }

    toast.success(`Quotation ${newQuoteId} created successfully!`);
    
    // Redirect to view invoice template page
    router.navigate({
      to: "/quotations/$id",
      params: { id: newQuoteId },
    });
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-6 max-w-4xl mx-auto py-2 animate-in fade-in duration-200">
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/10 p-4 rounded-xl border">
          <div className="flex items-center gap-3">
            <Link
              to="/quotations"
              className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border shadow-sm bg-background"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl font-black tracking-tight">Create Quotation Estimate</h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Build dynamic client proposals, calculate taxes, and automatically register leads.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-6">

        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Section 1: Customer Profile Details */}
          <Card className="border shadow-sm">
            <CardHeader className="bg-muted/40 border-b py-3 px-4">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Customer Contact Details
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Customer/Company Name" required>
                  <Input
                    placeholder="Enter Name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                  />
                </Field>

                <Field label="Customer Phone Number" required>
                  <Input
                    placeholder="Enter 10-digit Phone"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    required
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Lead Source" required>
                  <select
                    value={leadSource}
                    onChange={(e) => setLeadSource(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer"
                  >
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="Instagram">Instagram</option>
                    <option value="Reference Person">Reference Person</option>
                  </select>
                </Field>

                <Field label="Quotation Date" required>
                  <Input
                    type="date"
                    value={quoteDate}
                    onChange={(e) => setQuoteDate(e.target.value)}
                    required
                  />
                </Field>
              </div>

              {/* Conditional Referrer details */}
              {leadSource === "Reference Person" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border p-3 rounded-lg bg-muted/30 animate-in fade-in duration-200">
                  <Field label="Referrer Name" required>
                    <Input
                      placeholder="Name of Referrer"
                      value={referrerName}
                      onChange={(e) => setReferrerName(e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Referrer Phone" required>
                    <Input
                      placeholder="Phone of Referrer"
                      value={referrerPhone}
                      onChange={(e) => setReferrerPhone(e.target.value)}
                      required
                    />
                  </Field>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Validity Date" required>
                  <Input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    required
                  />
                </Field>
                <Field label="Address" required>
                  <Input
                    placeholder="Billing/Installation Address details"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                  />
                </Field>
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Items Table */}
          <Card className="border shadow-sm">
            <CardHeader className="bg-muted/40 border-b py-3 px-4">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Line Items
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="overflow-x-auto border rounded-lg">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-muted/50 border-b text-left font-bold text-muted-foreground">
                      <th className="p-3 w-10 text-center">#</th>
                      <th className="p-3">Product Name</th>
                      <th className="p-3 w-20 text-center">Qty</th>
                      <th className="p-3 w-28 text-right">MRP (₹)</th>
                      <th className="p-3 w-28 text-right">Offer Price (₹)</th>
                      <th className="p-3 w-28 text-right">Total (₹)</th>
                      <th className="p-3 w-10 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {items.map((row, idx) => (
                      <tr key={idx} className="hover:bg-muted/10">
                        <td className="p-3 text-center text-muted-foreground font-medium">{idx + 1}</td>
                        <td className="p-3">
                          <select
                            value={row.product}
                            onChange={(e) => handleUpdateItem(idx, "product", e.target.value)}
                            className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-xs shadow-sm focus-visible:outline-none cursor-pointer"
                          >
                            {productCatalog.map((p) => (
                              <option key={p} value={p}>{p}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3">
                          <Input
                            type="number"
                            min="1"
                            value={row.quantity}
                            onChange={(e) => handleUpdateItem(idx, "quantity", Math.max(1, Number(e.target.value)))}
                            className="h-9 text-center text-xs"
                          />
                        </td>
                        <td className="p-3">
                          <Input
                            type="number"
                            value={row.mrp}
                            onChange={(e) => handleUpdateItem(idx, "mrp", Math.max(0, Number(e.target.value)))}
                            className="h-9 text-right text-xs"
                          />
                        </td>
                        <td className="p-3">
                          <Input
                            type="number"
                            value={row.offerPrice}
                            onChange={(e) => handleUpdateItem(idx, "offerPrice", Math.max(0, Number(e.target.value)))}
                            className="h-9 text-right text-xs"
                          />
                        </td>
                        <td className="p-3 text-right font-semibold text-slate-800">
                          ₹ {(row.quantity * row.offerPrice).toLocaleString("en-IN")}
                        </td>
                        <td className="p-3 text-center">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveItemRow(idx)}
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddItemRow}
                className="gap-1 font-bold"
              >
                <Plus className="h-4 w-4" />
                Add Item Row
              </Button>
            </CardContent>
          </Card>

          {/* Section 3: GST Settings & Summaries */}
          <Card className="border shadow-sm">
            <CardHeader className="bg-muted/40 border-b py-3 px-4">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Percent className="h-4 w-4 text-primary" />
                Tax Options & Calculations
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                
                {/* Left: GST select & inputs */}
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-foreground block">GST Configuration</label>
                    <div className="flex rounded-md border p-0.5 bg-muted/40 text-xs w-48">
                      <button
                        type="button"
                        onClick={() => setGstOption("Included")}
                        className={`flex-1 py-1.5 rounded-sm cursor-pointer transition-all text-center font-bold ${
                          gstOption === "Included" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Included GST
                      </button>
                      <button
                        type="button"
                        onClick={() => setGstOption("Excluded")}
                        className={`flex-1 py-1.5 rounded-sm cursor-pointer transition-all text-center font-bold ${
                          gstOption === "Excluded" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Excluded GST
                      </button>
                    </div>
                  </div>

                  {gstOption === "Excluded" && (
                    <Field label="GST Rate Percentage (%)">
                      <Input
                        type="number"
                        placeholder="18"
                        value={gstPercent}
                        onChange={(e) => setGstPercent(e.target.value)}
                        className="w-24 text-xs h-9"
                      />
                    </Field>
                  )}

                  <Field label="Quotation Notes / Terms & Conditions">
                    <Textarea
                      placeholder="Terms of payment, dispatch, warranty rules..."
                      value={terms}
                      onChange={(e) => setTerms(e.target.value)}
                      rows={3}
                      className="text-xs leading-relaxed"
                    />
                  </Field>
                </div>

                {/* Right: Calculations Summary */}
                <div className="border rounded-lg p-4 bg-muted/10 space-y-3">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block border-b pb-1">SUMMARY DETAILS</span>
                  
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">Subtotal (Net Amount)</span>
                    <span className="font-bold text-slate-800">₹ {subtotal.toLocaleString("en-IN")}</span>
                  </div>

                  {gstOption === "Excluded" && (
                    <>
                      <div className="flex justify-between items-center text-xs text-muted-foreground pl-2">
                        <span>CGST @ {(Number(gstPercent) || 18) / 2}%</span>
                        <span>₹ {Math.floor(totalTax / 2).toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs text-muted-foreground pl-2">
                        <span>SGST @ {(Number(gstPercent) || 18) / 2}%</span>
                        <span>₹ {(totalTax - Math.floor(totalTax / 2)).toLocaleString("en-IN")}</span>
                      </div>
                    </>
                  )}

                  <div className="flex justify-between items-center text-xs pt-1 border-t">
                    <span className="text-muted-foreground">Tax Status</span>
                    <span className="font-semibold text-slate-700">{gstOption === "Included" ? "Tax Included" : "GST Excluded"}</span>
                  </div>

                  <div className="flex justify-between items-center text-sm pt-2 border-t font-black text-slate-900">
                    <span>Grand Total</span>
                    <span className="text-primary text-base">₹ {grandTotal.toLocaleString("en-IN")}</span>
                  </div>
                </div>

              </div>

            </CardContent>
          </Card>

          {/* Form Actions footer */}
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              asChild
              className="cursor-pointer font-bold"
            >
              <Link to="/quotations">
                Cancel
              </Link>
            </Button>
            
            <Button
              type="submit"
              className="font-bold gap-1.5 cursor-pointer px-6"
            >
              <Save className="h-4 w-4" />
              Save Quotation
            </Button>
          </div>

        </form>
      </div>
      </div>
    </AppShell>
  );
}
