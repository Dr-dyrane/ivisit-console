import {SetupHost} from './SetupHost';
import {IviMark} from '../../../features/copilot/components/IviMark';
import {useMissingConnect} from '../wallet/useMissingConnect';
import React,{useEffect,useRef,useState} from 'react';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {useLocation,useNavigate} from 'react-router-dom';
import {ChevronRight,Users,BadgeCheck,UserRound,Smartphone,Shield,Compass,RefreshCw,X} from 'lucide-react';
import {getOrganization} from '../../../services/organizationsService';
import {getHospital,updateHospital} from '../../../services/hospitalsService';
import {isBedCategoryInventoryEnabled} from '../../../services/hospitals/recoveredBedInventory';
import {loadFacilityPricing} from '../../../services/pricing/facilityPricing';
import {getAccessibleNav} from '../../../config/navigation';
import {getProtectedRoutesForRole} from '../../../config/routes';
import {MobileDetailSheet} from '../../mobile/MobileDetailSheet';
import {WorkflowSheetHeader} from '../../mobile/canon/WorkflowSheetNavigation';
import {TapButton} from '../../mobile/canon/Tap';
import {OverviewGroup} from '../../mobile/canon/GroupedList';
import {WorkflowRow,WorkflowProgress,WorkflowInput,WorkflowPrimary,WorkflowBack,WorkflowActions} from '../../modals/hospital/HospitalWorkflowLayout';
import {bedIdentity,facilityIdentity,fleetIdentity} from '../../../constants/recordIdentity';
import {useWorkspaceGuide} from '../../../features/walkthrough/WalkthroughProvider';
import {firstAmbulancePathway} from '../../../features/walkthrough/guideModel';
import {useTodayInvitation} from '../../../features/walkthrough/todayInvitation';
import {getSetupOrganizationScope,getSetupScope,buildHospitalSetup,buildRegistrationReview} from './hospitalSetupModel';
import {buildWorkspaceSetup,getGuidedSetupField,isGuidedSetupValueValid,resolveSetupAction} from './workspaceSetupModel';

import {FIRST_BEDS_TOPIC,GuidesWorkflow,FirstBedsWatchAction} from '../../tutorials/FirstBedsGuide';
import {useAuth} from '../../../contexts/AuthContext';
import {usePrivateGuideCatalog} from '../../tutorials/usePrivateGuideMedia';
import {getProfile} from '../../../services/profiles/profileReads';
import {updateProfile} from '../../../services/profiles/profileMutations';
import {canActorEditHospital} from '../hospitals/hospitalPageModel';

const icons={profile:facilityIdentity.name,location:facilityIdentity.address,services:facilityIdentity.service_types,
 beds:bedIdentity('all'),availability:bedIdentity('all'),fleet:fleetIdentity.unit,pricing:facilityIdentity.price_range,team:{icon:Users,tone:'primary'},verify:{icon:BadgeCheck,tone:'success'},
 'account-profile':{icon:UserRound,tone:'primary'},'account-contact':{icon:Smartphone,tone:'warning'},'account-security':{icon:Shield,tone:'success'},
 'setup-invite-driver':{icon:Users,tone:'primary'},'setup-register-unit':fleetIdentity.unit,'setup-fleet-base':facilityIdentity.name,
 guide:{icon:Compass,tone:'primary'},'facility-check':{icon:RefreshCw,tone:'muted'}};
const allowed=(profile,path)=>{
  const nav=getAccessibleNav(profile);
  const items=[...nav.main,...[nav.ops,nav.mgmt,nav.finance,nav.user].flatMap(group=>group?.items||[])];
  return items.some(item=>item.path===path)&&getProtectedRoutesForRole(profile.role).includes(path);
};
const destination=(item,scope,profile)=>{
  if(item.path&&allowed(profile,item.path.split('?')[0]))return item.path;
  if(scope&&item.section&&allowed(profile,'/hospitals'))return '/hospitals?id='+encodeURIComponent(scope.hospitalId)+'&setup='+item.section;
  if(item.id==='team'&&allowed(profile,'/users'))return '/users';
  if(item.id==='verify'&&item.state==='todo')return '/onboarding';
  return null;
};
const demoDraftKey=(guideScope,facilityId)=>'ivisit:setup-demo:v1:'+JSON.stringify([guideScope,facilityId||'']);
const readDemoDraft=(key,kind)=>{
 try{return JSON.parse(sessionStorage.getItem(key))?.[kind]||{};}catch{return {};}
};
const stateLabel={complete:'Saved',todo:'To complete',unknown:'Check needed',pending:'Pending review',optional:'Optional',blocked:'Unavailable'};

