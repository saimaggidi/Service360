import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { toSafeDate } from "@/lib/date-utils";

export type TableSortOrder = "asc" | "desc";
export type TableSortVariant = "date" | "amount";

export interface TableSortHeaderProps {
  label: string;
  sortKey: string;
  activeSortBy: string | null;
  activeSortOrder: TableSortOrder | null;
  onSort: (sortKey: string, order: TableSortOrder) => void;
  variant?: TableSortVariant;
  align?: "left" | "right";
  ascLabel?: string;
  descLabel?: string;
}

/**
 * Returns the human-readable chip value for an active sort order.
 */
export function getSortChipLabel(
  order: TableSortOrder,
  variant: TableSortVariant = "date",
): string {
  if (variant === "amount") {
    return order === "desc" ? "High to Low" : "Low to High";
  }
  return order === "desc" ? "Newest to Oldest" : "Oldest to Newest";
}

/**
 * Compares two date or numeric values according to the requested sort order.
 */
export function compareSortValues(
  a: string | number | Date | null | undefined,
  b: string | number | Date | null | undefined,
  order: TableSortOrder,
  variant: TableSortVariant = "date",
): number {
  let numA = 0;
  let numB = 0;

  if (variant === "amount") {
    numA = Number(a ?? 0);
    numB = Number(b ?? 0);
    if (Number.isNaN(numA)) numA = 0;
    if (Number.isNaN(numB)) numB = 0;
  } else {
    numA = toSafeDate(a)?.getTime() ?? 0;
    numB = toSafeDate(b)?.getTime() ?? 0;
  }

  return order === "asc" ? numA - numB : numB - numA;
}

/**
 * Reusable table column header with a sort dropdown menu (Newest/Oldest or High/Low).
 */
export function TableSortHeader({
  label,
  sortKey,
  activeSortBy,
  activeSortOrder,
  onSort,
  variant = "date",
  align = "left",
  ascLabel: customAscLabel,
  descLabel: customDescLabel,
}: TableSortHeaderProps) {
  const isActive = activeSortBy === sortKey && activeSortOrder !== null;
  const descLabel = customDescLabel ?? (variant === "amount" ? "High to Low" : "Newest to Oldest");
  const ascLabel = customAscLabel ?? (variant === "amount" ? "Low to High" : "Oldest to Newest");

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5",
        align === "right" && "justify-end w-full",
      )}
    >
      <span>{label}</span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Sort by ${label}`}
            className={cn(
              "inline-flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-muted cursor-pointer",
              isActive ? "text-primary bg-primary/10" : "text-muted-foreground",
            )}
          >
            {isActive && activeSortOrder === "desc" ? (
              <ArrowDown className="h-3.5 w-3.5" />
            ) : isActive && activeSortOrder === "asc" ? (
              <ArrowUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronsUpDown className="h-3.5 w-3.5" />
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align={align === "right" ? "end" : "start"} className="w-44 p-1">
          <DropdownMenuItem
            onClick={() => onSort(sortKey, "desc")}
            className={cn(
              "cursor-pointer gap-2 text-xs font-medium",
              isActive && activeSortOrder === "desc" && "bg-primary/10 text-primary font-semibold",
            )}
          >
            <ArrowDown className="h-3.5 w-3.5" />
            <span>{descLabel}</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => onSort(sortKey, "asc")}
            className={cn(
              "cursor-pointer gap-2 text-xs font-medium",
              isActive && activeSortOrder === "asc" && "bg-primary/10 text-primary font-semibold",
            )}
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>{ascLabel}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
