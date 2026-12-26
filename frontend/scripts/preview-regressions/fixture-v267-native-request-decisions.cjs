const { chromium } = require('playwright');
const runtime = require('./browser-runtime.cjs');
const assert = require('node:assert/strict');

const origin = process.env.FIXTURE_ORIGIN || 'http://127.0.0.1:4584';
assert(/^http:\/\/127\.0\.0\.1:45\d{2}$/.test(origin), 'Synthetic loopback previews only');
const widths = [[390,844], [834,1194], [1440,900]];
async function pageFor(browser, width, height) {
  const page = await browser.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<1000});
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.goto(origin+'/emergencies');
  await page.locator('[data-console-build-version]').first().waitFor({state:'attached',timeout:25000});
  return page;
}
const click=(p,name)=>p.getByRole('button',{name,exact:true}).last().click({timeout:12000});
const visibleText=(p,name)=>p.getByText(name,{exact:true}).last().waitFor({timeout:12000});
const open=(p,name)=>p.getByRole('button',{name}).first().click({timeout:20000});
async function actor(p, name) {
  if(!await p.locator('[aria-label="Demo settings"]').isVisible())await click(p,'Demo controls');
  await p.locator('select').nth(1).selectOption({label:'Demo Cash Rider'});
  const action=p.locator(".console-demo-next");assert.match(await action.innerText(),new RegExp(name));await action.click();
}
async function ambulance(browser,width,height) {
  const p=await pageFor(browser,width,height);
  try {
    await open(p,/Open Demo Cash Rider/);
    await p.getByText('Review payment',{exact:true}).last().click();
    await click(p,'Approve cash & dispatch');await visibleText(p,'Responder offer sent');
    await visibleText(p,'Awaiting responder');
    assert.equal(await p.getByRole('button',{name:'Complete ride',exact:true}).count(),0);
    await actor(p,'Responder accepts');await visibleText(p,'Dispatched');
    await actor(p,'Responder arrives');await visibleText(p,'Arrived');
    assert.equal(await p.getByRole('button',{name:'Complete ride',exact:true}).count(),0);
    await actor(p,'Patient confirms arrival');await visibleText(p,'Arrival confirmed');
    assert.equal(await p.getByRole('button',{name:'Complete ride',exact:true}).count(),0);
    await actor(p,'Responder completes ride');await visibleText(p,'Completion confirmed');
    assert.equal(await p.getByRole('button',{name:'Cancel request',exact:true}).count(),0);
    assert(await p.getByText('Demo Cash Rider',{exact:true}).last().isVisible());
    console.log(width,'cash -> offer -> accepted -> arrived -> acknowledged -> completed PASS');
  }finally{await p.close();}
}
async function cancellation(browser,width,height) {
  const p=await pageFor(browser,width,height);
  try {
    await open(p,/(?:Open|Selected) Demo Patient, Needs attention/);
    await click(p,'Cancel request');await click(p,'Cancel request');
    await visibleText(p,'Request cancelled');
    assert.equal(await p.getByRole('button',{name:'Cancel request',exact:true}).count(),0);
    await click(p,'Details');await visibleText(p,'Created');await visibleText(p,'Cancelled');
    await visibleText(p,'Linked visit');await visibleText(p,'Clinical outcome is not available in this view.');
    assert.equal(await p.getByText(/Recorded by Attending Physician/).count(),0);
    const record=p.getByRole('button',{name:'View visit record',exact:true});await record.waitFor();
    console.log(width,'terminal cancellation, persisted chronology and honest linked record PASS');
  }finally{await p.close();}
}
async function assignedDriver(browser) {
  const p=await pageFor(browser,390,844);
  try {
    await click(p,'Demo controls');await p.locator('select').first().selectOption('driver');
    await click(p,'Open requests');await open(p,/Open Assigned Demo Patient/);
    assert.equal(await p.getByRole('button',{name:'Cancel request',exact:true}).count(),0);
    assert.equal(await p.getByRole('button',{name:'Dispatch',exact:true}).count(),0);
    await click(p,'Complete ride');await click(p,'Mark complete');await visibleText(p,'Request completed');
    await click(p,'Details');await visibleText(p,'No linked visit is available in your current scope.');
    assert.equal(await p.getByRole('button',{name:'View visit record',exact:true}).count(),0);
    assert.equal(await p.getByText('No linked visit found',{exact:true}).count(),0);
    await click(p,'Back to previous step');await visibleText(p,'Completed');
    console.log('Assigned driver completes acknowledged ride, terminal linked visit scoped and Back preserved PASS');
  }finally{await p.close();}
}
async function roles(browser) {
  for(const [role,count,allowed] of [['admin',7,true],['org_admin',6,true],['dispatcher',6,true],['doctor',0,true],['driver',1,true],['paramedic',0,true],['ambulance',0,true],['ambulance_service',0,true],['pharmacy',0,true],['clinic',0,true],['sponsor',0,false],['viewer',0,false],['patient',0,false]]){
    const p=await pageFor(browser,390,844);
    try {
      await click(p,'Demo controls'); await p.locator('select').first().selectOption(role);
      await p.waitForTimeout(350);
      const go=p.locator('a[href="/emergencies"]').first();
      if(await go.isVisible())await go.click();else{
        const next=p.getByRole('button',{name:/^(Open|Review) requests$/i}).first();
        if(await next.isVisible())await next.click();
      }
      await p.waitForTimeout(450);
      const all=p.getByRole('button',{name:/^All\b/}).first();
      if(allowed){await all.waitFor({timeout:12000});await all.click();await p.waitForFunction(n=>document.querySelectorAll('[data-mobile-request-row]').length===n,count,{timeout:12000});}
      await p.waitForTimeout(300);
      const labels=await p.locator('[data-mobile-request-row]:visible').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')));
      assert.equal(labels.length,count,role);
      assert.equal(labels.filter(label=>label.includes('Other Scope Patient')).length,role==='admin'?1:0,role);
      if(role==='driver')assert.equal(labels.filter(label=>label.includes('Assigned Demo Patient')).length,1);
      if(allowed)assert.equal(new URL(p.url()).pathname,'/emergencies',role);
      else assert.notEqual(new URL(p.url()).pathname,'/emergencies',role);
      console.log(role,count,'scoped records',allowed?'Requests':'denied');
    }finally{await p.close();}
  }
}
(async()=>{
 const browser=await chromium.launch(process.env.FIXTURE_BROWSER_CHANNEL?{channel:process.env.FIXTURE_BROWSER_CHANNEL,headless:true}:{executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
 try{if(process.env.FIXTURE_ONLY==='provider')await assignedDriver(browser);else{if(process.env.FIXTURE_ONLY!=='roles')for(const [width,height] of widths){await ambulance(browser,width,height);await cancellation(browser,width,height);}await roles(browser);await assignedDriver(browser);}}
 finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
