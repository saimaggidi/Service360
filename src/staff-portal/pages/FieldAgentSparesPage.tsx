import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Clock, Loader2, Package, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StaffPortalLayout } from "../components/StaffPortalLayout";
import { staffPortalService } from "../services/staff-portal.service";

function formatTransferDateTime(raw: unknown): string {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return "—";
  const ms = num < 10_000_000_000 ? num * 1000 : num;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toIsoDate(raw: unknown): string {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return "";
  const ms = num < 10_000_000_000 ? num * 1000 : num;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

export function FieldAgentSparesPage() {
  const [stock, setStock] = useState<any[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [showTransactions, setShowTransactions] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "ISSUE" | "CONSUME" | "RETURN">("ALL");
  const [dateFilter, setDateFilter] = useState("");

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

  const filteredTransfers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transfers.filter((t) => {
      if (typeFilter !== "ALL" && String(t.transferType || "").toUpperCase() !== typeFilter) {
        return false;
      }
      if (dateFilter && toIsoDate(t.transferDate) !== dateFilter) {
        return false;
      }
      if (q) {
        const hay = `${t.sparePartName || ""} ${t.notes || ""} ${t.transferType || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transfers, typeFilter, dateFilter, searchQuery]);

  return (
    <StaffPortalLayout title="Trunk Spare Parts">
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

          {/* Collapsible Recent Transactions with Filters & Date/Time */}
          <Card className="border-slate-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTransactions((prev) => !prev)}
              className="w-full flex items-center justify-between px-4 py-3 text-left bg-slate-50/70 hover:bg-slate-100/80 transition cursor-pointer"
            >
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Recent Transactions ({transfers.length})
                </div>
                <div className="text-[11px] text-slate-500">
                  {showTransactions ? "Tap to collapse" : "Tap to view & filter issue / usage history"}
                </div>
              </div>
              {showTransactions ? (
                <ChevronUp className="h-4 w-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
              )}
            </button>

            {showTransactions && (
              <CardContent className="p-3 space-y-3 border-t border-slate-100">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <Input
                      placeholder="Search spare or notes..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="h-8 pl-8 text-xs"
                    />
                  </div>
                  <Select
                    value={typeFilter}
                    onValueChange={(v) => setTypeFilter(v as typeof typeFilter)}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="All Types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Types</SelectItem>
                      <SelectItem value="ISSUE">Issued</SelectItem>
                      <SelectItem value="CONSUME">Used / Consumed</SelectItem>
                      <SelectItem value="RETURN">Returned</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    type="date"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>

                <div className="divide-y divide-slate-100 rounded-lg border border-slate-100">
                  {filteredTransfers.length === 0 ? (
                    <div className="p-5 text-center text-xs text-slate-500">
                      No matching transactions found.
                    </div>
                  ) : (
                    filteredTransfers.map((t: any, idx: number) => (
                      <div
                        key={t.transferId || idx}
                        className="flex items-start justify-between gap-2 px-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-semibold text-slate-900 truncate">
                            {t.sparePartName || "Spare"}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {t.notes || t.transferType}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{formatTransferDateTime(t.transferDate)}</span>
                          </div>
                        </div>
                        <Badge variant="secondary" className="text-[10px] shrink-0">
                          {t.transferType} · {t.quantity}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            )}
          </Card>
        </div>
      )}
    </StaffPortalLayout>
  );
}
