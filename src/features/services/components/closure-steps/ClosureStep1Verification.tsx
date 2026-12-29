import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, ShieldCheck, BadgeCheck, ScanBarcode, Camera, X, CheckCircle2 } from "lucide-react";
import type { CustomerServiceRequest } from "@/types/customer-service-request.types";
import type { CustomerProduct } from "@/types/customer-product.types";
import type { CustomerAmcContractItem } from "@/types/amc-contract.types";
import { isProductUnderWarranty } from "../../utils/service-closure-calculations";

export interface ClosureStep1VerificationProps {
  serviceRequest: CustomerServiceRequest;
  isGuestCustomer: boolean;
  workVerified: boolean;
  setWorkVerified: (v: boolean) => void;
  verificationRemarks: string;
  setVerificationRemarks: (v: string) => void;
  registeredProducts: CustomerProduct[];
  loadingProducts: boolean;
  selectedProductId: string;
  onSelectProduct: (productId: string) => void;
  guestEquipmentName: string;
  setGuestEquipmentName: (v: string) => void;
  activeAmcContract: CustomerAmcContractItem | null;
  checkingCoverage: boolean;
  verifiedSerialCode: string;
  setVerifiedSerialCode: (v: string) => void;
  barcodeVerified: boolean;
  setBarcodeVerified: (v: boolean) => void;
  completedPhotoPreviews: string[];
  onAddCompletedPhotos: (files: FileList | null) => void;
  onRemoveCompletedPhoto: (index: number) => void;
}

