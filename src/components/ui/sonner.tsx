import { useEffect, useState } from "react";
import { Toaster as Sonner } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  XCircle,
} from "lucide-react";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ position, ...props }: ToasterProps) => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return (
    <Sonner
      className="toaster group"
      position={isMobile ? "top-center" : (position ?? "bottom-right")}
      closeButton
      visibleToasts={4}
      gap={10}
      icons={{
        success: (
          <CheckCircle2 className="h-[18px] w-[18px] text-emerald-600 dark:text-emerald-400 shrink-0" />
        ),
        error: (
          <XCircle className="h-[18px] w-[18px] text-red-600 dark:text-red-400 shrink-0" />
        ),
        warning: (
          <AlertTriangle className="h-[18px] w-[18px] text-amber-600 dark:text-amber-400 shrink-0" />
        ),
        info: (
          <Info className="h-[18px] w-[18px] text-blue-600 dark:text-blue-400 shrink-0" />
        ),
        loading: (
          <Loader2 className="h-[18px] w-[18px] text-slate-500 dark:text-slate-400 animate-spin shrink-0" />
        ),
      }}
      toastOptions={{
        duration: 4000,
        classNames: {
          toast:
            "group toast group-[.toaster]:rounded-lg group-[.toaster]:border group-[.toaster]:border-l-4 group-[.toaster]:border-border group-[.toaster]:border-l-slate-400 group-[.toaster]:bg-card group-[.toaster]:text-foreground group-[.toaster]:shadow-lg group-[.toaster]:pl-4 group-[.toaster]:pr-10 group-[.toaster]:py-3 group-[.toaster]:gap-3 group-[.toaster]:min-w-[300px] group-[.toaster]:max-w-[420px] group-[.toaster]:font-sans",
          title: "text-[13px] font-medium leading-snug",
          description: "text-xs leading-relaxed opacity-85 mt-0.5",
          closeButton:
            "!left-auto !right-3 !top-1/2 ![transform:translateY(-50%)] !h-6 !w-6 !rounded-full !border !border-black/10 dark:!border-white/15 !bg-white dark:!bg-slate-900 !text-slate-600 dark:!text-slate-300 hover:!bg-slate-50 dark:hover:!bg-slate-800 hover:!text-slate-900 dark:hover:!text-white !shadow-sm !flex !items-center !justify-center !p-0 !pointer-events-auto !z-10 transition-colors cursor-pointer",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground group-[.toast]:text-xs group-[.toast]:font-medium group-[.toast]:rounded-md group-[.toast]:px-2.5 group-[.toast]:py-1",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground group-[.toast]:text-xs group-[.toast]:font-medium group-[.toast]:rounded-md group-[.toast]:px-2.5 group-[.toast]:py-1",
          success:
            "!bg-emerald-50 dark:!bg-emerald-950/95 !text-emerald-900 dark:!text-emerald-100 !border-emerald-200 dark:!border-emerald-800/70 !border-l-emerald-600 dark:!border-l-emerald-500",
          error:
            "!bg-red-50 dark:!bg-red-950/95 !text-red-900 dark:!text-red-100 !border-red-200 dark:!border-red-800/70 !border-l-red-600 dark:!border-l-red-500",
          warning:
            "!bg-amber-50 dark:!bg-amber-950/95 !text-amber-950 dark:!text-amber-100 !border-amber-200 dark:!border-amber-800/70 !border-l-amber-500 dark:!border-l-amber-400",
          info:
            "!bg-blue-50 dark:!bg-blue-950/95 !text-blue-950 dark:!text-blue-100 !border-blue-200 dark:!border-blue-800/70 !border-l-blue-600 dark:!border-l-blue-500",
          loading:
            "!bg-card !text-foreground !border-border !border-l-slate-500",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
