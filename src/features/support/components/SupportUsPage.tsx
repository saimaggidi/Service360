import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  ImagePlus,
  LifeBuoy,
  Loader2,
  MessageSquare,
  Phone,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { mediaService } from "@/features/media/media.service";
import { AppShell } from "@/components/app-shell";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { isValidTenDigitPhone, sanitizePhoneInput } from "@/lib/phone";
import { apiClient } from "@/services/api/api-client";
import { StaffPortalLayout } from "@/staff-portal/components/StaffPortalLayout";

interface SupportTicketDto {
  id: string;
  ticketNumber: string;
  portalSource: "admin" | "staff";
  category: string;
  moduleName: string;
  priority: "Low" | "Medium" | "High" | "Critical";
  subject: string;
  description: string;
  imageUrl?: string | null;
  status: "Open" | "In Review" | "Resolved" | "Closed";
  superadminNotes?: string | null;
  submittedByName?: string;
  createdAt: number;
  updatedAt?: number;
  resolvedAt?: number | null;
}

const CATEGORIES = [
  "Technical Issue",
  "Feature Request",
  "Billing & Account",
  "General Feedback",
  "Complaint",
] as const;

const MODULES = [
  "Dashboard",
  "Sales & Billing",
  "Services & Complaints",
  "Inventory",
  "Staff Portal",
  "Reports & GST",
  "Settings & Users",
  "General",
] as const;

const PRIORITIES = ["Low", "Medium", "High", "Critical"] as const;

function statusTone(status: string): StatusTone {
  if (status === "Resolved" || status === "Closed") return "success";
  if (status === "In Review") return "info";
  return "warning";
}

function priorityTone(priority: string): StatusTone {
  if (priority === "Critical" || priority === "High") return "destructive";
  if (priority === "Medium") return "warning";
  return "muted";
}

