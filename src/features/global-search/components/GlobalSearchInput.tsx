import { useEffect, useRef } from "react";
import { Loader2, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface GlobalSearchInputProps {
  open: boolean;
  query: string;
  loading: boolean;
  onQueryChange: (value: string) => void;
  onClose: () => void;
}

export function GlobalSearchInput({
  open,
  query,
  loading,
  onQueryChange,
  onClose,
}: GlobalSearchInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 20);
      return () => clearTimeout(timer);
    }
  }, [open]);

  return (
    <div className="flex items-center gap-2 border-b px-3 py-3 sm:px-4">
      <Search className="h-5 w-5 shrink-0 text-primary" />
      <Input
        ref={inputRef}
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Search customers, phone numbers, invoices, products, suppliers, service calls or modules..."
        className="h-10 flex-1 border-0 bg-transparent px-1 text-sm sm:text-base shadow-none focus-visible:ring-0"
      />
      {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />}
      {query && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={() => {
            onQueryChange("");
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
        >
          <X className="h-4 w-4" />
        </Button>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="hidden sm:inline-flex h-7 px-2 text-[11px] font-mono text-muted-foreground"
        onClick={onClose}
      >
        ESC
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="sm:hidden h-8 w-8 shrink-0"
        onClick={onClose}
        aria-label="Close search"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
