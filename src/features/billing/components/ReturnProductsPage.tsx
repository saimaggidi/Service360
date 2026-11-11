import React, { useState, useEffect, useMemo } from "react";
import { Link, useParams, useRouter, useLoaderData } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { salesService } from "@/features/sales/services/sales.service";
import { mastersService } from "@/features/masters/services/masters.service";
import type {
  SalesOrderDetailDto,
  SalesOrderItemInput,
  SalesReturnResolution,
  CreateSalesReturnInput,
} from "@/types/sales.types";
import { formatDisplayDate } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  ArrowLeft,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Package,
  IndianRupee,
  ShieldAlert,
  Loader2,
  Building,
  Building2,
  Phone,
  FileText,
  RefreshCw,
  Coins,
  Wrench,
  Receipt,
  Save,
} from "lucide-react";

interface PaymentModeOptionRecord {
  id?: string;
  _id?: string;
  paymentModeId?: string;
  name?: string;
  label?: string;
  code?: string;
}

const RETURN_REASONS = [
  "Defective / Not Working",
  "Wrong Item Delivered",
  "Customer Changed Mind",
  "Damaged in Transit",
  "Performance / Quality Issue",
  "Duplicate / Accidental Order",
  "Other",
];

const PRODUCT_CONDITIONS = [
  { value: "Brand New", label: "Brand New / Unopened", restock: true, desc: "Restocks to inventory" },
  { value: "Good Condition", label: "Opened - Working / Good", restock: true, desc: "Restocks to inventory" },
  { value: "Defective", label: "Defective / Faulty", restock: false, desc: "Quarantined - will NOT restock" },
  { value: "Damaged", label: "Damaged / Broken / Scrap", restock: false, desc: "Scrapped - will NOT restock" },
];

function SectionCard({
  icon: Icon,
  title,
  accentClass,
  rightAction,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  accentClass: string;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-0">
        <div className={cn("flex items-center justify-between px-5 py-3.5 border-b border-border/60", accentClass)}>
          <div className="flex items-center gap-2.5">
            <Icon className="h-4 w-4 shrink-0" />
            <span className="text-xs font-black uppercase tracking-widest">{title}</span>
          </div>
          {rightAction}
        </div>
        <div className="p-5">{children}</div>
      </CardContent>
    </Card>
  );
}

