import { Link, useRouter, useParams, useLoaderData } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  ArrowLeft,
  Printer,
  Send,
  CheckCircle,
  XCircle,
  FileText,
  Building,
  Mail,
  Phone,
  Calendar,
  Globe,
  IndianRupee,
  Share2,
  Copy,
  MessageSquare,
  X,
  User,
  ExternalLink,
  CreditCard,
  Smartphone,
  Pencil,
  Loader2,
} from "lucide-react";
import { quotations } from "@/lib/mock-data";
import { useCompanyBranding, UpiPaymentQrBox } from "@/features/settings";
import { quotationService } from "../services/quotation.service";
import { formatDateISO, toSafeDate } from "@/lib/date-utils";

// Helper function to return detailed items for mock quotes
const getMockItems = (id: string, amount: number) => {
  if (id === "QT-5501") {
    return [
      { name: "Industrial RO Water Purifier System - 500 LPH", qty: 1, rate: 200000, total: 200000 },
      { name: "Pre-Filter Sand & Carbon Vessel Kit", qty: 2, rate: 15000, total: 30000 },
      { name: "On-Site Installation & Piping Services", qty: 1, rate: 15000, total: 15000 },
    ];
  }
  if (id === "QT-5502") {
    return [
      { name: "Aqua Grand+ RO UV UF Purifier", qty: 4, rate: 14000, total: 56000 },
      { name: "Booster Pump Kit", qty: 4, rate: 3000, total: 12000 },
    ];
  }
  if (id === "QT-5503") {
    return [
      { name: "Commercial RO System - 1000 LPH", qty: 1, rate: 850000, total: 850000 },
      { name: "Water Softener Unit - Automatic", qty: 2, rate: 100000, total: 200000 },
      { name: "Annual Maintenance Contract Package", qty: 1, rate: 70000, total: 70000 },
    ];
  }
  if (id === "QT-5504") {
    return [
      { name: "Multi-stage Filtration System", qty: 2, rate: 150000, total: 300000 },
      { name: "UV Sterilizer Unit", qty: 2, rate: 35000, total: 70000 },
      { name: "Replacement Filters Set", qty: 11, rate: 2000, total: 22000 },
    ];
  }
  if (id === "QT-5505") {
    return [
      { name: "Aqua Bliss RO+UV Purifier", qty: 5, rate: 15000, total: 75000 },
      { name: "Filter Replacement Cartridges", qty: 7, rate: 2000, total: 14000 },
    ];
  }
  if (id === "QT-5506") {
    return [
      { name: "Industrial RO Water Purifier System - 2000 LPH", qty: 2, rate: 750000, total: 1500000 },
      { name: "High Pressure Pump Setup", qty: 2, rate: 120000, total: 240000 },
      { name: "Digital TDS Monitoring Panel", qty: 3, rate: 35000, total: 105000 },
    ];
  }

  // Fallback for dynamically generated lead quotes
  const itemRate = Math.floor(amount * 0.85);
  const serviceRate = amount - itemRate;
  return [
    { name: "Aqua Peral RO+UV System Unit", qty: 1, rate: itemRate, total: itemRate },
    { name: "Standard Piping & Commissioning Installation", qty: 1, rate: serviceRate, total: serviceRate }
  ];
};



const statusToneMap: Record<string, StatusTone> = {
  Approved: "success",
  Rejected: "destructive",
  Draft: "muted",
  Sent: "info",
  "Converted to Sale": "success",
};

export interface QuotationDetailItem {
  id?: string;
  name: string;
  qty: number;
  rate: number;
  total: number;
  mrp?: number;
  hsn?: string;
  discount?: string | number;
  discountAmount?: number;
  discountPercent?: number;
  discountType?: "percent" | "amount";
  discountValue?: number;
  gstRate?: number;
  taxableAmount?: number;
  taxAmount?: number;
}

export interface QuotationDetailData {
  id: string;
  apiId?: string;
  code?: string;
  quoteId?: string;
  quotationNumber?: string;
  title?: string;
  customer: string;
  customerId?: string;
  customerPhone?: string;
  phone?: string;
  email?: string;
  address?: string;
  date: string;
  validUntil: string;
  validity?: string;
  status: string;
  leadId?: string;
  leadSource?: string;
  leadSourceId?: string;
  referrerName?: string;
  referrerPhone?: string;
  amount?: number;
  subtotal?: number;
  netTaxableAmount?: number;
  taxAmount?: number;
  totalAmount?: number;
  grossAmount?: number;
  discountAmount?: number;
  discountPercent?: number;
  roundOff?: number;
  gstOption?: "Included" | "Excluded" | string;
  supplyType?: "intra" | "inter" | string;
  gstPercent?: number | string;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  terms?: string;
  notes?: string;
  itemsList?: QuotationDetailItem[];
  items?: number | QuotationDetailItem[];
}

