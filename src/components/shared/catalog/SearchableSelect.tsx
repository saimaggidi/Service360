import React, { useState, useMemo } from "react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Search, Check, X, ChevronsUpDown, Loader2 } from "lucide-react";

export interface SearchableOption {
  id?: string;
  name: string;
  code?: string;
  color?: string;
  sku?: string;
  rate?: number;
  label?: string;
  meta?: Record<string, unknown>;
}

export interface SearchableSelectProps {
  value?: string | number | boolean | SearchableOption | null;
  onChange: (val: string, option?: SearchableOption) => void;
  options: SearchableOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  loading?: boolean;
  emptyText?: string;
  allowClear?: boolean;
  className?: string;
}

export function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  loading = false,
  emptyText = "No results found",
  allowClear = false,
  className,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const rawValStr = useMemo(() => {
    if (value === undefined || value === null) return "";
    if (typeof value === "string") return value;
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    if (typeof value === "object") {
      const vObj = value as unknown as Record<string, unknown>;
      return String(vObj.name || vObj.label || vObj.title || vObj.code || vObj.id || "");
    }
    return String(value || "");
  }, [value]);

  const filtered = useMemo(() => {
    if (!search.trim()) return options;
    const q = search.toLowerCase().trim();
    return options.filter((opt: SearchableOption) => {
      const optName = typeof opt?.name === "string" ? opt.name : String(opt?.name || "");
      const optCode = typeof opt?.code === "string" ? opt.code : String(opt?.code || "");
      const optSku = typeof opt?.sku === "string" ? opt.sku : String(opt?.sku || "");
      return (
        optName.toLowerCase().includes(q) ||
        (optCode && optCode.toLowerCase().includes(q)) ||
        (optSku && optSku.toLowerCase().includes(q))
      );
    });
  }, [options, search]);

  const selectedOption = useMemo(
    () => {
      if (!rawValStr || !rawValStr.trim()) return undefined;
      return options.find((opt) => {
        if (!opt) return false;
        const optName = String(opt.name || "");
        const optCode = String(opt.code || "");
        const optId = String(opt.id || "");
        const optSku = String(opt.sku || "");

        if (optName === rawValStr || optId === rawValStr || (optCode && optCode === rawValStr) || (optSku && optSku === rawValStr)) return true;
        if (optName.toLowerCase() === rawValStr.toLowerCase() || (optCode && optCode.toLowerCase() === rawValStr.toLowerCase())) return true;

        if (typeof value === "object" && value !== null) {
          if (opt.id && value.id && opt.id === value.id) return true;
          if (opt.name && value.name && opt.name === value.name) return true;
          if (opt.code && value.code && opt.code === value.code) return true;
        }

        // Warranty month matching (e.g. rawValStr "12" or "12 Months" matches meta.warrantyMonths: 12)
        if (opt.meta?.warrantyMonths !== undefined && opt.meta?.warrantyMonths !== null) {
          const m = Number(opt.meta.warrantyMonths);
          if (rawValStr === String(m) || rawValStr.toLowerCase() === `${m} months` || rawValStr.toLowerCase() === `${m} month` || (m >= 12 && m % 12 === 0 && rawValStr.toLowerCase() === `${m / 12} year`) || (m >= 12 && m % 12 === 0 && rawValStr.toLowerCase() === `${m / 12} years`)) {
            return true;
          }
        }
        return false;
      });
    },
    [options, rawValStr, value]
  );

  const displayText = selectedOption?.name ? String(selectedOption.name) : (rawValStr ? String(rawValStr) : placeholder);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "w-full justify-between font-normal text-left h-9 px-3 bg-background border-input hover:bg-muted/50",
            !rawValStr && "text-muted-foreground",
            className
          )}
        >
          <div className="flex items-center gap-2 truncate flex-1 min-w-0">
            {selectedOption?.color && (
              <span
                className="h-2.5 w-2.5 rounded-full border border-border/60 shrink-0"
                style={{ backgroundColor: selectedOption.color }}
              />
            )}
            <span className="truncate text-xs sm:text-sm">{displayText}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0 ml-2 text-muted-foreground">
            {allowClear && rawValStr && (
              <span
                role="button"
                tabIndex={0}
                className="hover:text-foreground cursor-pointer p-0.5"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange("");
                }}
              >
                <X className="h-3.5 w-3.5" />
              </span>
            )}
            <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[320px] sm:w-[380px] p-0 shadow-md" align="start">
        <div className="p-2 border-b">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-8 pl-8 text-xs bg-muted/30 focus-visible:ring-1"
              autoFocus
            />
          </div>
        </div>
        <div className="max-h-60 overflow-y-auto p-1 text-xs">
          {loading ? (
            <div className="flex items-center justify-center p-4 text-muted-foreground gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              <span>Loading options...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">{emptyText}</div>
          ) : (
            filtered.map((opt) => {
              const isSelected = selectedOption?.name === opt.name || selectedOption?.id === opt.id;
              return (
                <button
                  key={opt.id || opt.name}
                  type="button"
                  className={cn(
                    "w-full flex items-center justify-between px-2.5 py-1.5 rounded text-left hover:bg-accent hover:text-accent-foreground transition-colors cursor-pointer",
                    isSelected && "bg-accent/70 font-medium text-primary"
                  )}
                  onClick={() => {
                    onChange(opt.name, opt);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  <div className="flex items-center gap-2 truncate flex-1 min-w-0">
                    {opt.color && (
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-border/60 shrink-0"
                        style={{ backgroundColor: opt.color }}
                      />
                    )}
                    <span className="truncate">{opt.name}</span>
                    {opt.sku && (
                      <span className="text-[10px] text-muted-foreground font-mono truncate">({opt.sku})</span>
                    )}
                    {opt.code && !opt.sku && (
                      <span className="text-[10px] text-muted-foreground font-mono truncate">({opt.code})</span>
                    )}
                  </div>
                  {isSelected && <Check className="h-3.5 w-3.5 text-primary ml-2 shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
