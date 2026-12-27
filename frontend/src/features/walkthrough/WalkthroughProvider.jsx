import React,{createContext,useContext,useState,useEffect} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {Compass,ArrowRight} from 'lucide-react';
import {useAuth} from '../../contexts/AuthContext';
import {demoPreviewEnabled} from '../../lib/supabase';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '../../components/ui/dialog';
import {MOBILE_FOCUSED_SHEET_MATERIAL} from '../../components/mobile/canon/constants';
import {SettingsActionRow,SettingsSection} from '../../components/mobile/settings/MobileSettingsPrimitives';
import {guideScope,guideSteps,readGuide,writeGuide,blankGuide} from './guideModel';

const GuideContext=createContext(null);
export function WalkthroughProvider({children}) {
  const auth=useAuth();
  const scope=guideScope(auth,demoPreviewEnabled);
  const location=useLocation(),navigate=useNavigate();
  return <ScopedWalkthrough {...{scope,location,navigate}} profile={auth.profile}>{children}</ScopedWalkthrough>;
}
function ScopedWalkthrough({scope,profile,children,location,navigate}) {
  const [saved,setSaved]=useState(()=>({scope,state:readGuide(scope)}));
  const state=saved.scope===scope?saved.state:readGuide(scope);
  const setState=update=>setSaved(old=>({scope,state:typeof update==='function'?update(old.scope===scope?old.state:readGuide(scope)):update}));
  const [open,setOpen]=useState(false);
  if(saved.scope!==scope){setSaved({scope,state});setOpen(false);}
  const steps=guideSteps(profile);
  const at=Math.min(state.at,Math.max(0,steps.length-1));
  const step=steps[at];
  const previousPath=React.useRef(location.pathname);
  const returnFocus=React.useRef(null);
  useEffect(()=>{writeGuide(scope,state);},[scope,state]);
  useEffect(()=>{
    if(previousPath.current!==location.pathname){setOpen(false);previousPath.current=location.pathname;}
  },[location.pathname]);
  const pause=()=>{setOpen(false);setState(old=>({...old,status:'paused'}));};
  const finish=()=>{setOpen(false);setState(old=>({...old,status:'done'}));};
  const begin=(event)=>{returnFocus.current=event?.currentTarget instanceof HTMLElement?event.currentTarget:document.activeElement;setState(old=>old.status==='done'?{...blankGuide(),quiet:old.quiet}:old);setOpen(true);};
  const advance=()=>at===steps.length-1?finish():setState(old=>({...old,at:at+1,status:'paused'}));
  const visit=()=>{
    if(!step)return;
    if(at===steps.length-1)finish();else {setState(old=>({...old,at:at+1,status:'paused'}));setOpen(false);}
    returnFocus.current=null;
    navigate(step.path);
  };
  const restoreFocus=event=>{
    event.preventDefault();
    const target=returnFocus.current;
    returnFocus.current=null;
    if(!target)return; // route navigation owns destination focus
    if(target.isConnected){target.focus({preventScroll:true});return;}
    // The Today invitation may disappear after completion or opting out.
    const main=document.getElementById('main-content');
    if(main){
      if(!main.hasAttribute('tabindex'))main.setAttribute('tabindex','-1');
      main.focus({preventScroll:true});
    }
  };
  return <GuideContext.Provider value={scope&&steps.length?{state,begin}:null}>
    {children}
    {scope&&step&&<Dialog open={open} onOpenChange={value=>value?setOpen(true):pause()}>
      <DialogContent className={MOBILE_FOCUSED_SHEET_MATERIAL+' motion-reduce:animate-none gap-5'} data-testid="workspace-guide" onCloseAutoFocus={restoreFocus}>
        <div className="flex items-center gap-3 pt-3">
          <Compass className="h-8 w-8 text-primary" aria-hidden="true"/>
          <span className="text-xs font-medium text-muted-foreground">Workspace guide ┬╖ {at+1} of {steps.length}</span>
        </div>
        <div className="flex gap-1" aria-hidden="true">{steps.map((item,i)=><span key={item.path} className={'h-1 flex-1 rounded-pill '+(i<=at?'bg-primary':'bg-muted')}/>)}</div>
        <DialogTitle className="text-xl font-semibold" aria-live="polite">{step.title}</DialogTitle>
        <DialogDescription>{step.detail} {demoPreviewEnabled?'This is a sample-data session.':''}</DialogDescription>
        <div className="flex flex-wrap gap-2">
          {location.pathname!==step.path&&<button type="button" onClick={visit} className="rounded-button bg-muted px-4 py-3 text-sm font-medium">Open workspace <ArrowRight className="inline h-4 w-4 ml-1"/></button>}
          <button type="button" onClick={advance} className="rounded-button bg-primary text-primary-foreground px-4 py-3 text-sm font-semibold">{at===steps.length-1?'Done':'Next'}</button>
          {at>0&&<button type="button" onClick={()=>setState(old=>({...old,at:at-1}))} className="rounded-button px-4 py-3 text-sm">Back</button>}
        </div>
        <label className="flex items-center gap-3 text-sm text-muted-foreground"><input type="checkbox" checked={state.quiet} onChange={e=>setState(old=>({...old,quiet:e.target.checked}))}/> Don't remind me again</label>
        <button type="button" className="text-sm text-muted-foreground text-left" onClick={pause}>Skip for now</button>
      </DialogContent>
    </Dialog>}
  </GuideContext.Provider>;
}
export function TodayGuideEntry() {
  const guide=useContext(GuideContext);
  if(!guide||guide.state.quiet||guide.state.status==='done')return null;
  return <div className="px-4 py-2 flex justify-center"><button type="button" onClick={guide.begin} className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-button px-3 py-2"><Compass className="h-4 w-4" aria-hidden="true"/>{guide.state.status==='paused'?'Resume workspace guide':'Explore your workspace'}</button></div>;
}
export function SettingsGuideEntry() {
  const guide=useContext(GuideContext);
  if(!guide)return null;
  return <SettingsSection label="Workspace guide"><SettingsActionRow icon={Compass} title={guide.state.status==='done'?'Restart workspace guide':guide.state.status==='paused'?'Resume workspace guide':'Workspace guide'} onClick={guide.begin}/></SettingsSection>;
}
