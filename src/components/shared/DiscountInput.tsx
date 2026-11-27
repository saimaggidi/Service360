import React from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type DiscountType = "percent" | "amount";

export interface DiscountInputProps {
  /** Discount type: "percent" (%) or "amount" (₹). Default: "amount" */
  type?: DiscountType;
  /** Current discount value */
  value: number;
  /** Change handler for discount type */
  onTypeChange: (type: DiscountType) => void;
  /** Change handler for discount value */
  onValueChange: (value: number) => void;
  /** Computed saved discount amount in ₹ (optional) */
  savedAmount?: number;
  /** Label for the field (default: "Apply Discount") */
  label?: string;
  /** Label on the saved amount indicator (default: "Discount Saved Amount") */
  savedAmountLabel?: string;
  /** Help note or description */
  hint?: string;
  /** Maximum allowable value in amount mode (e.g. item MRP) */
  maxAmount?: number;
  /** Disabled state */
  disabled?: boolean;
  /**
   * Layout variant:
   * - "breakdown": full row with title, active value display, input + toggle, and saved amount row (used in Final Bill Breakdown cards)
   * - "compact": inline input + toggle (+ optional compact label header, used in line items / tables)
   */
  variant?: "breakdown" | "compact";
  /** Size variant: "sm" (h-8, breakdown standard) or "md" (h-9, line items standard) */
  size?: "sm" | "md";
  /** Custom wrapper CSS classes */
  className?: string;
  /** Custom input CSS classes */
  inputClassName?: string;
}

export const DiscountInput: React.FC<DiscountInputProps> = ({
  type = "amount",
  value,
  onTypeChange,
  onValueChange,
  savedAmount,
  label = "Apply Discount",
  savedAmountLabel = "Discount Saved Amount",
  hint,
  maxAmount,
  disabled = false,
  variant = "breakdown",
  size = "sm",
  className,
  inputClassName,
}) => {
  const isPercent = type === "percent";
  const heightClass = size === "sm" ? "h-8" : "h-9";

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value === "" ? 0 : Number(e.target.value);
    const safeVal = isNaN(rawVal) ? 0 : Math.max(0, rawVal);
    const clamped = isPercent
      ? Math.min(100, safeVal)
      : maxAmount !== undefined
        ? Math.min(maxAmount, safeVal)
        : safeVal;
    onValueChange(clamped);
  };

  const handleSelectType = (newType: DiscountType) => {
    if (disabled || newType === type) return;
    onTypeChange(newType);
    if (newType === "percent") {
      onValueChange(Math.min(100, value));
    } else if (maxAmount !== undefined) {
      onValueChange(Math.min(maxAmount, value));
    }
  };

  const renderInputWithToggle = () => (
    <div className="flex items-center gap-1.5">
      <div className="relative flex-1">
        <Input
          type="number"
          min={0}
          max={isPercent ? 100 : maxAmount}
          step="any"
          disabled={disabled}
          value={value === 0 ? "" : value}
          onChange={handleInputChange}
          placeholder={isPercent ? "0" : "0.00"}
          className={cn(
            heightClass,
            "pr-6 text-xs bg-background shadow-2xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-muted/40",
            inputClassName
          )}
        />
        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground pointer-events-none">
          {isPercent ? "%" : "₹"}
        </span>
      </div>

      <div className="inline-flex rounded-md border border-input p-0.5 bg-muted/40 shadow-2xs shrink-0">
        <button
          type="button"
          disabled={disabled}
          onClick={() => handleSelectType("percent")}
          className={cn(
            "px-2 py-1 text-xs font-extrabold rounded cursor-pointer transition-colors",
            isPercent
              ? "bg-[#1a2744] text-white shadow-2xs"
              : "text-muted-foreground hover:text-foreground",
            disabled && "opacity-50 cursor-not-allowed pointer-events-none"
          )}
          title="Discount in Percentage (%)"
          aria-label="Discount in Percentage (%)"
        >
          %
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => handleSelectType("amount")}
          className={cn(
            "px-2 py-1 text-xs font-extrabold rounded cursor-pointer transition-colors",
            !isPercent
              ? "bg-[#1a2744] text-white shadow-2xs"
              : "text-muted-foreground hover:text-foreground",
            disabled && "opacity-50 cursor-not-allowed pointer-events-none"
          )}
          title="Discount in Rupees (₹)"
          aria-label="Discount in Rupees (₹)"
        >
          ₹
        </button>
      </div>
    </div>
  );

  if (variant === "compact") {
    return (
      <div className={cn("space-y-1", className)}>
        {(label || (savedAmount !== undefined && savedAmount > 0)) && (
          <div className="flex min-h-[20px] items-center justify-between text-[11px]">
            {label && <label className="font-bold text-muted-foreground block">{label}</label>}
            {savedAmount !== undefined && savedAmount > 0 && (
              <span className="text-emerald-600 font-bold text-[10px]">
                -₹{savedAmount.toLocaleString("en-IN")}
              </span>
            )}
          </div>
        )}
        {renderInputWithToggle()}
        {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
      </div>
    );
  }

  // Default "breakdown" variant
  return (
    <div className={cn("space-y-1.5 pt-2 border-t border-border/40", className)}>
      <div className="flex justify-between items-center text-xs">
        <span className="text-muted-foreground">
          {label} ({isPercent ? "%" : "₹"})
        </span>
        <span className="font-bold text-foreground/80">
          {isPercent
            ? `${value}%`
            : `₹${Number(value || 0).toLocaleString("en-IN")}`}
        </span>
      </div>

      {renderInputWithToggle()}

      {savedAmount !== undefined && savedAmount > 0 && (
        <div className="flex justify-between items-center text-xs text-emerald-600 font-bold">
          <span>{savedAmountLabel}</span>
          <span>- ₹{savedAmount.toLocaleString("en-IN")}</span>
        </div>
      )}

      {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
    </div>
  );
};
