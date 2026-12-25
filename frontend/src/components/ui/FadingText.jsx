import React, { useLayoutEffect, useRef } from 'react';

// Shared single-line overflow material. Measure rather than fading short text;
// a mask reveals the real underlying canvas without laying another color over it.
export function FadingText({as:Tag='span',className='',children,...props}) {
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const node=ref.current;
    if(!node)return;
    const update=()=>node.toggleAttribute('data-text-overflow',node.scrollWidth>node.clientWidth+1);
    update();
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(update):null;
    observer?.observe(node);
    let active=true;
    document.fonts?.ready.then(()=>{if(active)update();});
    return ()=>{active=false;observer?.disconnect();};
  },[children]);
  return <Tag ref={ref} className={`fading-text ${className}`} {...props}>{children}</Tag>;
}
