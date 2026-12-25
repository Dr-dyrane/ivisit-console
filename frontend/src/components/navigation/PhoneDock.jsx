import React from 'react';
import { navigationIdentity } from '../../config/navigationIdentity';
import {motion} from 'framer-motion';
import {TapLink} from '../mobile/canon/TapLink';
import {mobileMotion} from '../mobile/mobileMotion';
import {usePhoneNotifications} from '../common/notification-center/PhoneNotificationContext';
export function PhoneDock({items,activePath,reduceMotion,tablet=false}){
 const {unreadCount=0}=usePhoneNotifications()||{};
 const slots=[{id:'search',path:'/search',label:'Search'},...items,{id:'notifications',path:'/notifications',label:'Notifications'}];
 return <nav className={`compact-dock-island chrome-glass phone-five-dock ${tablet?'tablet-five-dock':''}`} style={{'--dock-slots':slots.length}} aria-label="Primary mobile">
 {slots.map(item=>{
   const Icon=navigationIdentity(item.path).icon;
   const active=activePath===item.path||(item.path!=='/'&&activePath.startsWith(item.path+'/'));
   return <TapLink key={item.id} to={item.path} title={item.label} aria-label={item.id==='notifications'&&unreadCount?item.label+', '+unreadCount+' unread':item.label} aria-current={active?'page':undefined} data-state={active?'active':'idle'} className="compact-dock-tab">
   {active&&<motion.span data-dock-indicator aria-hidden="true" layoutId={reduceMotion?undefined:'phone-dock-current'} initial={false} transition={reduceMotion?{duration:0}:mobileMotion.spring} className="compact-dock-indicator"/>}
   <Icon className="phone-dock-glyph" strokeWidth={2.6} aria-hidden="true"/>
   {item.id==='notifications'&&unreadCount>0&&<span className="phone-dock-unread" aria-hidden="true"/>}
   </TapLink>
 })}
 </nav>
}
