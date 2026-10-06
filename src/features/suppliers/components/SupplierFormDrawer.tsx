import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/data-primitives";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { mastersService } from "@/features/masters/services/masters.service";
import type { MasterRecord, MasterListResult } from "@/types/masters.types";
import { toast } from "sonner";
import { Check, Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SupplierRecord } from "./SuppliersPage";

export interface SupplierFormDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (supplierData: Partial<SupplierRecord>) => void;
  initialData?: SupplierRecord | null;
  nextSupplierCode?: string;
}

export interface ProductCategoryOption {
  id: string;
  name: string;
  code?: string;
}

/**
 * Safely parses API response from GET /api/masters/product-categories?page=1&limit=10
 * into typed category options.
 */
function parseProductCategoryRecords(res: MasterListResult | MasterRecord[]): ProductCategoryOption[] {
  const records: MasterRecord[] = Array.isArray(res) ? res : res?.data ?? [];

  const seen = new Set<string>();
  const parsed: ProductCategoryOption[] = [];

  for (const r of records) {
    if (r.isActive === false || r.status === "Inactive") continue;
    const rawName = r.name || r.categoryName;
    const name = typeof rawName === "string" ? rawName.trim() : "";
    if (!name) continue;

    const lower = name.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);

    const id = String(r.productCategoryId || r.id || r._id || r.code || name);
    parsed.push({
      id,
      name,
      code: typeof r.code === "string" ? r.code : undefined,
    });
  }

  return parsed;
}