function ScopedOrganizationSetup({scope,profile,staffCount,onAction,live,children,guide}) {
 const location=useLocation(),routerNavigate=useNavigate();
 const requested=new URLSearchParams(location.search).get('setup')==='1';
 const [open,setOpen]=useState(requested);
 const [watchOpen,setWatchOpen]=useState(false);
 const watchWasOpen=useRef(false);
 const [startGuide,setStartGuide]=useState(false);
 const [showChecklist,setShowChecklist]=useState(false);
 const [selected,setSelected]=useState(null);
 const draftKey=demoDraftKey(guide.scope,scope?.hospitalId);
 const [sampleProfile,setSampleProfile]=useState(()=>readDemoDraft(draftKey,'profile'));
 const [sampleFacility,setSampleFacility]=useState(()=>readDemoDraft(draftKey,'facility'));
 const [draft,setDraft]=useState('');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const auth=useAuth(),queryClient=useQueryClient();
 const demo=Boolean(auth.isIsolatedDemo||JSON.parse(guide.scope)[0]==='demo');
 useEffect(()=>{if(demo)try{sessionStorage.setItem(draftKey,JSON.stringify({profile:sampleProfile,facility:sampleFacility}));}catch{}},[demo,draftKey,sampleProfile,sampleFacility]);
 const saving=useRef(false),actorRef=useRef(guide.scope);
 actorRef.current=guide.scope;
 useEffect(()=>()=>{actorRef.current=null;},[]);
 const openGuide=()=>{setShowChecklist(false);setSelected(null);setError('');setOpen(true);};
 const cardRef=useRef(null);
 useEffect(()=>{if(requested)openGuide();},[requested]);
 useEffect(()=>{if(startGuide&&!open){setStartGuide(false);guide.begin({currentTarget:cardRef.current});}},[startGuide,open,guide]);
 const close=()=>{if(saving.current)return;setOpen(false);setWatchOpen(false);setShowChecklist(false);setSelected(null);setDraft('');setError('');if(requested){const params=new URLSearchParams(location.search);params.delete('setup');routerNavigate({pathname:location.pathname,search:params.toString()},{replace:true});}};
 const organizationScope=getSetupOrganizationScope(profile);
 const correction=useQuery({queryKey:['organizations','registration-owner',profile.id,organizationScope?.organizationId],
   queryFn:()=>getOrganization(organizationScope.organizationId),enabled:organizationScope?.verification==='changes_requested',staleTime:0});
 const key=['hospitals','setup',profile.id,scope?.organizationId,scope?.hospitalId];
 const hospital=useQuery({queryKey:[...key,'facility'],queryFn:({signal})=>getHospital(scope.hospitalId,{organizationId:scope.organizationId,abortSignal:signal}),enabled:Boolean(scope),staleTime:0});
 const exact=Boolean(scope&&hospital.data?.id===scope.hospitalId&&hospital.data?.organization_id===scope.organizationId);
 const pricing=useQuery({queryKey:[...key,'pricing'],queryFn:()=>loadFacilityPricing(scope.hospitalId),enabled:exact,staleTime:0});
 const effectiveProfile=demo?{...profile,...sampleProfile}:profile;
 const effectiveHospital=exact?(demo?{...hospital.data,...sampleFacility}:hospital.data):null;
 const editableFacility=effectiveHospital&&canActorEditHospital({orgAdmin:profile.role==='org_admin',orgId:scope.organizationId},effectiveHospital);
 const organization=correction.isError||correction.isFetching?null:correction.data;
 const facility=exact&&!hospital.isError?buildHospitalSetup({scope,hospital:effectiveHospital,pricing:pricing.isError?null:pricing.data,staffCount:live?staffCount:null,initialInventoryEnabled:isBedCategoryInventoryEnabled(),organization,actorId:profile.id}):null;
 const facilityExpected=Boolean(scope&&!effectiveHospital?.retired_at);
 const organizationReview=!facility&&organizationScope&&(organizationScope.verification||!facilityExpected)?buildRegistrationReview({scope:organizationScope,organization,actorId:profile.id}):null;
 const model=buildWorkspaceSetup({profile:effectiveProfile,hospitalItems:facility?.items,facilityExpected,facilityUnavailable:hospital.isError||Boolean(scope&&!hospital.isFetching&&!exact),organizationReview,ambulancePathway:firstAmbulancePathway(profile,path=>allowed(profile,path),Boolean(auth.demoRoster)),guideState:guide.state,canOpenSettings:allowed(profile,'/settings')});
 const syncing=Boolean(scope&&(hospital.isFetching||pricing.isFetching))||correction.isFetching;
 const getAction=item=>resolveSetupAction(item,{destination:destination(item,editableFacility?scope:null,profile),canRetry:hospital.isError});
 const canAct=item=>Boolean(getAction(item));
 const canContinue=item=>getAction(item)==='continue'||getAction(item)==='retry';
 const items=model.groups.flatMap(group=>group.items);
 const next=['todo','unknown'].flatMap(state=>items.filter(item=>item.id!=='guide'&&item.state===state)).find(canContinue);
 const requirements=Object.fromEntries(model.groups.filter(group=>group.id!=='guide').flatMap(group=>group.items.filter(item=>['complete','optional','pending','todo'].includes(item.state)&& (item.state!=='todo'||canContinue(item))).map(item=>[(group.id==='facility'?scope?.hospitalId+':':group.id==='registration'?organizationScope?.organizationId+':':'account:')+item.id,item.state])));
 const invitation=useTodayInvitation(guide.scope,'setup',Boolean(!model.done&&next&&getAction(next)==='continue'),requirements);
 const step=items.find(item=>item.id===selected&&canContinue(item))||next;
 const showConnectHint=useMissingConnect(live&&!demo&&open&&!showChecklist&&step?.id==='pricing'&&exact,auth.user?.id,profile);
 const field=getGuidedSetupField(step,effectiveProfile,editableFacility?effectiveHospital:null);
 const bedsGuideAvailable=Boolean(editableFacility&&step?.id==='beds'&&!showChecklist);
 const guides=usePrivateGuideCatalog(profile,!demo&&open&&bedsGuideAvailable);
 const media=guides?.some(item=>item.id===FIRST_BEDS_TOPIC.id)?guides:null;
 useEffect(()=>{if(!open||!media)setWatchOpen(false);},[open,Boolean(media)]); // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(watchWasOpen.current&&!watchOpen&&open&&media)requestAnimationFrame(()=>document.querySelector('[data-first-beds-watch]')?.focus());watchWasOpen.current=watchOpen;},[watchOpen,open,Boolean(media)]); // eslint-disable-line react-hooks/exhaustive-deps
 const fieldKey=field?field.entity+':'+field.key:'';
 useEffect(()=>{setDraft(field?.value||'');setError('');},[open,fieldKey,field?.value]); // eslint-disable-line react-hooks/exhaustive-deps
 const save=async event=>{
   event.preventDefault();
   if(!field||!isGuidedSetupValueValid(field,draft)||saving.current)return;
   const value=draft.trim(),baseline=field.value,actor=guide.scope;
   const current=()=>actorRef.current===actor&&(!demo?auth.user?.id===profile.id:true);
   saving.current=true;setBusy(true);setError('');
   try{
     if(!current())throw new Error('Account changed');
     if(demo){
       if(field.entity==='account')setSampleProfile(prev=>({...prev,[field.key]:value}));
       else setSampleFacility(prev=>({...prev,[field.key]:value}));
     }else if(field.entity==='account'){
       const before=await getProfile(profile.id);
       if(!current()||before?.id!==profile.id||(before[field.key]||'')!==baseline)throw new Error('Account changed');
       const patch={[field.key]:value};
       if(['first_name','last_name'].includes(field.key))patch.full_name=[patch.first_name??before.first_name,patch.last_name??before.last_name].filter(Boolean).join(' ');
       const receipt=await updateProfile(profile.id,patch);
       if(receipt?.id!==profile.id||receipt[field.key]!==value)throw new Error('Save not confirmed');
       const refreshed=await auth.refreshProfile();
       if(!current()||refreshed?.id!==profile.id||refreshed[field.key]!==value)throw new Error('Save not confirmed');
     }else{
       const before=await getHospital(scope.hospitalId,{organizationId:scope.organizationId});
       if(!current()||before?.id!==scope.hospitalId||!canActorEditHospital({orgAdmin:profile.role==='org_admin',orgId:scope.organizationId},before)||(before[field.key]||'')!==baseline)throw new Error('Facility changed');
       const receipt=await updateHospital(scope.hospitalId,{[field.key]:value});
       if(!current()||receipt?.id!==scope.hospitalId||receipt.organization_id!==scope.organizationId||receipt[field.key]!==value)throw new Error('Save not confirmed');
       queryClient.setQueryData([...key,'facility'],receipt);
       await queryClient.invalidateQueries({queryKey:['hospitals']});
     }
     if(current()){setSelected(null);setDraft('');}
   }catch{if(current())setError('Unable to confirm the save. Check the saved details and try again.');}
   finally{saving.current=false;setBusy(false);}
 };
 const activate=item=>{
   if(!canAct(item))return;
   if(item.id==='guide'){close();setStartGuide(true);return;}
   if(item.id==='facility-check'){hospital.refetch();return;}
   const path=destination(item,editableFacility?scope:null,profile);if(path){close();onAction?.(path);}
 };
 const card=!invitation.visible?null:<div className="relative z-10 rounded-card surface-stack-face surface-page-elevation" data-get-started-invitation>
   <TapButton onClick={invitation.dismiss} aria-label="Dismiss get started" data-invitation-close className="absolute right-0 top-0 z-10 flex h-11 w-11 items-center justify-center rounded-pill text-muted-foreground hover:text-foreground"><X className="h-4 w-4" aria-hidden="true"/></TapButton>
   <TapButton ref={cardRef} onClick={openGuide} data-organization-setup-card data-get-started className="flex w-full items-center gap-4 rounded-card pl-4 pr-11 py-6 text-left hover:bg-foreground/[0.045]">
   <IviMark size={72}/>
   <span className="min-w-0 flex-1 space-y-2"><span className="block text-lg font-semibold tracking-tight text-foreground">Get started with Ivi</span>
    {model.total > 0 && <WorkflowProgress variant="mini-donut" step={model.completed} total={model.total} label={model.completed+" of "+model.total+" complete"}/>}
    <span className="block text-xs text-muted-foreground">{next ? next.detail : syncing?'Checking saved details':'Review setup progress'}</span>
   </span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true"/>
  </TapButton></div>;
 const row=item=> <WorkflowRow {...icons[item.id]} label={item.label} detail={item.detail}
    trailingValue={item.id==='guide'&&item.state==='complete'?'Done':stateLabel[item.state]} metaValue
    embedded directAction onClick={canAct(item)?()=>{if(getGuidedSetupField(item,effectiveProfile,editableFacility?effectiveHospital:null)){setSelected(item.id);setShowChecklist(false);}else activate(item);}:undefined}/>;
 return <>
  {children?children(card,invitation.snooze):card&&<div className="px-4">{card}</div>}
  {open&&<MobileDetailSheet isOpen onClose={close} title="Get started" focusedMaterial workflowActive workflowCloseDisabled={busy} onWorkflowClose={close} workflow={<>
   {watchOpen&&media?<GuidesWorkflow media={media} pinnedId={FIRST_BEDS_TOPIC.id} onBack={()=>setWatchOpen(false)}/>:<>
   <WorkflowSheetHeader title={showChecklist?'Setup checklist':'Get started with Ivi'} onBack={showChecklist?()=>{setSelected(null);setShowChecklist(false);}:undefined} backDisabled={busy}/>
   <div className="space-y-4 pb-5" data-organization-setup-sheet>
    <div className="flex items-center justify-between gap-2 px-2">
      {showChecklist && <IviMark size={38}/>}
      {model.total > 0 && <WorkflowProgress variant="donut" step={model.completed} total={model.total||1} label={model.completed+' of '+model.total+' complete'}/>}
    </div>
    {showChecklist?<>
      {model.groups.map(group=><OverviewGroup key={group.id} label={group.label} items={group.items} count={group.id==='guide'||group.items.every(item=>item.state==='optional')?'Optional':undefined} action={group.id==='guide'||group.items.every(item=>item.state==='optional')?undefined:<WorkflowProgress variant="mini-donut" step={group.items.filter(item=>item.state==='complete'&&item.state!=='optional').length} total={group.items.filter(item=>item.state!=='optional').length} label={group.label+' completion'}/>} render={row}/>)}
      <WorkflowActions><WorkflowBack onClick={()=>{setSelected(null);setShowChecklist(false);}}>Back to setup</WorkflowBack></WorkflowActions>
    </>:<>
      {step?<section data-organization-setup-next aria-label="Next step" className="setup-task">
        <div className="setup-intro space-y-2">
          <SetupHost task={step.id}/>
          <span className="text-xs font-medium text-muted-foreground">{model.groups.find(group=>group.items.includes(step))?.label}</span>
          <h3 className="text-xl font-semibold text-foreground">{field?(field.key==='phone'?(field.entity==='account'?'What’s your phone number?':'How can patients call your facility?'):field.entity==='facility'?'Name your facility':'Tell us your name'):step.detail}</h3>
          {field && demo && <p className="text-sm text-muted-foreground">Practice only</p>}
        </div>
        <div className={field ? 'min-w-0 space-y-3' : 'surface-group rounded-card space-y-3 p-4'}>
          {!field && <p className="text-sm leading-relaxed">
            {step.id==='verify' ? 'Return to your registration to add the requested evidence.'
              : step.id==='location' ? 'Check your address and map location.'
              : step.id==='beds' ? 'Record capacity in your facility.'
              : step.id==='pricing' ? 'Review rates for your facility services.'
              : step.id==='fleet' ? (auth.demoRoster
                ? 'Open Users to add a pending person or practice inviting a driver. Both are separate from driver eligibility.'
                : 'Invite a driver first if needed. The setup checklist shows the path from invitation to registration.')
              : step.id==='team' ? 'Review your organization’s staff.'
              : 'Check your saved details.'}
          </p>}
          {showConnectHint&&<p className="text-sm text-muted-foreground">Card payments require Stripe Connect. Contact iVisit support for setup.</p>}
        {media&&<FirstBedsWatchAction onClick={()=>setWatchOpen(true)}/>}
        {field?<form id="guided-setup-field" onSubmit={save} className="space-y-3">
          <WorkflowInput key={fieldKey} placeholder="" data-setup-input label={field.label} type={field.key==='phone'?'tel':'text'} value={draft} onChange={event=>{setDraft(event.target.value);setError('');}} disabled={busy} maxLength={100} focusOnEntry autoComplete={field.entity==='account'?(field.key==='phone'?'tel':field.key==='first_name'?'given-name':'family-name'):'off'}/>
          {error&&<p role="alert" className="px-2 text-sm text-destructive">{error}</p>}
        </form>:null}
      <WorkflowActions>
        {field?<WorkflowPrimary type="submit" form="guided-setup-field" disabled={busy||!isGuidedSetupValueValid(field,draft)} aria-busy={busy||undefined}>{busy?'Saving…':demo?'Use sample & continue':'Save & continue'}</WorkflowPrimary>:step?<WorkflowPrimary onClick={()=>activate(step)}>{step.id==='guide'?'Start walkthrough':step.id==='facility-check'?'Check again':step.id==='verify'?'Submit requested changes':step.id==='location'?'Confirm location':step.id==='beds'?'Set up beds':step.id==='pricing'?'Review rates':step.id==='fleet'?'Open fleet':step.id==='team'?'Open Users':'Continue'}</WorkflowPrimary>:null}
        </WorkflowActions>
        </div>
      </section>:<div className="setup-intro text-sm text-muted-foreground" role="status"><SetupHost/>{model.done?'Setup checklist complete. Check availability on Today.':syncing?'Checking saved details…':items.some(item=>item.id==='verify'&&item.state==='pending')?'Under review. No action needed.':items.some(item=>item.id==='verify'&&item.state==='blocked')?'The registration owner must respond to requested changes.':'No action needed right now.'}</div>}
      <div className="setup-options">
        <WorkflowBack disabled={busy} onClick={()=>{setShowChecklist(true);setSelected(null);}}>View setup checklist</WorkflowBack>
        <WorkflowBack disabled={busy} onClick={()=>{invitation.snooze();close();}}>Continue later</WorkflowBack>
      </div>
      {allowed(profile,'/settings') && (
        <p className="px-2 text-center text-xs text-muted-foreground">Resume from Settings → Setup checklist.</p>
      )}
    </>}
   </div>
   </>}
  </>}/>}
 </>;
}
export function OrganizationSetupCard({profile,staffCount,onAction,live,children}) {
 const guide=useWorkspaceGuide();
 const raw=getSetupScope(profile);
 const scope=raw&&allowed(profile,'/hospitals')?raw:null;
 return guide&&profile?.id?<ScopedOrganizationSetup key={guide.scope+':'+(scope?.hospitalId||'')} {...{scope,profile,staffCount,onAction,live,children,guide}}/>:children?children(null):null;
}
