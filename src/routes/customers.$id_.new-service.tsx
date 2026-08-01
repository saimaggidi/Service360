import { createFileRoute, Link, useRouter, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { customers, technicians } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import {
  ArrowLeft,
  Wrench,
  User,
  MapPin,
  Calendar,
  Clock,
  Briefcase,
  Users,
  Settings,
  ChevronDown,
} from "lucide-react";
import { ExtendedCustomer } from "./customers.$id";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/customers/$id_/new-service")({
  loader: ({ params }) => {
    const c = customers.find((x) => x.id === params.id);
    if (!c) throw notFound();
    return { customer: c };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `Create Service Request for ${loaderData?.customer.name ?? "Customer"} — Service360` },
    ],
  }),
  component: CreateServicePage,
});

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

function CreateServicePage() {
  const { customer: baseCustomer } = Route.useLoaderData();
  const customer = baseCustomer as ExtendedCustomer;
  const router = useRouter();

  // Load customer products from localStorage or use defaults
  const [customerProducts] = useState<any[]>(() => {
    const saved = localStorage.getItem(`products_${customer.id}`);
    if (saved) return JSON.parse(saved);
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
  const [serviceLocation, setServiceLocation] = useState(
    "124, Rose Garden Apartments, Gurgaon Sector 45"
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
    <AppShell>
      <div className="flex flex-col gap-6 max-w-5xl mx-auto px-4 py-2">
        
        {/* Header Section */}
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/10 p-4 rounded-xl border">
          <div className="flex items-center gap-3">
            <Link
              to="/customers/$id"
              params={{ id: customer.id }}
              className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border shadow-sm bg-background"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl font-black tracking-tight">Create Service Request</h1>
              <p className="text-xs text-muted-foreground mt-0.5">Schedule installation, inspection, or maintenance calls.</p>
            </div>
          </div>
        </div>

        {/* Customer Profile Banner */}
        <div className="rounded-xl border bg-card p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold leading-none">{customer.name}</h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="font-mono bg-muted px-1.5 py-0.5 rounded">ID: {customer.id}</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {customer.city}, India
                </span>
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Account Status</div>
            <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-success">
              <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
              ● New Customer
            </div>
          </div>
        </div>

        {/* Form Grid */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            
            {/* Left Card: Service Information (Col-span 2) */}
            <div className="md:col-span-2 space-y-6">
              <Card className="overflow-hidden border border-border shadow-sm">
                <div className="bg-muted/40 border-b px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-foreground">
                    <Wrench className="h-5 w-5 text-primary" />
                    Service Information
                  </div>
                </div>

                <CardContent className="p-6 space-y-5">
                  
                  {/* Row 1: Product Selection & Service Category */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-foreground">Product Selection</label>
                      <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                        <SelectTrigger className="bg-background">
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

                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-foreground">Service Category</label>
                      <Select value={serviceCategory} onValueChange={setServiceCategory}>
                        <SelectTrigger className="bg-background">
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
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-foreground block">Service Type</label>
                    <div className="flex flex-wrap items-center gap-2">
                      {(["Warranty", "Out-of-Warranty", "AMC"] as const).map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setServiceType(type)}
                          className={`px-4 py-2 text-sm font-semibold rounded-lg border transition-all ${
                            serviceType === type
                              ? "bg-primary/10 border-primary text-primary shadow-sm"
                              : "bg-background border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Row 3: Service Location */}
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-foreground">Service Location</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                      </span>
                      <Input
                        value={serviceLocation}
                        onChange={(e) => setServiceLocation(e.target.value)}
                        placeholder="Enter service address"
                        className="pl-9 bg-background"
                        required
                      />
                    </div>
                  </div>

                  {/* Row 4: Scheduled Date & Time Slot */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-foreground">Scheduled Date</label>
                      <Input
                        type="date"
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        className="bg-background"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-foreground">Time Slot</label>
                      <Select value={timeSlot} onValueChange={setTimeSlot}>
                        <SelectTrigger className="bg-background">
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
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-foreground">Complaint / Remark</label>
                    <Textarea
                      value={complaintRemark}
                      onChange={(e) => setComplaintRemark(e.target.value)}
                      placeholder="Describe the complaint or technician instructions..."
                      rows={4}
                      className="bg-background"
                    />
                  </div>

                </CardContent>
              </Card>
            </div>

            {/* Right Card: Technician Fleet (Col-span 1) */}
            <div className="space-y-6">
              <Card className="overflow-hidden border border-border shadow-sm">
                <div className="bg-muted/40 border-b px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-foreground">
                    <Users className="h-5 w-5 text-primary" />
                    Technician Fleet
                  </div>
                </div>

                <CardContent className="p-6 space-y-6">
                  
                  {/* Select Technician */}
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-foreground">Assign Technician</label>
                    <Select value={assignedTech} onValueChange={setAssignedTech}>
                      <SelectTrigger className="bg-background">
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

                  {/* Technician Profile sub-card */}
                  <div className="rounded-xl border bg-muted/40 p-4 flex items-center gap-3">
                    {/* Avatar Initials Circle */}
                    <div className="h-12 w-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-lg border">
                      {techDetails.avatarInitials}
                    </div>

                    <div className="space-y-1">
                      <div className="font-bold text-foreground text-sm">{techDetails.name}</div>
                      <div className="text-xs text-muted-foreground font-semibold">Emp ID: {techDetails.empId}</div>
                      <div className="text-[10px] uppercase font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded w-fit">
                        {techDetails.role}
                      </div>
                    </div>
                  </div>

                  {/* Technician Internal Note */}
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-foreground">Technician Internal Note</label>
                    <Textarea
                      value={internalNote}
                      onChange={(e) => setInternalNote(e.target.value)}
                      placeholder="Add internal note for the field technician..."
                      rows={6}
                      className="bg-background"
                    />
                  </div>

                </CardContent>
              </Card>
            </div>

          </div>

          {/* Actions Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <Button
              variant="outline"
              type="button"
              asChild
              className="min-w-[100px]"
            >
              <Link to="/customers/$id" params={{ id: customer.id }}>Cancel</Link>
            </Button>
            <Button
              type="submit"
              className="bg-primary hover:bg-primary/95 text-white gap-2 font-semibold px-5"
            >
              <Wrench className="h-4 w-4 text-white" />
              Assign Service
            </Button>
          </div>

        </form>

      </div>
    </AppShell>
  );
}
