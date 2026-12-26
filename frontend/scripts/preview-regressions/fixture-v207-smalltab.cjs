const {setFixtureRole,calls}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),sp=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),path=require('node:path');
const origin=process.env.FIXTURE_ORIGIN||'http://127.0.0.1:4568';
(async()=>{const b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});try{
for (const [w,h] of [[768,1024],[834,1194]]) for(const theme of ['dark','light']) {
const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,reducedMotion:'reduce',hasTouch:true}),errors=[];
p.on('pageerror',e=>errors.push(e.message));const cmds=[];
await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin===origin)return r.continue();if(u.origin==='http://127.0.0.1:4568'){const response=await r.fetch({url:origin+u.pathname+u.search});return r.fulfill({response,headers:{...response.headers(),'access-control-allow-origin':origin}})}return r.abort();});
await setFixtureRole(p,origin,'org_admin');
await p.addInitScript(t=>localStorage.setItem('theme',t),theme);
const shot=async name=>{await p.waitForTimeout(300);await p.screenshot({path:path.join(process.env.FIXTURE_OUT,w+'-'+theme+'-'+name+'.png')});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));};
const bounds=async selector=>await p.locator(selector).first().evaluate(e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,cw:e.clientWidth,sw:e.scrollWidth,ch:e.clientHeight,sh:e.scrollHeight}});
try {
await p.goto(origin+'/hospitals');await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});await p.locator('[data-mobile-hospital-row]').first().waitFor({timeout:20000});
const hp=await bounds('[data-tablet-primary-pane]'),hf=await bounds('[data-hospital-content-frame]');await shot('hospital-list');
await p.locator('[data-mobile-hospital-row]').first().click();await p.locator('[data-workflow-sheet-header]').first().waitFor();await shot('hospital-detail');await p.getByRole('button',{name:'Close sheet',exact:true}).click();
await p.getByRole('navigation',{name:'Primary mobile'}).getByRole('link',{name:'Requests',exact:true}).click();await p.waitForURL('**/emergencies');
const rows=p.locator('[data-mobile-request-row]'),pri=p.locator('[data-tablet-primary-pane]'),detail=p.locator('[data-tablet-detail-pane]');
await rows.first().waitFor({timeout:25000});assert.equal(await p.locator('[data-tablet-request-layout]').getAttribute('data-tablet-request-layout'),'stacked');assert.ok(await pri.isVisible());assert.ok(!await detail.isVisible());
const rp=await bounds('[data-tablet-primary-pane]'),rf=await bounds('[data-request-content-frame]'),r=await bounds('[data-mobile-request-row]');
console.log(w,theme,'donor',JSON.stringify({hp,hf}),'requests',JSON.stringify({rp,rf,r}));assert.ok(Math.abs(hp.w-rp.w)<2 && Math.abs(hf.w-rf.w)<2 && Math.abs(hf.y-rf.y)<2, 'donor pane geometry');assert.ok(Math.abs(r.h-72)<=2 && r.sw<=r.cw+1);
await shot('requests-list');await p.getByRole('button',{name:/\bAll\b/}).first().click();await rows.filter({hasText:'Assigned Demo Patient'}).first().waitFor();assert.equal(await rows.filter({hasText:'Other Scope Patient'}).count(),0);
const chosen=rows.filter({hasText:'Assigned Demo Patient'}).first();await chosen.click();await detail.locator('[data-workflow-sheet-header]').waitFor();assert.ok(!await pri.isVisible());assert.equal(await detail.locator('[data-workflow-sheet-header]').count(),1);assert.equal(await p.locator('[role=dialog]:visible').count(),0,'no overlay in stack');
await shot('request-summary');await detail.locator('[data-request-details-trigger] button').click();await detail.locator('[data-request-details-focus]').waitFor();await shot('request-details');await detail.getByRole('button',{name:'Back to previous step'}).click();await detail.locator('[data-request-details-trigger] button').waitFor();await detail.getByRole('button',{name:'Close sheet'}).click();await chosen.waitFor();assert.equal(await chosen.evaluate(e=>document.activeElement===e),true,'return focus');await shot('request-return');
if(w===768&&theme==='dark'){
await p.goto(origin+'/emergencies?id=REQ-LOCAL2');
await detail.getByRole('button',{name:'Accept bed',exact:true}).waitFor({timeout:15000});await detail.getByRole('button',{name:'Cancel request',exact:true}).click();const modal=p.getByRole('dialog',{name:'Cancel request'});await modal.getByText('Cancel REQ-LOCAL2? This cannot be undone.',{exact:true}).waitFor({timeout:5000});await shot('exact-target-confirmation');
}
await p.goto(origin+'/emergencies?id=REQ-CASH1');await detail.locator('[data-workflow-sheet-header]').waitFor({timeout:20000});await detail.getByText('Review payment',{exact:true}).click();await detail.getByRole('button',{name:'Approve cash & accept bed',exact:true}).waitFor({timeout:12000});await shot('cash-review');assert.equal(await detail.locator('[data-workflow-sheet-header]').count(),1);await detail.getByRole('button',{name:'Approve cash & accept bed',exact:true}).click();await detail.getByText('Bed request accepted',{exact:true}).waitFor({timeout:15000});await shot('cash-receipt');assert.equal(await detail.locator('[data-workflow-sheet-header]').count(),1);
cmds.push(...(await calls(p)).filter(c=>c.ok).map(c=>c.command));assert.equal(errors.length,0,errors.join(';'));assert.equal(cmds.filter(c=>c==='console_approve_cash_and_fulfill').length,1);assert.ok(!cmds.includes('approve_cash_payment'));assert.ok(!cmds.includes('console_accept_bed_emergency'));assert.equal(await detail.getByRole('button',{name:'Accept bed',exact:true}).count(),0);
if(w===834&&theme==='light'){
 await setFixtureRole(p,origin,'admin');await p.goto(origin+'/emergencies');await rows.first().waitFor({timeout:15000});await p.getByRole('button',{name:/\bAll\b/}).first().click();await p.waitForFunction(()=>document.querySelectorAll('[data-mobile-request-row]').length===7);
 const pick=rows.filter({hasText:'Assigned Demo Patient'}).first();await pick.scrollIntoViewIfNeeded();
 const box=await pick.boundingBox();const xy={clientX:box.x+box.width/2,clientY:box.y+box.height/2};
 const cdp=await p.context().newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:xy.clientX,y:xy.clientY}]});await p.waitForTimeout(650);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();await p.waitForFunction(()=>document.querySelector('[data-mobile-request-row][aria-pressed=true]')!==null);
 assert.equal(await pick.getAttribute('aria-pressed'),'true');assert.ok(!await detail.isVisible());await shot('long-press-selection');
 const other=rows.filter({hasText:'Demo Cash Rider'}).first();await other.click();assert.equal(await other.getAttribute('aria-pressed'),'true');assert.ok(!await detail.isVisible());await shot('two-selected');
 await p.getByRole('button',{name:/clear selection/i}).first().click();assert.equal(await pick.getAttribute('aria-pressed'),'false');await pick.tap();await detail.getByText('Assigned Demo Patient',{exact:true}).first().waitFor();assert.ok(await detail.isVisible());await shot('manual-selection-after-clear');
 console.log('admin native touch hold + two selections + clear + explicit row selection passed');
}
console.log(w,theme,'PASS');
}catch(e){await shot('failure').catch(()=>{});console.log((await p.locator('body').innerText()).slice(0,2400));throw e;}finally{await p.close();}
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
