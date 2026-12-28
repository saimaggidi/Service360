import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
  Minus,
  Plus,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { getActiveUser } from "@/lib/permissions";
import { FieldAgentInvoiceSheet } from "../components/FieldAgentInvoiceSheet";
import { StaffPortalLayout } from "../components/StaffPortalLayout";
import { staffPortalService } from "../services/staff-portal.service";

interface UsedPartRow {
  sparePartId: string;
  name: string;
  sku?: string | null;
  quantity: number;
  maxQty: number;
  unitPrice: number;
  taxRate?: number;
}

export function FieldAgentCompleteServicePage() {
  const navigate = useNavigate();
  const { serviceId } = useParams({ from: "/staff-portal/services_/$serviceId_/close" });
  const user = getActiveUser();

  const [service, setService] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submittedResult, setSubmittedResult] = useState<{
    billNumber: string;
    total: number;
    paid: number;
    due: number;
  } | null>(null);
  const [invoiceSheetOpen, setInvoiceSheetOpen] = useState(false);

  // Step 1: After-work photos & notes
  const [afterFiles, setAfterFiles] = useState<File[]>([]);
  const [workNotes, setWorkNotes] = useState("");

  // Step 2: Parts, charges, discount, tax
  const [selectedSpareId, setSelectedSpareId] = useState<string>("none");
  const [usedParts, setUsedParts] = useState<UsedPartRow[]>([]);
  const [labourFee, setLabourFee] = useState("0");
  const [diagnosticFee, setDiagnosticFee] = useState("0");
  const [conveyanceFee, setConveyanceFee] = useState("0");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [selectedServiceCategory, setSelectedServiceCategory] = useState("");
  const [additionalCharges, setAdditionalCharges] = useState<
    Array<{ label: string; amount: number }>
  >([]);
  const [taxMode, setTaxMode] = useState<"included" | "excluded">("included");
  const [isFullCoverage, setIsFullCoverage] = useState(false);

  // Step 3: Payment collection
  const [paymentMode, setPaymentMode] = useState<
    "Cash" | "Direct Company UPI / QR" | "Card / POS" | "Bank Transfer"
  >("Cash");
  const [paidAmountInput, setPaidAmountInput] = useState("");
  const [paymentRef, setPaymentRef] = useState("");
  const [expectedDueDate, setExpectedDueDate] = useState("");
  const [dueReason, setDueReason] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!serviceId) return;
    try {
      setLoading(true);
      const data = await staffPortalService.getServiceDetail(serviceId);
      setService(data);
      if (data?.status === "Completed") {
        setSubmittedResult({
          billNumber: data.manualBillNumber || data.requestNumber,
          total: Number(data.totalCharges ?? 0),
          paid: Number(data.customerPaidAmount ?? 0),
          due: Number(data.customerBalanceDue ?? 0),
        });
        return;
      }
      const createdCat = String(data?.serviceCategory || "").trim();
      const matchedType = Array.isArray(data?.serviceTypes)
        ? data.serviceTypes.find(
            (st: { name: string; price: number }) =>
              String(st.name || "").trim().toLowerCase() === createdCat.toLowerCase(),
          )
        : undefined;
      setSelectedServiceCategory(matchedType?.name || createdCat);
      setAdditionalCharges(
        Array.isArray(data?.additionalCharges)
          ? data.additionalCharges.map((c: { label?: string; amount?: number }) => ({
              label: String(c.label || ""),
              amount: Math.max(0, Number(c.amount) || 0),
            }))
          : [],
      );
      const isCovered = data?.serviceType === "AMC" || data?.serviceType === "Warranty";
      setIsFullCoverage(isCovered);
      const defaultFee = Number(
        matchedType ? matchedType.price : (data?.defaultLabourFee ?? 0),
      );
      setLabourFee(String(Math.max(0, defaultFee)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load service");
    } finally {
      setLoading(false);
    }
  }, [serviceId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const trunkStock: any[] = service?.trunkStock ?? [];
  const isInstallation = service?.serviceCategory === "Installation";
  const isCoverageEligible =
    service?.serviceType === "AMC" || service?.serviceType === "Warranty";

  const afterPreviews = useMemo(
    () => afterFiles.map((f) => ({ name: f.name, url: URL.createObjectURL(f) })),
    [afterFiles],
  );

  const partsTotal = useMemo(
    () => usedParts.reduce((sum, p) => sum + p.quantity * p.unitPrice, 0),
    [usedParts],
  );

  const additionalChargesTotal = useMemo(
    () =>
      additionalCharges.reduce(
        (sum, c) => sum + Math.max(0, Number(c.amount) || 0),
        0,
      ),
    [additionalCharges],
  );

  const feesTotal = useMemo(() => {
    const l = Math.max(0, Number(labourFee || 0));
    const d = Math.max(0, Number(diagnosticFee || 0));
    const c = Math.max(0, Number(conveyanceFee || 0));
    return l + d + c + additionalChargesTotal;
  }, [labourFee, diagnosticFee, conveyanceFee, additionalChargesTotal]);

  const grossSubtotal = partsTotal + feesTotal;

  const effectiveDiscount = useMemo(() => {
    if (isCoverageEligible && isFullCoverage) return 0;
    return Math.min(grossSubtotal, Math.max(0, Number(discountAmount || 0)));
  }, [grossSubtotal, discountAmount, isCoverageEligible, isFullCoverage]);

  const partsTaxTotal = useMemo(() => {
    if (isCoverageEligible && isFullCoverage) return 0;
    return (
      Math.round(
        usedParts.reduce((sum, p) => {
          const rate = Math.max(0, Number(p.taxRate ?? 0));
          if (rate <= 0) return sum;
          const line = p.quantity * p.unitPrice;
          return (
            sum +
            (taxMode === "included"
              ? line - line / (1 + rate / 100)
              : line * (rate / 100))
          );
        }, 0) * 100,
      ) / 100
    );
  }, [usedParts, taxMode, isCoverageEligible, isFullCoverage]);

  const netPayable = useMemo(() => {
    if (isCoverageEligible && isFullCoverage) return 0;
    const base = Math.max(0, grossSubtotal - effectiveDiscount);
    return taxMode === "excluded" ? Math.round(base + partsTaxTotal) : Math.round(base);
  }, [grossSubtotal, effectiveDiscount, taxMode, partsTaxTotal, isCoverageEligible, isFullCoverage]);

  const customerPaidAmount = useMemo(() => {
    if (netPayable <= 0 || paidAmountInput.trim() === "") return 0;
    return Math.min(netPayable, Math.max(0, Number(paidAmountInput || 0)));
  }, [netPayable, paidAmountInput]);

  const customerDue = Math.max(0, netPayable - customerPaidAmount);

  const addSpareById = useCallback(
    (sparePartId: string) => {
      if (!sparePartId || sparePartId === "none") return;
      const item = trunkStock.find((s) => s.sparePartId === sparePartId);
      if (!item) return;
      const resolvedPrice = Number(
        item.sellPrice ?? item.sellingPrice ?? item.unitPrice ?? item.price ?? 0,
      );
      const maxQty = Math.max(1, Number(item.quantity ?? 1));
      setUsedParts((prev) => {
        const existing = prev.find((p) => p.sparePartId === item.sparePartId);
        if (existing) {
          if (existing.quantity >= existing.maxQty) {
            toast.error(`Only ${existing.maxQty} available in trunk stock`);
            return prev;
          }
          return prev.map((p) =>
            p.sparePartId === item.sparePartId ? { ...p, quantity: p.quantity + 1 } : p,
          );
        }
        return [
          ...prev,
          {
            sparePartId: item.sparePartId,
            name: item.name,
            sku: item.sku ?? null,
            quantity: 1,
            maxQty,
            unitPrice: resolvedPrice,
            taxRate: Math.max(0, Number(item.taxRate ?? 0)),
          },
        ];
      });
      setSelectedSpareId("none");
    },
    [trunkStock],
  );

  const handleAddSpare = () => {
    addSpareById(selectedSpareId);
  };

  const handleSubmit = async () => {
    if (!service?.serviceRequestId) return;
    if (isInstallation && afterFiles.length === 0) {
      toast.error("Please upload at least 1 completed installation photo before submitting");
      setStep(1);
      return;
    }
    if (customerDue > 0 && (!expectedDueDate || !dueReason.trim())) {
      toast.error("Please enter Expected Due Date and Due Reason for unpaid balance");
      return;
    }

    try {
      setSubmitting(true);
      if (afterFiles.length > 0) {
        await staffPortalService.uploadServiceMedia(
          service.serviceRequestId,
          "service_request_complete",
          afterFiles,
        );
      }

      const completed = await staffPortalService.completeService(service.serviceRequestId, {
        workVerified: true,
        verificationRemarks: workNotes.trim() || "Completed via Field Agent Mobile Portal",
        customerProductId: service.customerProductId ?? null,
        usedParts: usedParts.map((p) => ({
          sparePartId: p.sparePartId,
          name: p.name,
          sku: p.sku ?? null,
          source: "trunk" as const,
          quantity: p.quantity,
          unitPrice: p.unitPrice,
          isCovered: isCoverageEligible && isFullCoverage,
        })),
        serviceCategory: selectedServiceCategory.trim() || service.serviceCategory,
        additionalCharges: additionalCharges
          .map((c) => ({
            label: c.label.trim(),
            amount: Math.max(0, Number(c.amount) || 0),
          }))
          .filter((c) => c.label.length > 0),
        labourFee: Math.max(0, Number(labourFee || 0)),
        diagnosticFee: Math.max(0, Number(diagnosticFee || 0)),
        conveyanceFee: Math.max(0, Number(conveyanceFee || 0)),
        discountAmount: effectiveDiscount,
        isFullCoverage: isCoverageEligible && isFullCoverage,
        taxMode,
        billType: "system",
        customerPaidAmount,
        customerPaymentMode: paymentMode,
        paymentTransactionRef: paymentRef.trim() || null,
        expectedClearanceDate: customerDue > 0 ? expectedDueDate : null,
        customerDueNotes: customerDue > 0 ? dueReason.trim() : null,
        verifiedBy: user?.name || service.technicianName || "Field Agent",
      });

      toast.success("Submitted for Office Approval");
      setSubmittedResult({
        billNumber: completed?.manualBillNumber || completed?.requestNumber || service.requestNumber,
        total: Number(completed?.totalCharges ?? netPayable),
        paid: Number(completed?.customerPaidAmount ?? customerPaidAmount),
        due: Number(completed?.customerBalanceDue ?? customerDue),
      });
      setInvoiceSheetOpen(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit service closure");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StaffPortalLayout title={service ? `Close · ${service.requestNumber}` : "Close Service"}>
      <div className="space-y-4 pb-8">
        {/* Top Back & Step Header */}
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ml-2 gap-1.5 text-slate-700"
            onClick={() =>
              navigate({
                to: "/staff-portal/services/$serviceId",
                params: { serviceId },
              })
            }
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          {service && (
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="text-[11px]">
                {service.serviceType}
              </Badge>
              <Badge className="bg-blue-100 text-blue-800 text-[11px]">Step {step} / 3</Badge>
            </div>
          )}
        </div>

        {/* 3-Step Visual Stepper */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { num: 1, label: "1. Photos & Notes" },
            { num: 2, label: "2. Parts & Bill" },
            { num: 3, label: "3. Payment" },
          ].map((item) => (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num > 1 && isInstallation && afterFiles.length === 0) {
                  toast.error("Please upload at least 1 completed installation photo first");
                  return;
                }
                setStep(item.num as 1 | 2 | 3);
              }}
              className={`rounded-xl px-2 py-2 text-[11px] font-semibold transition ${
                step === item.num
                  ? "bg-blue-600 text-white shadow-sm"
                  : step > item.num
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {submittedResult ? (
          <Card className="border-emerald-200 bg-emerald-50/40">
            <CardContent className="p-5 space-y-4 text-center">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Submitted for Office Approval
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  Invoice <span className="font-semibold">{submittedResult.billNumber}</span> is ready to view, download, or share on WhatsApp.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-white border border-slate-200 p-3 text-xs">
                <div>
                  <div className="text-[10px] text-slate-500">Total</div>
                  <div className="font-bold text-slate-900">
                    ₹{submittedResult.total.toLocaleString("en-IN")}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Paid</div>
                  <div className="font-bold text-emerald-700">
                    ₹{submittedResult.paid.toLocaleString("en-IN")}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Due</div>
                  <div className="font-bold text-rose-600">
                    ₹{submittedResult.due.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <Button
                  type="button"
                  className="w-full h-11 rounded-xl font-semibold"
                  onClick={() => setInvoiceSheetOpen(true)}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  View Invoice / PDF / WhatsApp
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-10 rounded-xl text-xs font-semibold"
                  onClick={() => navigate({ to: "/staff-portal/services" })}
                >
                  Back to My Services
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : loading || !service ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading closure form...
          </div>
        ) : (
          <>
            {step === 1 && (
              <Card className="border-slate-200">
                <CardContent className="p-4 space-y-4">
                  <div>
                    <Label className="text-xs font-semibold text-slate-800">
                      {isInstallation ? (
                        <>
                          After-Installation Photos <span className="text-rose-600">* (Mandatory)</span>
                        </>
                      ) : (
                        "After-Service Photos (Optional)"
                      )}
                    </Label>
                    <label className="mt-2 flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 py-6 text-xs font-medium text-slate-600 hover:bg-slate-100">
                      <Camera className="h-6 w-6 text-blue-600" />
                      <span>Tap to capture or upload after-work photos</span>
                      <span className="text-[10px] text-slate-400">Up to 5 images</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          const list = Array.from(e.target.files ?? []);
                          if (list.length > 0) setAfterFiles((prev) => [...prev, ...list].slice(0, 5));
                        }}
                      />
                    </label>
                    {afterPreviews.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {afterPreviews.map((p, idx) => (
                          <div key={p.url} className="relative h-20 w-20 overflow-hidden rounded-xl border">
                            <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                            <button
                              type="button"
                              onClick={() =>
                                setAfterFiles((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="absolute right-1 top-1 rounded-full bg-black/70 p-0.5 text-white"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-800">
                      Work Completion Notes
                    </Label>
                    <Textarea
                      rows={4}
                      className="mt-1.5 text-sm"
                      placeholder="Describe the repair, parts replaced, and testing done..."
                      value={workNotes}
                      onChange={(e) => setWorkNotes(e.target.value)}
                    />
                  </div>

                  <Button
                    type="button"
                    className="w-full h-11 text-sm font-semibold"
                    onClick={() => {
                      if (isInstallation && afterFiles.length === 0) {
                        toast.error("Please upload at least 1 completed installation photo to continue");
                        return;
                      }
                      setStep(2);
                    }}
                  >
                    Next: Parts & Billing <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            )}

            {step === 2 && (
              <div className="space-y-4">
                {isCoverageEligible && (
                  <label className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 accent-emerald-600"
                      checked={isFullCoverage}
                      onChange={(e) => setIsFullCoverage(e.target.checked)}
                    />
                    <div>
                      <div className="font-semibold text-emerald-900">
                        100% Covered under {service.serviceType} (₹0 Final Bill)
                      </div>
                      <div className="mt-0.5 text-emerald-700">
                        Uncheck if customer is paying for parts or extra service charges.
                      </div>
                    </div>
                  </label>
                )}

                {/* Trunk Spare Parts Picker */}
                <Card className="border-slate-200">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                      <Wrench className="h-4 w-4 text-blue-600" />
                      <span>Spare Parts Used (From Trunk Stock)</span>
                    </div>

                    <div className="flex gap-2">
                      <Select
                        value={selectedSpareId}
                        onValueChange={(val) => {
                          setSelectedSpareId(val);
                          if (val !== "none") {
                            addSpareById(val);
                          }
                        }}
                      >
                        <SelectTrigger className="flex-1 h-10">
                          <SelectValue placeholder="Select trunk spare part" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Select spare part...</SelectItem>
                          {trunkStock.length === 0 ? (
                            <div className="px-3 py-2 text-xs text-muted-foreground">
                              No spare parts in trunk stock. Request stock from admin to add parts.
                            </div>
                          ) : (
                            trunkStock.map((sp) => {
                              const price = Number(
                                sp.sellPrice ?? sp.sellingPrice ?? sp.unitPrice ?? sp.price ?? 0,
                              );
                              return (
                                <SelectItem key={sp.sparePartId} value={sp.sparePartId}>
                                  {sp.name} (Avail: {sp.quantity} · ₹{price})
                                </SelectItem>
                              );
                            })
                          )}
                        </SelectContent>
                      </Select>
                      <Button type="button" className="h-10 px-4" onClick={handleAddSpare}>
                        <Plus className="mr-1 h-4 w-4" /> Add
                      </Button>
                    </div>

                    {usedParts.length > 0 && (
                      <div className="space-y-2.5 pt-1">
                        {usedParts.map((part) => (
                          <div
                            key={part.sparePartId}
                            className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-xs font-semibold text-slate-900">
                                  {part.name}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  Avail in Trunk: {part.maxQty}
                                </div>
                              </div>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 text-rose-600"
                                onClick={() =>
                                  setUsedParts((prev) =>
                                    prev.filter((p) => p.sparePartId !== part.sparePartId),
                                  )
                                }
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                              <div className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs">
                                <span className="text-[11px] text-slate-500">Rate:</span>
                                <span className="font-mono font-bold text-slate-900">
                                  ₹{Number(part.unitPrice || 0).toLocaleString("en-IN")}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="outline"
                                  className="h-8 w-8 bg-white"
                                  disabled={part.quantity <= 1}
                                  onClick={() =>
                                    setUsedParts((prev) =>
                                      prev.map((p) =>
                                        p.sparePartId === part.sparePartId
                                          ? { ...p, quantity: Math.max(1, p.quantity - 1) }
                                          : p,
                                      ),
                                    )
                                  }
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </Button>
                                <span className="w-7 text-center text-xs font-bold">
                                  {part.quantity}
                                </span>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="outline"
                                  className="h-8 w-8 bg-white"
                                  disabled={part.quantity >= part.maxQty}
                                  onClick={() =>
                                    setUsedParts((prev) =>
                                      prev.map((p) =>
                                        p.sparePartId === part.sparePartId
                                          ? {
                                              ...p,
                                              quantity: Math.min(p.maxQty, p.quantity + 1),
                                            }
                                          : p,
                                      ),
                                    )
                                  }
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </Button>
                              </div>

                              <div className="text-right text-xs font-bold text-slate-900">
                                ₹{(part.unitPrice * part.quantity).toLocaleString("en-IN")}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Fees & Discount */}
                <Card className="border-slate-200">
                  <CardContent className="p-4 space-y-3">
                    {Array.isArray(service?.serviceTypes) && service.serviceTypes.length > 0 && (() => {
                      const matchedOpt = service.serviceTypes.find(
                        (st: { name: string }) =>
                          st.name.trim().toLowerCase() ===
                          String(selectedServiceCategory || service.serviceCategory || "").trim().toLowerCase(),
                      );
                      return (
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <Label className="text-[11px] text-slate-600">Service Category</Label>
                            {service.serviceCategory && (
                              <span className="text-[10px] font-medium text-indigo-600">
                                Selected at service creation: <strong>{service.serviceCategory}</strong>
                              </span>
                            )}
                          </div>
                          <Select
                            value={matchedOpt?.name || selectedServiceCategory || service.serviceCategory}
                            onValueChange={(nextCat) => {
                              setSelectedServiceCategory(nextCat);
                              const matched = service.serviceTypes.find(
                                (st: { name: string; price: number }) =>
                                  st.name.trim().toLowerCase() === nextCat.trim().toLowerCase(),
                              );
                              if (matched && Number.isFinite(Number(matched.price))) {
                                setLabourFee(String(Math.max(0, Number(matched.price) || 0)));
                              }
                            }}
                          >
                            <SelectTrigger className="mt-1 h-10">
                              <SelectValue placeholder="Select Service Category" />
                            </SelectTrigger>
                            <SelectContent>
                              {service.serviceCategory && !matchedOpt && (
                                <SelectItem value={service.serviceCategory}>
                                  {service.serviceCategory}
                                </SelectItem>
                              )}
                              {service.serviceTypes.map(
                                (st: { id: string; name: string; price: number }) => (
                                  <SelectItem key={st.id} value={st.name}>
                                    {st.name} — ₹{Number(st.price || 0).toLocaleString("en-IN")}
                                  </SelectItem>
                                ),
                              )}
                            </SelectContent>
                          </Select>
                        </div>
                      );
                    })()}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-[11px] text-slate-600">Labour Charge (₹)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={labourFee}
                          onChange={(e) => setLabourFee(e.target.value)}
                          className="mt-1 h-10"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] text-slate-600">Special Discount (₹)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={discountAmount}
                          onChange={(e) => setDiscountAmount(e.target.value)}
                          className="mt-1 h-10"
                          disabled={isCoverageEligible && isFullCoverage}
                        />
                      </div>
                    </div>

                    {/* Dynamic Additional Charges */}
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-[11px] font-semibold text-slate-700">
                          Additional Charges
                        </Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setAdditionalCharges((prev) => [...prev, { label: "", amount: 0 }])
                          }
                          className="h-7 gap-1 text-[11px]"
                        >
                          <Plus className="h-3 w-3" /> Add Additional Charge
                        </Button>
                      </div>
                      {additionalCharges.length === 0 ? (
                        <p className="text-[11px] text-slate-400 italic">
                          No additional charges added.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {additionalCharges.map((charge, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <Input
                                placeholder="Extra item / reason"
                                value={charge.label}
                                onChange={(e) =>
                                  setAdditionalCharges((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, label: e.target.value } : row,
                                    ),
                                  )
                                }
                                className="h-9 text-xs flex-1"
                              />
                              <Input
                                type="number"
                                min={0}
                                placeholder="₹"
                                value={charge.amount}
                                onChange={(e) =>
                                  setAdditionalCharges((prev) =>
                                    prev.map((row, i) =>
                                      i === idx
                                        ? {
                                            ...row,
                                            amount: Math.max(0, Number(e.target.value) || 0),
                                          }
                                        : row,
                                    ),
                                  )
                                }
                                className="h-9 text-xs w-24"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() =>
                                  setAdditionalCharges((prev) =>
                                    prev.filter((_, i) => i !== idx),
                                  )
                                }
                                className="h-9 w-9 text-rose-600 shrink-0"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  </CardContent>
                </Card>

                {/* Live Billing Summary */}
                <Card className="border-slate-200 bg-slate-50">
                  <CardContent className="p-4 text-xs space-y-1.5">
                    <div className="flex justify-between text-slate-600">
                      <span>Spare Parts</span>
                      <span>₹{partsTotal.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Labour / Service Fee</span>
                      <span>
                        ₹{Math.max(0, feesTotal - additionalChargesTotal).toLocaleString("en-IN")}
                      </span>
                    </div>
                    {additionalChargesTotal > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Additional Charges</span>
                        <span>₹{additionalChargesTotal.toLocaleString("en-IN")}</span>
                      </div>
                    )}
                    {effectiveDiscount > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Special Discount</span>
                        <span>-₹{effectiveDiscount.toLocaleString("en-IN")}</span>
                      </div>
                    )}
                    {isCoverageEligible && isFullCoverage && grossSubtotal > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>{service.serviceType} Coverage Waiver</span>
                        <span>-₹{grossSubtotal.toLocaleString("en-IN")}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                      <span>Net Payable</span>
                      <span>₹{netPayable.toLocaleString("en-IN")}</span>
                    </div>
                  </CardContent>
                </Card>

                <div className="flex gap-2.5">
                  <Button type="button" variant="outline" className="flex-1 h-11" onClick={() => setStep(1)}>
                    <ChevronLeft className="mr-1 h-4 w-4" /> Back
                  </Button>
                  <Button type="button" className="flex-1 h-11 font-semibold" onClick={() => setStep(3)}>
                    Next: Payment <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <Card className="border-0 bg-gradient-to-br from-[#1e3a5f] to-slate-900 text-white">
                  <CardContent className="p-5 text-center">
                    <div className="text-xs text-sky-200">Net Bill Payable</div>
                    <div className="mt-1 text-3xl font-extrabold">
                      ₹{netPayable.toLocaleString("en-IN")}
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-slate-200">
                  <CardContent className="p-4 space-y-4">
                    <div>
                      <Label className="text-xs font-semibold text-slate-700">Collection Mode</Label>
                      <Select
                        value={paymentMode}
                        onValueChange={(v) =>
                          setPaymentMode(
                            v as
                              | "Cash"
                              | "Direct Company UPI / QR"
                              | "Card / POS"
                              | "Bank Transfer",
                          )
                        }
                      >
                        <SelectTrigger className="mt-1.5 h-10">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Cash">Cash (Collected by Agent)</SelectItem>
                          <SelectItem value="Direct Company UPI / QR">
                            Direct Company UPI / QR (Office Account)
                          </SelectItem>
                          <SelectItem value="Card / POS">Card / POS (Office Account)</SelectItem>
                          <SelectItem value="Bank Transfer">
                            Bank Transfer (Office Account)
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold text-slate-700">
                          {paymentMode === "Cash"
                            ? "Cash Collected from Customer (₹)"
                            : "Paid Directly to Office Account (₹)"}
                        </Label>
                        {netPayable > 0 && (
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPaidAmountInput(String(netPayable))}
                              className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700"
                            >
                              Full
                            </button>
                            <button
                              type="button"
                              onClick={() => setPaidAmountInput("0")}
                              className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800"
                            >
                              ₹0 Due
                            </button>
                          </div>
                        )}
                      </div>
                      <Input
                        type="number"
                        min={0}
                        max={netPayable}
                        placeholder="0"
                        value={paidAmountInput}
                        onChange={(e) => setPaidAmountInput(e.target.value)}
                        className="mt-1.5 h-11 text-base font-semibold"
                        disabled={netPayable === 0}
                      />
                    </div>

                    {paymentMode !== "Cash" && (
                      <div>
                        <Label className="text-xs font-semibold text-slate-700">
                          UTR / Transaction Reference (Optional)
                        </Label>
                        <Input
                          placeholder="e.g. UPI ref number"
                          value={paymentRef}
                          onChange={(e) => setPaymentRef(e.target.value)}
                          className="mt-1.5 h-10"
                        />
                      </div>
                    )}

                    {customerDue > 0 && (
                      <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                        <div className="flex items-center justify-between text-xs font-semibold text-amber-900">
                          <span>Customer Balance Due</span>
                          <span>₹{customerDue.toLocaleString("en-IN")}</span>
                        </div>
                        <div>
                          <Label className="text-[11px] text-amber-900">
                            Next Promised Due Date *
                          </Label>
                          <Input
                            type="date"
                            value={expectedDueDate}
                            onChange={(e) => setExpectedDueDate(e.target.value)}
                            className="mt-1 bg-white h-10"
                          />
                        </div>
                        <div>
                          <Label className="text-[11px] text-amber-900">Due Reason *</Label>
                          <Textarea
                            rows={2}
                            placeholder="Reason for pending balance..."
                            value={dueReason}
                            onChange={(e) => setDueReason(e.target.value)}
                            className="mt-1 bg-white"
                          />
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <div className="flex gap-2.5">
                  <Button type="button" variant="outline" className="flex-1 h-11" onClick={() => setStep(2)}>
                    <ChevronLeft className="mr-1 h-4 w-4" /> Back
                  </Button>
                  <Button
                    type="button"
                    className="flex-1 h-11 bg-emerald-600 font-semibold hover:bg-emerald-700"
                    disabled={submitting}
                    onClick={handleSubmit}
                  >
                    {submitting ? (
                      <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="mr-1.5 h-4 w-4" />
                    )}
                    Submit for Approval
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <FieldAgentInvoiceSheet
        open={invoiceSheetOpen}
        serviceRequestId={service?.serviceRequestId ?? null}
        onClose={() => setInvoiceSheetOpen(false)}
      />
    </StaffPortalLayout>
  );
}
