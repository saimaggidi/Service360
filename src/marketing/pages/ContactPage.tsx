import React, { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { sanitizePhoneInput } from "@/lib/phone";
import { CheckCircle2, Loader2, Mail, MessageSquare, Phone, ShieldCheck } from "lucide-react";
import { MarketingLayout } from "../components/MarketingLayout";
import { publicEnquiryService } from "../services/enquiry.service";

export function ContactPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !message.trim()) {
      toast.error("Please fill in your name, email, and message.");
      return;
    }

    try {
      setSubmitting(true);
      await publicEnquiryService.submit({
        enquiryType: "contact",
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        subject: subject.trim() || undefined,
        message: message.trim(),
      });
      setSubmitted(true);
      toast.success("Message sent! Our team will get back to you.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send message.");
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
              Contact Us
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Get in touch with the VYAVAST ERP team.
            </h1>
            <p className="text-sm sm:text-base text-sky-100/80">
              Have questions about multi-branch setup, RBAC permissions, or onboarding your sales
              and service teams? Send us a note.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#1e3a5f]/10 text-[#1e3a5f]">
                  <Mail className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Sales &amp; Onboarding</h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Submit your enquiry and we&apos;ll coordinate a product walkthrough or migration
                    consultation.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600">
                  <MessageSquare className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Existing Workspace Users</h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Already have an organization account? Sign in directly to your workspace.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-2 border-t border-slate-100">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-500/10 text-sky-600">
                  <Phone className="h-4 w-4" />
                </span>
                <div className="space-y-2 flex-1">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Direct Call &amp; WhatsApp</h2>
                    <p className="text-xs font-mono font-semibold text-slate-700 mt-0.5">
                      +91 9182029042
                    </p>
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
                      href="https://wa.me/919182029042?text=Hello%20VYAVAST%20ERP%20Team%2C%20I%20would%20like%20to%20connect."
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
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1e3a5f]">
                <ShieldCheck className="h-4 w-4" />
                Quick Links
              </div>
              <div className="flex flex-col gap-2">
                <Button variant="outline" asChild className="justify-start">
                  <Link to="/login">Sign In to Workspace</Link>
                </Button>
                <Button variant="outline" asChild className="justify-start">
                  <Link to="/login" search={{ tab: "register" } as never}>
                    Register New Organization
                  </Link>
                </Button>
                <Button asChild className="justify-start bg-[#1e3a5f] hover:bg-[#162d4a] text-white">
                  <Link to="/demo">Schedule a Free Demo</Link>
                </Button>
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
                  <h2 className="text-xl font-bold text-slate-900">Message Received</h2>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Thank you for contacting VYAVAST ERP. We will respond to{" "}
                    <span className="font-semibold text-slate-900">{email}</span>.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSubmitted(false);
                      setMessage("");
                      setSubject("");
                    }}
                  >
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <h2 className="text-xl font-bold text-slate-900">Send an Enquiry</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="contact-name" className="text-xs font-semibold text-slate-700">
                        Full Name *
                      </label>
                      <Input
                        id="contact-name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your name"
                        className="h-11"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="contact-email" className="text-xs font-semibold text-slate-700">
                        Email Address *
                      </label>
                      <Input
                        id="contact-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        className="h-11"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="contact-phone" className="text-xs font-semibold text-slate-700">
                        Phone Number
                      </label>
                      <Input
                        id="contact-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={phone}
                        onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                        placeholder="9876543210"
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="contact-subject" className="text-xs font-semibold text-slate-700">
                        Subject
                      </label>
                      <Input
                        id="contact-subject"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="e.g. Multi-branch onboarding"
                        className="h-11"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="contact-message" className="text-xs font-semibold text-slate-700">
                      Message *
                    </label>
                    <Textarea
                      id="contact-message"
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="How can we help your team?"
                      required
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
                        Sending...
                      </>
                    ) : (
                      "Send Message"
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
