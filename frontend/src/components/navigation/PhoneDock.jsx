import React from 'react';
import { navigationIdentity } from '../../config/navigationIdentity';
import { DockGlyph, hasDockGlyph } from './DockGlyph';
import {motion} from 'framer-motion';
import {TapLink} from '../mobile/canon/TapLink';
import {mobileMotion} from '../mobile/mobileMotion';
import {usePhoneNotifications} from '../common/notification-center/PhoneNotificationContext';
import {IviMark} from '../../features/copilot/components/IviMark';
import {AccountOrb} from './AccountOrb';
import {TapButton} from '../mobile/canon/Tap';
import {Tooltip,TooltipProvider,TooltipTrigger,TooltipContent} from '../ui/tooltip';
const DockTooltip=({side="right",label,children})=><Tooltip><TooltipTrigger asChild>{children}</TooltipTrigger><TooltipContent side={side} sideOffset={10}>{label}</TooltipContent></Tooltip>;
export function PhoneDock({items,activePath,reduceMotion,tablet=false,vertical=false,onOpenMenu,menuOpen=false,profile,user,onAskIvi,iviUnavailable=false}){
 const {unreadCount=0,unreadCountExact=false}=usePhoneNotifications()||{};
 const slots=[{id:'search',path:'/search',label:'Search'},...items,{id:'notifications',path:'/notifications',label:'Notifications'}];
 return <TooltipProvider delayDuration={250}><nav className={`compact-dock-island chrome-glass phone-five-dock ${tablet?'tablet-five-dock':''} ${vertical?'desktop-vertical-dock':''}`} style={{'--dock-slots':slots.length}} aria-label={vertical?'Primary desktop':'Primary mobile'} data-desktop-dock={vertical?'true':undefined} data-modal-chrome={vertical?'true':undefined}>
 {slots.map(item=>{
   if(item.action==='ivi') return <DockTooltip key={item.id} side={vertical?"right":"top"} label={item.label}><TapButton onClick={onAskIvi} disabled={iviUnavailable} aria-label={item.label} aria-haspopup="dialog" className="compact-dock-tab"><IviMark size={28}/></TapButton></DockTooltip>;
   if(item.disabled) return <TapButton key={item.id} disabled aria-label={item.label} className="compact-dock-tab opacity-30"/>;
   const Icon=navigationIdentity(item.path).icon;
   const active=activePath===item.path||(item.path!=='/'&&activePath.startsWith(item.path+'/'));
   return <DockTooltip key={item.id} side={vertical?"right":"top"} label={item.label}><TapLink to={item.path} aria-label={item.id==='notifications'&&unreadCount?item.label+', '+unreadCount+(unreadCountExact?'':' or more')+' unread':item.label} aria-current={active?'page':undefined} data-state={active?'active':'idle'} className="compact-dock-tab">
   {active&&<motion.span data-dock-indicator aria-hidden="true" layoutId={reduceMotion?undefined:vertical?'desktop-dock-current':'phone-dock-current'} initial={false} transition={reduceMotion?{duration:0}:mobileMotion.spring} className="compact-dock-indicator"/>}
   {hasDockGlyph(item.id)?<DockGlyph id={item.id}/>:<Icon className="phone-dock-glyph" strokeWidth={2.6} aria-hidden="true"/>}
   {item.id==='notifications'&&unreadCount>0&&<span className="phone-dock-unread" aria-hidden="true"/>}
   </TapLink></DockTooltip>
 })}
 {vertical&&<DockTooltip label="Menu"><TapButton onClick={onOpenMenu} aria-label="Open account menu" aria-expanded={menuOpen} aria-haspopup="dialog" className="desktop-dock-avatar flex items-center justify-center rounded-pill"><AccountOrb profile={profile} user={user}/></TapButton></DockTooltip>}
 </nav></TooltipProvider>
}
