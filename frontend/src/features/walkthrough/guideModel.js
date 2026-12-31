import { getAccessibleNav } from '../../config/navigation';
import { getProtectedRoutesForRole } from '../../config/routes';

export function guideScope(auth, demo) {
  const {user,profile,assuranceState,loading}=auth;
  if(loading || !user?.id || user.id!==profile?.id || assuranceState?.status!=='satisfied' || !profile.role || profile.is_active===false) return null;
  return JSON.stringify([(demo||auth.isIsolatedDemo===true)?'demo':'live',user.id,profile.role,profile.provider_type||'',profile.organization_id||'']);
}
const step = (path,title,detail) => ({path,title,detail});
const common = [
  step('/','Today','See what needs attention.'),
  step('/settings','Your account','Edit your profile, security and preferences. Your role controls access.'),
];
const admin = [
  step('/hospitals','Hospital directory','Check your facilities’ reported capacity.'),
  step('/emergencies','Requests','Open a request for next steps.'),
];
const byRole={
  admin:[...admin,step('/verification','Approvals','Review records assigned to you.')],
  org_admin:admin,
  dispatcher:[step('/emergencies','Requests','Review the current queue and the next permitted action.'),step('/map','Live map','View locations without dispatching.')],
  provider:[step('/visits','Visits','Review your assigned visits.'),step('/emergencies','Requests','Review requests available to your role.')],
  sponsor:[step('/analytics','Impact reporting','View your sponsor reports.')],
  viewer:[],
};
// The first-unit pathway is opt-in guidance, not completion evidence. Both
// destinations must be reachable for the prerequisite chain to be useful.
const firstAmbulance = [
  {id:'setup-invite-driver',summary:'Users → Add (+) → Invite user. Choose Provider → Driver.',...step('/users','Invite your staff','Users → Add (+) → Invite user → Provider → Driver. Check Users first to avoid a duplicate invite.')},
  {id:'setup-register-unit',summary:'Ambulances → Add unit. Choose a base and staff the unit now or select Assign later.',...step('/ambulances','Register your first ambulance','Add unit → choose a base station. Select an eligible, unassigned driver and crew on duty, or choose Assign later. Review and save. Staff later in Responder. Dispatch readiness is checked separately.')},
];
const hasMatchingOrganization=profile=>profile?.role==='org_admin'&&profile.organization_scope?.state==='ready'&&
  Boolean(profile.organization_id)&&profile.organization_scope.organizationId===profile.organization_id;
export function firstAmbulancePathway(profile,canOpen,canAddPending=false) {
  const steps = canAddPending ? [{
    ...firstAmbulance[0], title:'Add or invite staff',
    summary:'Users → Add (+) → Add user or Invite user.',
    detail:'Check Users for an existing account first. Choose Add (+) → Add user for a pending person or Invite user for practice. Choose Provider → Driver. Neither action makes a driver eligible.',
  }, firstAmbulance[1]] : firstAmbulance;
  const scope=profile?.organization_scope;
  if(!hasMatchingOrganization(profile)||!firstAmbulance.every(item=>canOpen(item.path)))return [];
  if(Array.isArray(scope.facilityIds)&&scope.facilityIds.some(Boolean))return steps;
  const base={id:'setup-fleet-base',summary:'Link a hospital in your organization before registering an ambulance.',
    ...step('/hospitals','Set up a base station','Your organization has no linked base available in this view. Open Hospitals and use the existing add or claim flow. Once a base is available in your scope, return here to register an ambulance.')};
  return canOpen(base.path)?[steps[0],base]:[steps[0]];
}
export function guideSteps(profile,canAddPending=false) {
  const nav=getAccessibleNav(profile);
  const allowed=new Set([...nav.main,...['ops','mgmt','finance','user'].flatMap(key=>nav[key]?.items||[])].map(item=>item.path));
  const role=profile?.role;
  const organizationReady=Boolean(profile?.organization_id)&&(!profile.organization_scope||profile.organization_scope.state==='ready'&&profile.organization_scope.organizationId===profile.organization_id);
  const extras=role==='org_admin'&&!organizationReady?[]:byRole[role]||[];
  const roleSteps=role==='provider'&&['driver','paramedic','ambulance','ambulance_service'].includes(profile.provider_type)
    ? byRole.dispatcher : extras;
  const protectedRoutes=new Set(getProtectedRoutesForRole(role));
  const canOpen=path=>allowed.has(path)&&protectedRoutes.has(path);
  // Append so an existing tour saved by index still resumes on the same step.
  return [common[0],...roleSteps,common[1],...firstAmbulancePathway(profile,canOpen,canAddPending)].filter(item=>canOpen(item.path));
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
