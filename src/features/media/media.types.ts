/**
 * Entity types that can own media. Must match the backend registry
 * (service-360-api: src/modules/media/media.config.ts).
 */
export type MediaEntityType =
  | "product"
  | "customer_document"
  | "sales_invoice_attachment"
  | "purchase_invoice_attachment"
  | "customer_product_attachment"
  | "staff_document"
  | "supplier_document"
  | "expense_receipt"
  | "service_bill_scan"
  | "service_request_complete"
  | "support_ticket";

/** A stored file as returned by the API (`/api/media`). */
export type MediaAsset = {
  mediaId: string;
  /** Absolute public URL of the file. */
  url: string;
  isPrimary: boolean;
  sortOrder: number;
  entityType?: string;
  /** Null while the upload is pending (not yet attached to a saved record). */
  entityId?: string | null;
  contentType?: string;
  sizeBytes?: number;
  originalName?: string | null;
  category?: string | null;
  createdDate?: number;
  createdByName?: string | null;
};

export interface MediaListResponse {
  success: boolean;
  data: MediaAsset[];
}

/** Narrowing helper for values coming from loosely-typed records. */
export function isMediaAsset(value: unknown): value is MediaAsset {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as MediaAsset).mediaId === "string" &&
    typeof (value as MediaAsset).url === "string"
  );
}

export function toMediaAssets(value: unknown): MediaAsset[] {
  return Array.isArray(value) ? value.filter(isMediaAsset) : [];
}
