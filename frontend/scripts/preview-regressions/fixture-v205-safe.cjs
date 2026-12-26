const {setFixtureRole,calls}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),sp=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true}),o='http://127.0.0.1:4568';try{
for(const [theme,width] of [['light',390],['dark',320]]){
 const p=await b.newPage({viewport:{width,height:844},deviceScaleFactor:1,reducedMotion:theme==='dark'?'reduce':'no-preference',isMobile:true,hasTouch:true});
 p.on('pageerror',e=>console.log('pageerror',e.message));
 await p.route('**/*',r=>new URL(r.request().url()).origin===o?r.continue():r.abort());
 await p.addInitScript(t=>localStorage.setItem('theme',t),theme);
 const start=async (ref,role='org_admin')=>{if(await p.evaluate(()=>Boolean(window.__ivisitNativeFixture)))requests.push(...(await calls(p)).filter(c=>c.ok).map(c=>c.command));await setFixtureRole(p,o,role);await p.goto(o+'/emergencies?id='+ref);await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});await p.locator('[data-workflow-sheet-header]').waitFor({timeout:20000})};
 const requests=[];const receipt=async title=>{const card=p.locator('[data-confirmed-action-card]');await card.getByText(title,{exact:true}).waitFor({timeout:15000});assert.equal(await p.locator('[data-workflow-sheet-header]').count(),1);const pos=await card.evaluate(e=>{const check=e.querySelector('[data-confirmation-check]').getBoundingClientRect(),text=e.querySelector('p').getBoundingClientRect(),close=e.querySelector('button').getBoundingClientRect();return {left:check.right<=text.left,top:close.top<=text.top}});assert.equal(pos.left,true);assert.equal(pos.top,true);console.log(theme,title,'receipt verified');};
 const click=async name=>p.getByRole('button',{name,exact:true}).last().click({timeout:15000});
 try{
 const tone=async (value)=>{const card=p.locator('[data-confirmed-action-card]');assert.equal(await card.getAttribute('data-outcome-tone'),value);await p.screenshot({path:path.join(process.env.FIXTURE_OUT,theme+'-'+value+'.png')});};
 await start('REQ-CASH1');await p.getByText('Review payment',{exact:true}).click();await click('Decline');await receipt('Cash declined');await tone('danger');
 await start('REQ-LOCAL2');await click('Cancel request');await click('Cancel request');await receipt('Request cancelled');await tone('muted');
 await start('REQ-CASH1');await p.getByText('Review payment',{exact:true}).click();await click('Approve cash');await receipt('Cash approved');await tone('success');await p.getByRole('button',{name:'Accept bed',exact:true}).waitFor({timeout:15000});await click('Accept bed');await receipt('Bed request accepted');await tone('success');
 }catch(e){console.log((await p.locator('body').innerText()).slice(0,3000));await p.screenshot({path:path.join(process.env.FIXTURE_OUT,'failure-'+theme+'.png')});throw e;}
 requests.push(...(await calls(p)).filter(c=>c.ok).map(c=>c.command));assert.ok(requests.includes('approve_cash_payment'));assert.ok(requests.includes('console_accept_bed_emergency'));assert.ok(!requests.includes('console_approve_cash_and_fulfill'));await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
