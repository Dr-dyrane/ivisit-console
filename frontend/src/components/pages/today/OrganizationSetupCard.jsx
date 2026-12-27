import React,{useEffect,useRef,useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {useLocation,useNavigate} from 'react-router-dom';
import {ChevronRight,CircleCheck,ClipboardList,Users,BadgeCheck,UserRound,Smartphone,Shield,Compass,RefreshCw} from 'lucide-react';
import {getHospital} from '../../../services/hospitalsService';
import {isBedCategoryInventoryEnabled} from '../../../services/hospitals/recoveredBedInventory';
import {loadFacilityPricing} from '../../../services/pricing/facilityPricing';
import {getAccessibleNav} from '../../../config/navigation';
import {getProtectedRoutesForRole} from '../../../config/routes';
import {MobileDetailSheet} from '../../mobile/MobileDetailSheet';
import {WorkflowSheetHeader} from '../../mobile/canon/WorkflowSheetNavigation';
import {TapButton} from '../../mobile/canon/Tap';
import {ROW_IDENTITY_TONES,OverviewGroup} from '../../mobile/canon/GroupedList';
import {WorkflowRow,WorkflowProgress} from '../../modals/hospital/HospitalWorkflowLayout';
import {bedIdentity,facilityIdentity,fleetIdentity} from '../../../constants/recordIdentity';
import {useWorkspaceGuide} from '../../../features/walkthrough/WalkthroughProvider';
import {getSetupScope,buildHospitalSetup} from './hospitalSetupModel';
import {buildWorkspaceSetup} from './workspaceSetupModel';

const icons={profile:facilityIdentity.name,location:facilityIdentity.address,services:facilityIdentity.service_types,
 beds:bedIdentity('all'),availability:bedIdentity('all'),fleet:fleetIdentity.unit,pricing:facilityIdentity.price_range,team:{icon:Users,tone:'primary'},verify:{icon:BadgeCheck,tone:'success'},
 'account-profile':{icon:UserRound,tone:'primary'},'account-contact':{icon:Smartphone,tone:'warning'},'account-security':{icon:Shield,tone:'success'},
 guide:{icon:Compass,tone:'primary'},'facility-check':{icon:RefreshCw,tone:'muted'}};
const allowed=(profile,path)=>{
  const nav=getAccessibleNav(profile);
  const items=[...nav.main,...[nav.ops,nav.mgmt,nav.finance,nav.user].flatMap(group=>group?.items||[])];
  return items.some(item=>item.path===path)&&getProtectedRoutesForRole(profile.role).includes(path);
};
const destination=(item,scope,profile)=>{
  if(item.path&&allowed(profile,item.path.split('?')[0]))return item.path;
  if(scope&&item.section&&allowed(profile,'/hospitals'))return '/hospitals?id='+encodeURIComponent(scope.hospitalId)+'&setup='+item.section;
  if(item.id==='team'&&allowed(profile,'/doctors'))return '/doctors';
  if(item.id==='verify'&&item.state==='todo'&&scope?.verification==='changes_requested')return '/onboarding';
  return null;
};
const stateLabel={complete:'Saved',todo:'To complete',unknown:'Check needed',pending:'Pending review',optional:'Optional',blocked:'Unavailable'};

function ScopedOrganizationSetup({scope,profile,staffCount,onAction,live,children,guide}) {
 const location=useLocation(),routerNavigate=useNavigate();
 const requested=new URLSearchParams(location.search).get('setup')==='1';
 const [open,setOpen]=useState(requested);
 const [startGuide,setStartGuide]=useState(false);
 const cardRef=useRef(null);
 useEffect(()=>{if(requested)setOpen(true);},[requested]);
 useEffect(()=>{if(startGuide&&!open){setStartGuide(false);guide.begin({currentTarget:cardRef.current});}},[startGuide,open,guide]);
 const close=()=>{setOpen(false);if(requested){const params=new URLSearchParams(location.search);params.delete('setup');routerNavigate({pathname:location.pathname,search:params.toString()},{replace:true});}};
 const key=['hospitals','setup',profile.id,scope?.organizationId,scope?.hospitalId];
 const hospital=useQuery({queryKey:[...key,'facility'],queryFn:({signal})=>getHospital(scope.hospitalId,{organizationId:scope.organizationId,abortSignal:signal}),enabled:Boolean(scope),staleTime:0});
 const exact=Boolean(scope&&hospital.data?.id===scope.hospitalId&&hospital.data?.organization_id===scope.organizationId);
 const pricing=useQuery({queryKey:[...key,'pricing'],queryFn:()=>loadFacilityPricing(scope.hospitalId),enabled:exact,staleTime:0});
 const facility=exact&&!hospital.isError?buildHospitalSetup({scope,hospital:hospital.data,pricing:pricing.isError?null:pricing.data,staffCount:live?staffCount:null,initialInventoryEnabled:isBedCategoryInventoryEnabled()}):null;
 const model=buildWorkspaceSetup({profile,hospitalItems:facility?.items,facilityExpected:Boolean(scope),facilityUnavailable:hospital.isError||Boolean(scope&&!hospital.isFetching&&!exact),guideState:guide.state,canOpenSettings:allowed(profile,'/settings')});
 const syncing=Boolean(scope&&(hospital.isFetching||pricing.isFetching));
 const canAct=item=>item.id==='guide'||(item.id==='facility-check'&&hospital.isError)||Boolean(destination(item,scope,profile));
 const items=model.groups.flatMap(group=>group.items);
 const next=['todo','unknown'].flatMap(state=>items.filter(item=>item.state===state)).find(canAct);
 const activate=item=>{
   if(item.id==='guide'){close();setStartGuide(true);return;}
   if(item.id==='facility-check'){hospital.refetch();return;}
   const path=destination(item,scope,profile);if(path){close();onAction?.(path);}
 };
 const card=model.done&&!syncing?null:<TapButton ref={cardRef} onClick={()=>setOpen(true)} data-organization-setup-card data-get-started className="surface-card flex w-full items-center gap-3 rounded-card p-4 text-left">
   <span className={'flex h-11 w-11 shrink-0 items-center justify-center rounded-pill identity-orb '+ROW_IDENTITY_TONES.primary}><ClipboardList className="h-5 w-5" aria-hidden="true"/></span>
   <span className="min-w-0 flex-1 space-y-2"><span className="block text-sm font-medium text-foreground">Get started</span>
    <span className="block text-xs text-muted-foreground">{next ? next.detail : syncing?'Checking saved details':'Review setup progress'}</span>
    <WorkflowProgress step={model.completed} total={model.total||1} label={model.completed+' of '+model.total+' complete'}/>
   </span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true"/>
  </TapButton>;
 const row=item=> <WorkflowRow {...icons[item.id]} label={item.label} detail={item.detail}
    trailingValue={item.id==='guide'&&item.state==='complete'?'Done':stateLabel[item.state]} metaValue
    embedded directAction onClick={canAct(item)?()=>activate(item):undefined}/>;
 return <>
  {children?children(card):card&&<div className="px-4">{card}</div>}
  {open&&<MobileDetailSheet isOpen onClose={close} title="Get started" focusedMaterial workflowActive onWorkflowClose={close} workflow={<>
   <WorkflowSheetHeader title="Get started"/>
   <div className="space-y-4 pb-5" data-organization-setup-sheet>
    <div className="px-2"><WorkflowProgress step={model.completed} total={model.total||1} label={model.completed+' of '+model.total+' complete'}/><p className="mt-2 text-xs text-muted-foreground">Continue anytime. Saved details update your progress.</p></div>
    {syncing&&<p className="px-2 text-xs text-muted-foreground" role="status">Checking saved details…</p>}
    {next&&<section data-organization-setup-next aria-label="Next step" className="space-y-2">
      <h3 className="px-2 text-sm font-medium text-foreground">Next step</h3>
      <WorkflowRow {...icons[next.id]} label={next.detail} onClick={()=>activate(next)}/>
    </section>}
    {model.groups.map(group=><OverviewGroup key={group.id} label={group.label} items={group.items} count={group.items.every(item=>item.state==='optional')?'Optional':group.items.filter(item=>item.state==='complete').length+'/'+group.items.filter(item=>item.state!=='optional').length} render={row}/>)}
    {model.done&&<div className="flex items-center gap-2 px-2 text-sm text-muted-foreground"><CircleCheck className="h-4 w-4 text-primary"/>Setup complete</div>}
   </div>
  </>}/>}
 </>;
}
export function OrganizationSetupCard({profile,staffCount,onAction,live,children}) {
 const guide=useWorkspaceGuide();
 const raw=getSetupScope(profile);
 const scope=raw&&allowed(profile,'/hospitals')?raw:null;
 return guide&&profile?.id?<ScopedOrganizationSetup key={guide.scope+':'+(scope?.hospitalId||'')} {...{scope,profile,staffCount,onAction,live,children,guide}}/>:children?children(null):null;
}
