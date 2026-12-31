import React, { useCallback, useEffect } from 'react';
import { QuickSearch } from './QuickSearch';
import { MobilePageShell } from '../mobile/MobilePageShell';
import { MobileHeading } from '../mobile/canon/MobileHero';
import { NotificationListState, MarkAllReadButton } from '../common/notification-center/NotificationContent';
import { usePhoneNotifications } from '../common/notification-center/PhoneNotificationContext';
import { useNotificationCenterController } from '../common/notification-center/useNotificationCenterController';

export function SearchPage() {
  const noClose=useCallback(()=>{},[]);
  return <MobilePageShell fillViewport><section className="space-y-4" data-utility-page="search">
    <MobileHeading title="Search" hideSummary prominent/>
    <div data-mobile-canvas-gutter className="px-4"><QuickSearch isOpen onClose={noClose} page /></div>
  </section></MobilePageShell>;
}
export function NotificationsPage() {
  const controller=usePhoneNotifications();
  return controller ? <NotificationsContent controller={controller}/> : <StandaloneNotifications/>;
}
function StandaloneNotifications(){
  const controller=useNotificationCenterController();
  return <NotificationsContent controller={controller}/>;
}
function NotificationsContent({controller}){
  const {fetchNotifications}=controller;
  useEffect(()=>{fetchNotifications({force:true});},[fetchNotifications]);
  return <MobilePageShell fillViewport><section className="space-y-4" data-utility-page="notifications">
    <MobileHeading title="Notifications" hideSummary prominent/>
    <div data-mobile-canvas-gutter className="px-4 space-y-4"><NotificationListState surface="page" controller={controller}/>{controller.notifications.length>0 && <MarkAllReadButton controller={controller}/>}</div>
  </section></MobilePageShell>;
}
