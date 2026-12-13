import { ArrowLeft, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useBackNavigation } from "@/lib/navigation-history";

interface BackButtonProps {
  /** Safe fallback route when opened via direct URL / new tab without prior in-app history. */
  fallbackTo: string;
  /** Optional text label (used for `link` and `outline` variants). */
  label?: string;
  /** Visual variant matching existing Service360 header/empty-state back controls. */
  variant?: "icon" | "link" | "outline";
  /** Optional accessible title / tooltip. */
  title?: string;
  className?: string;
}

export function BackButton({
  fallbackTo,
  label = "Back",
  variant = "icon",
  title,
  className,
}: BackButtonProps) {
  const { goBack } = useBackNavigation(fallbackTo);

  if (variant === "link") {
    return (
      <button
        type="button"
        onClick={goBack}
        title={title || label}
        className={cn(
          "inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground cursor-pointer transition-colors",
          className,
        )}
      >
        <ChevronLeft className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </button>
    );
  }

  if (variant === "outline") {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={goBack}
        title={title || label}
        className={cn("cursor-pointer gap-1.5", className)}
      >
        <ArrowLeft className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={goBack}
      title={title || label}
      aria-label={title || label}
      className={cn(
        "h-8 w-8 rounded-full border border-border/70 bg-background text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer shrink-0 shadow-xs",
        className,
      )}
    >
      <ArrowLeft className="h-4 w-4" />
    </Button>
  );
}
