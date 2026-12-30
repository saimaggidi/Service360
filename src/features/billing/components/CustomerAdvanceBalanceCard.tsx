import { useEffect, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Wallet, Loader2 } from "lucide-react";
import { apiClient, unwrapApiData } from "@/services/api/api-client";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface CustomerAdvanceBalanceCardProps {
  customerId?: string | null;
  grandTotal: number;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  onAppliedAmountChange: (appliedAmount: number) => void;
}

interface AdvanceSummaryShape {
  eligibleAdvanceBalance?: number;
  availableAdvance?: number;
  totalEligibleAdvance?: number;
}

const fmtInr = (n: number) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export function CustomerAdvanceBalanceCard({
  customerId,
  grandTotal,
  checked,
  onCheckedChange,
  onAppliedAmountChange,
}: CustomerAdvanceBalanceCardProps) {
  const [availableAdvance, setAvailableAdvance] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    onCheckedChange(false);
    onAppliedAmountChange(0);
    if (!customerId || !UUID_REGEX.test(customerId)) {
      setAvailableAdvance(0);
      return;
    }

    let active = true;
    setLoading(true);
    apiClient
      .get<AdvanceSummaryShape | { data?: AdvanceSummaryShape | null }>(
        `/api/payments/customer/${customerId}/advance-summary`,
      )
      .then((res) => {
        if (!active) return;
        const data = unwrapApiData(res);
        const raw =
          data?.eligibleAdvanceBalance ??
          data?.availableAdvance ??
          data?.totalEligibleAdvance ??
          0;
        const val = Math.max(0, Number(raw) || 0);
        setAvailableAdvance(val);
      })
      .catch(() => {
        if (active) setAvailableAdvance(0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId]);

  const appliedNow =
    checked && availableAdvance > 0
      ? Math.round(Math.min(availableAdvance, Math.max(0, grandTotal)) * 100) / 100
      : 0;
  const remainingPayable = Math.max(0, Math.round((Math.max(0, grandTotal) - appliedNow) * 100) / 100);

  useEffect(() => {
    onAppliedAmountChange(appliedNow);
  }, [appliedNow, onAppliedAmountChange]);

  if (!customerId || !UUID_REGEX.test(customerId)) return null;
  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
        Checking available customer advance balance...
      </div>
    );
  }
  if (availableAdvance <= 0) return null;

  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50/50 dark:border-sky-800 dark:bg-sky-950/25 p-3.5 space-y-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Checkbox
            id={`use-advance-${customerId}`}
            checked={checked}
            onCheckedChange={(v) => onCheckedChange(Boolean(v))}
            className="mt-0.5"
          />
          <label
            htmlFor={`use-advance-${customerId}`}
            className="cursor-pointer space-y-0.5 text-xs"
          >
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <Wallet className="h-3.5 w-3.5 text-sky-600" />
              Use Available Advance Balance
            </div>
            <p className="text-[11px] text-muted-foreground">
              Excludes active product-linked booking deposits. Consumed as non-cash wallet credit.
            </p>
          </label>
        </div>
        <Badge
          variant="outline"
          className="border-sky-300 bg-white text-sky-700 dark:bg-sky-950 dark:text-sky-300 font-mono font-bold text-xs shrink-0"
        >
          {fmtInr(availableAdvance)}
        </Badge>
      </div>

      {checked && (
        <div className="grid grid-cols-3 gap-2 rounded-lg border border-sky-200/70 bg-background/80 p-2 text-center text-[11px]">
          <div>
            <div className="text-muted-foreground">Bill Total</div>
            <div className="font-mono font-bold text-foreground">{fmtInr(grandTotal)}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Advance Applied</div>
            <div className="font-mono font-bold text-sky-700 dark:text-sky-400">
              −{fmtInr(appliedNow)}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Payable Now</div>
            <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
              {fmtInr(remainingPayable)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
