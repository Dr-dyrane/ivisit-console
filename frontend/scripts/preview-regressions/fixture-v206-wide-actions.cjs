const {chromium}=require('playwright'),sp=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin=process.env.FIXTURE_ORIGIN||'http://127.0.0.1:4577',out=process.env.FIXTURE_OUT||'v206-wide-desktop-actions';
const row='[data-request-row]', rail='[data-detail-rail-body]', receipt='[data-confirmed-action-card]';
const id=n=>'00000000-1111-4000-8000-'+String(n).padStart(12,'0');
fs.mkdirSync(out,{recursive:true});
const click=async(p,name)=>name==='Review'?p.locator('[data-desktop-request-workflow]').getByText(name,{exact:true}).first().click({timeout:18000}):p.getByRole('button',{name,exact:true}).last().click({timeout:18000});
async function profile(b,persona,w=1536,theme='dark'){
 const p=await b.newPage({viewport:{width:w,height:w>=1920?1080:960},deviceScaleFactor:1,reducedMotion:'reduce'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await p.request.post(origin+'/__demo/role?persona='+persona,{headers:{'x-demo-role':'1'}});
 await p.addInitScript(t=>localStorage.setItem('theme',t),theme);
 p.on('pageerror',e=>console.log('PAGE_ERROR',persona,e.message));
 return p;
}
async function open(p,ref,selectedId){await p.goto(origin+'/emergencies'+(ref?'?id='+ref:''));await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});if(selectedId){await p.locator('[data-desktop-request-workflow] [data-workflow-sheet-header]').waitFor({timeout:18000});const target=p.locator(row+'[data-request-row="'+selectedId+'"]');if(await target.count())await target.filter({has:p.locator('svg')}).waitFor({timeout:15000});}}
async function snap(p,name){await p.screenshot({path:path.join(out,name+'.png')});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),p.viewportSize().width,'document width overflow');}
async function state(p,ref){return(await(await p.request.get(origin+'/rest/v1/emergency_requests?display_id=eq.'+ref)).json())[0];}
async function waitState(p,ref,pred){for(let i=0;i<80;i++){let r=await state(p,ref);if(pred(r))return r;await p.waitForTimeout(250);}throw Error('State did not converge '+JSON.stringify(await state(p,ref)));}
async function hasNo(p,name){assert.equal(await p.getByRole('button',{name,exact:true}).count(),0,'Unexpected permission: '+name);}
async function checkRoles(b){for(const [persona,count,manages,provider] of [['admin',7,true,false],['org_admin',6,true,false],['dispatcher',6,true,false],['driver',1,false,true],['doctor',1,false,true],['paramedic',1,false,true],['ambulance',1,false,true],['ambulance_service',1,false,true],['org_unlinked',0,false,false],['org_empty',0,false,false],['sponsor',0,false,false],['viewer',0,false,false],['patient',0,false,false]]) {
 const p=await profile(b,persona);try{
  await open(p);
  const all=p.getByRole('button',{name:/^All\b/}).first();
  if(count){await all.waitFor({timeout:20000});await all.click();await p.waitForFunction(n=>document.querySelectorAll('[data-request-row]').length===n,count,{timeout:15000});}
  else {await p.waitForTimeout(900);if(await all.count())await all.click();}
  assert.equal(await p.locator(row).count(),count);
  assert.equal(await p.locator(row).filter({hasText:'Other Scope Patient'}).count(),persona==='admin'?1:0);
  if(provider){
   assert.equal(await p.locator(row).filter({hasText:'Assigned Demo Patient'}).count(),1);
   await open(p,'REQ-MINE',id(103));await p.getByRole('button',{name:'Complete ride',exact:true}).waitFor({timeout:10000});await hasNo(p,'Dispatch');await hasNo(p,'Accept bed');
   await open(p,'REQ-CASH1');await p.waitForTimeout(1000);await hasNo(p,'Approve cash');await hasNo(p,'Review');await hasNo(p,'Accept bed');assert.equal(await p.locator(row+'[data-request-row="'+id(9)+'"]').count(),0);
  } else if(manages) {
   await open(p,'REQ-MINE',id(103));await hasNo(p,'Complete ride');await hasNo(p,'Dispatch');
   await open(p,'REQ-CASH1',id(9));await p.locator('[data-desktop-request-workflow]').getByText('Review',{exact:true}).first().waitFor();await click(p,'Review');await p.getByRole('button',{name:'Approve cash',exact:true}).waitFor();await hasNo(p,'Approve cash & accept bed');
  }
  console.log('role',persona,'count',count,'authorized actions checked');await snap(p,'role-'+persona);
 }catch(e){console.log(persona,e.message,await p.locator('body').innerText());await snap(p,'fail-role-'+persona);throw e;}finally{await p.close();}
}}
async function checkDelayedLink(b,w=1536,theme='dark'){const p=await profile(b,'org_admin',w,theme);let releaseLookup,lookupStarted=false;const gate=new Promise(resolve=>{releaseLookup=resolve});const lookup=url=>url.pathname.endsWith('/emergency_requests')&&url.searchParams.get('display_id')==='eq.REQ-BED2';const hold=async route=>{lookupStarted=true;await gate;await route.continue();};const listLookup=url=>url.pathname.endsWith('/emergency_requests')&&!lookup(url)&&!url.searchParams.get('id');let withheld=0;const hideTarget=async route=>{if(route.request().method()!=='GET')return route.continue();const res=await route.fetch();const body=await res.json().catch(()=>null);if(Array.isArray(body)){const filtered=body.filter(r=>r.id!==id(13));withheld+=body.length-filtered.length;return route.fulfill({response:res,json:filtered});}return route.fulfill({response:res});};await p.route(listLookup,hideTarget);await p.route(lookup,hold);try {
 try {await p.goto(origin+'/emergencies?id=REQ-BED2');await p.locator(row).first().waitFor({timeout:20000});let deadline=Date.now()+5000;while(!lookupStarted&&Date.now()<deadline)await p.waitForTimeout(100);assert.equal(lookupStarted,true,'Explicit link lookup not intercepted');console.log('pending target withheld from list records:',withheld,'visible body:',(await p.locator('body').innerText()).slice(0,700));await snap(p,w+'-'+theme+'-explicit-link-pending');assert.equal(await p.locator('[data-desktop-request-workflow] [data-workflow-sheet-header]:visible').count(),0,'Unrelated workflow exposed while scoped link lookup pending');await hasNo(p,'Cancel request');}
 finally {releaseLookup();await p.unroute(lookup,hold);await p.unroute(listLookup,hideTarget);}
 await p.getByRole('button',{name:'Cancel request',exact:true}).waitFor({timeout:15000});const target=p.locator(row+'[data-request-row="'+id(13)+'"]');if(await target.count())assert.equal(await target.getAttribute('data-state'),'selected');await click(p,'Cancel request');const modal=p.getByRole('dialog',{name:'Cancel request'});await modal.getByText('Cancel REQ-BED2? This cannot be undone.',{exact:true}).waitFor({timeout:5000});await snap(p,w+'-'+theme+'-cancel-confirmation');await modal.getByRole('button',{name:'Cancel request',exact:true}).click();await waitState(p,'REQ-BED2',r=>r?.status==='cancelled');assert.equal((await state(p,'REQ-LOCAL2')).status,'in_progress','non-targeted first record mutated');await p.locator(receipt).getByText('Request cancelled',{exact:true}).waitFor({timeout:15000});await snap(p,w+'-'+theme+'-cancelled');console.log('Delayed desktop explicit link guarded; exact REQ-BED2 cancel and receipt; unrelated REQ-LOCAL2 unchanged');
 }catch(e){console.log('delayed link failure',e.message,await p.locator('body').innerText());await snap(p,w+'-'+theme+'-delayed-fail');throw e;}finally{releaseLookup();await p.close();}}
