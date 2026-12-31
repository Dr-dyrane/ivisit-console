import React, {useEffect,useState,useMemo,useRef,useCallback} from 'react';
import {useNavigate,useLocation} from 'react-router-dom';
import {ChevronDown,RotateCcw,ArrowRight} from 'lucide-react';
import {AuthContext,ASSURANCE_STATUS} from '../contexts/AuthContext';
import {loadValidatedProfile} from '../contexts/auth/authIdentityProjection';
import {useAuthCapabilities} from '../contexts/auth/useAuthCapabilities';
import {createDemoRoster} from './userRoster';
import {installPreviewDemoStore,hostedDemoEnabled,localReviewEnabled} from '../lib/supabase';
import {clearPrincipalScopedQueryCache,queryClient} from '../lib/queryClient';
import {clearCurrentUserCache,primeCurrentUserCache} from '../services/authService';
import {createCleanStart} from './cleanStart';
import {CleanStartSetup} from './CleanStartSetup';
import {createIsolatedDemoStore} from './recoveredDemoStore';
import {fixturePersona,attachFixtureStore,readNativeDomainFixtureCount} from './nativeFixtureBridge';
import {beginDemoModeTransition} from './demoTransition';
import {demoPersonasForScope,readHostedDemoScope} from './demoSession';
import {notifyDemoStateChanged} from './demoStateChange';
import './recoveredDemoControls.css';

