import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { StaffOption } from "@/types/staff.types";

const TIME_SLOTS = [
  "Morning (09:00 - 12:00)",
  "Afternoon (12:00 - 16:00)",
  "Evening (16:00 - 19:00)",
];

interface AssignModalProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  count: number;
  mode: "assign" | "reassign";
  fieldAgents: StaffOption[];
  initialScheduledDate?: string;
  initialTimeSlot?: string;
  onSubmit: (
    technicianId: string,
    notes: string,
    scheduledDate: string,
    timeSlot: string,
  ) => Promise<void>;
}

export function WorkQueueAssignModal({
  open,
  onOpenChange,
  count,
  mode,
  fieldAgents,
  initialScheduledDate,
  initialTimeSlot,
  onSubmit,
}: AssignModalProps) {
  const todayIst = new Date(Date.now() + 19800 * 1000).toISOString().slice(0, 10);
  const normalizedInitialDate =
    initialScheduledDate && /^\d{4}-\d{2}-\d{2}/.test(initialScheduledDate)
      ? initialScheduledDate.slice(0, 10)
      : todayIst;
  const [techId, setTechId] = useState("");
  const [date, setDate] = useState(() => normalizedInitialDate);
  const [slot, setSlot] = useState(() => initialTimeSlot || TIME_SLOTS[0]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTechId("");
    setDate(normalizedInitialDate);
    setSlot(
      initialTimeSlot && TIME_SLOTS.includes(initialTimeSlot)
        ? initialTimeSlot
        : TIME_SLOTS[0],
    );
    setNotes("");
  }, [open, normalizedInitialDate, initialTimeSlot]);

  const handleConfirm = async () => {
    if (!techId || !date || !slot) return;
    setSaving(true);
    try {
      await onSubmit(techId, notes, date, slot);
      setTechId("");
      setNotes("");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === "reassign" ? "Reassign Technician" : "Assign Technician"}
          </DialogTitle>
          <DialogDescription>
            Allocate a field technician and schedule time for {count} selected service call(s).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Technician *</Label>
            <Select value={techId} onValueChange={setTechId}>
              <SelectTrigger>
                <SelectValue placeholder="Select field agent" />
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Scheduled Date *</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Time Slot *</Label>
              <Select value={slot} onValueChange={setSlot}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIME_SLOTS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Notes (optional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Assignment instructions…"
              rows={2}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!techId || !date || !slot || saving}
            onClick={() => void handleConfirm()}
          >
            {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface RescheduleModalProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  count: number;
  fieldAgents: StaffOption[];
  initialTechnicianId?: string;
  initialTechnicianName?: string;
  initialScheduledDate?: string;
  initialTimeSlot?: string;
  onSubmit: (
    scheduledDate: string,
    timeSlot: string,
    notes: string,
    technicianId?: string,
  ) => Promise<void>;
}

export function WorkQueueRescheduleModal({
  open,
  onOpenChange,
  count,
  fieldAgents,
  initialTechnicianId,
  initialTechnicianName,
  initialScheduledDate,
  initialTimeSlot,
  onSubmit,
}: RescheduleModalProps) {
  const todayIst = new Date(Date.now() + 19800 * 1000).toISOString().slice(0, 10);
  const normalizedInitialDate =
    initialScheduledDate && /^\d{4}-\d{2}-\d{2}/.test(initialScheduledDate)
      ? initialScheduledDate.slice(0, 10)
      : todayIst;
  const [techId, setTechId] = useState(initialTechnicianId ?? "");
  const [date, setDate] = useState(() => normalizedInitialDate);
  const [slot, setSlot] = useState(() => initialTimeSlot || TIME_SLOTS[0]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTechId(initialTechnicianId ?? "");
    setDate(normalizedInitialDate);
    setSlot(
      initialTimeSlot && TIME_SLOTS.includes(initialTimeSlot)
        ? initialTimeSlot
        : TIME_SLOTS[0],
    );
    setNotes("");
  }, [open, initialTechnicianId, normalizedInitialDate, initialTimeSlot]);

  const handleConfirm = async () => {
    if (!date || !slot) return;
    setSaving(true);
    try {
      await onSubmit(date, slot, notes, techId || undefined);
      setNotes("");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reschedule Service Calls</DialogTitle>
          <DialogDescription>
            Update technician, scheduled date, and time slot for {count} selected call(s).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Technician</Label>
            <Select value={techId} onValueChange={setTechId}>
              <SelectTrigger>
                <SelectValue placeholder={initialTechnicianName || "Select field agent"} />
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
          <div className="space-y-1">
            <Label className="text-xs font-semibold">New Scheduled Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Time Slot</Label>
            <Select value={slot} onValueChange={setSlot}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIME_SLOTS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Reason (optional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Customer requested reschedule…"
              rows={2}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" disabled={!date || saving} onClick={() => void handleConfirm()}>
            {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            Reschedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

