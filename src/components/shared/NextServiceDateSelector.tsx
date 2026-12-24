import React, { useState, useEffect } from "react";
import { Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import {
  NEXT_SERVICE_DURATION_OPTIONS,
  computeDateFromDuration,
  getTodayIstIso,
  type NextServiceDurationKey,
} from "@/lib/next-service-date";

export {
  NEXT_SERVICE_DURATION_OPTIONS,
  computeDateFromDuration,
  getTodayIstIso,
  type NextServiceDurationKey,
};

export interface NextServiceDateSelectorProps {
  value: string;
  onChange: (dateIso: string) => void;
  anchorDate?: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
  helperText?: string;
}

export const NextServiceDateSelector: React.FC<NextServiceDateSelectorProps> = ({
  value,
  onChange,
  anchorDate,
  label = "Next Service Date",
  required = true,
  disabled = false,
  compact = false,
  className,
  helperText,
}) => {
  const [durationKey, setDurationKey] = useState<NextServiceDurationKey>("custom");

  useEffect(() => {
    if (!value) {
      setDurationKey("custom");
    }
  }, [value]);

  const handleDurationChange = (nextKey: string) => {
    const typedKey = nextKey as NextServiceDurationKey;
    setDurationKey(typedKey);
    if (typedKey !== "custom") {
      const computed = computeDateFromDuration(typedKey, anchorDate || getTodayIstIso());
      if (computed) onChange(computed);
    }
  };

  const handleManualDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDurationKey("custom");
    onChange(e.target.value);
  };

  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label className="text-xs font-semibold text-foreground flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>{label}</span>
          {required && <span className="text-destructive font-bold">*</span>}
        </label>
      )}
      <div className={cn("grid gap-2", compact ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2")}>
        <Select value={durationKey} onValueChange={handleDurationChange} disabled={disabled}>
          <SelectTrigger className={cn(compact ? "h-8 text-xs" : "h-10 text-xs", "bg-background font-medium")}>
            <SelectValue placeholder="Quick duration..." />
          </SelectTrigger>
          <SelectContent>
            {NEXT_SERVICE_DURATION_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          type="date"
          value={value}
          onChange={handleManualDateChange}
          disabled={disabled}
          required={required}
          className={cn(compact ? "h-8 text-xs" : "h-10 text-xs", "bg-background font-medium")}
        />
      </div>
      {helperText && (
        <p className="text-[11px] text-muted-foreground">{helperText}</p>
      )}
    </div>
  );
};
