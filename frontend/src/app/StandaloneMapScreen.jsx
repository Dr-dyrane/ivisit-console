import React from 'react';
import {useNavigate} from 'react-router-dom';
import {ChevronLeft} from 'lucide-react';
import '../components/map/AppMapSheet.css';

// App MapScreen / MapTopLeftControl: independent stack; no application chrome.
export function StandaloneMapScreen({children,inactive=false}) {
  const navigate=useNavigate();
  const back=()=>{if(window.history.state?.idx>0)navigate(-1);else navigate('/',{replace:true});};
  return <main id={inactive?undefined:"main-content"} data-standalone-map className="standalone-map relative h-[100dvh] w-full overflow-hidden bg-background text-foreground">
    {children}
    <button className="app-map-back chrome-glass" aria-label="Back" onClick={back} type="button"><ChevronLeft size={23}/></button>
  </main>;
}
