// Progress is guidance, not readiness or permission. Count only applicable
// steps and never infer a completed task from visiting a page.
const saved = value => typeof value === 'string' && Boolean(value.trim());
export function buildWorkspaceSetup({profile, hospitalItems=[], facilityExpected=false, facilityUnavailable=false, guideState, canOpenSettings}) {
  const groups=[];
  if(canOpenSettings){
    const named=(saved(profile?.first_name)&&saved(profile?.last_name))||saved(profile?.full_name);
    groups.push({id:'account',label:'Your account',items:[
      {id:'account-profile',label:'Profile',state:named?'complete':'todo',detail:named?'Name saved':'Add your name',path:'/settings?setup=profile'},
      {id:'account-contact',label:'Contact',state:saved(profile?.phone)?'complete':'todo',detail:saved(profile?.phone)?'Phone saved':'Add a phone number',path:'/settings?setup=profile'},
      {id:'account-security',label:'Security',state:'optional',detail:'Review password and authentication',path:'/settings?quick=true'},
    ]});
  }
  if(facilityExpected)groups.push({id:'facility',label:'Your facility',items:hospitalItems.length?hospitalItems:[
    {id:'facility-check',label:'Facility setup',state:'unknown',detail:facilityUnavailable?'Unable to check saved details':'Checking saved details'},
  ]});
  if(guideState)groups.push({id:'guide',label:'Explore iVisit',items:[
    {id:'guide',label:'Workspace guide',detail:guideState.status==='done'?'Tour completed':guideState.status==='paused'?'Continue your tour':'Learn your workspace',state:guideState.status==='done'?'complete':guideState.quiet?'optional':'todo'},
  ]});
  const required=groups.flatMap(group=>group.items).filter(item=>item.state!=='optional');
  const completed=required.filter(item=>item.state==='complete').length;
  return {groups,completed,total:required.length,done:required.length>0&&completed===required.length};
}
