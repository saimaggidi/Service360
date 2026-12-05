import type { MediaEntityType } from "./media.types";

export interface MediaEntityConfig {
  maxFiles: number;
  maxSizeMb: number;
  /** MIME types accepted by the backend (validated there by file bytes too). */
  mimeTypes: readonly string[];
  /** Human-readable label for hints and messages. */
  label: string;
}

const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const DOCUMENT_MIME_TYPES = [...IMAGE_MIME_TYPES, "application/pdf"] as const;

/**
 * Client-side mirror of the backend limits, used for instant feedback.
 * The backend is the source of truth and re-validates everything.
 */
export const MEDIA_ENTITY_CONFIG: Record<MediaEntityType, MediaEntityConfig> = {
  product: { maxFiles: 8, maxSizeMb: 10, mimeTypes: IMAGE_MIME_TYPES, label: "Product images" },
  customer_document: {
    maxFiles: 10,
    maxSizeMb: 10,
    mimeTypes: DOCUMENT_MIME_TYPES,
    label: "Customer documents (JPG, PNG, WEBP, PDF)",
  },
};

export const MEDIA_ACCEPT_ATTR = IMAGE_MIME_TYPES.join(",");
export const CUSTOMER_DOCUMENT_ACCEPT_ATTR = DOCUMENT_MIME_TYPES.join(",");
