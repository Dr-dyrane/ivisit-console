const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const runtime=require('./browser-runtime.cjs');
const {validateBuild}=require('../preview-artifact-gate.cjs');
const root=process.env.PREVIEW_BUILD_DIR,out=process.env.PREVIEW_EVIDENCE_DIR,serve=process.env.PREVIEW_SERVE_URL,origin='http://127.0.0.1:4568';
assert.ok(root&&out&&/^http:\/\/127\.0\.0\.1:\d+$/.test(serve||''),'Supply a stamped loopback artifact and evidence path');
fs.mkdirSync(out,{recursive:true});
const routes=['insurance','subscriptions','health-news'];
const viewportMatrix=[[320,640],[390,844],[820,900],[1024,900],[1280,800],[1536,900]];
const jobs=[];
for(const [width,height] of viewportMatrix) for(const theme of ['light','dark']) for(const name of routes) jobs.push({width,height,theme,name,role:'admin'});
for(const role of ['org_admin','doctor','dispatcher','viewer'])for(const name of ['insurance','subscriptions'])jobs.push({width:390,height:844,theme:'dark',name,role});
jobs.push({width:390,height:844,theme:'dark',name:'health-news',role:'org_admin'});
(async()=>{
 const stamp=validateBuild(root);assert.deepEqual(await(await fetch(serve+'/ivisit-preview-build.json')).json(),stamp);
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true}),results=[];
 async function run(job){
  const {width,height,theme,name,role}=job,c=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const r={...job,failures:[]},prefix=out+'/'+[width,height,theme,name,role].join('-');
  const sub=name==='subscriptions',ins=name==='insurance';
  const panelSel=ins?'[data-insurance-workflow-stage]':sub?'[data-subscriber-workflow-stage]':'[data-news-read]';
  const stageAttr=ins?'data-insurance-workflow-stage':sub?'data-subscriber-workflow-stage':'data-news-stage';
  const rowSel=ins?'[data-mobile-insurance-row]:visible,[data-tablet-record-row]:visible,[data-insurance-row]:visible':sub?'[data-mobile-subscription-row]:visible,[data-tablet-record-row]:visible,[data-subscription-row]:visible':'[data-mobile-health-news-row]:visible,[data-tablet-record-row]:visible,[data-health-news-row]:visible';
  try{
   await c.addCookies([{name:'ivisit-native-fixture',value:role,url:origin},{name:'ivisit-native-domain-count',value:'12',url:origin}]);
   await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
   await c.route('**/*',async route=>{const u=route.request().url();if(new URL(u).origin!==origin)return route.abort();try{return await route.fulfill({response:await route.fetch({url:u.replace(origin,serve),maxRedirects:0,maxRetries:2})});}catch(e){try{await route.abort()}catch{}}});
   await p.goto(origin+'/'+name);await p.waitForFunction(role=>window.__ivisitNativeFixture?.identity?.persona===role,role);
   if(role!=='admin'&&name!=='health-news'){await p.waitForTimeout(700);assert.equal(await p.locator(panelSel).count(),0,'denied workflow exposed');assert.equal(await p.locator(rowSel).count(),0,'denied records exposed');return r;}
   await p.locator(rowSel).first().waitFor({timeout:20000});
   if(width>=1280&&(ins||sub))await p.getByRole('button',{name:ins?'View policy':'View subscriber',exact:true}).first().click();
   else if(width>=820&&width<1280)await p.locator('[data-tablet-row-trigger]:visible').first().click();
   else await p.locator(rowSel).first().click();
   const panel=p.locator(panelSel+':visible').last();await panel.waitFor({timeout:10000});
   await p.waitForTimeout(400);assert.equal(await panel.getAttribute(stageAttr),'summary');
   r.geometry=await panel.evaluate(el=>{
    const bounds=el.getBoundingClientRect();let bottom=innerHeight,top=0;
    const clips=[];for(let n=el.parentElement;n;n=n.parentElement){const s=getComputedStyle(n);if(/auto|scroll|hidden|clip/.test(s.overflowY)){const box=n.getBoundingClientRect();bottom=Math.min(bottom,box.bottom);top=Math.max(top,box.top);clips.push({marker:n.getAttribute('data-workflow-scrollport'),overflowY:s.overflowY,bottom:box.bottom,scrollTop:n.scrollTop});}}
    const controls=[...el.querySelectorAll('button,a')].filter(n=>n.getBoundingClientRect().height>0).map(n=>({text:n.innerText||n.getAttribute('aria-label'),top:n.getBoundingClientRect().top,bottom:n.getBoundingClientRect().bottom}));
    const content=[...el.children].map(n=>({tag:n.tagName,bottom:n.getBoundingClientRect().bottom,text:n.innerText?.slice(0,40)})).filter(n=>n.bottom>0);
    return {viewport:innerHeight,bottom,top,bounds:bounds.toJSON(),controls,content,clips,overflow:el.scrollWidth>el.clientWidth+2};
   });
   await p.screenshot({path:prefix+'-summary.png'});
   assert.ok(!r.geometry.overflow,'horizontal overflow');
   for(const control of r.geometry.controls){assert.ok(control.bottom<=r.geometry.bottom+2,'first paint clips '+control.text+' '+control.bottom+' > '+r.geometry.bottom);}
   for(const content of r.geometry.content){assert.ok(content.bottom<=r.geometry.bottom+2,'first paint clips content '+content.text+' '+content.bottom+' > '+r.geometry.bottom);}
   const initial=await panel.innerText();assert.ok(!/\bSave\b|Welcome email|Policy number|Group number|Source note/.test(initial),'detail leaked');
   assert.equal(await panel.locator('input,textarea,[data-canon-hairline]').count(),0);
   await panel.getByRole('button',{name:'View details',exact:true}).click();
   if(ins){await panel.getByRole('button',{name:'Member and provider',exact:true}).click();assert.match(await panel.innerText(),/Policy number/);}
   if(sub) assert.match(await panel.innerText(),/Welcome email/);
   if(!sub&&!ins) assert.match(await panel.innerText(),/Category/);
   await p.screenshot({path:prefix+'-detail.png'});
   await p.locator('[data-sheet-back]:visible').last().click();
   if(ins){await p.locator('[data-sheet-back]:visible').last().click();}
   assert.equal(await panel.getAttribute(stageAttr),'summary','return to overview');
   assert.equal(errors.length,0,errors.join(';'));
  }catch(e){r.failures.push(e.message,...errors);try{await p.screenshot({path:prefix+'-FAIL.png'})}catch{}}
  finally{await p.unrouteAll({behavior:'ignoreErrors'});await c.close()}
  return r;
 }
 try{for(let i=0;i<jobs.length;i+=4){const batch=await Promise.all(jobs.slice(i,i+4).map(run));results.push(...batch);console.log(batch.map(x=>[x.width,x.height,x.theme,x.name,x.role,x.failures]));fs.writeFileSync(out+'/report.json',JSON.stringify(results,null,2));}}finally{await browser.close()}
 console.log(results.length,'cases;',results.filter(r=>r.failures.length).length,'failed');if(results.some(r=>r.failures.length))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
