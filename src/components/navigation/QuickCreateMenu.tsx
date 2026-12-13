import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { hasPermission } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { QUICK_CREATE_ACTIONS, type QuickCreateAction } from "./navigation-config";

function getPermittedQuickActions(): QuickCreateAction[] {
  return QUICK_CREATE_ACTIONS.filter((action) => {
    if (!action.permission) return true;
    return hasPermission(action.permission);
  });
}

/**
 * Header "+ New" dropdown for Tablet & Desktop viewports.
 */
export function DesktopQuickCreateDropdown() {
  const navigate = useNavigate();
  const actions = getPermittedQuickActions();

  if (actions.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="hidden sm:inline-flex gap-1.5 h-9 px-2.5 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>New</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground">
          Quick Create
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <DropdownMenuItem
              key={action.id}
              onClick={() => void navigate({ to: action.url })}
              className="flex items-center gap-2.5 py-2 cursor-pointer"
            >
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                  action.accentClass,
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold leading-tight text-foreground">
                  {action.label}
                </div>
                <div className="text-[11px] text-muted-foreground truncate">
                  {action.description}
                </div>
              </div>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Floating Quick Create button on Mobile (< 768px) positioned above the bottom nav.
 * Opens a touch-friendly bottom-sheet grid of permission-gated actions.
 */
export function MobileQuickCreateFab() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const actions = getPermittedQuickActions();

  if (actions.length === 0) return null;

  return (
    <>
      <Button
        type="button"
        size="icon"
        aria-label="Quick Create"
        onClick={() => setOpen(true)}
        className="md:hidden fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] z-40 h-13 w-13 rounded-full shadow-lg bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95 transition-transform cursor-pointer"
      >
        <Plus className="h-6 w-6" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Quick Create</DialogTitle>
            <DialogDescription className="text-xs">
              Jump straight to creating a record or opening a workflow.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    void navigate({ to: action.url });
                  }}
                  className="flex flex-col items-start gap-2 rounded-xl border border-border/80 bg-card p-3 text-left transition-colors hover:bg-accent/50 active:bg-accent touch-target cursor-pointer"
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-lg",
                      action.accentClass,
                    )}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0 w-full">
                    <div className="text-sm font-semibold text-foreground leading-tight">
                      {action.label}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate mt-0.5">
                      {action.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
