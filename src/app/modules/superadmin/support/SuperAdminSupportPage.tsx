import { useCallback, useEffect, useState } from "react";
import {
  LifeBuoy,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";
import { superAdminApi } from "../shared-components/superadmin-api";

interface PublicEnquiryItem {
  id: string;
  enquiryType: "demo" | "contact";
  fullName: string;
  organizationName?: string | null;
  email: string;
  phone?: string | null;
  industry?: string | null;
  teamSize?: string | null;
  subject?: string | null;
  message?: string | null;
  status: string;
  superadminNotes?: string | null;
  createdAt: number;
  updatedAt?: number;
  resolvedAt?: number | null;
}

interface SupportTicketItem {
  id: string;
  ticketNumber: string;
  organizationName?: string | null;
  submittedByName: string;
  submittedByEmail?: string | null;
  submittedByPhone?: string | null;
  portalSource: "admin" | "staff";
  category: string;
  moduleName: string;
  priority: string;
  subject: string;
  description: string;
  imageUrl?: string | null;
  status: "Open" | "In Review" | "Resolved" | "Closed";
  superadminNotes?: string | null;
  createdAt: number;
  updatedAt?: number;
  resolvedAt?: number | null;
}

export function SuperAdminSupportPage() {
  const [enquiries, setEnquiries] = useState<PublicEnquiryItem[]>([]);
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedTicket, setSelectedTicket] = useState<SupportTicketItem | null>(null);
  const [ticketStatus, setTicketStatus] = useState<string>("Open");
  const [ticketNotes, setTicketNotes] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [enqRes, tktRes] = await Promise.all([
        superAdminApi.getEnquiries(),
        superAdminApi.getSupportTickets(),
      ]);
      setEnquiries(Array.isArray(enqRes) ? enqRes : []);
      setTickets(Array.isArray(tktRes) ? tktRes : []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load support & enquiries");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const demoRequests = enquiries.filter((e) => e.enquiryType === "demo");
  const contactRequests = enquiries.filter((e) => e.enquiryType === "contact");

  const updateEnquiryStatus = async (id: string, status: string) => {
    try {
      await superAdminApi.updateEnquiryStatus(id, { status });
      toast.success(`Updated status to ${status}`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update enquiry");
    }
  };

  const handleSaveTicket = async () => {
    if (!selectedTicket) return;
    try {
      setSaving(true);
      await superAdminApi.updateSupportTicket(selectedTicket.id, {
        status: ticketStatus,
        superadminNotes: ticketNotes.trim() || null,
      });
      toast.success(`Updated ${selectedTicket.ticketNumber}`);
      setSelectedTicket(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update ticket");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SuperAdminLayout
      title="Support & Enquiries"
      breadcrumb="Support & Enquiries"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-muted-foreground">
          Manage Free Demo requests, Contact Us messages, and organization/staff Support tickets.
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void loadAll()}
          className="gap-1.5 h-8 text-xs cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      <Tabs defaultValue="demos" className="space-y-4">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="demos" className="text-xs gap-1.5">
            Free Demo Requests
            <Badge variant="secondary" className="text-[10px]">
              {demoRequests.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="tickets" className="text-xs gap-1.5">
            Support &amp; Feedback
            <Badge variant="secondary" className="text-[10px]">
              {tickets.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="contacts" className="text-xs gap-1.5">
            Contact Enquiries
            <Badge variant="secondary" className="text-[10px]">
              {contactRequests.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        {loading ? (
          <Card>
            <CardContent className="py-12 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading records...
            </CardContent>
          </Card>
        ) : (
          <>
            <TabsContent value="demos" className="space-y-3">
              {demoRequests.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-xs text-muted-foreground">
                    No Free Demo requests yet.
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {demoRequests.map((d) => (
                    <Card key={d.id} className="shadow-2xs">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <CardTitle className="text-sm font-bold">{d.fullName}</CardTitle>
                            <div className="text-xs text-muted-foreground">
                              {d.organizationName || "Organization not specified"}
                            </div>
                          </div>
                          <Select
                            value={d.status || "New"}
                            onValueChange={(val) => void updateEnquiryStatus(d.id, val)}
                          >
                            <SelectTrigger className="h-7 w-28 text-[11px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="New">New</SelectItem>
                              <SelectItem value="Contacted">Contacted</SelectItem>
                              <SelectItem value="Scheduled">Scheduled</SelectItem>
                              <SelectItem value="Closed">Closed</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-1.5 text-xs">
                        <div className="flex flex-wrap gap-3 text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Mail className="h-3 w-3" /> {d.email}
                          </span>
                          {d.phone && (
                            <span className="inline-flex items-center gap-1 font-mono">
                              <Phone className="h-3 w-3" /> {d.phone}
                            </span>
                          )}
                        </div>
                        {(d.industry || d.teamSize) && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {d.industry && <Badge variant="outline">{d.industry}</Badge>}
                            {d.teamSize && <Badge variant="outline">Team: {d.teamSize}</Badge>}
                          </div>
                        )}
                        {d.message && (
                          <p className="text-[11px] text-muted-foreground pt-1">{d.message}</p>
                        )}
                        <div className="text-[10px] text-muted-foreground pt-1">
                          Submitted {new Date(d.createdAt * 1000).toLocaleString("en-IN")}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="tickets" className="space-y-3">
              {tickets.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-xs text-muted-foreground">
                    No organization or staff support tickets yet.
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-2.5">
                  {tickets.map((t) => (
                    <Card key={t.id} className="shadow-2xs">
                      <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-primary">
                              {t.ticketNumber}
                            </span>
                            <Badge variant="outline" className="text-[10px] uppercase">
                              {t.portalSource}
                            </Badge>
                            <Badge variant="secondary" className="text-[10px]">
                              {t.category}
                            </Badge>
                            <Badge variant="outline" className="text-[10px]">
                              {t.priority}
                            </Badge>
                            <Badge className="text-[10px]">{t.status}</Badge>
                          </div>
                          <div className="text-sm font-semibold">{t.subject}</div>
                          <div className="text-xs text-muted-foreground">{t.description}</div>
                          {t.imageUrl && (
                            <a
                              href={t.imageUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block pt-1"
                            >
                              <img
                                src={t.imageUrl}
                                alt={`Attachment for ${t.ticketNumber}`}
                                className="h-20 w-32 rounded-lg border object-cover hover:opacity-85 transition"
                              />
                            </a>
                          )}
                          <div className="text-[11px] text-muted-foreground pt-0.5">
                            <strong>{t.organizationName}</strong> · {t.submittedByName}
                            {t.submittedByPhone ? ` (${t.submittedByPhone})` : ""} · Module:{" "}
                            {t.moduleName}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground pt-0.5">
                            <span>
                              <strong>Raised:</strong>{" "}
                              {new Date(t.createdAt * 1000).toLocaleString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            {(t.resolvedAt || (t.updatedAt && t.updatedAt > t.createdAt)) && (
                              <span className="text-emerald-700 dark:text-emerald-300">
                                <strong>{t.resolvedAt ? "Resolved" : "Updated"}:</strong>{" "}
                                {new Date((t.resolvedAt || t.updatedAt || 0) * 1000).toLocaleString("en-IN", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            )}
                          </div>
                          {t.superadminNotes && (
                            <div className="text-[11px] text-emerald-700 dark:text-emerald-300 pt-0.5">
                              Response: {t.superadminNotes}
                            </div>
                          )}
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedTicket(t);
                            setTicketStatus(t.status);
                            setTicketNotes(t.superadminNotes || "");
                          }}
                          className="shrink-0 text-xs h-8 gap-1.5 cursor-pointer"
                        >
                          <LifeBuoy className="h-3.5 w-3.5" />
                          Update
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="contacts" className="space-y-3">
              {contactRequests.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-xs text-muted-foreground">
                    No Contact Us messages yet.
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {contactRequests.map((c) => (
                    <Card key={c.id} className="shadow-2xs">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <CardTitle className="text-sm font-bold">{c.fullName}</CardTitle>
                            <div className="text-xs text-muted-foreground">
                              {c.subject || "General Contact Enquiry"}
                            </div>
                          </div>
                          <Select
                            value={c.status || "New"}
                            onValueChange={(val) => void updateEnquiryStatus(c.id, val)}
                          >
                            <SelectTrigger className="h-7 w-28 text-[11px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="New">New</SelectItem>
                              <SelectItem value="Contacted">Contacted</SelectItem>
                              <SelectItem value="Scheduled">Scheduled</SelectItem>
                              <SelectItem value="Closed">Closed</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-1.5 text-xs">
                        <div className="flex flex-wrap gap-3 text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Mail className="h-3 w-3" /> {c.email}
                          </span>
                          {c.phone && (
                            <span className="inline-flex items-center gap-1 font-mono">
                              <Phone className="h-3 w-3" /> {c.phone}
                            </span>
                          )}
                        </div>
                        {c.message && (
                          <div className="text-[11px] text-foreground flex items-start gap-1.5 pt-1">
                            <MessageSquare className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                            <span>{c.message}</span>
                          </div>
                        )}
                        <div className="text-[10px] text-muted-foreground pt-1">
                          Submitted {new Date(c.createdAt * 1000).toLocaleString("en-IN")}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </>
        )}
      </Tabs>

      <Dialog open={Boolean(selectedTicket)} onOpenChange={(o) => !o && setSelectedTicket(null)}>
        <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Update Support Ticket {selectedTicket?.ticketNumber}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-1">
            {selectedTicket?.imageUrl && (
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Attached Issue Image</Label>
                <a
                  href={selectedTicket.imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block overflow-hidden rounded-lg border bg-muted/20"
                >
                  <img
                    src={selectedTicket.imageUrl}
                    alt={`Attachment for ${selectedTicket.ticketNumber}`}
                    className="max-h-52 w-full object-contain"
                  />
                </a>
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Status</Label>
              <Select value={ticketStatus} onValueChange={setTicketStatus}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Open">Open</SelectItem>
                  <SelectItem value="In Review">In Review</SelectItem>
                  <SelectItem value="Resolved">Resolved</SelectItem>
                  <SelectItem value="Closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Platform Response / Notes</Label>
              <Textarea
                rows={3}
                value={ticketNotes}
                onChange={(e) => setTicketNotes(e.target.value)}
                placeholder="Write a status update or resolution note visible to the organization..."
                className="text-xs resize-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setSelectedTicket(null)}>
                Cancel
              </Button>
              <Button size="sm" disabled={saving} onClick={() => void handleSaveTicket()}>
                {saving ? "Saving..." : "Save Update"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </SuperAdminLayout>
  );
}