export function ClosureStep1Verification({
  serviceRequest,
  isGuestCustomer,
  workVerified,
  setWorkVerified,
  verificationRemarks,
  setVerificationRemarks,
  registeredProducts,
  loadingProducts,
  selectedProductId,
  onSelectProduct,
  guestEquipmentName,
  setGuestEquipmentName,
  activeAmcContract,
  checkingCoverage,
  verifiedSerialCode,
  setVerifiedSerialCode,
  barcodeVerified,
  setBarcodeVerified,
  completedPhotoPreviews,
  onAddCompletedPhotos,
  onRemoveCompletedPhoto,
}: ClosureStep1VerificationProps) {
  const selectedProduct = registeredProducts.find((p) => p.id === selectedProductId);
  const expectedSerialNumber = (
    serviceRequest.serialNumber ||
    selectedProduct?.serialNumber ||
    ""
  ).trim();
  const hasSerialNumber = expectedSerialNumber.length > 0;

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Customer & Asset Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl border bg-card shadow-xs">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">
              Customer Account
            </span>
            {isGuestCustomer ? (
              <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-700 border-amber-300">
                ⚡ Guest Customer
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20">
                Registered Customer
              </Badge>
            )}
          </div>
          <div className="font-bold text-sm text-foreground mt-0.5">
            {serviceRequest.customerName || (isGuestCustomer ? "Guest Customer" : "Customer")}
          </div>
          <div className="text-muted-foreground mt-0.5">
            Phone: {serviceRequest.customerPhone || "Not provided"}
          </div>
          <div className="text-muted-foreground truncate mt-0.5">
            Location: {serviceRequest.serviceLocation || "Main Customer Site"}
          </div>
        </div>

        <div>
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">
            Customer Asset / Serviced Equipment
          </span>
          {serviceRequest.productName ? (
            <div className="mt-1 space-y-0.5 p-2 rounded-lg border bg-muted/20">
              <div className="font-bold text-sm text-primary">
                {serviceRequest.productName}
              </div>
              <div className="text-muted-foreground">
                {serviceRequest.brand ? `Brand: ${serviceRequest.brand} • ` : ""}
                {serviceRequest.modelName ? `Model: ${serviceRequest.modelName}` : ""}
              </div>
              {serviceRequest.serialNumber && (
                <div className="font-mono text-[11px] text-muted-foreground">
                  S/N: {serviceRequest.serialNumber}
                </div>
              )}
            </div>
          ) : !isGuestCustomer ? (
            /* Existing customer with unassigned product: MANDATORY selection */
            <div className="mt-1 space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-foreground">
                  Select Serviced Equipment <span className="text-destructive">* (Mandatory)</span>
                </Label>
                {loadingProducts && (
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Loading customer products…
                  </span>
                )}
              </div>
              <Select
                value={selectedProductId}
                onValueChange={(val) => onSelectProduct(val)}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="-- Select customer registered product --" />
                </SelectTrigger>
                <SelectContent>
                  {registeredProducts.map((p) => {
                    const underWarranty = isProductUnderWarranty(p);
                    return (
                      <SelectItem key={p.id} value={p.id} className="text-xs">
                        <span className="font-semibold">{p.productName}</span>
                        {p.brand ? ` (${p.brand})` : ""}
                        {p.serialNumber ? ` • S/N: ${p.serialNumber}` : ""}
                        {underWarranty ? " [Active Warranty]" : ""}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {registeredProducts.length === 0 && !loadingProducts && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                  No registered products found on this customer's account.
                </p>
              )}
            </div>
          ) : (
            /* Guest customer: OPTIONAL equipment description */
            <div className="mt-1 space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground">
                Serviced Equipment / Product Name (Optional)
              </Label>
              <Input
                placeholder="e.g. Kent Grand Plus RO Water Purifier"
                value={guestEquipmentName}
                onChange={(e) => setGuestEquipmentName(e.target.value)}
                className="h-9 text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                Optional for guest customers. Record equipment make/model without requiring asset registration.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Coverage Verification Banner */}
      <div className="p-4 rounded-xl border bg-muted/20 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            Applicable Coverage Check
            {checkingCoverage && <Loader2 className="h-3 w-3 animate-spin" />}
          </span>
          {serviceRequest.serviceType === "AMC" && (
            <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white font-bold gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Active AMC Contract {activeAmcContract ? `(#${activeAmcContract.contractNumber})` : ""}
            </Badge>
          )}
          {serviceRequest.serviceType === "Warranty" && (
            <Badge className="bg-blue-600 hover:bg-blue-600 text-white font-bold gap-1">
              <BadgeCheck className="h-3.5 w-3.5" />
              Active Manufacturer Warranty
            </Badge>
          )}
          {serviceRequest.serviceType !== "AMC" && serviceRequest.serviceType !== "Warranty" && (
            <Badge variant="outline" className="text-amber-800 border-amber-300 bg-amber-50 font-bold">
              Chargeable Paid Service
            </Badge>
          )}
        </div>

        <div className="text-foreground/90 leading-relaxed text-xs">
          {serviceRequest.serviceType === "AMC" && (
            <p>
              This service is conducted under an active <strong>Annual Maintenance Contract (AMC)</strong>.
              Routine preventive inspection & basic labour are <strong>100% covered (₹0)</strong>. Consumable
              filters or billable replacement parts will be calculated in Step 2.
            </p>
          )}
          {serviceRequest.serviceType === "Warranty" && (
            <p>
              This equipment is covered under valid <strong>Manufacturer Warranty</strong>. Defective warranty
              components are replaced at <strong>₹0</strong>. Consumable accessories or physical damages outside
              warranty terms remain billable.
            </p>
          )}
          {serviceRequest.serviceType !== "AMC" && serviceRequest.serviceType !== "Warranty" && (
            <p>
              This is a <strong>Paid Service call</strong>. Standard diagnostic fees, labour charges, and all
              installed spare parts are billable to the customer.
            </p>
          )}
        </div>
      </div>

      {/* Serial / Barcode Verification & Completed Work Photo */}
      <div className={hasSerialNumber ? "grid grid-cols-1 md:grid-cols-2 gap-4" : "grid grid-cols-1 gap-4"}>
        {hasSerialNumber && (
          <div className="p-4 rounded-xl border bg-card space-y-2.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <ScanBarcode className="h-3.5 w-3.5 text-primary" />
                Serial / Barcode Verification
              </Label>
              {barcodeVerified && (
                <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white text-[10px] gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Verified
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Expected S/N: <span className="font-mono font-semibold text-foreground">{expectedSerialNumber}</span>
            </p>
            <div className="flex items-center gap-2">
              <Input
                value={verifiedSerialCode}
                onChange={(e) => {
                  const val = e.target.value;
                  setVerifiedSerialCode(val);
                  if (val.trim().toLowerCase() === expectedSerialNumber.toLowerCase()) {
                    setBarcodeVerified(true);
                  }
                }}
                placeholder="Scan or enter product serial / barcode…"
                className="h-9 text-xs font-mono"
              />
            </div>
            <label className="flex items-center gap-2 text-[11px] text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={barcodeVerified}
                onChange={(e) => setBarcodeVerified(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border"
              />
              <span>Mark serial / barcode as verified</span>
            </label>
          </div>
        )}

        <div className="p-4 rounded-xl border bg-card space-y-2.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Camera className="h-3.5 w-3.5 text-primary" />
              Completed Work Image
            </Label>
            <span className="text-[10px] font-medium text-muted-foreground">
              {serviceRequest.serviceCategory === "Installation" ? "Recommended" : "Optional"}
            </span>
          </div>
          <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 px-3 py-2.5 text-xs font-medium text-muted-foreground hover:bg-muted/40 cursor-pointer transition-colors">
            <Camera className="h-4 w-4 text-primary" />
            <span>Upload completed work photo(s)</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                onAddCompletedPhotos(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
          {completedPhotoPreviews.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {completedPhotoPreviews.map((url, idx) => (
                <div key={`${url}-${idx}`} className="relative h-14 w-14 rounded-md overflow-hidden border bg-muted">
                  <img src={url} alt={`Completed work ${idx + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => onRemoveCompletedPhoto(idx)}
                    className="absolute top-0.5 right-0.5 grid h-4 w-4 place-items-center rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"
                    aria-label="Remove photo"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Technician Diagnosis & Field Findings */}
      <div className="p-4 rounded-xl border bg-card space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-bold text-foreground">
            Technician Diagnosis & Problem Findings
          </Label>
          <span className="text-[11px] text-muted-foreground">
            Technician: <strong>{serviceRequest.technicianName || "Field Agent"}</strong>
          </span>
        </div>
        <Textarea
          value={verificationRemarks}
          onChange={(e) => setVerificationRemarks(e.target.value)}
          placeholder="Record customer problem diagnosis, root cause identified, and remedial work carried out on site…"
          rows={3}
          className="text-xs"
        />
      </div>

      {/* Verification Gate */}
      <label className="flex items-center gap-2.5 p-3 rounded-lg border border-emerald-300 bg-emerald-50/40 dark:bg-emerald-950/20 cursor-pointer">
        <input
          type="checkbox"
          checked={workVerified}
          onChange={(e) => setWorkVerified(e.target.checked)}
          className="h-4 w-4 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
        />
        <span className="text-xs font-semibold text-emerald-950 dark:text-emerald-200">
          I confirm that the service was executed on-site, equipment is operational, and the customer acknowledged work completion.
        </span>
      </label>
    </div>
  );
}
