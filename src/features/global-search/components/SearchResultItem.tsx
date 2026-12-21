import {
  Compass,
  CreditCard,
  Database,
  ExternalLink,
  FileText,
  Layers,
  Package,
  PhoneCall,
  Receipt,
  Search,
  ShieldAlert,
  ShoppingCart,
  UserCheck,
  Users,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { GlobalSearchItem } from "../types/global-search.types";
import { HighlightMatch } from "../utils/search-highlight";

function categoryIcon(category: GlobalSearchItem["category"]) {
  switch (category) {
    case "modules":
      return Compass;
    case "customers":
      return Users;
    case "leads":
      return PhoneCall;
    case "billing":
    case "credit-notes":
      return Receipt;
    case "payments":
      return CreditCard;
    case "quotations":
    case "sales":
      return FileText;
    case "purchase":
    case "suppliers":
      return ShoppingCart;
    case "inventory":
      return Package;
    case "services":
      return Wrench;
    case "complaints":
      return ShieldAlert;
    case "amc":
      return Layers;
    case "staff":
      return UserCheck;
    case "masters":
      return Database;
    default:
      return Search;
  }
}

function badgeToneClass(tone?: GlobalSearchItem["badgeTone"]): string {
  switch (tone) {
    case "success":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20";
    case "warning":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20";
    case "destructive":
      return "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/20";
    case "info":
      return "bg-sky-500/15 text-sky-700 dark:text-sky-400 border-sky-500/20";
    default:
      return "";
  }
}

interface SearchResultItemProps {
  item: GlobalSearchItem;
  query: string;
  isActive: boolean;
  onMouseEnter: () => void;
  onSelect: () => void;
}

export function SearchResultItem({
  item,
  query,
  isActive,
  onMouseEnter,
  onSelect,
}: SearchResultItemProps) {
  const Icon = categoryIcon(item.category);

  return (
    <button
      type="button"
      onMouseEnter={onMouseEnter}
      onClick={onSelect}
      className={cn(
        "flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition",
        isActive
          ? "border-primary/60 bg-primary/5 ring-1 ring-primary/30"
          : "bg-card hover:bg-muted/50",
      )}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <span className="truncate text-sm font-semibold">
              <HighlightMatch text={item.title} query={query} />
            </span>
            {item.code && (
              <Badge variant="outline" className="shrink-0 font-mono text-[10px]">
                <HighlightMatch text={item.code} query={query} />
              </Badge>
            )}
          </div>
          {item.subtitle && (
            <p className="truncate text-xs text-muted-foreground">
              <HighlightMatch text={item.subtitle} query={query} />
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {(item.metaRightValue || item.metaRightLabel) && (
          <div className="hidden sm:block text-right">
            {item.metaRightLabel && (
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {item.metaRightLabel}
              </p>
            )}
            {item.metaRightValue && (
              <p className="text-xs font-semibold tabular-nums">{item.metaRightValue}</p>
            )}
          </div>
        )}
        {item.badge && (
          <Badge variant="outline" className={cn("text-[10px] font-medium", badgeToneClass(item.badgeTone))}>
            {item.badge}
          </Badge>
        )}
        {item.actionLabel && (
          <span className="hidden md:inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-[11px] font-medium text-foreground">
            {item.actionLabel}
            <ExternalLink className="h-3 w-3 text-muted-foreground" />
          </span>
        )}
      </div>
    </button>
  );
}
