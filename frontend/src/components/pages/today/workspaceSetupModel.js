// Progress is guidance, not readiness or permission. Count only applicable
// steps and never infer a completed task from visiting a page.
const saved = value => typeof value === 'string' && Boolean(value.trim());
export function buildWorkspaceSetup({profile, hospitalItems=[], facilityExpected=false, facilityUnavailable=false, organizationReview=null, ambulancePathway=[], guideState, canOpenSettings}) {
  const groups=[];
  if(canOpenSettings){
    const named=(saved(profile?.first_name)&&saved(profile?.last_name))||(!saved(profile?.first_name)&&!saved(profile?.last_name)&&saved(profile?.full_name));
    groups.push({id:'account',label:'Your account',items:[
      {id:'account-profile',label:'Profile',state:named?'complete':'todo',detail:named?'Name saved':'Add your name',path:'/settings?setup=profile'},
      {id:'account-contact',label:'Contact',state:saved(profile?.phone)?'complete':'todo',detail:saved(profile?.phone)?'Phone saved':'Add a phone number',path:'/settings?setup=profile'},
      {id:'account-security',label:'Security',state:'optional',detail:'Review password and authentication',path:'/settings?quick=true'},
    ]});
  }
  if(facilityExpected)groups.push({id:'facility',label:'Your facility',items:hospitalItems.length?hospitalItems:[
    {id:'facility-check',label:'Facility setup',state:'unknown',detail:facilityUnavailable?'Unable to check saved details':'Checking saved details'},
  ]});
  if(organizationReview)groups.push({id:'registration',label:'Your registration',items:[organizationReview]});
  if(ambulancePathway.length)groups.push({id:'first-ambulance',label:'First ambulance · optional',items:ambulancePathway.map(({id,title,detail,summary,path})=>({id,label:title,detail:summary||detail,path,state:'optional'}))});
  if(guideState)groups.push({id:'guide',label:'Explore iVisit',items:[
    {id:'guide',label:'Workspace guide',detail:guideState.status==='done'?'Tour completed':guideState.status==='paused'?'Continue your tour':'Learn your workspace',state:guideState.status==='done'?'complete':guideState.quiet?'optional':'todo'},
  ]});
  const required=groups.filter(group=>group.id!=='guide').flatMap(group=>group.items).filter(item=>item.state!=='optional');
  const completed=required.filter(item=>item.state==='complete').length;
  return {groups,completed,total:required.length,done:completed===required.length};
}

// A guided card exposes exactly one missing field. Complex workflows retain
// their canonical editors, and completed fields aren't silently overwritten.
export function getGuidedSetupField(item, profile, hospital) {
  if(item?.state!=='todo')return null;
  const field=(entity,key,label,record)=>({entity,key,label,value:record?.[key]||''});
  if(item.id==='account-profile'){
    if(!saved(profile?.first_name))return field('account','first_name','First name',profile);
    if(!saved(profile?.last_name))return field('account','last_name','Last name',profile);
  }
  if(item.id==='account-contact')return field('account','phone','Phone number',profile);
  if(item.id==='profile'&&hospital&&!hospital.retired_at){
    if(!saved(hospital.name))return field('facility','name','Facility name',hospital);
    if(!saved(hospital.phone))return field('facility','phone','Facility phone number',hospital);
  }
  return null;
}
export function isGuidedSetupValueValid(field,value){
  const clean=String(value||'').trim();
  if(!clean||clean.length>100)return false;
  if(field?.key==='phone')return /^\+?[\d\s().-]+$/.test(clean)&&clean.replace(/\D/g,'').length>=7&&clean.replace(/\D/g,'').length<=15;
  return true;
}

// A row may be reviewable without being the next incomplete requirement.
// Pending and blocked evidence never offer a continuation action.
export function resolveSetupAction(item,{destination,canRetry=false}={}){
  if(!item)return null;
  if(item.id==='guide')return 'guide';
  if(item.state==='pending'||item.state==='blocked')return null;
  if(item.state==='unknown')return item.id==='facility-check'&&canRetry?'retry':null;
  if(!destination)return null;
  if(item.state==='todo')return 'continue';
  if(item.state==='optional')return 'review';
  if(item.state==='complete'&&['account-profile','account-contact'].includes(item.id))return 'review';
  return null;
}
