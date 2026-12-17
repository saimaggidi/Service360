import React, { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { ArrowLeft, Construction, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function UnderDevelopmentModal({
  featureName,
  open,
  onOpenChange,
}: {
  featureName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-background">
        <DialogHeader className="space-y-3 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <Construction className="h-5 w-5" />
            </div>
            <Badge className="bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800">
              Under Working / In Development
            </Badge>
          </div>
          <DialogTitle className="text-lg font-bold">
            {featureName} Module
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            The <span className="font-semibold text-foreground">{featureName}</span> screen is currently under active development and backend integration. Some data or actions shown here may be incomplete until final release.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="flex-col-reverse sm:flex-row gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => {
              onOpenChange(false);
              void router.navigate({ to: "/dashboard" as never });
            }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Button>
          <Button
            type="button"
            size="sm"
            className="gap-1.5"
            onClick={() => onOpenChange(false)}
          >
            <Eye className="h-3.5 w-3.5" />
            Continue Preview
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Standalone route-level wrapper so the Under Development popup can be attached
 * or removed cleanly per route without modifying the underlying feature page.
 */
export function withUnderDevelopmentNotice<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  featureName: string,
) {
  return function UnderDevelopmentWrappedPage(props: P) {
    const [open, setOpen] = useState(true);

    return (
      <>
        <WrappedComponent {...props} />
        <UnderDevelopmentModal
          featureName={featureName}
          open={open}
          onOpenChange={setOpen}
        />
      </>
    );
  };
}
