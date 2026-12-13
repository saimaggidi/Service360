const MAX_HISTORY_ENTRIES = 30;
const AUTH_PREFIXES = ["/login", "/register"];

/**
 * Validates that a navigation target is a safe, relative in-app path.
 * Rejects protocol-relative URLs (`//evil.com`), external schemes, and auth pages.
 */
export function sanitizeInternalPath(candidate?: string | null): string | null {
  if (!candidate || typeof candidate !== "string") return null;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  if (
    AUTH_PREFIXES.some(
      (p) => trimmed === p || trimmed.startsWith(`${p}?`) || trimmed.startsWith(`${p}/`),
    )
  ) {
    return null;
  }
  return trimmed;
}

export function pushHistoryPath(stack: string[], nextPath: string): string[] {
  const safe = sanitizeInternalPath(nextPath);
  if (!safe) return stack;
  if (stack.length > 0 && stack[stack.length - 1] === safe) {
    return stack;
  }
  // If user navigated back to an earlier entry in the stack, truncate forward tail
  if (stack.length >= 2 && stack[stack.length - 2] === safe) {
    return stack.slice(0, stack.length - 1);
  }
  const updated = [...stack, safe];
  return updated.length > MAX_HISTORY_ENTRIES
    ? updated.slice(updated.length - MAX_HISTORY_ENTRIES)
    : updated;
}

export function getPreviousHistoryPath(stack: string[], currentPath?: string): string | null {
  if (stack.length < 2) return null;
  const current = sanitizeInternalPath(currentPath);
  for (let i = stack.length - 2; i >= 0; i -= 1) {
    if (stack[i] && stack[i] !== current) {
      return stack[i];
    }
  }
  return null;
}
