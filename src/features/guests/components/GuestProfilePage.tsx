import { Link, useParams } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge, type StatusTone } from "@/components/data-primitives";
import { useState, useMemo, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Phone,
  MapPin,
  User,
  ChevronLeft,
  ShoppingBag,
  IndianRupee,
  Calendar,
  AlertTriangle,
  FileText,
  Tag,
  Eye,
  Printer,
  RotateCw,
  Loader2,
} from "lucide-react";
import {
  customerSparePartService,
  getSparePartDisplayAmount,
} from "@/features/customers/services/customer-spare-part.service";
import type { CustomerSparePart, ReplacementStatus } from "@/types/customer-spare-part.types";

const statusToneMap: Record<ReplacementStatus, StatusTone> = {
  "Included with Product": "muted",
  Installed: "info",
  "Due for Replacement": "warning",
  "Upcoming Due": "primary",
  Overdue: "destructive",
  "Follow-up Pending": "warning",
  "Replacement Completed": "success",
};

export function GuestProfilePage() {
  const params = useParams({ strict: false });
  const phone = (params as Record<string, string>).phone || "";
  const decodedPhone = decodeURIComponent(phone);
  const [selectedInvoice, setSelectedInvoice] = useState<CustomerSparePart | null>(null);
  const [records, setRecords] = useState<CustomerSparePart[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadGuestRecords = useCallback(async () => {
    const normalizedParam = decodedPhone.replace(/[\s\-\(\)\+]/g, "");
    if (normalizedParam.length < 7) {
      setRecords([]);
      setLoading(false);
      setLoadError(null);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const items = await customerSparePartService.listAll({
        customerType: "guest",
        search: decodedPhone,
      });
      setRecords(items);
    } catch (err: unknown) {
      setRecords([]);
      setLoadError(err instanceof Error ? err.message : "Failed to load guest spare-part records");
    } finally {
      setLoading(false);
    }
  }, [decodedPhone]);

  useEffect(() => {
    void loadGuestRecords();
  }, [loadGuestRecords]);

  // Filter records belonging to this guest using normalized phone numbers (>= 7 digits guard)
  const guestRecords = useMemo(() => {
    const normalizedParam = decodedPhone.replace(/[\s\-\(\)\+]/g, "");
    if (normalizedParam.length < 7) return [];
    const paramTail = normalizedParam.slice(-10);

    return records.filter((r) => {
      const recPhone = (r.customerPhone || "").trim();
      if (!recPhone) return false;
      const normalizedRecord = recPhone.replace(/[\s\-\(\)\+]/g, "");
      if (normalizedRecord.length < 7) return false;
      return (
        normalizedRecord === normalizedParam ||
        normalizedRecord.slice(-10) === paramTail ||
        recPhone === phone ||
        recPhone === decodedPhone
      );
    });
  }, [records, phone, decodedPhone]);

// Find latest record for display details
const latestRecord = useMemo(() => {
  if (guestRecords.length === 0) return null;
  return [...guestRecords].sort(
    (a, b) => new Date(b.saleDate).getTime() - new Date(a.saleDate).getTime()
  )[0];
}, [guestRecords]);

// Aggregate stats
const stats = useMemo(() => {
  const totalSpend = guestRecords.reduce((sum, r) => sum + (getSparePartDisplayAmount(r) ?? 0), 0);
  const activeReplacements = guestRecords.filter(
    (r) => r.status !== "Replacement Completed" && r.status !== "Installed"
  ).length;

  return {
    totalSpend,
    totalCount: guestRecords.length,
    activeReplacements,
  };
}, [guestRecords]);

const guestName = latestRecord?.customerName || "Walk-in Guest";
const guestAddress = latestRecord?.customerAddress || "No Address Provided";

return (
  <AppShell title={`Guest Profile — ${guestName}`}>
    <div className="space-y-6">
      {/* Header Breadcrumbs / Back button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/service-parts-tracker"
            className="inline-flex items-center justify-center h-9 w-9 rounded-md border border-input bg-background hover:bg-accent text-foreground hover:text-accent-foreground shadow-sm transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {guestName}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-400 border border-amber-200/50 dark:border-amber-900/50">
                <User className="h-3 w-3" /> Guest Counter Account
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Overview of guest history and active parts replacements
            </p>
          </div>
        </div>
      </div>

      {/* Loading / Error Banner */}
      {loading ? (
        <Card className="p-8 text-center border-border/70 flex items-center justify-center gap-2 text-muted-foreground text-xs">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <span>Loading guest purchase history...</span>
        </Card>
      ) : loadError ? (
        <Card className="p-4 border-destructive/30 bg-destructive/5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-destructive font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1 cursor-pointer"
            onClick={() => void loadGuestRecords()}
          >
            <RotateCw className="h-3 w-3" /> Retry
          </Button>
        </Card>
      ) : null}

      {/* Stats Blocks */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-border/70 shadow-sm bg-card hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Total Spending
              </p>
              <h3 className="text-2xl font-bold text-foreground mt-1">
                ₹{stats.totalSpend.toLocaleString("en-IN")}
              </h3>
            </div>
            <div className="h-10 w-10 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <IndianRupee className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-sm bg-card hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Parts Purchased
              </p>
              <h3 className="text-2xl font-bold text-foreground mt-1">
                {stats.totalCount} {stats.totalCount === 1 ? "Item" : "Items"}
              </h3>
            </div>
            <div className="h-10 w-10 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-sm bg-card hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Pending Replacements
              </p>
              <h3 className="text-2xl font-bold text-foreground mt-1">
                {stats.activeReplacements} {stats.activeReplacements === 1 ? "Part" : "Parts"}
              </h3>
            </div>
            <div className="h-10 w-10 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Profile Card & Details */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Guest Basic Info Card */}
        <Card className="md:col-span-1 border-border/70 shadow-sm">
          <CardHeader className="p-4 border-b">
            <CardTitle className="text-sm font-bold text-foreground flex items-center gap-1.5">
              <User className="h-4 w-4 text-muted-foreground" /> Guest Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-4 text-xs">
            <div className="space-y-1">
              <span className="text-muted-foreground font-medium">Guest Name</span>
              <p className="font-bold text-foreground text-sm">{guestName}</p>
            </div>
            <div className="space-y-1">
              <span className="text-muted-foreground font-medium">Phone Number</span>
              <p className="font-semibold text-foreground flex items-center gap-1.5 text-sm">
                <Phone className="h-3.5 w-3.5 text-muted-foreground" /> {decodedPhone}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-muted-foreground font-medium">Address</span>
              <p className="font-medium text-foreground leading-relaxed flex items-start gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                {guestAddress}
              </p>
            </div>
            {latestRecord && (
              <div className="space-y-1 pt-2 border-t">
                <span className="text-muted-foreground font-medium">Last Counter Purchase</span>
                <p className="font-medium text-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                  {latestRecord.saleDate}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Spare Parts Purchase History Card */}
        <Card className="md:col-span-2 border-border/70 shadow-sm">
          <CardHeader className="p-4 border-b flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-bold text-foreground flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-muted-foreground" /> Purchase History ({guestRecords.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {guestRecords.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                No spare part records found for this guest's phone number.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/20 text-muted-foreground font-semibold">
                      <th className="p-3">Record ID</th>
                      <th className="p-3">Spare Part / Category</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Sale Date</th>
                      <th className="p-3">Replacement Due</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {guestRecords.map((r) => (
                      <tr key={r.id} className="hover:bg-muted/10 transition-colors">
                        <td className="p-3 font-semibold text-foreground">{r.id}</td>
                        <td className="p-3">
                          <div className="font-bold text-foreground">{r.partName}</div>
                          <div className="text-[10px] text-muted-foreground flex items-center gap-0.5 mt-0.5">
                            <Tag className="h-2.5 w-2.5" /> {r.partCategory}
                          </div>
                        </td>
                        <td className="p-3 font-semibold text-foreground">
                          ₹{Number(r.totalPrice ?? r.salePrice ?? 0).toLocaleString("en-IN")}
                        </td>
                        <td className="p-3 text-muted-foreground">{r.saleDate}</td>
                        <td className="p-3 font-medium text-foreground">
                          {r.replacementDueDate}
                        </td>
                        <td className="p-3">
                          <StatusBadge tone={statusToneMap[r.status]}>
                            {r.status}
                          </StatusBadge>
                        </td>
                        <td className="p-3 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedInvoice(r)}
                            className="h-7 text-xs font-bold cursor-pointer hover:bg-primary hover:text-white gap-1"
                          >
                            <Eye className="h-3 w-3" /> View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>

    {/* Purchase Invoice Dialog */}
    <Dialog open={!!selectedInvoice} onOpenChange={(open) => !open && setSelectedInvoice(null)}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-card border-border">
        {selectedInvoice && (
          <div className="flex flex-col">
            <div className="p-4 border-b shrink-0 flex justify-between items-center bg-muted/20">
              <div>
                <DialogTitle className="text-sm font-bold text-foreground">
                  Purchase Invoice Receipt
                </DialogTitle>
                <span className="text-[10px] text-muted-foreground font-mono">
                  Transaction ID: {selectedInvoice.id}
                </span>
              </div>
              <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-0 text-[10px]">
                Paid
              </Badge>
            </div>

            <div className="p-6 space-y-6 text-xs bg-muted/5 font-sans">
              {/* Styled Receipt Statement */}
              <div className="border rounded-lg bg-white p-4 space-y-4 shadow-xs relative overflow-hidden">
                <div className="absolute right-3 top-3 border border-emerald-500/20 text-emerald-500/20 rounded font-black text-[9px] p-1 transform rotate-12 tracking-widest text-center">
                  COMPLETED
                </div>

                <div className="text-center border-b pb-3">
                  <h4 className="font-bold text-slate-800 tracking-wider">SERVICE360 RETAIL SPARE PARTS</h4>
                  <p className="text-[9px] text-slate-400">OFFICIAL PURCHASE STATEMENT & INVOICE</p>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between border-b pb-1.5">
                    <span className="text-slate-400">CUSTOMER NAME:</span>
                    <span className="font-bold text-slate-800">{selectedInvoice.customerName}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1.5">
                    <span className="text-slate-400">CUSTOMER PHONE:</span>
                    <span className="font-semibold text-slate-700">{selectedInvoice.customerPhone}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1.5">
                    <span className="text-slate-400">PART DESCRIPTION:</span>
                    <span className="font-semibold text-slate-800">{selectedInvoice.partName} ({selectedInvoice.partCategory})</span>
                  </div>
                  <div className="flex justify-between border-b pb-1.5">
                    <span className="text-slate-400">PURCHASE DATE:</span>
                    <span className="font-semibold text-slate-700">{selectedInvoice.saleDate}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1.5">
                    <span className="text-slate-400">WARRANTY EXPIRE:</span>
                    <span className="font-semibold text-slate-700">{selectedInvoice.replacementDueDate || "—"}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1.5">
                    <span className="text-slate-400">PART LIFETIME STATUS:</span>
                    <span className="font-semibold text-slate-700">{selectedInvoice.status}</span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="text-slate-400">TOTAL PAID:</span>
                    <span className="font-mono font-bold text-emerald-600 text-sm">
                      {(() => {
                        const amt = getSparePartDisplayAmount(selectedInvoice);
                        return amt === null ? "Bundled" : `₹${amt.toLocaleString("en-IN")}`;
                      })()}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-center text-[10px] text-muted-foreground leading-relaxed italic">
                "This transaction slip acts as an official invoice statement. Under standard system warranty regulations, please store it carefully for replacement claims."
              </p>
            </div>

            <div className="p-3 border-t shrink-0 flex justify-end gap-2 bg-muted/10 print:hidden">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedInvoice(null)}
                className="text-xs font-bold cursor-pointer"
              >
                Close
              </Button>
              <Button
                size="sm"
                onClick={() => window.print()}
                className="bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold cursor-pointer gap-1"
              >
                <Printer className="h-3.5 w-3.5" /> Print / Save PDF
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  </AppShell>
);
}
