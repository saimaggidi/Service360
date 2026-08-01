import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Calendar,
  Clock,
  User,
  Phone,
  MapPin,
  Wrench,
  AlertOctagon,
  Save,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { customers as defaultCustomers } from "@/lib/mock-data";

export const Route = createFileRoute("/services_/new")({
  head: () => ({
    meta: [
      { title: "Schedule Service Call — Service360" },
      { name: "description", content: "Schedule a field service call, dispatch technicians, and set SLAs." },
    ],
  }),
  component: NewServiceCallPage,
});

const serviceTypes = ["AMC Visit", "Installation", "Complaint / Repair", "Warranty Service", "Relocation"];
const priorities = ["Critical", "High", "Medium", "Low"];
const timeSlots = ["Morning (09:00 AM - 12:00 PM)", "Afternoon (12:00 PM - 03:00 PM)", "Evening (03:00 PM - 06:00 PM)"];
const staticTechnicians = [
  { id: "TCH-01", name: "Rahul Sharma", city: "Bengaluru" },
  { id: "TCH-02", name: "Priya Nair", city: "Hyderabad" },
  { id: "TCH-03", name: "Ahmed Khan", city: "Chennai" },
  { id: "TCH-04", name: "Sneha Iyer", city: "Pune" },
  { id: "TCH-05", name: "Vikram Rao", city: "Ahmedabad" },
  { id: "TCH-06", name: "Anita Desai", city: "Mumbai" },
];

const defaultProducts = [
  "HVAC Central Unit",
  "RO Water Purifier Pro",
  "Medical Chiller 500L",
  "Split AC 2 Ton x12",
  "Solar Panel 5kW System",
  "Industrial Air Compressor",
  "Medical Oxygen Generator",
  "Cold Storage Refrigeration Unit",
  "Solar Inverter Pro 3kW",
  "Water Purifier Industrial RO",
  "Medical Sterilizer Chamber",
  "VRF Air Conditioning System",
];

/* ──────────────── Section Card component ──────────────── */
function SectionCard({
  icon: Icon,
  title,
  accentClass,
  children,
}: {
  icon: any;
  title: string;
  accentClass: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-0">
        <div className={cn("flex items-center gap-2.5 px-5 py-3.5 border-b border-border/60", accentClass)}>
          <Icon className="h-4 w-4 shrink-0" />
          <span className="text-xs font-black uppercase tracking-widest">{title}</span>
        </div>
        <div className="p-5">{children}</div>
      </CardContent>
    </Card>
  );
}

