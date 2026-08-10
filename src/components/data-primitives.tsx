import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  Search,
  Filter,
  Download,
  Plus,
  MoreHorizontal,
  ArrowUpDown,
  type LucideIcon,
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
import { useState, useEffect } from "react";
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
    <Badge variant="outline" className={cn("font-medium", toneClass[tone])}>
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
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: LucideIcon;
  tone?: StatusTone;
}) {
  return (
    <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {label}
            </div>
            <div className="mt-1.5 truncate text-base font-bold tracking-tight">{value}</div>
            {hint && <div className="mt-0.5 text-xs text-muted-foreground truncate">{hint}</div>}
          </div>
          {Icon && (
            <div
              className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-md", toneClass[tone])}
            >
              <Icon className="h-4.5 w-4.5" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function FilterBar({
  placeholder = "Search…",
  extraFilters,
  primaryAction,
  onSearch,
}: {
  placeholder?: string;
  extraFilters?: React.ReactNode;
  primaryAction?: { label: string; onClick?: () => void; icon?: LucideIcon };
  onSearch?: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2 shadow-[var(--shadow-elegant)]">
      <div className="relative min-w-[220px] flex-1">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder={placeholder}
          onChange={(e) => onSearch?.(e.target.value)}
          className="h-9 pl-8 bg-background border-transparent"
        />
      </div>
      {extraFilters}
      <Button variant="outline" size="sm" className="ml-auto">
        <Filter className="h-4 w-4" />
        Filters
      </Button>
      <Button variant="outline" size="sm">
        <Download className="h-4 w-4" />
        Export
      </Button>
      {primaryAction && (
        <Button size="sm" onClick={primaryAction.onClick}>
          {primaryAction.icon ? (
            <primaryAction.icon className="h-4 w-4" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {primaryAction.label}
        </Button>
      )}
    </div>
  );
}

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
  sortable?: boolean;
};

export function DataTable<T extends { id: string | number }>({
  columns,
  rows,
  onRowClick,
  onView,
  onEdit,
  onDuplicate,
  onDelete,
  empty,
  hideCheckbox = false,
  showSlNo = false,
  minWidth = "md:min-w-full min-w-[800px]",
}: {
  columns: Column<T>[];
  rows: T[];
  onRowClick?: (row: T) => void;
  onView?: (row: T) => void;
  onEdit?: (row: T) => void;
  onDuplicate?: (row: T) => void;
  onDelete?: (row: T) => void;
  empty?: React.ReactNode;
  hideCheckbox?: boolean;
  showSlNo?: boolean;
  minWidth?: string;
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setCurrentPage(1);
  }, [rows.length]);

  const totalItems = rows.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedRows = rows.slice(startIndex, endIndex);

  return (
    <Card className="overflow-hidden border-border/70 shadow-[var(--shadow-elegant)]">
      <div className="overflow-x-auto">
        <table className={cn("w-full text-sm", minWidth)}>
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              {!hideCheckbox && (
                <th className="w-10 px-3 py-2.5">
                  <input type="checkbox" className="rounded border-border" />
                </th>
              )}
              {showSlNo && (
                <th className="w-12 px-3 py-2.5 font-semibold text-center">
                  Sl. No.
                </th>
              )}
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={cn(
                    "px-3 py-2.5 font-medium",
                    c.align === "right" && "text-right",
                    c.align === "center" && "text-center",
                    c.className,
                  )}
                >
                  <span className="inline-flex items-center gap-1">
                    {c.header}
                    {c.sortable && <ArrowUpDown className="h-3 w-3 opacity-50" />}
                  </span>
                </th>
              ))}
              <th className="w-10 px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (hideCheckbox ? 1 : 2) + (showSlNo ? 1 : 0)} className="p-10 text-center text-muted-foreground">
                  {empty ?? "No results"}
                </td>
              </tr>
            ) : (
              paginatedRows.map((row, index) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row)}
                  className={cn(
                    "border-b last:border-0 transition-colors",
                    onRowClick && "cursor-pointer hover:bg-muted/40",
                  )}
                >
                  {!hideCheckbox && (
                    <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" className="rounded border-border" />
                    </td>
                  )}
                  {showSlNo && (
                    <td className="px-3 py-3 text-center font-mono text-xs text-muted-foreground">
                      {startIndex + index + 1}
                    </td>
                  )}
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={cn(
                        "px-3 py-3",
                        c.align === "right" && "text-right tabular-nums",
                        c.align === "center" && "text-center",
                        c.className,
                      )}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                  <td className="px-3 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label="Row actions"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {onView && (
                          <DropdownMenuItem onClick={() => onView(row)}>View</DropdownMenuItem>
                        )}
                        {onEdit && (
                          <DropdownMenuItem onClick={() => onEdit(row)}>Edit</DropdownMenuItem>
                        )}
                        {onDuplicate && (
                          <DropdownMenuItem onClick={() => onDuplicate(row)}>Duplicate</DropdownMenuItem>
                        )}
                        {onDelete && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-destructive" onClick={() => onDelete(row)}>Delete</DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span>Show</span>
          <Select
            value={String(pageSize)}
            onValueChange={(val) => {
              setPageSize(Number(val));
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="h-7 w-[70px] bg-background">
              <SelectValue placeholder={String(pageSize)} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5</SelectItem>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
          <span>entries</span>
        </div>

        <span>
          Showing {totalItems === 0 ? 0 : startIndex + 1} to {endIndex} of {totalItems} entries
        </span>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={activePage === 1}
            className="h-8 px-2"
          >
            Prev
          </Button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Button
              key={p}
              variant={p === activePage ? "default" : "ghost"}
              size="sm"
              onClick={() => setCurrentPage(p)}
              className={cn(
                "h-8 w-8 p-0",
                p === activePage && "bg-primary text-primary-foreground",
              )}
            >
              {p}
            </Button>
          ))}

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={activePage === totalPages}
            className="h-8 px-2"
          >
            Next
          </Button>
        </div>
      </div>
    </Card>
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
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-foreground">
        {label} {required && <span className="text-destructive">*</span>}
      </label>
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
