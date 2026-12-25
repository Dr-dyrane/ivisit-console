import React from 'react';
import { ChevronRight } from 'lucide-react';
import { revealOnDetailsOpen } from '../../utils/revealDisclosure';

/** Secondary information stays discoverable without competing with the primary intent. */
export const InfoDisclosure = ({label,children,groupedContent=false}) => (
  <details onToggle={revealOnDetailsOpen} data-info-disclosure className={groupedContent ? "group" : "group rounded-card surface-card p-3"}>
    <summary data-interactive-row className={`rounded-inner cursor-pointer list-none flex min-h-11 items-center justify-between gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden ${groupedContent ? "surface-card rounded-card px-4 py-3" : ""}`}>
      {label}<ChevronRight className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" aria-hidden="true"/>
    </summary>
    <div data-disclosure-content className="mt-2 space-y-2">{children}</div>
  </details>
);
