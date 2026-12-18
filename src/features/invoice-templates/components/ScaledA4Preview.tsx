import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const A4_WIDTH_PX = 794;

export interface ScaledA4PreviewProps {
  children: React.ReactNode;
  isPosReceipt?: boolean;
  className?: string;
  contentRef?: React.Ref<HTMLDivElement>;
}

/**
 * Scales a fixed-width 794px A4 document proportionally to fit mobile and tablet viewports
 * while preserving exact desktop proportions, typography, and print/PDF fidelity.
 */
export function ScaledA4Preview({
  children,
  isPosReceipt = false,
  className,
  contentRef,
}: ScaledA4PreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [scaledHeight, setScaledHeight] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (isPosReceipt) {
      setScale(1);
      setScaledHeight(undefined);
      return;
    }

    const containerEl = containerRef.current;
    const innerEl = innerRef.current;
    if (!containerEl || typeof ResizeObserver === "undefined") return;

    const recalc = () => {
      const availWidth = containerEl.clientWidth;
      if (!availWidth) return;
      const nextScale = availWidth < A4_WIDTH_PX ? Math.max(0.32, availWidth / A4_WIDTH_PX) : 1;
      setScale(nextScale);
      if (innerEl && nextScale < 1) {
        setScaledHeight(Math.ceil(innerEl.scrollHeight * nextScale));
      } else {
        setScaledHeight(undefined);
      }
    };

    recalc();
    const ro = new ResizeObserver(recalc);
    ro.observe(containerEl);
    if (innerEl) ro.observe(innerEl);
    return () => ro.disconnect();
  }, [isPosReceipt, children]);

  const setMergedRef = (node: HTMLDivElement | null) => {
    innerRef.current = node;
    if (typeof contentRef === "function") {
      contentRef(node);
    } else if (contentRef && typeof contentRef === "object") {
      (contentRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
    }
  };

  if (isPosReceipt) {
    return (
      <div ref={setMergedRef} className={cn("w-full flex justify-center", className)}>
        {children}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={cn("w-full", className)}>
      <div
        className="mx-auto overflow-hidden print:!w-full print:!h-auto print:!overflow-visible"
        style={
          scale < 1 && scaledHeight
            ? {
                width: `${Math.floor(A4_WIDTH_PX * scale)}px`,
                height: `${scaledHeight}px`,
              }
            : undefined
        }
      >
        <div
          ref={setMergedRef}
          className="print:!w-full print:!transform-none"
          style={
            scale < 1
              ? {
                  width: `${A4_WIDTH_PX}px`,
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                }
              : undefined
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
}
