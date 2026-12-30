import React, { useRef } from 'react';
import { MobileRequestRow } from '../../mobile/requests/MobileEmergencyList';

export function MapRequestRow({ request, selected, onOpen }) {
  const row = useRef(null);
  return (
    <div ref={row} className="min-w-0 flex-1">
      <MobileRequestRow
        request={request}
        current={selected}
        inlineDetail
        dataAttr="data-map-request-row"
        // Map captures scroll and detent from the current row's enclosing sheet.
        onOpen={() => onOpen?.({ currentTarget: row.current })}
      />
    </div>
  );
}
