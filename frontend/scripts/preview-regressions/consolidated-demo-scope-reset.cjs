// Integration: retirement survives a synthetic role handoff; explicit Reset clears it.
// Requests countdown must stop across navigation/principal changes, not run on the new store.
const {chromium}=require('playwright');const assert=require('node:assert/strict');const origin=process.env.PREVIEW_ORIGIN||'http://127.0.0.1:4568';
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.PREVIEW_CHROMIUM_PATH});try{
 const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await p.goto(origin);
 const nav=route=>p.evaluate(route=>{history.pushState({},'',route);window.dispatchEvent(new PopStateEvent('popstate'))},route);
 const openDemo=async()=>{if(!await p.locator('.console-demo-panel').count())await p.getByRole('button',{name:'Demo controls'}).click()};
 const change=async role=>{await openDemo();await p.locator('.console-demo-panel select').first().selectOption(role);await p.waitForTimeout(300)};
 const approve=async()=>{await nav('/emergencies');await p.getByRole('button',{name:/Open Demo Cash Rider/}).first().click();await p.getByText('Review payment',{exact:true}).last().click();await p.getByRole('button',{name:'Approve cash & dispatch',exact:true}).click();await p.getByText('Responder offer sent',{exact:true}).waitFor();await p.locator('[data-demo-countdown]').waitFor()};
 await change('org_admin');await nav('/hospitals');await p.getByText('Benevolent Hospital',{exact:true}).first().click();await p.getByRole('button',{name:/Retirement request/}).first().click();await p.getByLabel('Reason',{exact:true}).fill('Integration test');await p.getByRole('button',{name:'Review request',exact:true}).click();await p.getByRole('button',{name:'Submit request',exact:true}).click();await p.getByRole('button',{name:'Done',exact:true}).click();
 await approve();await change('admin');await p.waitForTimeout(5500);assert.equal(await p.locator('[data-demo-countdown]').count(),0);await nav('/verification');await p.getByRole('button',{name:/Retirement requests/}).first().click();assert.ok(await p.getByRole('button',{name:/Benevolent Hospital/}).last().isVisible());await p.getByRole('button',{name:'Close sheet'}).click();
 await openDemo();await p.getByRole('button',{name:'Reset Demo',exact:true}).click();await nav('/verification');await p.getByRole('button',{name:/Retirement requests/}).first().click();await p.getByText('No pending retirement requests.',{exact:true}).waitFor();await p.getByRole('button',{name:'Close sheet'}).click();
 await change('org_admin');await approve();await nav('/hospitals');await p.waitForTimeout(5500);assert.equal(await p.locator('[data-demo-countdown]').count(),0);await nav('/emergencies');await p.getByRole('button',{name:/^All(\s|$)/}).first().click();await p.getByRole('button',{name:/Open Demo Cash Rider/}).first().click();await p.getByText('Awaiting responder',{exact:true}).last().waitFor();assert.equal(await p.locator('[data-demo-countdown]').count(),0);
 console.log('PASS retirement survives role, explicit Reset clears queue, Requests role/nav cancels countdown with no automatic offer acceptance');await p.close();
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
