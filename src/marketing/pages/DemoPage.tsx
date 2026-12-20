import React, { useState } from "react";
import { Link } from "@tanstack/react-router";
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
import { toast } from "sonner";
import { sanitizePhoneInput } from "@/lib/phone";
import { CheckCircle2, Loader2, MessageSquare, Phone, ShieldCheck } from "lucide-react";
import { MarketingLayout } from "../components/MarketingLayout";
import { TARGET_INDUSTRIES } from "../data/marketing-data";
import { publicEnquiryService } from "../services/enquiry.service";

export function DemoPage() {
  const [fullName, setFullName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [industry, setIndustry] = useState("");
  const [teamSize, setTeamSize] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      toast.error("Please enter your name and work email address.");
      return;
    }

    try {
      setSubmitting(true);
      await publicEnquiryService.submit({
        enquiryType: "demo",
        fullName: fullName.trim(),
        organizationName: organizationName.trim() || undefined,
        email: email.trim(),
        phone: phone.trim() || undefined,
        industry: industry || undefined,
        teamSize: teamSize || undefined,
        message: message.trim() || undefined,
      });
      setSubmitted(true);
      toast.success("Demo request received! Our team will reach out shortly.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to submit demo request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MarketingLayout>
      <section className="bg-gradient-to-br from-[#0b162d] to-[#1e3a5f] text-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Free Demo
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Schedule a guided walkthrough of VYAVAST ERP.
            </h1>
            <p className="text-sm sm:text-base text-sky-100/80">
              See how sales leads, field service dispatches, AMC contracts, spare parts, and GST
              invoicing work together for your team.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-900">What we&apos;ll cover</h2>
              <ul className="space-y-3 text-sm text-slate-600">
                {[
                  "Multi-branch organization workspace & master catalog setup",
                  "Lead capture, quotation generation, and sales order flow",
                  "Service request scheduling, spare-part tracking & Cash+UPI closure",
                  "6 permanent security roles & custom 44-permission RBAC",
                  "GST invoicing, PDF share links & financial ledger reports",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-900 text-white p-6 space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                <ShieldCheck className="h-4 w-4" />
                Self-Service Onboarding
              </div>
              <h3 className="text-base font-bold">Prefer to start right away?</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Register your organization workspace directly and start exploring VYAVAST ERP.
              </p>
              <Button asChild className="bg-white text-slate-900 hover:bg-sky-50 font-semibold w-full sm:w-auto">
                <Link to="/login" search={{ tab: "register" } as never}>
                  Register Organization
                </Link>
              </Button>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-3">
              <div className="text-xs font-bold text-slate-900">
                Direct Demo Assistance · <span className="font-mono">+91 9182029042</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href="tel:+919182029042"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  <Phone className="h-3.5 w-3.5 text-sky-600" />
                  Call Now
                </a>
                <a
                  href="https://wa.me/919182029042?text=Hello%20VYAVAST%20ERP%20Team%2C%20I%20would%20like%20to%20schedule%20a%20free%20demo."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-sm">
              {submitted ? (
                <div className="py-10 text-center space-y-4">
                  <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">Demo Request Submitted</h2>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Thank you, <span className="font-semibold text-slate-900">{fullName}</span>.
                    We&apos;ve recorded your request for{" "}
                    <span className="font-semibold text-slate-900">{email}</span>.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSubmitted(false);
                      setMessage("");
                    }}
                  >
                    Submit Another Request
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <h2 className="text-xl font-bold text-slate-900">Request Your Free Demo</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="demo-name" className="text-xs font-semibold text-slate-700">
                        Full Name *
                      </label>
                      <Input
                        id="demo-name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Rajesh Kumar"
                        className="h-11"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="demo-org" className="text-xs font-semibold text-slate-700">
                        Organization / Business Name
                      </label>
                      <Input
                        id="demo-org"
                        value={organizationName}
                        onChange={(e) => setOrganizationName(e.target.value)}
                        placeholder="e.g. AquaPure Solutions"
                        className="h-11"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="demo-email" className="text-xs font-semibold text-slate-700">
                        Work Email *
                      </label>
                      <Input
                        id="demo-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        className="h-11"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="demo-phone" className="text-xs font-semibold text-slate-700">
                        Phone / WhatsApp Number
                      </label>
                      <Input
                        id="demo-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={phone}
                        onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                        placeholder="9876543210"
                        className="h-11"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">Industry</label>
                      <Select value={industry} onValueChange={setIndustry}>
                        <SelectTrigger className="h-11">
                          <SelectValue placeholder="Select Industry" />
                        </SelectTrigger>
                        <SelectContent>
                          {TARGET_INDUSTRIES.map((ind) => (
                            <SelectItem key={ind.id} value={ind.name}>
                              {ind.name}
                            </SelectItem>
                          ))}
                          <SelectItem value="Other Equipment / Service">
                            Other Equipment / Service
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">Team Size</label>
                      <Select value={teamSize} onValueChange={setTeamSize}>
                        <SelectTrigger className="h-11">
                          <SelectValue placeholder="Select Team Size" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1-10">1 – 10 staff</SelectItem>
                          <SelectItem value="11-50">11 – 50 staff</SelectItem>
                          <SelectItem value="51-200">51 – 200 staff</SelectItem>
                          <SelectItem value="200+">200+ staff</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="demo-notes" className="text-xs font-semibold text-slate-700">
                      Workflow Requirements (Optional)
                    </label>
                    <Textarea
                      id="demo-notes"
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us about your branches, technicians, or AMC workflows..."
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-11 bg-[#1e3a5f] hover:bg-[#162d4a] text-white font-semibold cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      "Request Free Demo"
                    )}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
