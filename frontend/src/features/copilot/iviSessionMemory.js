import {getOperationalReadScope} from '../../utils/operationalReadScope';

// Invalidation key only; actual reads/actions still go through current role checks.
export const iviSessionScope=({user,profile,orgId,isIsolatedDemo}={})=>JSON.stringify([
  getOperationalReadScope(user,profile),profile?.status??null,profile?.is_active??null,
  profile?.staff_departed_at??null,profile?.onboarding_status??null,
  orgId??null,profile?.organization_scope?.state??null,profile?.organization_scope?.organizationId??null,
  profile?.organization_scope?.verificationStatus??null,
  Array.isArray(profile?.organization_scope?.facilityIds)?[...profile.organization_scope.facilityIds].sort():null,
  Boolean(isIsolatedDemo),
]);

export const createIviMemory=scope=>({scope,enabled:true,threads:[],excluded:[]});
export function rememberIviThread(previous,scope,id,snapshot){
  if(previous.scope!==scope||!previous.enabled||previous.excluded.includes(id)||!snapshot?.turns?.length||id==null)return previous;
  const existing=previous.threads.find(item=>item.id===id);
  if(existing&&JSON.stringify(existing.snapshot)===JSON.stringify(snapshot))return previous;
  return {...previous,threads:[{id,snapshot},...previous.threads.filter(item=>item.id!==id)].slice(0,8)};
}
export function forgetIviThreads(previous,scope,ids){
  if(previous.scope!==scope)return previous;
  const excluded=[...new Set([...previous.excluded,...ids.filter(id=>id!=null)])].slice(-32);
  return {...previous,threads:previous.threads.filter(item=>!ids.includes(item.id)),excluded};
}

export function setIviMemoryEnabled(previous,scope,enabled,currentId){
  if(previous.scope!==scope||previous.enabled===Boolean(enabled))return previous;
  return {...previous,enabled:Boolean(enabled),excluded:[...new Set([...previous.excluded,currentId].filter(id=>id!=null))].slice(-32)};
}
