import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ProductSelectCombobox,
  type CatalogProductItem,
} from "@/components/shared/catalog/ProductSelectCombobox";
import { Package, Plus, Trash2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  AdditionalChargeItem,
  CustomerServiceRequest,
} from "@/types/customer-service-request.types";
import type {
  ClosureUsedPartItem,
  ClosureCalculationOutput,
} from "../../utils/service-closure-calculations";

export interface ClosureStep2PartsBillingProps {
  serviceRequest: CustomerServiceRequest;
  isFullCoverage: boolean;
  setIsFullCoverage: (v: boolean) => void;
  taxMode: "included" | "excluded";
  setTaxMode: (mode: "included" | "excluded") => void;
  usedParts: ClosureUsedPartItem[];
  selectedComboboxPart: CatalogProductItem | null;
  setSelectedComboboxPart: (part: CatalogProductItem | null) => void;
  partSource: "trunk" | "store";
  setPartSource: (src: "trunk" | "store") => void;
  partQuantity: number;
  setPartQuantity: (q: number) => void;
  partIsCovered: boolean;
  setPartIsCovered: (v: boolean) => void;
  currentPartTrunkStock: number;
  currentPartStoreStock: number;
  loadingTrunk: boolean;
  onAddPart: () => void;
  onRemovePart: (id: string) => void;
  hasActiveAmcOrWarranty: boolean;
  serviceCategory: string;
  onServiceCategoryChange: (nextCategory: string) => void;
  serviceCategories: Array<{ name: string; price: number }>;
  additionalCharges: AdditionalChargeItem[];
  onAddAdditionalCharge: () => void;
  onUpdateAdditionalCharge: (index: number, patch: Partial<AdditionalChargeItem>) => void;
  onRemoveAdditionalCharge: (index: number) => void;
  labourFee: number;
  setLabourFee: (v: number) => void;
  diagnosticFee: number;
  setDiagnosticFee: (v: number) => void;
  conveyanceFee: number;
  setConveyanceFee: (v: number) => void;
  discountAmount: number;
  setDiscountAmount: (v: number) => void;
  billingSummary: ClosureCalculationOutput;
}

