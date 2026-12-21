import type { ReactNode } from "react";

export function splitHighlightParts(text: string, query: string): Array<{ text: string; match: boolean }> {
  const q = query.trim();
  if (!q || !text) return [{ text, match: false }];

  const lowerText = text.toLowerCase();
  const lowerQ = q.toLowerCase();
  const idx = lowerText.indexOf(lowerQ);
  if (idx === -1) return [{ text, match: false }];

  const parts: Array<{ text: string; match: boolean }> = [];
  if (idx > 0) {
    parts.push({ text: text.slice(0, idx), match: false });
  }
  parts.push({ text: text.slice(idx, idx + q.length), match: true });
  if (idx + q.length < text.length) {
    parts.push({ text: text.slice(idx + q.length), match: false });
  }
  return parts;
}

export function HighlightMatch({ text, query }: { text: string; query: string }): ReactNode {
  const parts = splitHighlightParts(text, query);
  return (
    <>
      {parts.map((part, idx) =>
        part.match ? (
          <mark
            key={idx}
            className="rounded bg-primary/15 px-0.5 font-semibold text-primary"
          >
            {part.text}
          </mark>
        ) : (
          <span key={idx}>{part.text}</span>
        ),
      )}
    </>
  );
}
