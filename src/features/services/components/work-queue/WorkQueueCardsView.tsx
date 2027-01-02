import {
  AlertTriangle,
  Clock,
  MapPin,
  Phone,
  User,
  Wrench,
} from "lucide-react";
import { PaginationBar, StatusBadge, type StatusTone } from "@/components/data-primitives";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDisplayDate } from "@/lib/date-utils";
import type { WorkQueueItemDto } from "@/types/service-work-queue.types";

interface WorkQueueCardsViewProps {
  items: WorkQueueItemDto[];
  total?: number;
  page?: number;
  limit?: number;
  loading?: boolean;
  onPageChange?: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  onOpenSr: (item: WorkQueueItemDto) => void;
  onAssign: (ids: string[], mode: "assign" | "reassign") => void;
}

function priorityTone(p: string): StatusTone {
  switch (p) {
    case "Critical":
      return "destructive";
    case "High":
      return "warning";
    case "Medium":
      return "info";
    default:
      return "info";
  }
}

function statusBadgeInfo(item: WorkQueueItemDto): { label: string; tone: StatusTone } {
  if (item.workStatus === "unassigned") return { label: "Unassigned", tone: "warning" };
  if (item.workStatus === "in_progress") {
    return { label: "In Progress", tone: "success" };
  }
  if (item.workStatus === "assigned") {
    return { label: "Assigned", tone: "info" };
  }
  if (item.workStatus === "work_completed") {
    if (item.paymentStatus === "awaiting_approval") return { label: "Verify Work", tone: "info" };
    if (item.paymentStatus === "direct_office") return { label: "Direct Office", tone: "info" };
    if (item.paymentStatus === "with_technician") return { label: "With Technician", tone: "warning" };
    if (item.paymentStatus === "customer_unpaid") return { label: "Customer Due", tone: "destructive" };
    if (item.approvalStatus === "pending") return { label: "Pending Approval", tone: "info" };
    return { label: "Work Complete", tone: "success" };
  }
  return { label: "Cancelled", tone: "destructive" };
}

export function WorkQueueCardsView({
  items,
  total = 0,
  page = 1,
  limit = 25,
  loading = false,
  onPageChange,
  onLimitChange,
  onOpenSr,
  onAssign,
}: WorkQueueCardsViewProps) {
  if (items.length === 0) {
    return (
      <Card className="border-border/70">
        <CardContent className="py-14 text-center text-sm text-muted-foreground">
          No service calls match the selected tab and filters.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
      {items.map((s) => {
        const st = statusBadgeInfo(s);
        return (
          <Card
            key={s.id}
            onClick={() => onOpenSr(s)}
            className="group cursor-pointer border-border/70 bg-card shadow-[var(--shadow-elegant)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-glow)]"
          >
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-primary">
                      {s.srNumber}
                    </span>
                    <StatusBadge tone={priorityTone(s.priority)}>{s.priority}</StatusBadge>
                    {s.overdue && s.overdueLabel && (
                      <Badge variant="destructive" className="gap-1 text-[10px]">
                        <AlertTriangle className="h-2.5 w-2.5" />
                        {s.overdueLabel}
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="mt-1 truncate text-base font-bold text-foreground">
                    {s.customerName}
                  </CardTitle>
                </div>
                <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
              </div>
            </CardHeader>

            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-foreground/90">
                <Wrench className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="truncate">
                  {s.equipment || s.serviceCategory}
                  {s.productCategoryName ? ` · ${s.productCategoryName}` : ""}
                  <span className="ml-1 text-xs text-muted-foreground">({s.warrantyType})</span>
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="truncate text-muted-foreground">
                  {s.serviceLocation || s.city || "Main Location"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="text-muted-foreground">
                  {formatDisplayDate(s.scheduledDate)} · {s.scheduledSlot}
                </span>
              </div>

              <div
                className="mt-2 flex items-center justify-between border-t pt-2.5"
                onClick={(e) => e.stopPropagation()}
              >
                {s.technicianName ? (
                  <div
                    className="flex min-w-0 cursor-pointer items-center gap-2 transition-colors hover:text-primary"
                    onClick={() => onAssign([s.id], "reassign")}
                    title="Click to reassign technician"
                  >
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="bg-primary/10 text-[10px] font-bold text-primary">
                        {s.technicianName
                          .split(" ")
                          .map((w) => w[0])
                          .slice(0, 2)
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <span className="truncate text-xs font-semibold">{s.technicianName}</span>
                  </div>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onAssign([s.id], "assign")}
                    className="h-7 cursor-pointer border-amber-300 bg-amber-50 text-xs text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
                  >
                    <User className="mr-1 h-3 w-3" />
                    Assign Tech
                  </Button>
                )}

                <div className="flex items-center gap-1">
                  {s.customerPhone && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      asChild
                      className="h-7 w-7 cursor-pointer"
                      title={`Call ${s.customerPhone}`}
                    >
                      <a href={`tel:${s.customerPhone}`}>
                        <Phone className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="h-7 cursor-pointer text-xs font-semibold"
                    onClick={() => onOpenSr(s)}
                  >
                    Open SR
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
    {total > 0 && onPageChange && onLimitChange && (
      <Card className="overflow-hidden border-border/70">
        <PaginationBar
          currentPage={page}
          pageSize={limit}
          totalItems={total}
          disabled={loading}
          pageSizeOptions={[10, 25, 50, 100]}
          onPageChange={onPageChange}
          onPageSizeChange={onLimitChange}
          className="border-t-0 mb-0"
        />
      </Card>
    )}
    </div>
  );
}
