import { Download, PlusSquare, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePwaInstall } from "@/hooks/use-pwa-install";

/**
 * Native PWA Install trigger placed beside the ThemeToggle in the Admin top bar.
 * - Desktop/Laptop (lg+): "Install App" button with Download icon.
 * - Tablet/Mobile (<lg): Download icon only.
 * - Triggers the native browser PWA install prompt directly and hides once installed.
 */
export function PwaInstallButton() {
  const { showInstallButton, iosGuideOpen, setIosGuideOpen, promptInstall } = usePwaInstall();

  if (!showInstallButton) return null;

  return (
    <>
      {/* Desktop & Laptop Install Button */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => void promptInstall()}
        aria-label="Install VYAVAST App"
        title="Install VYAVAST App"
        className="hidden lg:inline-flex h-8 gap-1.5 px-2.5 text-xs font-semibold border-primary/25 bg-primary/5 text-primary hover:bg-primary/10 cursor-pointer"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Install App</span>
      </Button>

      {/* Mobile & Tablet Download Icon Only */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => void promptInstall()}
        aria-label="Install VYAVAST App"
        title="Install App"
        className="inline-flex lg:hidden h-10 w-10 md:h-9 md:w-9 cursor-pointer"
      >
        <Download className="h-4 w-4" />
      </Button>

      {/* iOS Safari Add to Home Screen Guide */}
      <Dialog open={iosGuideOpen} onOpenChange={setIosGuideOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Install VYAVAST App</DialogTitle>
            <DialogDescription className="text-xs">
              Install VYAVAST on your iPhone or iPad for fast, full-screen access:
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-1 text-xs text-foreground">
            <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
              <Share className="h-4 w-4 text-primary shrink-0" />
              <span>
                1. Tap the <strong>Share</strong> button in your Safari toolbar.
              </span>
            </div>
            <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
              <PlusSquare className="h-4 w-4 text-primary shrink-0" />
              <span>
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </span>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
