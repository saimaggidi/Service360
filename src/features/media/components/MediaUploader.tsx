import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertCircle, ImagePlus, Loader2, RotateCw, Upload, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { MEDIA_ACCEPT_ATTR, MEDIA_ENTITY_CONFIG } from "../media.config";
import { mediaService } from "../media.service";
import type { MediaAsset, MediaEntityType } from "../media.types";

interface PendingUpload {
  key: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: "uploading" | "error";
  error?: string;
  controller: AbortController;
}

export interface MediaUploaderProps {
  entityType: MediaEntityType;
  /** Uploaded files in display order; index 0 is the primary image. */
  value: MediaAsset[];
  onChange: (next: MediaAsset[]) => void;
  /** Notified when uploads start/finish so the parent can block saving meanwhile. */
  onUploadingChange?: (uploading: boolean) => void;
  title?: string;
  hint?: string;
  disabled?: boolean;
}

function newKey(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Generic image uploader backed by /api/media (Cloudflare R2).
 *
 * Files upload as soon as they are picked or dropped, with progress. The
 * parent receives the stored assets through `onChange` and is responsible for
 * attaching them (mediaService.attach) once its record is saved. Removing an
 * image here only removes it from the list; the server deletes it on attach.
 */
export function MediaUploader({
  entityType,
  value,
  onChange,
  onUploadingChange,
  title,
  hint,
  disabled,
}: MediaUploaderProps) {
  const config = MEDIA_ENTITY_CONFIG[entityType];
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [dragActive, setDragActive] = useState(false);

  // Latest value/onChange for async upload callbacks (avoids stale closures
  // when several uploads finish around the same time).
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  valueRef.current = value;
  onChangeRef.current = onChange;

  const pendingRef = useRef(pending);
  pendingRef.current = pending;

  const isUploading = pending.some((p) => p.status === "uploading");
  useEffect(() => {
    onUploadingChange?.(isUploading);
  }, [isUploading, onUploadingChange]);

  // Abort in-flight uploads and release previews on unmount.
  useEffect(
    () => () => {
      pendingRef.current.forEach((p) => {
        p.controller.abort();
        URL.revokeObjectURL(p.previewUrl);
      });
    },
    [],
  );

  const startUpload = useCallback(
    (item: PendingUpload) => {
      mediaService
        .upload(entityType, item.file, {
          signal: item.controller.signal,
          onProgress: (progress) =>
            setPending((prev) => prev.map((p) => (p.key === item.key ? { ...p, progress } : p))),
        })
        .then((asset) => {
          setPending((prev) => prev.filter((p) => p.key !== item.key));
          URL.revokeObjectURL(item.previewUrl);
          // Update the ref eagerly so another upload finishing before the next
          // render appends to this list instead of overwriting it.
          const next = [...valueRef.current, asset];
          valueRef.current = next;
          onChangeRef.current(next);
        })
        .catch((err: unknown) => {
          if (item.controller.signal.aborted) return;
          const message = err instanceof Error ? err.message : "Upload failed";
          setPending((prev) =>
            prev.map((p) => (p.key === item.key ? { ...p, status: "error", error: message } : p)),
          );
          toast.error(`${item.file.name}: ${message}`);
        });
    },
    [entityType],
  );

  const addFiles = useCallback(
    (fileList: FileList | File[] | null) => {
      if (!fileList || disabled) return;
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const slots = config.maxFiles - valueRef.current.length - pendingRef.current.length;
      if (slots <= 0) {
        toast.error(`You can add up to ${config.maxFiles} images.`);
        return;
      }

      const accepted: PendingUpload[] = [];
      for (const file of files) {
        if (accepted.length >= slots) {
          toast.error(`Only ${config.maxFiles} images are allowed; extra files were skipped.`);
          break;
        }
        if (!config.mimeTypes.includes(file.type)) {
          toast.error(`${file.name}: only JPG, PNG or WEBP images are allowed.`);
          continue;
        }
        if (file.size > config.maxSizeMb * 1024 * 1024) {
          toast.error(`${file.name}: larger than ${config.maxSizeMb} MB.`);
          continue;
        }
        accepted.push({
          key: newKey(),
          file,
          previewUrl: URL.createObjectURL(file),
          progress: 0,
          status: "uploading",
          controller: new AbortController(),
        });
      }
      if (accepted.length === 0) return;
      setPending((prev) => [...prev, ...accepted]);
      accepted.forEach(startUpload);
    },
    [config, disabled, startUpload],
  );

  const retry = (key: string) => {
    const item = pendingRef.current.find((p) => p.key === key);
    if (!item) return;
    const next: PendingUpload = {
      ...item,
      status: "uploading",
      progress: 0,
      error: undefined,
      controller: new AbortController(),
    };
    setPending((prev) => prev.map((p) => (p.key === key ? next : p)));
    startUpload(next);
  };

  const discardPending = (key: string) => {
    const item = pendingRef.current.find((p) => p.key === key);
    if (!item) return;
    item.controller.abort();
    URL.revokeObjectURL(item.previewUrl);
    setPending((prev) => prev.filter((p) => p.key !== key));
  };

  const removeAsset = (mediaId: string) => {
    onChange(value.filter((m) => m.mediaId !== mediaId));
  };

  const setPrimary = (index: number) => {
    if (index <= 0 || index >= value.length) return;
    const next = [value[index], ...value.filter((_, i) => i !== index)];
    onChange(next);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    addFiles(e.dataTransfer.files);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setDragActive(true);
  };

  const total = value.length + pending.length;
  const canAdd = !disabled && total < config.maxFiles;

  return (
    <Card className="border border-border/70 p-4 shadow-sm bg-card space-y-3">
      <div>
        <div className="text-sm font-semibold text-foreground">{title ?? config.label}</div>
        <div className="text-xs text-muted-foreground mt-0.5">
          {hint ?? "Drag & drop or click to upload. The first image is used as the primary image."}
        </div>
      </div>

      {canAdd && (
        <label
          onDragOver={onDragOver}
          onDragEnter={onDragOver}
          onDragLeave={() => setDragActive(false)}
          onDrop={onDrop}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/20 p-8 transition hover:border-primary/60 hover:bg-primary/5",
            dragActive && "border-primary bg-primary/10",
          )}
        >
          <div className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
            <Upload className="h-6 w-6" />
          </div>
          <div className="text-sm font-medium">
            Drop images here or <span className="text-primary underline">browse</span>
          </div>
          <div className="text-xs text-muted-foreground">
            PNG, JPG, WEBP up to {config.maxSizeMb} MB · up to {config.maxFiles} images ({total}/
            {config.maxFiles})
          </div>
          <input
            type="file"
            multiple
            accept={MEDIA_ACCEPT_ATTR}
            className="hidden"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      )}

      {total > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {value.map((asset, i) => (
            <div
              key={asset.mediaId}
              className="group relative aspect-square overflow-hidden rounded-lg border border-border/70 bg-muted/20"
            >
              <img
                src={asset.url}
                alt={asset.originalName || `Image ${i + 1}`}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              {i === 0 ? (
                <Badge className="absolute left-1.5 top-1.5 h-5 text-[9px] bg-primary text-primary-foreground font-semibold shadow-sm">
                  PRIMARY
                </Badge>
              ) : (
                !disabled && (
                  <button
                    type="button"
                    onClick={() => setPrimary(i)}
                    className="absolute left-1.5 top-1.5 text-[9px] font-medium bg-background/90 hover:bg-background text-foreground px-1.5 py-0.5 rounded shadow opacity-0 group-hover:opacity-100 focus:opacity-100 transition"
                  >
                    Set Primary
                  </button>
                )
              )}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeAsset(asset.mediaId)}
                  title="Remove image"
                  aria-label="Remove image"
                  className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-background/90 text-destructive opacity-0 shadow transition hover:bg-destructive hover:text-destructive-foreground group-hover:opacity-100 focus:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}

          {pending.map((item) => (
            <div
              key={item.key}
              className="relative aspect-square overflow-hidden rounded-lg border border-border/70 bg-muted/20"
            >
              <img
                src={item.previewUrl}
                alt={item.file.name}
                className={cn(
                  "h-full w-full object-cover",
                  item.status === "uploading" && "opacity-50",
                )}
              />
              {item.status === "uploading" ? (
                <div className="absolute inset-x-2 bottom-2 space-y-1">
                  <div className="flex items-center gap-1 text-[10px] font-medium text-foreground">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Uploading {item.progress}%
                  </div>
                  <Progress value={item.progress} className="h-1.5" />
                </div>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/80 p-2 text-center">
                  <AlertCircle className="h-5 w-5 text-destructive" />
                  <div className="line-clamp-2 text-[10px] text-destructive">{item.error}</div>
                  <button
                    type="button"
                    onClick={() => retry(item.key)}
                    className="inline-flex items-center gap-1 rounded bg-primary px-2 py-0.5 text-[10px] font-medium text-primary-foreground"
                  >
                    <RotateCw className="h-3 w-3" /> Retry
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => discardPending(item.key)}
                title={item.status === "uploading" ? "Cancel upload" : "Discard"}
                aria-label={item.status === "uploading" ? "Cancel upload" : "Discard"}
                className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-background/90 text-destructive shadow transition hover:bg-destructive hover:text-destructive-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}

          {canAdd && (
            <label className="grid aspect-square cursor-pointer place-items-center rounded-lg border-2 border-dashed border-border bg-muted/20 text-muted-foreground transition hover:border-primary/60 hover:text-primary">
              <div className="flex flex-col items-center gap-1">
                <ImagePlus className="h-6 w-6" />
                <span className="text-xs font-medium">Add</span>
              </div>
              <input
                type="file"
                multiple
                accept={MEDIA_ACCEPT_ATTR}
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
      )}
    </Card>
  );
}
