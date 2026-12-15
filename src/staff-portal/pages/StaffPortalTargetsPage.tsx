import React, { useCallback, useEffect, useState } from "react";
import { Loader2, Target } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { StaffPortalLayout } from "../components/StaffPortalLayout";
import { staffPortalService } from "../services/staff-portal.service";

export function StaffPortalTargetsPage() {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setData(await staffPortalService.getTargets(month));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load targets");
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <StaffPortalLayout title="Performance & Targets" subtitle="Your monthly KPI attainment">
      <Input
        type="month"
        value={month}
        onChange={(e) => setMonth(e.target.value)}
        className="h-10 w-44 bg-white"
      />

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-[#1e3a5f]" />
        </div>
      ) : (
        <div className="space-y-3">
          <Card className="border-0 bg-gradient-to-br from-indigo-600 to-blue-700 text-white">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <div className="text-xs text-indigo-100">Overall Target Attainment</div>
                <div className="text-2xl font-extrabold mt-1">
                  {Math.round(data?.overallAttainmentPct ?? 0)}%
                </div>
                <div className="text-[11px] text-indigo-100/90 mt-1">
                  SLA Compliance: {Math.round(data?.slaPct ?? 100)}%
                </div>
              </div>
              <Badge className="bg-white/20 text-white border-0">
                {data?.overallPaceStatus ?? "No Target"}
              </Badge>
            </CardContent>
          </Card>

          {(() => {
            const activeMetrics = (data?.metrics ?? []).filter(
              (m: any) => m.isActive !== false && Number(m.targetValue ?? 0) > 0,
            );
            if (activeMetrics.length === 0) {
              return (
                <Card className="border-dashed border-slate-300">
                  <CardContent className="p-6 text-center text-xs text-slate-500">
                    No active targets assigned for {month}.
                  </CardContent>
                </Card>
              );
            }
            return activeMetrics.map((m: any) => (
              <Card key={m.metricKey} className="border-slate-200">
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                      <Target className="h-4 w-4 text-indigo-600" />
                      {m.metricLabel}
                    </div>
                    <Badge variant="secondary" className="text-[10px]">
                      {m.paceStatus}
                    </Badge>
                  </div>
                  <Progress value={Math.min(100, Math.round(m.attainmentPct || 0))} className="h-2" />
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>
                      Achieved: <strong className="text-slate-900">{m.achievedValue}</strong>
                    </span>
                    <span>
                      Target: <strong className="text-slate-900">{m.targetValue}</strong> (
                      {Math.round(m.attainmentPct || 0)}%)
                    </span>
                  </div>
                </CardContent>
              </Card>
            ));
          })()}
        </div>
      )}
    </StaffPortalLayout>
  );
}
