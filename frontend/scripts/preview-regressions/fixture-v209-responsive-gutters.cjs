const {setFixtureRole}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin=process.env.FIXTURE_ORIGIN||'http://127.0.0.1:4568',out=process.env.FIXTURE_OUT||'/tmp/v209-responsive-gutters';
fs.mkdirSync(out,{recursive:true});
async function measure(page,route,width){
 const compact=width<1280,frame=route==='hospitals'?'[data-hospital-content-frame]':'[data-request-content-frame]';
 const ready=compact?frame:'[data-workspace-stage="'+(route==='hospitals'?'hospitals':'requests')+'"]';
 await page.goto(origin+'/'+route);
 await page.locator(ready).waitFor({timeout:20000});
 await page.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:25000});
 const rail=page.locator(ready+' [data-kpi-scroll-rail]');
 await rail.locator('[data-kpi-chip]').first().waitFor({timeout:20000});
 // Wait for actual records and settled route geometry rather than the initial
 // loading shell (the desktop layout can expand/collapse on first selection).
 await page.locator(route==='hospitals'?'[data-mobile-hospital-row],[data-hospital-row]':'[data-mobile-request-row],[data-request-row]').first().waitFor({timeout:20000});
 await page.evaluate(()=>document.fonts.ready);
 await page.waitForTimeout(450);
 const result=await page.evaluate(({ready,compact})=>{
  const root=document.querySelector(ready),rail=root.querySelector('[data-kpi-scroll-rail]'),chips=[...rail.querySelectorAll('[data-kpi-chip]')],search=root.querySelector('input[placeholder*="Search"]'),heading=root.querySelector('h1');
  const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};};
  const xs=chips.map(e=>rect(e)),r=rect(rail),s=rect(search);
  return{frame:rect(root),rail:r,search:s,heading:rect(heading),first:xs[0],last:xs.at(-1),maxY:Math.max(...xs.map(x=>x.y)),minY:Math.min(...xs.map(x=>x.y)),scrollWidth:rail.scrollWidth,clientWidth:rail.clientWidth,wrap:getComputedStyle(rail).flexWrap,overflow:getComputedStyle(rail).overflowX,documentWidth:document.documentElement.scrollWidth,compact};
 },{ready,compact});
 assert.equal(result.wrap,'nowrap');assert.ok(['auto','scroll'].includes(result.overflow));
 assert.ok(result.maxY-result.minY<2,'filter chips wrapped '+JSON.stringify(result));
 assert.ok(Math.abs(result.first.x-result.search.x)<=2,'filter/search x alignment '+JSON.stringify(result));
 assert.ok(Math.abs(result.heading.x-result.search.x)<=2,'heading/search x alignment '+JSON.stringify(result));
 assert.equal(result.documentWidth,width,'viewport overflow');
 if(compact)assert.ok(result.frame.w<=640.5,'readable lane cap exceeded '+JSON.stringify(result));
 if(result.scrollWidth>result.clientWidth+2){await rail.evaluate(e=>e.scrollTo({left:e.scrollWidth,behavior:'instant'}));await page.waitForFunction(selector=>document.querySelector(selector).scrollLeft>0,ready+' [data-kpi-scroll-rail]',{timeout:3000});const last=rail.locator('[data-kpi-chip]').last();await last.focus();assert.ok(await last.evaluate(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return r.right<=p.right+2&&r.left>=p.left-2;}),'last filter unreachable');await rail.evaluate(e=>e.scrollLeft=0);}
 return result;
}
(async()=>{const b=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});try{
 for(const [w,h] of [[390,844],[700,900],[834,1194],[1194,834],[1280,800],[1536,960]])for(const theme of ['light','dark']){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,reducedMotion:'reduce',hasTouch:w<1280});
 try{
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await setFixtureRole(p,origin,'org_admin');
 await p.addInitScript(t=>localStorage.setItem('theme',t),theme);
 const hospital=await measure(p,'hospitals',w);await p.screenshot({path:path.join(out,w+'-'+theme+'-hospitals.png')});
 const request=await measure(p,'emergencies',w);await p.screenshot({path:path.join(out,w+'-'+theme+'-requests.png')});
 assert.ok(Math.abs(hospital.search.x-request.search.x)<=2,'route search x drift '+JSON.stringify({hospital,request}));
 assert.ok(Math.abs(hospital.frame.x-request.frame.x)<=2&&Math.abs(hospital.frame.w-request.frame.w)<=2,'route lane drift '+JSON.stringify({hospital,request}));
 console.log(w,theme,'shared gutters and single-row filters PASS',JSON.stringify({hospital,request}));
 }finally{await p.close();}
 }
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
