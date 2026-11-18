import { useRouter, useLoaderData } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { technicians } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Wrench,
  User,
  MapPin,
  Calendar,
  Clock,
  Users,
  X,
} from "lucide-react";
import type { ExtendedCustomer } from "@/features/customers/components/CustomerDetailPage";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Mock technician profiles detailed list matching mockup structure
interface TechnicianDetails {
  name: string;
  empId: string;
  role: string;
  avatarInitials: string;
}

const technicianProfiles: Record<string, TechnicianDetails> = {
  "Rajesh Kumar": {
    name: "Rajesh Kumar",
    empId: "#TECH-991",
    role: "Senior Technician",
    avatarInitials: "RK",
  },
  "Rahul Sharma": {
    name: "Rahul Sharma",
    empId: "#TECH-104",
    role: "HVAC Specialist",
    avatarInitials: "RS",
  },
  "Priya Nair": {
    name: "Priya Nair",
    empId: "#TECH-205",
    role: "Solar Expert",
    avatarInitials: "PN",
  },
  "Ahmed Khan": {
    name: "Ahmed Khan",
    empId: "#TECH-302",
    role: "Electrical Inspector",
    avatarInitials: "AK",
  },
  "Sneha Iyer": {
    name: "Sneha Iyer",
    empId: "#TECH-409",
    role: "Medical Devices Analyst",
    avatarInitials: "SI",
  },
  "Vikram Rao": {
    name: "Vikram Rao",
    empId: "#TECH-501",
    role: "Industrial Lead",
    avatarInitials: "VR",
  },
  "Anita Desai": {
    name: "Anita Desai",
    empId: "#TECH-612",
    role: "Appliances Repairer",
    avatarInitials: "AD",
  },
};

/* ──────────────── Section Card component matching AddCustomerPage ──────────────── */
function SectionCard({
  icon: Icon,
  title,
  accentClass,
  rightAction,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  accentClass: string;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-0">
        <div className={cn("flex items-center justify-between px-5 py-3.5 border-b border-border/60", accentClass)}>
          <div className="flex items-center gap-2.5">
            <Icon className="h-4 w-4 shrink-0" />
            <span className="text-xs font-black uppercase tracking-widest">{title}</span>
          </div>
          {rightAction}
        </div>
        <div className="p-5">{children}</div>
      </CardContent>
    </Card>
  );
}

interface CustomerProductOption {
  name: string;
  id?: string;
  serialNumber?: string | null;
}

