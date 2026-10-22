import React, { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/shared";
import { SearchableSelect, type SearchableOption } from "./SearchableSelect";
import type { MasterAuditRecord, MasterColorRef } from "@/types/masters.types";
import { parseColorData } from "@/types/masters.types";
import { getActiveUser } from "@/lib/permissions";
import { usersService } from "@/features/users/services/users.service";
import { cn } from "@/lib/utils";
import { Package, Upload, ImagePlus, X, Trash2, Plus } from "lucide-react";

export function stockTone(s: string): "success" | "warning" | "destructive" | "muted" {
  if (s === "In Stock" || s === "Active") return "success";
  if (s === "Low Stock") return "warning";
  if (s === "Out of Stock" || s === "Inactive") return "destructive";
  return "muted";
}

export function formatMoney(val: number | string | null | undefined): string {
  if (val === undefined || val === null || val === "" || isNaN(Number(val))) return "—";
  return `₹${Number(val).toLocaleString("en-IN")}`;
}

export function resolvePerformerName(log: MasterAuditRecord): string {
  if (log.performedByName) return log.performedByName;
  if (log.performed_by_name) return log.performed_by_name;
  if (log.userName) return log.userName;
  if (log.user_name) return log.user_name;

  const rawBy = log.performedBy ? String(log.performedBy).trim() : "";
  if (!rawBy) return "Administrator";

  try {
    const active = getActiveUser();
    if (active && (active.id === rawBy || active.userId === rawBy || active.email === rawBy)) {
      return active.name || active.firstName || active.email || "Administrator";
    }
    const allUsers = usersService.getAll();
    const found = allUsers.find(
      (u: { id?: string; userId?: string; email?: string }) => u.id === rawBy || u.userId === rawBy || u.email === rawBy
    );
    if (found) {
      const uName =
        found.name ||
        found.fullName ||
        (found.firstName ? `${found.firstName} ${found.lastName || ""}`.trim() : "") ||
        found.email;
      if (uName) return uName;
    }
  } catch {}

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawBy);
  return isUuid ? "Administrator" : rawBy;
}

export function formatCatalogCode(
  type: "product" | "spare" | "pricing",
  code?: string,
  id?: string
): string {
  if (code && !code.match(/^[0-9a-f]{8}-[0-9a-f]{4}/i) && code.length < 24) {
    return code;
  }
  const prefix = type === "product" ? "PRD" : type === "spare" ? "SPR" : "SVC";
  if (id) {
    const cleanId = id.replace(/^(prd|spr|svc|srv)[-_]?/i, "");
    if (!isNaN(Number(cleanId))) {
      return `${prefix}-${String(cleanId).padStart(3, "0")}`;
    }
    const shortId = id.replace(/[^a-zA-Z0-9]/g, "").slice(-4).toUpperCase();
    return `${prefix}-${shortId || "001"}`;
  }
  return `${prefix}-001`;
}

export function ProductThumb({
  color = "#3B82F6",
  name = "",
  image,
  large = false,
  className,
}: {
  color?: string;
  name?: string;
  image?: string;
  large?: boolean;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (image && !imgError) {
    return (
      <img
        src={image}
        alt={typeof name === "string" ? name : "Product"}
        onError={() => setImgError(true)}
        className={cn(
          "object-cover shrink-0 rounded-md",
          large ? "h-full w-full" : "h-9 w-9",
          className
        )}
      />
    );
  }

  const safeName = typeof name === "string" ? name : "";
  const initial = safeName
    ? safeName
        .split(/\s+/)
        .filter(Boolean)
        .map((w: string) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "PR";

  return (
    <div
      className={cn(
        "grid shrink-0 place-items-center rounded-md text-white font-bold",
        large ? "absolute inset-0 h-full w-full text-4xl" : "h-9 w-9 text-xs",
        className
      )}
      style={{
        background: `linear-gradient(135deg, ${color || "#3B82F6"}, ${color || "#3B82F6"}bb)`,
      }}
    >
      {large ? <Package className="h-12 w-12 opacity-90" /> : initial}
    </div>
  );
}

export function MetaTile({
  label,
  value,
  tone = "muted",
}: {
  label: string;
  value: React.ReactNode;
  tone?: "muted" | "primary" | "warning";
}) {
  const cls = {
    muted: "",
    primary: "text-primary font-bold",
    warning: "text-warning font-bold",
  }[tone];
  const displayVal = value !== undefined && value !== null && value !== "" ? value : "—";
  return (
    <div className="rounded-md border bg-muted/30 p-2.5">
      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={cn("mt-0.5 truncate font-semibold text-sm", cls)}>{displayVal}</div>
    </div>
  );
}

export function FormSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="border border-border/70 p-4 shadow-sm bg-card space-y-3">
      <div>
        <div className="text-sm font-semibold text-foreground">{title}</div>
        {hint && <div className="text-xs text-muted-foreground mt-0.5">{hint}</div>}
      </div>
      <div className="space-y-3">{children}</div>
    </Card>
  );
}

