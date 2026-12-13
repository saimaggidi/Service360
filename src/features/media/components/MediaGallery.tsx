import React, { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Image as ImageIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { MediaAsset } from "../media.types";

export interface MediaGalleryProps {
  items: MediaAsset[];
  title?: string;
  hint?: string;
  emptyText?: string;
}

/** Read-only image grid with a full-size viewer (click to open, arrows to navigate). */
export function MediaGallery({
  items,
  title = "Images",
  hint = "Click an image to view it full size",
  emptyText = "No images uploaded",
}: MediaGalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const count = items.length;

  const step = useCallback(
    (delta: number) => {
      setOpenIndex((i) => (i === null || count === 0 ? i : (i + delta + count) % count));
    },
    [count],
  );

  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openIndex, step]);

  const current = openIndex !== null ? items[openIndex] : null;

  return (
    <Card className="border border-border/70 p-4 shadow-sm bg-card space-y-3">
      <div>
        <div className="text-sm font-semibold text-foreground">{title}</div>
        {count > 0 && <div className="text-xs text-muted-foreground mt-0.5">{hint}</div>}
      </div>

      {count === 0 ? (
        <div className="flex flex-col items-center justify-center p-8 rounded-lg border border-dashed border-border/80 bg-muted/10 text-muted-foreground text-center">
          <ImageIcon className="h-10 w-10 stroke-[1.5] text-muted-foreground/40 mb-2" />
          <div className="text-sm font-medium text-foreground">{emptyText}</div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {items.map((asset, i) => (
            <button
              type="button"
              key={asset.mediaId}
              onClick={() => setOpenIndex(i)}
              className="group relative aspect-square overflow-hidden rounded-lg border border-border/70 bg-muted/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <img
                src={asset.url}
                alt={asset.originalName || `Image ${i + 1}`}
                loading="lazy"
                className="h-full w-full object-cover transition group-hover:scale-105"
              />
              {i === 0 && (
                <Badge className="absolute left-1.5 top-1.5 h-5 text-[9px] bg-primary text-primary-foreground font-semibold shadow-sm">
                  PRIMARY
                </Badge>
              )}
            </button>
          ))}
        </div>
      )}

      <Dialog open={openIndex !== null} onOpenChange={(o) => !o && setOpenIndex(null)}>
        <DialogContent className="sm:max-w-4xl p-2 sm:p-4">
          <DialogTitle className="sr-only">
            Image {openIndex !== null ? openIndex + 1 : 0} of {count}
          </DialogTitle>
          {current && (
            <div className="relative flex items-center justify-center">
              <img
                src={current.url}
                alt={current.originalName || `Image ${(openIndex ?? 0) + 1}`}
                className="max-h-[75vh] w-auto max-w-full rounded-md object-contain"
              />
              {count > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Previous image"
                    className="absolute left-2 top-1/2 -translate-y-1/2 grid h-9 w-9 place-items-center rounded-full bg-background/90 shadow hover:bg-background"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Next image"
                    className="absolute right-2 top-1/2 -translate-y-1/2 grid h-9 w-9 place-items-center rounded-full bg-background/90 shadow hover:bg-background"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
          )}
          {count > 1 && (
            <div className="flex justify-center gap-2 overflow-x-auto pt-2">
              {items.map((asset, i) => (
                <button
                  type="button"
                  key={asset.mediaId}
                  onClick={() => setOpenIndex(i)}
                  className={cn(
                    "h-12 w-12 shrink-0 overflow-hidden rounded border-2",
                    i === openIndex
                      ? "border-primary"
                      : "border-transparent opacity-70 hover:opacity-100",
                  )}
                >
                  <img src={asset.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