export function NewCustomerServicePage() {
  const loaderData = useLoaderData({ strict: false }) as { customer?: ExtendedCustomer } | undefined;
  const baseCustomer = loaderData?.customer;
  const fallbackCustomer: ExtendedCustomer = {
    id: "unknown",
    name: "Customer Profile",
    contact: "Primary Contact",
    phone: "+91 98450 00000",
    city: "Bengaluru",
    type: "Corporate",
    industry: "Retail & Services",
    value: 50000,
    amc: "Active Comprehensive AMC",
    status: "Active",
  };
  const customer = baseCustomer || fallbackCustomer;
  const router = useRouter();

  const [customerProducts] = useState<CustomerProductOption[]>(() => {
    const saved = localStorage.getItem(`products_${customer.id}`);
    if (saved) {
      try {
        return JSON.parse(saved) as CustomerProductOption[];
      } catch {
        // ignore parse error and fall back
      }
    }
    return [
      { name: "Kinetic Solar Inverter Pro-X" },
      { name: "CoolBreeze 2 Ton Split AC" },
      { name: "AquaPure RO Purifier X7" },
    ];
  });

  // Form Fields - Service Information
  const [selectedProduct, setSelectedProduct] = useState(
    customerProducts[0]?.name || "Kinetic Solar Inverter Pro-X"
  );
  const [serviceCategory, setServiceCategory] = useState("Repair");
  const [serviceType, setServiceType] = useState<"Warranty" | "Out-of-Warranty" | "AMC">("Warranty");

  const handleServiceTypeChange = (val: "Warranty" | "Out-of-Warranty" | "AMC") => {
    setServiceType(val);
  };
  const [serviceLocation, setServiceLocation] = useState(
    customer.address || "124, Rose Garden Apartments, Sector 45"
  );
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().split("T")[0]);
  const [timeSlot, setTimeSlot] = useState("Afternoon (13:00 - 16:00)");
  const [complaintRemark, setComplaintRemark] = useState(
    "Customer reports intermittent power fluctuations when switching to battery mode. Requires inspection of the inverter PCB and battery connection status."
  );

  // Form Fields - Technician Fleet
  const [assignedTech, setAssignedTech] = useState("Rajesh Kumar");
  const [internalNote, setInternalNote] = useState(
    "Prioritize this visit as customer is an AMC Platinum member. Bring spare PCB kit V3.2."
  );

  // Look up current technician details
  const techDetails = technicianProfiles[assignedTech] || {
    name: assignedTech,
    empId: "#TECH-000",
    role: "Technician",
    avatarInitials: "T",
  };

  // Form Submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!serviceLocation.trim()) {
      toast.error("Service location is required");
      return;
    }

    if (!scheduledDate) {
      toast.error("Scheduled date is required");
      return;
    }

    // Save service call to localStorage
    const newServiceId = `SR-${Math.floor(10000 + Math.random() * 9000)}`;
    const newService = {
      id: newServiceId,
      customer: customer.name,
      type: `${serviceCategory} (${serviceType})`,
      priority: serviceType === "Warranty" ? "High" : "Medium",
      status: "Assigned",
      tech: assignedTech,
      scheduled: `${scheduledDate} ${timeSlot.split(" ")[0]}`,
      city: customer.city,
    };

    // Update services list
    const savedServices = localStorage.getItem(`services_${customer.id}`);
    const servicesList = savedServices ? JSON.parse(savedServices) : [
      {
        id: "SR-10199",
        customer: customer.name,
        type: "HVAC Maintenance",
        priority: "Medium",
        status: "Completed",
        tech: "Rahul Sharma",
        scheduled: "2024-07-20",
        city: customer.city,
      },
    ];
    servicesList.unshift(newService);
    localStorage.setItem(`services_${customer.id}`, JSON.stringify(servicesList));

    // Update timeline
    const savedTimeline = localStorage.getItem(`timeline_${customer.id}`);
    const timelineList = savedTimeline ? JSON.parse(savedTimeline) : [];
    
    const newTimelineItem = {
      iconName: "Wrench",
      tone: "info",
      title: `Service Request Created (${newServiceId})`,
      desc: `${serviceCategory} scheduled for ${selectedProduct} on ${scheduledDate}. Assigned to ${assignedTech}. Notes: ${complaintRemark}`,
      time: "Just now",
    };
    timelineList.unshift(newTimelineItem);
    localStorage.setItem(`timeline_${customer.id}`, JSON.stringify(timelineList));

    toast.success(`Service request ${newServiceId} created successfully!`);

    router.navigate({ to: "/customers/$id", params: { id: customer.id } });
  };

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
            onClick={() => router.navigate({ to: "/customers/$id", params: { id: customer.id } })}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-bold tracking-tight">Create Service Request</span>
        </div>
      }
      subtitle="Schedule installation, inspection, or maintenance calls for this customer."
    >
      <div className="space-y-5 pb-28">
        {/* Customer Identity Banner */}
        <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary font-bold">
                <User className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-foreground flex items-center gap-2">
                  <span>{customer.name}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground font-semibold">
                    {customer.id}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-primary/70" />
                    {customer.city ? `${customer.city}, India` : "India"}
                  </span>
                  {customer.phone && (
                    <span className="text-muted-foreground">
                      Tel: {customer.phone}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                {customer.status || "Active Customer"}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Left Column: Service Details & Scheduling (lg:col-span-2) */}
            <div className="lg:col-span-2 space-y-5">
              <SectionCard
                icon={Wrench}
                title="1. Service Details & Scheduling"
                accentClass="bg-primary/5 text-primary"
              >
                <div className="space-y-4">
                  {/* Row 1: Product Selection & Service Category */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                        Product Selection <span className="text-destructive font-bold">*</span>
                      </label>
                      <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                        <SelectTrigger className="h-10 text-sm bg-background">
                          <SelectValue placeholder="Select Product" />
                        </SelectTrigger>
                        <SelectContent>
                          {customerProducts.map((p, idx) => (
                            <SelectItem key={idx} value={p.name}>
                              {p.name}
                            </SelectItem>
                          ))}
                          <SelectItem value="Kinetic Solar Inverter Pro-X">Kinetic Solar Inverter Pro-X</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                        Service Category <span className="text-destructive font-bold">*</span>
                      </label>
                      <Select value={serviceCategory} onValueChange={setServiceCategory}>
                        <SelectTrigger className="h-10 text-sm bg-background">
                          <SelectValue placeholder="Select Category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Installation">Installation</SelectItem>
                          <SelectItem value="Maintenance">Maintenance</SelectItem>
                          <SelectItem value="Repair">Repair</SelectItem>
                          <SelectItem value="AMC Visit">AMC Visit</SelectItem>
                          <SelectItem value="Audit/Testing">Audit/Testing</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Row 2: Service Type pills selector */}
                  <div>
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      Service Type <span className="text-destructive font-bold">*</span>
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      {(["Warranty", "Out-of-Warranty", "AMC"] as const).map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => handleServiceTypeChange(type)}
                          className={cn(
                            "px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer",
                            serviceType === type
                              ? "bg-primary/10 border-primary text-primary font-bold shadow-2xs"
                              : "bg-background border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Row 3: Service Location */}
                  <div>
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      Service Location <span className="text-destructive font-bold">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                      </span>
                      <Input
                        value={serviceLocation}
                        onChange={(e) => setServiceLocation(e.target.value)}
                        placeholder="Enter service address"
                        className="h-10 pl-9 text-sm bg-background"
                        required
                      />
                    </div>
                  </div>

                  {/* Row 4: Scheduled Date & Time Slot */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                        <Calendar className="h-3.5 w-3.5 text-primary" />
                        <span>Scheduled Date</span> <span className="text-destructive font-bold">*</span>
                      </label>
                      <Input
                        type="date"
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        className="h-10 text-sm bg-background"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        <span>Time Slot</span> <span className="text-destructive font-bold">*</span>
                      </label>
                      <Select value={timeSlot} onValueChange={setTimeSlot}>
                        <SelectTrigger className="h-10 text-sm bg-background">
                          <SelectValue placeholder="Select Time Slot" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Morning (09:00 - 12:00)">Morning (09:00 - 12:00)</SelectItem>
                          <SelectItem value="Afternoon (13:00 - 16:00)">Afternoon (13:00 - 16:00)</SelectItem>
                          <SelectItem value="Evening (16:00 - 19:00)">Evening (16:00 - 19:00)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Row 5: Complaint / Remark */}
                  <div>
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      Complaint / Remark
                    </label>
                    <Textarea
                      value={complaintRemark}
                      onChange={(e) => setComplaintRemark(e.target.value)}
                      placeholder="Describe the complaint or technician instructions..."
                      rows={4}
                      className="text-sm bg-background resize-none"
                    />
                  </div>
                </div>
              </SectionCard>
            </div>

            {/* Right Column: Technician Fleet (lg:col-span-1) */}
            <div className="space-y-5">
              <SectionCard
                icon={Users}
                title="2. Technician Assignment"
                accentClass="bg-blue-500/5 text-blue-600 dark:text-blue-400"
              >
                <div className="space-y-4">
                  {/* Select Technician */}
                  <div>
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      Assign Field Technician <span className="text-destructive font-bold">*</span>
                    </label>
                    <Select value={assignedTech} onValueChange={setAssignedTech}>
                      <SelectTrigger className="h-10 text-sm bg-background">
                        <SelectValue placeholder="Select Technician" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Rajesh Kumar">Rajesh Kumar (Senior Technician)</SelectItem>
                        {technicians.map((t) => (
                          <SelectItem key={t.id} value={t.name}>
                            {t.name} ({t.skills[0]} Specialist)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Technician Profile Card */}
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5 flex items-center gap-3">
                    <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-base border border-primary/20 shrink-0">
                      {techDetails.avatarInitials}
                    </div>

                    <div className="space-y-0.5 min-w-0">
                      <div className="font-bold text-foreground text-sm truncate">{techDetails.name}</div>
                      <div className="text-xs text-muted-foreground font-semibold">Emp ID: {techDetails.empId}</div>
                      <div className="text-[10px] uppercase font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded w-fit">
                        {techDetails.role}
                      </div>
                    </div>
                  </div>

                  {/* Technician Internal Note */}
                  <div>
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1 mb-1.5">
                      Technician Dispatch Notes
                    </label>
                    <Textarea
                      value={internalNote}
                      onChange={(e) => setInternalNote(e.target.value)}
                      placeholder="Add internal note or part kits for the field technician..."
                      rows={4}
                      className="text-sm bg-background resize-none"
                    />
                  </div>
                </div>
              </SectionCard>
            </div>
          </div>

          {/* Action Buttons Footer matching AddCustomerPage */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.navigate({ to: "/customers/$id", params: { id: customer.id } })}
              className="h-10 px-5 text-xs font-semibold gap-1.5 border-border/70 hover:bg-muted cursor-pointer"
            >
              <X className="h-4 w-4" />
              Cancel
            </Button>
            <Button
              type="submit"
              className="h-10 px-6 text-xs font-bold gap-1.5 bg-primary hover:bg-primary/95 text-white shadow-md cursor-pointer"
            >
              <Wrench className="h-4 w-4" />
              Assign Service Request
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