export function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-md border bg-muted/20 p-3">
      <div>
        <div className="text-sm font-medium text-foreground">{label}</div>
        {hint && <div className="text-xs text-muted-foreground mt-0.5">{hint}</div>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

export function ImageGallery({
  readOnly,
  value,
  onChange,
}: {
  readOnly?: boolean;
  value?: string;
  onChange?: (img: string) => void;
}) {
  const [images, setImages] = useState<Array<{ id: number; url?: string; hue: number }>>([
    { id: 1, url: value || undefined, hue: 210 },
    { id: 2, hue: 145 },
    { id: 3, hue: 35 },
  ]);

  useEffect(() => {
    if (value) {
      setImages((prev) => {
        if (prev[0] && prev[0].url !== value) {
          const next = [...prev];
          next[0] = { ...next[0], url: value };
          return next;
        }
        return prev;
      });
    }
  }, [value]);

  const updateParent = (nextImages: typeof images) => {
    const primary = nextImages[0];
    if (primary) {
      onChange?.(
        primary.url ||
          "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80"
      );
    }
  };

  const handleAddImage = (fileList: FileList | null) => {
    if (!fileList) return;
    const filesArray = Array.from(fileList);
    const newImgs = filesArray.map((file) => ({
      id: Date.now() + Math.random(),
      url: URL.createObjectURL(file),
      hue: Math.floor(Math.random() * 360),
    }));
    const next = [...images, ...newImgs];
    setImages(next);
    updateParent(next);
  };

  const handleRemoveImage = (id: number) => {
    const next = images.filter((img) => img.id !== id);
    setImages(next);
    updateParent(next);
  };

  return (
    <FormSection title="Product images" hint="Drag & drop or click to upload. First image is used as primary.">
      {!readOnly && (
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/20 p-8 transition hover:border-primary/60 hover:bg-primary/5">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
            <Upload className="h-6 w-6" />
          </div>
          <div className="text-sm font-medium">
            Drop images here or <span className="text-primary underline">browse</span>
          </div>
          <div className="text-xs text-muted-foreground">PNG, JPG, WEBP up to 10 MB · up to 8 images</div>
          <input
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={(e) => handleAddImage(e.target.files)}
          />
        </label>
      )}
      <div className="grid grid-cols-4 gap-3 mt-3">
        {images.map((img, i) => (
          <div key={img.id} className="group relative aspect-square overflow-hidden rounded-lg border">
            {img.url ? (
              <img src={img.url} alt="Gallery item" className="h-full w-full object-cover" />
            ) : (
              <div
                className="grid h-full w-full place-items-center"
                style={{
                  background: `linear-gradient(135deg, hsl(${img.hue} 65% 55%), hsl(${img.hue} 65% 40%))`,
                }}
              >
                <Package className="h-10 w-10 text-white/90" />
              </div>
            )}
            {i === 0 && <Badge className="absolute left-1.5 top-1.5 h-5 text-[9px]">PRIMARY</Badge>}
            {!readOnly && (
              <button
                type="button"
                onClick={() => handleRemoveImage(img.id)}
                className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-background/90 text-destructive opacity-0 shadow transition group-hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
        {!readOnly && images.length < 8 && (
          <label className="grid aspect-square cursor-pointer place-items-center rounded-lg border-2 border-dashed border-border bg-muted/20 text-muted-foreground transition hover:border-primary/60 hover:text-primary">
            <div className="flex flex-col items-center gap-1">
              <ImagePlus className="h-6 w-6" />
              <span className="text-xs">Add</span>
            </div>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleAddImage(e.target.files)}
            />
          </label>
        )}
      </div>
    </FormSection>
  );
}

export function SpecsManager({
  value,
  onChange,
}: {
  value: Array<[string, string]>;
  onChange: (val: Array<[string, string]>) => void;
}) {
  const specs = value && value.length > 0 ? value : [["", ""]];
  const updateSpec = (idx: number, keyValIdx: number, val: string) => {
    const next = specs.map((s, i) => {
      if (i === idx) {
        const item = [...s];
        item[keyValIdx] = val;
        return item as [string, string];
      }
      return s;
    });
    onChange(next as Array<[string, string]>);
  };
  return (
    <div className="space-y-2">
      {specs.map((s, i) => (
        <div key={i} className="grid grid-cols-[1fr_1.5fr_auto] gap-2">
          <Input
            placeholder="Key (e.g. Capacity)"
            value={s[0]}
            onChange={(e) => updateSpec(i, 0, e.target.value)}
          />
          <Input
            placeholder="Value (e.g. 8 L)"
            value={s[1]}
            onChange={(e) => updateSpec(i, 1, e.target.value)}
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onChange(specs.filter((_, j) => j !== i) as Array<[string, string]>)}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        onClick={() => onChange([...specs, ["", ""]] as Array<[string, string]>)}
      >
        <Plus className="h-4 w-4 mr-1" />
        Add spec
      </Button>
    </div>
  );
}

export function SparesManager({
  value,
  spareOptions,
  loadingOptions,
  onChange,
}: {
  value: Array<[string, number, number]>;
  spareOptions: SearchableOption[];
  loadingOptions?: boolean;
  onChange: (val: Array<[string, number, number]>) => void;
}) {
  const spares = value && value.length > 0 ? value : [["", 1, 12]];
  const updateSpare = (idx: number, colIdx: number, val: string | number) => {
    const next = spares.map((s, i) => {
      if (i === idx) {
        const item = [...s];
        item[colIdx] = val;
        return item as [string, number, number];
      }
      return s;
    });
    onChange(next as Array<[string, number, number]>);
  };
  return (
    <div className="space-y-3">
      {spares.map((sp, i) => (
        <div key={i} className="grid grid-cols-[2fr_1fr_1fr_auto] gap-2 items-end">
          <Field label="Spare Part">
            <SearchableSelect
              value={(sp[0] as string) || ""}
              placeholder={loadingOptions ? "Loading spares..." : "Select spare part"}
              searchPlaceholder="Search spare part name, SKU..."
              options={spareOptions}
              allowClear
              onChange={(val) => updateSpare(i, 0, val)}
            />
          </Field>
          <Field label="Quantity">
            <Input
              type="number"
              min="1"
              placeholder="Qty"
              value={sp[1]}
              onChange={(e) => updateSpare(i, 1, Number(e.target.value))}
            />
          </Field>
          <Field label="Warranty (Months)">
            <Input
              type="number"
              min="0"
              placeholder="Warranty (Months)"
              value={sp[2]}
              onChange={(e) => updateSpare(i, 2, Number(e.target.value))}
            />
          </Field>
          <div className="pb-1.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onChange(spares.filter((_, j) => j !== i) as Array<[string, number, number]>)}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        onClick={() => onChange([...spares, ["", 1, 12]] as Array<[string, number, number]>)}
        className="text-xs font-semibold"
      >
        <Plus className="h-4 w-4 mr-1" /> Add spare part
      </Button>
    </div>
  );
}

export interface ResolvedColorInfo {
  name: string;
  hex?: string;
  code?: string;
  id?: string;
}

export interface CatalogColorInput {
  color?: string | MasterColorRef | null;
  colorName?: string | null;
  colorHex?: string | null;
  colorId?: string | null;
  colorCode?: string | null;
  meta?: Record<string, unknown> | null;
}

export function resolveColorDisplay(
  item?: CatalogColorInput | null,
  colorsMaster?: MasterColorRef[]
): ResolvedColorInfo | null {
  if (!item) return null;

  const parsed = parseColorData(item.color, (item.meta as Record<string, unknown>) || {});
  const rawId = item.colorId || parsed.id;
  const rawCode = item.colorCode || parsed.code;
  const rawName = item.colorName || parsed.name;
  const rawHex = item.colorHex || parsed.hex;

  if (!rawId && !rawCode && !rawName && !rawHex && (!item.color || item.color === "—")) {
    return null;
  }

  const matched = colorsMaster?.find((c) => {
    if (rawId && c.id === rawId) return true;
    if (rawCode && c.code && c.code.toLowerCase() === rawCode.toLowerCase()) return true;
    if (rawName && c.name && c.name.toLowerCase() === rawName.toLowerCase()) return true;
    if (rawHex && c.color && c.color.toLowerCase() === rawHex.toLowerCase()) return true;
    if (
      typeof item.color === "string" &&
      (c.id === item.color ||
        (c.name && c.name.toLowerCase() === item.color.toLowerCase()) ||
        (c.code && c.code.toLowerCase() === item.color.toLowerCase()) ||
        (c.color && c.color.toLowerCase() === item.color.toLowerCase()))
    ) {
      return true;
    }
    return false;
  });

  const finalName = rawName || matched?.name || (rawHex && !rawHex.startsWith("#") ? rawHex : "");
  const finalHex = rawHex || matched?.color || (rawName && (rawName.startsWith("#") || rawName.startsWith("rgb")) ? rawName : "");
  const finalCode = rawCode || matched?.code || "";
  const finalId = rawId || matched?.id || "";

  if (!finalName && !finalHex) {
    return null;
  }

  return {
    name: finalName || finalHex || "—",
    hex: finalHex,
    code: finalCode,
    id: finalId,
  };
}
