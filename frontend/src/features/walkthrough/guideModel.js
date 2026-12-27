import { getAccessibleNav } from '../../config/navigation';
import { getProtectedRoutesForRole } from '../../config/routes';

export function guideScope(auth, demo) {
  const {user,profile,assuranceState,loading}=auth;
  if(loading || !user?.id || user.id!==profile?.id || assuranceState?.status!=='satisfied' || !profile.role || profile.is_active===false) return null;
  return JSON.stringify([(demo||auth.isIsolatedDemo===true)?'demo':'live',user.id,profile.role,profile.provider_type||'',profile.organization_id||'']);
}
const step = (path,title,detail) => ({path,title,detail});
const common = [
  step('/','Your Today workspace','Start here. See what needs attention and open the work that matters to you.'),
  step('/settings','Your account','Manage your profile, security and preferences here. Your role determines which workspaces you can open.'),
];
const admin = [
  step('/hospitals','Hospital directory','Find facilities in your scope and review their reported capacity.'),
  step('/emergencies','Requests','See recent activity, review a request and find the next permitted action.'),
];
const byRole={
  admin:[...admin,step('/verification','Approvals','Review the records assigned to your platform approval authority.')],
  org_admin:admin,
  dispatcher:[step('/emergencies','Requests','Review the current queue and the next permitted action.'),step('/map','Live map','Inspect operational location information without starting a dispatch.')],
  provider:[step('/visits','Visits','Review your assigned visit work.'),step('/emergencies','Requests','Review requests available to your role.')],
  sponsor:[step('/analytics','Impact reporting','Review the reporting available to your sponsor account.')],
  viewer:[],
};
export function guideSteps(profile) {
  const nav=getAccessibleNav(profile);
  const allowed=new Set([...nav.main,...['ops','mgmt','finance','user'].flatMap(key=>nav[key]?.items||[])].map(item=>item.path));
  const role=profile?.role;
  const organizationReady=Boolean(profile?.organization_id)&&(!profile.organization_scope||profile.organization_scope.state==='ready'&&profile.organization_scope.organizationId===profile.organization_id);
  const extras=role==='org_admin'&&!organizationReady?[]:byRole[role]||[];
  const roleSteps=role==='provider'&&['driver','paramedic','ambulance','ambulance_service'].includes(profile.provider_type)
    ? byRole.dispatcher : extras;
  const protectedRoutes=new Set(getProtectedRoutesForRole(role));
  return [common[0],...roleSteps,common[1]].filter(item=>allowed.has(item.path)&&protectedRoutes.has(item.path));
}
const storage = scope=>JSON.parse(scope)[0]==='demo'?window.sessionStorage:window.localStorage;
const key=scope=>'ivisit:guide:v1:'+scope;
export const blankGuide=()=>({at:0,status:'new',quiet:false});
export function readGuide(scope) {
  if(!scope)return blankGuide();
  try {
    const value=JSON.parse(storage(scope).getItem(key(scope)));
    return value&&['new','paused','done'].includes(value.status)&&Number.isInteger(value.at)&&value.at>=0
      ? {at:value.at,status:value.status,quiet:value.quiet===true} : blankGuide();
  } catch {return blankGuide();}
}
export function writeGuide(scope,value) {
  if(scope)try {storage(scope).setItem(key(scope),JSON.stringify(value));}catch { /* local-only fallback */ }
}
