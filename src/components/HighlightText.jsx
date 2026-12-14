import React from 'react';

/**
 * Highlights matching search tokens inside rendered directory text.
 */
export default function HighlightText({ text, query }) {
  const str = String(text || '');
  const q = (query || '').trim();
  if (!q || !str) return <>{str}</>;

  const tokens = q
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return <>{str}</>;

  const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const splitRegex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const exactRegex = new RegExp(`^(?:${escaped.join('|')})$`, 'i');
  const parts = str.split(splitRegex);

  return (
    <>
      {parts.map((part, i) =>
        exactRegex.test(part) ? (
          <mark key={i} className="search-mark">
            {part}
          </mark>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  );
}