export function SupportUsPage({ portal = "admin" }: { portal?: "admin" | "staff" }) {
  const [category, setCategory] = useState<string>("Technical Issue");
  const [moduleName, setModuleName] = useState<string>(
    portal === "staff" ? "Staff Portal" : "Dashboard",
  );
  const [priority, setPriority] = useState<string>("Medium");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [tickets, setTickets] = useState<SupportTicketDto[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(true);

  const fetchMyTickets = useCallback(async () => {
    try {
      setLoadingTickets(true);
      const res = await apiClient.get<{ success?: boolean; data?: SupportTicketDto[] } | SupportTicketDto[]>(
        `/api/support-tickets/mine?portal=${portal}`,
      );
      const items = Array.isArray(res) ? res : (res?.data ?? []);
      setTickets(Array.isArray(items) ? items : []);
    } catch {
      setTickets([]);
    } finally {
      setLoadingTickets(false);
    }
  }, [portal]);

  useEffect(() => {
    void fetchMyTickets();
  }, [fetchMyTickets]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 3) {
      toast.error("Please enter a subject (at least 3 characters).");
      return;
    }
    if (description.trim().length < 5) {
      toast.error("Please enter details about the issue or feedback.");
      return;
    }
    if (phone.trim() && !isValidTenDigitPhone(phone)) {
      toast.error("Contact mobile number must be exactly 10 digits.");
      return;
    }

    try {
      setSubmitting(true);
      let uploadedImageUrl: string | undefined;
      if (imageFile) {
        const asset = await mediaService.upload("support_ticket", imageFile);
        uploadedImageUrl = asset.url;
      }
      await apiClient.post("/api/support-tickets", {
        portalSource: portal,
        category,
        moduleName,
        priority,
        subject: subject.trim(),
        description: description.trim(),
        phone: phone.trim() || undefined,
        imageUrl: uploadedImageUrl,
      });
      toast.success("Support ticket submitted! Our platform team will review it shortly.");
      setSubject("");
      setDescription("");
      setPhone("");
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      setImageFile(null);
      setImagePreviewUrl(null);
      await fetchMyTickets();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit support request");
    } finally {
      setSubmitting(false);
    }
  };

  const content = (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Submit Support / Feedback Form */}
        <Card className="lg:col-span-7 border-border/80 shadow-xs">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <LifeBuoy className="h-4 w-4 text-primary" />
              Submit Issue, Complaint, or Feedback
            </CardTitle>
            <CardDescription className="text-xs">
              Report bugs, request improvements, or share feedback directly with the Vyavast ERP platform team.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Issue / Feedback Type</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger className="h-9 text-xs bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c} className="text-xs">
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Affected Module</Label>
                  <Select value={moduleName} onValueChange={setModuleName}>
                    <SelectTrigger className="h-9 text-xs bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MODULES.map((m) => (
                        <SelectItem key={m} value={m} className="text-xs">
                          {m}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Priority</Label>
                  <Select value={priority} onValueChange={setPriority}>
                    <SelectTrigger className="h-9 text-xs bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p} className="text-xs">
                          {p}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="sup-subject" className="text-xs font-semibold">
                    Subject <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="sup-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief summary of the issue or suggestion"
                    className="h-9 text-xs"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sup-phone" className="text-xs font-semibold">
                    Callback Mobile (10-digit)
                  </Label>
                  <Input
                    id="sup-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                    placeholder="9876543210"
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sup-desc" className="text-xs font-semibold">
                  Detailed Description / Feedback <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="sup-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Explain what happened, steps to reproduce, or what improvement you'd like..."
                  className="text-xs resize-none"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Screenshot / Issue Image (Optional)</Label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs font-medium text-foreground hover:bg-muted/60 transition">
                    <ImagePlus className="h-4 w-4 text-primary" />
                    <span>{imageFile ? "Change Image" : "Upload Screenshot / Photo"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
                        setImageFile(file);
                        setImagePreviewUrl(file ? URL.createObjectURL(file) : null);
                      }}
                    />
                  </label>
                  {imagePreviewUrl && (
                    <div className="relative h-14 w-14 overflow-hidden rounded-lg border bg-muted">
                      <img
                        src={imagePreviewUrl}
                        alt="Issue preview"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          URL.revokeObjectURL(imagePreviewUrl);
                          setImageFile(null);
                          setImagePreviewUrl(null);
                        }}
                        className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={submitting} className="gap-2 h-9 text-xs font-semibold cursor-pointer">
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      Submit to Support Team
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Direct Helpline Card + Quick Info */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="border-border/80 shadow-xs bg-gradient-to-br from-slate-900 to-[#163463] text-white">
            <CardContent className="p-5 space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">
                <Phone className="h-3 w-3" />
                Vyavast Priority Helpdesk
              </div>
              <h3 className="text-base font-bold">Need urgent assistance?</h3>
              <p className="text-xs text-sky-100/80 leading-relaxed">
                Call or message our support desk directly at <span className="font-mono font-bold text-white">+91 9182029042</span> for immediate troubleshooting.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href="tel:+919182029042"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white text-slate-900 px-3.5 py-2 text-xs font-bold hover:bg-sky-50"
                >
                  <Phone className="h-3.5 w-3.5 text-sky-700" />
                  Call +91 9182029042
                </a>
                <a
                  href="https://wa.me/919182029042?text=Hello%20Vyavast%20Support%2C%20I%20need%20assistance%20with%20the%20ERP."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 text-white px-3.5 py-2 text-xs font-bold hover:bg-emerald-600"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  WhatsApp Support
                </a>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/80 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center justify-between">
                <span>Submitted Tickets &amp; Feedback</span>
                <Badge variant="secondary" className="text-[11px]">
                  {tickets.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 max-h-[380px] overflow-y-auto">
              {loadingTickets ? (
                <div className="py-8 flex items-center justify-center text-xs text-muted-foreground gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading tickets...
                </div>
              ) : tickets.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No support tickets or feedback submitted yet.
                </div>
              ) : (
                tickets.map((t) => (
                  <div key={t.id} className="rounded-xl border p-3 space-y-1.5 bg-card">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[11px] font-bold text-primary">
                          {t.ticketNumber}
                        </span>
                        <StatusBadge tone={statusTone(t.status)}>{t.status}</StatusBadge>
                        <StatusBadge tone={priorityTone(t.priority)}>{t.priority}</StatusBadge>
                      </div>
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(t.createdAt * 1000).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        {(t.resolvedAt || (t.updatedAt && t.updatedAt > t.createdAt)) && (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            · {t.resolvedAt ? "Resolved" : "Updated"}{" "}
                            {new Date((t.resolvedAt || t.updatedAt || 0) * 1000).toLocaleString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-foreground">{t.subject}</div>
                    <div className="text-[11px] text-muted-foreground line-clamp-2">
                      {t.description}
                    </div>
                    {t.imageUrl && (
                      <a
                        href={t.imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block mt-1"
                      >
                        <img
                          src={t.imageUrl}
                          alt={`Attachment for ${t.ticketNumber}`}
                          className="h-16 w-24 rounded-md border object-cover hover:opacity-85 transition"
                        />
                      </a>
                    )}
                    {t.superadminNotes && (
                      <div className="mt-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1.5 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-start gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <span>
                          <strong>Platform Response:</strong> {t.superadminNotes}
                        </span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );

  if (portal === "staff") {
    return (
      <StaffPortalLayout
        title="Support Us & Feedback"
      >
        {content}
      </StaffPortalLayout>
    );
  }

  return (
    <AppShell
      title="Support Us & Feedback"
    >
      {content}
    </AppShell>
  );
}
