const {setFixtureRole}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),sp=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true}),o='http://127.0.0.1:4568';try{
for(const [theme,width] of [['dark',320],['light',390]]){
 const p=await b.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true,reducedMotion:theme==='dark'?'reduce':'no-preference'});p.on('pageerror',e=>console.log('pageerror',e.message));await p.route('**/*',r=>new URL(r.request().url()).origin===o?r.continue():r.abort());await p.addInitScript(t=>localStorage.setItem('theme',t),theme);
 await setFixtureRole(p,o,'org_admin');
 const shot=n=>p.screenshot({path:path.join(process.env.FIXTURE_OUT,theme+'-'+n+'.png')});
 const openRequest=async id=>{await p.goto(o+'/emergencies?id='+id);await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});await p.locator('[data-workflow-sheet-header]').first().waitFor({timeout:20000});};
 const body=p.locator('[data-copilot-mobile-body]'),dialog=body.locator('xpath=ancestor::*[@role="dialog"][1]');
 const openCopilot=async()=>{await p.getByRole('button',{name:'Explain next action',exact:true}).click();await body.locator('[data-copilot-guidance]').waitFor();assert.ok(await body.locator('[data-copilot-guidance] .identity-orb').count());};
 const click=async(name)=>dialog.getByRole('button',{name,exact:true}).click();
 try{
 await openRequest('REQ-MINE');await openCopilot();await body.getByText('The assigned responder will complete the ride.',{exact:true}).waitFor();assert.equal(await p.locator('[data-workflow-sheet-header]').count(),2);await shot('arrived');
 assert.equal(await body.locator('[data-copilot-evidence]').count(),0);await body.getByRole('button',{name:/^Overview/}).click();await body.getByText('Next milestone',{exact:true}).waitFor();assert.equal(await body.getByText('Next available action',{exact:true}).count(),0); const rows=await body.locator('[data-copilot-evidence]').evaluateAll(rows=>rows.map(e=>({key:e.dataset.copilotEvidence,width:e.clientWidth,scroll:e.scrollWidth})));assert(rows.every(r=>r.scroll<=r.width+1),JSON.stringify(rows));await shot('details');await click('Back to previous step');await body.locator('[data-copilot-guidance]').waitFor();
 await click('Close sheet');await body.waitFor({state:'detached'});await p.getByRole('heading',{name:'Assigned Demo Patient',exact:true}).waitFor();assert.equal(await p.locator('[data-workflow-sheet-header]').count(),1);
 await openRequest('REQ-LOCAL2');await openCopilot();await body.getByText(/Confirm payment, the requested room type/).waitFor();await shot('bed');
 const next=body.locator('section[aria-label="Next steps"]');assert.equal(await next.locator('[data-workflow-group]').count(),0);await body.getByRole('button',{name:/Review this request/}).click();await body.waitFor({state:'detached',timeout:15000});await p.waitForURL(/emergencies\?id=00000000-1111-4000-8000-000000000007/);await p.getByRole('button',{name:'Accept bed',exact:true}).waitFor({timeout:15000});await shot('handoff');
 console.log(width,theme,'request guidance, scoped milestone, details/back, parent retained, exact handoff');
 await p.goto(o+'/');await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});await p.getByRole('button',{name:'Ask Ivi about today'}).click();await body.locator('[data-copilot-guidance]').waitFor();await body.getByRole('button',{name:/Manage bed capacity/}).waitFor();await shot('today');assert.equal(await body.locator('section[aria-label="Next steps"] [data-workflow-group]').count(),1);await body.getByRole('button',{name:/Review requests/}).click();await body.waitFor({state:'detached'});await p.waitForURL(/emergencies/);
 await p.goto(o+'/hospitals');await p.getByRole('button',{name:'Hospital stats',exact:true}).click();await p.getByRole('button',{name:'Explain these numbers',exact:true}).click();await body.locator('[data-copilot-guidance]').waitFor();await shot('hospital');await body.getByRole('button',{name:/^Overview/}).click();await body.getByText('Available beds · current page',{exact:true}).waitFor();await shot('hospital-details');console.log(width,theme,'Today and Hospital same focused Copilot');
 }catch(e){console.log((await p.locator('body').innerText()).slice(0,3500));await shot('failure');throw e;}await p.close();
}
for(const theme of ['light','dark']){
 const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===o?r.continue():r.abort());await p.addInitScript(t=>localStorage.setItem('theme',t),theme);
 await setFixtureRole(p,o,'org_admin');
 await p.goto(o+'/');await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
 await p.getByRole('button',{name:'Ask Ivi about today'}).click();
 const rail=p.locator('[data-copilot-rail]'),orb=rail.locator('[data-copilot-header-orb]');
 await orb.waitFor();assert.ok(await orb.evaluate(n=>{const probe=document.createElement('span');probe.style.background='var(--ds-identity-well)';n.after(probe);const expected=getComputedStyle(probe).backgroundColor;probe.remove();return n.classList.contains('identity-orb')&&getComputedStyle(n).backgroundColor===expected&&expected!=='rgba(0, 0, 0, 0)';}),'Copilot header must inherit the current shared identity-well token');
 await rail.getByRole('button',{name:'Manage bed capacity',exact:true}).waitFor();
 await p.screenshot({path:path.join(process.env.FIXTURE_OUT,'desktop-'+theme+'.png')});
 await rail.getByRole('button',{name:'Manage bed capacity',exact:true}).click();
 await rail.waitFor({state:'detached',timeout:15000});await p.waitForURL('**/hospitals?copilot=beds');
 console.log(theme,'desktop shared Copilot orb and direct workflow PASS');await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
