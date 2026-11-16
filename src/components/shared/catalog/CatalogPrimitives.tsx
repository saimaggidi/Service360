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
import { Package, Upload, ImagePlus, X, Trash2, Plus, Image as ImageIcon } from "lucide-react";

export function stockTone(s: string): "success" | "warning" | "destructive" | "muted" {
  if (s === "In Stock" || s === "Active") return "success";
  if (s === "Low Stock") return "warning";
  if (s === "Out of Stock" || s === "Inactive") return "destructive";
  return "muted";
}

export function formatMoney(val?: number | string | null): string {
  if (!val && val !== 0) return "—";
  if (isNaN(Number(val))) return "—";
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

  useEffect(() => {
    setImgError(false);
  }, [image]);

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

  return (
    <div
      className={cn(
        "grid shrink-0 place-items-center rounded-md border border-border/70 bg-muted/40 text-muted-foreground/60 select-none",
        large ? "h-full w-full min-h-[70px]" : "h-9 w-9",
        className
      )}
      title={safeName || "No image"}
    >
      <ImageIcon
        className={cn(
          "shrink-0 text-muted-foreground/50",
          large ? "h-8 w-8 stroke-[1.5]" : "h-4 w-4 stroke-[1.5]"
        )}
      />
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
  const displayVal = value && String(value).trim() !== "" ? value : "—";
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

export interface GalleryItem {
  id: string | number;
  url: string;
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
  const [images, setImages] = useState<GalleryItem[]>(() => {
    const trimmed = typeof value === "string" ? value.trim() : "";
    return trimmed ? [{ id: "primary-1", url: trimmed }] : [];
  });

  useEffect(() => {
    const trimmed = typeof value === "string" ? value.trim() : "";
    if (trimmed) {
      setImages((prev) => {
        if (prev.length === 0 || prev[0]?.url !== trimmed) {
          const others = prev.filter((p) => p.url !== trimmed);
          return [{ id: prev[0]?.id || "primary-1", url: trimmed }, ...others];
        }
        return prev;
      });
    } else {
      setImages([]);
    }
  }, [value]);

  const updateParent = (nextImages: GalleryItem[]) => {
    const primary = nextImages[0];
    onChange?.(primary ? primary.url : "");
  };

  const handleAddImage = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const filesArray = Array.from(fileList);
    const newImgs: GalleryItem[] = filesArray.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url: URL.createObjectURL(file),
    }));
    const next = [...images, ...newImgs];
    setImages(next);
    updateParent(next);
  };

  const handleRemoveImage = (id: string | number) => {
    const next = images.filter((img) => img.id !== id);
    setImages(next);
    updateParent(next);
  };

  const handleSetPrimary = (index: number) => {
    if (index === 0 || index >= images.length) return;
    const selected = images[index];
    const rest = images.filter((_, i) => i !== index);
    const next = [selected, ...rest];
    setImages(next);
    updateParent(next);
  };

  return (
    <FormSection
      title="Product images"
      hint={
        readOnly
          ? "Uploaded images for this catalog item"
          : "Drag & drop or click to upload. First image is used as primary."
      }
    >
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

      {images.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
          {images.map((img, i) => (
            <div
              key={img.id}
              className="group relative aspect-square overflow-hidden rounded-lg border border-border/70 bg-muted/20"
            >
              <img
                src={img.url}
                alt={`Item image ${i + 1}`}
                className="h-full w-full object-cover"
              />
              {i === 0 ? (
                <Badge className="absolute left-1.5 top-1.5 h-5 text-[9px] bg-primary text-primary-foreground font-semibold shadow-sm">
                  PRIMARY
                </Badge>
              ) : !readOnly ? (
                <button
                  type="button"
                  onClick={() => handleSetPrimary(i)}
                  className="absolute left-1.5 top-1.5 text-[9px] font-medium bg-background/90 hover:bg-background text-foreground px-1.5 py-0.5 rounded shadow opacity-0 group-hover:opacity-100 transition"
                >
                  Set Primary
                </button>
              ) : null}
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => handleRemoveImage(img.id)}
                  title="Remove image"
                  className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-background/90 text-destructive opacity-0 shadow transition hover:bg-destructive hover:text-destructive-foreground group-hover:opacity-100"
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
                <span className="text-xs font-medium">Add</span>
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
      ) : readOnly ? (
        <div className="flex flex-col items-center justify-center p-8 rounded-lg border border-dashed border-border/80 bg-muted/10 text-muted-foreground text-center">
          <ImageIcon className="h-10 w-10 stroke-[1.5] text-muted-foreground/40 mb-2" />
          <div className="text-sm font-medium text-foreground">No images uploaded</div>
          <div className="text-xs text-muted-foreground mt-0.5">
            This item does not have any product images attached.
          </div>
        </div>
      ) : null}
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

export type SpareTupleRow = [string, number | string, number | string];

export function SparesManager({
  value,
  spareOptions,
  loadingOptions,
  onChange,
}: {
  value: SpareTupleRow[];
  spareOptions: SearchableOption[];
  loadingOptions?: boolean;
  onChange: (val: SpareTupleRow[]) => void;
}) {
  const spares: SpareTupleRow[] = value && value.length > 0 ? value : [["", "", ""]];

  const handleSelectSpare = (idx: number, val: string, opt?: SearchableOption) => {
    const next: SpareTupleRow[] = spares.map((s, i): SpareTupleRow => {
      if (i === idx) {
        const trimmed = (val || "").trim();
        if (!trimmed) {
          return ["", "", ""];
        }

        const currentQty = s[1];
        const hasValidQty =
          currentQty !== "" &&
          currentQty !== undefined &&
          currentQty !== null &&
          Number(currentQty) > 0;
        const newQty = hasValidQty ? currentQty : 1;

        const currentWarranty = s[2];
        const hasValidWarranty =
          currentWarranty !== "" &&
          currentWarranty !== undefined &&
          currentWarranty !== null;
        let newWarranty: number | string = currentWarranty;
        if (!hasValidWarranty) {
          const optMeta = opt?.meta as Record<string, unknown> | undefined;
          const optWarranty =
            optMeta?.warrantyMonths ??
            optMeta?.warrantyPeriod ??
            optMeta?.warranty;
          newWarranty =
            optWarranty !== undefined &&
            optWarranty !== null &&
            !isNaN(Number(optWarranty))
              ? Number(optWarranty)
              : 12;
        }

        return [trimmed, newQty, newWarranty];
      }
      return s;
    });
    onChange(next);
  };

  const updateSpareCol = (idx: number, colIdx: 1 | 2, val: string | number) => {
    const next: SpareTupleRow[] = spares.map((s, i): SpareTupleRow => {
      if (i === idx) {
        const item: SpareTupleRow = [...s];
        item[colIdx] = val;
        return item;
      }
      return s;
    });
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {spares.map((sp, i) => {
        const hasSpare = Boolean(sp[0] && String(sp[0]).trim());
        return (
          <div key={i} className="grid grid-cols-[2fr_1fr_1fr_auto] gap-2 items-end">
            <Field label="Spare Part">
              <SearchableSelect
                value={(sp[0] as string) || ""}
                placeholder={loadingOptions ? "Loading spares..." : "Select spare part"}
                searchPlaceholder="Search spare part name, SKU..."
                options={spareOptions}
                allowClear
                onChange={(val, opt) => handleSelectSpare(i, val, opt)}
              />
            </Field>
            <Field label="Quantity">
              <Input
                type="number"
                min="1"
                placeholder="Qty"
                value={!hasSpare ? "" : (sp[1] === "" || sp[1] === undefined || sp[1] === null ? "" : sp[1])}
                disabled={!hasSpare}
                onChange={(e) =>
                  updateSpareCol(
                    i,
                    1,
                    e.target.value === "" ? "" : Number(e.target.value)
                  )
                }
              />
            </Field>
            <Field label="Warranty (Months)">
              <Input
                type="number"
                min="0"
                placeholder="Warranty (Months)"
                value={!hasSpare ? "" : (sp[2] === "" || sp[2] === undefined || sp[2] === null ? "" : sp[2])}
                disabled={!hasSpare}
                onChange={(e) =>
                  updateSpareCol(
                    i,
                    2,
                    e.target.value === "" ? "" : Number(e.target.value)
                  )
                }
              />
            </Field>
            <div className="pb-1.5">
              <Button
                variant="ghost"
                size="icon"
                onClick={() =>
                  onChange(spares.filter((_, j) => j !== i))
                }
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </div>
        );
      })}
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          const emptyRow: SpareTupleRow = ["", "", ""];
          onChange([...spares, emptyRow]);
        }}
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
  meta?: Record<string, string | number | boolean | null> | null;
}

export function resolveColorDisplay(
  item?: CatalogColorInput | null,
  colorsMaster?: MasterColorRef[]
): ResolvedColorInfo | null {
  if (!item) return null;

  const parsed = parseColorData(item.color, item.meta || {});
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