export function QuotationDetailPage() {
  const loaderData = useLoaderData({ strict: false }) as { quoteId?: string } | undefined;
  const quoteId = loaderData?.quoteId || "";
  const router = useRouter();
  const { branding } = useCompanyBranding();

  const [quote, setQuote] = useState<QuotationDetailData | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadQuotation() {
      // 1. Try loading from live backend API first
      try {
        const live = await quotationService.getQuotationById(quoteId);
        if (live && isMounted) {
          const detailData: QuotationDetailData = {
            id: live.code || live.id,
            apiId: live.id,
            code: live.code,
            customer: live.customerName,
            customerPhone: live.customerPhone,
            phone: live.customerPhone,
            customerId: live.customerId || undefined,
            address: live.address || undefined,
            date: formatDateISO(toSafeDate(live.quoteDate) || new Date()),
            validUntil: formatDateISO(toSafeDate(live.validUntil) || new Date()),
            amount: live.grandTotal,
            subtotal: live.grossMrp,
            grossAmount: live.grossMrp,
            netTaxableAmount: live.netTaxableAmount,
            taxAmount: live.taxAmount,
            discountAmount: (live.itemDiscountAmount || 0) + (live.overallDiscountAmount || 0),
            cgstAmount: live.cgstAmount,
            sgstAmount: live.sgstAmount,
            igstAmount: live.igstAmount,
            roundOff: live.roundOff,
            status: live.status?.name || "Draft",
            leadSource: live.leadSource?.name,
            leadSourceId: live.leadSource?.id,
            leadId: live.leadId || undefined,
            referrerName: live.referrerName || undefined,
            referrerPhone: live.referrerPhone || undefined,
            gstOption: live.gstOption === "included" ? "Included" : "Excluded",
            itemsList: (live.items || []).map((it) => ({
              id: it.id,
              name: it.productName,
              qty: it.quantity,
              rate: it.offerPrice,
              mrp: it.mrp,
              hsn: it.hsn,
              discountType: it.discountType,
              discountValue: it.discountValue,
              discountAmount: it.discountAmount,
              discountPercent: it.discountPercent,
              gstRate: it.gstRate,
              taxableAmount: it.taxableAmount,
              taxAmount: it.taxAmount,
              total: it.lineTotal,
            })),
          };
          setQuote(detailData);
          return;
        }
      } catch (err: unknown) {
        // Fallback to local storage or cache
      }

      if (!isMounted) return;

      // 2. Try finding directly in quotations local storage key
      if (typeof window !== "undefined") {
        const savedQuote = localStorage.getItem(`quotation_${quoteId}`);
        if (savedQuote) {
          const parsed = JSON.parse(savedQuote);
          if (!parsed.itemsList) {
            parsed.itemsList = getMockItems(quoteId, parsed.amount || 0);
          }
          setQuote(parsed);
          return;
        }

        const savedList = localStorage.getItem("quotations_list");
        if (savedList) {
          const list = JSON.parse(savedList);
          const found = list.find((q: { id?: string; code?: string; apiId?: string }) => q.id === quoteId || q.code === quoteId || q.apiId === quoteId);
          if (found) {
            setQuote({
              ...found,
              validUntil: found.validity || "30 days",
              itemsList: found.itemsList || getMockItems(quoteId, found.amount || 0),
              gstOption: found.gstOption || "Excluded",
              gstPercent: found.gstPercent || 18,
            });
            return;
          }
        }
      }

      // 3. Try finding in mock list
      const foundMock = quotations.find((q) => q.id === quoteId);
      if (foundMock) {
        setQuote({
          ...foundMock,
          validUntil: foundMock.validity !== "—" ? foundMock.validity : "30 days",
          itemsList: getMockItems(quoteId, foundMock.amount),
          gstOption: "Excluded",
          gstPercent: 18,
        });
        return;
      }

      // 4. Scan leads in local storage
      if (typeof window !== "undefined") {
        let foundLocal = false;
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith("lead_")) {
            try {
              const leadData = JSON.parse(localStorage.getItem(key) || "");
              if (leadData.quotations) {
                const q = leadData.quotations.find((x: { id?: string }) => x.id === quoteId);
                if (q) {
                  setQuote({
                    id: q.id,
                    customer: leadData.customer,
                    phone: leadData.phone,
                    address: leadData.address,
                    date: q.date,
                    amount: q.amount,
                    status: q.status || "Sent",
                    validUntil: "15 days",
                    itemsList: getMockItems(quoteId, q.amount),
                    gstOption: "Excluded",
                    gstPercent: 18,
                  });
                  foundLocal = true;
                  break;
                }
              }
            } catch (e) {
              console.error(e);
            }
          }
        }
        
        if (!foundLocal) {
          // Build a fallback if not found anywhere
          setQuote({
            id: quoteId,
            customer: "Walk-in Lead Prospect",
            date: new Date().toISOString().split("T")[0],
            amount: 25000,
            status: "Draft",
            validUntil: "30 days",
            itemsList: getMockItems(quoteId, 25000),
            gstOption: "Excluded",
            gstPercent: 18,
          });
        }
      }
    }

    loadQuotation();
    return () => {
      isMounted = false;
    };
  }, [quoteId]);

  useEffect(() => {
    if (!quote) return;
    if (quote.leadId) return;

    let resolvedLeadId = "";
    if (typeof window !== "undefined") {
      // 1. Scan leads in local storage
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("lead_")) {
          try {
            const leadData = JSON.parse(localStorage.getItem(key) || "");
            const hasQuote = leadData.quotations?.some((q: { id?: string }) => q.id === quoteId) || leadData.customer === quote.customer;
            if (hasQuote) {
              resolvedLeadId = leadData.id;
              break;
            }
          } catch (e) {}
        }
      }

      // 2. If still not found, check existing leads in localStorage "leads_list"
      if (!resolvedLeadId) {
        const savedLeadsList = localStorage.getItem("leads_list");
        if (savedLeadsList) {
          const leadsList = JSON.parse(savedLeadsList);
          const matchingLead = leadsList.find((l: any) => l.customer === quote.customer);
          if (matchingLead) {
            resolvedLeadId = matchingLead.id;
          }
        }
      }

      // 3. Check static leads
      if (!resolvedLeadId) {
        const matchingStatic = [
          { id: "L1", customer: "Krishna" },
          { id: "L2", customer: "Ramesh Kumar" },
          { id: "L3", customer: "Suresh Reddy" },
          { id: "L4", customer: "Lakshmi Devi" },
          { id: "L5", customer: "Ravi Teja" },
          { id: "L6", customer: "Anitha Rao" },
          { id: "L7", customer: "Prakash M." },
          { id: "L8", customer: "Sridevi" }
        ].find(l => l.customer === quote.customer);
        if (matchingStatic) {
          resolvedLeadId = matchingStatic.id;
        }
      }

      // 4. Create local lead if none matches
      if (!resolvedLeadId) {
        const newLeadId = `L-${Math.floor(1000 + Math.random() * 9000)}`;
        resolvedLeadId = newLeadId;
        const newLeadData = {
          id: newLeadId,
          customer: quote.customer,
          phone: quote.phone || "+91 90000 12345",
          address: quote.address || "123 Business Boulevard, Sector 4, Hyderabad",
          product: quote.itemsList?.[0]?.name || "Aqua Peral Copper RO+CAA",
          followUp: "Not scheduled",
          status: quote.status === "Approved" ? "Converted" : "Quotation Shared",
          source: "Direct Quotation",
          dealValue: quote.amount || 25000,
          createdDate: quote.date || new Date().toISOString().split("T")[0],
          notes: [
            {
              activity_id: `ACT-${newLeadId}-${Date.now()}`,
              lead_id: newLeadId,
              activity_type: "SYSTEM",
              action: "CREATED",
              description: `Lead automatically created from Quote ${quoteId}.`,
              reference_type: "QUOTATION",
              reference_id: quoteId,
              performed_by: "System",
              created_at: new Date().toLocaleString(),
            }
          ],
          quotations: [
            { id: quoteId, amount: quote.amount, date: quote.date, status: quote.status }
          ]
        };

        localStorage.setItem(`lead_${newLeadId}`, JSON.stringify(newLeadData));

        const savedLeadsList = localStorage.getItem("leads_list");
        const leadsList = savedLeadsList ? JSON.parse(savedLeadsList) : [];
        if (!leadsList.some((l: any) => l.id === newLeadId)) {
          leadsList.push({
            id: newLeadId,
            sl: String(leadsList.length + 1).padStart(2, "0"),
            customer: newLeadData.customer,
            phone: newLeadData.phone,
            address: newLeadData.address,
            product: newLeadData.product,
            followUp: "10/08/2026",
            status: newLeadData.status
          });
          localStorage.setItem("leads_list", JSON.stringify(leadsList));
        }
      }

      setQuote((prev: any) => {
        if (!prev) return prev;
        return { ...prev, leadId: resolvedLeadId };
      });
    }
  }, [quote, quoteId]);

  if (!quote) {
    return (
      <AppShell title="Loading Quotation Detail...">
        <div className="py-20 text-center text-muted-foreground animate-pulse">
          Loading proposal template...
        </div>
      </AppShell>
    );
  }

  // Calculate taxes and summaries with multi-slab & intra/inter-state support
  const isGstExcluded = quote.gstOption !== "Included";
  const subtotal = quote.netTaxableAmount !== undefined
    ? Number(quote.netTaxableAmount)
    : quote.itemsList
    ? quote.itemsList.reduce((acc: number, item: QuotationDetailItem) => acc + (item.taxableAmount ?? item.total), 0)
    : 0;

  const totalGst = quote.taxAmount !== undefined
    ? Number(quote.taxAmount)
    : quote.itemsList
    ? quote.itemsList.reduce((acc: number, item: QuotationDetailItem) => acc + (item.taxAmount || 0), 0)
    : Math.floor((subtotal * (Number(quote.gstPercent) || 18)) / 100);

  const isInterState = quote.supplyType === "inter";
  const cgstAmount = quote.cgstAmount !== undefined ? Number(quote.cgstAmount) : isInterState ? 0 : Math.floor(totalGst / 2);
  const sgstAmount = quote.sgstAmount !== undefined ? Number(quote.sgstAmount) : isInterState ? 0 : totalGst - cgstAmount;
  const igstAmount = quote.igstAmount !== undefined ? Number(quote.igstAmount) : isInterState ? totalGst : 0;
  const grandTotal = quote.amount !== undefined ? Number(quote.amount) : subtotal + totalGst;



  // Actions
  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Proposal URL link copied to clipboard!");
    }
  };

  const handleCopyText = () => {
    const itemsText = quote.itemsList
      ? quote.itemsList.map((x: QuotationDetailItem) => `- ${x.name} (Qty: ${x.qty}) @ ₹${x.rate.toLocaleString("en-IN")}`).join("\n")
      : "";
    const text = `*QUOTATION ESTIMATE: ${quote.id}*\n\n*Prepared For:* ${quote.customer}\n*Date:* ${quote.date}\n*Validity:* ${quote.validUntil}\n\n*Items List:*\n${itemsText}\n\n*Subtotal:* ₹ ${subtotal.toLocaleString("en-IN")}\n*GST:* ${isGstExcluded ? `${quote.gstPercent || 18}%` : "Included"}\n*Grand Total:* ₹ ${grandTotal.toLocaleString("en-IN")}\n\nThank you for choosing Synergy Sales & Service!`;
    
    navigator.clipboard.writeText(text);
    toast.success("Quotation text summary copied to clipboard!");
  };

  const handleWhatsAppShare = () => {
    const itemsText = quote.itemsList
      ? quote.itemsList.map((x: QuotationDetailItem) => `- ${x.name} (Qty: ${x.qty}) @ ₹${x.rate.toLocaleString("en-IN")}`).join("\n")
      : "";
    const text = `*QUOTATION ESTIMATE: ${quote.id}*\n\n*Prepared For:* ${quote.customer}\n*Date:* ${quote.date}\n*Validity:* ${quote.validUntil}\n\n*Items List:*\n${itemsText}\n\n*Subtotal:* ₹ ${subtotal.toLocaleString("en-IN")}\n*GST:* ${isGstExcluded ? `${quote.gstPercent || 18}%` : "Included"}\n*Grand Total:* ₹ ${grandTotal.toLocaleString("en-IN")}\n\nThank you for choosing Synergy Sales & Service!`;

    const cleanPhone = quote.phone ? quote.phone.replace(/\D/g, "") : "";
    const waUrl = cleanPhone 
      ? `https://api.whatsapp.com/send?phone=91${cleanPhone}&text=${encodeURIComponent(text)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
      
    window.open(waUrl, "_blank");
  };

  const handleUpdateStatus = (newStatus: "Approved" | "Rejected" | "Sent" | "Converted to Sale") => {
    const updatedQuote = { ...quote, status: newStatus };
    setQuote(updatedQuote);

    if (typeof window !== "undefined") {
      // 1. Save individual quotation
      localStorage.setItem(`quotation_${quote.id}`, JSON.stringify(updatedQuote));

      // 2. Update in quotations_list
      const savedList = localStorage.getItem("quotations_list");
      const list = savedList ? JSON.parse(savedList) : [];
      const idx = list.findIndex((q: any) => q.id === quote.id);
      if (idx !== -1) {
        list[idx].status = newStatus;
        localStorage.setItem("quotations_list", JSON.stringify(list));
      } else {
        // If not in list, add it
        list.push({
          id: quote.id,
          customer: quote.customer,
          date: quote.date,
          amount: quote.amount,
          status: newStatus,
          validity: quote.validity || "30 days",
          items: quote.itemsList?.length || 2
        });
        localStorage.setItem("quotations_list", JSON.stringify(list));
      }

      // 3. Update in the associated lead quotations list
      if (quote.leadId) {
        const leadKey = `lead_${quote.leadId}`;
        const savedLead = localStorage.getItem(leadKey);
        if (savedLead) {
          const leadData = JSON.parse(savedLead);
          if (leadData.quotations) {
            const prevStatus = leadData.status;
            leadData.quotations = leadData.quotations.map((q: any) => 
              q.id === quote.id ? { ...q, status: newStatus } : q
            );
            // If new status is Converted to Sale or Approved, update lead status to Converted
            if (newStatus === "Approved" || newStatus === "Converted to Sale") {
              leadData.status = "Converted";
            }
            leadData.notes = [
              {
                activity_id: `ACT-${quote.leadId}-${Date.now()}`,
                lead_id: quote.leadId,
                activity_type: "QUOTATION",
                action: "UPDATED",
                description: `Quotation ${quote.id} status updated to "${newStatus}".`,
                previous_value: prevStatus,
                new_value: leadData.status,
                reference_type: "QUOTATION",
                reference_id: quote.id,
                performed_by: "USER_ID",
                created_at: new Date().toLocaleString(),
              },
              ...(leadData.notes || [])
            ];
            localStorage.setItem(leadKey, JSON.stringify(leadData));
            
            // Sync back to leads list
            const savedLeadsList = localStorage.getItem("leads_list");
            if (savedLeadsList) {
              const leadsList = JSON.parse(savedLeadsList);
              const lIdx = leadsList.findIndex((x: any) => x.id === quote.leadId);
              if (lIdx !== -1) {
                leadsList[lIdx].status = leadData.status;
                localStorage.setItem("leads_list", JSON.stringify(leadsList));
              }
            }
          }
        }
      }

      // 4. Create Sales Invoice when marked Approved or Converted to Sale
      if (newStatus === "Approved" || newStatus === "Converted to Sale") {
        const newInvoiceId = `INV-${Math.floor(9000 + Math.random() * 1000)}`;
        const newInvoice = {
          id: newInvoiceId,
          customer: quote.customer,
          date: new Date().toISOString().split("T")[0],
          amount: grandTotal,
          paid: 0,
          status: "Unpaid",
          due: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        };

        // Save to individual invoice storage
        localStorage.setItem(`invoice_${newInvoiceId}`, JSON.stringify(newInvoice));

        // Add to invoices list in localStorage
        const savedInvoices = localStorage.getItem("invoices_list");
        const invoicesList = savedInvoices ? JSON.parse(savedInvoices) : [];
        if (!invoicesList.some((inv: any) => inv.id === newInvoiceId)) {
          invoicesList.unshift(newInvoice);
          localStorage.setItem("invoices_list", JSON.stringify(invoicesList));
        }

        toast.success(`Sales Invoice ${newInvoiceId} generated for ₹${grandTotal.toLocaleString("en-IN")}!`);
      }
    }

    toast.success(`Quotation status changed to ${newStatus}`);
  };

  if (!quote) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-muted-foreground">Loading quotation details...</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      {/* Dynamic Print Stylesheet injected inline */}
      <style>{`
        @media print {
          body {
            background-color: white !important;
            color: black !important;
          }
          main, .no-print, header, nav, footer, sidebar {
            display: none !important;
          }
          .print-area {
            display: block !important;
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }
          .print-area * {
            color: black !important;
          }
        }
      `}</style>

      <div className="flex flex-col gap-6 max-w-4xl mx-auto px-4 py-2">
        
        {/* Navigation Bar (Hidden in Print) */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/10 p-4 rounded-xl border no-print">
          <div className="flex items-center gap-3">
            <Link
              to="/quotations"
              className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border shadow-sm bg-background"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black tracking-tight text-foreground">View Quotation</h1>
                <StatusBadge tone={statusToneMap[quote.status] || "info"}>
                  {quote.status}
                </StatusBadge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">Manage quotation template properties and billing terms.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsShareOpen(true)} className="gap-1.5 cursor-pointer">
              <Share2 className="h-4 w-4 text-primary" />
              Share
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint} className="gap-1.5 cursor-pointer">
              <Printer className="h-4 w-4" />
              Print / PDF
            </Button>
            {quote.leadId && (
              <Link
                to="/leads/$id"
                params={{ id: quote.leadId }}
              >
                <Button variant="outline" size="sm" className="gap-1.5 bg-blue-500/10 border-blue-500/20 text-blue-600 hover:bg-blue-500/20 cursor-pointer">
                  <User className="h-4 w-4" />
                  View Profile
                </Button>
              </Link>
            )}

            {/* Edit Quotation Button */}
            {quote.status !== "Approved" && quote.status !== "Converted to Sale" && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 cursor-pointer border-primary/40 text-primary hover:bg-primary/10 font-semibold"
                asChild
              >
                <Link
                  to="/quotations/new"
                  search={{
                    id: quote.apiId || quote.id,
                    editId: quote.apiId || quote.id,
                  }}
                >
                  <Pencil className="h-4 w-4" />
                  Edit Quotation
                </Link>
              </Button>
            )}
            {quote.status !== "Approved" && quote.status !== "Converted to Sale" && (
              <>
                <Button
                  size="sm"
                  onClick={() => handleUpdateStatus("Approved")}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 cursor-pointer shadow-sm"
                >
                  <CheckCircle className="h-4 w-4" />
                  Sale (Approve)
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpdateStatus("Rejected")}
                  className="bg-destructive/10 border-destructive/20 text-destructive hover:bg-destructive/20 gap-1.5 cursor-pointer"
                >
                  <XCircle className="h-4 w-4" />
                  Reject
                </Button>
              </>
            )}
            {quote.status === "Approved" && (
              <Button
                size="sm"
                onClick={() => handleUpdateStatus("Converted to Sale")}
                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 cursor-pointer shadow-sm animate-pulse"
              >
                <CheckCircle className="h-4 w-4" />
                Convert to Sale
              </Button>
            )}
          </div>
        </div>

        {/* Invoice / Quotation Printable Card */}
        <Card className="border border-border/80 shadow-md bg-white text-slate-800 print-area p-8 sm:p-12 relative overflow-hidden">
          
          {/* Header Banner - Company Info */}
          <div className="flex flex-col md:flex-row justify-between items-start border-b pb-8 gap-6">
            <div className="space-y-2">
              {/* Synergy Logo Text */}
              <div className="flex items-center gap-2">
                {branding.showLogoOnInvoice && branding.logoUrl ? (
                  <img
                    src={branding.logoUrl}
                    alt="Company Logo"
                    className="object-contain"
                    style={{ height: `${branding.logoHeight || 44}px`, maxWidth: "220px" }}
                  />
                ) : (
                  <>
                    <div className="h-9 w-9 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-black text-lg shadow-sm">
                      {branding.companyName ? branding.companyName.charAt(0) : "S"}
                    </div>
                    <div className="leading-none">
                      <span className="text-lg font-black tracking-tight text-slate-900 block uppercase">
                        {branding.companyName || "SYNERGY"}
                      </span>
                      <span className="text-[10px] font-bold text-muted-foreground tracking-widest block">
                        {branding.companyTagline || "SALES & SERVICE"}
                      </span>
                    </div>
                  </>
                )}
              </div>
              <div className="text-xs text-slate-500 space-y-0.5 pt-1">
                <p className="flex items-center gap-1.5">
                  <Building className="h-3 w-3 text-slate-400" />
                  <span>{branding.addressLine1 || "Plot #44, Hitec City Phase 2"}</span>
                </p>
                {branding.addressLine2 && <p className="pl-4">{branding.addressLine2}</p>}
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3 w-3 text-slate-400" /> Phone: {branding.companyPhone || "+91 90000 12345"}
                </p>
                <p className="flex items-center gap-1.5">
                  <Mail className="h-3 w-3 text-slate-400" /> Email: {branding.companyEmail || "billing@synergy.com"}
                </p>
                <p className="font-semibold text-slate-700 mt-1">
                  GSTIN: {branding.gstin || "36AAAAA1111A1Z1"}
                  {branding.panNumber && (
                    <span className="ml-2 font-normal text-slate-500">| PAN: {branding.panNumber}</span>
                  )}
                </p>
              </div>
            </div>

            {/* Quotation Identity Details */}
            <div className="text-left md:text-right space-y-2">
              <span className="text-xs uppercase font-extrabold tracking-widest text-primary bg-primary/10 px-2.5 py-1 rounded">
                SALES QUOTATION
              </span>
              <h2 className="text-3xl font-black text-slate-900 leading-tight pt-1">{quote.id}</h2>
              
              <div className="text-xs text-slate-500 space-y-1">
                <p><span className="font-semibold text-slate-700">Quote Date:</span> {quote.date}</p>
                <p><span className="font-semibold text-slate-700">Valid Until:</span> {quote.validUntil}</p>
                <p><span className="font-semibold text-slate-700">Prepared By:</span> Executive Representative</p>
              </div>
            </div>
          </div>

          {/* Client / Customer Billing Information */}
          <div className="grid md:grid-cols-2 gap-6 py-8 border-b">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest block mb-2">QUOTATION FOR (BILL TO)</span>
              <h4 className="text-base font-bold text-slate-900">{quote.customer}</h4>
              <div className="text-xs text-slate-500 space-y-0.5 mt-1">
                <p>Attn: Procurement & Facilities Division</p>
                <p>India Corporate Office</p>
                <p>Status: CRM Registered Account</p>
              </div>
            </div>
            <div className="md:text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest block mb-2">TERMS & DETAILS</span>
              <div className="text-xs text-slate-500 space-y-1">
                <p><span className="font-semibold text-slate-700">Payment Terms:</span> 50% Advance, Balance on delivery</p>
                <p><span className="font-semibold text-slate-700">Delivery Period:</span> 7 Working Days</p>
                <p><span className="font-semibold text-slate-700">Quote Validity:</span> {quote.validUntil}</p>
              </div>
            </div>
          </div>

          {/* Quotation Line Items Table */}
          <div className="py-8">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest block mb-3">ITEMIZED PROPOSAL</span>
            
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700">
                    <th className="p-3 w-10 text-center">S.No</th>
                    <th className="p-3">Product / Description</th>
                    <th className="p-3 w-20 text-center">HSN/SAC</th>
                    <th className="p-3 w-16 text-center">Qty</th>
                    <th className="p-3 w-24 text-right">MRP (₹)</th>
                    <th className="p-3 w-24 text-right">Discount</th>
                    <th className="p-3 w-28 text-right">Net Rate (₹)</th>
                    <th className="p-3 w-16 text-center">GST</th>
                    <th className="p-3 w-28 text-right">Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(quote.itemsList || []).map((item: QuotationDetailItem, idx: number) => {
                    const itemMrp = item.mrp || item.rate || 0;
                    const itemRate = item.rate || 0;
                    const discountAmt = item.discountAmount || (itemMrp > itemRate ? itemMrp - itemRate : 0);
                    const discountPct = item.discountPercent || (itemMrp > 0 ? Math.round((discountAmt / itemMrp) * 100) : 0);

                    return (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="p-3 text-center text-slate-400 font-medium">{idx + 1}</td>
                        <td className="p-3 font-semibold text-slate-800">{item.name}</td>
                        <td className="p-3 text-center font-mono text-slate-500">{item.hsn || "8421"}</td>
                        <td className="p-3 text-center font-medium">{item.qty}</td>
                        <td className="p-3 text-right text-slate-600">₹ {itemMrp.toLocaleString("en-IN")}</td>
                        <td className="p-3 text-right">
                          {discountAmt > 0 ? (
                            <span className="text-emerald-600 font-semibold">
                              -₹ {discountAmt.toLocaleString("en-IN")} ({discountPct}%)
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="p-3 text-right font-medium">₹ {itemRate.toLocaleString("en-IN")}</td>
                        <td className="p-3 text-center text-slate-600 font-medium">
                          {item.gstRate !== undefined ? `${item.gstRate}%` : "18%"}
                        </td>
                        <td className="p-3 text-right font-bold text-slate-900">₹ {(item.total || item.qty * itemRate).toLocaleString("en-IN")}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pricing Calculations Summaries */}
          <div className="flex flex-col md:flex-row justify-between items-start gap-6 border-t pt-6">
            
             {/* Notes / Terms */}
             <div className="max-w-md space-y-2">
               <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest block">NOTES & CONDITIONS</span>
               {quote.terms ? (
                 <p className="text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-100 whitespace-pre-line leading-relaxed font-medium">
                   {quote.terms}
                 </p>
               ) : (
                 <ul className="text-[10px] text-slate-500 list-decimal pl-4 space-y-1 leading-relaxed">
                   <li>Tax Invoice will be generated upon completion of services.</li>
                   <li>Interest at 18% per annum will be charged on all delayed payments.</li>
                   <li>Manufacturer warranties apply directly as per standard terms.</li>
                   <li>Subject to local state judicial boundaries.</li>
                 </ul>
               )}
             </div>

             {/* Total Block */}
             <div className="w-full md:w-80 space-y-2">
               {quote.grossAmount && quote.discountAmount ? (
                 <>
                   <div className="flex justify-between items-center text-xs text-slate-600">
                     <span>List Price Total</span>
                     <span className="font-medium">₹ {Number(quote.grossAmount).toLocaleString("en-IN")}</span>
                   </div>
                   <div className="flex justify-between items-center text-xs text-emerald-600 font-semibold">
                     <span>Total Discount Savings</span>
                     <span>- ₹ {Number(quote.discountAmount).toLocaleString("en-IN")}</span>
                   </div>
                 </>
               ) : null}
               <div className="flex justify-between items-center text-xs text-slate-600 pt-1 border-t">
                 <span>Subtotal (Net Amount)</span>
                 <span className="font-semibold">₹ {subtotal.toLocaleString("en-IN")}</span>
               </div>
               {totalGst > 0 && (
                 isInterState ? (
                   <div className="flex justify-between items-center text-xs text-slate-500">
                     <span>Integrated GST (IGST)</span>
                     <span>₹ {igstAmount.toLocaleString("en-IN")}</span>
                   </div>
                 ) : (
                   <>
                     <div className="flex justify-between items-center text-xs text-slate-500">
                       <span>Central GST (CGST)</span>
                       <span>₹ {cgstAmount.toLocaleString("en-IN")}</span>
                     </div>
                     <div className="flex justify-between items-center text-xs text-slate-500">
                       <span>State GST (SGST)</span>
                       <span>₹ {sgstAmount.toLocaleString("en-IN")}</span>
                     </div>
                   </>
                 )
               )}
               {quote.roundOff !== undefined && quote.roundOff !== 0 && (
                 <div className="flex justify-between items-center text-xs text-slate-500">
                   <span>Round-off</span>
                   <span>{quote.roundOff > 0 ? `+ ₹${quote.roundOff}` : `- ₹${Math.abs(quote.roundOff)}`}</span>
                 </div>
               )}
               <div className="flex justify-between items-center text-xs text-slate-500 border-b pb-2">
                 <span>GST Mode & Supply</span>
                 <span className="font-medium text-slate-600">
                   {quote.gstOption || "Excluded"} • {isInterState ? "Inter-State (IGST)" : "Intra-State (CGST+SGST)"}
                 </span>
               </div>
               <div className="flex justify-between items-center text-base font-extrabold text-slate-900 pt-1">
                 <span>Grand Total</span>
                 <span className="text-primary text-lg">₹ {grandTotal.toLocaleString("en-IN")}</span>
               </div>
             </div>
          </div>

           {/* Bank Remittance & UPI QR Code Section */}
           {branding.showBankDetailsOnInvoice && (
             <div className="my-6">
               {branding.paymentDisplayMode === "upi_qr_only" ? (
                 // Mode 1: Only UPI QR Code with UPI ID (No bank account displayed)
                 <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                   <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                     <span className="font-bold text-slate-800 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
                       <Smartphone className="h-4 w-4 text-primary" /> Instant Scan & Pay Proposal Advance
                     </span>
                     <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                       Instant Verification
                     </span>
                   </div>
                   <UpiPaymentQrBox
                     upiId={branding.upiId || "synergybilling@hdfcbank"}
                     payeeName={branding.upiPayeeName || branding.companyName}
                     customQrUrl={branding.customUpiQrUrl}
                     sourceType={branding.upiQrSourceType}
                     size={110}
                     variant="standalone"
                   />
                 </div>
               ) : branding.paymentDisplayMode === "both" ? (
                 // Mode 2: Both Bank Details & UPI QR Code side-by-side
                 <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                   <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-200 pb-2 mb-3 gap-2">
                     <span className="font-bold text-slate-800 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
                       <CreditCard className="h-4 w-4 text-primary" /> Advance Remittance: Bank Transfer & UPI Scan
                     </span>
                     {branding.upiId && (
                       <span className="text-[11px] font-semibold text-slate-700 bg-white px-2.5 py-0.5 rounded border border-slate-300">
                         UPI: <span className="font-mono text-primary font-bold">{branding.upiId}</span>
                       </span>
                     )}
                   </div>
                   <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                     <div className="lg:col-span-7 grid grid-cols-2 gap-3 text-[11px] text-slate-600">
                       <div>
                         <span className="text-[10px] text-slate-400 block uppercase font-medium">Bank Name</span>
                         <span className="font-bold text-slate-800">{branding.bankName || "HDFC Bank Ltd."}</span>
                       </div>
                       <div>
                         <span className="text-[10px] text-slate-400 block uppercase font-medium">Account Number</span>
                         <span className="font-mono font-bold text-slate-800">{branding.accountNumber || "50200089123456"}</span>
                       </div>
                       <div>
                         <span className="text-[10px] text-slate-400 block uppercase font-medium">IFSC Code</span>
                         <span className="font-mono font-bold text-slate-800">{branding.ifscCode || "HDFC0000456"}</span>
                       </div>
                       <div>
                         <span className="text-[10px] text-slate-400 block uppercase font-medium">Branch</span>
                         <span className="font-medium text-slate-700 truncate block">{branding.branchName || "Main Branch"}</span>
                       </div>
                     </div>
                     <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-slate-200 pt-3 lg:pt-0 lg:pl-4 flex items-center justify-center">
                       <UpiPaymentQrBox
                         upiId={branding.upiId || "synergybilling@hdfcbank"}
                         payeeName={branding.upiPayeeName || branding.companyName}
                         customQrUrl={branding.customUpiQrUrl}
                         sourceType={branding.upiQrSourceType}
                         size={95}
                         variant="inline"
                       />
                     </div>
                   </div>
                 </div>
               ) : (
                 // Mode 3: Bank Account Wire Details Only
                 <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                   <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                     <span className="font-bold text-slate-800 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
                       <CreditCard className="h-4 w-4 text-primary" /> Advance Remittance / Bank Transfer (RTGS / NEFT / IMPS)
                     </span>
                   </div>
                   <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] text-slate-600">
                     <div>
                       <span className="text-[10px] text-slate-400 block uppercase font-medium">Bank Name</span>
                       <span className="font-bold text-slate-800">{branding.bankName}</span>
                     </div>
                     <div>
                       <span className="text-[10px] text-slate-400 block uppercase font-medium">Account Number</span>
                       <span className="font-mono font-bold text-slate-800">{branding.accountNumber}</span>
                     </div>
                     <div>
                       <span className="text-[10px] text-slate-400 block uppercase font-medium">IFSC Code</span>
                       <span className="font-mono font-bold text-slate-800">{branding.ifscCode}</span>
                     </div>
                     <div>
                       <span className="text-[10px] text-slate-400 block uppercase font-medium">Branch</span>
                       <span className="font-medium text-slate-700 truncate block">{branding.branchName || "Main Branch"}</span>
                     </div>
                   </div>
                 </div>
               )}
             </div>
           )}

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-12 pt-16 border-t mt-12 text-xs text-slate-500">
            <div>
              <div className="h-14 border-b border-slate-300 w-48 flex items-end pb-1">
                <span className="text-[11px] text-slate-400 italic">Client acceptance stamp</span>
              </div>
              <p className="mt-2 font-bold text-slate-700">Customer Signature</p>
              <p className="text-[10px]">Acceptance of Proposal terms</p>
            </div>
            <div className="text-right flex flex-col items-end">
              <div className="min-h-[56px] border-b border-slate-300 w-52 flex flex-col items-end justify-end pb-1 relative">
                {branding.showSignatureOnInvoice && branding.signatureUrl ? (
                  <div className="relative flex items-center justify-end">
                    <img
                      src={branding.signatureUrl}
                      alt="Authorized Signature"
                      className="h-12 max-w-[170px] object-contain"
                    />
                    {branding.showStampOnInvoice && branding.stampUrl && (
                      <img
                        src={branding.stampUrl}
                        alt="Official Seal"
                        className="absolute -top-3 -right-3 h-12 w-12 object-contain opacity-80 pointer-events-none transform -rotate-12"
                      />
                    )}
                  </div>
                ) : (
                  <div className="h-8" />
                )}
              </div>
              <p className="mt-2 font-bold text-slate-800">
                {branding.signatoryName || "Synergy Sales Authority"}
              </p>
              <p className="text-[10px] text-slate-500">
                {branding.signatoryDesignation || "Authorized signatory"}
              </p>
            </div>
          </div>

        </Card>

        {/* Share Dialog */}
        <Dialog open={isShareOpen} onOpenChange={setIsShareOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="font-black text-lg">Share Quotation Proposal</DialogTitle>
              <DialogDescription className="text-xs">
                Distribute estimate details directly to your client via WhatsApp or clipboard copying options.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-3">
              <div className="rounded-lg border p-3.5 bg-muted/20 space-y-2">
                <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Proposal Overview</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><span className="font-semibold text-slate-500">Estimate #:</span> <span className="font-bold text-slate-800">{quote.id}</span></div>
                  <div><span className="font-semibold text-slate-500">Client:</span> <span className="font-bold text-slate-800">{quote.customer}</span></div>
                  <div className="col-span-2"><span className="font-semibold text-slate-500">Total Value:</span> <span className="font-extrabold text-primary text-sm">₹ {grandTotal.toLocaleString("en-IN")}</span></div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 pt-2">
                <Button
                  onClick={handleWhatsAppShare}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2 text-xs h-10 w-full cursor-pointer shadow-sm"
                >
                  <MessageSquare className="h-4 w-4" />
                  Send via WhatsApp
                </Button>
                
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    onClick={handleCopyText}
                    className="font-bold gap-1.5 text-xs h-9 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy Text Summary
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleCopyLink}
                    className="font-bold gap-1.5 text-xs h-9 cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Copy Page Link
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

      </div>
    </AppShell>
  );
}
