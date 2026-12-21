export function SearchLoadingState() {
  return (
    <div className="space-y-4">
      {[1, 2].map((group) => (
        <div key={group} className="space-y-2">
          <div className="h-3 w-28 animate-pulse rounded bg-muted" />
          <div className="space-y-2">
            {[1, 2].map((row) => (
              <div
                key={row}
                className="flex items-center justify-between rounded-lg border bg-card/60 px-3 py-3"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 animate-pulse rounded-md bg-muted" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-44 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-64 animate-pulse rounded bg-muted/70" />
                  </div>
                </div>
                <div className="h-7 w-24 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