export function SupplierFormDrawer({
  open,
  onOpenChange,
  onSave,
  initialData,
  nextSupplierCode = "SPL-001",
}: SupplierFormDrawerProps) {
  // Exactly 8 fields
  const [formName, setFormName] = useState("");
  const [formContact, setFormContact] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formCity, setFormCity] = useState("");
  const [formGst, setFormGst] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formAddress, setFormAddress] = useState("");

  // Product Categories from live API (GET http://localhost:8080/api/masters/product-categories?page=1&limit=10)
  const [categories, setCategories] = useState<ProductCategoryOption[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [categoryLoadError, setCategoryLoadError] = useState<string | null>(null);

  const fetchProductCategories = useCallback(async () => {
    try {
      setLoadingCategories(true);
      setCategoryLoadError(null);

      // GET /api/masters/product-categories?page=1&limit=10
      const res = await mastersService.list("product-categories", {
        page: 1,
        limit: 10,
      });

      const parsed = parseProductCategoryRecords(res);
      setCategories(parsed);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("Failed to load product categories:", msg);
      setCategoryLoadError(msg);
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  // Sync form when drawer opens or initialData changes
  useEffect(() => {
    if (open) {
      fetchProductCategories();
      if (initialData) {
        setFormName(initialData.name || "");
        setFormContact(initialData.contact === "N/A" ? "" : initialData.contact || "");
        setFormPhone(initialData.phone || "");
        setFormEmail(initialData.email === "N/A" ? "" : initialData.email || "");
        setFormCity(initialData.city || "");
        setFormGst(initialData.gst === "N/A" ? "" : initialData.gst || "");
        setFormCategory(initialData.category || "");
        setFormAddress(initialData.address || "");
      } else {
        setFormName("");
        setFormContact("");
        setFormPhone("");
        setFormEmail("");
        setFormCity("");
        setFormGst("");
        setFormCategory("");
        setFormAddress("");
      }
    }
  }, [open, initialData, fetchProductCategories]);

  // Derive active category selection cleanly
  const activeCategory = useMemo(() => {
    if (formCategory) return formCategory;
    if (categories.length > 0) return categories[0].name;
    return "";
  }, [formCategory, categories]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const trimmedName = formName.trim();
    if (!trimmedName) {
      toast.error("Supplier / Vendor Company Name is required.");
      return;
    }

    const trimmedContact = formContact.trim();
    if (!trimmedContact) {
      toast.error("Contact Person is required.");
      return;
    }

    const trimmedPhone = formPhone.trim();
    if (!trimmedPhone) {
      toast.error("Phone Number is required.");
      return;
    }

    const trimmedCity = formCity.trim();
    if (!trimmedCity) {
      toast.error("Location (City) is required.");
      return;
    }

    const resolvedCategory = formCategory || (categories.length > 0 ? categories[0].name : "General");

    onSave({
      id: initialData?.id || nextSupplierCode,
      name: trimmedName,
      contact: trimmedContact,
      phone: trimmedPhone,
      email: formEmail.trim() || "N/A",
      city: trimmedCity,
      gst: formGst.trim().toUpperCase() || "N/A",
      category: resolvedCategory,
      address: formAddress.trim(),
      activeOrders: initialData?.activeOrders ?? 0,
      rating: initialData?.rating ?? 5.0,
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg md:max-w-xl overflow-y-auto p-0 flex flex-col h-full bg-background border-l shadow-2xl">
        {/* Clean Header with Actions */}
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur shrink-0 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-foreground">
              {initialData ? `Edit Supplier: ${initialData.name}` : "Add New Supplier"}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Enter vendor details to register in directory.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="cursor-pointer h-8 text-xs font-medium"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => handleSubmit()}
              className="gap-1.5 font-bold bg-primary text-white hover:bg-primary/95 cursor-pointer shadow-xs h-8 text-xs px-3.5"
            >
              <Check className="h-3.5 w-3.5" />
              {initialData ? "Save Changes" : "Save Supplier"}
            </Button>
          </div>
        </div>

        {/* Clean, Uniform Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 flex-1 overflow-y-auto">
          {/* 1. Supplier / Vendor Company Name */}
          <Field label="Supplier / Vendor Company Name" required>
            <Input
              placeholder="e.g. Havells India Ltd."
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              className="h-10 bg-background text-sm font-normal"
              required
            />
          </Field>

          {/* 2 & 3. Contact Person & Phone Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Contact Person" required>
              <Input
                placeholder="e.g. Anil Kumar"
                value={formContact}
                onChange={(e) => setFormContact(e.target.value)}
                className="h-10 bg-background text-sm font-normal"
                required
              />
            </Field>

            <Field label="Phone Number" required>
              <Input
                placeholder="e.g. 9845012345"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                className="h-10 bg-background text-sm font-normal"
                required
              />
            </Field>
          </div>

          {/* 4 & 5. Email ID & Location (City) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Email ID">
              <Input
                type="email"
                placeholder="e.g. contact@vendor.com"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                className="h-10 bg-background text-sm font-normal"
              />
            </Field>

            <Field label="Location (City)" required>
              <Input
                placeholder="e.g. Bengaluru"
                value={formCity}
                onChange={(e) => setFormCity(e.target.value)}
                className="h-10 bg-background text-sm font-normal"
                required
              />
            </Field>
          </div>

          {/* 6 & 7. GST Number & Vendor Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="GST Number">
              <Input
                placeholder="e.g. 29AAACD1234F1Z5"
                value={formGst}
                onChange={(e) => setFormGst(e.target.value.toUpperCase())}
                className="h-10 bg-background text-sm font-normal uppercase placeholder:normal-case"
                maxLength={15}
              />
            </Field>

            <Field
              label="Vendor Category"
              required
              hint={
                loadingCategories
                  ? "Loading categories..."
                  : categoryLoadError
                  ? "Error loading"
                  : undefined
              }
            >
              <div className="flex items-center gap-1.5">
                <Select
                  value={activeCategory}
                  onValueChange={(val) => setFormCategory(val)}
                  disabled={loadingCategories}
                >
                  <SelectTrigger className="h-10 bg-background border-border/70 text-sm font-normal flex-1">
                    <SelectValue
                      placeholder={
                        loadingCategories
                          ? "Loading categories..."
                          : categories.length === 0
                          ? "No categories in masters"
                          : "Select vendor category..."
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="max-h-56">
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.name} className="cursor-pointer text-sm">
                        {cat.name}
                      </SelectItem>
                    ))}
                    {formCategory && !categories.some((c) => c.name === formCategory) && (
                      <SelectItem value={formCategory} className="cursor-pointer text-sm">
                        {formCategory}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={fetchProductCategories}
                  disabled={loadingCategories}
                  className="h-10 w-10 shrink-0 text-muted-foreground hover:text-foreground"
                  title="Refresh categories from API"
                >
                  <RefreshCw className={cn("h-4 w-4", loadingCategories && "animate-spin")} />
                </Button>
              </div>
            </Field>
          </div>

          {/* 8. Office / Factory Address */}
          <Field label="Office / Factory Address">
            <Textarea
              rows={3}
              placeholder="e.g. Door No, Industrial Estate, Area, Landmark, Pincode"
              value={formAddress}
              onChange={(e) => setFormAddress(e.target.value)}
              className="bg-background resize-none text-sm font-normal leading-relaxed"
            />
          </Field>
        </form>
      </SheetContent>
    </Sheet>
  );
}