export function ReturnProductsPage() {
  const router = useRouter();
  const loaderData = useLoaderData({ strict: false }) as { invoiceId?: string } | undefined;
  const params = useParams({ strict: false }) as { id?: string } | undefined;
  const invoiceId = loaderData?.invoiceId || params?.id || "";

  const [order, setOrder] = useState<SalesOrderDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form states per item (keyed by item.id or fallback key)
  const [selectedItems, setSelectedItems] = useState<Record<string, boolean>>({});
  const [returnQuantities, setReturnQuantities] = useState<Record<string, number>>({});
  const [returnReasons, setReturnReasons] = useState<Record<string, string>>({});
  const [productConditions, setProductConditions] = useState<Record<string, string>>({});
  const [serialNumbers, setSerialNumbers] = useState<Record<string, string>>({});
  const [inspectionRemarks, setInspectionRemarks] = useState<Record<string, string>>({});

  // Resolution & settlement state
  const [resolution, setResolution] = useState<SalesReturnResolution>("Refund");
  const [paymentModeId, setPaymentModeId] = useState<string>("");
  const [paymentModes, setPaymentModes] = useState<Array<{ id: string; name: string }>>([]);
  const [refundReference, setRefundReference] = useState("");
  const [generalNotes, setGeneralNotes] = useState("");

  // Load Invoice and Payment Modes
  useEffect(() => {
    let isMounted = true;
    async function initData() {
      setLoading(true);
      try {
        const [orderRes, modesRes] = await Promise.allSettled([
          salesService.getOrderById(invoiceId),
          mastersService.getOptions("payment-modes"),
        ]);

        if (!isMounted) return;

        if (orderRes.status === "fulfilled" && orderRes.value) {
          const ord = orderRes.value;
          setOrder(ord);

          // Pre-populate default item states
          const initialSelection: Record<string, boolean> = {};
          const initialQtys: Record<string, number> = {};
          const initialReasons: Record<string, string> = {};
          const initialConditions: Record<string, string> = {};

          (ord.items || []).forEach((item: SalesOrderItemInput) => {
            const key = item.id || item.itemName;
            const prevReturned = item.returnedQuantity || 0;
            const available = Math.max(0, (item.quantity || 1) - prevReturned);

            initialSelection[key] = false;
            initialQtys[key] = available > 0 ? 1 : 0;
            initialReasons[key] = "Defective / Not Working";
            initialConditions[key] = "Good Condition";
          });

          setSelectedItems(initialSelection);
          setReturnQuantities(initialQtys);
          setReturnReasons(initialReasons);
          setProductConditions(initialConditions);
        }

        if (modesRes.status === "fulfilled" && Array.isArray(modesRes.value)) {
          const mapped = (modesRes.value as PaymentModeOptionRecord[]).map((m) => ({
            id: String(m.paymentModeId || m.id || m._id || m.code || m.name),
            name: String(m.name || m.label || m.code || "Payment Mode"),
          }));
          setPaymentModes(mapped);
          if (mapped.length > 0 && !paymentModeId) {
            setPaymentModeId(mapped[0].id);
          }
        }
      } catch (err: unknown) {
        console.warn("Failed to load invoice for return:", err instanceof Error ? err.message : String(err));
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (invoiceId) {
      initData();
    } else {
      setLoading(false);
    }

    return () => {
      isMounted = false;
    };
  }, [invoiceId]);

  // Compute Financial Summary
  const { totalTaxable, totalTax, grandReturnTotal, itemsToReturnCount, restockableItemsCount } = useMemo(() => {
    if (!order || !order.items) {
      return { totalTaxable: 0, totalTax: 0, grandReturnTotal: 0, itemsToReturnCount: 0, restockableItemsCount: 0 };
    }

    let taxable = 0;
    let tax = 0;
    let total = 0;
    let count = 0;
    let restockCount = 0;

    order.items.forEach((item) => {
      const key = item.id || item.itemName;
      if (!selectedItems[key]) return;

      const returnQty = Math.max(1, returnQuantities[key] || 1);
      const ratio = item.quantity > 0 ? returnQty / item.quantity : 1;

      const itemTaxable = Math.round((item.taxableAmount || 0) * ratio * 100) / 100;
      const itemTax = Math.round((item.taxAmount || 0) * ratio * 100) / 100;
      const itemTotal = Math.round((item.lineTotal || 0) * ratio * 100) / 100;

      taxable += itemTaxable;
      tax += itemTax;
      total += itemTotal;
      count += returnQty;

      const cond = (productConditions[key] || "").toLowerCase();
      if (cond.includes("brand new") || cond.includes("good") || cond.includes("working") || cond.includes("unopened")) {
        restockCount += returnQty;
      }
    });

    return {
      totalTaxable: Math.round(taxable * 100) / 100,
      totalTax: Math.round(tax * 100) / 100,
      grandReturnTotal: Math.round(total * 100) / 100,
      itemsToReturnCount: count,
      restockableItemsCount: restockCount,
    };
  }, [order, selectedItems, returnQuantities, productConditions]);

  // Handlers
  const toggleItemSelection = (key: string, available: number) => {
    if (available <= 0) return;
    setSelectedItems((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleQuantityChange = (key: string, qty: number, maxQty: number) => {
    const validQty = Math.max(1, Math.min(maxQty, qty));
    setReturnQuantities((prev) => ({
      ...prev,
      [key]: validQty,
    }));
  };

  const handleSelectAll = (checked: boolean) => {
    if (!order?.items) return;
    const newSel: Record<string, boolean> = {};
    order.items.forEach((item) => {
      const key = item.id || item.itemName;
      const prevReturned = item.returnedQuantity || 0;
      const available = Math.max(0, (item.quantity || 1) - prevReturned);
      newSel[key] = checked && available > 0;
    });
    setSelectedItems(newSel);
  };

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!order) return;

    // Check if order is completed
    if (order.status !== "Completed") {
      toast.error("Returns can only be created for Completed invoices.");
      return;
    }

    const itemsToSubmit = (order.items || []).filter((item) => {
      const key = item.id || item.itemName;
      return selectedItems[key] === true;
    });

    if (itemsToSubmit.length === 0) {
      toast.error("Please select at least one item to return.");
      return;
    }

    // Validate quantities and reasons
    for (const item of itemsToSubmit) {
      const key = item.id || item.itemName;
      const prevReturned = item.returnedQuantity || 0;
      const available = Math.max(0, (item.quantity || 1) - prevReturned);
      const qty = returnQuantities[key] || 0;

      if (qty <= 0) {
        toast.error(`Return quantity for "${item.itemName}" must be at least 1.`);
        return;
      }
      if (qty > available) {
        toast.error(
          `Return quantity (${qty}) for "${item.itemName}" exceeds available return quantity (${available}).`
        );
        return;
      }

      if (!returnReasons[key]) {
        toast.error(`Please select a return reason for "${item.itemName}".`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload: CreateSalesReturnInput = {
        resolution,
        paymentModeId: resolution === "Refund" && paymentModeId ? paymentModeId : null,
        refundReference: resolution === "Refund" && refundReference ? refundReference.trim() : null,
        notes: generalNotes.trim() || null,
        items: itemsToSubmit.map((item) => {
          const key = item.id || item.itemName;
          return {
            salesOrderItemId: item.id || "",
            quantity: returnQuantities[key] || 1,
            returnReason: returnReasons[key] || "Defective / Not Working",
            productCondition: productConditions[key] || "Good Condition",
            serialNumber: serialNumbers[key]?.trim() || null,
            inspectionRemarks: inspectionRemarks[key]?.trim() || null,
          };
        }),
      };

      const result = await salesService.createReturn(order.id, payload);
      const returnNumber = result.code || result.id || "Return";

      toast.success(`Sales Return "${returnNumber}" recorded successfully!`, {
        description: `Eligible amount of ₹${grandReturnTotal.toLocaleString("en-IN")} processed via ${resolution}.`,
      });

      // Navigate back to the locked completed invoice details page
      router.navigate({
        to: "/billing/$id",
        params: { id: order.code || order.id },
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("Return failed:", err);
      toast.error(message || "Failed to process product return. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-xs font-medium">Loading sales invoice details for return processing...</span>
        </div>
      </AppShell>
    );
  }

  if (!order) {
    return (
      <AppShell>
        <div className="max-w-lg mx-auto py-16 text-center space-y-4">
          <AlertCircle className="h-10 w-10 text-destructive mx-auto" />
          <h2 className="text-lg font-bold text-foreground">Sales Invoice Not Found</h2>
          <p className="text-sm text-muted-foreground">
            Could not find sales order record for reference "{invoiceId}".
          </p>
          <Button variant="outline" size="sm" asChild>
            <Link to="/billing">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Return to Invoices
            </Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  // Completed check
  if (order.status !== "Completed") {
    return (
      <AppShell>
        <div className="max-w-xl mx-auto py-16 text-center space-y-4">
          <ShieldAlert className="h-12 w-12 text-amber-500 mx-auto" />
          <h2 className="text-xl font-bold text-foreground">Invoice Is In Draft Status</h2>
          <p className="text-sm text-muted-foreground">
            Product returns can only be processed against <strong>Completed</strong> invoices.
            This invoice is currently in <strong>Draft</strong> status and can be edited directly.
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/billing/$id" params={{ id: order.code || order.id }}>
                View Invoice
              </Link>
            </Button>
            <Button variant="default" size="sm" asChild>
              <Link to="/billing/new" search={{ id: order.id, editId: order.id }}>
                Edit Draft Invoice
              </Link>
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  const items = order.items || [];
  const allEligibleCount = items.filter((i) => {
    const prevReturned = i.returnedQuantity || 0;
    return (i.quantity || 1) - prevReturned > 0;
  }).length;

  const isAllSelected =
    allEligibleCount > 0 &&
    items.every((i) => {
      const key = i.id || i.itemName;
      const prevReturned = i.returnedQuantity || 0;
      const available = Math.max(0, (i.quantity || 1) - prevReturned);
      return available === 0 || selectedItems[key] === true;
    });

  return (
    <AppShell
      title={
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full border border-border/70 hover:bg-muted cursor-pointer shrink-0"
            onClick={() => router.navigate({ to: "/billing/$id", params: { id: order.code || order.id } })}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-bold tracking-tight">
            Process Product Return
          </span>
          <Badge variant="outline" className="font-mono text-xs px-2 py-0.5 bg-background font-semibold">
            {order.code || order.id}
          </Badge>
        </div>
      }
      subtitle="Record product returns, inspect item condition, calculate refund amounts, and update inventory."
    >
      <form onSubmit={handleSubmitReturn} className="space-y-5 pb-28">

        {/* SECTION 1: Customer & Original Invoice Logistics */}
        <SectionCard
          icon={Building2}
          title="1. Original Invoice & Customer Reference"
          accentClass="bg-primary/5 text-primary"
          rightAction={
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
              Locked Completed Invoice
            </span>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px] font-medium">Customer Name</span>
              <span className="font-bold text-foreground text-sm flex items-center gap-1.5 mt-0.5">
                <Building className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                {order.customerName}
              </span>
              {order.customerPhone && (
                <span className="text-muted-foreground text-[11px] font-mono flex items-center gap-1 mt-0.5">
                  <Phone className="h-3 w-3" />
                  {order.customerPhone}
                </span>
              )}
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px] font-medium">Invoice Date</span>
              <span className="font-semibold text-foreground font-mono mt-0.5 block text-sm">
                {formatDisplayDate(order.orderDate)}
              </span>
              {order.customerGstin && (
                <span className="text-muted-foreground text-[11px] font-mono mt-0.5 block">
                  GSTIN: {order.customerGstin}
                </span>
              )}
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px] font-medium">Invoice Billed Total</span>
              <span className="font-bold text-foreground text-sm font-mono mt-0.5 block">
                ₹{Number(order.grandTotal || 0).toLocaleString("en-IN")}
              </span>
              <span className="text-muted-foreground text-[11px]">
                Paid: <strong className="text-emerald-600 font-mono">₹{Number(order.amountPaid || 0).toLocaleString("en-IN")}</strong>
              </span>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px] font-medium">Return Status & Eligibility</span>
              <span className="font-semibold text-foreground mt-0.5 block text-sm">
                {allEligibleCount} of {items.length} items eligible
              </span>
              <span className="text-[11px] text-muted-foreground">
                Original invoice cannot be altered
              </span>
            </div>
          </div>
        </SectionCard>

        {/* SECTION 2: Purchased Items Eligible for Return Table */}
        <SectionCard
          icon={Package}
          title="2. Purchased Products & Return Specification"
          accentClass="bg-emerald-500/5 text-emerald-700"
          rightAction={
            allEligibleCount > 0 ? (
              <div className="flex items-center gap-2">
                <Checkbox
                  id="select-all"
                  checked={isAllSelected}
                  onCheckedChange={(checked) => handleSelectAll(Boolean(checked))}
                />
                <label htmlFor="select-all" className="text-xs font-semibold cursor-pointer select-none text-foreground">
                  Select All ({allEligibleCount})
                </label>
              </div>
            ) : null
          }
        >
          <div className="overflow-x-auto -mx-5 -mb-5 border-t border-border/60">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-muted/40 border-b font-bold text-muted-foreground text-[11px] uppercase tracking-wider">
                  <th className="py-2.5 px-4 w-12 text-center">Select</th>
                  <th className="py-2.5 px-4 min-w-[220px]">Item Description</th>
                  <th className="py-2.5 px-3 text-center w-24">Purchased</th>
                  <th className="py-2.5 px-3 text-center w-28">Prev. Returned</th>
                  <th className="py-2.5 px-3 text-center w-28">Available</th>
                  <th className="py-2.5 px-4 text-center w-32">Return Qty</th>
                  <th className="py-2.5 px-4 min-w-[200px]">Return Reason</th>
                  <th className="py-2.5 px-4 min-w-[220px]">Product Condition</th>
                  <th className="py-2.5 px-4 text-right w-32">Eligible Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => {
                  const key = item.id || item.itemName;
                  const prevReturned = item.returnedQuantity || 0;
                  const available = Math.max(0, (item.quantity || 1) - prevReturned);
                  const isSelected = Boolean(selectedItems[key]);
                  const returnQty = returnQuantities[key] || 1;

                  const ratio = item.quantity > 0 ? returnQty / item.quantity : 1;
                  const lineReturnTotal = Math.round((item.lineTotal || 0) * ratio * 100) / 100;

                  return (
                    <React.Fragment key={key}>
                      <tr
                        className={`transition-colors align-top ${
                          available === 0
                            ? "bg-muted/20 opacity-60"
                            : isSelected
                            ? "bg-emerald-500/5 hover:bg-emerald-500/10"
                            : "hover:bg-muted/30"
                        }`}
                      >
                        <td className="py-3 px-4 text-center pt-3.5">
                          <Checkbox
                            checked={isSelected}
                            disabled={available <= 0}
                            onCheckedChange={() => toggleItemSelection(key, available)}
                          />
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-semibold text-foreground text-xs leading-snug">
                            {item.itemName}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-muted-foreground font-mono">
                            {item.sku && <span>SKU: {item.sku}</span>}
                            {item.hsn && <span>HSN: {item.hsn}</span>}
                            <span>Rate: ₹{Number(item.unitPrice || 0).toLocaleString("en-IN")}</span>
                            <span>GST: {item.gstRate || 0}%</span>
                          </div>
                        </td>

                        <td className="py-3 px-3 text-center font-bold font-mono text-xs pt-3.5">
                          {item.quantity}
                        </td>

                        <td className="py-3 px-3 text-center font-mono text-xs pt-3.5">
                          {prevReturned > 0 ? (
                            <span className="font-semibold text-amber-700 dark:text-amber-400">
                              {prevReturned}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">0</span>
                          )}
                        </td>

                        <td className="py-3 px-3 text-center font-mono text-xs pt-3.5">
                          {available > 0 ? (
                            <Badge variant="outline" className="text-xs font-bold text-emerald-700 bg-emerald-500/10 border-emerald-500/30">
                              {available}
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[10px] uppercase font-bold text-muted-foreground">
                              Exhausted
                            </Badge>
                          )}
                        </td>

                        <td className="py-3 px-4 pt-2">
                          <Input
                            type="number"
                            min={1}
                            max={available}
                            disabled={!isSelected || available <= 0}
                            value={returnQty}
                            onChange={(e) => handleQuantityChange(key, Number(e.target.value), available)}
                            className="h-8 w-24 text-center font-mono font-bold mx-auto text-xs"
                          />
                          {isSelected && returnQty > available && (
                            <span className="text-[10px] text-destructive font-medium block text-center mt-1">
                              Max {available}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 pt-2">
                          <Select
                            disabled={!isSelected || available <= 0}
                            value={returnReasons[key] || "Defective / Not Working"}
                            onValueChange={(val) => setReturnReasons((prev) => ({ ...prev, [key]: val }))}
                          >
                            <SelectTrigger className="h-8 text-xs bg-background">
                              <SelectValue placeholder="Select Reason" />
                            </SelectTrigger>
                            <SelectContent>
                              {RETURN_REASONS.map((reason) => (
                                <SelectItem key={reason} value={reason} className="text-xs">
                                  {reason}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>

                        <td className="py-3 px-4 pt-2">
                          <Select
                            disabled={!isSelected || available <= 0}
                            value={productConditions[key] || "Good Condition"}
                            onValueChange={(val) => setProductConditions((prev) => ({ ...prev, [key]: val }))}
                          >
                            <SelectTrigger className="h-8 text-xs bg-background">
                              <SelectValue placeholder="Condition" />
                            </SelectTrigger>
                            <SelectContent>
                              {PRODUCT_CONDITIONS.map((c) => (
                                <SelectItem key={c.value} value={c.value} className="text-xs">
                                  <div className="flex flex-col text-left">
                                    <span className="font-medium">{c.label}</span>
                                    <span className="text-[10px] text-muted-foreground">{c.desc}</span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>

                        <td className="py-3 px-4 text-right font-mono font-bold text-foreground text-xs pt-3.5">
                          {isSelected ? (
                            `₹${lineReturnTotal.toLocaleString("en-IN")}`
                          ) : (
                            <span className="text-muted-foreground font-normal">—</span>
                          )}
                        </td>
                      </tr>

                      {/* Extended Inspection Row when item is selected */}
                      {isSelected && (
                        <tr className="bg-emerald-500/[0.02] border-b border-border/60">
                          <td colSpan={2} className="py-2.5 px-4 text-right text-[11px] font-semibold text-muted-foreground">
                            Inspection & Serial Details:
                          </td>
                          <td colSpan={3} className="py-2.5 px-3">
                            <Input
                              placeholder="Serial Number / Batch (Optional)"
                              value={serialNumbers[key] || ""}
                              onChange={(e) => setSerialNumbers((prev) => ({ ...prev, [key]: e.target.value }))}
                              className="h-8 text-xs bg-background font-mono"
                            />
                          </td>
                          <td colSpan={4} className="py-2.5 px-4">
                            <Input
                              placeholder="Inspection remarks / condition notes..."
                              value={inspectionRemarks[key] || ""}
                              onChange={(e) => setInspectionRemarks((prev) => ({ ...prev, [key]: e.target.value }))}
                              className="h-8 text-xs bg-background"
                            />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SectionCard>

        {/* SECTION 3 & 4: Resolution + Settlement & Final Value Breakdown (5-column grid matching Create Sales Invoice) */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

          {/* Left Column (3/5): Resolution & Settlement + Remarks */}
          <div className="lg:col-span-3 space-y-5">
            <SectionCard
              icon={Coins}
              title="3. Return Resolution & Settlement"
              accentClass="bg-blue-500/5 text-blue-700"
            >
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-2">
                    Select Resolution Method
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      { id: "Refund", label: "Direct Refund", icon: Coins, desc: "Cash, UPI, or Bank" },
                      { id: "Replacement", label: "Replacement", icon: RefreshCw, desc: "Dispatch exchange" },
                      { id: "Repair", label: "Warranty Repair", icon: Wrench, desc: "Route to workshop" },
                      { id: "Store Credit", label: "Store Credit", icon: Receipt, desc: "Credit balance" },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const isCurrent = resolution === opt.id;
                      return (
                        <div
                          key={opt.id}
                          onClick={() => setResolution(opt.id as SalesReturnResolution)}
                          className={`border rounded-xl p-3 cursor-pointer transition-all flex flex-col justify-between ${
                            isCurrent
                              ? "border-emerald-600 bg-emerald-500/10 shadow-sm"
                              : "hover:bg-muted/40 border-border"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <Icon className={`h-4 w-4 ${isCurrent ? "text-emerald-700" : "text-muted-foreground"}`} />
                            <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${isCurrent ? "border-emerald-600 bg-emerald-600" : "border-muted-foreground/40"}`}>
                              {isCurrent && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </div>
                          </div>
                          <span className={`text-xs font-bold ${isCurrent ? "text-emerald-800 dark:text-emerald-300" : "text-foreground"}`}>
                            {opt.label}
                          </span>
                          <span className="text-[10px] text-muted-foreground mt-0.5">
                            {opt.desc}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Conditional Fields based on resolution */}
                {resolution === "Refund" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground block mb-1">
                        Refund Payment Mode
                      </label>
                      <Select value={paymentModeId} onValueChange={setPaymentModeId}>
                        <SelectTrigger className="h-9 text-xs bg-background font-medium">
                          <SelectValue placeholder="Select Payment Mode" />
                        </SelectTrigger>
                        <SelectContent>
                          {paymentModes.map((m) => (
                            <SelectItem key={m.id} value={m.id} className="text-xs">
                              {m.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-muted-foreground block mb-1">
                        Refund Transaction Ref / Cheque #
                      </label>
                      <Input
                        placeholder="e.g. UPI Ref / NEFT UTR / Cheque No."
                        value={refundReference}
                        onChange={(e) => setRefundReference(e.target.value)}
                        className="h-9 text-xs bg-background font-mono"
                      />
                    </div>
                  </div>
                )}

                {resolution === "Replacement" && (
                  <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs text-blue-900 dark:text-blue-300">
                    <p className="font-semibold flex items-center gap-1.5">
                      <RefreshCw className="h-3.5 w-3.5" />
                      Replacement Workflow
                    </p>
                    <p className="text-[11px] text-blue-800/80 dark:text-blue-300/80 mt-0.5">
                      A replacement order will be linked to this return. The customer's billed revenue is retained without refund deduction.
                    </p>
                  </div>
                )}

                {resolution === "Store Credit" && (
                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-300">
                    <p className="font-semibold flex items-center gap-1.5">
                      <Receipt className="h-3.5 w-3.5" />
                      Store Credit Note
                    </p>
                    <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                      A credit balance of ₹{grandReturnTotal.toLocaleString("en-IN")} will be logged for {order.customerName} for upcoming orders or services.
                    </p>
                  </div>
                )}

                {resolution === "Repair" && (
                  <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/20 text-xs text-purple-900 dark:text-purple-300">
                    <p className="font-semibold flex items-center gap-1.5">
                      <Wrench className="h-3.5 w-3.5" />
                      Warranty / Service Repair
                    </p>
                    <p className="text-[11px] text-purple-800/80 dark:text-purple-300/80 mt-0.5">
                      The item will be routed to the workshop/technician for inspection and repair. No inventory restocking occurs until repair completes.
                    </p>
                  </div>
                )}
              </div>
            </SectionCard>

            <SectionCard
              icon={FileText}
              title="4. Remarks & Customer Notes"
              accentClass="bg-amber-500/5 text-amber-700"
            >
              <Textarea
                placeholder="Enter customer special instructions, inspection observations, return handling notes..."
                value={generalNotes}
                onChange={(e) => setGeneralNotes(e.target.value)}
                rows={3}
                className="resize-none text-xs bg-background"
              />
            </SectionCard>
          </div>

          {/* Right Column (2/5): Return Value Summary & Action Buttons */}
          <div className="lg:col-span-2 space-y-5">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)] sticky top-6">
              <CardContent className="p-5 space-y-4 text-xs">
                <div className="flex items-center gap-2 pb-3 border-b border-border/80">
                  <IndianRupee className="h-4 w-4 text-emerald-600" />
                  <span className="text-xs font-black uppercase tracking-widest text-foreground">
                    Return Value Summary
                  </span>
                </div>

                <div className="flex justify-between items-center text-muted-foreground">
                  <span>Selected Return Items:</span>
                  <span className="font-bold text-foreground font-mono">{itemsToReturnCount} unit(s)</span>
                </div>

                <div className="flex justify-between items-center text-muted-foreground">
                  <span>Taxable Return Value:</span>
                  <span className="font-mono font-semibold text-foreground">
                    ₹{totalTaxable.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="flex justify-between items-center text-muted-foreground">
                  <span>GST Taxes Refundable:</span>
                  <span className="font-mono font-semibold text-foreground">
                    ₹{totalTax.toLocaleString("en-IN")}
                  </span>
                </div>

                {/* Grand Total */}
                <div className="flex justify-between items-center text-sm font-extrabold pt-3 border-t border-border/80 text-foreground">
                  <div>
                    <span>Total Eligible Return</span>
                    <span className="block text-[10px] font-normal text-muted-foreground">
                      Pro-rata rate + taxes calculated
                    </span>
                  </div>
                  <span className="text-emerald-700 dark:text-emerald-400 text-base font-black font-mono">
                    ₹{grandReturnTotal.toLocaleString("en-IN")}
                  </span>
                </div>

                {/* Inventory restock indicator */}
                <div className="p-3 rounded-lg border bg-muted/30 space-y-1.5">
                  <span className="font-semibold text-[11px] text-foreground flex items-center gap-1.5">
                    <Package className="h-3.5 w-3.5 text-primary" />
                    Inventory Restock Impact:
                  </span>
                  <p className="text-[10.5px] text-muted-foreground leading-relaxed">
                    {restockableItemsCount > 0 ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        ✓ {restockableItemsCount} unit(s) in Good/New condition will be automatically added back to sellable stock.
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        No units eligible for sellable restocking (all items defective or damaged).
                      </span>
                    )}
                  </p>
                </div>

                {/* Actions matching Create Sales Invoice */}
                <div className="grid grid-cols-1 gap-2 pt-2">
                  <Button
                    type="submit"
                    disabled={submitting || itemsToReturnCount === 0}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-10 cursor-pointer shadow-md gap-1.5"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Processing Return...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm & Process Return
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={submitting}
                    onClick={() => router.navigate({ to: "/billing/$id", params: { id: order.code || order.id } })}
                    className="w-full border-border/70 hover:bg-muted font-bold h-9 cursor-pointer gap-1.5"
                  >
                    Cancel & Back to Invoice
                  </Button>
                </div>

              </CardContent>
            </Card>
          </div>

        </div>

      </form>
    </AppShell>
  );
}
