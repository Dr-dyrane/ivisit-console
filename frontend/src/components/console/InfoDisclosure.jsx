import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { revealOnDetailsOpen } from '../../utils/revealDisclosure';

/** Secondary information stays discoverable without competing with the primary intent. */
export const InfoDisclosure = ({label,children,groupedContent=false, lazy=false, suggested=false, icon:Icon}) => {
  const [opened,setOpened]=useState(false);
  return <details onToggle={event=>{setOpened(event.currentTarget.open);revealOnDetailsOpen(event);}} data-info-disclosure className={groupedContent ? "group" : "group rounded-card surface-card p-3"}>
    <summary data-interactive-row data-suggested-action={suggested || undefined} className={`rounded-inner cursor-pointer list-none flex min-h-11 items-center justify-between gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden hover:bg-foreground/10 ${groupedContent ? "surface-card rounded-card px-4 py-3" : ""} ${suggested ? "!bg-sky-500/[0.09] hover:!bg-sky-500/[0.14]" : ""}`}>
      <span className="flex items-center gap-3">{Icon&&<Icon className="h-4 w-4 text-sky-600 dark:text-sky-200" aria-hidden="true"/>}{label}</span><ChevronRight className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" aria-hidden="true"/>
    </summary>
    <div data-disclosure-content className="mt-2 space-y-2">{(!lazy||opened)&&children}</div>
  </details>;
};
