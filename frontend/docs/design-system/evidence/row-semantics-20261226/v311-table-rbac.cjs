const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const assert=require('node:assert/strict');
const {setFixtureRole,readRequests}=require(process.env.NATIVE_FIXTURE_MODULE||require('node:path').resolve(__dirname,'../../../../scripts/preview-regressions/native-fixture.cjs'));
const o='http://127.0.0.1:4568';
(async()=>{const b=await chromium.launch();try{
for(const [role,expected] of [['admin',7],['org_admin',6],['dispatcher',6],['driver',1],['org_unlinked',0]]){
for(const w of [1440]){
const p=await b.newPage({viewport:{width:w,height:900},reducedMotion:'reduce'});try{
await p.route('**/*',r=>new URL(r.request().url()).origin===o?r.continue():r.abort());await setFixtureRole(p,o,role);await p.addInitScript(()=>localStorage.setItem('theme','dark'));
await p.goto(o+'/emergencies');await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
const all=p.getByRole('button',{name:/^All\b/}).first(),rowAttr=w>1200?'data-request-row':'data-mobile-request-row';const rows=p.locator('['+rowAttr+']');
const raw=await readRequests(p);assert.equal(raw.length,expected,role+' raw request authority');
if(expected){await all.waitFor({timeout:15000});await all.click();await p.waitForTimeout(600);console.log('ROWS',role,await rows.count(),await rows.allTextContents());if(w<1280){await p.waitForTimeout(600);const expand=p.getByRole('button',{name:/^Show \d+ more$/});while(await expand.count()){await expand.first().click();await p.waitForTimeout(150);}}await p.waitForFunction(({attr,n})=>document.querySelectorAll('['+attr+']').length===n,{attr:rowAttr,n:expected},{timeout:15000});
assert.equal(await rows.filter({hasText:'Other Scope Patient'}).count(),role==='admin'?1:0);
if(role==='driver')assert.equal(await rows.filter({hasText:'Assigned Demo Patient'}).count(),1);
if(w===1440){assert.equal(await p.locator('[data-request-status-header]').count(),1);assert.equal(await p.locator('[data-request-status-column]').count(),expected);assert.ok(await p.locator('[data-request-status-column]').evaluateAll(x=>x.every(e=>e.innerText.trim().length>0)));}
else assert.equal(await p.locator('[data-request-status-column]').count(),0);}
else {await p.waitForTimeout(600);assert.equal(await rows.count(),0);}
assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);console.log('PASS requests',role,w,expected,'authorized rows, status placement');
if(['admin','org_admin','dispatcher','driver','org_unlinked'].includes(role)){
await p.goto(o+'/pricing');await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});const r=p.locator(w===1440?'[data-pricing-row]':'[data-mobile-pricing-row]');
if(['admin','org_admin'].includes(role)){await r.first().waitFor({timeout:15000});assert.equal(await r.count(),4);if(w===1440){assert.equal(await p.locator('[data-pricing-scope-header]').count(),1);assert.equal(await p.locator('[data-pricing-scope-column]').count(),4);assert.ok(await p.locator('[data-pricing-scope-column]').evaluateAll(x=>x.every(e=>e.innerText.toLowerCase().includes('platform'))));}else assert.equal(await p.locator('[data-pricing-scope-column]').count(),0);}
else if(role==='org_unlinked'){await p.waitForTimeout(600);assert.equal(await r.count(),0);}
else {await p.waitForTimeout(600);assert.equal(await r.count(),0);assert.equal(await p.locator('[data-pricing-scope-column]').count(),0);}
console.log('PASS pricing',role,w,await r.count(),'authorized rows, scope placement',new URL(p.url()).pathname);}}
finally{await p.close();}
}
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
