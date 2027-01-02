import { Button } from "@/components/ui/button";
import { TableSortHeader } from "@/components/shared/TableSortHeader";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import {
  Search,
  Filter,
  Download,
  Plus,
  MoreHorizontal,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Eye,
  type LucideIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useState, useEffect, useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type StatusTone = "success" | "warning" | "info" | "destructive" | "muted" | "primary";
export const toneClass: Record<StatusTone, string> = {
  success: "bg-success/15 text-success border-success/20",
  warning: "bg-warning/25 text-warning-foreground border-warning/30",
  info: "bg-info/15 text-info border-info/20",
  destructive: "bg-destructive/15 text-destructive border-destructive/20",
  primary: "bg-primary/10 text-primary border-primary/20",
  muted: "bg-muted text-muted-foreground border-border",
};

export function StatusBadge({
  tone = "muted",
  children,
}: {
  tone?: StatusTone;

  children: React.ReactNode;
}) {
  return (
    <Badge variant="outline" className={cn("font-medium whitespace-nowrap shrink-0", toneClass[tone])}>
      {children}
    </Badge>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
  valueClassName,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: LucideIcon;
  valueClassName?: string;
  tone?: StatusTone;

}) {
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="truncate text-[11px] font-medium uppercase tracking-wide text-muted-foreground leading-tight">
              {label}
            </div>
            <div className={cn("mt-0.5 truncate text-base font-bold tracking-tight leading-snug", valueClassName)}>{value}</div>
            {hint && <div className="mt-0.5 truncate text-[11px] text-muted-foreground leading-tight">{hint}</div>}
          </div>
          {Icon && (
            <div
              className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-md", toneClass[tone])}
            >
              <Icon className="h-4 w-4" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export interface FilterOption {
  label: string;
  value: string;
}

export interface FilterConfig {
  key: string;
  label?: string;
  value: string;
  options: FilterOption[];
}

export interface FilterBarProps {
  // Legacy / Config-array style props
  searchQuery?: string;
  onSearchChange?: (v: string) => void;
  searchPlaceholder?: string;
  filters?: React.ReactNode | FilterConfig[];
  onFilterChange?: (key: string, value: string) => void;
  onReset?: () => void;
  children?: React.ReactNode;

  // ReactNode style props
  placeholder?: string;
  value?: string;
  onSearch?: (v: string) => void;
  extraFilters?: React.ReactNode;
  actions?: React.ReactNode;
  primaryAction?: { label: string; onClick?: () => void; icon?: LucideIcon };
}

export function FilterBar({
  placeholder,
  searchPlaceholder,
  value,
  searchQuery,
  onSearch,
  onSearchChange,
  filters,
  extraFilters,
  actions,
  primaryAction,
  onFilterChange,
  onReset,
  children,
}: FilterBarProps) {
  const searchValue = value ?? searchQuery ?? "";
  const handleSearchChange = (v: string) => {
    onSearch?.(v);
    onSearchChange?.(v);
  };
  const inputPlaceholder = placeholder ?? searchPlaceholder ?? "Search by customer, phone, ID...";

  const isFilterArray = Array.isArray(filters);

  return (
    <div className="rounded-xl border bg-card p-3.5 shadow-xs border-border/70">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs shrink-0 flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchValue}
            placeholder={inputPlaceholder}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="h-10 border-transparent bg-muted/40 focus:border-border/50 pl-9 rounded-md text-sm placeholder:text-muted-foreground"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
          {isFilterArray
            ? (filters as FilterConfig[]).map((f) => (
                <Select
                  key={f.key}
                  value={f.value}
                  onValueChange={(val) => onFilterChange?.(f.key, val)}
                >
                  <SelectTrigger className="w-[180px] h-10 text-xs">
                    <SelectValue placeholder={f.label || "Select..."} />
                  </SelectTrigger>
                  <SelectContent>
                    {f.options.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value} className="text-xs">
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ))
            : (filters as React.ReactNode)}
          {extraFilters}
          {onReset && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="h-10 text-xs font-semibold"
            >
              Reset
            </Button>
          )}
          {children}
          {actions}
          {primaryAction && (
            <Button size="sm" onClick={primaryAction.onClick} className="h-10 gap-1.5 font-bold">
              {primaryAction.icon ? (
                <primaryAction.icon className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {primaryAction.label}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export type Column<T> = {
  key?: string;
  id?: string;
  accessorKey?: string;
  header: any;
  cell: (info: any) => React.ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
  sortable?: boolean;
};

export function DataTable<T extends { id: string | number }>({
  columns,
  rows,
  data,
  onRowClick,
  onView,
  onEdit,
  onDuplicate,
  onDelete,
  empty,
  emptyMessage,
  hideCheckbox = true,
  showSlNo = false,
  minWidth = "md:min-w-full min-w-[800px]",
  className,
  defaultPageSize = 25,
  pageSize: controlledPageSize,
}: {
  columns: Column<T>[];
  rows?: T[];
  data?: T[];
  onRowClick?: (row: T) => void;
  onView?: (row: T) => void;
  onEdit?: (row: T) => void;
  onDuplicate?: (row: T) => void;
  onDelete?: (row: T) => void;
  empty?: React.ReactNode;
  emptyMessage?: React.ReactNode;
  hideCheckbox?: boolean;
  showSlNo?: boolean;
  minWidth?: string;
  className?: string;
  defaultPageSize?: number;
  pageSize?: number;
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(controlledPageSize || defaultPageSize);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc" | null>(null);

  useEffect(() => {
    if (controlledPageSize !== undefined) {
      setPageSize(controlledPageSize);
    }
  }, [controlledPageSize]);

  const listData = rows ?? data ?? [];
  const emptyContent = empty ?? emptyMessage ?? "No results";

  const sortedData = useMemo(() => {
    if (!sortKey || !sortOrder) return listData;
    const dir = sortOrder === "asc" ? 1 : -1;
    const getStockRank = (row: Record<string, unknown>) => {
      const qty = Number(row.stock ?? 0);
      const status = String(row.status ?? "");
      const reorder = Number(row.reorder ?? 0);
      if (qty <= 0 || status === "Out of Stock") return 0;
      if (status === "Low Stock" || (reorder > 0 && qty <= reorder)) return 1;
      return 2;
    };
    return [...listData].sort((a, b) => {
      const ra = a as Record<string, unknown>;
      const rb = b as Record<string, unknown>;
      if (sortKey === "stock") {
        const rankDiff = (getStockRank(ra) - getStockRank(rb)) * dir;
        if (rankDiff !== 0) return rankDiff;
      }
      const av = ra[sortKey];
      const bv = rb[sortKey];
      if (av === bv) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      const an = typeof av === "number" ? av : Number(av);
      const bn = typeof bv === "number" ? bv : Number(bv);
      if (Number.isFinite(an) && Number.isFinite(bn) && String(av).trim() !== "" && String(bv).trim() !== "") {
        return (an - bn) * dir;
      }
      return String(av).localeCompare(String(bv), undefined, { numeric: true }) * dir;
    });
  }, [listData, sortKey, sortOrder]);

  useEffect(() => {
    setCurrentPage(1);
  }, [listData.length]);

  const totalItems = sortedData.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedRows = sortedData.slice(startIndex, endIndex);

  const handleToggleSort = (key: string) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortOrder("asc");
    } else if (sortOrder === "asc") {
      setSortOrder("desc");
    } else {
      setSortKey(null);
      setSortOrder(null);
    }
    setCurrentPage(1);
  };

  const normalizedColumns = columns.map((c, idx) => ({
    key: c.key ?? c.id ?? c.accessorKey ?? `col-${idx}`,
    header: c.header,
    align: c.align,
    className: c.className,
    sortable: c.sortable,
    renderCell: (row: T) => {
      if (!c.cell) return null;
      const context = { row: { original: row }, ...row };
      return c.cell(context);
    },
  }));

  const hasActionColumn = normalizedColumns.some(
    (c) =>
      c.key === "action" ||
      c.key === "actions" ||
      c.key === "act" ||
      (typeof c.header === "string" && /^(action|actions)$/i.test(c.header.trim()))
  );
  const showFallbackAction = !hasActionColumn && Boolean(onView || onRowClick);

  return (
    <Card className={cn("overflow-hidden border-border/70 rounded-xl bg-card shadow-[var(--shadow-elegant)]", className)}>
      <div className="overflow-x-auto">
        <table className={cn("w-full text-sm", minWidth)}>
          <thead>
            <tr className="border-b bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground font-semibold whitespace-nowrap">
              {!hideCheckbox && (
                <th className="w-10 px-4 py-3 font-semibold">
                  <input type="checkbox" className="rounded border-border" />
                </th>
              )}
              {showSlNo && (
                <th className="w-12 px-4 py-3 font-medium text-center">
                  Sl. No.
                </th>
              )}
              {normalizedColumns.map((c) => (
                <th
                  key={c.key}
                  className={cn(
                    "px-4 py-3 font-semibold",
                    c.align === "right" && "text-right",
                    c.align === "center" && "text-center",
                    c.className,
                  )}
                >
                  {c.sortable && typeof c.header === "string" ? (
                    <TableSortHeader
                      label={c.header}
                      sortKey={c.key}
                      activeSortBy={sortKey}
                      activeSortOrder={sortOrder}
                      variant="amount"
                      align={c.align === "right" ? "right" : "left"}
                      ascLabel={c.key === "stock" ? "Out of Stock / Low First" : undefined}
                      descLabel={c.key === "stock" ? "In Stock / High First" : undefined}
                      onSort={(key, order) => {
                        setSortKey(key);
                        setSortOrder(order);
                        setCurrentPage(1);
                      }}
                    />
                  ) : c.sortable ? (
                    <button
                      type="button"
                      onClick={() => handleToggleSort(c.key)}
                      className="inline-flex items-center gap-1 cursor-pointer select-none hover:text-foreground transition-colors"
                    >
                      {typeof c.header === "function" ? c.header({ column: c }) : c.header}
                      {sortKey === c.key && sortOrder === "asc" ? (
                        <ArrowUp className="h-3 w-3 text-primary" />
                      ) : sortKey === c.key && sortOrder === "desc" ? (
                        <ArrowDown className="h-3 w-3 text-primary" />
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-50" />
                      )}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      {typeof c.header === "function" ? c.header({ column: c }) : c.header}
                    </span>
                  )}
                </th>
              ))}
              {showFallbackAction && (
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              )}
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={normalizedColumns.length + (hideCheckbox ? 0 : 1) + (showSlNo ? 1 : 0) + (showFallbackAction ? 1 : 0)} className="p-10 text-center text-muted-foreground italic text-xs">
                  {emptyContent}
                </td>
              </tr>
            ) : (
              paginatedRows.map((row, index) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row)}
                  className={cn(
                    "border-b last:border-0 align-top hover:bg-muted/30 transition-colors",
                    onRowClick && "cursor-pointer",
                  )}
                >
                  {!hideCheckbox && (
                    <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" className="rounded border-border" />
                    </td>
                  )}
                  {showSlNo && (
                    <td className="px-4 py-3 text-center font-mono text-xs text-muted-foreground">
                      {startIndex + index + 1}
                    </td>
                  )}
                  {normalizedColumns.map((c) => (
                    <td
                      key={c.key}
                      className={cn(
                        "px-4 py-4",
                        c.align === "right" && "text-right tabular-nums",
                        c.align === "center" && "text-center",
                        c.className,
                      )}
                    >
                      {c.renderCell(row)}
                    </td>
                  ))}
                  {showFallbackAction && (
                    <td className="px-4 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1 px-2.5 text-xs font-semibold cursor-pointer hover:bg-primary hover:text-primary-foreground"
                        onClick={() => (onView ? onView(row) : onRowClick ? onRowClick(row) : null)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PaginationBar
        currentPage={activePage}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[5, 10, 25, 50, 100]}
      />
    </Card>
  );
}

export interface PaginationBarProps {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  pageSizeOptions?: number[];
  disabled?: boolean;
  compact?: boolean;
  className?: string;
}

export function PaginationBar({
  currentPage,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 25, 50, 100],
  disabled = false,
  compact = false,
  className,
}: PaginationBarProps) {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const activePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (activePage - 1) * safePageSize;
  const endIndex = Math.min(startIndex + safePageSize, totalItems);
  const maxButtons = Math.min(compact ? 3 : 5, totalPages);
  let windowStart = Math.max(1, activePage - Math.floor(maxButtons / 2));
  if (windowStart + maxButtons - 1 > totalPages) {
    windowStart = Math.max(1, totalPages - maxButtons + 1);
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between border-t bg-muted/20 text-muted-foreground rounded-b-lg",
        compact
          ? "gap-2 px-3 py-2 text-[11px] mb-0"
          : "gap-4 px-4 py-3 mb-8 lg:mb-0 text-xs",
        className,
      )}
    >
      <div className="flex items-center gap-1.5">
        <span>Show</span>
        <Select
          value={String(safePageSize)}
          disabled={disabled}
          onValueChange={(val) => {
            onPageSizeChange(Number(val));
            onPageChange(1);
          }}
        >
          <SelectTrigger
            className={cn(
              "bg-background border-border",
              compact ? "h-6 w-[60px] text-[11px]" : "h-7 w-[70px]",
            )}
          >
            <SelectValue placeholder={String(safePageSize)} />
          </SelectTrigger>
          <SelectContent>
            {pageSizeOptions.map((opt) => (
              <SelectItem key={opt} value={String(opt)}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {!compact && <span>entries</span>}
      </div>

      <span className="tabular-nums">
        {compact ? (
          <>
            {totalItems === 0 ? 0 : (startIndex + 1).toLocaleString("en-IN")}–
            {endIndex.toLocaleString("en-IN")} of {totalItems.toLocaleString("en-IN")}
          </>
        ) : (
          <>
            Showing {totalItems === 0 ? 0 : (startIndex + 1).toLocaleString("en-IN")} to{" "}
            {endIndex.toLocaleString("en-IN")} of {totalItems.toLocaleString("en-IN")} entries
          </>
        )}
      </span>

      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(Math.max(1, activePage - 1))}
          disabled={disabled || activePage <= 1}
          className={cn("cursor-pointer", compact ? "h-7 px-1.5 text-[11px]" : "h-8 px-2")}
        >
          <ChevronLeft className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
          {!compact && "Prev"}
        </Button>

        {Array.from({ length: maxButtons }, (_, idx) => {
          const pageNum = windowStart + idx;
          return (
            <Button
              key={pageNum}
              type="button"
              variant={pageNum === activePage ? "default" : "ghost"}
              size="sm"
              disabled={disabled}
              onClick={() => onPageChange(pageNum)}
              className={cn(
                "p-0 cursor-pointer tabular-nums",
                compact ? "h-7 min-w-[1.75rem] px-1.5 text-[11px]" : "h-8 min-w-[2rem] px-2 text-xs",
                pageNum === activePage && "bg-primary text-primary-foreground font-bold",
              )}
            >
              {pageNum}
            </Button>
          );
        })}

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(Math.min(totalPages, activePage + 1))}
          disabled={disabled || activePage >= totalPages}
          className={cn("cursor-pointer", compact ? "h-7 px-1.5 text-[11px]" : "h-8 px-2")}
        >
          {!compact && "Next"}
          <ChevronRight className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
        </Button>
      </div>
    </div>
  );
}

export function AddDrawer({
  title,
  description,
  trigger,
  children,
  submitLabel = "Save",
  onSave,
  onCancel,
  open,
  onOpenChange,
}: {
  title: string;
  description?: string;
  trigger?: React.ReactNode;
  children: React.ReactNode;
  submitLabel?: string;
  onSave?: () => void;
  onCancel?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {trigger && <SheetTrigger asChild>{trigger}</SheetTrigger>}
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <div className="mt-6 space-y-4 px-4 pb-4">{children}</div>
        <div className="sticky bottom-0 mt-auto flex items-center justify-end gap-2 border-t bg-background p-4">
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          <Button onClick={onSave}>{submitLabel}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function Field({
  label,
  children,
  required,
  hint,
  className,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-foreground">
          {label} {required && <span className="text-destructive">*</span>}
        </label>
        {hint && <span className="text-[11px] text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-12 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-muted">
        <Icon className="h-6 w-6 text-muted-foreground" />
      </div>
      <h3 className="mt-3 font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function EntityCell({
  title,
  subtitle,
  children,
  avatarFallback,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  avatarFallback?: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      {avatarFallback && (
        <Avatar className="h-8 w-8 shrink-0">
          <AvatarFallback className="bg-primary/10 text-primary text-[11px] font-semibold">
            {avatarFallback}
          </AvatarFallback>
        </Avatar>
      )}
      <div className="min-w-0">
        <span className="font-semibold text-foreground block text-sm truncate">
          {title}
        </span>
        {subtitle && (
          <span className="text-xs text-primary/90 block font-medium mt-0.5 font-mono">
            {subtitle}
          </span>
        )}
        {children}
      </div>
    </div>
  );
}

export function IdCell({
  id,
  subtitle,
}: {
  id: React.ReactNode;
  subtitle?: React.ReactNode;
}) {
  return (
    <div>
      <span className="font-mono font-bold text-primary text-xs">{id}</span>
      {subtitle && <span className="text-[11px] text-muted-foreground block font-sans">{subtitle}</span>}
    </div>
  );
}

export function DateCell({ date }: { date: React.ReactNode }) {
  return <span className="text-muted-foreground font-medium text-xs">{date}</span>;
}

export function AmountCell({ amount }: { amount: React.ReactNode }) {
  return <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-xs">{amount}</span>;
}

export function ActionCell({
  onView,
  label = "View",
  icon: Icon = Eye,
  extra,
  actions,
}: {
  onView?: () => void;
  label?: string;
  icon?: LucideIcon;
  valueClassName?: string;
  extra?: React.ReactNode;
  actions?: Array<{ label: string; icon?: LucideIcon; onClick: () => void }>;
}) {
  return (
    <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      {actions ? (
        actions.map((action, i) => {
          const ActionIcon = action.icon || Eye;
          return (
            <Button
              key={i}
              variant="outline"
              size="sm"
              onClick={action.onClick}
              className="h-8 gap-1 px-2.5 text-xs font-semibold cursor-pointer hover:bg-primary hover:text-primary-foreground"
            >
              <ActionIcon className="h-3.5 w-3.5" />
              {action.label}
            </Button>
          );
        })
      ) : onView ? (
        <Button
          variant="outline"
          size="sm"
          onClick={onView}
          className="h-8 gap-1 px-2.5 text-xs font-semibold cursor-pointer hover:bg-primary hover:text-primary-foreground"
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </Button>
      ) : null}
      {extra}
    </div>
  );
}

