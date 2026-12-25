import React, { useLayoutEffect, useRef, useState } from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip';

// Shared single-line overflow material. Measure rather than fading short text;
// a mask reveals the real underlying canvas without laying another color over it.
// The existing app tooltip reveals overflowing values without another tap target.
export function FadingText({as:Tag='span',className='',children,title,...props}) {
  const ref=useRef(null);
  const [overflow,setOverflow]=useState(false);
  const [open,setOpen]=useState(false);
  useLayoutEffect(()=>{
    const node=ref.current;
    if(!node)return;
    const update=()=>{
      const clipped=node.scrollWidth>node.clientWidth+1;
      node.toggleAttribute('data-text-overflow',clipped);
      setOverflow(clipped);
      if(!clipped)setOpen(false);
    };
    update();
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(update):null;
    observer?.observe(node);
    let active=true;
    document.fonts?.ready.then(()=>{if(active)update();});
    return ()=>{active=false;observer?.disconnect();};
  },[children]);
  const text=<Tag ref={ref} className={`fading-text ${className}`} {...props}>{children}</Tag>;
  return <TooltipProvider delayDuration={350}>
    <Tooltip open={Boolean(title && overflow && open)} onOpenChange={next=>setOpen(Boolean(next&&title&&overflow))}>
      <TooltipTrigger asChild>{text}</TooltipTrigger>
      {title && overflow && <TooltipContent data-record-overflow-tooltip onClick={event=>event.stopPropagation()} onPointerDown={event=>event.stopPropagation()} sideOffset={6} collisionPadding={12} className="max-w-[min(320px,calc(100vw-24px))] whitespace-normal break-words rounded-inner select-text">{title}</TooltipContent>}
    </Tooltip>
  </TooltipProvider>;
}
