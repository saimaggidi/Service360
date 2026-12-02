import type { MasterOptionItem } from "@/types/masters.types";

export function getMasterOptionLabel(opt: MasterOptionItem): string {
  return (opt.name || opt.label || opt.value || opt.code || "").trim();
}

export function getMasterOptionId(opt: MasterOptionItem): string {
  return (opt.id || opt._id || opt.code || getMasterOptionLabel(opt)).trim();
}
