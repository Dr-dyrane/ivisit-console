const {setFixtureRole,readRequests}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),sp=require('./browser-runtime.cjs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true}),origin='http://127.0.0.1:4568';try{
// Only driver owns REQ-MINE in the recovered native store; all other provider
// roles must remain empty, never inherit another responder's request.
for(const [persona,count,canCreate] of [['admin',7,true],['org_admin',6,true],['dispatcher',6,false],['driver',1,false],['doctor',0,false],['paramedic',0,false],['ambulance',0,false],['ambulance_service',0,false],['org_unlinked',0,true],['org_empty',0,true],['sponsor',0,false],['viewer',0,false],['patient',0,false]]){
const p=await b.newPage({viewport:{width:Number(process.env.FIXTURE_WIDTH||390),height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
await setFixtureRole(p,origin,persona);
await p.addInitScript(t=>localStorage.setItem('theme',t),process.env.FIXTURE_THEME||'light');await p.goto(origin+'/emergencies');await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
const rows=p.locator('[data-mobile-request-row]');
const all=p.getByRole('button',{name:/^All\b/}).first();
if(count>0){await all.waitFor({timeout:20000});await all.click();await p.waitForFunction(n=>document.querySelectorAll('[data-mobile-request-row]').length===n,count,{timeout:15000});assert.equal(await rows.count(),count);
assert.equal(await rows.filter({hasText:'Other Scope Patient'}).count(),persona==='admin'?1:0);
if(count===1)assert.equal(await rows.filter({hasText:'Assigned Demo Patient'}).count(),1);
}else{await p.waitForTimeout(1800);if(await all.count())await all.click();await p.waitForTimeout(600);assert.equal(await rows.count(),0);}
const raw=await readRequests(p);assert.equal(raw.length,count);
console.log(persona,count,'scoped records,',new URL(p.url()).pathname);
if(['doctor','paramedic','ambulance','ambulance_service'].includes(persona)){
  await p.addInitScript(()=>{window.__ivisitFixtureOwnRequest=true;});
  await p.goto(origin+'/emergencies');await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
  await all.waitFor({timeout:20000});await all.click();
  await p.waitForFunction(()=>document.querySelectorAll('[data-mobile-request-row]').length===1,{},{timeout:15000});
  const own=await readRequests(p);assert.equal(own.length,1);assert.equal(own[0].display_id,'REQ-MINE');
  assert.equal(await rows.filter({hasText:'Assigned Demo Patient'}).count(),1);
  assert.equal(await rows.filter({hasText:'Other Scope Patient'}).count(),0);
  console.log(persona,'positive owned and unrelated denied');
}
await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
