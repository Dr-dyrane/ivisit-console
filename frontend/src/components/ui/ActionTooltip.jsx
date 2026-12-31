import React from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip';

// A labelled icon retains its accessible name and shares the Console's glass tooltip.
export function ActionTooltip({ label, children, side = 'top' }) {
  return <TooltipProvider delayDuration={300}>
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side} sideOffset={6} collisionPadding={12}>{label}</TooltipContent>
    </Tooltip>
  </TooltipProvider>;
}
