import React, {useEffect,useState,useMemo,useRef} from 'react';
import {useNavigate} from 'react-router-dom';
import {ChevronDown,RotateCcw,ArrowRight} from 'lucide-react';
import {AuthContext,ASSURANCE_STATUS} from '../contexts/AuthContext';
import {useAuthCapabilities} from '../contexts/auth/useAuthCapabilities';
import {installPreviewDemoStore} from '../lib/supabase';
import {clearPrincipalScopedQueryCache,queryClient} from '../lib/queryClient';
import {clearCurrentUserCache,primeCurrentUserCache} from '../services/authService';
import {createIsolatedDemoStore} from './recoveredDemoStore';
import {clearDemoRetirementReviews} from '../components/pages/hospitals/retirementReviewDemoModel';
import {fixturePersona,attachFixtureStore} from './nativeFixtureBridge';
import './recoveredDemoControls.css';

const ROLES=['admin','org_admin','dispatcher','doctor','driver','paramedic','ambulance','ambulance_service','pharmacy','clinic','sponsor','viewer','patient'];
const LABELS={admin:'Platform admin',org_admin:'Organization admin',dispatcher:'Dispatcher',viewer:'Viewer',sponsor:'Sponsor',patient:'Patient'};
const roleName=role=>LABELS[role]||role.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
const unavailable=async()=>{throw new Error('Account changes are unavailable in isolated demo mode.');};
const resetStore=role=>{
  const store=attachFixtureStore(createIsolatedDemoStore(role,{fixtureOwnRequest:Boolean(fixturePersona()&&window.__ivisitFixtureOwnRequest)}),role,()=>queryClient.invalidateQueries());
  installPreviewDemoStore(store);clearPrincipalScopedQueryCache();clearCurrentUserCache();primeCurrentUserCache(store.user,store.profile);
  return store;
};
export function PreviewDemoProvider({children}){
  const navigate=useNavigate();
  const [role,setRole]=useState(()=>fixturePersona()||'admin');
  const [store,setStore]=useState(()=>resetStore(role));
  const [generation,setGeneration]=useState(0);
  const [open,setOpen]=useState(false);
  const [events,setEvents]=useState(()=>store.events());
  const [selected,setSelected]=useState('');
  const root=useRef(null);
  const capabilities=useAuthCapabilities(store.profile);
  const active=events.find(event=>event.id===selected)||events[0];
  useEffect(()=>{const timer=setInterval(()=>setEvents(store.events()),500);return()=>clearInterval(timer);},[store]);
  useEffect(()=>{const dismiss=e=>{if(!root.current?.contains(e.target))setOpen(false);};const key=e=>{if(e.key==='Escape')setOpen(false);};document.addEventListener('pointerdown',dismiss);document.addEventListener('keydown',key);return()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',key);};},[]);
  const changeRole=next=>{if(!ROLES.includes(next))return;navigate('/',{replace:true});setStore(resetStore(next));setRole(next);setGeneration(n=>n+1);setOpen(false);};
  const value=useMemo(()=>({...capabilities,user:store.user,profile:store.profile,orgId:store.profile.organization_id,
    assuranceState:{status:ASSURANCE_STATUS.SATISFIED},authError:null,loading:false,
    signIn:unavailable,signUp:unavailable,updateProfile:unavailable,uploadAvatar:unavailable,discardAvatarUpload:unavailable,updatePassword:unavailable,
    refreshProfile:async()=>store.profile,signOut:async()=>changeRole('admin')}),[capabilities,store]); // preview-only
  return <AuthContext.Provider value={value}>
    <React.Fragment key={generation}>{children}</React.Fragment>
    <aside className="console-demo-control" aria-label="Isolated demo" ref={root}>
      <button className="console-demo-pill" aria-label="Demo controls" aria-expanded={open} data-ready={Boolean(active)} onClick={()=>setOpen(x=>!x)}><span className="console-demo-orb"/> Demo <ChevronDown size={12} aria-hidden="true" className={open?'rotate-180':''}/></button>
      {open&&<section className="console-demo-panel" aria-label="Demo settings">
        <strong className="console-demo-heading">Demo mode</strong>
        <label className="console-demo-row">Role<select value={role} onChange={e=>changeRole(e.target.value)}>{ROLES.map(item=><option key={item} value={item}>{roleName(item)}</option>)}</select></label>
        {active&&<><label className="console-demo-row">Patient<select value={active.id} onChange={e=>setSelected(e.target.value)}>{events.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <button className="console-demo-action console-demo-next" onClick={()=>{if(store.advance(active.id,active.stage)){queryClient.invalidateQueries();setOpen(false);}}}><ArrowRight size={17}/>{{accept:'Responder accepts',arrive:'Responder arrives',acknowledge:'Patient confirms arrival',complete:'Responder completes ride'}[active.stage]}</button></>}
        <button className="console-demo-action" onClick={()=>{clearDemoRetirementReviews();changeRole(role);}}><RotateCcw size={17}/>Reset Demo</button>
      </section>}
    </aside>
  </AuthContext.Provider>;
}
