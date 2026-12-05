import { apiClient } from "@/services/api/api-client";
import type { MediaAsset, MediaEntityType, MediaListResponse } from "./media.types";

const BASE = "/api/media";

/**
 * Generic media API. Typical form flow:
 *   1. upload() each picked file right away (stored as "pending"),
 *   2. save the parent record,
 *   3. attach() the mediaIds (in display order) to the saved record.
 */
export const mediaService = {
  async upload(
    entityType: MediaEntityType,
    file: File,
    options: {
      entityId?: string;
      category?: string;
      onProgress?: (percent: number) => void;
      signal?: AbortSignal;
    } = {},
  ): Promise<MediaAsset> {
    const form = new FormData();
    form.append("entityType", entityType);
    if (options.entityId) form.append("entityId", options.entityId);
    if (options.category?.trim()) form.append("category", options.category.trim());
    form.append("files", file, file.name);
    const res = await apiClient.upload<MediaListResponse>(BASE, form, {
      onProgress: options.onProgress,
      signal: options.signal,
    });
    const asset = res?.data?.[0];
    if (!asset) throw new Error("Upload succeeded but the server returned no file.");
    return asset;
  },

  async list(entityType: MediaEntityType, entityId: string): Promise<MediaAsset[]> {
    const res = await apiClient.get<MediaListResponse>(BASE, { entityType, entityId });
    return res?.data ?? [];
  },

  /** Sets the complete ordered image list of a record; the first becomes primary. */
  async attach(
    entityType: MediaEntityType,
    entityId: string,
    mediaIds: string[],
  ): Promise<MediaAsset[]> {
    const res = await apiClient.put<MediaListResponse>(`${BASE}/attach`, {
      entityType,
      entityId,
      mediaIds,
    });
    return res?.data ?? [];
  },

  async remove(mediaId: string): Promise<void> {
    await apiClient.delete(`${BASE}/${encodeURIComponent(mediaId)}`);
  },
};