/* ─────────────────── Field label helper ─────────────────── */
function FL({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-foreground/70">
        {label}{required && <span className="text-destructive ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

function NewServiceCallPage() {
  const router = useRouter();
  const today = new Date().toISOString().split("T")[0];

  // Customers
  const [customers, setCustomers] = useState<any[]>([]);
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("customers_list");
      if (saved) {
        setCustomers(JSON.parse(saved));
      } else {
        const mapped = defaultCustomers.map(c => ({ id: c.id, name: c.name, phone: c.phone || "+91 90000 12345", city: c.city || "Bengaluru" }));
        setCustomers(mapped);
      }
    }
  }, []);

  // Form Fields State
  const [customerId, setCustomerId] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestCity, setGuestCity] = useState("Bengaluru");
  const [selectedProduct, setSelectedProduct] = useState("HVAC Central Unit");
  const [serviceType, setServiceType] = useState("AMC Visit");
  const [priority, setPriority] = useState("Medium");
  const [scheduledDate, setScheduledDate] = useState(today);
  const [scheduledTime, setScheduledTime] = useState(timeSlots[0]);
  const [techId, setTechId] = useState("—");
  const [remarks, setRemarks] = useState("");

  const isGuest = customerId === "__guest__";

  const handleSchedule = () => {
    const customerObj = isGuest
      ? { name: guestName || "Walk-in Guest", phone: guestPhone, city: guestCity }
      : (() => {
          const found = customers.find(c => c.id === customerId);
          return found ? { name: found.name, phone: found.phone, city: found.city } : { name: "Guest Customer", phone: "", city: "Bengaluru" };
        })();

    if (!customerId) {
      toast.error("Please select a customer account or select Guest mode.");
      return;
    }

    if (isGuest && (!guestName || !guestPhone)) {
      toast.error("Please fill guest name and phone number.");
      return;
    }

    const newSrId = `SR-${Math.floor(10291 + Math.random() * 1000)}`;
    const selectedTech = staticTechnicians.find(t => t.id === techId)?.name || "Unassigned";
    
    // Formatting scheduled time
    const cleanTime = scheduledTime.includes("Morning") 
      ? "Today 09:30" 
      : scheduledTime.includes("Afternoon") 
        ? "Today 13:00" 
        : "Today 16:30";
    
    const displayScheduled = `${scheduledDate === today ? "Today" : scheduledDate} (${cleanTime.split(" ")[1]})`;

    const newCall = {
      id: newSrId,
      customer: customerObj.name,
      product: selectedProduct,
      type: serviceType,
      priority: priority,
      status: selectedTech !== "Unassigned" ? "Scheduled" : "Pending",
      tech: selectedTech,
      scheduled: displayScheduled,
      city: customerObj.city,
      remarks: remarks
    };

    if (typeof window !== "undefined") {
      const savedList = localStorage.getItem("service_calls_list");
      const list = savedList ? JSON.parse(savedList) : [];
      list.unshift(newCall);
      localStorage.setItem("service_calls_list", JSON.stringify(list));
    }

    toast.success(`Service Request ${newSrId} scheduled successfully!`);
    router.navigate({ to: "/service-list" });
  };

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
            onClick={() => router.navigate({ to: "/service-list" })}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-bold tracking-tight">Create Service Request & Schedule Call</span>
        </div>
      }
      subtitle="Schedule field technicians, select customer & equipment, assign priority SLA, configure time-slot bookings."
    >
      <div className="max-w-3xl mx-auto space-y-5 pb-28">

        {/* SECTION 1: Customer Details */}
        <SectionCard icon={User} title="1. Customer Information" accentClass="bg-primary/5 text-primary">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div className="sm:col-span-2">
              <FL label="Select Customer" required>
                <Select value={customerId} onValueChange={setCustomerId}>
                  <SelectTrigger><SelectValue placeholder="Select existing customer…" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__guest__">
                      <span className="flex items-center gap-2 font-semibold text-primary">
                        <User className="h-3.5 w-3.5" /> Guest Walk-in / Prospect
                      </span>
                    </SelectItem>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} {c.phone ? `(${c.phone})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FL>
            </div>

            {isGuest && (
              <>
                <FL label="Guest Customer Name" required>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Enter full name…"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </FL>
                <FL label="Phone Number" required>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="+91 XXXXX XXXXX"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </FL>
                <div className="sm:col-span-2">
                  <FL label="Service Location City" required>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="e.g. Hyderabad, Bengaluru, Pune…"
                        value={guestCity}
                        onChange={(e) => setGuestCity(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                  </FL>
                </div>
              </>
            )}

          </div>
        </SectionCard>

        {/* SECTION 2: Product & Service Parameters */}
        <SectionCard icon={Wrench} title="2. Product & Service Parameters" accentClass="bg-emerald-500/5 text-emerald-700">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div className="sm:col-span-2">
              <FL label="Select Product / Equipment" required>
                <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                  <SelectTrigger><SelectValue placeholder="Select product system…" /></SelectTrigger>
                  <SelectContent>
                    {defaultProducts.map((p) => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FL>
            </div>

            <FL label="Service Category Type" required>
              <Select value={serviceType} onValueChange={setServiceType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {serviceTypes.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FL>

            <FL label="SLA Priority" required>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {priorities.map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FL>

            <FL label="Scheduled Date" required>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="pl-9" />
              </div>
            </FL>

            <FL label="Scheduled Time Slot" required>
              <Select value={scheduledTime} onValueChange={setScheduledTime}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {timeSlots.map((ts) => (
                    <SelectItem key={ts} value={ts}>{ts}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FL>

          </div>
        </SectionCard>

        {/* SECTION 3: Field dispatch */}
        <SectionCard icon={AlertOctagon} title="3. Dispatch & Allocation" accentClass="bg-blue-500/5 text-blue-700">
          <FL label="Assign Technician">
            <Select value={techId} onValueChange={setTechId}>
              <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="—">Unassigned (Hold in Queue)</SelectItem>
                {staticTechnicians.map((t) => (
                  <SelectItem key={t.id} value={t.id}>{t.name} ({t.city})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FL>
        </SectionCard>

        {/* SECTION 4: Remarks */}
        <SectionCard icon={MessageSquare} title="4. Issue Description & Remarks" accentClass="bg-amber-500/5 text-amber-700">
          <Textarea
            placeholder="Describe product issue, component failure symptoms, or special technician instructions..."
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            rows={3}
            className="resize-none"
          />
        </SectionCard>

        {/* Submit Actions */}
        <div className="flex items-center gap-3 justify-end">
          <Button
            variant="outline"
            onClick={() => router.navigate({ to: "/service-list" })}
            className="border-border/70 hover:bg-muted font-bold px-6 cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSchedule}
            className="bg-primary hover:bg-primary/95 text-white font-bold px-8 cursor-pointer shadow-md gap-1.5"
          >
            <Save className="h-4 w-4" />
            Schedule & Dispatch
          </Button>
        </div>

      </div>
    </AppShell>
  );
}

