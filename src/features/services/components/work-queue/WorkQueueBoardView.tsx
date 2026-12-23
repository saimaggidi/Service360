import { useState } from "react";
import { AlertTriangle, Clock } from "lucide-react";
import { StatusBadge } from "@/components/data-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDisplayDate } from "@/lib/date-utils";
import type { StaffOption } from "@/types/staff.types";
import type { WorkQueueItemDto } from "@/types/service-work-queue.types";

type BoardColumnKey = "pending_list" | "assigned" | "pending_payment" | "work_complete";

interface WorkQueueBoardViewProps {
  items: WorkQueueItemDto[];
  fieldAgents: StaffOption[];
  onOpenSr: (item: WorkQueueItemDto) => void;
  onTransition: (
    item: WorkQueueItemDto,
    targetColumn: BoardColumnKey,
    technicianId?: string,
  ) => Promise<void>;
}

const COLUMNS: Array<{ key: BoardColumnKey; title: string; accent: string }> = [
  { key: "pending_list", title: "Pending List", accent: "border-t-destructive" },
  { key: "assigned", title: "Assigned", accent: "border-t-info" },
  { key: "pending_payment", title: "Pending Payment", accent: "border-t-amber-500" },
  { key: "work_complete", title: "Work Complete", accent: "border-t-success" },
];

function getItemBoardColumn(item: WorkQueueItemDto): BoardColumnKey | null {
  if (
    item.workStatus === "unassigned" ||
    (item.overdue && (item.workStatus === "assigned" || item.workStatus === "in_progress"))
  ) {
    return "pending_list";
  }
  if (item.workStatus === "assigned" || item.workStatus === "in_progress") return "assigned";
  if (item.workStatus === "work_completed") {
    if (
      item.approvalStatus !== "approved" &&
      (item.paymentStatus === "with_technician" || item.paymentStatus === "customer_unpaid")
    ) {
      return "pending_payment";
    }
    return "work_complete";
  }
  return null;
}

export function WorkQueueBoardView({
  items,
  fieldAgents,
  onOpenSr,
  onTransition,
}: WorkQueueBoardViewProps) {
  const [dragItem, setDragItem] = useState<WorkQueueItemDto | null>(null);
  const [pendingMove, setPendingMove] = useState<{
    item: WorkQueueItemDto;
    targetCol: BoardColumnKey;
  } | null>(null);
  const [techId, setTechId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleDrop = (targetCol: BoardColumnKey) => {
    if (!dragItem) return;
    const currentCol = getItemBoardColumn(dragItem);
    if (currentCol === targetCol) {
      setDragItem(null);
      return;
    }
    setTechId(dragItem.technicianId ?? "");
    setPendingMove({ item: dragItem, targetCol });
    setDragItem(null);
  };

  const confirmMove = async () => {
    if (!pendingMove) return;
    setSubmitting(true);
    try {
      await onTransition(pendingMove.item, pendingMove.targetCol, techId || undefined);
      setPendingMove(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const colItems = items.filter((i) => getItemBoardColumn(i) === col.key);
          return (
            <div
              key={col.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(col.key)}
              className={`flex min-h-[420px] flex-col rounded-xl border border-t-4 bg-muted/20 p-3 ${col.accent}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide">{col.title}</span>
                <Badge variant="secondary" className="text-xs font-bold">
                  {colItems.length}
                </Badge>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto">
                {colItems.length === 0 ? (
                  <div className="rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
                    Drop a card here
                  </div>
                ) : (
                  colItems.map((item) => (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={() => setDragItem(item)}
                      onClick={() => onOpenSr(item)}
                      className="cursor-grab rounded-lg border bg-card p-3 shadow-xs transition-shadow hover:shadow-md active:cursor-grabbing"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-primary">
                          {item.srNumber}
                        </span>
                        <StatusBadge
                          tone={
                            item.priority === "Critical"
                              ? "destructive"
                              : item.priority === "High"
                                ? "warning"
                                : "info"
                          }
                        >
                          {item.priority}
                        </StatusBadge>
                      </div>
                      <div className="mt-1.5 truncate text-sm font-semibold">
                        {item.customerName}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>
                          {formatDisplayDate(item.scheduledDate)} · {item.scheduledSlot}
                        </span>
                      </div>
                      {item.overdue && item.overdueLabel && (
                        <Badge variant="destructive" className="mt-2 gap-1 text-[10px]">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          {item.overdueLabel}
                        </Badge>
                      )}
                      {item.technicianName && (
                        <div className="mt-2 text-[11px] font-medium text-muted-foreground">
                          Tech: {item.technicianName}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={Boolean(pendingMove)} onOpenChange={(o) => !o && setPendingMove(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Status Change</DialogTitle>
            <DialogDescription>
              Move <strong>{pendingMove?.item.srNumber}</strong> ({pendingMove?.item.customerName})
              to{" "}
              <strong>
                {COLUMNS.find((c) => c.key === pendingMove?.targetCol)?.title}
              </strong>
              ?
            </DialogDescription>
          </DialogHeader>

          {pendingMove?.targetCol === "assigned" && !pendingMove.item.technicianId && (
            <div className="space-y-1.5 py-2">
              <label className="text-xs font-semibold">Assign Technician</label>
              <Select value={techId} onValueChange={setTechId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select technician" />
                </SelectTrigger>
                <SelectContent>
                  {fieldAgents.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingMove(null)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void confirmMove()}
              disabled={
                submitting ||
                (pendingMove?.targetCol === "assigned" &&
                  !pendingMove.item.technicianId &&
                  !techId)
              }
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

