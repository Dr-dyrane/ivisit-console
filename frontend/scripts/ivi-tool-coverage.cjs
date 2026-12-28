// Run from frontend with node scripts/ivi-tool-coverage.cjs. No credentials,
// live requests or service writes. jiti is supplied by the frontend toolchain.
const load=require('jiti')(__filename);
const {IVI_WORKFLOWS,READ_TOOLS,REGISTRY_VERSION,bindIviTools}=load('../src/features/copilot/registry/iviToolRegistry.js');
const {getGuideTopics}=load('../src/features/copilot/groundedGuide.js');
const {getCopilotCommand}=load('../src/features/copilot/registry/copilotCommandRegistry.js');
const roles=['admin','org_admin','provider','dispatcher','viewer','sponsor'];
const profiles=roles.map(role=>{
  const profile={role,id:'example',organization_id:'org',is_active:true,organization_scope:{organizationId:'org',state:'ready',verificationStatus:'verified',facilityIds:['facility']}};
  const topics=getGuideTopics(profile,()=>true,role==='org_admin');
  return {role,tools:bindIviTools(topics)};
});
const ids=new Set(IVI_WORKFLOWS.map(row=>row.id));
if(ids.size!==71||IVI_WORKFLOWS.length!==71)throw Error('Unexpected workflow coverage');
const rows=IVI_WORKFLOWS.map(row=>{
  const allowed=profiles.filter(p=>p.tools.workflow(row.id)?.topic);
  const command=allowed[0]?.tools.command(row.topic);
  const registered=command&&getCopilotCommand(command.command.id);
  if(row.topic&&!registered)throw Error('Missing guide receiver for '+row.id);
  const owner=row.draft;
  return [row.id,row.title,row.grade,'Guide',row.reads.map(key=>READ_TOOLS[key].owner).join(', ')||'—',
    registered?.id||'—',allowed.map(p=>p.role).join(', ')||'—',owner?.operation||'—',owner?.owner||'—',
    owner?'Owner only':'—',owner?'Owner receipt':'—','Unverified'];
});
console.log('# Ivi tool coverage · registry v'+REGISTRY_VERSION);
console.log('\nScope is the isolated Demo. Roles are potential guide audiences assuming route admission, an active account and ready scope. They confer no record or write authority. Runtime routes, release flags and service checks apply. A dash means no direct binding for this operation. Grades are historical. Production execution is unverified.');
console.log('\nThe register includes '+rows.length+' descriptions, '+rows.filter(r=>r[5]!=='—').length+' guide handoffs, '+rows.filter(r=>r[4]!=='—').length+' scoped read mappings and '+rows.filter(r=>r[7]!=='—').length+' draft mappings. Zero model-callable writers.');
console.log('\n| ID | Workflow | Grade | Explain | Read owner | Navigation command | Potential guide roles | Draft | Receiver | Submit | Verify | Production |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
for(const row of rows)console.log('| '+row.join(' | ')+' |');
console.log('\n## Supplemental capabilities\n\nToday uses the authorized dashboard projection. Completed rides use getCompletedRideEvidence. Onboarding offers guidance inside the existing wizard. IviSchedulePanel opens the staff shift workflow under its own Demo gate. None of these extend the 71-ID denominator.');
console.log('\n## Potential guide coverage by role\n');
for(const {role,tools} of profiles)console.log('- '+role+' · '+IVI_WORKFLOWS.filter(r=>tools.workflow(r.id)?.topic).length+' workflow links');
console.log('\n## Evidence\n\nGenerated from src/features/copilot/registry/iviToolRegistry.js, iviWorkflowKnowledge.js, groundedGuide.js and registry/copilotCommandRegistry.js. See IVI_WORKFLOW_KNOWLEDGE_2026-12-28.md for ledger provenance and SPRINT_9_GROUNDED_COPILOT_2026-12-27.md for separate execution evidence.');
