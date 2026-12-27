import React from 'react';
import {Moon, Sun} from 'lucide-react';
import '../components/map/AppMapSheet.css';
import {useTheme} from '../contexts/ThemeContext';
import {PageBackControl} from '../components/navigation/PageBackControl';

// App MapScreen / MapTopLeftControl: independent stack; no application chrome.
export function StandaloneMapScreen({children,inactive=false}) {
  const {theme,toggle}=useTheme();
  return <main id={inactive?undefined:"main-content"} data-standalone-map data-map-sheet-edge="top" className="standalone-map relative h-[100dvh] w-full overflow-hidden bg-background text-foreground">
    {children}
    <button type="button" onClick={toggle} className="app-map-theme chrome-glass focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50" aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'}>{theme==='dark'?<Sun size={21}/>:<Moon size={21}/>}</button>
    <PageBackControl className="app-map-back" />
  </main>;
}
