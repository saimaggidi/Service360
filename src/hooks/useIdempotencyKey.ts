import { useCallback, useRef } from "react";

const newKey = (prefix: string) =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;

/**
 * Keeps one idempotency key per logical request so that retrying the same
 * request (e.g. after a timeout where the server already processed it) reuses
 * the key instead of creating a duplicate. A new key is issued when the
 * request payload (`signature`) changes or after `reset()` is called on success.
 */
export function useIdempotencyKey(prefix = "req") {
  const ref = useRef<{ signature: string; key: string } | null>(null);

  const getKey = useCallback(
    (signature: string) => {
      if (!ref.current || ref.current.signature !== signature) {
        ref.current = { signature, key: newKey(prefix) };
      }
      return ref.current.key;
    },
    [prefix],
  );

  const reset = useCallback(() => {
    ref.current = null;
  }, []);

  return { getKey, reset };
}
