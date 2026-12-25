const {chromium}=require('playwright'),sp=require('./browser-runtime.cjs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true}),origin='http://127.0.0.1:4568';try{
for(const [persona,count,canCreate] of [['admin',7,true],['org_admin',6,true],['dispatcher',6,false],['driver',1,false],['doctor',1,false],['paramedic',1,false],['ambulance',1,false],['ambulance_service',1,false],['org_unlinked',0,true],['org_empty',0,true],['sponsor',0,false],['viewer',0,false],['patient',0,false]]){
const p=await b.newPage({viewport:{width:Number(process.env.FIXTURE_WIDTH||390),height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
await p.request.post(origin+'/__demo/role?persona='+persona,{headers:{'x-demo-role':'1'}});
await p.addInitScript(t=>localStorage.setItem('theme',t),process.env.FIXTURE_THEME||'light');await p.goto(origin+'/emergencies');await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
const rows=p.locator('[data-mobile-request-row]');
const all=p.getByRole('button',{name:/^All\b/}).first();
if(count>0){await all.waitFor({timeout:20000});await all.click();await p.waitForFunction(n=>document.querySelectorAll('[data-mobile-request-row]').length===n,count,{timeout:15000});assert.equal(await rows.count(),count);
assert.equal(await rows.filter({hasText:'Other Scope Patient'}).count(),persona==='admin'?1:0);
if(count===1)assert.equal(await rows.filter({hasText:'Assigned Demo Patient'}).count(),1);
}else{await p.waitForTimeout(1800);if(await all.count())await all.click();await p.waitForTimeout(600);assert.equal(await rows.count(),0);}
const raw=await (await p.request.get(origin+'/rest/v1/emergency_requests')).json();assert.equal(raw.length,count);
console.log(persona,count,'scoped records,',new URL(p.url()).pathname);await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
