import React, { useId } from 'react';

// Method recognition, not transaction outcome. Negative space remains legible
// against both translucent themes; no additional wrapper or background tile.
function PaymentWash({id, cash = false}) {
  return <defs>
    <radialGradient id={id} cx="50%" cy="45%" r="68%">
      <stop offset="0%" stopColor="currentColor" stopOpacity={cash ? 1 : .88}/>
      <stop offset="42%" stopColor="currentColor" stopOpacity={cash ? .96 : .79}/>
      <stop offset="78%" stopColor="currentColor" stopOpacity={cash ? .68 : .52}/>
      <stop offset="100%" stopColor="currentColor" stopOpacity={cash ? .38 : .28}/>
    </radialGradient>
  </defs>;
}
export function CashStackGlyph({size=20,className='',...props}) {
  const gradientId = `cash-wash-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill={`url(#${gradientId})`} aria-hidden="true" focusable="false" {...props}>
    <PaymentWash id={gradientId} cash/>
    <rect x="3" y="6" width="19" height="11" rx="1.3" transform="rotate(18 12.5 11.5)" opacity=".5"/>
    <rect x="2" y="5" width="20" height="11" rx="1.3" transform="rotate(8 12 10.5)" opacity=".76"/>
    <path fillRule="evenodd" d="M1.5 3.5h19a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-19A1.5 1.5 0 0 1 0 13V5a1.5 1.5 0 0 1 1.5-1.5ZM10 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm7.7 1.2a.85.85 0 1 0 0 1.7.85.85 0 0 0 0-1.7Zm0 2.5a.85.85 0 1 0 0 1.7.85.85 0 0 0 0-1.7Z"/>
  </svg>;
}
export function PaymentCardGlyph({size=20,className='',...props}) {
  const gradientId = `card-wash-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill={`url(#${gradientId})`} aria-hidden="true" focusable="false" {...props}>
    <PaymentWash id={gradientId}/>
    <path fillRule="evenodd" d="M3.5 4.5h17a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5h-17A2.5 2.5 0 0 1 1 17V7A2.5 2.5 0 0 1 3.5 4.5ZM3 8.2h18v2.4H3V8.2Zm1.5 5.3h5.3v2.8H4.5v-2.8Zm9.5 3h5.5v-1.4H14v1.4Z"/>
  </svg>;
}