export function ClosureStep2PartsBilling({
  serviceRequest,
  isFullCoverage,
  setIsFullCoverage,
  taxMode,
  setTaxMode,
  usedParts,
  selectedComboboxPart,
  setSelectedComboboxPart,
  partSource,
  setPartSource,
  partQuantity,
  setPartQuantity,
  partIsCovered,
  setPartIsCovered,
  currentPartTrunkStock,
  currentPartStoreStock,
  loadingTrunk,
  onAddPart,
  onRemovePart,
  hasActiveAmcOrWarranty,
  serviceCategory,
  onServiceCategoryChange,
  serviceCategories,
  additionalCharges,
  onAddAdditionalCharge,
  onUpdateAdditionalCharge,
  onRemoveAdditionalCharge,
  labourFee,
  setLabourFee,
  diagnosticFee,
  setDiagnosticFee,
  conveyanceFee,
  setConveyanceFee,
  discountAmount,
  setDiscountAmount,
  billingSummary,
}: ClosureStep2PartsBillingProps) {
  const isPaidService =
    serviceRequest.serviceType === "Paid Service" ||
    serviceRequest.serviceType === "Out-of-Warranty";

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* 100% AMC Coverage Waiver Checkbox Banner (hidden for Paid / Out-of-Warranty services) */}
      {!isPaidService && (
        <div className="p-3.5 rounded-xl border border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isFullCoverage}
              onChange={(e) => {
                const checked = e.target.checked;
                setIsFullCoverage(checked);
                setPartIsCovered(checked);
                if (checked) {
                  setLabourFee(0);
                  setDiagnosticFee(0);
                  setConveyanceFee(0);
                }
              }}
              className="h-4 w-4 rounded border-emerald-500 text-emerald-600 focus:ring-emerald-500"
            />
            <div>
              <span className="text-xs font-bold text-emerald-950 dark:text-emerald-200 block">
                100% Covered under AMC / Warranty (₹0 Final Bill)
              </span>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                When enabled, all parts and labour charges are fully waived under contract terms.
              </p>
            </div>
          </label>
          <Badge
            className={cn(
              "text-[10px] font-bold self-start sm:self-auto",
              isFullCoverage ? "bg-emerald-600 text-white" : "bg-muted text-muted-foreground"
            )}
          >
            {isFullCoverage ? "100% Waived (₹0 Bill)" : "Standard Billable"}
          </Badge>
        </div>
      )}

      {/* Tax Mode Selector (Tax Included vs Tax Excluded — GST computed per spare part) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border bg-card">
        <div>
          <span className="text-xs font-bold text-foreground block">Tax Calculation Mode</span>
          <p className="text-[11px] text-muted-foreground">
            GST is calculated automatically from each selected spare part&apos;s tax rate (0% if a part has no GST).
          </p>
        </div>
        <div className="flex items-center bg-muted/70 p-0.5 rounded-lg border text-xs self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTaxMode("included")}
            className={cn(
              "px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer",
              taxMode === "included"
                ? "bg-background text-primary shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Tax Included
          </button>
          <button
            type="button"
            onClick={() => setTaxMode("excluded")}
            className={cn(
              "px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer",
              taxMode === "excluded"
                ? "bg-background text-primary shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Tax Excluded (+18% GST)
          </button>
        </div>
      </div>

      {/* Spare Parts Selection Strip */}
      <div className="p-4 rounded-xl border bg-card space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-primary" />
            <span className="font-bold text-xs text-foreground">Add Spare Parts Used by Technician</span>
          </div>
          {loadingTrunk && (
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Loader2 className="h-3 w-3 animate-spin" />
              Loading technician trunk stock…
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          {/* Combobox Catalog Part Selection */}
          <div className="md:col-span-5 space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">Select Part from Inventory</Label>
            <ProductSelectCombobox
              value={selectedComboboxPart?.id || ""}
              valueName={selectedComboboxPart?.name}
              onSelect={(prod) => setSelectedComboboxPart(prod)}
              allowClear={true}
              onClear={() => setSelectedComboboxPart(null)}
              onlySpares={true}
              placeholder="Search spare parts…"
            />
          </div>

          {/* Stock Source: Trunk vs Store with LIVE Available Numbers */}
          <div className="md:col-span-3 space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">Inventory Source</Label>
            <Select
              value={partSource}
              onValueChange={(val: "trunk" | "store") => setPartSource(val)}
              disabled={!selectedComboboxPart}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue
                  placeholder={selectedComboboxPart ? "Select source" : "Select a part first"}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  value="trunk"
                  disabled={!serviceRequest.technicianId}
                >
                  {serviceRequest.technicianId
                    ? `Technician Trunk (${serviceRequest.technicianName || "Technician"}) — ${currentPartTrunkStock} available`
                    : "Technician Trunk — No technician assigned"}
                </SelectItem>
                <SelectItem value="store">
                  Store Warehouse Stock — {currentPartStoreStock} available
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Installed Qty */}
          <div className="md:col-span-2 space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">Qty Installed</Label>
            {(() => {
              const selectedRawStock =
                partSource === "trunk" ? currentPartTrunkStock : currentPartStoreStock;
              const alreadyAddedFromSource = selectedComboboxPart
                ? usedParts
                    .filter(
                      (p) =>
                        p.partId === String(selectedComboboxPart.id) &&
                        p.source === partSource
                    )
                    .reduce((sum, p) => sum + Number(p.installedQty || 0), 0)
                : 0;
              const maxAvailable = Math.max(0, selectedRawStock - alreadyAddedFromSource);
              return (
                <Input
                  type="number"
                  min={maxAvailable > 0 ? 1 : 0}
                  max={maxAvailable}
                  disabled={!selectedComboboxPart || maxAvailable <= 0}
                  value={partQuantity}
                  onChange={(e) => {
                    const raw = Math.floor(Number(e.target.value));
                    if (!Number.isFinite(raw) || raw <= 0) {
                      setPartQuantity(1);
                      return;
                    }
                    setPartQuantity(maxAvailable > 0 ? Math.min(raw, maxAvailable) : 1);
                  }}
                  className="h-9 text-xs"
                />
              );
            })()}
          </div>

          {/* Add Button */}
          <div className="md:col-span-2">
            {(() => {
              const selectedNameNorm = (selectedComboboxPart?.name || "").trim().toLowerCase();
              const existingRow = selectedComboboxPart
                ? usedParts.find(
                    (p) =>
                      p.partId === String(selectedComboboxPart.id) ||
                      (Boolean(selectedNameNorm) &&
                        p.name.trim().toLowerCase() === selectedNameNorm)
                  )
                : undefined;
              const targetSource = existingRow ? existingRow.source : partSource;
              const targetRawStock =
                targetSource === "trunk" ? currentPartTrunkStock : currentPartStoreStock;
              const alreadyAddedFromSource = existingRow
                ? Number(existingRow.installedQty || 0)
                : 0;
              const maxAvailable = Math.max(0, targetRawStock - alreadyAddedFromSource);
              return (
                <Button
                  type="button"
                  size="sm"
                  onClick={onAddPart}
                  disabled={!selectedComboboxPart || maxAvailable <= 0 || partQuantity > maxAvailable}
                  className="w-full h-9 text-xs font-bold cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  {existingRow ? "Update Qty" : "Add Part"}
                </Button>
              );
            })()}
          </div>
        </div>

        {/* Live stock availability hint for the selected part */}
        {selectedComboboxPart && (() => {
          const selectedNameNorm = (selectedComboboxPart.name || "").trim().toLowerCase();
          const existingRow = usedParts.find(
            (p) =>
              p.partId === String(selectedComboboxPart.id) ||
              (Boolean(selectedNameNorm) && p.name.trim().toLowerCase() === selectedNameNorm)
          );
          const targetSource = existingRow ? existingRow.source : partSource;
          const selectedRawStock =
            targetSource === "trunk" ? currentPartTrunkStock : currentPartStoreStock;
          const alreadyAddedFromSource = existingRow
            ? Number(existingRow.installedQty || 0)
            : 0;
          const maxAvailable = Math.max(0, selectedRawStock - alreadyAddedFromSource);
          const sourceLabel =
            targetSource === "trunk"
              ? `Technician Trunk (${serviceRequest.technicianName || "Technician"})`
              : "Store Warehouse Stock";
          return (
            <div
              className={cn(
                "text-[11px] font-medium pt-0.5",
                maxAvailable > 0 ? "text-muted-foreground" : "text-destructive"
              )}
            >
              {maxAvailable > 0 ? (
                <>
                  Available in <strong>{sourceLabel}</strong>: <strong>{maxAvailable}</strong>
                  {alreadyAddedFromSource > 0
                    ? ` (${alreadyAddedFromSource} already added above)`
                    : ""}
                  {" · "}Max quantity allowed: <strong>{maxAvailable}</strong>
                </>
              ) : (
                <>
                  Out of stock in <strong>{sourceLabel}</strong>
                  {alreadyAddedFromSource > 0
                    ? ` (all ${selectedRawStock} already added)`
                    : ""}
                  . Select another source or part.
                </>
              )}
            </div>
          );
        })()}

        {/* Individual Part Coverage Toggle when 100% full coverage is not turned on */}
        {!isFullCoverage &&
          (serviceRequest.serviceType === "AMC" ||
            serviceRequest.serviceType === "Warranty" ||
            hasActiveAmcOrWarranty) && (
            <label className="flex items-center gap-2 text-[11px] text-muted-foreground cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={partIsCovered}
                onChange={(e) => setPartIsCovered(e.target.checked)}
                className="rounded"
              />
              <span>Mark this item as covered under warranty/AMC (Charge ₹0 to customer)</span>
            </label>
          )}
      </div>

      {/* Table of Used Spare Parts */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/50 border-b text-[11px] font-bold uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Part Details</th>
              <th className="p-3">Stock Source</th>
              <th className="p-3 text-center">Qty</th>
              <th className="p-3 text-right">Unit Rate</th>
              <th className="p-3 text-center">Tax %</th>
              <th className="p-3 text-right">Amount</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {usedParts.map((p) => (
              <tr key={p.id} className="hover:bg-muted/20">
                <td className="p-3">
                  <div className="font-semibold text-foreground">{p.name}</div>
                  <div className="font-mono text-[10px] text-muted-foreground">{p.sku}</div>
                  {p.isCovered && (
                    <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[9px] mt-0.5">
                      Free Under AMC / Warranty
                    </Badge>
                  )}
                </td>
                <td className="p-3">
                  <Badge variant="outline" className="text-[10px]">
                    {p.source === "trunk" ? "Technician Trunk" : "Store Warehouse"}
                  </Badge>
                </td>
                <td className="p-3 text-center font-bold">{p.installedQty}</td>
                <td className="p-3 text-right">
                  {p.isCovered ? (
                    <span>
                      <span className="line-through text-muted-foreground mr-1">
                        ₹{p.unitPrice.toLocaleString("en-IN")}
                      </span>
                      <span className="text-emerald-700 font-bold">₹0</span>
                    </span>
                  ) : (
                    `₹${p.unitPrice.toLocaleString("en-IN")}`
                  )}
                </td>
                <td className="p-3 text-center text-muted-foreground">{p.taxRate ?? 18}%</td>
                <td className="p-3 text-right font-bold text-foreground">
                  {p.isCovered
                    ? "₹0.00"
                    : `₹${(p.installedQty * p.unitPrice).toLocaleString("en-IN")}`}
                </td>
                <td className="p-3 text-center">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-destructive hover:bg-destructive/10 cursor-pointer"
                    onClick={() => onRemovePart(p.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </td>
              </tr>
            ))}
            {usedParts.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-muted-foreground italic">
                  No spare parts added. If only service/labour was performed, proceed below.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Labour, Diagnostic, Conveyance Fees & Discounts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl border bg-card space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs text-foreground block">Labour & Service Fees</span>
            {isFullCoverage && (
              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[9px]">
                Waived in AMC (₹0)
              </Badge>
            )}
          </div>
          {serviceCategories.length > 0 && (() => {
            const matchedOpt = serviceCategories.find(
              (c) =>
                c.name.trim().toLowerCase() ===
                String(serviceCategory || serviceRequest.serviceCategory || "").trim().toLowerCase()
            );
            return (
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-[11px] text-muted-foreground">Service Category</Label>
                  {serviceRequest.serviceCategory && (
                    <span className="text-[10px] font-medium text-primary/80">
                      Selected at service creation: <strong>{serviceRequest.serviceCategory}</strong>
                    </span>
                  )}
                </div>
                <Select
                  value={matchedOpt?.name || serviceCategory || serviceRequest.serviceCategory}
                  onValueChange={onServiceCategoryChange}
                >
                  <SelectTrigger className="h-8 text-xs bg-background">
                    <SelectValue placeholder="Select Service Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {serviceRequest.serviceCategory && !matchedOpt && (
                      <SelectItem value={serviceRequest.serviceCategory}>
                        {serviceRequest.serviceCategory}
                      </SelectItem>
                    )}
                    {serviceCategories.map((cat) => (
                      <SelectItem key={cat.name} value={cat.name}>
                        {cat.name} — ₹{Number(cat.price || 0).toLocaleString("en-IN")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );
          })()}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Labour Fee (₹)</Label>
              <Input
                type="number"
                min={0}
                disabled={isFullCoverage}
                value={labourFee}
                onChange={(e) => setLabourFee(Math.max(0, Number(e.target.value)))}
                className={cn("h-8 text-xs", isFullCoverage && "bg-muted/50")}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Special Discount (₹)</Label>
              <Input
                type="number"
                min={0}
                disabled={isFullCoverage}
                value={discountAmount}
                onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value)))}
                className={cn("h-8 text-xs", isFullCoverage && "bg-muted/50")}
              />
            </div>
          </div>

          {/* Dynamic Additional Charges */}
          <div className="pt-2 border-t space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-[11px] font-semibold text-foreground">
                Additional Charges
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isFullCoverage}
                onClick={onAddAdditionalCharge}
                className="h-7 gap-1 text-[11px] cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Add Additional Charge
              </Button>
            </div>
            {additionalCharges.length === 0 ? (
              <p className="text-[11px] text-muted-foreground italic">
                No additional charges added.
              </p>
            ) : (
              <div className="space-y-2">
                {additionalCharges.map((charge, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Input
                      placeholder="Extra item / reason (e.g. Pipe Fitting)"
                      value={charge.label}
                      disabled={isFullCoverage}
                      onChange={(e) =>
                        onUpdateAdditionalCharge(idx, { label: e.target.value })
                      }
                      className="h-8 text-xs flex-1"
                    />
                    <Input
                      type="number"
                      min={0}
                      placeholder="₹"
                      value={charge.amount}
                      disabled={isFullCoverage}
                      onChange={(e) =>
                        onUpdateAdditionalCharge(idx, {
                          amount: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="h-8 text-xs w-24"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isFullCoverage}
                      onClick={() => onRemoveAdditionalCharge(idx)}
                      className="h-8 w-8 text-destructive hover:text-destructive shrink-0 cursor-pointer"
                      title="Remove charge"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Calculation Summary Card */}
        <div className="p-4 rounded-xl border bg-muted/20 flex flex-col justify-between space-y-2">
          <span className="font-bold text-xs text-foreground block">Computed Billing Summary</span>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>Parts Gross Subtotal:</span>
              <span className="font-semibold text-foreground">
                ₹{billingSummary.partsGrossSubtotal.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Labour / Service Fee:</span>
              <span className="font-semibold text-foreground">
                ₹{Math.max(0, billingSummary.serviceGrossSubtotal - billingSummary.additionalChargesTotal).toLocaleString("en-IN")}
              </span>
            </div>
            {billingSummary.additionalChargesTotal > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>Additional Charges:</span>
                <span className="font-semibold text-foreground">
                  ₹{billingSummary.additionalChargesTotal.toLocaleString("en-IN")}
                </span>
              </div>
            )}
            {!isFullCoverage && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <span>Discount:</span>
                <span className="font-semibold">
                  - ₹{billingSummary.discountAmount.toLocaleString("en-IN")}
                </span>
              </div>
            )}
            <div className="flex justify-between text-muted-foreground">
              <span>GST / Taxes ({taxMode === "included" ? "Included" : "Excluded"}):</span>
              <span className="font-semibold text-foreground">
                ₹{billingSummary.taxAmount.toLocaleString("en-IN")}
              </span>
            </div>
            {isFullCoverage && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-2 py-1.5 rounded border border-emerald-300">
                <span>AMC / Warranty Full Coverage Waiver:</span>
                <span>- ₹{billingSummary.coverageWaiverAmount.toLocaleString("en-IN")}</span>
              </div>
            )}
            <div className="border-t pt-2 mt-1 flex justify-between items-center">
              <span className="font-bold text-sm text-foreground">Final Bill Total:</span>
              <span
                className={cn(
                  "font-extrabold text-base font-mono",
                  isFullCoverage ? "text-emerald-700 dark:text-emerald-400" : "text-primary"
                )}
              >
                ₹{billingSummary.grandTotal.toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
