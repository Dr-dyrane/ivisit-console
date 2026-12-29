import React, {useState} from 'react';
import '../components/map/AppMapSheet.css';
import {useAuth} from '../contexts/AuthContext';
import {AccountOrb} from '../components/navigation/AccountOrb';
import {ConsoleMenuSheet} from '../components/navigation/ConsoleMenuSheet';
import {MAP_IVI_BACK_EVENT} from '../components/map/MapIvi';
import {PageBackControl} from '../components/navigation/PageBackControl';

// App MapScreen / MapTopLeftControl: independent stack; no application chrome.
export function StandaloneMapScreen({children,inactive=false}) {
  const [menuOpen,setMenuOpen]=useState(false);
  const {profile,user}=useAuth();
  return <main id={inactive?undefined:"main-content"} data-standalone-map data-map-sheet-edge="bottom" className="standalone-map relative h-[100dvh] w-full overflow-hidden bg-background text-foreground">
    {children}
    <ConsoleMenuSheet open={!inactive&&menuOpen} onOpenChange={setMenuOpen} trigger={
      <button type="button" className="app-map-theme chrome-glass focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50" aria-label="Open account menu">
        <AccountOrb profile={profile} user={user}/>
      </button>
    } overMap />
    <PageBackControl className="app-map-back" beforeBack={event=>{const map=event.currentTarget.closest('[data-standalone-map]');return map?!map.dispatchEvent(new Event(MAP_IVI_BACK_EVENT,{cancelable:true})):false;}} />
  </main>;
}