const LABELS={admin:'Platform admin',org_admin:'Organization admin',dispatcher:'Dispatcher',viewer:'Viewer',sponsor:'Sponsor',patient:'Patient'};
const STEPS={accept:'Responder accepts',arrive:'Responder arrives',acknowledge:'Patient confirms arrival',complete:'Responder completes ride'};
const roleName=role=>LABELS[role]||role.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
const unavailable=async()=>{throw new Error('Account changes are unavailable in isolated demo mode.');};
const invalidateDemoState=()=>{void queryClient.invalidateQueries();notifyDemoStateChanged();};
const resetStore=(role,scenario)=>{
  const store=attachFixtureStore(createIsolatedDemoStore(role,{scenario,localReviewEnabled,isolatePersonas:!fixturePersona(),populateReviewVisits:!fixturePersona()||Boolean(window.__ivisitFixtureMixedVisits),fixtureClaimCorrection:Boolean(fixturePersona()&&window.__ivisitFixtureClaimCorrection),fixtureOwnRequest:Boolean(fixturePersona()&&window.__ivisitFixtureOwnRequest),fixtureHospitalPaging:Boolean(fixturePersona()&&window.__ivisitFixtureHospitalPaging),fixtureStaffPaging:Boolean(fixturePersona()&&window.__ivisitFixtureStaffPaging),fixtureScheduledVisits:Boolean(fixturePersona()&&window.__ivisitFixtureScheduledVisits),fixtureVisitPaging:Boolean(fixturePersona()&&window.__ivisitFixtureVisitPaging),fixtureNotificationReceipt:Boolean(fixturePersona()&&window.__ivisitFixtureNotificationReceipt),fixtureFinancialCount:fixturePersona()?(window.__ivisitFixtureFinancialCount ?? readNativeDomainFixtureCount()):null}),role,invalidateDemoState);
  installPreviewDemoStore(store);clearPrincipalScopedQueryCache();clearCurrentUserCache();primeCurrentUserCache(store.user,store.profile);
  return store;
};
export function PreviewDemoProvider({children}){
  const navigate=useNavigate();
  const {pathname}=useLocation();
  // Scope is immutable for this document. The store and role selector never
  // acquire the live Supabase client or real organization IDs.
  const [scope]=useState(()=>localReviewEnabled ? 'admin' : (readHostedDemoScope(window.location)||'viewer'));
  const allowedRoles=demoPersonasForScope(scope);
  const canUseCleanStart=scope==='admin';
  const initialRole=localReviewEnabled ? fixturePersona()||scope : scope;
  const [role,setRole]=useState(initialRole);
  const [sessions]=useState(()=>({
    prefilled:{role:initialRole, scenario:{}},
    clean:{role:'org_admin', scenario:createCleanStart()},
  }));
  const [mode,setMode]=useState('prefilled');
  const reopen=useRef(false);
  const [store,setStore]=useState(()=>resetStore(role,sessions.prefilled.scenario));
  const [generation,setGeneration]=useState(0);
  const [open,setOpen]=useState(false);
  const [exiting,setExiting]=useState(false), [exitFailed,setExitFailed]=useState(false);
  const [events,setEvents]=useState(()=>store.events());
  const [selected,setSelected]=useState('');
  const [countdown,setCountdown]=useState(null);
  const pending=useRef(null);
  const context=useRef({store,pathname});
  context.current={store,pathname};
  const root=useRef(null);
  const capabilities=useAuthCapabilities(store.profile);
  const active=events.find(event=>event.id===selected)||events[0];
  const stop=useCallback(()=>{pending.current=null;setCountdown(null);},[]);
  const close=useCallback(()=>{stop();setOpen(false);},[stop]);
  const run=useCallback((event,token)=>{
    if(!event || (token&&pending.current!==token))return;
    const current=context.current;
    if(token&&(current.store!==token.store||current.pathname!=='/emergencies')){stop();return;}
    stop();
    if(current.store.advance(event.id,event.stage)){
      invalidateDemoState();
      setEvents(current.store.events());
      setOpen(false);
    }
  },[stop]);
  useEffect(()=>{
    let previous=new Map(store.events().map(e=>[e.id,e.stage]));
    const timer=setInterval(()=>{
      const next=store.events();
      setEvents(next);
      const token=pending.current;
      if(token&&!next.some(e=>e.id===token.event.id&&e.stage===token.event.stage)){stop();}
      if(pathname==='/emergencies'&&!fixturePersona()&&!pending.current){
        const event=next.find(e=>['accept','arrive','acknowledge','complete'].includes(e.stage)&&previous.get(e.id)!==e.stage);
        if(event){const t={event,store,deadline:Date.now()+5000};pending.current=t;setSelected(event.id);setOpen(true);setCountdown({event,seconds:5});}
      }
      previous=new Map(next.map(e=>[e.id,e.stage]));
      const t=pending.current;
      if(t&&t.store===store){
        const seconds=Math.ceil((t.deadline-Date.now())/1000);
        if(seconds<=0)run(t.event,t);else setCountdown(last=>last?.seconds===seconds?last:{event:t.event,seconds});
      }
    },100);
    return()=>{clearInterval(timer);pending.current=null;};
  },[store,pathname,run,stop]);
  useEffect(()=>{
    close();
    // Role/scenario and router updates can commit separately on a deep route.
    if(reopen.current && pathname==='/'){reopen.current=false;setOpen(true);}
  },[store,pathname,close]);
  useEffect(()=>{const show=()=>setOpen(true);window.addEventListener('ivisit:open-demo-controls',show);return()=>window.removeEventListener('ivisit:open-demo-controls',show);},[]);
  useEffect(()=>{const dismiss=e=>{if(!root.current?.contains(e.target))close();};const key=e=>{if(e.key==='Escape')close();};document.addEventListener('pointerdown',dismiss);document.addEventListener('keydown',key);return()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',key);};},[close]);
  const changeRole=(next,reset=false,target=mode,keepOpen=false)=>{
    if(!allowedRoles.includes(next)||!Object.hasOwn(sessions,target)||(target==='clean'&&!canUseCleanStart))return;
    close();
    reopen.current=keepOpen;
    navigate('/',{replace:true});
    store.deactivate();
    const session=sessions[target];
    if(reset)session.scenario=target==='clean'?createCleanStart():{};
    session.role=next;
    const nextStore=resetStore(next,session.scenario);
    setMode(target);
    setStore(nextStore);
    setEvents(nextStore.events());
    setSelected('');
    setRole(next);
    setGeneration(n=>n+1);
  };
  const returnToLive=useCallback(async()=>{
    setExitFailed(false);setExiting(true);stop();
    if(!await beginDemoModeTransition('exit',{onFailure:()=>{setExiting(false);setExitFailed(true);}})) {
      setExiting(false);setExitFailed(true);
      throw new Error('Unable to return to your live account. Check browser storage and try again.');
    }
  },[stop]);
  // Re-project the current persona without resetting its in-memory scenario.
  const refreshProfile=useCallback(async()=>{
    const next=await loadValidatedProfile(store.user.id);
    if(context.current.store!==store || next?.id!==store.user.id ||
       next.role!==store.profile.role || next.organization_id!==store.profile.organization_id) return null;
    primeCurrentUserCache(store.user,next);
    setStore(current=>current===store?{...store,profile:next}:current);
    return next;
  },[store]);
  const value=useMemo(()=>({...capabilities,user:store.user,profile:store.profile,orgId:store.profile.organization_id,
    assuranceState:{status:ASSURANCE_STATUS.SATISFIED},authError:null,loading:false,isIsolatedDemo:true,
    ...(localReviewEnabled && mode === 'clean' && store.profile.role === 'org_admin'
      ? { canDeferFirstUnit: store.setup?.canDeferFirstUnit } : {}),
    demoRoster:createDemoRoster(sessions[mode].scenario,store.profile,localReviewEnabled),
    signIn:unavailable,signUp:unavailable,updateProfile:unavailable,uploadAvatar:unavailable,discardAvatarUpload:unavailable,updatePassword:unavailable,
    refreshProfile,signOut:async()=>hostedDemoEnabled?returnToLive():changeRole(scope)}),[capabilities,store,returnToLive,refreshProfile,mode,sessions,scope]); // preview-only
  return <AuthContext.Provider value={value}>
    <React.Fragment key={generation}>{children}</React.Fragment>
    <aside className="console-demo-control" aria-label="Isolated demo" ref={root}>
      <button className="console-demo-pill" aria-label="Demo controls" aria-expanded={open} data-ready={Boolean(active)} data-counting={Boolean(countdown)} onClick={()=>open?close():setOpen(true)}><span className="console-demo-orb"/> {mode==='clean'?'Demo · Clean start':'Demo'} <ChevronDown size={12} aria-hidden="true" className={open?'rotate-180':''}/></button>
      {open&&<section className="console-demo-panel" aria-label="Demo settings">
        <strong className="console-demo-heading">Demo mode</strong>
        <label className="console-demo-row">Role<select value={role} onChange={e=>changeRole(e.target.value)}>{allowedRoles.map(item=><option key={item} value={item}>{roleName(item)}</option>)}</select></label>
        {canUseCleanStart&&!fixturePersona()&&<label className="console-demo-row">Scenario<select value={mode} onChange={e=>{
          const target=e.target.value;
          changeRole(sessions[target].role,false,target,true);
        }}>
          <option value="prefilled">Prefilled</option>
          <option value="clean">Clean start</option>
        </select></label>}
        {store.setup&&<>
          <p className="px-1 text-muted-foreground">Synthetic setup only. Reset clears this scenario. Refresh clears both.</p>
          <CleanStartSetup key={generation} setup={store.setup} role={role}
            switchRole={next=>changeRole(next,false,mode,true)}
            openHospitals={()=>{close();navigate('/hospitals');}}/>
        </>}
        {active&&<><label className="console-demo-row">Patient<select value={active.id} onChange={e=>{stop();setSelected(e.target.value);}}>{events.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <button className="console-demo-action console-demo-next" aria-label={STEPS[active.stage]} onClick={()=>run(active)}><ArrowRight size={17}/>{STEPS[active.stage]}{countdown?.event.id===active.id&&countdown.event.stage===active.stage&&<span className="console-demo-countdown" data-demo-countdown={countdown.seconds} role="timer" aria-label={countdown.seconds+' seconds until simulated action'} key={countdown.event.id+countdown.event.stage}><svg viewBox="0 0 32 32" aria-hidden="true"><circle className="console-demo-countdown-track" cx="16" cy="16" r="13"/><circle className="console-demo-countdown-arc" cx="16" cy="16" r="13" pathLength="100"/></svg><span>{countdown.seconds}</span></span>}</button>
          {countdown&&<p className="console-demo-countdown-note" role="status">Demo action runs automatically. Select now or close to stop.</p>}
          </>}
        <button className="console-demo-action" onClick={()=>{changeRole(mode==='clean'?'org_admin':role,true,mode,mode==='clean');}}><RotateCcw size={17}/>Reset Demo</button>
        {hostedDemoEnabled&&<><button className="console-demo-action" disabled={exiting} aria-busy={exiting} onClick={()=>void returnToLive().catch(()=>{})}>{exiting?"Returning to live…":"Exit Demo"}</button>{exitFailed&&<p role="alert" className="console-demo-countdown-note">Unable to switch modes. Check browser storage and try again.</p>}</>}
      </section>}
    </aside>
  </AuthContext.Provider>;
}
