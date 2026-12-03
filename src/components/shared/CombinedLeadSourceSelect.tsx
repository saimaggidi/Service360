import React, { useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  decodeCombinedLeadSourceKey,
  encodeCombinedLeadSourceKey,
  useCombinedLeadSources,
} from "@/features/referrals/hooks/useCombinedLeadSources";
import type {
  CombinedLeadSourceSelection,
  CombinedLeadSourceType,
} from "@/types/referral.types";

export interface CombinedLeadSourceSelectProps {
  sourceType?: CombinedLeadSourceType | null;
  leadSourceId?: string | null;
  referralId?: string | null;
  fallbackLabel?: string | null;
  onChange: (selection: CombinedLeadSourceSelection) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  allowClear?: boolean;
  clearLabel?: string;
}

const NONE_VALUE = "__none__";

export function CombinedLeadSourceSelect({
  sourceType,
  leadSourceId,
  referralId,
  fallbackLabel,
  onChange,
  placeholder = "Select Lead Source or Referral",
  disabled = false,
  className,
  id,
  allowClear = false,
  clearLabel = "None",
}: CombinedLeadSourceSelectProps) {
  const { leadSources, referrals, options, loading } = useCombinedLeadSources();

  const currentKey = useMemo(() => {
    if (sourceType === "referral" && referralId) {
      return encodeCombinedLeadSourceKey("referral", referralId);
    }
    if (referralId && !leadSourceId) {
      return encodeCombinedLeadSourceKey("referral", referralId);
    }
    if (leadSourceId) {
      return encodeCombinedLeadSourceKey("lead_source", leadSourceId);
    }
    return allowClear ? NONE_VALUE : "";
  }, [sourceType, leadSourceId, referralId, allowClear]);

  const hasMatchingOption = useMemo(
    () =>
      Boolean(currentKey) &&
      currentKey !== NONE_VALUE &&
      options.some((opt) => opt.key === currentKey),
    [currentKey, options],
  );

  const handleValueChange = (val: string) => {
    if (val === NONE_VALUE) {
      onChange({
        sourceType: "lead_source",
        leadSourceId: null,
        referralId: null,
        label: "",
      });
      return;
    }

    const decoded = decodeCombinedLeadSourceKey(val);
    if (!decoded) return;

    const matched = options.find((opt) => opt.key === val);
    onChange({
      sourceType: decoded.sourceType,
      leadSourceId: decoded.sourceType === "lead_source" ? decoded.id : null,
      referralId: decoded.sourceType === "referral" ? decoded.id : null,
      label: matched?.label || fallbackLabel || "",
    });
  };

  return (
    <Select
      value={currentKey || undefined}
      onValueChange={handleValueChange}
      disabled={disabled || (loading && options.length === 0)}
    >
      <SelectTrigger id={id} className={cn("w-full", className)}>
        <SelectValue
          placeholder={loading ? "Loading sources..." : placeholder}
        />
      </SelectTrigger>
      <SelectContent>
        {allowClear && (
          <>
            <SelectItem value={NONE_VALUE}>
              <span className="text-muted-foreground">{clearLabel}</span>
            </SelectItem>
            <SelectSeparator />
          </>
        )}

        {!hasMatchingOption && currentKey && currentKey !== NONE_VALUE && (
          <SelectGroup>
            <SelectLabel>Selected</SelectLabel>
            <SelectItem value={currentKey}>
              <div className="flex w-full items-center justify-between gap-2">
                <span>{fallbackLabel || "Historical Selection"}</span>
                <Badge variant="outline" className="text-[10px] font-medium">
                  {sourceType === "referral" ? "Referral" : "Lead Source"}
                </Badge>
              </div>
            </SelectItem>
            <SelectSeparator />
          </SelectGroup>
        )}

        <SelectGroup>
          <SelectLabel className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Lead Sources
          </SelectLabel>
          {leadSources.length === 0 ? (
            <div className="px-2 py-1.5 text-xs text-muted-foreground">
              No lead sources found
            </div>
          ) : (
            leadSources.map((item) => (
              <SelectItem key={item.key} value={item.key}>
                <div className="flex w-full items-center justify-between gap-3">
                  <span>{item.label}</span>
                  <Badge
                    variant="secondary"
                    className="ml-2 bg-slate-100 text-[10px] font-medium text-slate-700"
                  >
                    Lead Source
                  </Badge>
                </div>
              </SelectItem>
            ))
          )}
        </SelectGroup>

        <SelectSeparator />

        <SelectGroup>
          <SelectLabel className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Registered Referrals
          </SelectLabel>
          {referrals.length === 0 ? (
            <div className="px-2 py-1.5 text-xs text-muted-foreground">
              No active referrals
            </div>
          ) : (
            referrals.map((ref) => (
              <SelectItem key={ref.key} value={ref.key}>
                <div className="flex w-full items-center justify-between gap-3">
                  <div className="flex flex-col text-left">
                    <span>{ref.label}</span>
                    {ref.subtitle && (
                      <span className="text-[11px] text-muted-foreground">
                        {ref.subtitle}
                      </span>
                    )}
                  </div>
                  <Badge
                    variant="secondary"
                    className="ml-2 bg-emerald-50 text-[10px] font-medium text-emerald-700 border border-emerald-200"
                  >
                    Referral
                  </Badge>
                </div>
              </SelectItem>
            ))
          )}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
