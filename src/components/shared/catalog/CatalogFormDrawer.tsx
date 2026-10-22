import React, { useState, useEffect, useMemo } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field } from "@/components/shared";
import { SearchableSelect } from "./SearchableSelect";
import {
  FormSection,
  ToggleRow,
  ImageGallery,
  SpecsManager,
  SparesManager,
} from "./CatalogPrimitives";
import { useMasterOptions } from "@/features/masters/hooks/useMasterOptions";
import { parseColorData } from "@/types/masters.types";
import type { CatalogFormData, CatalogItemInput } from "@/types/inventory.types";
import { toast } from "sonner";
import { Palette } from "lucide-react";

export interface CatalogFormDrawerProps {
  open: boolean;
  type: "product" | "spare" | "pricing";
  item?: CatalogItemInput | null;
  onClose: () => void;
  onSave: (savedItem: CatalogFormData) => void;
}

function extractName(val: unknown): string {
  if (val === undefined || val === null) return "";
  if (typeof val === "string") return val;
  if (typeof val === "object") {
    const o = val as Record<string, unknown>;
    return String(o.name || o.label || o.title || o.code || "");
  }
  return String(val);
}

export function CatalogFormDrawer({
  open,
  type,
  item,
  onClose,
  onSave,
}: CatalogFormDrawerProps) {
  const [formData, setFormData] = useState<CatalogFormData | null>(null);

  const masterKeysToLoad = useMemo(() => {
    if (!open) return [];
    if (type === "spare") {
      return ["brands", "colors", "taxes", "units"];
    }
    if (type === "product") {
      return [
        "brands",
        "colors",
        "product-categories",
        "taxes",
        "units",
        "spare-parts",
        "warranties",
        "warranty-types",
      ];
    }
    return ["colors"];
  }, [open, type]);

  const {
    brands,
    colors,
    categories,
    taxes,
    units,
    spareParts,
    warranties,
    warrantyTypes,
    loading: loadingOptions,
  } = useMasterOptions(masterKeysToLoad, open);

  useEffect(() => {
    if (open) {
      if (item) {
        const rawSpecs = item.specs;
        let formattedSpecs: Array<[string, string]> = [["", ""]];
        if (Array.isArray(rawSpecs) && rawSpecs.length > 0) {
          formattedSpecs = rawSpecs.map((sp: unknown) => {
            if (Array.isArray(sp)) return [String(sp[0] ?? ""), String(sp[1] ?? "")];
            if (sp && typeof sp === "object") {
              const spObj = sp as Record<string, unknown>;
              return [
                String(spObj.key || spObj.label || spObj.name || ""),
                String(spObj.value || spObj.val || ""),
              ];
            }
            return ["", String(sp ?? "")];
          });
        }

        const rawSpares = item.spares;
        let formattedSpares: Array<[string, number, number]> = [["", 1, 12]];
        if (Array.isArray(rawSpares) && rawSpares.length > 0) {
          formattedSpares = rawSpares.map((sp: unknown) => {
            if (Array.isArray(sp)) {
              return [String(sp[0] || ""), Number(sp[1]) || 1, Number(sp[2]) || 12];
            }
            if (sp && typeof sp === "object") {
              const spObj = sp as Record<string, unknown>;
              return [
                String(spObj.name || spObj.sparePartName || spObj.label || ""),
                Number(spObj.quantity || spObj.qty || 1),
                Number(spObj.warrantyMonths || spObj.warranty || 12),
              ];
            }
            return [String(sp || ""), 1, 12];
          });
        }

        // Color resolution
        const { id: cId, code: cCode, name: cName, hex: cHex } = parseColorData(item.color, item as unknown as Record<string, unknown>);
        const matchedColor = colors.find(
          (c) =>
            (cId && c.id === cId) ||
            (cCode && c.code && c.code.toLowerCase() === cCode.toLowerCase()) ||
            (cName && c.name && c.name.toLowerCase() === cName.toLowerCase()) ||
            (cHex && c.color && c.color.toLowerCase() === cHex.toLowerCase()) ||
            (item.color && (c.id === item.color || c.name?.toLowerCase() === String(item.color).toLowerCase()))
        );
        const resolvedColor = matchedColor?.name || cName || (cHex && !cHex.startsWith("#") ? cHex : "");
        const resolvedColorHex = matchedColor?.color || cHex || "";
        const resolvedColorCode = matchedColor?.code || cCode || "";
        const resolvedColorId = matchedColor?.id || cId || "";

        // Warranty resolution
        const rawWrt = extractName(item.warranty) || (item.warrantyMonths ? `${item.warrantyMonths} Months` : "");
        const matchedWrt = rawWrt ? warranties.find(
          (w) =>
            w.name?.toLowerCase() === rawWrt.toLowerCase() ||
            w.id === item.warranty ||
            w.id === item.warrantyId ||
            w.code === item.warranty ||
            (item.warrantyMonths !== undefined && item.warrantyMonths !== null && item.warrantyMonths !== "" && w.meta?.warrantyMonths !== undefined && Number(w.meta.warrantyMonths) === Number(item.warrantyMonths))
        ) : undefined;
        const resolvedWarranty = matchedWrt?.name || (typeof item.warranty === "string" && item.warranty ? item.warranty : (item.warrantyMonths ? `${item.warrantyMonths} Months` : ""));
        const resolvedWarrantyId = matchedWrt?.id || item.warrantyId;
        const resolvedWarrantyMonths: string | number =
          matchedWrt?.meta?.warrantyMonths !== undefined && matchedWrt?.meta?.warrantyMonths !== null
            ? Number(matchedWrt.meta.warrantyMonths)
            : item.warrantyMonths !== undefined && item.warrantyMonths !== null && item.warrantyMonths !== ""
            ? Number(item.warrantyMonths)
            : "";

        // Warranty type resolution
        const rawWty = extractName(item.warrantyType);
        const matchedWty = rawWty ? warrantyTypes.find(
          (wt) =>
            wt.name?.toLowerCase() === rawWty.toLowerCase() ||
            wt.id === item.warrantyType ||
            wt.id === item.warrantyTypeId ||
            wt.code === item.warrantyType
        ) : undefined;
        const resolvedWarrantyType = matchedWty?.name || (typeof item.warrantyType === "string" && item.warrantyType ? item.warrantyType : "");
        const resolvedWarrantyTypeId = matchedWty?.id || item.warrantyTypeId;

        // Brand resolution
        const rawBrand = extractName(item.brand);
        const matchedBrand = brands.find(
          (b) =>
            b.name?.toLowerCase() === rawBrand.toLowerCase() ||
            b.id === rawBrand ||
            b.id === item.brandId ||
            b.code === rawBrand
        );
        const resolvedBrand = matchedBrand?.name || (rawBrand !== "—" ? rawBrand : "");
        const resolvedBrandId = matchedBrand?.id || item.brandId;

        // Category resolution
        const rawCat = extractName(item.category);
        const matchedCat = type === "product" ? categories.find(
          (c) =>
            c.name?.toLowerCase() === rawCat.toLowerCase() ||
            c.id === rawCat ||
            c.id === item.categoryId ||
            c.code === rawCat
        ) : undefined;
        const resolvedCat = matchedCat?.name || (rawCat !== "—" ? rawCat : (item.categoryName && item.categoryName !== "—" ? item.categoryName : ""));
        const resolvedCatId = matchedCat?.id || item.categoryId;

        // Tax resolution
        const rawTax = extractName(item.tax);
        const matchedTax = taxes.find(
          (t) =>
            t.name?.toLowerCase() === rawTax.toLowerCase() ||
            t.id === rawTax ||
            t.id === item.taxId ||
            (item.taxRate && t.rate === Number(item.taxRate))
        );
        const resolvedTax = matchedTax?.name || (rawTax !== "—" ? rawTax : "");
        const resolvedTaxId = matchedTax?.id || item.taxId;
        const resolvedTaxRate = matchedTax?.rate ?? item.taxRate;

        // UoM resolution
        const rawUom = extractName(item.uom || item.unit);
        const matchedUom = units.find(
          (u) =>
            u.name?.toUpperCase() === rawUom.toUpperCase() ||
            u.id === rawUom ||
            u.id === item.unitId
        );
        const resolvedUom = matchedUom?.name || (rawUom !== "—" ? rawUom : "");
        const resolvedUnitId = matchedUom?.id || item.unitId;

        // Parent product resolution
        const rawParent = extractName(item.parentProduct);
        const resolvedParent = (rawParent !== "—" ? rawParent : "") || (item.productName && item.productName !== "—" ? item.productName : "");
        const resolvedParentId = item.productId || item.parentProductId;

        setFormData({
          ...item,
          name: item.name || "",
          code: item.code || item.id,
          sku: item.sku && item.sku !== "—" ? item.sku : "",
          barcodeOption: item.barcodeOption || "auto",
          barcode: item.barcode || "",
          image: item.image || "",
          images: Array.isArray(item.images) ? item.images : undefined,
          brand: resolvedBrand,
          brandId: resolvedBrandId || undefined,
          category: resolvedCat,
          categoryId: resolvedCatId || undefined,
          color: resolvedColor,
          colorName: resolvedColor,
          colorId: resolvedColorId,
          colorHex: resolvedColorHex,
          colorCode: resolvedColorCode,
          tax: resolvedTax,
          taxId: resolvedTaxId || undefined,
          taxRate: resolvedTaxRate !== null && resolvedTaxRate !== undefined ? resolvedTaxRate : undefined,
          uom: resolvedUom,
          unitId: resolvedUnitId || undefined,
          parentProduct: resolvedParent,
          productName: resolvedParent,
          productId: resolvedParentId || undefined,
          warranty: resolvedWarranty,
          warrantyId: resolvedWarrantyId || undefined,
          warrantyMonths: resolvedWarrantyMonths,
          warrantyType: resolvedWarrantyType,
          warrantyTypeId: resolvedWarrantyTypeId || undefined,
          mrp: item.mrp !== undefined && item.mrp !== null ? item.mrp : "",
          price: item.price !== undefined && item.price !== null ? item.price : (item.sell !== undefined && item.sell !== null ? item.sell : ""),
          sell: item.price !== undefined && item.price !== null ? item.price : (item.sell !== undefined && item.sell !== null ? item.sell : ""),
          cost: item.cost !== undefined && item.cost !== null ? item.cost : "",
          stock: item.stock !== undefined && item.stock !== null ? item.stock : "",
          reorder: item.reorder !== undefined && item.reorder !== null ? item.reorder : (item.reorderLevel !== undefined && item.reorderLevel !== null ? item.reorderLevel : ""),
          allowNegative: Boolean(item.allowNegative),
          specs: formattedSpecs,
          spares: formattedSpares,
          referralRewardType: item.referralRewardType || "Fixed Amount",
          referralRewardValue: item.referralRewardValue ?? 0,
          renewalMonths: item.renewalMonths ?? "",
          renewalType: item.renewalType || "",
          status: item.status || "Active",
          labor: item.labor !== undefined && item.labor !== null ? item.labor : (item.price ?? 0),
          visit: item.visit ?? 0,
          gst: item.gst ?? 18,
          order: item.order !== undefined && item.order !== null ? item.order : (item.displayOrder ?? 10),
          displayOrder: item.displayOrder !== undefined && item.displayOrder !== null ? item.displayOrder : (item.order ?? 10),
        });
      } else {
        // Initial values for ADD mode
        if (type === "product") {
          const randomCode = `PRD-${Math.floor(100 + Math.random() * 900)}`;
          setFormData({
            id: randomCode,
            code: randomCode,
            name: "",
            sku: "",
            barcodeOption: "auto",
            barcode: "",
            brand: "",
            brandId: undefined,
            category: "",
            categoryId: undefined,
            color: "",
            colorId: undefined,
            colorHex: undefined,
            description: "",
            status: "Active",
            image:
              "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80",
            mrp: "",
            price: "",
            sell: "",
            cost: "",
            tax: "",
            taxId: undefined,
            taxRate: undefined,
            hsn: "",
            uom: "",
            unitId: undefined,
            stock: "",
            reorder: "",
            reorderLevel: "",
            allowNegative: false,
            specs: [["", ""]],
            spares: [["", 1, 12]],
            warranty: "",
            warrantyId: undefined,
            warrantyMonths: "",
            warrantyType: "",
            warrantyTypeId: undefined,
            referralRewardType: "Fixed Amount",
            referralRewardValue: 0,
          });
        } else if (type === "spare") {
          const randomCode = `SP-${Math.floor(200 + Math.random() * 900)}`;
          setFormData({
            id: randomCode,
            code: randomCode,
            name: "",
            sku: "",
            barcodeOption: "auto",
            barcode: "",
            brand: "",
            brandId: undefined,
            color: "",
            colorId: undefined,
            colorHex: undefined,
            parentProduct: "",
            productName: "",
            productId: undefined,
            category: "",
            categoryName: "",
            categoryId: undefined,
            description: "",
            status: "Active",
            image:
              "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600&auto=format&fit=crop&q=80",
            mrp: "",
            price: "",
            sell: "",
            cost: "",
            tax: "",
            taxId: undefined,
            taxRate: undefined,
            hsn: "",
            uom: "",
            unitId: undefined,
            stock: "",
            reorder: "",
            reorderLevel: "",
            allowNegative: false,
            specs: [["", ""]],
            renewalMonths: "",
            renewalType: "",
          });
        } else if (type === "pricing") {
          const randomCode = `SVC-${Math.floor(10 + Math.random() * 90)}`;
          setFormData({
            id: randomCode,
            code: randomCode,
            name: "",
            order: 10,
            displayOrder: 10,
            labor: 0,
            price: 0,
            sell: 0,
            visit: 0,
            gst: 18,
            color: "#3B82F6",
            description: "",
            status: "Active",
          });
        }
      }
    }
  }, [open, item, type, colors, warranties, warrantyTypes, brands, categories, taxes, units]);

  const generatedBarcode = useMemo(() => {
    if (formData?.barcode && formData?.barcodeOption !== "auto") return formData.barcode;
    const randomDigits = Math.floor(100000000000 + Math.random() * 900000000000);
    return `BC${randomDigits}`;
  }, [formData?.barcode, formData?.barcodeOption]);

  if (!formData) return null;

  const isEdit = Boolean(item?.id);
  const isProductish = type === "product" || type === "spare";

  const barcodeOption = formData.barcodeOption || "auto";
  const currentBarcode =
    formData.barcode || (barcodeOption === "manual" ? "" : generatedBarcode);

  const mrp = formData.mrp ?? "";
  const sellPrice = formData.price ?? formData.sell ?? "";
  const cost = formData.cost ?? "";

  const handleSave = () => {
    if (!formData.name || !formData.name.trim()) {
      toast.error("Name is required");
      return;
    }

    const reorderVal =
      formData.reorder !== "" && formData.reorder !== undefined
        ? Number(formData.reorder)
        : formData.reorderLevel !== "" && formData.reorderLevel !== undefined
        ? Number(formData.reorderLevel)
        : undefined;

    const cleanSpares = Array.isArray(formData.spares)
      ? formData.spares.filter((sp: unknown) => {
          if (Array.isArray(sp)) return sp[0] && String(sp[0]).trim() !== "";
          if (sp && typeof sp === "object") {
            const spObj = sp as Record<string, unknown>;
            return Boolean(spObj.name || spObj.sparePartName || spObj.id);
          }
          return Boolean(sp);
        })
      : [];

    const cleanSpecs = Array.isArray(formData.specs)
      ? formData.specs.filter((s: unknown) => {
          if (Array.isArray(s)) return s[0] && String(s[0]).trim() !== "";
          if (s && typeof s === "object") {
            const sObj = s as Record<string, unknown>;
            return Boolean(sObj.key || sObj.name || sObj.label);
          }
          return Boolean(s);
        })
      : [];

    const resolvedUnitId =
      formData.unitId ||
      units.find((u) => u.name?.toUpperCase() === String(formData.uom || "").toUpperCase())?.id ||
      (isProductish && units.length > 0 ? units[0]?.id : undefined);

    const effectivePrice =
      type === "pricing"
        ? (formData.price !== "" && formData.price !== undefined && formData.price !== null
            ? Number(formData.price)
            : formData.labor !== "" && formData.labor !== undefined && formData.labor !== null
            ? Number(formData.labor)
            : 0)
        : (sellPrice !== "" ? Number(sellPrice) : 0);

    const effectiveOrder =
      formData.order !== "" && formData.order !== undefined && formData.order !== null
        ? Number(formData.order)
        : formData.displayOrder !== "" && formData.displayOrder !== undefined && formData.displayOrder !== null
        ? Number(formData.displayOrder)
        : 10;

    const payload = {
      ...formData,
      unitId: resolvedUnitId,
      barcode: currentBarcode,
      barcodeOption,
      price: effectivePrice,
      sell: effectivePrice,
      labor: type === "pricing" ? effectivePrice : formData.labor,
      order: effectiveOrder,
      displayOrder: effectiveOrder,
      mrp: formData.mrp !== "" && formData.mrp !== undefined && formData.mrp !== null ? Number(formData.mrp) : undefined,
      cost: formData.cost !== "" && formData.cost !== undefined && formData.cost !== null ? Number(formData.cost) : undefined,
      stock: formData.stock !== "" && formData.stock !== undefined && formData.stock !== null ? Number(formData.stock) : undefined,
      reorder: reorderVal,
      reorderLevel: reorderVal,
      allowNegative: Boolean(formData.allowNegative ?? formData.negativeStockAllowed),
      negativeStockAllowed: Boolean(formData.allowNegative ?? formData.negativeStockAllowed),
      spares: cleanSpares,
      specs: cleanSpecs,
      renewalMonths:
        formData.renewalMonths !== "" && formData.renewalMonths !== undefined && formData.renewalMonths !== null
          ? Number(formData.renewalMonths)
          : undefined,
      renewalType: formData.renewalType || undefined,
    };
    onSave(payload);
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-3xl overflow-y-auto p-0 bg-background border-l">
        {/* Sticky Header matching Masters Drawer */}
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur flex justify-between items-center">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {isEdit ? "Edit" : "New"} ·{" "}
              {type === "product"
                ? "Product"
                : type === "spare"
                ? "Spare Part"
                : "Service Pricing"}
            </div>
            <h2 className="mt-1 text-lg font-bold text-foreground">
              {isEdit
                ? formData.name
                : `Add New ${
                    type === "product"
                      ? "Product"
                      : type === "spare"
                      ? "Spare Part"
                      : "Service Pricing"
                  }`}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSave}>
              {isEdit ? "Save Changes" : "Create Item"}
            </Button>
          </div>
        </div>

        <div className="px-6 py-5">
          {isProductish ? (
            <Tabs defaultValue="basics">
              <TabsList className="w-full justify-start overflow-x-auto h-auto py-1 flex-nowrap shrink-0 scrollbar-none">
                <TabsTrigger value="basics">Basics</TabsTrigger>
                <TabsTrigger value="media">Images</TabsTrigger>
                {type === "product" && (
                  <TabsTrigger value="pricing">Pricing & Tax</TabsTrigger>
                )}
                {type === "product" && (
                  <TabsTrigger value="inventory">Inventory</TabsTrigger>
                )}
                {type === "product" && (
                  <TabsTrigger value="specs">Specs & Warranty</TabsTrigger>
                )}
                {type === "product" && (
                  <TabsTrigger value="referral">Referral</TabsTrigger>
                )}

                {type === "spare" && (
                  <TabsTrigger value="pricing">Pricing & Stock</TabsTrigger>
                )}
                {type === "spare" && (
                  <TabsTrigger value="inventory">Inventory</TabsTrigger>
                )}
                {type === "spare" && (
                  <TabsTrigger value="specs">Specs & Renewal Period</TabsTrigger>
                )}
              </TabsList>

              {/* ────────────────── BASICS TAB ────────────────── */}
              <TabsContent value="basics" className="mt-4 space-y-4">
                {type === "product" ? (
                  <FormSection
                    title="Product identity"
                    hint="Core naming and classification"
                  >
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="SKU" required>
                        <Input
                          placeholder="AP-X7-8L"
                          value={formData.sku || ""}
                          onChange={(e) =>
                            setFormData({ ...formData, sku: e.target.value })
                          }
                        />
                      </Field>
                      <Field label="Code / ID">
                        <Input
                          value={formData.code || formData.id}
                          disabled
                          className="bg-muted font-mono"
                        />
                      </Field>
                    </div>

                    <Field label="Product name" required>
                      <Input
                        placeholder="AquaPure X7"
                        value={formData.name || ""}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                      />
                    </Field>

                    <div className="grid grid-cols-2 gap-3 border-t pt-3 mt-3">
                      <Field label="Barcode Assignment">
                        <Select
                          value={barcodeOption}
                          onValueChange={(val: "auto" | "manual") => {
                            setFormData((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    barcodeOption: val,
                                    barcode: val === "auto" ? generatedBarcode : "",
                                  }
                                : null
                            );
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="auto">
                              Auto Generate (Unique ERP Code)
                            </SelectItem>
                            <SelectItem value="manual">
                              Enter Manually (Manufacturer Barcode)
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Barcode Value" required>
                        <Input
                          value={currentBarcode}
                          onChange={(e) =>
                            setFormData({ ...formData, barcode: e.target.value })
                          }
                          disabled={barcodeOption === "auto"}
                          placeholder={
                            barcodeOption === "auto"
                              ? "ERP Auto-generated"
                              : "Enter manufacturer UPC/EAN"
                          }
                        />
                      </Field>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <Field label="Brand" required>
                        <SearchableSelect
                          value={formData.brand || ""}
                          placeholder={
                            loadingOptions ? "Loading brands..." : "Select brand"
                          }
                          searchPlaceholder="Search brand..."
                          loading={loadingOptions}
                          options={brands}
                          onChange={(val, opt) => {
                            setFormData({
                              ...formData,
                              brand: val,
                              brandId: opt?.id,
                            });
                          }}
                        />
                      </Field>

                      <Field label="Category" required>
                        <SearchableSelect
                          value={formData.category || ""}
                          placeholder={
                            loadingOptions
                              ? "Loading categories..."
                              : "Select category"
                          }
                          searchPlaceholder="Search category..."
                          loading={loadingOptions}
                          options={categories}
                          onChange={(val, opt) => {
                            setFormData({
                              ...formData,
                              category: val,
                              categoryId: opt?.id,
                            });
                          }}
                        />
                      </Field>

                      <Field label="Color (Optional)">
                        <Select
                          value={
                            (() => {
                              const raw = formData.color;
                              const rawId = formData.colorId;
                              if (!raw && !rawId) return "";
                              const matched = colors.find(
                                (c) =>
                                  (rawId && c.id === rawId) ||
                                  (raw && (c.name?.toLowerCase() === String(raw).toLowerCase() || c.id === raw))
                              );
                              return matched?.name || (raw ? String(raw) : "");
                            })()
                          }
                          onValueChange={(val) => {
                            if (val === "__NONE__" || !val) {
                              setFormData({
                                ...formData,
                                color: "",
                                colorName: "",
                                colorId: "",
                                colorHex: "",
                                colorCode: "",
                              });
                            } else {
                              const matched = colors.find((c) => c.name === val || c.id === val);
                              setFormData({
                                ...formData,
                                color: val,
                                colorName: matched?.name || val,
                                colorId: matched?.id || "",
                                colorHex: matched?.color || "",
                                colorCode: matched?.code || "",
                              });
                            }
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue
                              placeholder={
                                loadingOptions ? "Loading colors..." : "Select color"
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__NONE__">— None —</SelectItem>
                            {colors.map((c) => (
                              <SelectItem key={c.id || c.name} value={c.name}>
                                <div className="flex items-center gap-2">
                                  {c.color && (
                                    <span
                                      className="h-2.5 w-2.5 rounded-full border border-border/80 shadow-xs shrink-0"
                                      style={{ backgroundColor: c.color }}
                                    />
                                  )}
                                  <span>{c.name}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                    </div>

                    <Field label="Short description">
                      <Textarea
                        rows={3}
                        value={formData.description || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            description: e.target.value,
                          })
                        }
                        placeholder="Marketing tagline shown on cards and quotes"
                      />
                    </Field>

                    <ToggleRow
                      label="Active"
                      checked={formData.status === "Active"}
                      onChange={(checked) =>
                        setFormData({
                          ...formData,
                          status: checked ? "Active" : "Inactive",
                        })
                      }
                    />
                  </FormSection>
                ) : (
                  <FormSection
                    title="Spare Part Identity"
                    hint="Core identity and classification"
                  >
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="SKU" required>
                        <Input
                          placeholder="e.g. SP-RO-75"
                          value={formData.sku || ""}
                          onChange={(e) =>
                            setFormData({ ...formData, sku: e.target.value })
                          }
                        />
                      </Field>
                      <Field label="Code / ID">
                        <Input
                          value={formData.code || formData.id}
                          disabled
                          className="bg-muted font-mono"
                        />
                      </Field>
                    </div>

                    <Field label="Spare Part Name" required>
                      <Input
                        placeholder="e.g. RO Membrane 75GPD"
                        value={formData.name || ""}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                      />
                    </Field>

                    <div className="grid grid-cols-2 gap-3 border-t pt-3 mt-3">
                      <Field label="Barcode Assignment">
                        <Select
                          value={barcodeOption}
                          onValueChange={(val: "auto" | "manual") => {
                            setFormData((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    barcodeOption: val,
                                    barcode: val === "auto" ? generatedBarcode : "",
                                  }
                                : null
                            );
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="auto">
                              Auto Generate (Unique ERP Code)
                            </SelectItem>
                            <SelectItem value="manual">
                              Enter Manually (Manufacturer Barcode)
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Barcode Value" required>
                        <Input
                          value={currentBarcode}
                          onChange={(e) =>
                            setFormData({ ...formData, barcode: e.target.value })
                          }
                          disabled={barcodeOption === "auto"}
                          placeholder={
                            barcodeOption === "auto"
                              ? "ERP Auto-generated"
                              : "Enter manufacturer UPC/EAN"
                          }
                        />
                      </Field>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Brand (Optional)">
                        <SearchableSelect
                          value={formData.brand || ""}
                          placeholder={
                            loadingOptions ? "Loading brands..." : "Select brand"
                          }
                          searchPlaceholder="Search brand..."
                          loading={loadingOptions}
                          options={brands}
                          allowClear
                          onChange={(val, opt) => {
                            setFormData({
                              ...formData,
                              brand: val,
                              brandId: opt?.id,
                            });
                          }}
                        />
                      </Field>

                      <Field label="Color (Optional)">
                        <Select
                          value={
                            (() => {
                              const raw = formData.color;
                              const rawId = formData.colorId;
                              if (!raw && !rawId) return "";
                              const matched = colors.find(
                                (c) =>
                                  (rawId && c.id === rawId) ||
                                  (raw && (c.name?.toLowerCase() === String(raw).toLowerCase() || c.id === raw))
                              );
                              return matched?.name || (raw ? String(raw) : "");
                            })()
                          }
                          onValueChange={(val) => {
                            if (val === "__NONE__" || !val) {
                              setFormData({
                                ...formData,
                                color: "",
                                colorName: "",
                                colorId: "",
                                colorHex: "",
                                colorCode: "",
                              });
                            } else {
                              const matched = colors.find((c) => c.name === val || c.id === val);
                              setFormData({
                                ...formData,
                                color: val,
                                colorName: matched?.name || val,
                                colorId: matched?.id || "",
                                colorHex: matched?.color || "",
                                colorCode: matched?.code || "",
                              });
                            }
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue
                              placeholder={
                                loadingOptions
                                  ? "Loading colors..."
                                  : "Select color"
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__NONE__">— None —</SelectItem>
                            {colors.map((c) => (
                              <SelectItem key={c.id || c.name} value={c.name}>
                                <div className="flex items-center gap-2">
                                  {c.color && (
                                    <span
                                      className="h-2.5 w-2.5 rounded-full border border-border/80 shadow-xs shrink-0"
                                      style={{ backgroundColor: c.color }}
                                    />
                                  )}
                                  <span>{c.name}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Parent / Compatible Product">
                        <Input
                          placeholder="e.g. RO Water Purifier Pro"
                          value={formData.parentProduct || formData.productName || ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              parentProduct: e.target.value,
                              productName: e.target.value,
                            })
                          }
                        />
                      </Field>

                      <Field label="Category (Optional)">
                        <Input
                          placeholder="e.g. Filtration"
                          value={formData.category || formData.categoryName || ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              category: e.target.value,
                              categoryName: e.target.value,
                            })
                          }
                        />
                      </Field>
                    </div>

                    <Field label="Short description">
                      <Textarea
                        rows={3}
                        value={formData.description || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            description: e.target.value,
                          })
                        }
                        placeholder="Describe the spare part"
                      />
                    </Field>

                    <ToggleRow
                      label="Active"
                      checked={formData.status === "Active"}
                      onChange={(checked) =>
                        setFormData({
                          ...formData,
                          status: checked ? "Active" : "Inactive",
                        })
                      }
                    />
                  </FormSection>
                )}
              </TabsContent>

              {/* ────────────────── IMAGES TAB ────────────────── */}
              <TabsContent value="media" className="mt-4">
                <ImageGallery
                  value={formData.image}
                  onChange={(img) => setFormData({ ...formData, image: img })}
                />
              </TabsContent>

              {/* ────────────────── PRICING TAB ────────────────── */}
              <TabsContent value="pricing" className="mt-4 space-y-4">
                <FormSection
                  title="Pricing"
                  hint="MRP, selling price and cost drive margins and quotes"
                >
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="MRP (₹)" required>
                      <Input
                        type="number"
                        placeholder="e.g. 22500"
                        value={mrp}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            mrp:
                              e.target.value === ""
                                ? ""
                                : Number(e.target.value),
                          })
                        }
                      />
                    </Field>
                    <Field label="Selling Price (₹)" required>
                      <Input
                        type="number"
                        placeholder="e.g. 18500"
                        value={sellPrice}
                        onChange={(e) => {
                          const v =
                            e.target.value === ""
                              ? ""
                              : Number(e.target.value);
                          setFormData({ ...formData, price: v, sell: v });
                        }}
                      />
                    </Field>
                    <Field label="Cost (₹)" required={type === "product"}>
                      <Input
                        type="number"
                        placeholder="e.g. 12200"
                        value={cost}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            cost:
                              e.target.value === ""
                                ? ""
                                : Number(e.target.value),
                          })
                        }
                      />
                    </Field>
                  </div>
                  <div className="rounded-md border bg-muted/20 p-3 text-xs">
                    Estimated margin:{" "}
                    <span className="font-semibold text-emerald-600">
                      {sellPrice !== "" && cost !== ""
                        ? `₹${(
                            Number(sellPrice) - Number(cost)
                          ).toLocaleString("en-IN")}`
                        : "—"}
                    </span>{" "}
                    ·{" "}
                    {Number(sellPrice) > 0 && cost !== ""
                      ? Math.round(
                          ((Number(sellPrice) - Number(cost)) /
                            Number(sellPrice)) *
                            100
                        )
                      : 0}
                    %
                  </div>
                </FormSection>

                <FormSection title="Tax & HSN">
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="Tax slab" required>
                      <Select
                        value={formData.tax || ""}
                        onValueChange={(val) => {
                          const matched = taxes.find((t) => t.name === val);
                          setFormData({
                            ...formData,
                            tax: val,
                            taxId: matched?.id,
                            taxRate: matched?.rate,
                          });
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={
                              loadingOptions
                                ? "Loading tax slabs..."
                                : "Select tax slab"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {taxes.map((t) => (
                            <SelectItem key={t.id || t.name} value={t.name}>
                              {t.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>

                    <Field label="HSN code">
                      <Input
                        placeholder="e.g. 8421"
                        value={formData.hsn || ""}
                        onChange={(e) =>
                          setFormData({ ...formData, hsn: e.target.value })
                        }
                      />
                    </Field>

                    <Field label="UoM">
                      <Select
                        value={formData.uom || ""}
                        onValueChange={(val) => {
                          const matched = units.find((u) => u.name === val);
                          setFormData({
                            ...formData,
                            uom: val,
                            unitId: matched?.id,
                          });
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={
                              loadingOptions
                                ? "Loading units..."
                                : "Select UoM"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {units.map((u) => (
                            <SelectItem key={u.id || u.name} value={u.name}>
                              {u.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                </FormSection>
              </TabsContent>

              {/* ────────────────── INVENTORY TAB ────────────────── */}
              <TabsContent value="inventory" className="mt-4 space-y-4">
                <FormSection
                  title="Inventory"
                  hint="Opening stock and reorder configuration"
                >
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Opening stock">
                      <Input
                        type="number"
                        placeholder="0"
                        value={formData.stock ?? ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            stock:
                              e.target.value === ""
                                ? ""
                                : Number(e.target.value),
                          })
                        }
                      />
                    </Field>
                    <Field label="Reorder level">
                      <Input
                        type="number"
                        placeholder="e.g. 5"
                        value={formData.reorderLevel ?? formData.reorder ?? ""}
                        onChange={(e) => {
                          const val = e.target.value === "" ? "" : Number(e.target.value);
                          setFormData({
                            ...formData,
                            reorder: val,
                            reorderLevel: val,
                          });
                        }}
                      />
                    </Field>
                  </div>
                  <ToggleRow
                    label="Allow negative stock"
                    checked={Boolean(formData.allowNegative ?? formData.negativeStockAllowed)}
                    onChange={(checked) =>
                      setFormData({
                        ...formData,
                        allowNegative: checked,
                        negativeStockAllowed: checked,
                      })
                    }
                  />
                </FormSection>
              </TabsContent>

              {/* ────────────────── SPECS TAB ────────────────── */}
              <TabsContent value="specs" className="mt-4 space-y-4">
                <FormSection
                  title="Specifications"
                  hint="Repeatable key-value pairs shown on quotes and product page"
                >
                  <SpecsManager
                    value={formData.specs || []}
                    onChange={(s) => setFormData({ ...formData, specs: s })}
                  />
                </FormSection>

                {type === "product" ? (
                  <>
                    <FormSection
                      title="Spare Parts"
                      hint="Select compatible spare parts, quantities and warranty coverage for this product"
                    >
                      <SparesManager
                        value={formData.spares || []}
                        spareOptions={spareParts}
                        loadingOptions={loadingOptions}
                        onChange={(s) => setFormData({ ...formData, spares: s })}
                      />
                    </FormSection>

                    <FormSection
                      title="Warranty"
                      hint="Standard coverage duration and classification"
                    >
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Warranty">
                          <SearchableSelect
                            value={formData.warranty || ""}
                            placeholder={
                              loadingOptions
                                ? "Loading warranties..."
                                : "Select warranty"
                            }
                            searchPlaceholder="Search warranty plan..."
                            loading={loadingOptions}
                            options={warranties}
                            allowClear
                            onChange={(val, opt) => {
                              const months = opt?.meta?.warrantyMonths;
                              let numMonths: number | undefined = undefined;
                              if (months !== undefined && months !== null && months !== "") {
                                numMonths = Number(months);
                              } else if (val) {
                                const match = val.match(
                                  /(\d+)\s*(year|yr|month|mo)/i
                                );
                                if (match) {
                                  const num = Number(match[1]);
                                  numMonths = match[2]
                                    .toLowerCase()
                                    .startsWith("y")
                                    ? num * 12
                                    : num;
                                }
                              }
                              setFormData({
                                ...formData,
                                warranty: val,
                                warrantyId: opt?.id,
                                warrantyMonths: numMonths,
                              });
                            }}
                          />
                        </Field>

                        <Field label="Warranty Type">
                          <SearchableSelect
                            value={formData.warrantyType || ""}
                            placeholder={
                              loadingOptions
                                ? "Loading warranty types..."
                                : "Select warranty type"
                            }
                            searchPlaceholder="Search warranty type..."
                            loading={loadingOptions}
                            options={warrantyTypes}
                            allowClear
                            onChange={(val, opt) => {
                              setFormData({
                                ...formData,
                                warrantyType: val,
                                warrantyTypeId: opt?.id,
                              });
                            }}
                          />
                        </Field>
                      </div>
                    </FormSection>
                  </>
                ) : (
                  <FormSection
                    title="Renewal Period"
                    hint="Configure replacement and usage lifecycle"
                  >
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Renewal Period (months)">
                        <Input
                          type="number"
                          placeholder="e.g. 6"
                          value={formData.renewalMonths ?? ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              renewalMonths:
                                e.target.value === ""
                                  ? ""
                                  : Number(e.target.value),
                            })
                          }
                        />
                      </Field>
                      <Field label="Renewal Type">
                        <Select
                          value={formData.renewalType || ""}
                          onValueChange={(val) =>
                            setFormData({
                              ...formData,
                              renewalType: val === "none" ? "" : val,
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select renewal type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">— None —</SelectItem>
                            {["Time-based", "Usage-based"].map((t) => (
                              <SelectItem key={t} value={t}>
                                {t}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                    </div>
                  </FormSection>
                )}
              </TabsContent>

              {/* ────────────────── REFERRAL TAB (PRODUCT ONLY) ────────────────── */}
              {type === "product" && (
                <TabsContent value="referral" className="mt-4">
                  <FormSection
                    title="Referral Settings"
                    hint="Configure referral reward details for this product"
                  >
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Reward Type" required>
                        <Select
                          value={formData.referralRewardType || "Fixed Amount"}
                          onValueChange={(val) =>
                            setFormData({
                              ...formData,
                              referralRewardType: val,
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Fixed Amount">
                              Fixed Amount
                            </SelectItem>
                            <SelectItem value="Percentage">
                              Percentage (%)
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </Field>

                      <Field
                        label={
                          (formData.referralRewardType || "Fixed Amount") ===
                          "Percentage"
                            ? "Reward Value (%)"
                            : "Reward Value (₹)"
                        }
                        required
                      >
                        <div className="relative">
                          {(formData.referralRewardType || "Fixed Amount") !==
                            "Percentage" && (
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                              ₹
                            </span>
                          )}
                          <Input
                            type="number"
                            className={
                              (formData.referralRewardType || "Fixed Amount") !==
                              "Percentage"
                                ? "pl-7"
                                : "pr-7"
                            }
                            value={
                              formData.referralRewardValue !== undefined
                                ? formData.referralRewardValue
                                : ""
                            }
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                referralRewardValue: Number(e.target.value),
                              })
                            }
                            placeholder="0"
                          />
                          {(formData.referralRewardType || "Fixed Amount") ===
                            "Percentage" && (
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                              %
                            </span>
                          )}
                        </div>
                      </Field>
                    </div>
                  </FormSection>
                </TabsContent>
              )}
            </Tabs>
          ) : (
            /* ────────────────── SERVICE PRICING FORM ────────────────── */
            <FormSection
              title="Service Type Configuration"
              hint="Standard pricing, display and taxation rules"
            >
              <div className="grid grid-cols-3 gap-3">
                <Field label="Service ID">
                  <Input
                    value={formData.code || formData.id}
                    disabled
                    className="bg-muted font-mono"
                  />
                </Field>
                <Field label="Service Name" required>
                  <Input
                    placeholder="e.g. Standard Installation"
                    value={formData.name || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                  />
                </Field>
                <Field label="Display Order">
                  <Input
                    type="number"
                    placeholder="10"
                    value={formData.order ?? formData.displayOrder ?? 10}
                    onChange={(e) => {
                      const val = e.target.value === "" ? 10 : Number(e.target.value);
                      setFormData({
                        ...formData,
                        order: val,
                        displayOrder: val,
                      });
                    }}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Standard Price (₹)" required>
                  <Input
                    type="number"
                    value={formData.labor ?? formData.price ?? 0}
                    onChange={(e) => {
                      const val = e.target.value === "" ? 0 : Number(e.target.value);
                      setFormData({
                        ...formData,
                        labor: val,
                        price: val,
                      });
                    }}
                  />
                </Field>
                <Field label="Color Theme">
                  <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
                    <Palette className="h-4 w-4 text-muted-foreground" />
                    <input
                      type="color"
                      value={formData.color || "#3B82F6"}
                      onChange={(e) =>
                        setFormData({ ...formData, color: e.target.value })
                      }
                      className="h-6 w-10 cursor-pointer bg-transparent"
                    />
                    <Input
                      value={formData.color || "#3B82F6"}
                      onChange={(e) =>
                        setFormData({ ...formData, color: e.target.value })
                      }
                      className="h-7 border-0 bg-transparent p-0 text-xs font-mono"
                    />
                  </div>
                </Field>
              </div>

              <Field label="Description">
                <Textarea
                  rows={3}
                  placeholder="Describe standard scope of service"
                  value={formData.description || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      description: e.target.value,
                    })
                  }
                />
              </Field>

              <div className="flex items-center justify-between rounded-md border bg-muted/20 p-3 h-[46px] w-[50%]">
                <div className="text-sm font-medium">Active</div>
                <Switch
                  checked={formData.status === "Active"}
                  onCheckedChange={(checked) =>
                    setFormData({
                      ...formData,
                      status: checked ? "Active" : "Inactive",
                    })
                  }
                />
              </div>
            </FormSection>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
