import React from 'react';
import { Loader2, ChevronRight } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { TapButton } from '../../../components/mobile/canon/Tap';
import {IviMark} from './IviMark';
import { useConsoleCopilot } from '../ConsoleCopilotContext';

export const CopilotActionButton = ({
  label,
  request,
  className = '',
  compact = false,
  iconOnly = false,
  onBeforeOpen,
}) => {
  const { available, openCopilot, isPreparing } = useConsoleCopilot();

  if(iconOnly) return (
    <ActionTooltip label={label}><TapButton aria-label={label} aria-haspopup="dialog" aria-busy={isPreparing}
      data-copilot-trigger="true" disabled={!available||!request||isPreparing}
      onClick={()=>{onBeforeOpen?.();openCopilot(request);}}
      className="flex h-[44px] w-[44px] items-center justify-center rounded-pill text-foreground hover:bg-foreground/10 disabled:opacity-40">
      {isPreparing?<Loader2 className="h-5 w-5 animate-spin" aria-hidden="true"/>:<IviMark size={24}/>}
    </TapButton></ActionTooltip>
  );
  return (
    <Button
      type="button"
      variant="ghost"
      className={`${compact ? 'h-10 text-sm' : 'h-11 text-sm'} w-full rounded-button bg-muted/25 font-semibold text-muted-foreground transition-all hover:bg-foreground/10 hover:text-foreground focus-visible:bg-foreground/10 focus-visible:text-foreground active:scale-[0.99] active:bg-foreground/15 ${className}`}
      onClick={() => {
        onBeforeOpen?.();
        openCopilot(request);
      }}
      disabled={!available || !request || isPreparing}
      aria-busy={isPreparing}
      title={available ? undefined : 'Ivi is unavailable on this surface.'}
      data-copilot-trigger="true"
    >
      {isPreparing&&<Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
      {isPreparing ? 'Preparing' : label}{!isPreparing&&<ChevronRight size={16} className="ml-1" aria-hidden="true"/>}
    </Button>
  );
};
