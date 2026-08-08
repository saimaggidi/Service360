import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { toast } from "sonner";
import { useState, useMemo, useEffect } from "react";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Plus, CalendarDays, Users } from "lucide-react";

export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { title: "Calendar — Service360" },
      {
        name: "description",
        content: "Google Calendar-style unified schedule for services, meetings and AMC visits.",
      },
      { property: "og:title", content: "Calendar — Service360" },
      { property: "og:description", content: "Multi-user technician scheduling." },
    ],
  }),
  component: CalendarPage,
});

const hours = Array.from({ length: 12 }, (_, i) => i + 8);

const initialEvents = [
  { id: "EVT-1", dateStr: "2026-07-21", start: 9, dur: 2, title: "AMC — Acme Mfg", tone: "info", tech: "Rahul S.", type: "AMC Visits", status: "Scheduled", remarks: "Check HVAC filter and VRF pressure." },
  { id: "EVT-2", dateStr: "2026-07-21", start: 14, dur: 1, title: "Install — Green Valley", tone: "primary", tech: "Priya N.", type: "Installations", status: "Scheduled", remarks: "Water purifier filter swap." },
  { id: "EVT-3", dateStr: "2026-07-22", start: 10, dur: 3, title: "Complaint — Sunrise Hosp", tone: "destructive", tech: "Ahmed K.", type: "Complaints", status: "In Progress", remarks: "Complaints of medical cooling unit compressor noise." },
  { id: "EVT-4", dateStr: "2026-07-23", start: 11, dur: 2, title: "Warranty — Blue Star", tone: "success", tech: "Sneha I.", type: "Warranty", status: "Completed", remarks: "Inverter board replaced under warranty." },
  { id: "EVT-5", dateStr: "2026-07-24", start: 9, dur: 4, title: "Solar Installation", tone: "warning", tech: "Vikram R.", type: "Meetings", status: "Scheduled", remarks: "Customer site layout meeting." },
  { id: "EVT-6", dateStr: "2026-07-25", start: 13, dur: 2, title: "CCTV Setup", tone: "primary", tech: "Rahul S.", type: "Installations", status: "Scheduled", remarks: "Install 4 HD bullet cameras." },
  { id: "EVT-7", dateStr: "2026-07-26", start: 10, dur: 3, title: "AMC Visit Batch", tone: "info", tech: "Priya N.", type: "AMC Visits", status: "Scheduled", remarks: "Scheduled quarterly visits." },
  { id: "EVT-8", dateStr: "2026-07-27", start: 12, dur: 1, title: "Emergency Repair", tone: "destructive", tech: "Ahmed K.", type: "Complaints", status: "Cancelled", remarks: "Cancelled by client." },
];

const toneMap: Record<string, string> = {
  info: "bg-info/15 text-info border-l-info",
  primary: "bg-primary/10 text-primary border-l-primary",
  destructive: "bg-destructive/15 text-destructive border-l-destructive",
  success: "bg-success/15 text-success border-l-success",
  warning: "bg-warning/25 text-warning-foreground border-l-warning",
};

const categoryTones: Record<string, string> = {
  "AMC Visits": "info",
  "Installations": "primary",
  "Complaints": "destructive",
  "Warranty": "success",
  "Meetings": "warning",
};

