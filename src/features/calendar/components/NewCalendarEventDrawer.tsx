import { useEffect, useMemo, useRef, useState } from "react";
import { StatusBadge } from "@/components/data-primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  resolveEditingCategoryLabel,
  resolveEditingTechId,
} from "@/features/calendar/utils/calendar-grid-utils";
import {
  getMasterOptionId,
  getMasterOptionLabel,
} from "@/features/calendar/utils/calendar-option-utils";
import { mastersService } from "@/features/masters/services/masters.service";
import { staffService } from "@/features/staff/services/staff.service";
import type { MasterOptionItem } from "@/types/masters.types";
import type { CalendarEvent } from "@/types/calendar.types";
import type { StaffOption } from "@/types/staff.types";
import {
  CalendarDays,
  Clock,
  FileText,
  Loader2,
  Tag,
  Users,
} from "lucide-react";
import { toast } from "sonner";

const HOURS = Array.from({ length: 12 }, (_, i) => i + 8);
const DURATION_OPTIONS = [1, 2, 3, 4, 6] as const;

export interface NewCalendarEventInput {
  title: string;
  dateStr: string;
  start: number;
  dur: number;
  category: string;
  categoryId?: string;
  tech: string;
  techId?: string;
  remarks: string;
}

export interface NewCalendarEventDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories?: MasterOptionItem[];
  technicians?: StaffOption[];
  loadingOptions?: boolean;
  editingEvent?: CalendarEvent | null;
  onCreate: (input: NewCalendarEventInput) => Promise<void> | void;
  onUpdate?: (
    sourceId: string,
    input: NewCalendarEventInput,
  ) => Promise<void> | void;
}

