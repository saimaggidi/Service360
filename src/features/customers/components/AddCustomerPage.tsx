import React, { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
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
import { ArrowLeft, Save, X, User, MapPin, ShieldCheck, Settings } from "lucide-react";
import { customerService } from "../services/customer.service";
import { toast } from "sonner";

export interface CustomerNewSearchProps {
  name?: string;
  phone?: string;
  address?: string;
  source?: string;
  leadId?: string;
  value?: string;
}

export function AddCustomerPage({ initialValues }: { initialValues?: CustomerNewSearchProps }) {
  const router = useRouter();

  const [name, setName] = useState(initialValues?.name || "");
  const [type, setType] = useState("Individual");
  const [contact, setContact] = useState(initialValues?.name || "");
  const [phone, setPhone] = useState(initialValues?.phone || "");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState(initialValues?.phone || "");
  const [city, setCity] = useState("Bengaluru");
  const [address, setAddress] = useState(initialValues?.address || "");
  const [gstId, setGstId] = useState("");
  const [notes, setNotes] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) {
      toast.error("Customer name and phone number are required.");
      return;
    }

    const created = customerService.createCustomer({
      name,
      phone,
      email,
      address: address || `${city}, India`,
      city,
      status: "Active",
      joinedDate: new Date().toISOString().split("T")[0],
    });

    toast.success(`Customer ${created.name} created successfully!`);
    router.navigate({ to: "/customers/$id", params: { id: created.id } });
  };

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.navigate({ to: "/customers" })}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span>Add New Customer</span>
        </div>
      }
      subtitle="Register a new customer account, address details, and contact numbers."
    >
      <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              Account Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Customer / Business Name" required>
                <Input
                  placeholder="Full name or company name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label="Customer Type">
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Individual">Individual / Residential</SelectItem>
                    <SelectItem value="Corporate">Corporate / Commercial</SelectItem>
                    <SelectItem value="Healthcare">Healthcare / Hospital</SelectItem>
                    <SelectItem value="Housing">Housing Society</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Phone Number" required>
                <Input
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </Field>
              <Field label="Email Address">
                <Input
                  placeholder="email@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" />
              Address Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="City">
                <Input
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </Field>
              <Field label="GSTIN (Optional)">
                <Input
                  placeholder="29AAAAA0000A1Z5"
                  value={gstId}
                  onChange={(e) => setGstId(e.target.value)}
                />
              </Field>
            </div>
            <Field label="Full Street Address">
              <Textarea
                placeholder="Door No, Building, Street, Area..."
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </Field>
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-3 pt-4">
          <Button variant="outline" type="button" onClick={() => router.navigate({ to: "/customers" })}>
            Cancel
          </Button>
          <Button type="submit">
            <Save className="h-4 w-4 mr-1" />
            Create Account
          </Button>
        </div>
      </form>
    </AppShell>
  );
}
