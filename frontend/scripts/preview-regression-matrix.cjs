// Canonical, named synthetic browser coverage from the already established
// fixture ledger. Missing fixture files or skipped/failed cases block promotion.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const MATRIX=Object.freeze([
  {name:"canonical-rendered-reference-shell",file:"reference-shell.cjs",markers:[[/REFERENCE PASS (?:hospitals|requests|pricing|ambulance|staff|approvals|visits) \d{3,4}-(?:light|dark)/g,70],[/REFERENCE RESULT 10 matrices; 0 failures/g,1]]},
  {name:"canonical-rendered-secondary-surfaces",file:"reference-surfaces.cjs",markers:[[/SURFACE CANON PASS /g,280],[/SURFACE CANON RESULT 280 0/g,1]]},
  {name:"contextual-person-record-identity",file:"fixture-person-context.cjs",markers:[[/PERSON CONTEXT PASS /g,40],[/PERSON CONTEXT RESULT 40 0/g,1]]},
  {name:"directory-filter-quick-action-and-disclosure",file:"fixture-directory-filter-disclosure.cjs",markers:[[/DIRECTORY FILTER PASS /g,30],[/DIRECTORY FILTER RESULT 30 0/g,1]]},
  {name:"operational-filter-semantic-identity",file:"fixture-operational-filter-identity.cjs",markers:[[/OPERATIONAL FILTER IDENTITY PASS /g,40],[/OPERATIONAL FILTER IDENTITY RESULT 40 0/g,1]]},
  {name:"pricing-crud-semantic-identity",file:"fixture-pricing-detail-identity.cjs",markers:[[/PRICING DETAIL IDENTITY PASS /g,10],[/PRICING DETAIL IDENTITY RESULT 10 0/g,1]]},
  {name:"hospital-create-entry-focus",file:"fixture-hospital-create-focus.cjs",markers:[[/HOSPITAL FOCUS PASS /g,10],[/HOSPITAL FOCUS RESULT 10 0/g,1]]},
  {name:"pricing-create-entry-focus",file:"fixture-pricing-create-focus.cjs",markers:[[/PRICING FOCUS PASS /g,10],[/PRICING FOCUS RESULT 10 0/g,1]]},
  {name:"progressive-resumable-onboarding",file:"fixture-fresh-onboarding.cjs",markers:[[/synthetic journey complete; no provisioning; restart works/g,12]]},
  {name:"onboarding-existing-facility-claim",file:"fixture-onboarding-claim.cjs",markers:[[/claim fixture PASS; managed listing denied; selected claim resumes; legal name and evidence still required; no submission/g,6]]},
  {name:"onboarding-adversarial-evidence-and-consent",file:"fixture-onboarding-adversarial.cjs",markers:[[/synthetic journey complete; no provisioning; restart works/g,6]]},
  {name:"post-onboarding-setup",file:"fixture-workspace-setup.cjs",markers:[[/PASS setup \d{3,4} (?:light|dark)/g,10],[/PASS account route, guide handoff and Settings reopen/g,1]]},
  {name:"onboarding-principal-and-draft-boundaries",file:"fixture-onboarding-boundaries.cjs",markers:[[/foreign receipt rejected; no replayed writes/g,1],[/malformed high cursor rewinds; consent\/documents discarded/g,1],[/denied fresh registration path/g,4]]},
  {name:"users-organizations-responsive-canon",file:"fixture-users-organizations.cjs",markers:[[/^PASS (?:users|organizations) \d{3,4} (?:light|dark)$/gm,20]]},
  {name:"staff-create-and-inline-edit",file:"fixture-staff-write.cjs",markers:[[/staff create edit same-record receipt PASS/g,4]]},
  {name:"staff-paging-scope-and-empty-recovery",file:"fixture-staff-paging.cjs",markers:[[/staff compact paging disclosure refresh and scope PASS/g,2],[/staff desktop paging sorting empty recovery PASS/g,1],[/staff directory access denied PASS/g,1]]},
  {name:"visit-compact-and-desktop-paging",file:"fixture-visit-paging.cjs",markers:[[/visits compact paging disclosure and scope PASS/g,2],[/visits desktop exact pagination PASS/g,1]]},
  {name:"staff-visit-search-copilot-and-navigation",file:"fixture-staff-visit-relations.cjs",markers:[[/exact Search record to Copilot PASS/g,8],[/scoped exact Visit navigation count PASS/g,4]]},
  {name:'shared-pointer-section-and-crud-value-parity',file:'fixture-v265-shared-interaction.cjs',markers:[[/shared interaction and value rail PASS/g,2],[/responsive CRUD value geometry PASS/g,3]]},
  {name:'pricing-fleet-canonical-directory',file:'fixture-v267-pricing-fleet-responsive.cjs',markers:[[/canonical responsive directory, collapse and exact reopen PASS/g,8]]},
  {name:'hospital-camera-breakpoints',file:'fixture-v207-camera.cjs',env:{FINAL:'1'},markers:[[/^\d{3,4} \d{3,4} \{/gm,12]]},
  {name:'hospital-request-shared-gutters-and-scrollable-filters',file:'fixture-v209-responsive-gutters.cjs',markers:[[/shared gutters and single-row filters PASS/g,12]]},
  {name:'requests-quick-actions-and-header-cta',file:'fixture-v209-request-quick-actions.cjs',markers:[[/Requests quick actions PASS/g,7]]},
  {name:'hospital-photo-edit-role-and-upload',file:'fixture-v199-camera.cjs',markers:[[/camera -> review -> confirmed -> camera PASS/g,8],[/Dispatcher camera remains hidden/g,1]]},
  {name:'hospital-request-filter-and-stats-material',file:'fixture-v206-wide-hospital-material.cjs',env:{FIXTURE_EXPECT_CANON:'1'},markers:[[/^\d+-\w+-requests-stats /gm,6]]},
  {name:'requests-small-desktop-donor-and-exact-link',file:'fixture-v206-small-desktop.cjs',env:{EXPECT_RAIL_PARITY:'1'},markers:[[/^\d+-\w+-hospital-return /gm,4],[/deep link observations \[\]/g,1]]},
  {name:'requests-wide-desktop-donor-keyboard-and-pane',file:'fixture-v206-wide-desktop.cjs',env:{FIXTURE_EXPECT_CANON:'1'},markers:[[/^semantic scan /gm,6],[/back focus/g,2],[/close focus/g,2]]},
  {name:'requests-desktop-role-boundaries-and-commands',file:'fixture-v206-wide-actions.cjs',markers:[[/authorized actions checked/g,13],[/Delayed desktop explicit link guarded/g,1],[/atomic cash and bed acceptance, bed completion/g,2],[/exact table status update (?:Accepted|Completed) /g,4]]},
  {name:'requests-stacked-tablet-selection-and-cash',file:'fixture-v207-smalltab.cjs',markers:[[/^\d+ (?:dark|light) PASS$/gm,4],[/native touch hold \+ two selections \+ clear \+ explicit row selection passed/g,1]]},
  {name:'requests-split-tablet-exact-and-denied-links',file:'fixture-v206-wide-tablet.cjs',markers:[[/exact donor geometry and live dock navigation OK/g,4],[/ PASS \{/g,4]]},
  {name:'requests-mobile-role-boundaries',file:'fixture-v212-request-roles.cjs',markers:[[/scoped records,/g,13]]},
  {name:'requests-org-admin-scoped-search',file:'fixture-v279-native-admin-search.cjs',markers:[[/organization scoped search ID, empty copy, cross-org denial, clear, 6 accessible cards/g,6]]},
  {name:'requests-native-demo-progression',file:'fixture-v279-native-demo-progression.cjs',markers:[[/all 4 automatic stages PASS/g,3],[/manual override each stage and reduced motion PASS/g,1]]},
  {name:'requests-atomic-cash-bed',file:'fixture-v279-native-cash-bed.cjs',markers:[[/combined cash\+bed accepted receipt once\/no second accept PASS/g,3]]},
  {name:'requests-atomic-cash-no-crew',file:'fixture-v279-native-cash-crew-rollback.cjs',markers:[[/cash approval no ready crew rollback PASS/g,3]]},
  {name:'requests-atomic-cash-no-capacity',file:'fixture-v270-native-no-capacity.cjs',markers:[[/cash approval blocked with actionable explanation and pending decision preserved PASS/g,3]]},
  {name:'copilot-shared-orb-and-direct-handoff',file:'fixture-v212-copilot.cjs',markers:[[/exact handoff/g,2],[/Today and Hospital same focused Copilot/g,2],[/desktop shared Copilot orb and direct workflow PASS/g,2]]},
  {name:'requests-phone-safe-receipts',file:'fixture-v205-safe.cjs',markers:[[/receipt verified/g,6]]},
  {name:'overflow-copy-and-themed-tooltip',file:'fixture-v197-copy.cjs',markers:[[/Address copy exact, original row opened normally/g,1]]},
  {name:'dock-tooltip-orientation-and-one-tap-touch',file:'fixture-v204-dock.cjs',markers:[[/tooltip and navigation verified/g,3],[/touch one-tap navigation verified/g,1]]},
  {name:'notification-overflow-and-exact-navigation',file:'fixture-v203-notification.cjs',markers:[[/7 two-line notifications, themed tooltip, exact request handoff/g,2]]},
]);
const must=(ok,message)=>{if(!ok)throw Error(message);};
function assertCoverage(report,digestOfBuild) {
  must(report?.schema===1 && report.digest===digestOfBuild && report.cases?.length===MATRIX.length,'Missing exact-build browser matrix');
  for(const item of MATRIX){
    const result=report.cases.find(x=>x.name===item.name);
    must(result?.status==='passed' && result.fixture===item.file && /^[a-f0-9]{64}$/.test(result.sourceHash) && /^[a-f0-9]{64}$/.test(result.logHash)
      && Array.isArray(result.markerCounts) && result.markerCounts.length===item.markers.length
      && item.markers.every(([,minimum],i)=>result.markerCounts[i]>=minimum),'Required browser regression missing or incomplete: '+item.name);
  }
  return report;
}
function verifyLogs(report,evidenceDir){
  for(const result of report.cases){
    const log=fs.readFileSync(path.join(evidenceDir,result.name,'replay.log'),'utf8');
    must(digest(log)===result.logHash,'Browser regression log changed: '+result.name);
    const item=MATRIX.find(x=>x.name===result.name);
    const counts=item.markers.map(([regex])=>[...log.matchAll(regex)].length);
    must(JSON.stringify(counts)===JSON.stringify(result.markerCounts),'Browser regression markers differ: '+result.name);
  }
}
function runMatrix({fixtureDir,evidenceDir,origin,buildDigest,env=process.env}){
  must(new URL(origin).origin==='http://127.0.0.1:4568','Existing synthetic regression fixtures require the exact 4568 candidate origin');
  must(/^[a-f0-9]{64}$/.test(buildDigest),'Build digest required for regression matrix');
  const base={...env};
  // An earlier forensic subset run must never silently reduce promotion coverage.
  for(const key of Object.keys(base))if((key.startsWith('FIXTURE_')||key.startsWith('REFERENCE_'))||['BASELINE','FINAL','FLOWS_ONCE','LAYOUT_ONLY','ONLY_THEME','ONLY_WIDTH','SKIP_KNOWN_EMPTY_DEFECT','EXPECT_RAIL_PARITY','LOCAL_ROUTE_ORIGIN'].includes(key))delete base[key];
  const report={schema:1,digest:buildDigest,cases:[]};
  fs.mkdirSync(evidenceDir,{recursive:true});
  const partialFile=path.join(evidenceDir,'browser-regression-matrix.partial.json');
  let partial=null;
  if(fs.existsSync(partialFile)){
    const saved=JSON.parse(fs.readFileSync(partialFile,'utf8'));
    if(saved.schema===1&&saved.digest===buildDigest&&Array.isArray(saved.cases))partial=saved;
  }
  for(const item of MATRIX){
    const file=path.resolve(fixtureDir,item.file),source=fs.readFileSync(file,'utf8');
    const out=path.resolve(evidenceDir,item.name);fs.mkdirSync(out,{recursive:true});
    const prior=partial?.cases.find(c=>c.name===item.name&&c.fixture===item.file&&c.sourceHash===digest(source));
    if(prior?.status==='passed'&&item.markers.every(([,minimum],i)=>prior.markerCounts?.[i]>=minimum)){
      // Resume only from the same immutable build + fixture source + actual log.
      // A missing/altered case is rerun; failed cases are never persisted as passes.
      try{verifyLogs({cases:[prior]},evidenceDir);report.cases.push(prior);console.log('Reusing exact-build passed regression:',item.name);continue;}catch{}
    }
    // Normalize only fixture-local loopback ports used by the independent
    // breakpoint reviewers. The compiled build is never rewritten or patched.
    // Relative requires continue to resolve from each original saved fixture.
    const runner=`const fs=require('node:fs'),Module=require('node:module'),path=require('node:path');
      const filename=process.argv[1];const m=new Module(filename,module);m.filename=filename;m.paths=Module._nodeModulePaths(path.dirname(filename));
      const source=fs.readFileSync(filename,'utf8').replace(/http:\\/\\/127\\.0\\.0\\.1:45[0-9]{2}/g,'http://127.0.0.1:4568');
      m._compile(source,filename);`;
    console.log('Running required preview regression:',item.name);
    const result=spawnSync(process.execPath,['-e',runner,file],{encoding:'utf8',maxBuffer:32*1024*1024,
      env:{...base,...item.env,FIXTURE_ORIGIN:origin,FIXTURE_PORT:'4568',FIXTURE_OUT:out}});
    const log=(result.stdout||'')+(result.stderr||'');
    fs.writeFileSync(path.join(out,'replay.log'),log);
    process.stdout.write(log);
    must(!result.error&&result.status===0,'Browser regression failed: '+item.name+' (see '+out+')');
    const markerCounts=item.markers.map(([regex])=>[...log.matchAll(regex)].length);
    must(item.markers.every(([,minimum],i)=>markerCounts[i]>=minimum),'Browser regression coverage missing: '+item.name+' (see '+out+')');
    report.cases.push({name:item.name,fixture:item.file,status:'passed',sourceHash:digest(source),logHash:digest(log),markerCounts});
    fs.writeFileSync(partialFile,JSON.stringify(report,null,2)+'\n');
  }
  assertCoverage(report,buildDigest);verifyLogs(report,evidenceDir);
  fs.writeFileSync(path.join(evidenceDir,'browser-regression-matrix.json'),JSON.stringify(report,null,2)+'\n');
  return report;
}
module.exports={MATRIX,assertCoverage,verifyLogs,runMatrix};
