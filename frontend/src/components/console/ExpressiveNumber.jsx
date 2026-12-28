import React from 'react';

// The real value is present from the first paint; only its visual digits move.
// Right-aligned positions keep unchanged digits mounted on real value changes.
export function ExpressiveNumber({ value, className = '', ...props }) {
  const text = String(value);
  return <span {...props} className={className} aria-label={text} data-expressive-number>
    {Array.from(text).map((digit, i) => <span aria-hidden="true" data-expressive-digit
      key={`${text.length - i}:${digit}`}>{digit}</span>)}
  </span>;
}
