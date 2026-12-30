import React,{useRef,useState,useLayoutEffect} from 'react';
import {ChevronRight, PlayCircle} from 'lucide-react';
import {Button} from '../ui/button';
import {MobileDetailSheet} from '../mobile/MobileDetailSheet';
import {WorkflowSheetHeader} from '../mobile/canon/WorkflowSheetNavigation';
import {usePrivateGuideAssets} from './usePrivateGuideMedia';
import {FIRST_BEDS_ID} from '../../services/supportGuideMedia';
import {groupedGuideMedia} from './guideSeries';

export const FIRST_BEDS_TOPIC=Object.freeze({id:FIRST_BEDS_ID,steps:[
  'Open Hospitals and select your facility.',
  'Open bed capacity, record total and available beds, then review your changes.',
  'Confirm and verify the reported capacity.'
]});
const guideTone={ [FIRST_BEDS_ID]:'bg-emerald-900/70' };
export function FirstBedsWatchAction({onClick}){
  return <Button type="button" variant="ghost" className="h-11 w-fit gap-2 rounded-pill px-3 text-sm font-medium" data-first-beds-watch onClick={onClick}><PlayCircle aria-hidden="true" className="h-5 w-5 text-primary"/>Watch guide</Button>;
}
export function GuidePlayer({media}){
  const [failed,setFailed]=useState(false);
  const privateAssets=usePrivateGuideAssets(media.privateGuide,['video','captions','poster']);
  const source=media.privateGuide?privateAssets.urls?.video:media.src;
  const captions=media.privateGuide?privateAssets.urls?.captions:media.captions;
  const poster=media.privateGuide?privateAssets.urls?.poster:media.poster;
  const unavailable=failed||Boolean(media.privateGuide&&privateAssets.error);
  const steps=media.steps||(media.id===FIRST_BEDS_TOPIC.id?FIRST_BEDS_TOPIC.steps:[]);
  return <section className="space-y-4 pb-4" aria-label={media.title} data-first-beds-player>
    {unavailable?<p className="p-4 rounded-inner surface-control text-sm text-muted-foreground" role="status">{steps.length?'You can follow the written steps.':'Guide unavailable.'}</p>:!source?<p className="p-4 text-sm text-muted-foreground" role="status">Loading guide…</p>:
      <video className="mx-auto block h-auto w-auto max-w-full max-h-[54dvh] aspect-[9/16] rounded-inner object-contain bg-black" aria-label={media.title} controls playsInline preload={media.publicOnboarding?"none":"metadata"} crossOrigin={media.publicOnboarding?"anonymous":undefined} poster={poster} src={source} onError={()=>setFailed(true)}>{captions&&<track kind="captions" srcLang="en" label="English" src={captions} default/>}</video>}
    {steps.length>0&&<details className="rounded-inner surface-control p-3 text-sm" open={unavailable||undefined}><summary className="cursor-pointer font-medium">Written steps</summary><ol className="mt-3 list-decimal pl-5 space-y-2 text-muted-foreground">{steps.map(step=><li key={step}>{step}</li>)}</ol></details>}
  </section>;
}
function GuideThumbnail({media}){
  const result=usePrivateGuideAssets(media.privateGuide,['thumbnail']);
  const source=media.privateGuide?result.urls?.thumbnail:media.thumbnail;
  return source?<img src={source} alt="" referrerPolicy={media.publicOnboarding?"no-referrer":undefined} className="h-full w-full rounded-md object-cover"/>:null;
}
function scrollHost(node){
  let el=node?.parentElement;
  while(el){if(/(auto|scroll)/.test(getComputedStyle(el).overflowY))return el;el=el.parentElement;}
  return null;
}
export function GuidesWorkflow({media,onBack,pinnedId}){
  const [selected,setSelected]=useState(null);
  const list=useRef(null),saved=useRef(null),player=useRef(null);
  useLayoutEffect(()=>{if(selected&&!media.some(item=>item.id===selected.id&&item.privateGuide?.row.version===selected.privateGuide?.row.version))setSelected(null);},[media,selected]);
  const groups=groupedGuideMedia(media,pinnedId);
  const openGuide=(item,button)=>{
    const host=scrollHost(list.current);
    saved.current={button,top:host?.scrollTop||0};
    setSelected(item);
  };
  useLayoutEffect(()=>{
    const host=scrollHost(selected?player.current:list.current);
    if(selected){if(host)host.scrollTop=0;player.current?.focus({preventScroll:true});}
    else if(saved.current){const snapshot=saved.current;requestAnimationFrame(()=>{if(host)host.scrollTop=snapshot.top;snapshot.button?.focus({preventScroll:true});});}
  },[selected]);
  return <>
    <WorkflowSheetHeader title={selected?selected.title:'Watch guides'} onBack={selected?()=>setSelected(null):onBack}/>
    <div ref={list} hidden={Boolean(selected)} className="space-y-1 pb-4" data-guide-library>
      {groups.map(({group,items})=><section key={group} aria-label={group} className="space-y-1 pb-2">
        <h3 className="px-2 pt-2 text-xs font-semibold text-muted-foreground">{group}</h3>
        {items.map(item=><button key={item.id} type="button" onClick={e=>openGuide(item,e.currentTarget)} className="flex min-h-[88px] w-full items-center gap-3 rounded-inner px-2 py-2 text-left hover:bg-foreground/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px]" data-guide-id={item.id}>
        <span className={'relative grid w-28 aspect-video shrink-0 place-items-center overflow-hidden rounded-inner p-1 ' + (guideTone[item.id]||'surface-control')}><GuideThumbnail media={item}/><PlayCircle aria-hidden="true" className="absolute left-2 bottom-2 size-5 rounded-full bg-black/60 text-white"/><span className="absolute right-2 bottom-2 rounded bg-black/75 px-1 text-[10px] font-medium tabular-nums text-white">{item.duration}</span></span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{item.title}</span>{(item.id===pinnedId)&&<span className="mt-1 block text-xs text-muted-foreground">Recommended</span>}</span>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true"/>
      </button>)}
      </section>)}
    </div>
    {selected&&<div ref={player} tabIndex={-1}><GuidePlayer key={selected.id} media={selected}/></div>}
  </>;
}
export function FirstBedsTopicSheet({open,onClose,media}){
  return open&&media?<MobileDetailSheet isOpen onClose={onClose} title="Watch guides" focusedMaterial workflowActive onWorkflowClose={onClose} workflow={<GuidesWorkflow media={media}/>}/>:null;
}