export function NewCalendarEventDrawer({
  open,
  onOpenChange,
  categories: externalCategories,
  technicians: externalTechnicians,
  loadingOptions: externalLoading,
  editingEvent,
  onCreate,
  onUpdate,
}: NewCalendarEventDrawerProps) {
  const [internalCategories, setInternalCategories] = useState<
    MasterOptionItem[]
  >([]);
  const [internalTechnicians, setInternalTechnicians] = useState<StaffOption[]>(
    [],
  );
  const [internalLoading, setInternalLoading] = useState(false);

  const [title, setTitle] = useState("");
  const [dateStr, setDateStr] = useState("");
  const [startHour, setStartHour] = useState("");
  const [duration, setDuration] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedTechId, setSelectedTechId] = useState("");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasExternalCategories = externalCategories !== undefined;
  const hasExternalTechnicians = externalTechnicians !== undefined;

  useEffect(() => {
    if (!open || (hasExternalCategories && hasExternalTechnicians)) return;
    if (internalCategories.length > 0 && internalTechnicians.length > 0) return;
    let cancelled = false;
    setInternalLoading(true);

    Promise.all([
      hasExternalCategories
        ? Promise.resolve(externalCategories)
        : mastersService.getOptions("service-types").catch(() => []),
      hasExternalTechnicians
        ? Promise.resolve(externalTechnicians)
        : staffService.getFieldAgents().catch(() => []),
    ])
      .then(([cats, techs]) => {
        if (cancelled) return;
        if (!hasExternalCategories) setInternalCategories(cats);
        if (!hasExternalTechnicians) setInternalTechnicians(techs);
      })
      .finally(() => {
        if (!cancelled) setInternalLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    open,
    hasExternalCategories,
    hasExternalTechnicians,
    externalCategories,
    externalTechnicians,
    internalCategories.length,
    internalTechnicians.length,
  ]);

  const categories = useMemo(
    () =>
      (hasExternalCategories ? externalCategories : internalCategories).filter(
        (c) => Boolean(getMasterOptionLabel(c)),
      ),
    [hasExternalCategories, externalCategories, internalCategories],
  );

  const technicians = useMemo(
    () =>
      (hasExternalTechnicians
        ? externalTechnicians
        : internalTechnicians
      ).filter((t) => Boolean(t.name?.trim())),
    [hasExternalTechnicians, externalTechnicians, internalTechnicians],
  );

  const isLoading = Boolean(externalLoading) || internalLoading;

  const effectiveCategory = selectedCategory;
  const matchedCategory = categories.find(
    (c) => getMasterOptionLabel(c) === effectiveCategory,
  );

  const effectiveTechId = selectedTechId;
  const matchedTech = technicians.find((t) => t.id === effectiveTechId);

  const resetForm = () => {
    setTitle("");
    setDateStr("");
    setStartHour("");
    setDuration("");
    setSelectedCategory("");
    setSelectedTechId("");
    setRemarks("");
  };

  const initializedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open) {
      initializedKeyRef.current = null;
      return;
    }

    const sessionKey = `${open}:${editingEvent?.sourceId ?? "new"}`;
    if (initializedKeyRef.current !== sessionKey) {
      initializedKeyRef.current = sessionKey;
      if (editingEvent) {
        setTitle(editingEvent.title);
        setDateStr(editingEvent.dateStr);
        setStartHour(String(editingEvent.start));
        setDuration(String(editingEvent.dur));
        setSelectedCategory(
          resolveEditingCategoryLabel(editingEvent, categories),
        );
        setSelectedTechId(resolveEditingTechId(editingEvent, technicians));
        setRemarks(editingEvent.remarks || "");
      } else {
        setTitle("");
        setDateStr("");
        setStartHour("");
        setDuration("");
        setSelectedCategory("");
        setSelectedTechId("");
        setRemarks("");
      }
      return;
    }

    if (editingEvent) {
      if (categories.length > 0 && editingEvent.categoryId) {
        const resolvedCat = resolveEditingCategoryLabel(
          editingEvent,
          categories,
        );
        if (resolvedCat !== selectedCategory) {
          setSelectedCategory((prev) =>
            prev === editingEvent.type ? resolvedCat : prev,
          );
        }
      }
      if (technicians.length > 0 && !selectedTechId) {
        const resolvedTech = resolveEditingTechId(editingEvent, technicians);
        if (resolvedTech) setSelectedTechId(resolvedTech);
      }
    }
  }, [
    open,
    editingEvent,
    categories,
    technicians,
    selectedCategory,
    selectedTechId,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      toast.error("Please enter an event title.");
      return;
    }
    if (!effectiveCategory) {
      toast.error("Please select a category.");
      return;
    }
    if (!matchedTech) {
      toast.error("Please assign a technician.");
      return;
    }
    if (!dateStr) {
      toast.error("Please select an event date.");
      return;
    }
    if (!startHour) {
      toast.error("Please select a start hour.");
      return;
    }
    if (!duration) {
      toast.error("Please select a duration.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: NewCalendarEventInput = {
        title: trimmedTitle,
        dateStr,
        start: Number(startHour),
        dur: Number(duration),
        category: effectiveCategory,
        categoryId: matchedCategory
          ? getMasterOptionId(matchedCategory)
          : (editingEvent?.categoryId ?? undefined),
        tech: matchedTech.name,
        techId: matchedTech.id,
        remarks: remarks.trim(),
      };

      if (editingEvent && onUpdate) {
        await onUpdate(editingEvent.sourceId, payload);
      } else {
        await onCreate(payload);
      }

      resetForm();
      onOpenChange(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to schedule event";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen);
        if (!nextOpen) resetForm();
      }}
    >
      <SheetContent
        hideCloseButton
        className="flex w-full flex-col overflow-hidden p-0 sm:max-w-2xl h-full bg-background border-l shadow-2xl"
      >
        {/* Sticky Header matching LeadFormDrawer */}
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur shrink-0 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {editingEvent ? "Edit · Calendar Event" : "New · Calendar Event"}
              </span>
              {effectiveCategory && (
                <StatusBadge tone="info">{effectiveCategory}</StatusBadge>
              )}
            </div>
            <h2 className="mt-1 text-lg font-bold text-foreground">
              {editingEvent ? "Edit Calendar Event" : "Schedule Calendar Event"}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="cursor-pointer h-8 text-xs font-medium"
            >
              Cancel
            </Button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 bg-muted/15">
            {/* Section 1: Event & Assignment */}
            <Card className="border-border/70 shadow-xs">
              <CardHeader className="border-b bg-muted/20 px-4 py-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <Tag className="h-4 w-4 text-primary" />
                  1. Event &amp; Assignment
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cal-evt-title">
                    Event Title <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="cal-evt-title"
                    placeholder="e.g. RO Filter Installation — Acme Corp"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Category from /api/masters/service-types/options */}
                  <div className="space-y-1.5">
                    <Label htmlFor="cal-evt-category">
                      Category <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={effectiveCategory}
                      onValueChange={setSelectedCategory}
                      disabled={isLoading || categories.length === 0}
                    >
                      <SelectTrigger id="cal-evt-category">
                        <div className="flex items-center gap-2 truncate">
                          {isLoading && (
                            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" />
                          )}
                          <SelectValue
                            placeholder={
                              isLoading
                                ? "Loading categories..."
                                : categories.length === 0
                                  ? "No categories configured"
                                  : "Select category..."
                            }
                          />
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => {
                          const label = getMasterOptionLabel(cat);
                          const id = getMasterOptionId(cat);
                          return (
                            <SelectItem key={id} value={label}>
                              {label}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    {!isLoading && categories.length === 0 && (
                      <p className="text-[11px] text-amber-600 dark:text-amber-400">
                        Add at least one entry in Masters → Service Types to
                        enable scheduling.
                      </p>
                    )}
                  </div>

                  {/* Assigned Technician from /api/staff/options?staffType=Field%20Agent */}
                  <div className="space-y-1.5">
                    <Label htmlFor="cal-evt-tech">
                      Assigned Technician{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={effectiveTechId}
                      onValueChange={setSelectedTechId}
                      disabled={isLoading || technicians.length === 0}
                    >
                      <SelectTrigger id="cal-evt-tech">
                        <div className="flex items-center gap-2 truncate">
                          {isLoading ? (
                            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" />
                          ) : (
                            <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          )}
                          <SelectValue
                            placeholder={
                              isLoading
                                ? "Loading technicians..."
                                : technicians.length === 0
                                  ? "No field agents found"
                                  : "Select technician..."
                            }
                          />
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        {technicians.map((tech) => (
                          <SelectItem key={tech.id} value={tech.id}>
                            <div className="flex items-center gap-2">
                              <span>{tech.name}</span>
                              {tech.code && (
                                <span className="font-mono text-[11px] text-muted-foreground">
                                  ({tech.code})
                                </span>
                              )}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Section 2: Date & Time Slot */}
            <Card className="border-border/70 shadow-xs">
              <CardHeader className="border-b bg-muted/20 px-4 py-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <Clock className="h-4 w-4 text-primary" />
                  2. Date &amp; Time Slot
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cal-evt-date">
                    Event Date <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="cal-evt-date"
                    type="date"
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="cal-evt-start">
                      Start Hour <span className="text-destructive">*</span>
                    </Label>
                    <Select value={startHour} onValueChange={setStartHour}>
                      <SelectTrigger id="cal-evt-start">
                        <SelectValue placeholder="Select start hour..." />
                      </SelectTrigger>
                      <SelectContent>
                        {HOURS.map((h) => (
                          <SelectItem key={h} value={String(h)}>
                            {h > 12
                              ? `${h - 12}:00 PM`
                              : h === 12
                                ? "12:00 PM"
                                : `${h}:00 AM`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="cal-evt-dur">
                      Duration (Hours){" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Select value={duration} onValueChange={setDuration}>
                      <SelectTrigger id="cal-evt-dur">
                        <SelectValue placeholder="Select duration..." />
                      </SelectTrigger>
                      <SelectContent>
                        {DURATION_OPTIONS.map((d) => (
                          <SelectItem key={d} value={String(d)}>
                            {d === 1 ? "1 Hour" : `${d} Hours`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Section 3: Special Remarks / Instructions */}
            <Card className="border-border/70 shadow-xs">
              <CardHeader className="border-b bg-muted/20 px-4 py-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <FileText className="h-4 w-4 text-primary" />
                  3. Special Remarks / Instructions
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <Textarea
                  id="cal-evt-remarks"
                  placeholder="Enter client instructions, specific gate entries, or dispatch remarks..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={3}
                  className="resize-none"
                />
              </CardContent>
            </Card>
          </div>

          {/* Sticky Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/20 px-6 py-4">
            <div className="text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
                {effectiveCategory || "No category"}
              </span>
              {" • "}
              <span>{dateStr || "Date pending"}</span>
              {" • "}
              <span>{matchedTech?.name || "Unassigned"}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  isSubmitting ||
                  isLoading ||
                  categories.length === 0 ||
                  technicians.length === 0
                }
                className="cursor-pointer gap-1.5 font-semibold"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CalendarDays className="h-4 w-4" />
                )}
                {isSubmitting
                  ? editingEvent
                    ? "Saving..."
                    : "Scheduling..."
                  : editingEvent
                    ? "Save Changes"
                    : "Schedule Event"}
              </Button>
            </div>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
