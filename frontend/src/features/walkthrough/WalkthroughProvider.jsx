import React,{createContext,useContext,useState,useEffect} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {Compass,ArrowRight,ChevronLeft,X} from 'lucide-react';
import {useAuth} from '../../contexts/AuthContext';
import {demoPreviewEnabled} from '../../lib/supabase';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '../../components/ui/dialog';
import {MOBILE_FOCUSED_SHEET_MATERIAL,MOBILE_SHEET_SCRIM} from '../../components/mobile/canon/constants';
import {navigationIdentity} from '../../config/navigationIdentity';
import {COMPACT_DISPLAY_HEADLINE} from '../../components/console/SignalPanel';
import {TapButton} from '../../components/mobile/canon/Tap';
import {WorkflowTapButton} from '../../components/mobile/canon/WorkflowTapButton';
import {SettingsActionRow,SettingsSection} from '../../components/mobile/settings/MobileSettingsPrimitives';
import {guideScope,guideSteps,readGuide,writeGuide,blankGuide} from './guideModel';
import {useTodayInvitation,deferTodayInvitation} from './todayInvitation';

const GuideContext=createContext(null);
export const useWorkspaceGuide=()=>useContext(GuideContext);
export function WalkthroughProvider({children}) {
  const auth=useAuth();
  const demo=auth.isIsolatedDemo===true||demoPreviewEnabled;
  const scope=guideScope(auth,demo);
  const location=useLocation(),navigate=useNavigate();
  return <ScopedWalkthrough {...{scope,location,navigate}} profile={auth.profile} demo={demo}>{children}</ScopedWalkthrough>;
}
function ScopedWalkthrough({scope,profile,children,location,navigate,demo}) {
  const [saved,setSaved]=useState(()=>({scope,state:readGuide(scope)}));
  const state=saved.scope===scope?saved.state:readGuide(scope);
  const setState=update=>setSaved(old=>({scope,state:typeof update==='function'?update(old.scope===scope?old.state:readGuide(scope)):update}));
  const [open,setOpen]=useState(false);
  if(saved.scope!==scope){setSaved({scope,state});setOpen(false);}
  const steps=guideSteps(profile,Boolean(useAuth().demoRoster));
  const at=Math.min(state.at,Math.max(0,steps.length-1));
  const step=steps[at];
  const StepIcon=step?navigationIdentity(step.path).icon:Compass;
  const canVisit=Boolean(step&&location.pathname!==step.path);
  const previousPath=React.useRef(location.pathname);
  const pendingVisit=React.useRef(null);
  const returnFocus=React.useRef(null);
  useEffect(()=>{writeGuide(scope,state);},[scope,state]);
  useEffect(()=>{
    if(previousPath.current!==location.pathname){
      setOpen(false);
      previousPath.current=location.pathname;
      const visit=pendingVisit.current;
      pendingVisit.current=null;
      if(visit?.scope===scope&&visit.path===location.pathname&&steps[visit.at]?.path===visit.path){
        setSaved(old=>({scope,state:{...(old.scope===scope?old.state:readGuide(scope)),at:visit.at===steps.length-1?visit.at:visit.at+1,status:visit.at===steps.length-1?'done':'paused'}}));
      }
    }
  },[location.pathname,scope,steps]);
  const pause=()=>{setOpen(false);setState(old=>({...old,status:'paused'}));};
  const defer=()=>{deferTodayInvitation(scope,'guide');pause();};
  const finish=()=>{setOpen(false);setState(old=>({...old,status:'done'}));};
  const begin=(event)=>{returnFocus.current=event?.currentTarget instanceof HTMLElement?event.currentTarget:document.activeElement;setState(old=>old.status==='done'?{...blankGuide(),quiet:old.quiet}:old);setOpen(true);};
  const advance=()=>at===steps.length-1?finish():setState(old=>({...old,at:at+1,status:'paused'}));
  const visit=()=>{
    if(!step||!canVisit)return;
    pendingVisit.current={scope,path:step.path,at};
    returnFocus.current=null;
    // Finish or advance only after the authorized destination actually opens.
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
  return <GuideContext.Provider value={scope&&steps.length?{state,begin,scope,openSetup:()=>navigate('/?setup=1')}:null}>
    {children}
    {scope&&step&&<Dialog open={open} onOpenChange={value=>value?setOpen(true):pause()}>
      <DialogContent className={MOBILE_FOCUSED_SHEET_MATERIAL+' motion-reduce:!animate-none gap-6 sm:max-w-[450px]'} overlayClassName={MOBILE_SHEET_SCRIM+' motion-reduce:!animate-none'} data-testid="workspace-guide" onCloseAutoFocus={restoreFocus}>
        <header className="min-w-0 space-y-3 pt-3 pr-7">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <Compass className="h-4 w-4" aria-hidden="true"/>
            <span>Workspace guide</span><span aria-hidden="true">·</span><span>{at+1} of {steps.length}</span>
          </div>
          <div role="progressbar" aria-label="Workspace guide progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={at+1}
            className="flex gap-1">{steps.map((item,i)=><span key={item.id||item.path} aria-hidden="true" className={'h-1 flex-1 rounded-pill '+(i<=at?'bg-foreground':'bg-foreground/[0.08]')}/>)}</div>
        </header>
        <div className="min-w-0 space-y-3 py-3 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-icon identity-orb bg-foreground/[0.055] text-foreground dark:bg-white/[0.07]"><StepIcon className="h-6 w-6" aria-hidden="true"/></span>
          <DialogTitle className={COMPACT_DISPLAY_HEADLINE+' leading-tight'} aria-live="polite">{step.title}</DialogTitle>
          <DialogDescription className="mx-auto max-w-[32ch] text-sm leading-6 text-muted-foreground">{step.detail}</DialogDescription>
          {demo&&<p className="text-xs text-muted-foreground">Demo · Sample data</p>}
        </div>
        <div className="space-y-3">
          {canVisit&&<WorkflowTapButton variant="outline" aria-label={'Open workspace: '+step.title} onClick={visit} className="flex h-12 w-full justify-between font-semibold">Open workspace <ArrowRight aria-hidden="true"/></WorkflowTapButton>}
          <div className="flex items-center gap-2">
            {at>0&&<WorkflowTapButton variant="ghost" onClick={()=>setState(old=>({...old,at:at-1}))} className="h-12 shrink-0 px-3 text-muted-foreground"><ChevronLeft aria-hidden="true"/> Back</WorkflowTapButton>}
            <WorkflowTapButton variant="default" onClick={advance} className="h-12 min-w-0 flex-1 font-semibold">{at===steps.length-1?'Done':'Next'}{at<steps.length-1&&<ArrowRight aria-hidden="true"/>}</WorkflowTapButton>
          </div>
        </div>
        <div className="space-y-2">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-muted-foreground"><input type="checkbox" className="h-4 w-4 shrink-0 accent-foreground" checked={state.quiet} onChange={e=>setState(old=>({...old,quiet:e.target.checked}))}/> Don't remind me again</label>
          <TapButton className="min-h-11 w-full rounded-button text-sm font-medium text-muted-foreground hover:bg-foreground/[0.045] hover:text-foreground" onClick={defer}>Skip for now</TapButton>
        </div>
      </DialogContent>
    </Dialog>}
  </GuideContext.Provider>;
}
function useGuideInvitation(){
  const guide=useContext(GuideContext);
  const invitation=useTodayInvitation(guide?.scope,'guide',Boolean(guide&&!guide.state.quiet&&guide.state.status!=='done'));
  return {guide,invitation};
}
function GuideInvitationFace({guide,invitation}){
  if(!invitation.visible)return null;
  const label=guide.state.status==='paused'?'Resume workspace guide':'Explore your workspace';
  return <section data-today-guide-entry className="relative">
    <div data-today-guide-face className="relative surface-stack-face surface-page-elevation rounded-card">
      <TapButton onClick={invitation.dismiss} aria-label="Dismiss workspace guide" data-today-guide-close data-invitation-close className="absolute z-10 right-0 top-0 flex h-11 w-11 items-center justify-center rounded-pill text-muted-foreground hover:text-foreground"><X className="h-4 w-4" aria-hidden="true"/></TapButton>
      <TapButton onClick={guide.begin} aria-label={label} data-today-guide-action className="flex min-h-[96px] w-full items-center gap-3 rounded-card pl-4 pr-11 py-3 text-left hover:bg-foreground/[0.045]">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill identity-orb bg-sky-500/10 text-sky-700 dark:text-sky-300"><Compass className="h-5 w-5" aria-hidden="true"/></span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-foreground">Workspace guide</span><span data-today-guide-subtitle className="mt-1 block text-xs text-muted-foreground">{label}</span></span>
        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true"/>
      </TapButton>
    </div>
  </section>;
}
export function TodayGuideEntry(){
  return <GuideInvitationFace {...useGuideInvitation()}/>;
}
export function TodayInvitationDeck({setupContent}){
  const {guide,invitation}=useGuideInvitation();
  const [selection,setSelection]=useState({scope:guide?.scope,card:'setup'});
  const both=Boolean(setupContent&&invitation.visible);
  const active=setupContent&&(!invitation.visible||selection.scope!==guide?.scope||selection.card==='setup')?'setup':'guide';
  if(!setupContent&&!invitation.visible)return null;
  return <section data-today-invitation-stack data-mobile-canvas-gutter className="px-4" aria-label="Getting started">
    <div data-today-invitation-deck data-stacked={both?'true':'false'}>
      <div data-today-invitation-face-stack className="relative isolate">
        {both&&<div data-today-invitation-back aria-hidden="true"/>}
        <div data-today-invitation-front={active} className="relative z-10">
          {active==='setup'?setupContent:<GuideInvitationFace {...{guide,invitation}}/>}
        </div>
      </div>
      {both&&<TapButton data-today-invitation-switch aria-label={active==='setup'?'Show workspace guide':'Show get started'} onClick={()=>setSelection({scope:guide?.scope,card:active==='setup'?'guide':'setup'})}>
        <span aria-hidden="true" data-current={active==='setup'}/><span aria-hidden="true" data-current={active==='guide'}/>
      </TapButton>}
    </div>
  </section>;
}
export function SettingsGuideEntry({embedded=false}) {
  const guide=useContext(GuideContext);
  if(!guide)return null;
  const entry=<SettingsActionRow icon={Compass} title={guide.state.status==='done'?'Restart workspace guide':guide.state.status==='paused'?'Resume workspace guide':'Workspace guide'} onClick={guide.begin}/>;
  return embedded?entry:<SettingsSection label="Workspace guide">{entry}</SettingsSection>;
}
