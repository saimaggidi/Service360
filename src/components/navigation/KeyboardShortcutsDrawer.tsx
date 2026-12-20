import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { ArrowRight, Keyboard, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { hasPermission } from "@/lib/permissions";
import {
  ERP_SHORTCUTS,
  type ErpShortcutItem,
  type ShortcutCategory,
} from "@/lib/keyboard-shortcuts";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

/**
 * Registers application-wide keyboard shortcuts (Global/UI, G+key navigation, C+key quick create)
 * while ignoring active form inputs and respecting RBAC permissions.
 */
export function useErpKeyboardShortcuts({
  onToggleGuide,
  onToggleTheme,
}: {
  onToggleGuide: () => void;
  onToggleTheme: () => void;
}) {
  const router = useRouter();
  const [pendingPrefix, setPendingPrefix] = useState<"g" | "c" | null>(null);
  const chordTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const clearChord = () => {
      if (chordTimerRef.current !== null) {
        window.clearTimeout(chordTimerRef.current);
        chordTimerRef.current = null;
      }
      setPendingPrefix(null);
    };

    const startChord = (prefix: "g" | "c") => {
      if (chordTimerRef.current !== null) {
        window.clearTimeout(chordTimerRef.current);
      }
      setPendingPrefix(prefix);
      chordTimerRef.current = window.setTimeout(() => {
        setPendingPrefix(null);
        chordTimerRef.current = null;
      }, 1100);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      const keyLower = e.key.toLowerCase();
      const inInput = isEditableTarget(e.target);

      // Ctrl/Cmd + K -> focus global search
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && keyLower === "k") {
        e.preventDefault();
        clearChord();
        const searchEl = document.getElementById("global-header-search") as HTMLInputElement | null;
        searchEl?.focus();
        searchEl?.select();
        return;
      }

      // Alt + T -> toggle theme
      if (e.altKey && !e.ctrlKey && !e.metaKey && keyLower === "t") {
        e.preventDefault();
        clearChord();
        onToggleTheme();
        return;
      }

      if (inInput) {
        if (e.key === "Escape") {
          (e.target as HTMLElement).blur?.();
          clearChord();
        }
        return;
      }

      // Ignore any other modifier combinations (preserve browser shortcuts like Ctrl+R, Ctrl+T, etc.)
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === "Escape") {
        clearChord();
        return;
      }

      // "?" -> Toggle Keyboard Shortcuts Guide
      if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        e.preventDefault();
        clearChord();
        onToggleGuide();
        return;
      }

      // "/" -> Focus global search
      if (e.key === "/" && !pendingPrefix) {
        e.preventDefault();
        const searchEl = document.getElementById("global-header-search") as HTMLInputElement | null;
        searchEl?.focus();
        return;
      }

      // Complete active chord (G + key or C + key)
      if (pendingPrefix) {
        const match = ERP_SHORTCUTS.find(
          (item) =>
            item.chordPrefix === pendingPrefix &&
            item.chordKey === keyLower &&
            item.route &&
            (!item.permission || hasPermission(item.permission)),
        );
        clearChord();
        if (match?.route) {
          e.preventDefault();
          void router.navigate({ to: match.route as never });
        }
        return;
      }

      // Start G (Go) or C (Create) chord
      if (!e.shiftKey && (keyLower === "g" || keyLower === "c")) {
        startChord(keyLower);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      clearChord();
    };
  }, [onToggleGuide, onToggleTheme, pendingPrefix, router]);

  return { pendingPrefix };
}

const CATEGORIES: ShortcutCategory[] = ["Global & UI", "Navigation", "Quick Create"];

/**
 * Separate right-side drawer displaying all application keyboard shortcuts,
 * keycap sequences, and target destinations.
 */
export function KeyboardShortcutsDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const permittedShortcuts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ERP_SHORTCUTS.filter((item) => {
      if (item.permission && !hasPermission(item.permission)) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.destination.toLowerCase().includes(q) ||
        item.keys.join(" ").toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [query]);

  const handleSelectShortcut = (item: ErpShortcutItem) => {
    if (!item.route) return;
    onOpenChange(false);
    void router.navigate({ to: item.route as never });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md flex flex-col p-0 overflow-hidden"
      >
        <SheetHeader className="px-5 pt-5 pb-4 border-b bg-muted/20 space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <Keyboard className="h-4 w-4" />
            </div>
            <div>
              <SheetTitle className="text-base font-bold">Keyboard Shortcuts</SheetTitle>
              <SheetDescription className="text-xs">
                Press <kbd className="rounded border bg-background px-1 py-0.5 text-[10px] font-mono">?</kbd> anytime. For chords like{" "}
                <kbd className="rounded border bg-background px-1 py-0.5 text-[10px] font-mono">G</kbd> +{" "}
                <kbd className="rounded border bg-background px-1 py-0.5 text-[10px] font-mono">D</kbd>, press keys one after another.
              </SheetDescription>
            </div>
          </div>
          <div className="relative pt-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 mt-0.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search shortcuts, modules, or routes..."
              className="h-8 pl-8 text-xs bg-background"
            />
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {permittedShortcuts.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              No shortcuts match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            CATEGORIES.map((category) => {
              const items = permittedShortcuts.filter((s) => s.category === category);
              if (items.length === 0) return null;
              return (
                <section key={category} className="space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    {category === "Navigation"
                      ? "Navigation (Press G, then key)"
                      : category === "Quick Create"
                        ? "Quick Create (Press C, then key)"
                        : category}
                  </h3>
                  <div className="rounded-xl border divide-y bg-card overflow-hidden">
                    {items.map((item) => {
                      const clickable = Boolean(item.route);
                      return (
                        <div
                          key={item.id}
                          role={clickable ? "button" : undefined}
                          tabIndex={clickable ? 0 : undefined}
                          onClick={() => clickable && handleSelectShortcut(item)}
                          onKeyDown={(e) => {
                            if (clickable && (e.key === "Enter" || e.key === " ")) {
                              e.preventDefault();
                              handleSelectShortcut(item);
                            }
                          }}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs ${
                            clickable
                              ? "hover:bg-muted/50 cursor-pointer transition-colors"
                              : ""
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-foreground flex items-center gap-1.5">
                              <span className="truncate">{item.label}</span>
                              {clickable && (
                                <ArrowRight className="h-3 w-3 text-muted-foreground/60 shrink-0" />
                              )}
                            </div>
                            <div className="text-[11px] text-muted-foreground truncate">
                              {item.destination}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {item.keys.map((k, idx) => (
                              <span key={`${item.id}-${idx}`} className="inline-flex items-center gap-1">
                                {idx > 0 && (
                                  <span className="text-[10px] text-muted-foreground">
                                    {item.chordPrefix ? "then" : "+"}
                                  </span>
                                )}
                                <kbd className="inline-flex min-w-[22px] items-center justify-center rounded-md border border-border bg-muted px-1.5 py-0.5 text-[11px] font-mono font-semibold text-foreground shadow-2xs">
                                  {k}
                                </kbd>
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