async function checkLifecycle(b,w,theme){const p=await profile(b,'org_admin',w,theme);const calls=[];p.on('request',r=>{if(r.method()==='POST'&&r.url().includes('/rpc/'))calls.push(r.url().split('/').pop());});const art=async n=>snap(p,w+'-'+theme+'-'+n);const confirm=async title=>{await p.locator(receipt).getByText(title,{exact:true}).waitFor({timeout:16000});await art('receipt-'+title.toLowerCase().replaceAll(' ','-'));};try{
 await open(p,'REQ-CASH1',id(9));await p.setViewportSize({width:w,height:700});const port=p.locator('[data-desktop-request-workflow] [data-workflow-scrollport]');const header=p.locator('[data-desktop-request-workflow] [data-workflow-chrome]');const list=p.getByRole('region',{name:'Requests list',exact:true});await p.waitForFunction(()=>document.querySelector('[data-desktop-request-workflow] [data-workflow-scrollport]')?.clientHeight<700,{},{timeout:10000});const oldList=await list.evaluate(e=>e.scrollTop);const top=await header.evaluate(e=>e.getBoundingClientRect().top);const scroll=await port.evaluate(e=>{e.scrollTop=e.scrollHeight;return {scroll:e.scrollTop,height:e.clientHeight,content:e.scrollHeight}});assert.ok(scroll.scroll>0,JSON.stringify(scroll));assert.equal(await list.evaluate(e=>e.scrollTop),oldList,'detail scroll moved list');assert.ok(Math.abs(top-await header.evaluate(e=>e.getBoundingClientRect().top))<=2,'sticky detail title moved while scrolling');await art('short-height-sticky-rail');await p.setViewportSize({width:w,height:w>=1920?1080:960});await port.evaluate(e=>{e.scrollTop=0;});if(w===1536&&!process.env.FIXTURE_SKIP_COPILOT){await click(p,'Explain next action');const copilot=p.locator('[data-copilot-rail]');await copilot.getByText('Request REQ-CASH1',{exact:true}).waitFor({timeout:15000});await art('copilot');assert.equal(await copilot.getByRole('button',{name:'Open workflow',exact:true}).count(),0);await copilot.getByRole('button',{name:/Review this request/}).click();await copilot.waitFor({state:'detached',timeout:15000});await p.waitForURL(/emergencies\?id=00000000-1111-4000-8000-000000000009/);await p.locator('[data-desktop-request-workflow]').getByText('Review',{exact:true}).first().waitFor({timeout:15000});await art('copilot-direct-handoff');}const pendingChip=p.locator('[data-request-kpi="pending"]');await pendingChip.waitFor();if(await pendingChip.getAttribute('aria-pressed')!=='true')await pendingChip.click();await p.locator('[data-request-kpi="pending"][aria-pressed="true"]').waitFor();
 const exact=p.locator(row+'[data-request-row="'+id(9)+'"]');
 await exact.waitFor({timeout:10000});await exact.click();
 const timing=async(command,label,action,receiptTitle,nextScope)=>{
  const response=p.waitForResponse(r=>r.url().includes('/rpc/'+command)&&r.request().method()==='POST');
  await action();const res=await response;assert.ok(res.ok(),command);
  const start=Date.now();
  await exact.filter({has:p.getByText(label,{exact:true})}).waitFor({timeout:10000});
  if(nextScope) await p.locator(`[data-request-kpi="${nextScope}"][aria-pressed="true"]`).waitFor({timeout:10000});
  await exact.locator('xpath=self::*[@data-state="selected"]').waitFor({timeout:10000});
  const elapsed=Date.now()-start;
  console.log(w,theme,'exact table status update',label,elapsed+'ms after successful response');
  assert.ok(elapsed<=2500,'Table status slow after confirmed command: '+label+' '+elapsed+'ms');
  if(receiptTitle)await confirm(receiptTitle);
 };
 await click(p,'Review');await timing('approve_cash_payment','Ready to accept',()=>click(p,'Approve cash'),'Cash approved','active');await waitState(p,'REQ-CASH1',r=>r?.payment_status==='completed'&&r.status==='in_progress');
 await timing('console_accept_bed_emergency','Accepted',()=>click(p,'Accept bed'),'Bed request accepted','active');await waitState(p,'REQ-CASH1',r=>r?.status==='accepted');
 await click(p,'Complete');await timing('console_complete_emergency','Completed',()=>click(p,'Mark complete'),null,'all');await waitState(p,'REQ-CASH1',r=>r?.status==='completed');
 await open(p,'REQ-BED2',id(13));await click(p,'Complete');await click(p,'Mark complete');await waitState(p,'REQ-BED2',r=>r?.status==='completed');await art('bed-completed');
 await open(p,'REQ-RIDE1',id(11));await click(p,'Dispatch');let ride=await waitState(p,'REQ-RIDE1',r=>Boolean(r?.current_responder_assignment_id));assert.equal(ride.status,'in_progress');assert.equal(ride.responder_id,null);await art('offered');
 const simulate=async(stage)=>{let route=stage==='accept'?'accept-offer':'ride-stage?stage='+stage;let r=await p.request.post(origin+'/__demo/'+route+(route.includes('?')?'&':'?')+'request_id='+id(11),{headers:{'x-demo-responder':'1'}});assert.ok(r.ok(),stage+' simulation failed');};
 await simulate('accept');await waitState(p,'REQ-RIDE1',r=>r?.status==='accepted');await p.locator('[data-request-next-milestone]').getByText('Awaiting arrival',{exact:true}).waitFor({timeout:15000});await art('accepted');
 await simulate('arrive');await waitState(p,'REQ-RIDE1',r=>r?.status==='arrived');await p.locator('[data-request-next-milestone]').getByText('Awaiting patient confirmation',{exact:true}).waitFor({timeout:15000});
 await simulate('acknowledge');await waitState(p,'REQ-RIDE1',r=>r?.patient_acknowledged_arrival_at);await p.locator('[data-request-next-milestone]').getByText('Complete ride',{exact:true}).waitFor({timeout:15000});await hasNo(p,'Complete ride');
 await simulate('complete');await waitState(p,'REQ-RIDE1',r=>r?.status==='completed');await art('ride-completed');
 assert.ok(calls.includes('approve_cash_payment'));assert.ok(calls.includes('console_accept_bed_emergency'));assert.ok(calls.includes('console_dispatch_emergency'));assert.ok(calls.includes('console_complete_emergency'));assert.ok(!calls.includes('console_approve_cash_and_fulfill'));
 console.log(w,theme,'safe two-step cash, bed completion, ride offered to accepted to arrival/patient confirmation to completed',calls);
 }catch(e){console.log('FAILED',w,theme,e.message,await p.locator('body').innerText());await art('failure');throw e;}finally{await p.close();}}
(async()=>{const b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});try{if(process.env.FIXTURE_MODE==='delayed')await checkDelayedLink(b);else {if(process.env.FIXTURE_MODE!=='actions')await checkRoles(b);if(process.env.FIXTURE_MODE!=='roles'){if(!process.env.FIXTURE_SKIP_DELAYED)await checkDelayedLink(b);if(!process.env.FIXTURE_WIDTH||process.env.FIXTURE_WIDTH==='1536')await checkLifecycle(b,1536,'dark');if(!process.env.FIXTURE_WIDTH||process.env.FIXTURE_WIDTH==='1920')await checkLifecycle(b,1920,'light');}}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
