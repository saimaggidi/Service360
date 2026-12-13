import { AlertTriangle, Clock, IndianRupee, Wrench } from "lucide-react";
import { StatCard } from "@/components/data-primitives";
import type { WorkQueueSummaryDto, WorkQueueTab } from "@/types/service-work-queue.types";

interface WorkQueueSummaryCardsProps {
  summary: WorkQueueSummaryDto | null;
  activeTab: WorkQueueTab;
  onSelectTab: (tab: WorkQueueTab) => void;
}

export function WorkQueueSummaryCards({
  summary,
  activeTab,
  onSelectTab,
}: WorkQueueSummaryCardsProps) {
  const c = summary?.cards;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <button
        type="button"
        onClick={() => onSelectTab("assigned")}
        className={`cursor-pointer rounded-xl text-left transition-all hover:-translate-y-0.5 ${
          activeTab === "assigned" ? "ring-2 ring-primary/60" : ""
        }`}
      >
        <StatCard
          label="Active Calls"
          value={String(c?.active ?? 0)}
          hint="Assigned & in progress"
          icon={Wrench}
          tone="primary"
        />
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("pending_list")}
        className={`cursor-pointer rounded-xl text-left transition-all hover:-translate-y-0.5 ${
          activeTab === "pending_list" ? "ring-2 ring-info/60" : ""
        }`}
      >
        <StatCard
          label="Pending List"
          value={String(c?.pending ?? 0)}
          hint={`${summary?.tabs.pendingList ?? 0} pending · ${summary?.tabs.assigned ?? 0} assigned`}
          icon={Clock}
          tone="info"
        />
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("pending_list")}
        className={`cursor-pointer rounded-xl text-left transition-all hover:-translate-y-0.5 ${
          activeTab === "pending_list" ? "ring-2 ring-destructive/70" : ""
        }`}
      >
        <StatCard
          label="Overdue Calls"
          value={String(c?.overdue ?? 0)}
          hint="Crossed scheduled date & time"
          icon={AlertTriangle}
          tone="destructive"
        />
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("pending_payment")}
        className={`cursor-pointer rounded-xl text-left transition-all hover:-translate-y-0.5 ${
          activeTab === "pending_payment" ? "ring-2 ring-warning/70" : ""
        }`}
      >
        <StatCard
          label="Money with Technicians"
          value={`₹${(c?.moneyWithTechnicians ?? 0).toLocaleString("en-IN")}`}
          hint={`${summary?.tabs.pendingPayment ?? 0} awaiting handover / settlement`}
          icon={IndianRupee}
          tone="warning"
        />
      </button>
    </div>
  );
}
