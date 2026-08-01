import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { StatCard, StatusBadge, FilterBar, AddDrawer, Field } from "@/components/data-primitives";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { complaints } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { MessageSquareWarning, AlertOctagon, CheckCircle, Timer, Plus, Clock } from "lucide-react";

export const Route = createFileRoute("/complaints")({
  head: () => ({
    meta: [
      { title: "Complaints — Service360" },
      {
        name: "description",
        content: "Priority-based complaint queue with SLA tracking and escalation.",
      },
      { property: "og:title", content: "Complaints — Service360" },
      { property: "og:description", content: "Customer complaint resolution." },
    ],
  }),
  component: ComplaintsPage,
});

function pTone(p: string): any {
  return p === "Critical" ? "destructive" : p === "High" ? "warning" : "info";
}
function sTone(s: string): any {
  return s === "Resolved"
    ? "success"
    : s === "In Progress"
      ? "info"
      : s === "Open"
        ? "warning"
        : "primary";
}

function ComplaintsPage() {
  return (
    <AppShell
      title="Complaints"
      subtitle="12 open · SLA compliance 94.2%"
      actions={
        <AddDrawer
          title="Raise Complaint"
          trigger={
            <Button size="sm">
              <Plus className="h-4 w-4" />
              New Complaint
            </Button>
          }
        >
          <Field label="Customer" required>
            <Input placeholder="Search customer" />
          </Field>
          <Field label="Subject" required>
            <Input placeholder="Brief description" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Priority">
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Medium" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="l">Low</SelectItem>
                  <SelectItem value="m">Medium</SelectItem>
                  <SelectItem value="h">High</SelectItem>
                  <SelectItem value="c">Critical</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Category">
              <Input placeholder="Product / Service" />
            </Field>
          </div>
          <Field label="Description" required>
            <Textarea placeholder="Detailed description…" rows={4} />
          </Field>
          <Field label="Assign To">
            <Input placeholder="Auto-assign or select technician" />
          </Field>
        </AddDrawer>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Open Complaints" value="12" icon={MessageSquareWarning} tone="warning" />
        <StatCard
          label="Critical"
          value="3"
          hint="Escalated"
          icon={AlertOctagon}
          tone="destructive"
        />
        <StatCard label="Resolved (MTD)" value="128" icon={CheckCircle} tone="success" />
        <StatCard
          label="Avg Resolution"
          value="4.2 hrs"
          hint="Target 6 hrs"
          icon={Timer}
          tone="info"
        />
      </div>

      <div className="mt-4">
        <FilterBar placeholder="Search complaints…" />
      </div>

      <div className="mt-3 space-y-2.5">
        {complaints.map((c) => (
          <Card
            key={c.id}
            className="group border-border/70 shadow-[var(--shadow-elegant)] transition-all hover:border-primary/30"
          >
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
              <div className="grid grid-cols-[1fr_auto] items-start gap-3 sm:flex sm:flex-wrap sm:items-center min-w-0 flex-1">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-primary">{c.id}</span>
                    <StatusBadge tone={pTone(c.priority)}>{c.priority}</StatusBadge>
                    <StatusBadge tone={sTone(c.status)}>{c.status}</StatusBadge>
                  </div>
                  <div className="mt-1 font-medium">{c.subject}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {c.customer} · Assigned to {c.assignee} · {c.raised}
                  </div>
                </div>
                <div className="text-right">
                  <div className="inline-flex items-center gap-1 text-xs font-medium text-warning-foreground bg-warning/25 rounded-full px-2 py-0.5">
                    <Clock className="h-3 w-3" />
                    {c.sla}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline">
                  Assign
                </Button>
                <Button size="sm">Open</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
