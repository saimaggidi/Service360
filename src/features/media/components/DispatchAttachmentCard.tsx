import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, Image as ImageIcon, Loader2, Paperclip } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { mediaService } from "../media.service";
import type { MediaAsset, MediaEntityType } from "../media.types";
import { toast } from "sonner";

export interface UploadedAttachmentState {
  mediaId?: string;
  name: string;
  url: string;
  type: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isMediaUuid(value?: string | null): value is string {
  return Boolean(value && UUID_REGEX.test(value.trim()));
}

/**
 * Validates and uploads a single document/image to `/api/media`, returning
 * normalized attachment metadata ready for form state + later `attach()`.
 */
export async function uploadSingleMediaDocument(
  entityType: MediaEntityType,
  file: File,
  options?: { category?: string; entityId?: string },
): Promise<UploadedAttachmentState> {
  const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
  if (!allowed.includes(file.type)) {
    throw new Error("Unsupported file format. Please upload JPG, PNG, WEBP, or PDF.");
  }
  const asset = await mediaService.upload(entityType, file, {
    category: options?.category,
    entityId: options?.entityId && isMediaUuid(options.entityId) ? options.entityId : undefined,
  });
  return {
    mediaId: asset.mediaId,
    name: asset.originalName || file.name,
    url: asset.url,
    type: asset.contentType || file.type,
  };
}

/**
 * Detaches/deletes a previously uploaded media asset without throwing on 404.
 */
export async function removeMediaAttachmentSafe(mediaId?: string | null): Promise<void> {
  if (!mediaId) return;
  try {
    await mediaService.remove(mediaId);
  } catch {
    // Non-blocking cleanup for already-removed or pending assets
  }
}

/**
 * Attaches uploaded media IDs to a saved entity and warns the user if attachment fails
 * instead of silently swallowing errors.
 */
export async function attachMediaIdsSafe(
  entityType: MediaEntityType,
  entityId: string,
  mediaIds: string[],
  label = "attachment",
): Promise<boolean> {
  if (!isMediaUuid(entityId)) return false;
  try {
    await mediaService.attach(entityType, entityId, mediaIds);
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    toast.warning(`Saved, but failed to attach ${label}: ${msg}`, {
      action: {
        label: "Retry",
        onClick: () => {
          void attachMediaIdsSafe(entityType, entityId, mediaIds, label);
        },
      },
    });
    return false;
  }
}

export interface DispatchAttachmentViewerProps {
  title?: string;
  entityType: MediaEntityType;
  entityId?: string | null;
  fallbackEntityType?: MediaEntityType;
  fallbackEntityId?: string | null;
  variant?: "card" | "compact";
}

/**
 * Loads and renders attached Dispatch / Challan documents on invoice detail pages.
 */
export function DispatchAttachmentViewer({
  title = "Dispatch / Challan Attachment",
  entityType,
  entityId,
  fallbackEntityType,
  fallbackEntityId,
  variant = "card",
}: DispatchAttachmentViewerProps) {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const primaryId = isMediaUuid(entityId) ? entityId : null;
    const secondaryId = isMediaUuid(fallbackEntityId) ? fallbackEntityId : null;

    if (!primaryId && !secondaryId) {
      setAssets([]);
      return;
    }

    setLoading(true);
    (async () => {
      try {
        let list = primaryId ? await mediaService.list(entityType, primaryId) : [];
        if (list.length === 0 && fallbackEntityType && secondaryId) {
          list = await mediaService.list(fallbackEntityType, secondaryId);
        }
        if (!cancelled) {
          setAssets(list);
        }
      } catch {
        if (!cancelled) setAssets([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [entityType, entityId, fallbackEntityType, fallbackEntityId]);

  if (loading) {
    if (variant === "compact") return null;
    return (
      <Card className="border-border/70 shadow-2xs no-print">
        <CardContent className="p-4 flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
          <span>Loading {title.toLowerCase()}â€¦</span>
        </CardContent>
      </Card>
    );
  }

  if (assets.length === 0) return null;

  const renderAssetItem = (asset: MediaAsset, compactPreview = false) => {
    const isImage = (asset.contentType || "").startsWith("image/");
    const displayName = asset.originalName || "Attachment";
    return (
      <div
        key={asset.mediaId}
        className="rounded-lg border border-border/70 bg-muted/15 p-3 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isImage ? (
              <ImageIcon className="h-4 w-4 text-primary shrink-0" />
            ) : (
              <FileText className="h-4 w-4 text-primary shrink-0" />
            )}
            <span className="text-xs font-semibold text-foreground truncate">
              {displayName}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              asChild
              className="h-7 px-2 text-[11px] gap-1 cursor-pointer"
            >
              <a href={asset.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3 w-3" />
                View
              </a>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              asChild
              className="h-7 px-2 text-[11px] gap-1 cursor-pointer"
            >
              <a href={asset.url} download={displayName}>
                <Download className="h-3 w-3" />
              </a>
            </Button>
          </div>
        </div>
        {isImage && (
          <a href={asset.url} target="_blank" rel="noopener noreferrer" className="block">
            <img
              src={asset.url}
              alt={displayName}
              className={
                compactPreview
                  ? "max-h-[60vh] w-full object-contain rounded border bg-background p-1"
                  : "max-h-44 w-full object-contain rounded border bg-background p-1"
              }
            />
          </a>
        )}
      </div>
    );
  };

  if (variant === "compact") {
    return (
      <>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setPreviewOpen(true)}
          className="gap-1.5 cursor-pointer text-xs font-semibold border-primary/30 bg-primary/5 hover:bg-primary/10 text-foreground no-print"
          title={`View ${title}`}
        >
          <Paperclip className="h-3.5 w-3.5 text-primary" />
          <span>
            {title} ({assets.length})
          </span>
        </Button>

        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-sm font-bold">
                <Paperclip className="h-4 w-4 text-primary" />
                {title} ({assets.length})
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
              {assets.map((asset) => renderAssetItem(asset, true))}
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return (
    <Card className="border-border/70 shadow-2xs no-print">
      <CardHeader className="pb-2 pt-3.5 px-4 border-b bg-muted/20">
        <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Paperclip className="h-3.5 w-3.5 text-primary" />
          {title} ({assets.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 grid gap-3 sm:grid-cols-2">
        {assets.map((asset) => renderAssetItem(asset, false))}
      </CardContent>
    </Card>
  );
}

