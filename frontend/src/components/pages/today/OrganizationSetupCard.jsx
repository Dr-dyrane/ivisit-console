import React,{useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {ChevronRight,CircleCheck,ClipboardList,Users,BadgeCheck} from 'lucide-react';
import {getHospital} from '../../../services/hospitalsService';
import {loadFacilityPricing} from '../../../services/pricing/facilityPricing';
import {getAccessibleNav} from '../../../config/navigation';
import {getProtectedRoutesForRole} from '../../../config/routes';
import {MobileDetailSheet} from '../../mobile/MobileDetailSheet';
import {WorkflowSheetHeader} from '../../mobile/canon/WorkflowSheetNavigation';
import {TapButton} from '../../mobile/canon/Tap';
import {WorkflowGroup,WorkflowRow,WorkflowProgress} from '../../modals/hospital/HospitalWorkflowLayout';
import {bedIdentity,facilityIdentity,fleetIdentity} from '../../modals/hospital/hospitalIdentity';
import {getSetupScope,buildHospitalSetup} from './hospitalSetupModel';

const icons={profile:facilityIdentity.name,location:facilityIdentity.address,services:facilityIdentity.service_types,
 beds:bedIdentity('all'),fleet:fleetIdentity.unit,pricing:facilityIdentity.price_range,team:{icon:Users,tone:'primary'},verify:{icon:BadgeCheck,tone:'success'}};
const allowed=(profile,path)=>{
  const nav=getAccessibleNav(profile);
  const items=[...nav.main,...[nav.ops,nav.mgmt,nav.finance,nav.user].flatMap(group=>group?.items||[])];
  return items.some(item=>item.path===path)&&getProtectedRoutesForRole(profile.role).includes(path);
};
const destination=(item,scope,profile)=>{
  if(item.section&&allowed(profile,'/hospitals'))return '/hospitals?id='+encodeURIComponent(scope.hospitalId)+'&setup='+item.section;
  if(item.id==='team'&&allowed(profile,'/doctors'))return '/doctors';
  // Verification belongs to the documented onboarding/correction flow. Never
  // expose an organization-admin approval command simply to finish the list.
  if(item.id==='verify'&&item.state==='todo'&&scope.verification==='changes_requested')return '/onboarding';
  return null;
};
const stateLabel={complete:'Saved',todo:'To complete',unknown:'Check needed',pending:'Pending review'};

function ScopedOrganizationSetup({scope,profile,staffCount,onAction,live,children}) {
 const [open,setOpen]=useState(false);
 const key=['hospitals','setup',profile.id,scope.organizationId,scope.hospitalId];
 const hospital=useQuery({queryKey:[...key,'facility'],queryFn:({signal})=>getHospital(scope.hospitalId,{organizationId:scope.organizationId,abortSignal:signal}),staleTime:0});
 const exact=hospital.data?.id===scope.hospitalId&&hospital.data?.organization_id===scope.organizationId;
 const pricing=useQuery({queryKey:[...key,'pricing'],queryFn:()=>loadFacilityPricing(scope.hospitalId),enabled:exact,staleTime:0});
 const model=exact?buildHospitalSetup({scope,hospital:hospital.data,pricing:pricing.isError?null:pricing.data,staffCount:live?staffCount:null}):null;
 const syncing=hospital.isFetching||pricing.isFetching;
 if(hospital.isLoading||(!model&&!hospital.isError))return <>{children?children(null):null}{null}</>;
 if(hospital.isError){const retry=<TapButton onClick={()=>hospital.refetch()} className="surface-card w-full rounded-card p-4 text-left text-sm font-medium">Hospital setup unavailable · Retry</TapButton>;return <>{children?children(retry):<div className="px-4">{retry}</div>}{null}</>;}
 if(model.completed===model.total&&!open&&!syncing)return <>{children?children(null):null}{null}</>;
 const navigate=item=>{const path=destination(item,scope,profile);if(path){setOpen(false);onAction?.(path);}};
 const card=<TapButton onClick={()=>setOpen(true)} data-organization-setup-card className="surface-card flex w-full items-center gap-3 rounded-card p-4 text-left">
   <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill bg-primary/10 text-primary"><ClipboardList className="h-5 w-5" aria-hidden="true"/></span>
   <span className="min-w-0 flex-1 space-y-2"><span className="block text-sm font-medium text-foreground">Complete hospital setup</span>
    <span className="block text-xs text-muted-foreground">{model.name}</span>
    <WorkflowProgress step={model.completed} total={model.total} label={model.completed+' of '+model.total+' saved'}/>
   </span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true"/>
  </TapButton>;
 return <>
  {children?children(card):<div className="px-4">{card}</div>}
  {open&&<MobileDetailSheet isOpen onClose={()=>setOpen(false)} title="Hospital setup" workflowActive onWorkflowClose={()=>setOpen(false)} workflow={<>
   <WorkflowSheetHeader title="Hospital setup" subtitle={model.name}/>
   <div className="space-y-4 pb-5" data-organization-setup-sheet>
    <div className="px-2"><WorkflowProgress step={model.completed} total={model.total} label={model.completed+' of '+model.total+' saved'}/><p className="mt-2 text-xs text-muted-foreground">Continue anytime. Saved details stay in your hospital record.</p></div>
    {syncing&&<p className="px-2 text-xs text-muted-foreground" role="status">Checking saved details…</p>}
    <WorkflowGroup iconRows>{model.items.map(item=>{
      const path=destination(item,scope,profile);
      return <WorkflowRow key={item.id} {...icons[item.id]} label={item.label} detail={stateLabel[item.state]+' · '+item.detail} onClick={path?()=>navigate(item):undefined}/>;
    })}</WorkflowGroup>
    {model.completed===model.total&&<div className="flex items-center gap-2 px-2 text-sm text-muted-foreground"><CircleCheck className="h-4 w-4 text-primary"/>All reported setup details saved</div>}
   </div>
  </>}/>}
 </>;
}
export function OrganizationSetupCard({profile,staffCount,onAction,live,children}) {
 const scope=getSetupScope(profile);
 return scope&&allowed(profile,'/hospitals')?<ScopedOrganizationSetup key={profile.id+':'+scope.organizationId+':'+scope.hospitalId} {...{scope,profile,staffCount,onAction,live,children}}/>:children?children(null):null;
}
