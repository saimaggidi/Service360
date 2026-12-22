import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  MapPin,
  MessageSquareWarning,
  Package,
  Phone,
  Play,
  QrCode,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FieldAgentInvoiceSheet } from "../components/FieldAgentInvoiceSheet";
import { BarcodeScannerModal } from "../components/BarcodeScannerModal";
import { StaffPortalLayout } from "../components/StaffPortalLayout";
import { staffPortalService } from "../services/staff-portal.service";

export function FieldAgentServiceDetailPage() {
  const navigate = useNavigate();
  const { serviceId } = useParams({ from: "/staff-portal/services_/$serviceId" });
  const [detail, setDetail] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  // Start work state
  const [productVerified, setProductVerified] = useState(true);
  const [scannedSerialCode, setScannedSerialCode] = useState("");
  const [barcodeMethod, setBarcodeMethod] = useState<"barcode_scan" | "manual_entry" | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [startFiles, setStartFiles] = useState<File[]>([]);
  const [startNotes, setStartNotes] = useState("");
  const [startingWork, setStartingWork] = useState(false);

  // Feedback-only Cancel / Reschedule state
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [feedbackType, setFeedbackType] = useState<"reschedule_request" | "cancel_request">(
    "reschedule_request",
  );
  const [feedbackNote, setFeedbackNote] = useState("");
  const [requestedDate, setRequestedDate] = useState("");
  const [sendingFeedback, setSendingFeedback] = useState(false);

  // Lightbox preview
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const startPreviews = useMemo(
    () => startFiles.map((f) => ({ name: f.name, url: URL.createObjectURL(f) })),
    [startFiles],
  );

  const loadDetail = useCallback(async () => {
    if (!serviceId) return;
    try {
      setLoading(true);
      const data = await staffPortalService.getServiceDetail(serviceId);
      setDetail(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load service details");
    } finally {
      setLoading(false);
    }
  }, [serviceId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleStartWork = async () => {
    if (!detail?.serviceRequestId) return;
    if (!productVerified) {
      toast.error("Please verify the installed product details first");
      return;
    }
    try {
      setStartingWork(true);
      if (startFiles.length > 0) {
        await staffPortalService.uploadServiceMedia(
          detail.serviceRequestId,
          "service_request_start",
          startFiles,
        );
      }
      await staffPortalService.startService(detail.serviceRequestId, {
        productVerified: true,
        verificationNotes: startNotes.trim() || null,
        scannedSerialCode: scannedSerialCode.trim() || null,
        barcodeVerificationMethod: scannedSerialCode.trim()
          ? (barcodeMethod ?? "manual_entry")
          : null,
      });
      toast.success("Work started (In Progress)");
      setStartFiles([]);
      setStartNotes("");
      setScannedSerialCode("");
      setBarcodeMethod(null);
      await loadDetail();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start work");
    } finally {
      setStartingWork(false);
    }
  };

  const handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail?.serviceRequestId) return;
    if (feedbackNote.trim().length < 3) {
      toast.error("Please enter a reason or note (at least 3 characters)");
      return;
    }
    try {
      setSendingFeedback(true);
      await staffPortalService.submitServiceFeedback(detail.serviceRequestId, {
        feedbackType,
        note: feedbackNote.trim(),
        requestedDate: feedbackType === "reschedule_request" && requestedDate ? requestedDate : null,
      });
      toast.success("Feedback sent to Office Admin");
      setShowFeedbackForm(false);
      await loadDetail();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit feedback");
    } finally {
      setSendingFeedback(false);
    }
  };

  const isOpenStatus =
    detail?.status === "Scheduled" ||
    detail?.status === "Assigned" ||
    detail?.status === "In Progress";
  const canStart = detail?.status === "Scheduled" || detail?.status === "Assigned";
  const canComplete = detail?.status === "In Progress";

  return (
    <StaffPortalLayout title={detail?.requestNumber || "Service Details"}>
      <div className="space-y-4 pb-6">
        {/* Top Back Bar */}
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ml-2 gap-1.5 text-slate-700"
            onClick={() => navigate({ to: "/staff-portal/services" })}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Services
          </Button>
          {detail?.status && (
            <Badge
              className={
                detail.status === "Completed" && detail.approvalStatus === "pending"
                  ? "bg-amber-100 text-amber-800"
                  : detail.status === "Completed"
                  ? "bg-emerald-100 text-emerald-700"
                  : detail.status === "In Progress"
                  ? "bg-blue-100 text-blue-700"
                  : "bg-slate-100 text-slate-700"
              }
            >
              {detail.status === "Completed" && detail.approvalStatus === "pending"
                ? "Pending Approval"
                : detail.status}
            </Badge>
          )}
        </div>

        {loading || !detail ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading service details...
          </div>
        ) : (
          <div className="space-y-4">
            {detail.agentFeedbackType && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  {detail.agentFeedbackType === "cancel_request"
                    ? "Cancel Request Sent to Admin"
                    : "Reschedule Request Sent to Admin"}
                </div>
                <p className="mt-1 text-amber-800">{detail.agentFeedbackNote}</p>
                {detail.agentRequestedDate && (
                  <p className="mt-0.5 font-medium">Suggested Date: {detail.agentRequestedDate}</p>
                )}
              </div>
            )}

            {/* Customer & Schedule Card */}
            <Card className="border-slate-200">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-slate-900">
                    <User className="h-4 w-4 text-blue-600" />
                    <span>{detail.customerName || "Customer"}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline" className="text-[10px]">
                      {detail.customerType || "Existing"}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      {detail.serviceType}
                    </Badge>
                  </div>
                </div>

                {detail.customerPhone && (
                  <a
                    href={`tel:${detail.customerPhone}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700"
                  >
                    <Phone className="h-3.5 w-3.5" /> Call {detail.customerPhone}
                  </a>
                )}

                <div className="flex items-start gap-2 text-xs text-slate-600">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <span>{detail.serviceLocation}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <span>{detail.scheduledDate}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span>{detail.timeSlot}</span>
                  </div>
                  <div>
                    Category: <strong className="text-slate-800">{detail.serviceCategory}</strong>
                  </div>
                  <div>
                    Priority: <strong className="text-slate-800">{detail.priority}</strong>
                  </div>
                </div>

                {detail.complaintRemarks && (
                  <div className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                    <span className="font-semibold">Complaint: </span>
                    {detail.complaintRemarks}
                  </div>
                )}

                {detail.internalNotes && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-2.5 text-xs text-blue-950 whitespace-pre-line">
                    <span className="font-semibold text-blue-800 block mb-0.5">
                      Technician Dispatch Notes:
                    </span>
                    {detail.internalNotes}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Installed Product Verification Card */}
            <Card className="border-slate-200 bg-slate-50/70">
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <Package className="h-4 w-4 text-indigo-600" />
                    <span>Installed Product Information</span>
                  </div>
                  {detail.warrantyStatus && (
                    <Badge variant="outline" className="text-[10px]">
                      {detail.warrantyStatus}
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500">Product: </span>
                    <span className="font-medium text-slate-900">
                      {detail.productName || "General Equipment"}
                    </span>
                  </div>
                  {detail.brand && (
                    <div>
                      <span className="text-slate-500">Brand: </span>
                      <span className="font-medium text-slate-900">{detail.brand}</span>
                    </div>
                  )}
                  {detail.modelName && (
                    <div>
                      <span className="text-slate-500">Model: </span>
                      <span className="font-medium text-slate-900">{detail.modelName}</span>
                    </div>
                  )}
                  {detail.serialNumber && (
                    <div>
                      <span className="text-slate-500">Serial #: </span>
                      <span className="font-medium text-slate-900">{detail.serialNumber}</span>
                    </div>
                  )}
                  {detail.productColor && (
                    <div>
                      <span className="text-slate-500">Color: </span>
                      <Badge variant="secondary" className="text-[10px]">
                        {detail.productColor}
                      </Badge>
                    </div>
                  )}
                </div>

                {Array.isArray(detail.productImages) && detail.productImages.length > 0 && (
                  <div className="pt-1">
                    <div className="mb-1.5 text-[11px] font-medium text-slate-600">
                      Installed / Reference Photos
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {detail.productImages.map((img: any) => (
                        <button
                          key={img.mediaId}
                          type="button"
                          onClick={() => setPreviewUrl(img.url)}
                          className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white"
                        >
                          <img
                            src={img.url}
                            alt={img.originalName || "Product"}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Uploaded Before / After Photos */}
            {(detail.startImages?.length > 0 || detail.completeImages?.length > 0) && (
              <Card className="border-slate-200">
                <CardContent className="p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-900">Service Work Photos</div>
                  {detail.startImages?.length > 0 && (
                    <div>
                      <div className="mb-1 text-[11px] text-slate-500">Before Work</div>
                      <div className="flex gap-2 overflow-x-auto">
                        {detail.startImages.map((img: any) => (
                          <button
                            key={img.mediaId}
                            type="button"
                            onClick={() => setPreviewUrl(img.url)}
                            className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border"
                          >
                            <img src={img.url} alt="Before" className="h-full w-full object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {detail.completeImages?.length > 0 && (
                    <div>
                      <div className="mb-1 text-[11px] text-slate-500">After Work</div>
                      <div className="flex gap-2 overflow-x-auto">
                        {detail.completeImages.map((img: any) => (
                          <button
                            key={img.mediaId}
                            type="button"
                            onClick={() => setPreviewUrl(img.url)}
                            className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border"
                          >
                            <img src={img.url} alt="After" className="h-full w-full object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Start Work Flow */}
            {canStart && (
              <Card className="border-blue-200 bg-blue-50/50">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-blue-950">
                    <ShieldCheck className="h-4 w-4 text-blue-600" />
                    <span>Start Work Verification</span>
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 accent-blue-600"
                      checked={productVerified}
                      onChange={(e) => setProductVerified(e.target.checked)}
                    />
                    <span>
                      I verified the installed product model, color, and serial number on site.
                    </span>
                  </label>

                  {/* Optional Barcode / QR Scan or Manual Unique ID Verification */}
                  <div className="rounded-xl border border-blue-200/80 bg-white p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-[11px] font-semibold text-slate-700">
                        Verify QR / Barcode or Unique ID (Optional)
                      </Label>
                      {scannedSerialCode.trim() && detail.serialNumber && (
                        <Badge
                          className={
                            scannedSerialCode.trim().toLowerCase() ===
                            String(detail.serialNumber).trim().toLowerCase()
                              ? "bg-emerald-100 text-emerald-800 text-[10px]"
                              : "bg-amber-100 text-amber-800 text-[10px]"
                          }
                        >
                          {scannedSerialCode.trim().toLowerCase() ===
                          String(detail.serialNumber).trim().toLowerCase()
                            ? "Matched"
                            : "Mismatch"}
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        placeholder={
                          detail.serialNumber
                            ? `Enter ID (Expected: ${detail.serialNumber})`
                            : "Enter product serial / unique ID..."
                        }
                        value={scannedSerialCode}
                        onChange={(e) => {
                          setScannedSerialCode(e.target.value);
                          setBarcodeMethod("manual_entry");
                        }}
                        className="h-9 bg-white text-xs font-mono flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 shrink-0 gap-1.5 text-xs border-blue-300 text-blue-700"
                        onClick={() => setScannerOpen(true)}
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        Scan
                      </Button>
                    </div>
                    {scannedSerialCode.trim() &&
                      detail.serialNumber &&
                      scannedSerialCode.trim().toLowerCase() !==
                        String(detail.serialNumber).trim().toLowerCase() && (
                        <p className="text-[11px] text-amber-700">
                          Entered code does not match expected serial ({detail.serialNumber}). Starting work will flag this as mismatched for admin review.
                        </p>
                      )}
                  </div>

                  <div>
                    <Label className="text-[11px] font-medium text-slate-600">
                      Before-Work Photo (Optional)
                    </Label>
                    <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-blue-300 bg-white py-3 text-xs font-medium text-blue-700">
                      <Camera className="h-4 w-4" />
                      <span>Upload / Capture Before-Work Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          const list = Array.from(e.target.files ?? []);
                          if (list.length > 0) setStartFiles((prev) => [...prev, ...list].slice(0, 5));
                        }}
                      />
                    </label>
                    {startPreviews.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {startPreviews.map((p, idx) => (
                          <div key={p.url} className="relative h-16 w-16 overflow-hidden rounded-lg border">
                            <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                            <button
                              type="button"
                              onClick={() =>
                                setStartFiles((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <Input
                    placeholder="Optional start notes (e.g., initial condition)..."
                    value={startNotes}
                    onChange={(e) => setStartNotes(e.target.value)}
                    className="bg-white text-xs"
                  />

                  <Button
                    type="button"
                    className="w-full h-11 text-sm font-semibold"
                    disabled={startingWork}
                    onClick={handleStartWork}
                  >
                    {startingWork ? (
                      <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                    ) : (
                      <Play className="mr-1.5 h-4 w-4" />
                    )}
                    Start Work
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Invoice & Receipt Card for Completed / Pending Approval */}
            {detail.status === "Completed" && (
              <Card className="border-emerald-200 bg-emerald-50/40">
                <CardContent className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Service Invoice & Receipt
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      {detail.manualBillNumber || detail.requestNumber} · Total ₹
                      {Number(detail.totalCharges ?? 0).toLocaleString("en-IN")}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    className="rounded-xl text-xs font-semibold shrink-0"
                    onClick={() => setInvoiceOpen(true)}
                  >
                    <FileText className="h-3.5 w-3.5 mr-1.5" />
                    Invoice / Share
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Complete & Close CTA -> Navigates to Full-Page Close Screen */}
            {canComplete && (
              <Button
                type="button"
                className="w-full h-12 bg-emerald-600 text-sm font-semibold hover:bg-emerald-700 shadow-sm"
                onClick={() =>
                  navigate({
                    to: "/staff-portal/services/$serviceId/close",
                    params: { serviceId: detail.serviceRequestId },
                  })
                }
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Complete & Close Service
              </Button>
            )}

            {/* Feedback-Only Request Cancel / Reschedule */}
            {isOpenStatus && (
              <Card className="border-slate-200">
                <CardContent className="p-3.5">
                  {!showFeedbackForm ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full text-xs text-slate-700"
                      onClick={() => setShowFeedbackForm(true)}
                    >
                      <MessageSquareWarning className="mr-1.5 h-3.5 w-3.5 text-amber-600" />
                      Request Reschedule / Cancel (Feedback to Admin)
                    </Button>
                  ) : (
                    <form onSubmit={handleSendFeedback} className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-800">
                          Feedback to Office Admin
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowFeedbackForm(false)}
                          className="text-xs text-slate-500"
                        >
                          Close
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        You cannot directly cancel or reschedule. Admin will update this service
                        based on your note.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant={feedbackType === "reschedule_request" ? "default" : "outline"}
                          onClick={() => setFeedbackType("reschedule_request")}
                          className="text-xs"
                        >
                          Request Reschedule
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={feedbackType === "cancel_request" ? "destructive" : "outline"}
                          onClick={() => setFeedbackType("cancel_request")}
                          className="text-xs"
                        >
                          Request Cancel
                        </Button>
                      </div>
                      {feedbackType === "reschedule_request" && (
                        <div>
                          <Label className="text-[11px]">Suggested Date (Optional)</Label>
                          <Input
                            type="date"
                            value={requestedDate}
                            onChange={(e) => setRequestedDate(e.target.value)}
                            className="mt-1 text-xs"
                          />
                        </div>
                      )}
                      <div>
                        <Label className="text-[11px]">Reason / Comment *</Label>
                        <Textarea
                          rows={2}
                          required
                          placeholder="e.g., Customer unavailable at home, requested tomorrow..."
                          value={feedbackNote}
                          onChange={(e) => setFeedbackNote(e.target.value)}
                          className="mt-1 text-xs"
                        />
                      </div>
                      <Button
                        type="submit"
                        size="sm"
                        className="w-full"
                        disabled={sendingFeedback}
                      >
                        {sendingFeedback ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : null}
                        Submit Feedback
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>

      {previewUrl && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <img
            src={previewUrl}
            alt="Preview"
            className="max-h-[85vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
      <FieldAgentInvoiceSheet
        open={invoiceOpen}
        serviceRequestId={detail?.serviceRequestId ?? null}
        onClose={() => setInvoiceOpen(false)}
      />

      <BarcodeScannerModal
        open={scannerOpen}
        onOpenChange={setScannerOpen}
        expectedSerial={detail?.serialNumber}
        onDetected={(code, method) => {
          setScannedSerialCode(code);
          setBarcodeMethod(method);
          toast.success(
            method === "barcode_scan" ? `Scanned code: ${code}` : `Entered code: ${code}`,
          );
        }}
      />
    </StaffPortalLayout>
  );
}
