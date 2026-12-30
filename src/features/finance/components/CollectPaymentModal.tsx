import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertCircle, CheckCircle2, Loader2, Receipt, Sparkles, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { toSafeDate } from '@/lib/date-utils';
import { apiClient, unwrapApiData } from '@/services/api/api-client';
import { paymentService } from '../services/payment.service';
import type { PaymentMode } from '@/types/payment.types';

import {
  computeAllocationSummary,
  distributePaymentFIFO,
  getCanonicalInvoiceId,
  isUuid,
} from '../utils/payment-calculations';

export interface InvoiceDueItem {
  id: string; // raw invoiceId or invoiceNumber
  rawInvoiceId?: string;
  invoiceNumber: string;
  invoiceCategory: string;
  amount: number;
  paid: number;
  balanceDue: number;
  dueDate?: string | number | null;
}

interface CollectPaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: {
    id: string | null;
    ledgerKey?: string;
    name: string;
    phone?: string | null;
  };
  invoices: InvoiceDueItem[];
  preselectedInvoiceId?: string | null;
  onSuccess: (receiptNumber: string) => void;
}

export const CollectPaymentModal: React.FC<CollectPaymentModalProps> = ({
  open,
  onOpenChange,
  customer,
  invoices,
  preselectedInvoiceId,
  onSuccess,
}) => {
  const pendingInvoices = useMemo(() => {
    return invoices.filter((i) => i.balanceDue > 0);
  }, [invoices]);

  const [mode, setMode] = useState<'single' | 'consolidated'>('consolidated');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>('');
  const [totalAmountInput, setTotalAmountInput] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Cash');
  const [transactionReference, setTransactionReference] = useState<string>('');
  const [collectedByName, setCollectedByName] = useState<string>('');
  const [nextPromisedDate, setNextPromisedDate] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [allowUnallocatedAdvance, setAllowUnallocatedAdvance] = useState<boolean>(false);

  // Allocations state: map of invoiceId -> allocated amount
  const [allocations, setAllocations] = useState<Record<string, number>>({});
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [availableAdvance, setAvailableAdvance] = useState<number>(0);
  const [useAdvanceBalance, setUseAdvanceBalance] = useState<boolean>(false);

  // Fetch customer's available advance balance whenever modal opens for a registered customer
  useEffect(() => {
    setUseAdvanceBalance(false);
    if (!open || !customer.id || !isUuid(customer.id)) {
      setAvailableAdvance(0);
      return;
    }
    let active = true;
    apiClient
      .get<
        | { eligibleAdvanceBalance?: number; availableAdvance?: number; totalEligibleAdvance?: number }
        | { data?: { eligibleAdvanceBalance?: number; availableAdvance?: number; totalEligibleAdvance?: number } | null }
      >(`/api/payments/customer/${customer.id}/advance-summary`)
      .then((res) => {
        if (!active) return;
        const data = unwrapApiData(res);
        const raw =
          data?.eligibleAdvanceBalance ??
          data?.availableAdvance ??
          data?.totalEligibleAdvance ??
          0;
        setAvailableAdvance(Math.max(0, Number(raw) || 0));
      })
      .catch(() => {
        if (active) setAvailableAdvance(0);
      });
    return () => {
      active = false;
    };
  }, [open, customer.id]);

  const wasOpenRef = useRef<boolean>(false);

  // Initialize modal state strictly on closed -> open transition (or preselection change while open)
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }

    if (wasOpenRef.current) {
      return;
    }
    wasOpenRef.current = true;

    setAllowUnallocatedAdvance(false);
    setNextPromisedDate('');
    setNotes('');
    setTransactionReference('');

    if (preselectedInvoiceId) {
      const match = pendingInvoices.find(
        (i) => i.id === preselectedInvoiceId || getCanonicalInvoiceId(i) === preselectedInvoiceId
      );
      if (match) {
        const canonicalId = getCanonicalInvoiceId(match);
        setMode('single');
        setSelectedInvoiceId(canonicalId);
        setTotalAmountInput(String(match.balanceDue));
        setAllocations({ [canonicalId]: match.balanceDue });
        setSelectedInvoiceIds([canonicalId]);
        return;
      }
    }

    setMode('consolidated');
    const allPendingIds = pendingInvoices.map(getCanonicalInvoiceId);
    setSelectedInvoiceIds(allPendingIds);

    const totalDuePaise = pendingInvoices.reduce((sum, i) => sum + Math.round(i.balanceDue * 100), 0);
    const totalDue = totalDuePaise / 100;
    setTotalAmountInput(totalDue > 0 ? String(totalDue) : '');

    // Default FIFO distribution
    distributeFIFO(totalDue, pendingInvoices, allPendingIds);
  }, [open, preselectedInvoiceId, pendingInvoices]);

  // FIFO distribution helper
  const distributeFIFO = (total: number, invs: InvoiceDueItem[], activeIds: string[]) => {
    setAllocations(distributePaymentFIFO(total, invs, activeIds));
  };

  const handleTotalAmountChange = (val: string) => {
    setTotalAmountInput(val);
    const num = Number(val);
    if (!isNaN(num) && num > 0) {
      if (mode === 'single') {
        const singleInv = pendingInvoices.find((i) => getCanonicalInvoiceId(i) === selectedInvoiceId);
        if (singleInv) {
          const clamped = Math.min(singleInv.balanceDue, num);
          setAllocations({ [getCanonicalInvoiceId(singleInv)]: clamped });
        }
      } else {
        distributeFIFO(num, pendingInvoices, selectedInvoiceIds);
      }
    }
  };

  const handleManualAllocationChange = (id: string, val: string) => {
    const num = Number(val);
    const inv = pendingInvoices.find((i) => getCanonicalInvoiceId(i) === id);
    if (!inv) return;

    const sanitized = isNaN(num) ? 0 : Math.max(0, Math.min(inv.balanceDue, num));
    const nextAlloc = { ...allocations, [id]: sanitized };
    setAllocations(nextAlloc);

    // Auto-update total amount to match sum of allocations
    const newSum = Object.values(nextAlloc).reduce((s, v) => s + v, 0);
    setTotalAmountInput(newSum > 0 ? String(Number(newSum.toFixed(2))) : '');
  };

  const handleToggleInvoiceSelection = (id: string, checked: boolean) => {
    const nextSelected = checked
      ? [...selectedInvoiceIds, id]
      : selectedInvoiceIds.filter((item) => item !== id);
    setSelectedInvoiceIds(nextSelected);

    const total = Number(totalAmountInput) || 0;
    distributeFIFO(total, pendingInvoices, nextSelected);
  };

  const parsedTotal = Number(totalAmountInput) || 0;
  const totalAllocatedRaw = useMemo(
    () => Object.values(allocations).reduce((s, v) => s + (Number(v) || 0), 0),
    [allocations]
  );
  const appliedAdvance = useMemo(() => {
    if (!useAdvanceBalance || availableAdvance <= 0) return 0;
    const cap = totalAllocatedRaw > 0 ? totalAllocatedRaw : pendingInvoices.reduce((s, i) => s + Number(i.balanceDue || 0), 0);
    return Math.round(Math.min(availableAdvance, Math.max(0, cap)) * 100) / 100;
  }, [useAdvanceBalance, availableAdvance, totalAllocatedRaw, pendingInvoices]);
  const combinedTotal = Math.round((parsedTotal + appliedAdvance) * 100) / 100;

  const {
    parsedTotalPaise,
    totalAllocated,
    unallocatedAmount,
    isAllocationOverTotal,
    hasBlockedUnallocated,
    remainingDuePaise,
    requiresNextPromisedDate,
  } = useMemo(
    () =>
      computeAllocationSummary({
        mode,
        totalAmountInput: combinedTotal,
        pendingInvoices,
        selectedInvoiceId,
        allocations,
        allowUnallocatedAdvance,
      }),
    [mode, combinedTotal, pendingInvoices, selectedInvoiceId, allocations, allowUnallocatedAdvance]
  );

  const handleToggleUseAdvance = (nextChecked: boolean) => {
    setUseAdvanceBalance(nextChecked);
    const totalDue = pendingInvoices.reduce((s, i) => s + Number(i.balanceDue || 0), 0);
    const targetDue = totalAllocatedRaw > 0 ? totalAllocatedRaw : totalDue;
    if (nextChecked) {
      const apply = Math.round(Math.min(availableAdvance, Math.max(0, targetDue)) * 100) / 100;
      const netCash = Math.max(0, Math.round((targetDue - apply) * 100) / 100);
      setTotalAmountInput(netCash > 0 ? String(netCash) : '0');
    } else {
      setTotalAmountInput(targetDue > 0 ? String(Math.round(targetDue * 100) / 100) : '');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (parsedTotalPaise <= 0) {
      toast.error('Please enter a valid total payment amount');
      return;
    }

    let nextPromisedEpoch: number | null = null;
    if (requiresNextPromisedDate) {
      const safePromisedDate = toSafeDate(nextPromisedDate);
      if (!safePromisedDate) {
        toast.error('Next Promised Payment Date is required when due balance remains');
        return;
      }
      nextPromisedEpoch = Math.floor(safePromisedDate.getTime() / 1000);
    }

    const allocationList = Object.entries(allocations)
      .filter(([, amt]) => Math.round((amt || 0) * 100) > 0)
      .map(([invoiceId, amount]) => ({
        invoiceId,
        amount: Math.round(amount * 100) / 100,
      }));

    if (allocationList.length === 0) {
      toast.error('Please allocate payment to at least one invoice');
      return;
    }

    const nonUuidAlloc = allocationList.find((item) => !isUuid(item.invoiceId));
    if (nonUuidAlloc) {
      toast.error('One or more selected invoices are not yet synced to the server. Refresh invoices and try again.');
      return;
    }

    if (isAllocationOverTotal) {
      toast.error(`Total allocated (₹${totalAllocated.toFixed(2)}) cannot exceed collected amount (₹${parsedTotal.toFixed(2)})`);
      return;
    }

    if (hasBlockedUnallocated) {
      toast.error(`Allocated total (₹${totalAllocated.toFixed(2)}) must match collected amount (₹${parsedTotal.toFixed(2)}) or enable advance credit`);
      return;
    }

    const resolvedCustomerId =
      customer.ledgerKey?.trim() ||
      customer.id?.trim() ||
      (preselectedInvoiceId && isUuid(preselectedInvoiceId) ? `walkin:inv:${preselectedInvoiceId}` : null) ||
      (allocationList[0]?.invoiceId && isUuid(allocationList[0].invoiceId) ? `walkin:inv:${allocationList[0].invoiceId}` : null) ||
      (invoices[0]?.rawInvoiceId && isUuid(invoices[0].rawInvoiceId) ? `walkin:inv:${invoices[0].rawInvoiceId}` : null) ||
      (invoices[0]?.id && isUuid(invoices[0].id) ? `walkin:inv:${invoices[0].id}` : null);

    if (!resolvedCustomerId) {
      toast.error('Customer ID or explicit walk-in buyer key is required for payment collection');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await paymentService.collectPayment({
        customerId: resolvedCustomerId,
        paymentMode,
        totalAmount: Math.max(0, Math.round(parsedTotal * 100) / 100),
        ...(appliedAdvance > 0 ? { advanceAppliedAmount: appliedAdvance } : {}),
        allowUnallocatedAdvance,
        transactionReference: transactionReference.trim() || null,
        allocations: allocationList,
        nextPromisedDate: nextPromisedEpoch,
        collectedByName: collectedByName.trim() || null,
        notes: notes.trim() || null,
      });

      toast.success(`Payment recorded successfully! Receipt: ${res.receiptNumber}`);
      onOpenChange(false);
      onSuccess(res.receiptNumber);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Payment collection failed: ${msg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[88dvh] sm:max-h-[92dvh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader className="pb-3 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  Collect Customer Payment
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  {customer.name} {customer.phone ? `(${customer.phone})` : ''}
                </p>
              </div>
            </div>
            <Badge variant="outline" className="text-xs font-semibold">
              {mode === 'single' ? 'Single Invoice' : 'Consolidated Invoices'}
            </Badge>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Customer Available Advance Balance Checkbox Card */}
          {availableAdvance > 0 && (
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-xs dark:border-sky-800 dark:bg-sky-950/30 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <Checkbox
                    id={`collect-use-advance-${customer.id || 'cust'}`}
                    checked={useAdvanceBalance}
                    onCheckedChange={(v) => handleToggleUseAdvance(Boolean(v))}
                    className="mt-0.5"
                  />
                  <label
                    htmlFor={`collect-use-advance-${customer.id || 'cust'}`}
                    className="cursor-pointer space-y-0.5 text-sky-900 dark:text-sky-200"
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      <Wallet className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                      <span>Use Available Advance Balance</span>
                    </div>
                    <p className="text-[11px] text-sky-800/80 dark:text-sky-300/80">
                      Available:{' '}
                      <strong className="font-mono">
                        ₹{availableAdvance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </strong>{' '}
                      in Advance Payments. Deducts automatically from customer profile.
                    </p>
                  </label>
                </div>
                <Badge
                  variant="outline"
                  className="border-sky-300 bg-white font-mono text-[11px] font-semibold text-sky-700 dark:border-sky-700 dark:bg-sky-950 dark:text-sky-300"
                >
                  {(() => {
                    const totalPendingDue = pendingInvoices.reduce((s, i) => s + Number(i.balanceDue || 0), 0);
                    const netAfterAdv = Math.max(0, totalPendingDue - availableAdvance);
                    return netAfterAdv === 0
                      ? 'Covers full due'
                      : `Net after advance: ₹${netAfterAdv.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
                  })()}
                </Badge>
              </div>
              {useAdvanceBalance && appliedAdvance > 0 && (
                <div className="flex items-center justify-between border-t border-sky-200/80 pt-1.5 text-[11px] font-medium text-sky-900 dark:border-sky-800 dark:text-sky-200">
                  <span>
                    Advance Applied:{' '}
                    <strong className="font-mono text-emerald-700 dark:text-emerald-400">
                      −₹{appliedAdvance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </strong>
                  </span>
                  <span>
                    Cash/Digital to Collect:{' '}
                    <strong className="font-mono">
                      ₹{parsedTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </strong>
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Mode Switcher */}
          <div className="flex items-center justify-between p-2.5 bg-muted/30 border border-border/80 rounded-lg text-xs">
            <span className="font-semibold text-muted-foreground">Payment Allocation Strategy:</span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={mode === 'consolidated' ? 'default' : 'outline'}
                className="h-7 text-xs font-semibold cursor-pointer"
                onClick={() => {
                  setMode('consolidated');
                  const allPendingIds = pendingInvoices.map((i) => i.rawInvoiceId || i.id);
                  setSelectedInvoiceIds(allPendingIds);
                  distributeFIFO(parsedTotal, pendingInvoices, allPendingIds);
                }}
              >
                Consolidated (Multi-Invoice)
              </Button>
              <Button
                type="button"
                size="sm"
                variant={mode === 'single' ? 'default' : 'outline'}
                className="h-7 text-xs font-semibold cursor-pointer"
                onClick={() => {
                  setMode('single');
                  if (pendingInvoices.length > 0) {
                    const first = pendingInvoices[0];
                    const id = first.rawInvoiceId || first.id;
                    setSelectedInvoiceId(id);
                    setTotalAmountInput(String(first.balanceDue));
                    setAllocations({ [id]: first.balanceDue });
                  }
                }}
              >
                Single Specific Invoice
              </Button>
            </div>
          </div>

          {/* Payment Basic Fields: Amount & Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                Total Amount Collected (₹) {appliedAdvance <= 0 && <span className="text-destructive">*</span>}
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs text-muted-foreground font-bold">₹</span>
                <Input
                  type="number"
                  min={appliedAdvance > 0 ? '0' : '0.01'}
                  step="0.01"
                  placeholder="0.00"
                  className="pl-7 font-bold text-sm"
                  value={totalAmountInput}
                  onChange={(e) => handleTotalAmountChange(e.target.value)}
                  required={appliedAdvance <= 0}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Payment Mode</Label>
              <Select value={paymentMode} onValueChange={(val) => setPaymentMode(val as PaymentMode)}>
                <SelectTrigger className="text-xs h-9">
                  <SelectValue placeholder="Select Mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="UPI">UPI / QR Code</SelectItem>
                  <SelectItem value="Bank Transfer">Bank Transfer / NEFT</SelectItem>
                  <SelectItem value="Cheque">Cheque</SelectItem>
                  <SelectItem value="Card">Debit / Credit Card</SelectItem>
                  <SelectItem value="Online">Online Gateway</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Reference & Collector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Transaction / Cheque Reference</Label>
              <Input
                placeholder="e.g. UPI-998877 / CHQ-1029"
                className="text-xs h-9"
                value={transactionReference}
                onChange={(e) => setTransactionReference(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Collected By (Agent Name)</Label>
              <Input
                placeholder="Staff / Agent name"
                className="text-xs h-9"
                value={collectedByName}
                onChange={(e) => setCollectedByName(e.target.value)}
              />
            </div>
          </div>

          {/* Invoices Selection & Allocation Section */}
          {mode === 'single' ? (
            <div className="space-y-2 p-3 bg-muted/20 border border-border/80 rounded-lg">
              <Label className="text-xs font-semibold">Select Target Invoice</Label>
              <Select
                value={selectedInvoiceId}
                onValueChange={(id) => {
                  setSelectedInvoiceId(id);
                  const match = pendingInvoices.find((i) => (i.rawInvoiceId || i.id) === id);
                  if (match) {
                    setTotalAmountInput(String(match.balanceDue));
                    setAllocations({ [id]: match.balanceDue });
                  }
                }}
              >
                <SelectTrigger className="text-xs h-9">
                  <SelectValue placeholder="Choose an invoice" />
                </SelectTrigger>
                <SelectContent>
                  {pendingInvoices.map((inv) => (
                    <SelectItem key={inv.rawInvoiceId || inv.id} value={inv.rawInvoiceId || inv.id}>
                      {inv.invoiceNumber} — {inv.invoiceCategory} (Balance: ₹{inv.balanceDue.toLocaleString('en-IN')})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Invoice Allocation Breakdown ({pendingInvoices.length} outstanding)
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-6 text-[11px] font-semibold gap-1 text-primary cursor-pointer"
                  onClick={() => distributeFIFO(parsedTotal, pendingInvoices, selectedInvoiceIds)}
                >
                  <Sparkles className="h-3 w-3" />
                  Auto-Distribute (FIFO)
                </Button>
              </div>

              <div className="border border-border/80 rounded-lg overflow-hidden max-h-56 overflow-y-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/50 border-b border-border font-semibold text-muted-foreground uppercase">
                    <tr>
                      <th className="py-2 px-2.5 w-8"></th>
                      <th className="py-2 px-2.5">Invoice #</th>
                      <th className="py-2 px-2.5">Category</th>
                      <th className="py-2 px-2.5 text-right">Balance Due</th>
                      <th className="py-2 px-2.5 text-right w-32">Allocate (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {pendingInvoices.map((inv) => {
                      const id = inv.rawInvoiceId || inv.id;
                      const isChecked = selectedInvoiceIds.includes(id);
                      const currentAlloc = allocations[id] || 0;

                      return (
                        <tr key={id} className={`hover:bg-muted/20 ${!isChecked ? 'opacity-50' : ''}`}>
                          <td className="py-2 px-2.5">
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={(checked) => handleToggleInvoiceSelection(id, Boolean(checked))}
                            />
                          </td>
                          <td className="py-2 px-2.5 font-mono font-bold text-foreground">
                            {inv.invoiceNumber}
                          </td>
                          <td className="py-2 px-2.5 text-muted-foreground">
                            {inv.invoiceCategory}
                          </td>
                          <td className="py-2 px-2.5 text-right font-medium">
                            ₹{inv.balanceDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-2 px-2.5 text-right">
                            <Input
                              type="number"
                              min="0"
                              max={inv.balanceDue}
                              step="0.01"
                              disabled={!isChecked}
                              className="h-7 text-xs text-right font-semibold"
                              value={currentAlloc > 0 ? currentAlloc : ''}
                              placeholder="0.00"
                              onChange={(e) => handleManualAllocationChange(id, e.target.value)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Allocation Stats Pill */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs p-2.5 bg-muted/40 border border-border/80 rounded-lg">
                  <span className="text-muted-foreground">
                    Total Allocated: <strong className="text-foreground">₹{totalAllocated.toFixed(2)}</strong>
                  </span>
                  {isAllocationOverTotal ? (
                    <span className="text-destructive font-bold flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5" /> Over-allocated by ₹{(totalAllocated - parsedTotal).toFixed(2)}
                    </span>
                  ) : unallocatedAmount > 0 ? (
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">
                      Unallocated: ₹{unallocatedAmount.toFixed(2)}
                    </span>
                  ) : (
                    <span className="text-emerald-600 font-bold flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 100% Allocated
                    </span>
                  )}
                </div>
                {unallocatedAmount > 0 && (
                  <label className="flex items-center gap-2 text-xs p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-lg cursor-pointer select-none">
                    <Checkbox
                      checked={allowUnallocatedAdvance}
                      onCheckedChange={(checked) => setAllowUnallocatedAdvance(Boolean(checked))}
                    />
                    <span className="font-medium text-amber-800 dark:text-amber-200">
                      Record remaining ₹{unallocatedAmount.toFixed(2)} as customer advance credit
                    </span>
                  </label>
                )}
              </div>
            </div>
          )}

          {/* Unallocated notice in Single mode if user typed more than balanceDue */}
          {mode === 'single' && unallocatedAmount > 0 && (
            <label className="flex items-center gap-2 text-xs p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-lg cursor-pointer select-none">
              <Checkbox
                checked={allowUnallocatedAdvance}
                onCheckedChange={(checked) => setAllowUnallocatedAdvance(Boolean(checked))}
              />
              <span className="font-medium text-amber-800 dark:text-amber-200">
                Collected ₹{parsedTotal.toFixed(2)} exceeds invoice allocation (₹{totalAllocated.toFixed(2)}). Record ₹{unallocatedAmount.toFixed(2)} as customer advance credit.
              </span>
            </label>
          )}

          {/* Next Promised Payment Date (visible & mandatory only when due remains) & Notes */}
          <div className={`grid grid-cols-1 ${requiresNextPromisedDate ? 'sm:grid-cols-2' : ''} gap-4`}>
            {requiresNextPromisedDate && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  Next Promised Payment Date <span className="text-destructive font-bold">*</span>
                </Label>
                <Input
                  type="date"
                  required
                  className="text-xs h-9 font-semibold border-primary/40 focus:border-primary"
                  value={nextPromisedDate}
                  onChange={(e) => setNextPromisedDate(e.target.value)}
                />
                <p className="text-[10px] text-muted-foreground">
                  Remaining due after collection: ₹{(remainingDuePaise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}. Updates invoice Due Date.
                </p>
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Payment Remarks / Notes</Label>
              <Input
                placeholder="Optional notes or remarks"
                className="text-xs h-9"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="pt-3 border-t">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs cursor-pointer"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 cursor-pointer"
              disabled={isSubmitting || parsedTotalPaise <= 0 || isAllocationOverTotal || hasBlockedUnallocated || (requiresNextPromisedDate && !nextPromisedDate)}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Recording & Generating Receipt...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {appliedAdvance > 0 && parsedTotal <= 0
                    ? `Apply ₹${appliedAdvance.toLocaleString('en-IN', { minimumFractionDigits: 2 })} Advance`
                    : appliedAdvance > 0
                      ? `Apply ₹${appliedAdvance.toLocaleString('en-IN', { maximumFractionDigits: 2 })} & Collect ₹${parsedTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
                      : `Collect ₹${parsedTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

