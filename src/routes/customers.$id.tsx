import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { StatusBadge, StatCard, AddDrawer, Field } from "@/components/data-primitives";
import { cn } from "@/lib/utils";
import {
  customers,
  invoices as mockInvoices,
  serviceCalls as mockServiceCalls,
  amcPlans,
  warranties,
} from "@/lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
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
  Phone,
  Mail,
  MapPin,
  Building2,
  Building,
  Edit,
  Plus,
  FileText,
  Receipt,
  ShieldCheck,
  BadgeCheck,
  MessageSquareWarning,
  Wrench,
  Package,
  ChevronLeft,
  Circle,
  IndianRupee,
  CalendarClock,
  Coins,
  Crown,
  Check,
  CheckCircle2,
  Eye,
  Calendar,
  User,
  X,
} from "lucide-react";

export const Route = createFileRoute("/customers/$id")({
  loader: ({ params }) => {
    const c = customers.find((x) => x.id === params.id);
    if (!c) throw notFound();
    return { customer: c };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.customer.name ?? "Customer"} — Service360` },
      {
        name: "description",
        content:
          "Full 360° customer profile with timeline, products, invoices, AMC and service history.",
      },
    ],
  }),
  component: CustomerProfile,
  notFoundComponent: () => (
    <AppShell title="Customer not found">
      <p className="text-muted-foreground">This record doesn't exist.</p>
    </AppShell>
  ),
});

const timeline = [
  {
    icon: Wrench,
    tone: "info" as const,
    title: "Service completed",
    desc: "SR-10199 · HVAC quarterly maintenance",
    time: "2 hrs ago",
  },
  {
    icon: Receipt,
    tone: "success" as const,
    title: "Payment received ₹2,45,000",
    desc: "INV-9911 fully paid via bank transfer",
    time: "Yesterday",
  },
  {
    icon: MessageSquareWarning,
    tone: "destructive" as const,
    title: "Complaint raised",
    desc: "CMP-7701 · Chiller noise reported",
    time: "2 days ago",
  },
  {
    icon: FileText,
    tone: "primary" as const,
    title: "Quotation sent",
    desc: "QT-5501 · ₹2,45,000 for 4 new AC units",
    time: "5 days ago",
  },
  {
    icon: ShieldCheck,
    tone: "warning" as const,
    title: "AMC renewal reminder",
    desc: "AMC-3301 expires in 180 days",
    time: "1 week ago",
  },
];

const products = [
  {
    name: "CoolBreeze 2T Split AC",
    qty: 10,
    purchase: "2024-08-15",
    warranty: "Active",
    amc: "Yes",
  },
  { name: "AquaPure RO X7", qty: 4, purchase: "2025-03-20", warranty: "Active", amc: "Yes" },
  { name: "PowerSafe 5KVA UPS", qty: 2, purchase: "2023-11-10", warranty: "Expired", amc: "No" },
];

const toneBg: Record<string, string> = {
  info: "bg-info/15 text-info",
  success: "bg-success/15 text-success",
  destructive: "bg-destructive/15 text-destructive",
  primary: "bg-primary/10 text-primary",
  warning: "bg-warning/25 text-warning-foreground",
};

export interface ExtendedCustomer {
  id: string;
  name: string;
  contact: string;
  phone: string;
  city: string;
  type: string;
  industry: string;
  value: number;
  amc: string;
  status: string;
  whatsapp?: string;
  email?: string;
  note?: string;
  gstId?: string;
  registrationDate?: string;
  addressDetails?: {
    houseNumber?: string;
    buildingName?: string;
    landmark?: string;
    mainArea?: string;
    pincode?: string;
    mapLink?: string;
  };
  operationalDetails?: {
    zone?: string;
    referenceSource?: string;
  };
  profileImage?: string;
  documents?: Array<{ name: string; type: string; size: string; data?: string }>;
}

const formatDate = (dateString: string) => {
  if (!dateString || dateString === "—") return "—";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  const day = date.getDate();
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
};

const getWarrantyEndDate = (purchaseDateStr: string, warranty: string) => {
  if (!purchaseDateStr || purchaseDateStr === "—" || warranty === "Expired") return "—";
  const date = new Date(purchaseDateStr);
  if (isNaN(date.getTime())) return "—";
  date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().split("T")[0];
};

function CustomerProfile() {
  const { customer: baseCustomer } = Route.useLoaderData();
  const [customer, setCustomer] = useState<ExtendedCustomer>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("customers_list");
      if (saved) {
        const parsed = JSON.parse(saved);
        const found = parsed.find((x: any) => x.id === baseCustomer.id);
        if (found) return found;
      }
    }
    return baseCustomer as ExtendedCustomer;
  });

  // Local states
  const [timelineList, setTimelineList] = useState(() => {
    if (typeof window === "undefined") return timeline;
    const saved = localStorage.getItem(`timeline_${customer.id}`);
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.map((item: any) => {
        let icon = Wrench;
        if (item.iconName === "Receipt") icon = Receipt;
        else if (item.iconName === "MessageSquareWarning") icon = MessageSquareWarning;
        else if (item.iconName === "FileText") icon = FileText;
        else if (item.iconName === "ShieldCheck") icon = ShieldCheck;
        else if (item.iconName === "Package") icon = Package;
        return { ...item, icon };
      });
    }
    return timeline;
  });

  const [productList, setProductList] = useState(() => {
    if (typeof window === "undefined") return products;
    const saved = localStorage.getItem(`products_${customer.id}`);
    return saved ? JSON.parse(saved) : products;
  });

  const [invoiceList, setInvoiceList] = useState(() => {
    if (typeof window === "undefined") return mockInvoices.filter((inv) => inv.customer.toLowerCase() === customer.name.toLowerCase());
    const saved = localStorage.getItem(`invoices_${customer.id}`);
    return saved ? JSON.parse(saved) : mockInvoices.filter((inv) => inv.customer.toLowerCase() === customer.name.toLowerCase());
  });

  const [serviceList, setServiceList] = useState(() => {
    if (typeof window === "undefined") return mockServiceCalls.filter((s) => s.customer.toLowerCase() === customer.name.toLowerCase());
    const saved = localStorage.getItem(`services_${customer.id}`);
    return saved ? JSON.parse(saved) : mockServiceCalls.filter((s) => s.customer.toLowerCase() === customer.name.toLowerCase());
  });

  // Dialog open states
  const [isNewServiceOpen, setIsNewServiceOpen] = useState(false);
  const [selectedProductDetails, setSelectedProductDetails] = useState<any>(null);
  const [isProductDetailsOpen, setIsProductDetailsOpen] = useState(false);
  const [selectedProductIndex, setSelectedProductIndex] = useState<number | null>(null);

  const router = useRouter();

  // Controlled active tab state
  const [activeTab, setActiveTab] = useState("timeline");

  // Controlled invoice dialog states
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

  const [customerAmcList] = useState<any[]>(() => {
    let allPlans = [...amcPlans];
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("amc_plans_list");
      if (saved) {
        allPlans = JSON.parse(saved);
      }
    }
    return allPlans.filter(
      (a) => a.customer.toLowerCase() === customer.name.toLowerCase()
    );
  });

  const [customerWarrantyList] = useState<any[]>(() => {
    let allWarranties = [...warranties];
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("warranties_list");
      if (saved) {
        allWarranties = JSON.parse(saved);
      }
    }
    return allWarranties.filter(
      (w) => w.customer.toLowerCase() === customer.name.toLowerCase()
    );
  });

  const [viewWarranty, setViewWarranty] = useState<any>(null);
  const [isWarrantyDialogOpen, setIsWarrantyDialogOpen] = useState(false);
  const [isPhotoPreviewOpen, setIsPhotoPreviewOpen] = useState(false);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState(customer.name);
  const [editType, setEditType] = useState(customer.type);
  const [editContact, setEditContact] = useState(customer.contact);
  const [editPhone, setEditPhone] = useState(customer.phone);
  const [editWhatsapp, setEditWhatsapp] = useState(customer.whatsapp || "");
  const [editEmail, setEditEmail] = useState(customer.email || "");
  const [editNote, setEditNote] = useState(customer.note || "");
  const [editGstId, setEditGstId] = useState(customer.gstId || "");
  const [editRegDate, setEditRegDate] = useState(customer.registrationDate || "");
  const [editHouseNumber, setEditHouseNumber] = useState(customer.addressDetails?.houseNumber || "");
  const [editBuildingName, setEditBuildingName] = useState(customer.addressDetails?.buildingName || "");
  const [editLandmark, setEditLandmark] = useState(customer.addressDetails?.landmark || "");
  const [editMainArea, setEditMainArea] = useState(customer.addressDetails?.mainArea || "");
  const [editPincode, setEditPincode] = useState(customer.addressDetails?.pincode || "");
  const [editCity, setEditCity] = useState(customer.city || "");
  const [editMapLink, setEditMapLink] = useState(customer.addressDetails?.mapLink || "");
  const [editZone, setEditZone] = useState(customer.operationalDetails?.zone || "South");
  const [editRefSource, setEditRefSource] = useState(customer.operationalDetails?.referenceSource || "Referral");
  const [editProfileImage, setEditProfileImage] = useState<string | null>(customer.profileImage || null);
  const [editUploadedDocs, setEditUploadedDocs] = useState<any[]>(customer.documents || []);

  const handleEditPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditProfileImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditDocumentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setEditUploadedDocs((prev) => [
            ...prev,
            {
              name: file.name,
              type: file.type,
              size: (file.size / 1024).toFixed(1) + " KB",
              data: reader.result as string,
            },
          ]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  // Sync edits if base customer changes
  useEffect(() => {
    setEditName(customer.name);
    setEditType(customer.type);
    setEditContact(customer.contact);
    setEditPhone(customer.phone);
    setEditWhatsapp(customer.whatsapp || "");
    setEditEmail(customer.email || "");
    setEditNote(customer.note || "");
    setEditGstId(customer.gstId || "");
    setEditRegDate(customer.registrationDate || "");
    setEditHouseNumber(customer.addressDetails?.houseNumber || "");
    setEditBuildingName(customer.addressDetails?.buildingName || "");
    setEditLandmark(customer.addressDetails?.landmark || "");
    setEditMainArea(customer.addressDetails?.mainArea || "");
    setEditPincode(customer.addressDetails?.pincode || "");
    setEditCity(customer.city || "");
    setEditMapLink(customer.addressDetails?.mapLink || "");
    setEditZone(customer.operationalDetails?.zone || "South");
    setEditRefSource(customer.operationalDetails?.referenceSource || "Referral");
    setEditProfileImage(customer.profileImage || null);
    setEditUploadedDocs(customer.documents || []);
  }, [customer]);

  const handleSaveEdit = () => {
    if (!editName.trim()) {
      toast.error("Customer name is required");
      return;
    }
    if (!editPhone.trim()) {
      toast.error("Phone number is required");
      return;
    }

    const updatedCustomer: ExtendedCustomer = {
      ...customer,
      name: editName.trim(),
      type: editType,
      contact: editContact.trim() || editName.trim(),
      phone: editPhone.trim(),
      whatsapp: editWhatsapp.trim() || editPhone.trim(),
      email: editEmail.trim(),
      note: editNote.trim(),
      gstId: editGstId.trim(),
      registrationDate: editRegDate,
      city: editCity.trim(),
      addressDetails: {
        houseNumber: editHouseNumber.trim(),
        buildingName: editBuildingName.trim(),
        landmark: editLandmark.trim(),
        mainArea: editMainArea.trim(),
        pincode: editPincode.trim(),
        mapLink: editMapLink.trim(),
      },
      operationalDetails: {
        zone: editZone,
        referenceSource: editRefSource,
      },
      profileImage: editProfileImage || undefined,
      documents: editUploadedDocs,
    };

    setCustomer(updatedCustomer);

    // Save to local storage list
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("customers_list");
      let list = saved ? JSON.parse(saved) : [];
      
      const idx = list.findIndex((x: any) => x.id === customer.id);
      if (idx !== -1) {
        list[idx] = updatedCustomer;
      } else {
        list.push(updatedCustomer);
      }
      localStorage.setItem("customers_list", JSON.stringify(list));
    }

    setIsEditOpen(false);
    toast.success("Customer profile updated successfully!");
  };

  // Controlled ledger duration states
  const [ledgerDuration, setLedgerDuration] = useState("all");
  const [ledgerStartDate, setLedgerStartDate] = useState("");
  const [ledgerEndDate, setLedgerEndDate] = useState("");

  // Dynamic Customer Ledger calculations
  interface LedgerRow {
    date: string;
    ref: string;
    description: string;
    debit: number;
    credit: number;
    runningBalance: number;
  }

  const ledgerRows = useMemo<LedgerRow[]>(() => {
    const rows: LedgerRow[] = [];

    invoiceList.forEach((inv: any) => {
      rows.push({
        date: inv.date,
        ref: inv.id,
        description: inv.itemDetails || `Service Invoice charges`,
        debit: 0,
        credit: inv.amount || 0,
        runningBalance: 0,
      });

      if (inv.paid && inv.paid > 0) {
        rows.push({
          date: inv.date,
          ref: `${inv.id}-PAY`,
          description: `Payment received for ${inv.id}`,
          debit: inv.paid,
          credit: 0,
          runningBalance: 0,
        });
      }
    });

    rows.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let running = 0;
    rows.forEach((r) => {
      running += r.credit - r.debit;
      r.runningBalance = running;
    });

    return rows;
  }, [invoiceList]);

  const filteredLedgerRows = useMemo(() => {
    let result = [...ledgerRows];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (ledgerDuration === "this-month") {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      result = result.filter((r) => {
        const d = new Date(r.date);
        return d >= startOfMonth && d <= today;
      });
    } else if (ledgerDuration === "last-30") {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(today.getDate() - 30);
      result = result.filter((r) => {
        const d = new Date(r.date);
        return d >= thirtyDaysAgo && d <= today;
      });
    } else if (ledgerDuration === "last-90") {
      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(today.getDate() - 90);
      result = result.filter((r) => {
        const d = new Date(r.date);
        return d >= ninetyDaysAgo && d <= today;
      });
    } else if (ledgerDuration === "custom") {
      if (ledgerStartDate) {
        const start = new Date(ledgerStartDate);
        result = result.filter((r) => new Date(r.date) >= start);
      }
      if (ledgerEndDate) {
        const end = new Date(ledgerEndDate);
        end.setHours(23, 59, 59, 999);
        result = result.filter((r) => new Date(r.date) <= end);
      }
    }

    return result;
  }, [ledgerRows, ledgerDuration, ledgerStartDate, ledgerEndDate]);

  const ledgerSummary = useMemo(() => {
    const totalCredit = filteredLedgerRows.reduce((sum: number, r: LedgerRow) => sum + r.credit, 0);
    const totalDebit = filteredLedgerRows.reduce((sum: number, r: LedgerRow) => sum + r.debit, 0);
    const balance = totalCredit - totalDebit;
    return { totalCredit, totalDebit, balance };
  }, [filteredLedgerRows]);

  const handleOpenWarrantyDetails = (w: any) => {
    const phoneMap: Record<string, string> = {
      "Acme Manufacturing": "+91 98450 12345",
      "Green Valley Apts": "+91 98765 43210",
      "Metro Residency": "+91 98450 99876",
      "Sunrise Hospital": "+91 99887 65432",
      "Blue Star Hotels": "+91 90080 11223",
    };
    const addressMap: Record<string, string> = {
      "Acme Manufacturing": "Plot #14, Electronic City, Bengaluru",
      "Green Valley Apts": "Flat 304, Block C, Green Valley, Hyderabad",
      "Metro Residency": "Flat 102, Metro Residency, Pune",
      "Sunrise Hospital": "Road No 2, Banjara Hills, Hyderabad",
      "Blue Star Hotels": "Plot 5, Shivaji Nagar, Mumbai",
    };
    
    const expDate = new Date(w.expiry);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffTime = expDate.getTime() - today.getTime();
    const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    setViewWarranty({
      ...w,
      phone: customer.phone || phoneMap[w.customer] || "+91 90000 12345",
      address: customer.city ? `${customer.city}, India` : (addressMap[w.customer] || "Madhapur, Hyderabad, India"),
      days,
    });
    setIsWarrantyDialogOpen(true);
  };

  const handleConvertToAMC = (row: any) => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("amc_prefill_customer", row.customer);
      sessionStorage.setItem("amc_prefill_product", row.product);
      sessionStorage.setItem("amc_prefill_value", "8000");
      sessionStorage.setItem("amc_prefill_plan", "Gold");
    }
    setIsWarrantyDialogOpen(false);
    router.navigate({ to: "/amc/new" });
  };

  const handleAddNewAmcForCustomer = () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("amc_prefill_customer", customer.name);
      if (productList && productList.length > 0) {
        sessionStorage.setItem("amc_prefill_product", productList[0].name);
      }
      sessionStorage.setItem("amc_prefill_value", "8000");
      sessionStorage.setItem("amc_prefill_plan", "Gold");
    }
    router.navigate({ to: "/amc/new" });
  };

  const handleWhatsAppReminder = (row: any) => {
    const message = `Hello ${row.customer},\n\nThis is a friendly reminder from Synergy Sales & Service that the warranty for your product (${row.product}) registered under ID ${row.id} is expiring on ${row.expiry}.\n\nWe recommend renewing your coverage or converting to an Annual Maintenance Contract (AMC) to ensure uninterrupted service support.\n\nPlease let us know if you would like to proceed.\n\nThank you!`;
    const rawPhone = row.phone?.replace(/[^0-9]/g, "") || "";
    const finalPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const url = `https://api.whatsapp.com/send?phone=${finalPhone}&text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  const handleOpenInvoiceForAmc = (amc: any) => {
    let foundInvoice = invoiceList.find(
      (inv: any) =>
        inv.amount === amc.value ||
        (inv.itemDetails && inv.itemDetails.includes(amc.id))
    );

    if (!foundInvoice) {
      foundInvoice = {
        id: `INV-AMC-${amc.id.split("-")[1] || "MOCK"}`,
        date: amc.start,
        amount: amc.value,
        paid: amc.value,
        status: "Paid",
        due: "—",
        itemDetails: `${amc.plan} covering ${amc.product}`,
      };
    }

    setSelectedInvoice(foundInvoice);
    setIsInvoiceOpen(true);
  };

  const handleImageUpdate = (index: number, base64Image: string) => {
    if (index >= 0 && index < productList.length) {
      const updatedList = [...productList];
      updatedList[index] = { ...updatedList[index], image: base64Image };
      setProductList(updatedList);
      localStorage.setItem(`products_${customer.id}`, JSON.stringify(updatedList));
      
      setSelectedProductDetails((prev: any) => ({
        ...prev,
        image: base64Image
      }));
      toast.success("Product image updated successfully!");
    } else {
      toast.error("Failed to update product image");
    }
  };

  // Form states for New Service
  const [serviceType, setServiceType] = useState("AMC Visit");
  const [servicePriority, setServicePriority] = useState("Medium");
  const [serviceTime, setServiceTime] = useState("");
  const [serviceTech, setServiceTech] = useState("Rahul Sharma");
  const [serviceNotes, setServiceNotes] = useState("");

  // Form Submit Handlers
  const handleNewServiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceTime) {
      toast.error("Please enter a scheduled date/time");
      return;
    }
    const newId = `SR-${Math.floor(10000 + Math.random() * 9000)}`;
    const newService = {
      id: newId,
      customer: customer.name,
      type: serviceType,
      priority: servicePriority,
      status: "Assigned",
      tech: serviceTech,
      scheduled: serviceTime.replace("T", " "),
      city: customer.city,
    };
    const updatedServices = [newService, ...serviceList];
    setServiceList(updatedServices);
    localStorage.setItem(`services_${customer.id}`, JSON.stringify(updatedServices));

    // Append to timeline
    const newTimelineItem = {
      iconName: "Wrench",
      tone: (servicePriority === "Critical" ? "destructive" : servicePriority === "High" ? "warning" : "info") as any,
      title: `Service scheduled (${serviceType})`,
      desc: `${newId} · Assigned to ${serviceTech} · ${serviceNotes || "No notes"}`,
      time: "Just now",
    };
    const updatedTimeline = [newTimelineItem, ...timelineList];
    setTimelineList(updatedTimeline.map(item => ({ ...item, icon: item.iconName === "Receipt" ? Receipt : item.iconName === "MessageSquareWarning" ? MessageSquareWarning : item.iconName === "FileText" ? FileText : item.iconName === "ShieldCheck" ? ShieldCheck : item.iconName === "Package" ? Package : Wrench })));
    localStorage.setItem(`timeline_${customer.id}`, JSON.stringify(updatedTimeline));

    toast.success(`Service call ${newId} scheduled successfully!`);
    setIsNewServiceOpen(false);
    // Reset form
    setServiceType("AMC Visit");
    setServicePriority("Medium");
    setServiceTime("");
    setServiceTech("Rahul Sharma");
    setServiceNotes("");
  };



  return (
    <AppShell>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/customers"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to customers
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to="/customers/$id/new-service" params={{ id: customer.id }}>
              <Wrench className="mr-1.5 h-4 w-4" />
              New Service
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/customers/$id/add-product" params={{ id: customer.id }}>
              <Plus className="mr-1.5 h-4 w-4" />
              Add Product
            </Link>
          </Button>
          <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90" asChild>
            <Link to="/customers/$id/billing" params={{ id: customer.id }}>
              <Receipt className="mr-1.5 h-4 w-4" />
              Create New Bill
            </Link>
          </Button>
        </div>
      </div>

      {/* Profile header */}
      <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <Avatar 
                className="h-16 w-16 shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
                onClick={() => setIsPhotoPreviewOpen(true)}
                title="Click to view full-size profile photo"
              >
                {customer.profileImage ? (
                  <AvatarImage src={customer.profileImage} alt={customer.name} className="object-cover" />
                ) : (
                  <AvatarFallback className="bg-primary text-primary-foreground text-lg font-bold">
                    {customer.name
                      .split(" ")
                      .map((w: string) => w[0])
                      .slice(0, 2)
                      .join("")}
                  </AvatarFallback>
                )}
              </Avatar>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-xl font-bold sm:text-2xl">{customer.name}</h2>
                  <StatusBadge tone={customer.status === "VIP" ? "warning" : "success"}>
                    {customer.status}
                  </StatusBadge>
                </div>
                <div className="mt-1 text-sm text-muted-foreground flex flex-wrap items-center gap-1.5">
                  <span>{customer.id}</span>
                  <span>·</span>
                  <span>{customer.type}</span>
                  <span>·</span>
                  <span>{customer.industry}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 shrink-0" />
                    {customer.contact}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    {customer.phone}
                  </span>
                  {customer.whatsapp && (
                    <span className="inline-flex items-center gap-1 text-success font-medium">
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#25D366] shrink-0 fill-current" xmlns="http://www.w3.org/2000/svg"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>
                      {customer.whatsapp}
                    </span>
                  )}
                  {customer.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      {customer.email}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    {customer.city}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-2 border-[#25D366]/40 text-[#25D366] hover:bg-[#25D366]/10 hover:border-[#25D366]"
                onClick={() => {
                  const phone = (customer.phone || "").replace(/\D/g, "");
                  window.open(`https://wa.me/${phone}`, "_blank");
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 fill-current"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
                </svg>
                WhatsApp
              </Button>
              <AddDrawer
                title="Edit Customer Profile"
                open={isEditOpen}
                onOpenChange={setIsEditOpen}
                onSave={handleSaveEdit}
                onCancel={() => setIsEditOpen(false)}
                trigger={
                  <Button size="sm" onClick={() => setIsEditOpen(true)}>
                    <Edit className="mr-1.5 h-4 w-4" />
                    Edit
                  </Button>
                }
              >
                <Field label="Customer / Company Name" required>
                  <Input
                    placeholder="Enter company name or individual name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                </Field>

                <Field label="Customer Type" required>
                  <Select value={editType} onValueChange={(val) => setEditType(val)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Corporate">Corporate</SelectItem>
                      <SelectItem value="Individual">Individual</SelectItem>
                      <SelectItem value="Housing">Housing Society</SelectItem>
                      <SelectItem value="Government">Government</SelectItem>
                      <SelectItem value="Healthcare">Healthcare</SelectItem>
                      <SelectItem value="Hospitality">Hospitality</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

                <Field label="Contact Person" required>
                  <Input
                    placeholder="Primary contact person"
                    value={editContact}
                    onChange={(e) => setEditContact(e.target.value)}
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Phone Number" required>
                    <Input
                      placeholder="Primary phone number"
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                    />
                  </Field>

                  <Field label="WhatsApp Number">
                    <Input
                      placeholder="WhatsApp number"
                      type="tel"
                      value={editWhatsapp}
                      onChange={(e) => setEditWhatsapp(e.target.value)}
                    />
                  </Field>
                </div>

                <Field label="Email ID">
                  <Input
                    placeholder="email@example.com"
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                  />
                </Field>

                <Field label="GST ID (GSTIN)">
                  <Input
                    placeholder="15-character GSTIN"
                    maxLength={15}
                    value={editGstId}
                    onChange={(e) => setEditGstId(e.target.value.toUpperCase())}
                  />
                </Field>

                <Field label="Registration Date">
                  <Input type="date" value={editRegDate} onChange={(e) => setEditRegDate(e.target.value)} />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Select Zone" required>
                    <Select value={editZone} onValueChange={(val) => setEditZone(val)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select Zone" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="North">North Zone</SelectItem>
                        <SelectItem value="South">South Zone</SelectItem>
                        <SelectItem value="East">East Zone</SelectItem>
                        <SelectItem value="West">West Zone</SelectItem>
                        <SelectItem value="Central">Central Zone</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field label="Reference Source">
                    <Select value={editRefSource} onValueChange={(val) => setEditRefSource(val)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select source" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Referral">Customer Referral</SelectItem>
                        <SelectItem value="Website">Website Form</SelectItem>
                        <SelectItem value="Cold Call">Cold Outreach</SelectItem>
                        <SelectItem value="Event">Trade Event</SelectItem>
                        <SelectItem value="Social Media">Social Media</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                {/* Address Section */}
                <div className="grid grid-cols-2 gap-3">
                  <Field label="House Number">
                    <Input
                      placeholder="e.g. F-No 101"
                      value={editHouseNumber}
                      onChange={(e) => setEditHouseNumber(e.target.value)}
                    />
                  </Field>

                  <Field label="Building Name">
                    <Input
                      placeholder="e.g. Towers"
                      value={editBuildingName}
                      onChange={(e) => setEditBuildingName(e.target.value)}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Landmark">
                    <Input
                      placeholder="Nearby landmark"
                      value={editLandmark}
                      onChange={(e) => setEditLandmark(e.target.value)}
                    />
                  </Field>

                  <Field label="Main Area">
                    <Input
                      placeholder="Main Area / Locality"
                      value={editMainArea}
                      onChange={(e) => setEditMainArea(e.target.value)}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Pincode">
                    <Input
                      placeholder="6-digit pincode"
                      maxLength={6}
                      value={editPincode}
                      onChange={(e) => setEditPincode(e.target.value.replace(/\D/g, ""))}
                    />
                  </Field>

                  <Field label="City" required>
                    <Input
                      placeholder="e.g. Nizamabad"
                      value={editCity}
                      onChange={(e) => setEditCity(e.target.value)}
                    />
                  </Field>
                </div>

                <Field label="Google Map Link">
                  <Input
                    placeholder="https://maps.google.com/?q=..."
                    type="url"
                    value={editMapLink}
                    onChange={(e) => setEditMapLink(e.target.value)}
                  />
                </Field>

                {/* Attachments Section */}
                <Field label="Update Customer Photo">
                  <div className="flex items-center gap-4 border p-2 rounded bg-muted/10">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleEditPhotoChange}
                      className="h-10 cursor-pointer pt-1.5 flex-1"
                    />
                    {editProfileImage && (
                      <img
                        src={editProfileImage}
                        alt="Preview"
                        className="h-12 w-12 rounded-full object-cover border shrink-0"
                      />
                    )}
                  </div>
                </Field>

                <Field label="Add Identity Documents">
                  <div className="space-y-2">
                    <Input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      multiple
                      onChange={handleEditDocumentChange}
                      className="h-10 cursor-pointer pt-1.5 flex-1"
                    />
                    {editUploadedDocs.length > 0 && (
                      <div className="text-xs space-y-1 bg-muted/30 p-2 rounded border border-border/40">
                        {editUploadedDocs.map((doc, idx) => (
                          <div key={idx} className="flex justify-between items-center bg-background px-2 py-1 rounded border border-border/60">
                            <span className="truncate max-w-[200px] font-mono text-[10px]">{doc.name}</span>
                            <span className="text-[10px] text-muted-foreground shrink-0">{doc.size}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </Field>

                <Field label="Additional Note">
                  <Textarea
                    placeholder="Add special instructions, client background info, or internal notes..."
                    rows={3}
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                  />
                </Field>
              </AddDrawer>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Lifetime Value"
          value={`₹${(customer.value / 100000).toFixed(2)}L`}
          hint="Total Revenue"
          icon={Coins}
          tone="primary"
        />
        <StatCard
          label="Customer Type"
          value={customer.amc === "Expired" ? "Expired AMC" : (customer.amc === "Active" || customer.amc === "Expiring") ? "AMC Customer" : "Paid Service"}
          hint="(Warranty / Paid Service / AMC)"
          icon={ShieldCheck}
          tone="info"
        />
        <StatCard
          label="Customer Category"
          value={customer.status === "VIP" ? "VIP Customer" : "Regular Customer"}
          hint="(VIP / Regular)"
          icon={Crown}
          tone="warning"
        />
        <StatCard
          label="Due Amount"
          value="₹68,000"
          hint="2 Pending Invoices"
          icon={Receipt}
          tone="destructive"
        />
      </div>

      <div className="mt-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full justify-start overflow-x-auto h-auto py-1 flex-nowrap shrink-0 scrollbar-none">
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="products">Products</TabsTrigger>
            <TabsTrigger value="invoices">Invoices</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="amc">AMC</TabsTrigger>
            <TabsTrigger value="warranty">Warranty</TabsTrigger>
            <TabsTrigger value="complaints">Complaints</TabsTrigger>
            <TabsTrigger value="services">Service History</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="ledger">Ledger</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>

          <TabsContent value="timeline" className="mt-4">
            <div className="grid gap-4 lg:grid-cols-3">
              <Card className="lg:col-span-2 border-border/70 shadow-[var(--shadow-elegant)]">
                <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle>Activity Timeline</CardTitle>
                  <Button size="sm" variant="outline">
                    <Plus className="h-4 w-4" />
                    Log Activity
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="relative ml-3 space-y-4 border-l pl-6">
                    {timelineList.map((t: any, i: number) => (
                      <div key={i} className="relative">
                        <div
                          className={`absolute -left-[33px] grid h-7 w-7 place-items-center rounded-full ring-4 ring-background ${toneBg[t.tone]}`}
                        >
                          <t.icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="rounded-lg border bg-card p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-medium text-sm">{t.title}</div>
                            <span className="text-xs text-muted-foreground">{t.time}</span>
                          </div>
                          <p className="mt-0.5 text-sm text-muted-foreground">{t.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-4">
                {/* Installation Address */}
                <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Installation Address</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm space-y-2">
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                      <div>
                        {customer.addressDetails ? (
                          <>
                            {[
                              customer.addressDetails.houseNumber,
                              customer.addressDetails.buildingName,
                            ]
                              .filter(Boolean)
                              .join(", ")}
                            {[customer.addressDetails.landmark].filter(Boolean).map((l) => (
                              <div key={l} className="text-xs text-muted-foreground mt-0.5">
                                Landmark: {l}
                              </div>
                            ))}
                            {[customer.addressDetails.mainArea].filter(Boolean).map((a) => (
                              <div key={a} className="mt-0.5">
                                {a}
                              </div>
                            ))}
                            <div className="mt-0.5">
                              {customer.city}{" "}
                              {customer.addressDetails.pincode
                                ? ` - ${customer.addressDetails.pincode}`
                                : ""}
                            </div>
                          </>
                        ) : (
                          <span>
                            Plot 42, Industrial Layout,
                            <br />
                            Peenya, {customer.city} 560058
                          </span>
                        )}
                      </div>
                    </div>
                    {customer.addressDetails?.mapLink && (
                      <div className="pt-1">
                        <a
                          href={customer.addressDetails.mapLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary font-medium hover:underline inline-flex items-center gap-1"
                        >
                          <MapPin className="h-3 w-3 text-primary" /> View on Google Maps
                        </a>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Taxes & Compliance */}
                <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Taxes & Compliance</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm space-y-2">
                    <div>
                      <span className="text-muted-foreground mr-1">GST ID:</span>
                      {customer.gstId || "29ABCDE1234F1Z5"}
                    </div>
                    {(customer.registrationDate || customer.gstId) && (
                      <div>
                        <span className="text-muted-foreground mr-1">Reg. Date:</span>
                        {customer.registrationDate || "15/08/2024"}
                      </div>
                    )}
                    <div>
                      <span className="text-muted-foreground mr-1">PAN:</span> ABCDE1234F
                    </div>
                  </CardContent>
                </Card>

                {/* Operational Details */}
                <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Operational Details</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm space-y-2">
                    <div>
                      <span className="text-muted-foreground mr-1">Zone:</span>
                      {customer.operationalDetails?.zone || "South Zone"}
                    </div>
                    <div>
                      <span className="text-muted-foreground mr-1">Ref. Source:</span>
                      {customer.operationalDetails?.referenceSource || "Referral"}
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Upcoming</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    {[
                      { icon: CalendarClock, text: "AMC visit · Aug 10", tone: "info" },
                      { icon: Receipt, text: "Invoice due · Aug 15", tone: "warning" },
                      { icon: ShieldCheck, text: "AMC renewal · Jan 15", tone: "primary" },
                    ].map((u, i) => (
                      <div
                        key={i}
                        className={`flex items-center gap-2 rounded-md p-2 ${toneBg[u.tone]}`}
                      >
                        <u.icon className="h-4 w-4" />
                        <span className="text-sm font-medium">{u.text}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="products" className="mt-4">
            {productList.length === 0 ? (
              <Card className="border-border/70 p-10 text-center text-muted-foreground">
                No products registered for this customer.
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
                {productList.slice(0, 2).map((p: any, i: number) => {
                  const pPurchase = p.purchase || "2024-08-15";
                  const pWarrantyEndDate = getWarrantyEndDate(pPurchase, p.warranty);
                  const pSerialNo = p.serialNo || `KEC-4-SN-59871${i + 2}`;
                  
                  // Try to find matching services in mock/local services list
                  const completedServicesCount = serviceList.filter(
                    (s: any) => s.status === "Completed"
                  ).length || (i === 1 ? 5 : 3);
                  const lastServiceDate = serviceList.filter(
                    (s: any) => s.status === "Completed"
                  )[0]?.scheduled?.split(" ")[0] || (i === 1 ? "2026-06-02" : "2026-07-12");

                  const serviceOnType = p.amc === "Yes" 
                    ? (i === 1 ? "AMC Silver Active" : "Under AMC Gold") 
                    : "Warranty Coverage";

                  const serviceBadgeText = p.amc === "Yes" 
                    ? `AMC • ${formatDate(pWarrantyEndDate).toUpperCase()}` 
                    : `WARRANTY • ${formatDate(pWarrantyEndDate).toUpperCase()}`;

                  return (
                    <Card key={i} className="overflow-hidden border border-border/70 shadow-[var(--shadow-elegant)] flex flex-col bg-card hover:shadow-md transition-shadow">
                      {/* Image Placeholder Container */}
                      <div className="relative h-40 w-full bg-muted/20 border-b border-border/50 flex items-center justify-center shrink-0 overflow-hidden">
                        {p.image ? (
                          <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <Package className="h-10 w-10 text-muted-foreground/40" />
                        )}
                        
                        {/* Status Badge overlay */}
                        <div className="absolute top-3 right-3">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full border shadow-sm",
                            p.warranty === "Active" 
                              ? "bg-success/15 text-success border-success/20" 
                              : "bg-destructive/15 text-destructive border-destructive/20"
                          )}>
                            <Check className="h-3 w-3 shrink-0" />
                            {p.warranty === "Active" ? "Active" : "Expired"}
                          </span>
                        </div>
                      </div>

                      {/* Content Card Body */}
                      <CardContent className="p-4 flex-1 flex flex-col justify-between">
                        <div className="space-y-4">
                          <div>
                            <h3 className="font-bold text-base text-foreground leading-tight">{p.name}</h3>
                            <p className="text-xs text-muted-foreground mt-1">Serial No: {pSerialNo}</p>
                          </div>

                          <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-3 border-t border-border/70">
                            <div>
                              <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Purchased</div>
                              <div className="text-xs font-semibold text-foreground mt-0.5">{formatDate(pPurchase)}</div>
                            </div>
                            <div>
                              <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Ends On</div>
                              <div className="text-xs font-semibold text-foreground mt-0.5">{formatDate(pWarrantyEndDate)}</div>
                            </div>
                            <div>
                              <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Services</div>
                              <div className="text-xs font-semibold text-foreground mt-0.5">{completedServicesCount} Completed</div>
                            </div>
                            <div>
                              <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Last Service</div>
                              <div className="text-xs font-semibold text-foreground mt-0.5">{formatDate(lastServiceDate)}</div>
                            </div>
                            <div>
                              <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Service On</div>
                              <div className="text-xs font-semibold text-foreground mt-0.5">{serviceOnType}</div>
                            </div>
                            <div className="flex items-end justify-start">
                              <span className={cn(
                                "inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded uppercase border",
                                p.amc === "Yes" 
                                  ? "bg-warning/25 text-warning-foreground border-warning/30" 
                                  : "bg-primary/10 text-primary border-primary/20"
                              )}>
                                {serviceBadgeText}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Buttons Actions */}
                        <div className="flex gap-3 pt-4 border-t border-border/70 mt-4">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="w-[30%] text-xs font-semibold"
                            onClick={() => {
                              setSelectedProductDetails({
                                ...p,
                                serialNo: pSerialNo,
                                purchase: pPurchase,
                                warrantyEndDate: pWarrantyEndDate,
                                completedServicesCount,
                                lastServiceDate,
                                serviceOnType
                              });
                              setSelectedProductIndex(i);
                              setIsProductDetailsOpen(true);
                            }}
                          >
                            View
                          </Button>
                          <Button size="sm" className="flex-1 text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm">
                            <Wrench className="h-3.5 w-3.5" />
                            Schedule Service
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Invoices Tab */}
          <TabsContent value="invoices" className="mt-4">
            <Card className="border-border/70">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                      <th className="px-4 py-2.5 font-medium">Invoice #</th>
                      <th className="px-4 py-2.5 font-medium">Date</th>
                      <th className="px-4 py-2.5 font-medium">Amount</th>
                      <th className="px-4 py-2.5 font-medium">Paid</th>
                      <th className="px-4 py-2.5 font-medium">Balance</th>
                      <th className="px-4 py-2.5 font-medium">Due</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                      <th className="px-4 py-2.5 font-medium text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceList.map((inv: any, i: number) => (
                      <tr key={i} className="border-b last:border-0 hover:bg-muted/10">
                        <td className="px-4 py-3 font-mono text-primary font-medium">{inv.id}</td>
                        <td className="px-4 py-3">{inv.date}</td>
                        <td className="px-4 py-3 font-semibold">₹{inv.amount.toLocaleString("en-IN")}</td>
                        <td className="px-4 py-3">₹{inv.paid.toLocaleString("en-IN")}</td>
                        <td className="px-4 py-3 text-destructive font-medium">
                          ₹{(inv.amount - inv.paid).toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3">{inv.due}</td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            tone={
                              inv.status === "Paid"
                                ? "success"
                                : inv.status === "Partial"
                                  ? "warning"
                                  : inv.status === "Overdue"
                                    ? "destructive"
                                    : "info"
                            }
                          >
                            {inv.status}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedInvoice(inv);
                              setIsInvoiceOpen(true);
                            }}
                            className="h-8 w-8 p-0 hover:bg-muted rounded-full cursor-pointer"
                            title="Open Invoice PDF"
                          >
                            <Receipt className="h-4 w-4 text-emerald-600" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                    {invoiceList.length === 0 && (
                      <tr>
                        <td colSpan={8} className="p-10 text-center text-muted-foreground">
                          No invoices recorded for this customer.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments" className="mt-4">
            {(() => {
              const pendingInvoices = invoiceList.filter((inv: any) => inv.status !== "Paid");
              const totalPending = invoiceList.reduce((sum: number, inv: any) => sum + Math.max(0, (inv.amount || 0) - (inv.paid || 0)), 0);
              const totalPaid = invoiceList.reduce((sum: number, inv: any) => sum + (inv.paid || 0), 0);
              const totalBilled = invoiceList.reduce((sum: number, inv: any) => sum + (inv.amount || 0), 0);

              const handleClearPayment = (invId: string) => {
                const updated = invoiceList.map((inv: any) =>
                  inv.id === invId ? { ...inv, paid: inv.amount, status: "Paid" } : inv
                );
                setInvoiceList(updated);
                if (typeof window !== "undefined") {
                  localStorage.setItem(`invoices_${customer.id}`, JSON.stringify(updated));
                }
                toast.success(`Invoice ${invId} marked as cleared!`);
              };

              return (
                <div className="space-y-5">
                  {/* Summary Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-border/70 bg-card p-4 shadow-[var(--shadow-elegant)]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Billed</div>
                      <div className="mt-1 text-xl font-bold text-foreground">₹{totalBilled.toLocaleString("en-IN")}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{invoiceList.length} invoice(s)</div>
                    </div>
                    <div className="rounded-xl border border-border/70 bg-card p-4 shadow-[var(--shadow-elegant)]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Amount Received</div>
                      <div className="mt-1 text-xl font-bold text-emerald-600">₹{totalPaid.toLocaleString("en-IN")}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{invoiceList.filter((i: any) => i.status === "Paid").length} fully paid</div>
                    </div>
                    <div className="col-span-2 md:col-span-1 rounded-xl border border-destructive/30 bg-destructive/5 p-4 shadow-[var(--shadow-elegant)]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-destructive/70">Pending Balance</div>
                      <div className="mt-1 text-xl font-bold text-destructive">₹{totalPending.toLocaleString("en-IN")}</div>
                      <div className="text-[11px] text-destructive/70 mt-0.5">{pendingInvoices.length} pending invoice(s)</div>
                    </div>
                  </div>

                  {/* Pending Invoices Table */}
                  <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
                    <div className="flex items-center justify-between px-5 py-3.5 border-b bg-muted/20">
                      <div className="flex items-center gap-2">
                        <Receipt className="h-4.5 w-4.5 text-primary" />
                        <h3 className="font-bold text-sm">Payment Ledger</h3>
                      </div>
                      {totalPending > 0 && (
                        <Button
                          size="sm"
                          className="text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={() => {
                            pendingInvoices.forEach((inv: any) => handleClearPayment(inv.id));
                          }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Clear All Pending
                        </Button>
                      )}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b bg-muted/30 text-left text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                            <th className="px-5 py-3">Invoice #</th>
                            <th className="px-5 py-3">Date</th>
                            <th className="px-5 py-3">Due Date</th>
                            <th className="px-5 py-3 text-right">Billed</th>
                            <th className="px-5 py-3 text-right">Received</th>
                            <th className="px-5 py-3 text-right">Balance</th>
                            <th className="px-5 py-3">Status</th>
                            <th className="px-5 py-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {invoiceList.length === 0 ? (
                            <tr>
                              <td colSpan={8} className="px-5 py-10 text-center text-muted-foreground text-xs">
                                No invoices found for this customer.
                              </td>
                            </tr>
                          ) : (
                            invoiceList.map((inv: any) => {
                              const balance = Math.max(0, (inv.amount || 0) - (inv.paid || 0));
                              const isPending = inv.status !== "Paid";
                              return (
                                <tr
                                  key={inv.id}
                                  className={cn(
                                    "border-b last:border-0 transition-colors",
                                    isPending ? "hover:bg-destructive/5" : "hover:bg-muted/10"
                                  )}
                                >
                                  <td className="px-5 py-3 font-mono font-semibold text-primary text-xs">{inv.id}</td>
                                  <td className="px-5 py-3 text-muted-foreground text-xs">{inv.date}</td>
                                  <td className="px-5 py-3 text-muted-foreground text-xs">{inv.due || "—"}</td>
                                  <td className="px-5 py-3 text-right font-semibold">₹{(inv.amount || 0).toLocaleString("en-IN")}</td>
                                  <td className="px-5 py-3 text-right text-emerald-600 font-semibold">₹{(inv.paid || 0).toLocaleString("en-IN")}</td>
                                  <td className="px-5 py-3 text-right">
                                    <span className={cn("font-bold", balance > 0 ? "text-destructive" : "text-muted-foreground")}>
                                      {balance > 0 ? `₹${balance.toLocaleString("en-IN")}` : "—"}
                                    </span>
                                  </td>
                                  <td className="px-5 py-3">
                                    <StatusBadge
                                      tone={
                                        inv.status === "Paid" ? "success"
                                          : inv.status === "Partial" ? "warning"
                                          : inv.status === "Overdue" ? "destructive"
                                          : "info"
                                      }
                                    >
                                      {inv.status}
                                    </StatusBadge>
                                  </td>
                                  <td className="px-5 py-3 text-center">
                                    {isPending ? (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 text-[11px] gap-1 border-emerald-500/40 text-emerald-600 hover:bg-emerald-50 hover:border-emerald-500 cursor-pointer"
                                        onClick={() => handleClearPayment(inv.id)}
                                      >
                                        <CheckCircle2 className="h-3 w-3" />
                                        Clear
                                      </Button>
                                    ) : (
                                      <span className="text-[11px] text-muted-foreground font-medium">Cleared</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                        {invoiceList.length > 0 && (
                          <tfoot>
                            <tr className="border-t bg-muted/20 font-bold text-sm">
                              <td colSpan={3} className="px-5 py-3 text-muted-foreground text-xs uppercase tracking-wide">Total</td>
                              <td className="px-5 py-3 text-right">₹{totalBilled.toLocaleString("en-IN")}</td>
                              <td className="px-5 py-3 text-right text-emerald-600">₹{totalPaid.toLocaleString("en-IN")}</td>
                              <td className="px-5 py-3 text-right text-destructive">
                                {totalPending > 0 ? `₹${totalPending.toLocaleString("en-IN")}` : "—"}
                              </td>
                              <td colSpan={2} />
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  </Card>
                </div>
              );
            })()}
          </TabsContent>

          {/* Service History Tab */}
          <TabsContent value="services" className="mt-4">
            <Card className="border-border/70">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                      <th className="px-4 py-2.5 font-medium">Service ID</th>
                      <th className="px-4 py-2.5 font-medium">Type</th>
                      <th className="px-4 py-2.5 font-medium">Priority</th>
                      <th className="px-4 py-2.5 font-medium">Scheduled</th>
                      <th className="px-4 py-2.5 font-medium">Technician</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {serviceList.map((s: any, i: number) => (
                      <tr key={i} className="border-b last:border-0 hover:bg-muted/10">
                        <td className="px-4 py-3 font-mono text-primary font-medium">{s.id}</td>
                        <td className="px-4 py-3">{s.type}</td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            tone={
                              s.priority === "Critical"
                                ? "destructive"
                                : s.priority === "High"
                                  ? "warning"
                                  : s.priority === "Medium"
                                    ? "info"
                                    : "muted"
                            }
                          >
                            {s.priority}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{s.scheduled}</td>
                        <td className="px-4 py-3 font-medium">{s.tech}</td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            tone={
                              s.status === "Completed"
                                ? "success"
                                : s.status === "In Progress"
                                  ? "info"
                                  : s.status === "Pending"
                                    ? "muted"
                                    : "warning"
                            }
                          >
                            {s.status}
                          </StatusBadge>
                        </td>
                      </tr>
                    ))}
                    {serviceList.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-10 text-center text-muted-foreground">
                          No service records for this customer.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          {/* AMC Contracts Tab */}
          <TabsContent value="amc" className="mt-4">
            <Card className="border-border/70 shadow-xs">
              <div className="p-4 border-b flex justify-between items-center bg-muted/10">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <ShieldCheck className="h-4.5 w-4.5 text-primary" />
                  Active SLA Contracts History
                </h3>
                <Button 
                  size="sm" 
                  onClick={handleAddNewAmcForCustomer}
                  className="cursor-pointer gap-1.5 text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New AMC
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                      <th className="px-4 py-2.5 font-medium">Contract ID</th>
                      <th className="px-4 py-2.5 font-medium">Plan Level</th>
                      <th className="px-4 py-2.5 font-medium">Covered Product</th>
                      <th className="px-4 py-2.5 font-medium">Start Date</th>
                      <th className="px-4 py-2.5 font-medium">Expiry Date</th>
                      <th className="px-4 py-2.5 font-medium text-right">Value</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                      <th className="px-4 py-2.5 font-medium text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customerAmcList.map((a: any, i: number) => (
                      <tr key={i} className="border-b last:border-0 hover:bg-muted/10">
                        <td className="px-4 py-3 font-mono text-primary font-bold">{a.id}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">{a.plan}</td>
                        <td className="px-4 py-3 text-slate-600">{a.product}</td>
                        <td className="px-4 py-3">{a.start}</td>
                        <td className="px-4 py-3">{a.expiry}</td>
                        <td className="px-4 py-3 font-extrabold text-slate-800 text-right">₹{a.value.toLocaleString("en-IN")}</td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            tone={
                              a.status === "Active"
                                ? "success"
                                : a.status === "Expiring"
                                  ? "warning"
                                  : "destructive"
                            }
                          >
                            {a.status}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenInvoiceForAmc(a)}
                            className="h-8 w-8 p-0 hover:bg-muted rounded-full cursor-pointer"
                            title="Open Invoice PDF"
                          >
                            <Receipt className="h-4 w-4 text-emerald-600" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                    {customerAmcList.length === 0 && (
                      <tr>
                        <td colSpan={8} className="p-10 text-center text-muted-foreground italic">
                          No AMC contracts registered for this customer.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          {/* Warranty History Tab */}
          <TabsContent value="warranty" className="mt-4">
            <Card className="border-border/70 shadow-xs">
              <div className="p-4 border-b flex justify-between items-center bg-muted/10">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <ShieldCheck className="h-4.5 w-4.5 text-primary" />
                  Product Warranty Coverage History
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                      <th className="px-4 py-2.5 font-medium">Warranty ID</th>
                      <th className="px-4 py-2.5 font-medium">Product Name</th>
                      <th className="px-4 py-2.5 font-medium">Serial Number</th>
                      <th className="px-4 py-2.5 font-medium">Purchase Date</th>
                      <th className="px-4 py-2.5 font-medium">Expiry Date</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                      <th className="px-4 py-2.5 font-medium text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customerWarrantyList.map((w: any, i: number) => (
                      <tr key={i} className="border-b last:border-0 hover:bg-muted/10">
                        <td className="px-4 py-3 font-mono text-primary font-bold">{w.id}</td>
                        <td className="px-4 py-3 font-semibold text-slate-900">{w.product}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">{w.serial}</td>
                        <td className="px-4 py-3">{w.purchase}</td>
                        <td className="px-4 py-3">{w.expiry}</td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            tone={
                              w.status === "Active"
                                ? "success"
                                : w.status === "Expiring"
                                  ? "warning"
                                  : "destructive"
                            }
                          >
                            {w.status}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenWarrantyDetails(w)}
                            className="h-8 w-8 p-0 hover:bg-muted rounded-full cursor-pointer"
                            title="View Warranty Details"
                          >
                            <Eye className="h-4 w-4 text-primary" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                    {customerWarrantyList.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-10 text-center text-muted-foreground italic">
                          No warranty records found for this customer.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          {/* Other Mock Tabs */}
          {["payments", "complaints", "documents"].map(
            (t) => (
              <TabsContent key={t} value={t} className="mt-4">
                <Card className="border-border/70">
                  <CardContent className="p-10 text-center text-muted-foreground">
                    <Circle className="mx-auto mb-2 h-8 w-8 opacity-30" />
                    Detailed {t} records for {customer.name} appear here.
                  </CardContent>
                </Card>
              </TabsContent>
            ),
          )}

          <TabsContent value="ledger" className="mt-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-base font-bold">Customer Ledger & Account Statement</CardTitle>
                  <p className="text-xs text-muted-foreground">Chronological log of billed charges (Credits) and payments settled (Debits).</p>
                </div>
                <Button variant="outline" size="sm" className="h-8 text-xs font-bold gap-1 cursor-pointer" onClick={() => window.print()}>
                  <Receipt className="h-3.5 w-3.5" /> Export Statement
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Ledger Duration / Date Filters */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-muted/30 border border-border/80 rounded-lg text-xs no-print">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-muted-foreground">Select Duration:</span>
                      <Select value={ledgerDuration} onValueChange={setLedgerDuration}>
                        <SelectTrigger className="h-8 w-[150px] bg-background border-border">
                          <SelectValue placeholder="All Time" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Time</SelectItem>
                          <SelectItem value="this-month">This Month</SelectItem>
                          <SelectItem value="last-30">Last 30 Days</SelectItem>
                          <SelectItem value="last-90">Last 90 Days</SelectItem>
                          <SelectItem value="custom">Custom Date Range</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {ledgerDuration === "custom" && (
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-muted-foreground font-semibold">Start:</span>
                          <Input
                            type="date"
                            value={ledgerStartDate}
                            onChange={(e) => setLedgerStartDate(e.target.value)}
                            className="h-8 py-1 bg-background border-border w-[130px] text-xs font-semibold"
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-muted-foreground font-semibold">End:</span>
                          <Input
                            type="date"
                            value={ledgerEndDate}
                            onChange={(e) => setLedgerEndDate(e.target.value)}
                            className="h-8 py-1 bg-background border-border w-[130px] text-xs font-semibold"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {ledgerDuration !== "all" && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-8 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer px-2"
                      onClick={() => {
                        setLedgerDuration("all");
                        setLedgerStartDate("");
                        setLedgerEndDate("");
                      }}
                    >
                      Clear Filter
                    </Button>
                  )}
                </div>

                {/* Ledger Summary Stats */}
                <div className="grid grid-cols-3 gap-4 p-4 rounded-lg bg-muted/20 border text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold">Total Invoiced (Credits)</span>
                    <span className="text-base font-bold text-foreground">₹{ledgerSummary.totalCredit.toLocaleString("en-IN")}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold">Total Cleared (Debits)</span>
                    <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">₹{ledgerSummary.totalDebit.toLocaleString("en-IN")}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold">Current Balance Due</span>
                    <span className={`text-base font-bold ${ledgerSummary.balance > 0 ? "text-destructive" : "text-emerald-600"}`}>
                      ₹{ledgerSummary.balance.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                {/* Ledger Table */}
                <div className="border rounded-lg overflow-x-auto">
                  <table className="w-full text-sm min-w-[700px]">
                    <thead>
                      <tr className="border-b bg-muted/40 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Reference #</th>
                        <th className="px-4 py-3">Description</th>
                        <th className="px-4 py-3 text-right text-emerald-600">Debit (Payments)</th>
                        <th className="px-4 py-3 text-right text-rose-600">Credit (Charges)</th>
                        <th className="px-4 py-3 text-right">Running Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLedgerRows.map((r: LedgerRow, idx: number) => (
                        <tr key={idx} className="border-b last:border-0 align-middle hover:bg-muted/10">
                          <td className="px-4 py-3 text-xs text-muted-foreground">{r.date}</td>
                          <td className="px-4 py-3 font-mono text-xs font-bold text-primary">{r.ref}</td>
                          <td className="px-4 py-3 text-xs text-foreground/80 truncate max-w-[240px]">{r.description}</td>
                          <td className="px-4 py-3 text-right font-bold text-emerald-600">
                            {r.debit > 0 ? `₹${r.debit.toLocaleString("en-IN")}` : "—"}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-rose-600">
                            {r.credit > 0 ? `₹${r.credit.toLocaleString("en-IN")}` : "—"}
                          </td>
                          <td className="px-4 py-3 text-right font-extrabold text-foreground">
                            ₹{r.runningBalance.toLocaleString("en-IN")}
                          </td>
                        </tr>
                      ))}
                      {filteredLedgerRows.length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-10 text-center text-muted-foreground italic">
                            No ledger transactions logged for the selected period.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notes" className="mt-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardHeader>
                <CardTitle className="text-base">Additional Notes</CardTitle>
              </CardHeader>
              <CardContent className="text-sm">
                {customer.note ? (
                  <p className="whitespace-pre-wrap leading-relaxed text-foreground bg-muted/20 p-4 rounded-lg border border-border">
                    {customer.note}
                  </p>
                ) : (
                  <div className="p-10 text-center text-muted-foreground">
                    <Circle className="mx-auto mb-2 h-8 w-8 opacity-30" />
                    No additional notes recorded for this customer.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Product Details & Registration Modal */}
      <Dialog open={isProductDetailsOpen} onOpenChange={setIsProductDetailsOpen}>
        <DialogContent className="max-w-3xl border-border bg-card max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <div className="p-6 pb-4 border-b border-border/50 shrink-0">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center gap-2 text-foreground">
                <Package className="h-5 w-5 text-primary" />
                Product Details & Registration
              </DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Registered parameters, warranty status, and service history.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {selectedProductDetails && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-2">
                {/* Left Column: Details (2/3 width on desktop) */}
                <div className="md:col-span-2 space-y-6">
                  <div>
                    <h4 className="text-lg font-bold text-foreground leading-tight">
                      {selectedProductDetails.name}
                    </h4>
                    <p className="text-sm text-muted-foreground mt-1 font-mono">
                      Serial/Model No: {selectedProductDetails.serialNo}
                    </p>
                  </div>

                  {/* Registration Details Grid */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-4 pt-4 border-t border-border/70">
                    <div>
                      <span className="text-xs font-semibold text-muted-foreground block uppercase tracking-wider">Purchase Date</span>
                      <span className="text-sm font-bold text-foreground mt-1 block">
                        {formatDate(selectedProductDetails.purchase)}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-muted-foreground block uppercase tracking-wider">Reference Source</span>
                      <span className="text-sm font-bold text-foreground mt-1 block">
                        {selectedProductDetails.referenceBy || "Website Form"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-muted-foreground block uppercase tracking-wider">Warranty Code</span>
                      <span className="text-sm font-bold text-foreground mt-1 block">
                        {selectedProductDetails.warrantyCode || "MDL-2024-K"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-muted-foreground block uppercase tracking-wider">Service Timeline</span>
                      <span className="text-sm font-bold text-foreground mt-1 block">
                        {selectedProductDetails.serviceTimeline || "1 Year"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-muted-foreground block uppercase tracking-wider">Warranty Start</span>
                      <span className="text-sm font-bold text-foreground mt-1 block">
                        {formatDate(selectedProductDetails.warrantyStartDate || selectedProductDetails.purchase)}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-muted-foreground block uppercase tracking-wider">Warranty End</span>
                      <span className="text-sm font-bold text-foreground mt-1 block">
                        {formatDate(selectedProductDetails.warrantyEndDate)}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-muted-foreground block uppercase tracking-wider">1st Free Service</span>
                      <span className="text-sm font-bold text-foreground mt-1 block">
                        {formatDate(selectedProductDetails.firstServiceDate || "2024-11-15")}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-muted-foreground block uppercase tracking-wider">Additional Remark</span>
                      <span className="text-sm font-medium text-foreground mt-1 block max-h-16 overflow-y-auto whitespace-pre-wrap">
                        {selectedProductDetails.additionalRemark || "—"}
                      </span>
                    </div>
                  </div>

                  {/* Service History Details */}
                  <div className="pt-4 border-t border-border/70 space-y-3">
                    <h5 className="font-bold text-sm text-foreground uppercase tracking-wide">Service Statistics</h5>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="bg-muted/30 p-2.5 rounded-lg border border-border/50 text-center">
                        <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Completed</span>
                        <span className="text-base font-bold text-foreground block mt-0.5">
                          {selectedProductDetails.completedServicesCount} Completed
                        </span>
                      </div>
                      <div className="bg-muted/30 p-2.5 rounded-lg border border-border/50 text-center">
                        <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Last Service</span>
                        <span className="text-xs font-bold text-foreground block mt-1">
                          {formatDate(selectedProductDetails.lastServiceDate)}
                        </span>
                      </div>
                      <div className="bg-muted/30 p-2.5 rounded-lg border border-border/50 text-center">
                        <span className="text-[10px] font-semibold text-muted-foreground block uppercase">Next Service</span>
                        <span className="text-xs font-bold text-foreground block mt-1">
                          {formatDate(selectedProductDetails.firstServiceDate || "2026-10-15")}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Installation Details */}
                  {(selectedProductDetails.installationDate || selectedProductDetails.serviceAgent) && (
                    <div className="pt-4 border-t border-border/70 space-y-2">
                      <h5 className="font-bold text-sm text-foreground uppercase tracking-wide">Installation Parameters</h5>
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <span className="text-muted-foreground mr-1">Date:</span>
                          <span className="font-semibold text-foreground">{formatDate(selectedProductDetails.installationDate)}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground mr-1">Time Slot:</span>
                          <span className="font-semibold text-foreground">{selectedProductDetails.timeSlot || "—"}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground mr-1">Agent:</span>
                          <span className="font-semibold text-foreground">{selectedProductDetails.serviceAgent || "—"}</span>
                        </div>
                        {selectedProductDetails.serviceNote && (
                          <div className="col-span-2">
                            <span className="text-muted-foreground mr-1">Note:</span>
                            <span className="text-foreground">{selectedProductDetails.serviceNote}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Column: Media, QR, and Upload (1/3 width on desktop) */}
                <div className="space-y-6 flex flex-col items-center border-l border-border/70 pl-6">
                  {/* Product Image Section */}
                  <div className="w-full space-y-2">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block text-center md:text-left">
                      Product Image
                    </label>
                    <div className="relative h-44 w-full bg-muted/20 border border-border/70 rounded-lg flex items-center justify-center overflow-hidden shadow-sm">
                      {selectedProductDetails.image ? (
                        <img
                          src={selectedProductDetails.image}
                          alt={selectedProductDetails.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Package className="h-12 w-12 text-muted-foreground/30" />
                      )}
                    </div>
                    
                    {/* Image re-upload option */}
                    <div className="flex flex-col items-center w-full gap-2 mt-2">
                      <input
                        type="file"
                        id="product-img-reupload"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              const base64Data = event.target?.result as string;
                              if (selectedProductIndex !== null) {
                                handleImageUpdate(selectedProductIndex, base64Data);
                              }
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      <label
                        htmlFor="product-img-reupload"
                        className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded border border-border bg-card text-foreground hover:bg-muted cursor-pointer transition-colors shadow-xs w-full text-center"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Re-upload Image
                      </label>
                    </div>
                  </div>

                  {/* QR Code Section */}
                  <div className="w-full border-t border-border/70 pt-4 flex flex-col items-center space-y-2">
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
                      Product QR Code
                    </span>
                    
                    <div className="bg-white p-3 rounded-lg border border-border/70 shadow-xs">
                      <svg
                        width="120"
                        height="120"
                        viewBox="0 0 100 100"
                        className="text-black"
                      >
                        <rect width="100" height="100" fill="white" />
                        
                        {/* Top Left Finder Pattern */}
                        <rect x="5" y="5" width="25" height="25" fill="currentColor" />
                        <rect x="10" y="10" width="15" height="15" fill="white" />
                        <rect x="13" y="13" width="9" height="9" fill="currentColor" />
                        
                        {/* Top Right Finder Pattern */}
                        <rect x="70" y="5" width="25" height="25" fill="currentColor" />
                        <rect x="75" y="10" width="15" height="15" fill="white" />
                        <rect x="78" y="13" width="9" height="9" fill="currentColor" />
                        
                        {/* Bottom Left Finder Pattern */}
                        <rect x="5" y="70" width="25" height="25" fill="currentColor" />
                        <rect x="10" y="75" width="15" height="15" fill="white" />
                        <rect x="13" y="78" width="9" height="9" fill="currentColor" />
                        
                        {/* Small Alignment Pattern */}
                        <rect x="75" y="75" width="10" height="10" fill="currentColor" />
                        <rect x="78" y="78" width="4" height="4" fill="white" />
                        <rect x="79" y="79" width="2" height="2" fill="currentColor" />
                        
                        {/* Mock QR timing lines and random pixels Timing */}
                        <line x1="30" y1="13" x2="70" y2="13" stroke="currentColor" strokeDasharray="3,3" strokeWidth="2" />
                        <line x1="13" y1="30" x2="13" y2="70" stroke="currentColor" strokeDasharray="3,3" strokeWidth="2" />
                        
                        <rect x="35" y="25" width="5" height="5" fill="currentColor" />
                        <rect x="45" y="25" width="10" height="5" fill="currentColor" />
                        <rect x="60" y="25" width="5" height="5" fill="currentColor" />
                        <rect x="35" y="35" width="5" height="10" fill="currentColor" />
                        <rect x="50" y="35" width="5" height="5" fill="currentColor" />
                        <rect x="60" y="35" width="10" height="5" fill="currentColor" />
                        <rect x="25" y="45" width="10" height="5" fill="currentColor" />
                        <rect x="40" y="45" width="5" height="15" fill="currentColor" />
                        <rect x="55" y="45" width="15" height="5" fill="currentColor" />
                        <rect x="25" y="55" width="5" height="5" fill="currentColor" />
                        <rect x="45" y="55" width="10" height="5" fill="currentColor" />
                        <rect x="65" y="55" width="5" height="10" fill="currentColor" />
                        <rect x="35" y="65" width="15" height="5" fill="currentColor" />
                        <rect x="55" y="65" width="5" height="5" fill="currentColor" />
                        <rect x="35" y="75" width="5" height="10" fill="currentColor" />
                        <rect x="45" y="75" width="10" height="5" fill="currentColor" />
                        <rect x="60" y="75" width="5" height="10" fill="currentColor" />
                        <rect x="35" y="90" width="15" height="5" fill="currentColor" />
                        <rect x="55" y="85" width="10" height="5" fill="currentColor" />
                      </svg>
                    </div>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {selectedProductDetails.serialNo || "KEC4-SN-99812A"}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="p-6 pt-4 border-t border-border/50 shrink-0">
            <DialogFooter className="mt-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsProductDetailsOpen(false)}
              >
                Close
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Invoice Details Dialog */}
      <Dialog open={isInvoiceOpen} onOpenChange={setIsInvoiceOpen}>
        <DialogContent className="max-w-3xl border-border bg-card max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <div className="p-4 border-b flex justify-between items-center bg-muted/20 shrink-0 no-print">
            <DialogTitle className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <Receipt className="h-4.5 w-4.5 text-primary" />
              Tax Invoice Details — {selectedInvoice?.id}
            </DialogTitle>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="h-8 text-xs font-bold gap-1 cursor-pointer"
              >
                Print
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsInvoiceOpen(false)}
                className="h-8 text-xs font-bold cursor-pointer"
              >
                Close
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 bg-white text-slate-800 space-y-6 print-area">
            {/* Invoice Header */}
            <div className="flex justify-between items-start border-b pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">Synergy Sales & Service</h3>
                <p className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">Appliance Care Partner</p>
                <p className="text-xs text-slate-500 mt-1 max-w-[250px]">F-No: 201, Industrial Park Phase-II, Electronic City, Bengaluru</p>
              </div>
              <div className="text-right">
                <span className="text-[9px] font-black text-white bg-slate-800 px-2 py-0.5 rounded uppercase tracking-wider">Tax Invoice</span>
                <div className="text-xs font-semibold text-slate-500 mt-2">
                  <div className="font-mono text-slate-800 font-bold">{selectedInvoice?.id}</div>
                  <div>Date: {selectedInvoice?.date}</div>
                  <div className="text-emerald-600 font-bold mt-0.5">Status: {selectedInvoice?.status}</div>
                </div>
              </div>
            </div>

            {/* Billed To */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="font-bold text-slate-500 uppercase text-[9px] tracking-wider mb-1">Billed To</div>
                <div className="font-bold text-slate-900">{customer.name}</div>
                <div className="text-slate-600 mt-1">{customer.phone}</div>
                <div className="text-slate-600">{customer.city}, India</div>
              </div>
              <div>
                <div className="font-bold text-slate-500 uppercase text-[9px] tracking-wider mb-1">Details</div>
                <div><span className="font-semibold text-slate-500">Payment Method:</span> UPI/Bank Transfer</div>
                {selectedInvoice?.due && selectedInvoice?.due !== "—" && (
                  <div className="text-destructive font-semibold mt-1">
                    Due Clearance Date: {selectedInvoice.due}
                  </div>
                )}
              </div>
            </div>

            {/* Table */}
            <div className="border rounded-lg overflow-hidden text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b text-slate-600 font-bold uppercase text-[9px]">
                    <th className="p-2.5">Description</th>
                    <th className="p-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b font-medium">
                    <td className="p-2.5">
                      <div className="font-bold text-slate-900">
                        {selectedInvoice?.itemDetails || `Service/Contract Invoice charge for ${customer.name}`}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">Coverage Reference Ref: {selectedInvoice?.id}</div>
                    </td>
                    <td className="p-2.5 text-right font-semibold">
                      ₹{selectedInvoice?.amount?.toLocaleString("en-IN")}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Total breakdown */}
            <div className="flex justify-end pt-2 text-xs">
              <div className="w-64 space-y-2 font-medium text-slate-600">
                <div className="flex justify-between items-center">
                  <span>Subtotal:</span>
                  <span>₹{selectedInvoice?.amount?.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between items-center text-slate-400">
                  <span>GST (18% Included):</span>
                  <span>₹{((selectedInvoice?.amount || 0) * 18 / 118).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center border-t pt-1.5 font-bold text-slate-900">
                  <span>Grand Total:</span>
                  <span>₹{selectedInvoice?.amount?.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between items-center text-emerald-600 font-bold">
                  <span>Amount Paid:</span>
                  <span>₹{selectedInvoice?.paid?.toLocaleString("en-IN")}</span>
                </div>
                {(selectedInvoice?.amount - selectedInvoice?.paid) > 0 && (
                  <div className="flex justify-between items-center text-destructive font-bold border-t border-red-100 bg-red-50 p-1.5 rounded">
                    <span>Balance Due:</span>
                    <span>₹{(selectedInvoice?.amount - selectedInvoice?.paid)?.toLocaleString("en-IN")}</span>
                  </div>
                )}
              </div>
            </div>

          </div>
        </DialogContent>
      </Dialog>

      {/* Warranty Details Dialog */}
      <Dialog open={isWarrantyDialogOpen} onOpenChange={setIsWarrantyDialogOpen}>
        <DialogContent className="sm:max-w-[460px] border-border bg-card">
          <DialogHeader className="pb-2">
            <DialogTitle className="font-black text-lg flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Warranty Agreement Details
            </DialogTitle>
          </DialogHeader>

          {viewWarranty && (
            <div className="space-y-3 text-xs text-slate-800">

              {/* ID & Status Banner */}
              <div className="flex justify-between items-center rounded-lg bg-muted/40 p-3 border">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">Warranty ID</span>
                  <span className="font-mono font-black text-slate-900">{viewWarranty.id}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">Status</span>
                  <StatusBadge
                    tone={
                      viewWarranty.status === "Active"
                        ? "success"
                        : viewWarranty.status === "Expiring"
                          ? "warning"
                          : "destructive"
                    }
                  >
                    {viewWarranty.status}
                  </StatusBadge>
                </div>
              </div>

              {/* Info rows */}
              <div className="space-y-3">
                <div className="flex gap-2.5 items-start">
                  <User className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Customer Name</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.customer}</span>
                  </div>
                </div>

                <div className="flex gap-2.5 items-start">
                  <Phone className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Contact Phone</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.phone}</span>
                  </div>
                </div>

                <div className="flex gap-2.5 items-start">
                  <Building className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Billing Address</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.address}</span>
                  </div>
                </div>

                <div className="flex gap-2.5 items-start border-t pt-3">
                  <Package className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Covered Product</span>
                    <span className="font-semibold text-slate-900">{viewWarranty.product}</span>
                  </div>
                </div>

                <div className="flex gap-2.5 items-start">
                  <FileText className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-500 block">Serial Number</span>
                    <span className="font-semibold text-slate-900 font-mono">{viewWarranty.serial}</span>
                  </div>
                </div>

                <div className="flex gap-2.5 items-start border-t pt-3">
                  <Calendar className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="grid grid-cols-2 gap-x-8">
                    <div>
                      <span className="font-bold text-slate-500 block">Purchase Date</span>
                      <span className="font-semibold text-slate-900">{viewWarranty.purchase}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-500 block">Expiry Date</span>
                      <span className="font-semibold text-slate-900">{viewWarranty.expiry}</span>
                    </div>
                  </div>
                </div>

                {/* Days pill */}
                <div className="bg-primary/5 border border-primary/10 rounded-lg p-3 flex justify-between items-center">
                  <span className="font-bold text-slate-700">Days Remaining</span>
                  <span className={`font-black text-sm ${
                    viewWarranty.days <= 0
                      ? "text-destructive"
                      : viewWarranty.days <= 30
                        ? "text-amber-600"
                        : "text-primary"
                  }`}>
                    {viewWarranty.days > 0
                      ? `${viewWarranty.days} days`
                      : `${Math.abs(viewWarranty.days)} days ago (Expired)`
                    }
                  </span>
                </div>

                {/* WhatsApp Reminder — only for Expired */}
                {viewWarranty.status === "Expired" && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-green-800 flex items-center gap-1.5 text-[11px]">
                        <svg className="h-4 w-4 fill-green-600 shrink-0" viewBox="0 0 24 24">
                          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.262 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.498 1.453 5.418 1.454 5.761 0 10.449-4.686 10.453-10.448.002-2.792-1.08-5.415-3.048-7.387C17.495 1.792 14.887.712 12.1.712 6.342.712 1.655 5.399 1.65 11.162c-.001 1.951.509 3.858 1.478 5.484L2.14 20.88l4.507-1.726zM17.486 14.4c-.299-.149-1.768-.872-2.04-.971-.272-.099-.471-.148-.67.15-.199.297-.768.97-.942 1.168-.173.199-.347.223-.646.074-.3-.149-1.264-.465-2.41-1.487-.892-.795-1.493-1.777-1.668-2.075-.173-.299-.018-.461.13-.61.135-.133.3-.347.449-.52.149-.173.199-.297.298-.495.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.569-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.768-.722 2.016-1.42.248-.699.248-1.299.173-1.42-.075-.122-.272-.196-.57-.345z"/>
                        </svg>
                        WhatsApp Reminder
                      </span>
                      <span className="text-[9px] font-black text-green-700 bg-green-100 px-1.5 py-0.5 rounded uppercase">Direct API</span>
                    </div>
                    <p className="text-[10px] text-slate-500">Pre-fills customer name, product & expiry — opens WhatsApp chat instantly.</p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleWhatsAppReminder(viewWarranty)}
                      className="w-full h-8 border-green-300 bg-white text-green-800 hover:bg-green-50 font-bold text-xs gap-1.5 cursor-pointer"
                    >
                      <svg className="h-3.5 w-3.5 fill-green-600" viewBox="0 0 24 24">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.262 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.498 1.453 5.418 1.454 5.761 0 10.449-4.686 10.453-10.448.002-2.792-1.08-5.415-3.048-7.387C17.495 1.792 14.887.712 12.1.712 6.342.712 1.655 5.399 1.65 11.162c-.001 1.951.509 3.858 1.478 5.484L2.14 20.88l4.507-1.726zM17.486 14.4c-.299-.149-1.768-.872-2.04-.971-.272-.099-.471-.148-.67.15-.199.297-.768.97-.942 1.168-.173.199-.347.223-.646.074-.3-.149-1.264-.465-2.41-1.487-.892-.795-1.493-1.777-1.668-2.075-.173-.299-.018-.461.13-.61.135-.133.3-.347.449-.52.149-.173.199-.297.298-.495.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.569-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.768-.722 2.016-1.42.248-.699.248-1.299.173-1.42-.075-.122-.272-.196-.57-.345z"/>
                      </svg>
                      Send Reminder on WhatsApp
                    </Button>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex gap-2 pt-3 border-t">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => router.navigate({ to: `/customers/${customer.id}` })}
                    className="flex-1 text-xs font-bold h-9 cursor-pointer gap-1.5"
                  >
                    <User className="h-3.5 w-3.5" />
                    Customer Profile
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleConvertToAMC(viewWarranty)}
                    className="flex-1 text-xs font-bold h-9 cursor-pointer gap-1.5 bg-primary hover:bg-primary/90"
                  >
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Convert to AMC
                  </Button>
                </div>

              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Profile Photo Full Size Preview Dialog */}
      <Dialog open={isPhotoPreviewOpen} onOpenChange={setIsPhotoPreviewOpen}>
        <DialogContent className="max-w-lg p-1 bg-black border-none overflow-hidden rounded-xl">
          <DialogTitle className="sr-only">Customer Profile Photo</DialogTitle>
          <div className="relative flex items-center justify-center bg-zinc-950 min-h-[300px] rounded-xl">
            {customer.profileImage ? (
              <img
                src={customer.profileImage}
                alt={customer.name}
                className="max-h-[80vh] w-auto max-w-full object-contain mx-auto rounded-xl"
              />
            ) : (
              <div className="h-48 w-48 rounded-full bg-primary text-primary-foreground text-5xl font-bold flex items-center justify-center">
                {customer.name
                  .split(" ")
                  .map((w: string) => w[0])
                  .slice(0, 2)
                  .join("")}
              </div>
            )}
            <button
              onClick={() => setIsPhotoPreviewOpen(false)}
              className="absolute top-3 right-3 text-white/80 hover:text-white bg-black/40 hover:bg-black/60 p-1.5 rounded-full cursor-pointer transition-colors border border-white/10"
              title="Close Preview"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </DialogContent>
      </Dialog>

    </AppShell>
  );
}
