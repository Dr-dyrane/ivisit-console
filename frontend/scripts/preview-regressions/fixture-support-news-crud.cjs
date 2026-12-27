const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const runtime=require('./browser-runtime.cjs');
// Replay only against a stamped synthetic loopback build. Never a live URL.
const {validateBuild}=require('../preview-artifact-gate.cjs');
const root=process.env.PREVIEW_BUILD_DIR,out=process.env.PREVIEW_EVIDENCE_DIR,origin='http://127.0.0.1:4568',serve=process.env.PREVIEW_SERVE_URL;
assert.ok(root&&out&&/^http:\/\/127\.0\.0\.1:\d+$/.test(serve||''),'Set PREVIEW_BUILD_DIR, PREVIEW_EVIDENCE_DIR and PREVIEW_SERVE_URL (loopback only)');
fs.mkdirSync(out,{recursive:true});
const jobs=[];
for(const width of [320,390,820,1024,1280,1536])for(const theme of ['light','dark'])for(const role of ['admin','org_admin','doctor'])for(const name of role==='doctor'?['support-tickets']:['health-news','support-tickets'])if(width!==320||name==='support-tickets')jobs.push({width,theme,role,name});
(async()=>{const stamp=validateBuild(root);assert.deepEqual(await(await fetch(serve+'/ivisit-preview-build.json')).json(),stamp);const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});const results=[];
async function run({width,theme,role,name}){
const c=await browser.newContext({viewport:{width,height:width===320?640:width===390?700:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));const r={width,theme,role,name,failures:[]};let screen=out+'/'+[width,theme,role,name].join('-');
try{
 await c.addCookies([{name:'ivisit-native-fixture',value:role,url:origin},{name:'ivisit-native-domain-count',value:'12',url:origin}]);await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);await c.route('**/*',async route=>{const u=route.request().url();if(new URL(u).origin!==origin)return route.abort();try{return await route.fulfill({response:await route.fetch({url:u.replace(origin,serve),maxRedirects:0,maxRetries:2})});}catch(e){try{await route.abort()}catch{}}});
 await p.goto(origin+'/'+name);await p.waitForFunction(role=>window.__ivisitNativeFixture?.identity?.persona===role,role);
 const selectors=name==='health-news'?['[data-mobile-health-news-row]','[data-tablet-record-row]','[data-health-news-row]']:['[data-mobile-support-row]','[data-tablet-record-row]','[data-support-row]'];
 let row=p.locator(selectors.map(s=>s+':visible').join(',')).first();
 await row.waitFor({timeout:25000});await row.click();let panel=p.locator(name==='health-news'?'[data-news-read]':'[data-support-crud]');
 if(name==='support-tickets'){
   const overview=p.locator('[data-support-overview]:visible').first();
   await overview.waitFor({timeout:12000});
   r.firstPaint=await overview.evaluate(el=>{
     const box=el.getBoundingClientRect(),port=el.closest('[data-workflow-scrollport],aside[data-console-surface="rail"]');
     const bounds=port?.getBoundingClientRect();
     return {text:el.innerText,overflow:el.scrollWidth>el.clientWidth+2,contentBottom:box.bottom,viewportBottom:Math.min(innerHeight,bounds?.bottom??innerHeight),scrollNeeded:port?port.scrollHeight>port.clientHeight+3:false,carets:el.querySelectorAll('[data-row-chevron]').length};
   });
   assert.equal(r.firstPaint.overflow,false);
   assert.equal(r.firstPaint.scrollNeeded,false,JSON.stringify(r.firstPaint));
   assert.ok(r.firstPaint.contentBottom<=r.firstPaint.viewportBottom+3,JSON.stringify(r.firstPaint));
   assert.ok(!r.firstPaint.text.includes('Edit subject'));
   assert.equal(r.firstPaint.text.includes('Delete request'),role==='admin');assert.equal(r.firstPaint.text.includes('Assign to me'),role==='admin');
   if(role==='admin')assert.ok(await overview.getByRole('button',{name:'Assign to me',exact:true}).locator('[data-row-chevron]').count());
   await p.screenshot({path:screen+'-first.png'});
   await overview.getByRole('button',{name:'View details',exact:true}).click();
 }else if(!await panel.isVisible()){await p.getByRole('button',{name:'View details',exact:true}).first().click({timeout:5000});}
 await panel.waitFor({timeout:10000});
 r.metrics=await panel.evaluate(el=>({text:el.innerText,inputs:el.querySelectorAll('input,textarea').length,hairlines:el.querySelectorAll('[data-canon-hairline]').length,rect:el.getBoundingClientRect().width,overflow:el.scrollWidth>el.clientWidth+2}));
 assert.equal(r.metrics.inputs,0);assert.equal(r.metrics.overflow,false);assert.equal(r.metrics.hairlines,0);assert.ok(!r.metrics.text.includes('Save changes'));
 await p.screenshot({path:screen+'-details.png'});
 if(name==='support-tickets'){
  assert.ok(r.metrics.text.includes('Edit subject'));assert.equal(r.metrics.text.includes('Synthetic support message'),false);
  assert.equal(r.metrics.text.includes('Delete request'),false);assert.equal(r.metrics.text.includes('Assign to me'),false);
  if(role==='admin'){
    const assigned=panel.getByRole('button',{name:/Assigned to/});assert.ok(await assigned.locator('[data-row-chevron]').count());await assigned.click();
    await p.locator('[data-support-step="assign"]').waitFor();assert.ok(await p.getByRole('dialog',{name:'Assign request'}).getByRole('button',{name:'Assign to me',exact:true}).isVisible());
    await p.locator('[data-sheet-back]').click();await p.locator('[data-support-step="details"]').waitFor();
  }else assert.equal(await panel.getByRole('button',{name:/Assigned to/}).count(),0);
  await panel.getByText('Edit subject',{exact:true}).click();await p.locator('#support-subject').waitFor();
  await p.waitForFunction(()=>document.activeElement?.id==='support-subject',null,{timeout:4000});
  assert.equal(await panel.locator('input,textarea').count(),1);
  await p.screenshot({path:screen+'-edit.png'});
  await p.locator('[data-sheet-back]').click();await panel.getByRole('button',{name:'Message',exact:true}).click();assert.ok((await panel.innerText()).includes('Synthetic support message'));await panel.getByRole('button',{name:'Edit message'}).click();await p.locator('#support-message').waitFor();
  await p.waitForFunction(()=>document.activeElement?.id==='support-message',null,{timeout:4000});
  await p.locator('[data-sheet-back]').click();
 }else{
  assert.ok(r.metrics.text.includes('Published'));assert.equal(r.metrics.text.includes('Delete'),false);assert.equal(r.metrics.text.includes('Edit'),false);
  assert.match(await panel.getByRole('link',{name:'Visit source'}).getAttribute('href'), /^https:\/\/example\.invalid\/health-\d+$/);
 }
 assert.equal(errors.length,0,errors.join('; '));
}catch(e){r.failures.push(e.message,...errors);try{await p.screenshot({path:screen+'-FAIL.png'})}catch{}}
finally{await p.unrouteAll({behavior:'ignoreErrors'});await c.close()}
return r;
}
try{for(let i=0;i<jobs.length;i+=5){const batch=await Promise.all(jobs.slice(i,i+5).map(run));results.push(...batch);console.log(batch.map(x=>[x.width,x.theme,x.role,x.name,x.failures]));fs.writeFileSync(out+'/support-news-crud-report.json',JSON.stringify(results,null,2));}}finally{await browser.close()}
console.log(results.length,'checks',results.filter(r=>r.failures.length).length,'failing');if(results.some(r=>r.failures.length))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
