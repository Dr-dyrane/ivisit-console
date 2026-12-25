import React from 'react';
import { ChevronRight } from 'lucide-react';

/** Secondary information stays discoverable without competing with the primary intent. */
export const InfoDisclosure = ({label,children}) => (
  <details data-info-disclosure className="group rounded-card surface-card p-3">
    <summary className="cursor-pointer list-none flex min-h-11 items-center justify-between gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
      {label}<ChevronRight className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" aria-hidden="true"/>
    </summary>
    <div className="mt-2 space-y-2">{children}</div>
  </details>
);