/* ─────────────────── Field label helper ─────────────────── */
function FL({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-foreground/70">
        {label}{required && <span className="text-destructive ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

function CalendarPage() {
  // Calendar Dates state
  const [fromDate, setFromDate] = useState("2026-07-21");
  const [toDate, setToDate] = useState("2026-07-27");

  // Events list state
  const [events, setEvents] = useState<any[]>(() => {
    if (typeof window === "undefined") return initialEvents;
    const saved = localStorage.getItem("calendar_events_data");
    return saved ? JSON.parse(saved) : initialEvents;
  });

  // Edit Event state
  const [selectedEditEvent, setSelectedEditEvent] = useState<any | null>(null);
  const [isEditEventOpen, setIsEditEventOpen] = useState(false);

  // Edit Event Form State
  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editStart, setEditStart] = useState("9");
  const [editDur, setEditDur] = useState("2");
  const [editCategory, setEditCategory] = useState("AMC Visits");
  const [editTech, setEditTech] = useState("Rahul S.");
  const [editRemarks, setEditRemarks] = useState("");
  const [editStatus, setEditStatus] = useState("Scheduled");

  // New event left section drawer state
  const [isAddEventOpen, setIsAddEventOpen] = useState(false);

  // New Event Form State
  const [newTitle, setNewTitle] = useState("");
  const [newDate, setNewDate] = useState("2026-07-21");
  const [newStart, setNewStart] = useState("9");
  const [newDur, setNewDur] = useState("2");
  const [newCategory, setNewCategory] = useState("AMC Visits");
  const [newTech, setNewTech] = useState("Rahul S.");
  const [newRemarks, setNewRemarks] = useState("");

  // Filters State
  const [activeFilters, setActiveFilters] = useState<Record<string, boolean>>({
    "AMC Visits": true,
    "Installations": true,
    "Complaints": true,
    "Warranty": true,
    "Meetings": true,
  });

  const [activeTechs, setActiveTechs] = useState<Record<string, boolean>>({
    "Rahul S.": true,
    "Priya N.": true,
    "Ahmed K.": true,
    "Sneha I.": true,
    "Vikram R.": true,
  });

  // Calculate dynamic list of days
  const daysArray = useMemo(() => {
    if (!fromDate || !toDate) return [];
    const start = new Date(fromDate);
    const end = new Date(toDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return [];
    }

    const list = [];
    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    
    let curr = new Date(start);
    let count = 0;
    while (curr <= end && count < 31) {
      list.push({
        dayName: weekdays[curr.getDay()],
        dayNum: curr.getDate(),
        dateStr: curr.toISOString().split("T")[0],
      });
      curr.setDate(curr.getDate() + 1);
      count++;
    }
    return list;
  }, [fromDate, toDate]);

  // Safe formatting for the subtitle
  const formattedSubtitle = useMemo(() => {
    if (!fromDate || !toDate) return "No range selected";
    const start = new Date(fromDate);
    const end = new Date(toDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return "Invalid date range selected";
    }
    return `${start.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
  }, [fromDate, toDate]);

  // Handle Add Event Submission
  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      toast.error("Please enter an event title.");
      return;
    }

    const event = {
      id: `EVT-${Date.now()}`,
      dateStr: newDate,
      start: Number(newStart),
      dur: Number(newDur),
      title: newTitle,
      tone: categoryTones[newCategory] || "primary",
      tech: newTech,
      type: newCategory,
      remarks: newRemarks,
      status: "Scheduled"
    };

    const updated = [...events, event];
    setEvents(updated);
    localStorage.setItem("calendar_events_data", JSON.stringify(updated));
    setIsAddEventOpen(false);

    // Reset Form
    setNewTitle("");
    setNewRemarks("");
    toast.success(`Event "${newTitle}" scheduled successfully!`);
  };

  const handleOpenEditEvent = (evt: any) => {
    setSelectedEditEvent(evt);
    setEditTitle(evt.title);
    setEditDate(evt.dateStr);
    setEditStart(String(evt.start));
    setEditDur(String(evt.dur));
    setEditCategory(evt.type);
    setEditTech(evt.tech);
    setEditRemarks(evt.remarks || "");
    setEditStatus(evt.status || "Scheduled");
    setIsEditEventOpen(true);
  };

  const handleUpdateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim()) {
      toast.error("Please enter an event title.");
      return;
    }

    const updated = events.map((item) => {
      if (item.id === selectedEditEvent.id) {
        return {
          ...item,
          title: editTitle,
          dateStr: editDate,
          start: Number(editStart),
          dur: Number(editDur),
          type: editCategory,
          tone: categoryTones[editCategory] || "primary",
          tech: editTech,
          remarks: editRemarks,
          status: editStatus,
        };
      }
      return item;
    });

    setEvents(updated);
    localStorage.setItem("calendar_events_data", JSON.stringify(updated));
    setIsEditEventOpen(false);
    toast.success(`Event "${editTitle}" updated successfully!`);
  };

  const handleDeleteEvent = () => {
    if (!selectedEditEvent) return;
    const updated = events.filter((item) => item.id !== selectedEditEvent.id);
    setEvents(updated);
    localStorage.setItem("calendar_events_data", JSON.stringify(updated));
    setIsEditEventOpen(false);
    toast.success(`Event deleted successfully.`);
  };

  // Quick navigation week togglers
  const handlePrevWeek = () => {
    const start = new Date(fromDate);
    const end = new Date(toDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return;
    start.setDate(start.getDate() - 7);
    end.setDate(end.getDate() - 7);
    setFromDate(start.toISOString().split("T")[0]);
    setToDate(end.toISOString().split("T")[0]);
  };

  const handleNextWeek = () => {
    const start = new Date(fromDate);
    const end = new Date(toDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return;
    start.setDate(start.getDate() + 7);
    end.setDate(end.getDate() + 7);
    setFromDate(start.toISOString().split("T")[0]);
    setToDate(end.toISOString().split("T")[0]);
  };

  const handleToday = () => {
    setFromDate("2026-07-21");
    setToDate("2026-07-27");
  };

  return (
    <AppShell
      title="Calendar"
      subtitle={formattedSubtitle}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={handlePrevWeek} className="cursor-pointer">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={handleToday} className="cursor-pointer font-semibold">
            Today
          </Button>
          <Button variant="outline" size="sm" onClick={handleNextWeek} className="cursor-pointer">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button size="sm" onClick={() => setIsAddEventOpen(true)} className="cursor-pointer font-bold gap-1 bg-[#1a2744] hover:bg-[#1a2744]/90 text-white shadow-sm">
            <Plus className="h-4 w-4" />
            Add New Event
          </Button>
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        
        {/* Sidebar Filters Section */}
        <div className="space-y-3">
          
          {/* Custom Date Range selector */}
          <Card className="border-border/70 bg-card shadow-[var(--shadow-elegant)]">
            <CardContent className="p-3.5 space-y-3">
              <div className="text-xs font-black uppercase tracking-wider text-muted-foreground">Date Range Filter</div>
              <div className="space-y-2 pt-1">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-foreground/70 uppercase">From Date</label>
                  <Input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="h-8.5 text-xs bg-background border-border/70"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-foreground/70 uppercase">To Date</label>
                  <Input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="h-8.5 text-xs bg-background border-border/70"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Event Categories */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <CardContent className="p-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Categories</div>
              <div className="mt-2 space-y-2 text-xs">
                {Object.keys(activeFilters).map((filterName) => (
                  <label key={filterName} className="flex items-center gap-2 cursor-pointer font-medium hover:text-foreground/80">
                    <input
                      type="checkbox"
                      checked={activeFilters[filterName]}
                      onChange={(e) => setActiveFilters(prev => ({ ...prev, [filterName]: e.target.checked }))}
                      className="rounded border-border text-primary focus:ring-primary h-3.5 w-3.5 cursor-pointer"
                    />
                    <span
                      className={`inline-block h-2.5 w-2.5 rounded-sm border-l-2 ${toneMap[categoryTones[filterName]]}`}
                    />
                    <span>{filterName}</span>
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Technicians */}
          <Card className="border-border/70 shadow-[var(--shadow-elegant)] bg-card">
            <CardContent className="p-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Technicians
              </div>
              <div className="mt-2 space-y-2 text-xs">
                {Object.keys(activeTechs).map((techName) => (
                  <label key={techName} className="flex items-center gap-2 cursor-pointer font-medium hover:text-foreground/80">
                    <input
                      type="checkbox"
                      checked={activeTechs[techName]}
                      onChange={(e) => setActiveTechs(prev => ({ ...prev, [techName]: e.target.checked }))}
                      className="rounded border-border text-primary focus:ring-primary h-3.5 w-3.5 cursor-pointer"
                    />
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{techName}</span>
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Calendar Grid Sheet */}
        <Card className="border-border/70 shadow-[var(--shadow-elegant)] overflow-hidden bg-card">
          <div className="overflow-x-auto">
            <div className="min-w-[820px]">
              
              {/* Header Days Column */}
              <div className="grid grid-cols-[60px_repeat(auto-fit,minmax(100px,1fr))] border-b bg-muted/40 font-bold">
                <div className="h-12 flex items-center justify-center text-xs text-muted-foreground">Hour</div>
                {daysArray.map((d) => (
                  <div key={d.dateStr} className="border-l p-2 text-center text-xs flex flex-col justify-center items-center h-12">
                    <div className="text-muted-foreground font-black uppercase text-[10px] tracking-wide">{d.dayName}</div>
                    <div className="text-sm font-black text-foreground">{d.dayNum}</div>
                  </div>
                ))}
              </div>

              {/* Hourly Grid Slots */}
              <div className="relative grid grid-cols-[60px_repeat(auto-fit,minmax(100px,1fr))]">
                
                {/* Hours Side column */}
                <div className="border-r border-border/40 bg-muted/10">
                  {hours.map((h) => (
                    <div
                      key={h}
                      className="h-14 border-b pr-2 pt-1.5 text-right text-[10px] font-bold text-muted-foreground/80"
                    >
                      {h > 12 ? `${h - 12}:00 PM` : `${h}:00 AM`}
                    </div>
                  ))}
                </div>

                {/* Day Columns */}
                {daysArray.map((dayColumn) => {
                  // Filter events falling on this date, category and tech
                  const dayEvents = events.filter((e) => 
                    e.dateStr === dayColumn.dateStr && 
                    activeFilters[e.type] && 
                    activeTechs[e.tech]
                  );

                  return (
                    <div key={dayColumn.dateStr} className="relative border-r border-border/30 last:border-r-0">
                      {/* Grid cells */}
                      {hours.map((h) => (
                        <div key={h} className="h-14 border-b border-border/30" />
                      ))}

                      {/* Event Cards Placement */}
                      {dayEvents.map((e, index) => {
                        const startOffset = Math.max(8, Math.min(20, e.start));
                        const top = (startOffset - 8) * 56;
                        const height = e.dur * 56 - 4;

                        return (
                          <div
                            key={index}
                            onClick={() => handleOpenEditEvent(e)}
                            className={`absolute left-1 right-1 rounded-xl border-l-4 p-2 text-[10px] shadow-sm hover:shadow transition-all ${toneMap[e.tone]} overflow-hidden cursor-pointer hover:brightness-95`}
                            style={{ top, height }}
                          >
                            <div className="flex justify-between items-start gap-1">
                              <div className="font-bold truncate text-foreground/90 flex-1">{e.title}</div>
                              <span className={cn(
                                "h-1.5 w-1.5 rounded-full shrink-0 mt-0.5",
                                e.status === "Completed" ? "bg-emerald-500" :
                                e.status === "Cancelled" ? "bg-red-500" :
                                e.status === "In Progress" ? "bg-purple-500 animate-pulse" : "bg-blue-500"
                              )} />
                            </div>
                            <div className="font-semibold text-foreground/60 flex items-center gap-1 mt-0.5">
                              <Users className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">{e.tech}</span>
                            </div>
                            <div className="opacity-70 font-semibold mt-0.5">
                              {e.start}:00 – {e.start + e.dur}:00
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}

              </div>

            </div>
          </div>
        </Card>

      </div>

      {/* LEFT Side Section Panel (Drawer Sheet for adding events) */}
      <Sheet open={isAddEventOpen} onOpenChange={setIsAddEventOpen}>
        <SheetContent side="right" className="sm:max-w-md bg-card border-l shadow-lg overflow-y-auto">
          <SheetHeader className="pb-4 border-b">
            <SheetTitle className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              Schedule Calendar Event
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              Add a new service visit, customer meeting, or technician task to the dispatch grid.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleAddEvent} className="space-y-4 pt-4">
            
            {/* Event Title */}
            <FL label="Event Title" required>
              <Input
                placeholder="e.g. RO Filter Installation — Acme Corp"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="h-9 text-xs"
              />
            </FL>

            {/* Event Date */}
            <FL label="Event Date" required>
              <Input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="h-9 text-xs"
              />
            </FL>

            <div className="grid grid-cols-2 gap-4">
              
              {/* Start Time */}
              <FL label="Start Hour" required>
                <Select value={newStart} onValueChange={setNewStart}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {hours.map((h) => (
                      <SelectItem key={h} value={String(h)}>
                        {h > 12 ? `${h - 12}:00 PM` : `${h}:00 AM`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FL>

              {/* Duration */}
              <FL label="Duration (Hours)" required>
                <Select value={newDur} onValueChange={setNewDur}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 Hour</SelectItem>
                    <SelectItem value="2">2 Hours</SelectItem>
                    <SelectItem value="3">3 Hours</SelectItem>
                    <SelectItem value="4">4 Hours</SelectItem>
                    <SelectItem value="6">6 Hours</SelectItem>
                  </SelectContent>
                </Select>
              </FL>

            </div>

            {/* Category Dropdown */}
            <FL label="Category" required>
              <Select value={newCategory} onValueChange={setNewCategory}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.keys(activeFilters).map((catName) => (
                    <SelectItem key={catName} value={catName}>{catName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FL>

            {/* Assigned Tech */}
            <FL label="Assigned Technician" required>
              <Select value={newTech} onValueChange={setNewTech}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.keys(activeTechs).map((techName) => (
                    <SelectItem key={techName} value={techName}>{techName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FL>

            {/* Remarks */}
            <FL label="Special Remarks / Instructions">
              <Textarea
                placeholder="Enter client instructions, specific gate entries, or dispatch remarks..."
                value={newRemarks}
                onChange={(e) => setNewRemarks(e.target.value)}
                rows={3}
                className="text-xs resize-none"
              />
            </FL>

            {/* Actions */}
            <div className="flex gap-2 justify-end pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddEventOpen(false)}
                className="h-9 px-4 text-xs font-bold border-border/70 cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-9 px-6 text-xs font-bold bg-primary text-white hover:bg-primary/90 cursor-pointer shadow-sm"
              >
                Schedule Event
              </Button>
            </div>

          </form>
        </SheetContent>
      </Sheet>

      {/* Edit/Update Event Drawer Sheet */}
      <Sheet open={isEditEventOpen} onOpenChange={setIsEditEventOpen}>
        <SheetContent side="right" className="sm:max-w-md bg-card border-l shadow-lg overflow-y-auto">
          <SheetHeader className="pb-4 border-b">
            <SheetTitle className="text-lg font-bold tracking-tight text-foreground flex items-center justify-between">
              <span className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-primary" />
                Edit Calendar Event
              </span>
              {selectedEditEvent && (
                <Badge className={cn(
                  "border-0 text-[10px]",
                  editStatus === "Completed" ? "bg-emerald-100 text-emerald-800" :
                  editStatus === "Cancelled" ? "bg-rose-100 text-rose-800" :
                  editStatus === "In Progress" ? "bg-purple-100 text-purple-800" : "bg-blue-100 text-blue-800"
                )}>
                  {editStatus}
                </Badge>
              )}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              Modify the event schedule, update service status, or add technician remarks.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleUpdateEvent} className="space-y-4 pt-4">
            {/* Title */}
            <FL label="Event Title" required>
              <Input
                placeholder="e.g. RO Filter Installation — Acme Corp"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="h-9 text-xs"
              />
            </FL>

            {/* Date */}
            <FL label="Event Date" required>
              <Input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="h-9 text-xs"
              />
            </FL>

            <div className="grid grid-cols-2 gap-4">
              {/* Start Hour */}
              <FL label="Start Hour" required>
                <Select value={editStart} onValueChange={setEditStart}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {hours.map((h) => (
                      <SelectItem key={h} value={String(h)}>
                        {h > 12 ? `${h - 12}:00 PM` : `${h}:00 AM`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FL>

              {/* Duration */}
              <FL label="Duration" required>
                <Select value={editDur} onValueChange={setEditDur}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 Hour</SelectItem>
                    <SelectItem value="2">2 Hours</SelectItem>
                    <SelectItem value="3">3 Hours</SelectItem>
                    <SelectItem value="4">4 Hours</SelectItem>
                    <SelectItem value="6">6 Hours</SelectItem>
                  </SelectContent>
                </Select>
              </FL>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Category */}
              <FL label="Category" required>
                <Select value={editCategory} onValueChange={setEditCategory}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.keys(activeFilters).map((catName) => (
                      <SelectItem key={catName} value={catName}>{catName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FL>

              {/* Status */}
              <FL label="Service Status" required>
                <Select value={editStatus} onValueChange={setEditStatus}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Scheduled">Scheduled</SelectItem>
                    <SelectItem value="In Progress">In Progress</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                    <SelectItem value="Cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </FL>
            </div>

            {/* Technician */}
            <FL label="Assigned Technician" required>
              <Select value={editTech} onValueChange={setEditTech}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.keys(activeTechs).map((techName) => (
                    <SelectItem key={techName} value={techName}>{techName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FL>

            {/* Remarks */}
            <FL label="Special Remarks / Notes">
              <Textarea
                placeholder="Enter client instructions, status updates, or comments..."
                value={editRemarks}
                onChange={(e) => setEditRemarks(e.target.value)}
                rows={3}
                className="text-xs resize-none"
              />
            </FL>

            {/* Actions */}
            <div className="flex gap-2 justify-between pt-4 border-t">
              <Button
                type="button"
                variant="destructive"
                onClick={handleDeleteEvent}
                className="h-9 px-4 text-xs font-bold cursor-pointer"
              >
                Delete
              </Button>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditEventOpen(false)}
                  className="h-9 px-4 text-xs font-bold border-border/70 cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="h-9 px-6 text-xs font-bold bg-primary text-white hover:bg-primary/90 cursor-pointer shadow-sm"
                >
                  Save Changes
                </Button>
              </div>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
