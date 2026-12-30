import React,{useLayoutEffect,useRef} from 'react';
import {PlayCircle} from 'lucide-react';
import {GuidePlayer} from '../tutorials/FirstBedsGuide';

export const OnboardingGuideTrigger=React.forwardRef(function OnboardingGuideTrigger({media,onClick},ref){
 return <button ref={ref} type="button" onClick={onClick} className="mt-4 flex min-h-[60px] w-full items-center gap-3 rounded-inner px-2 py-2 text-left surface-control" data-onboarding-guide>
   <span className="relative aspect-video w-[84px] shrink-0 overflow-hidden rounded-inner bg-muted">
     <img alt="" src={media.thumbnail} referrerPolicy="no-referrer" className="h-full w-full object-cover"/>
     <PlayCircle aria-hidden="true" className="absolute bottom-1 left-1 size-5 rounded-full bg-black/65 text-white"/>
   </span>
   <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Watch guide</span><span className="block text-xs text-muted-foreground">Chapter {media.chapter} · {media.duration}</span></span>
 </button>;
});
export function OnboardingGuidePlayer({media,onClose}){
 const heading=useRef(null);
 useLayoutEffect(()=>{heading.current?.focus({preventScroll:true});},[]);
 return <section aria-labelledby="onboarding-guide-title" className="space-y-3" onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();onClose();}}}>
   <h2 ref={heading} tabIndex={-1} id="onboarding-guide-title" className="text-xl font-semibold">{media.title}</h2>
   <GuidePlayer media={media}/>
   <button type="button" onClick={onClose} className="flex min-h-11 w-full items-center justify-center rounded-button surface-card px-4 text-sm font-semibold">Continue registration</button>
 </section>;
}
