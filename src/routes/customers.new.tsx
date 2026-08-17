import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { ExtendedCustomer } from "./customers.$id";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/data-primitives";
import { customers } from "@/lib/mock-data";
import { ChevronLeft, Save, X, User, ShieldCheck, MapPin, Settings, ArrowLeft, Upload } from "lucide-react";
import { toast } from "sonner";

type CustomerNewSearch = {
  name?: string;
  phone?: string;
  address?: string;
  source?: string;
  leadId?: string;
  value?: string;
};

export const Route = createFileRoute("/customers/new")({
  validateSearch: (search: Record<string, unknown>): CustomerNewSearch => {
    return {
      name: (search.name as string) || undefined,
      phone: (search.phone as string) || undefined,
      address: (search.address as string) || undefined,
      source: (search.source as string) || undefined,
      leadId: (search.leadId as string) || undefined,
      value: (search.value as string) || undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Add New Customer — Service360" },
      {
        name: "description",
        content: "Create a detailed customer account with address, profile and compliance records.",
      },
    ],
  }),
  component: AddCustomerPage,
});

function AddCustomerPage() {
  const router = useRouter();
  const search = Route.useSearch();

  // Form State
  const [name, setName] = useState(search.name || "");
  const [type, setType] = useState("Individual");
  const [contact, setContact] = useState(search.name || "");
  const [phone, setPhone] = useState(search.phone || "");
  const [whatsapp, setWhatsapp] = useState(search.phone || "");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState(search.address ? `Converted from Lead ID: ${search.leadId || ""}. Original Address: ${search.address}` : "");

  // Taxes
  const [gstId, setGstId] = useState("");
  const [regDate, setRegDate] = useState("");

  // Address
  const [houseNumber, setHouseNumber] = useState(search.address || "");
  const [buildingName, setBuildingName] = useState("");
  const [landmark, setLandmark] = useState("");
  const [pincode, setPincode] = useState("");
  const [city, setCity] = useState("Nizamabad");
  const [mapLink, setMapLink] = useState("");

  // Zone & Main Area mapping
  const zoneAreasMap: Record<string, string[]> = {
    North: ["Delhi NCR", "Punjab", "Haryana", "Adilabad"],
    South: ["KA", "TN", "KL", "AP", "TG", "Armoor", "Banswada", "Arsapally", "Basar", "Balkonda"],
    West: ["MH", "GJ", "GA", "Bhaimsa", "Beerkur"],
    East: ["WB", "OD", "Northeast", "Asifa Bad"],
    Central: ["Arya Nagar", "Vinayak Nagar"]
  };

  // Operational
  const [zone, setZone] = useState("South");
  const [mainArea, setMainArea] = useState("KA");
  const [refSource, setRefSource] = useState(search.source || "Referral");

  const availableAreas = zoneAreasMap[zone] || [];

  const handleZoneChange = (newZone: string) => {
    setZone(newZone);
    const areas = zoneAreasMap[newZone] || [];
    if (areas.length > 0) {
      setMainArea(areas[0]);
    } else {
      setMainArea("");
    }
  };

  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [uploadedDocs, setUploadedDocs] = useState<any[]>([]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDocumentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setUploadedDocs((prev) => [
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

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Basic validation
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = "Customer/Company name is required";
    if (!phone.trim()) newErrors.phone = "Phone number is required";
    if (!contact.trim()) newErrors.contact = "Contact person is required";
    if (!city.trim()) newErrors.city = "City is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const nextNum = customers.length + 1001;
    const newId = `CUS-${nextNum}`;

    const newCustomer = {
      id: newId,
      name,
      contact,
      phone,
      city,
      type,
      industry: "General",
      value: Number(search.value) || 0,
      amc: "Active",
      status: "Active",
      whatsapp,
      email,
      note,
      gstId,
      registrationDate: regDate,
      addressDetails: {
        houseNumber,
        buildingName,
        landmark,
        mainArea,
        pincode,
        mapLink,
      },
      operationalDetails: {
        zone,
        referenceSource: refSource,
      },
      profileImage,
      documents: uploadedDocs,
    };

    // Push new customer to global reference array
    customers.push(newCustomer);

    // Save to local storage
    if (typeof window !== "undefined") {
      const savedCustomers = localStorage.getItem("customers_list");
      let list = savedCustomers ? JSON.parse(savedCustomers) : [];
      list.push(newCustomer);
      localStorage.setItem("customers_list", JSON.stringify(list));

      if (search.leadId) {
        const savedLeads = localStorage.getItem("leads_list");
        if (savedLeads) {
          const leadList = JSON.parse(savedLeads);
          const updatedLeads = leadList.filter((x: any) => x.id !== search.leadId);
          localStorage.setItem("leads_list", JSON.stringify(updatedLeads));
        }
        localStorage.removeItem(`lead_${search.leadId}`);
        toast.success("Lead successfully converted and saved as Customer Profile!");
      }
    }

    // Redirect to customer list
    router.navigate({ to: "/customers" });
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-6 max-w-4xl mx-auto py-2">
        <div className="flex flex-wrap items-center justify-between border-b pb-4 gap-4 bg-muted/10 p-4 rounded-xl border">
          <div className="flex items-center gap-3">
            <Link
              to="/customers"
              className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border shadow-sm bg-background"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl font-black tracking-tight">Create Customer Profile</h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Register a new client account with full tax, contact, and installation details.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          {/* SECTION 1: Customer Profile */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] md:col-span-2">
            <CardHeader className="flex flex-row items-center gap-2 pb-3 border-b">
              <User className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">Customer Profile</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Customer / Company Name" required>
                  <Input
                    placeholder="Enter company name or individual full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={errors.name ? "border-destructive bg-destructive/5" : ""}
                  />
                  {errors.name && (
                    <span className="text-xs text-destructive mt-1 block">{errors.name}</span>
                  )}
                </Field>
              </div>

              <Field label="Customer Type" required>
                <Select value={type} onValueChange={setType}>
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
                  placeholder="Full name of primary contact person"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  className={errors.contact ? "border-destructive bg-destructive/5" : ""}
                />
                {errors.contact && (
                  <span className="text-xs text-destructive mt-1 block">{errors.contact}</span>
                )}
              </Field>

              <Field label="Phone Number" required>
                <Input
                  placeholder="Primary phone number (10-digit)"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={errors.phone ? "border-destructive bg-destructive/5" : ""}
                />
                {errors.phone && (
                  <span className="text-xs text-destructive mt-1 block">{errors.phone}</span>
                )}
              </Field>

              <Field label="WhatsApp Number">
                <Input
                  placeholder="WhatsApp number (leave blank if same)"
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                />
              </Field>

              <div className="sm:col-span-2">
                <Field label="Email ID">
                  <Input
                    placeholder="email@example.com"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </Field>
              </div>

              <div className="sm:col-span-2">
                <Field label="Additional Note">
                  <Textarea
                    placeholder="Add special instructions, client background info, or internal notes..."
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </Field>
              </div>
            </CardContent>
          </Card>

          {/* SECTION 2: Taxes and Compliance */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
            <CardHeader className="flex flex-row items-center gap-2 pb-3 border-b">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">Taxes & Compliance</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <Field label="GST ID (GSTIN)">
                <Input
                  placeholder="15-character GSTIN (e.g. 29ABCDE1234F1Z5)"
                  maxLength={15}
                  value={gstId}
                  onChange={(e) => setGstId(e.target.value.toUpperCase())}
                />
              </Field>

              <Field label="Registration Date">
                <Input type="date" value={regDate} onChange={(e) => setRegDate(e.target.value)} />
              </Field>
            </CardContent>
          </Card>

          {/* SECTION 4: Operational Details */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
            <CardHeader className="flex flex-row items-center gap-2 pb-3 border-b">
              <Settings className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">Operational Details</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <Field label="Select Zone" required>
                <Select value={zone} onValueChange={handleZoneChange}>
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

              <Field label="Main Area" required>
                <Select value={mainArea} onValueChange={setMainArea}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Main Area" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableAreas.map((area) => (
                      <SelectItem key={area} value={area}>
                        {area}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Reference Source">
                <Select value={refSource} onValueChange={setRefSource}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select source" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Referral">Customer Referral</SelectItem>
                    <SelectItem value="Website">Website Form</SelectItem>
                    <SelectItem value="Cold Call">Cold Outreach</SelectItem>
                    <SelectItem value="Event">Trade Event / Expo</SelectItem>
                    <SelectItem value="Social Media">Social Media</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </CardContent>
          </Card>

          {/* SECTION 3: Installation Address */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] md:col-span-2">
            <CardHeader className="flex flex-row items-center gap-2 pb-3 border-b">
              <MapPin className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">Installation Address</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Room / Flat / House Number">
                <Input
                  placeholder="e.g. F-No 101, H-No 4-2-98"
                  value={houseNumber}
                  onChange={(e) => setHouseNumber(e.target.value)}
                />
              </Field>

              <Field label="Building / Apartment / Plot">
                <Input
                  placeholder="e.g. Sai Shakti Towers, Plot 24"
                  value={buildingName}
                  onChange={(e) => setBuildingName(e.target.value)}
                />
              </Field>

              <Field label="Landmark / Nearby Area">
                <Input
                  placeholder="e.g. Near Hanuman Temple"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                />
              </Field>

              <Field label="Main Area / Locality">
                <Input
                  placeholder="e.g. Gowtham Nagar, Banjara Hills"
                  value={mainArea}
                  onChange={(e) => setMainArea(e.target.value)}
                />
              </Field>

              <Field label="Pincode">
                <Input
                  placeholder="6-digit pincode"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                />
              </Field>

              <Field label="City" required>
                <Input
                  placeholder="e.g. Nizamabad, Hyderabad"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className={errors.city ? "border-destructive bg-destructive/5" : ""}
                />
                {errors.city && (
                  <span className="text-xs text-destructive mt-1 block">{errors.city}</span>
                )}
              </Field>

              <div className="sm:col-span-2">
                <Field label="Google Map Link">
                  <Input
                    placeholder="https://maps.google.com/?q=..."
                    type="url"
                    value={mapLink}
                    onChange={(e) => setMapLink(e.target.value)}
                  />
                </Field>
              </div>
            </CardContent>
          </Card>

          {/* SECTION 5: Optional Uploads */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] md:col-span-2">
            <CardHeader className="flex flex-row items-center gap-2 pb-3 border-b">
              <Upload className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">Optional Attachments & Photos</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Upload Customer Photo (JPEG, PNG)">
                <div className="flex items-center gap-4 border p-3 rounded-lg bg-muted/20">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="h-10 cursor-pointer pt-1.5 flex-1"
                  />
                  {profileImage && (
                    <img
                      src={profileImage}
                      alt="Preview"
                      className="h-12 w-12 rounded-full object-cover border shrink-0"
                    />
                  )}
                </div>
              </Field>

              <Field label="Upload Identity Documents (Aadhaar, PAN, etc.)">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      multiple
                      onChange={handleDocumentChange}
                      className="h-10 cursor-pointer pt-1.5 flex-1"
                    />
                  </div>
                  {uploadedDocs.length > 0 && (
                    <div className="text-xs space-y-1 bg-muted/40 p-2 rounded border border-border/40">
                      <p className="font-semibold text-muted-foreground mb-1">Uploaded Files:</p>
                      {uploadedDocs.map((doc, idx) => (
                        <div key={idx} className="flex justify-between items-center bg-background px-2 py-1 rounded border border-border/60">
                          <span className="truncate max-w-[200px] font-mono text-[10px]">{doc.name}</span>
                          <span className="text-[10px] text-muted-foreground shrink-0">{doc.size}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Field>
            </CardContent>
          </Card>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 border-t pt-4">
          <Button variant="outline" type="button" asChild>
            <Link to="/customers">
              <X className="mr-1.5 h-4 w-4" /> Cancel
            </Link>
          </Button>
          <Button type="submit" className="bg-primary hover:bg-primary/95 text-white">
            <Save className="mr-1.5 h-4 w-4" /> Save Customer
          </Button>
        </div>
      </form>
      </div>
    </AppShell>
  );
}
