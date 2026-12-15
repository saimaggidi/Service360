import React, { useCallback, useEffect, useState } from "react";
import { Loader2, Package } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { StaffPortalLayout } from "../components/StaffPortalLayout";
import { staffPortalService } from "../services/staff-portal.service";

export function FieldAgentSparesPage() {
  const [stock, setStock] = useState<any[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await staffPortalService.getSpares();
      setStock(res?.stock ?? []);
      setTransfers(res?.transfers ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load trunk spares");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <StaffPortalLayout title="Trunk Spare Parts" subtitle="Assigned handheld inventory & transfers">
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-[#1e3a5f]" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Current Trunk Stock ({stock.length})
            </div>
            {stock.length === 0 ? (
              <Card className="border-dashed border-slate-300">
                <CardContent className="p-6 text-center text-xs text-slate-500">
                  No spare parts currently held in your trunk.
                </CardContent>
              </Card>
            ) : (
              stock.map((item) => (
                <Card key={item.sparePartId} className="border-slate-200">
                  <CardContent className="p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-600">
                        <Package className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{item.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {item.sku || item.code || "Spare"}
                        </div>
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-xs font-bold shrink-0">
                      Qty: {item.quantity}
                    </Badge>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Recent Transfers
            </div>
            <Card className="border-slate-200">
              <CardContent className="p-0 divide-y divide-slate-100">
                {transfers.length === 0 ? (
                  <div className="p-5 text-center text-xs text-slate-500">No transfer history.</div>
                ) : (
                  transfers.slice(0, 15).map((t: any, idx: number) => (
                    <div key={t.transferId || idx} className="flex items-center justify-between px-4 py-3 text-xs">
                      <div>
                        <div className="font-semibold text-slate-900">{t.sparePartName || "Spare"}</div>
                        <div className="text-[11px] text-slate-500">{t.notes || t.transferType}</div>
                      </div>
                      <Badge variant="secondary" className="text-[10px]">
                        {t.transferType} · {t.quantity}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </StaffPortalLayout>
  );
}
