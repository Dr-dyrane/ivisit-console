// Exact scoped scheduled visit windows; synthetic-only data, no live transport.
const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin='http://127.0.0.1:4568',serve=process.env.REFERENCE_CANDIDATE_ORIGIN||origin,out=process.env.FIXTURE_OUT;
assert.match(serve,/^http:\/\/127\.0\.0\.1:\d+$/);assert.ok(out);fs.mkdirSync(out,{recursive:true});
const attr=width=>width<768?'data-mobile-visit-row':width<1280?'data-tablet-record-row':'data-visit-row';
const ids=(p,key)=>p.locator('['+key+']:visible').evaluateAll((rows,k)=>rows.map(r=>r.getAttribute(k)),key);
async function settle(p,key,want){
 const until=Date.now()+25000;
 while(Date.now()<until){
  const more=p.locator('[data-overview-group] button[aria-expanded="false"][aria-label^="Show "]:visible').first();
  if(await more.count()){await more.click();continue;}
  const actual=await ids(p,key);
  if(actual.length===want.length&&want.every(id=>actual.includes(id))){assert.equal(new Set(actual).size,actual.length);return actual;}
  await p.waitForTimeout(100);
 }
 assert.deepEqual((await ids(p,key)).sort(),[...want].sort());
}
(async()=>{const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});try{
 for(const [width,role] of [[390,'admin'],[820,'org_admin'],[1536,'admin']]){
  const c=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage(),errors=[];
  p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
  await c.addCookies([{name:'ivisit-native-fixture',value:role,url:origin}]);
  await c.addInitScript(()=>{window.__ivisitFixtureScheduledVisits=true;window.__ivisitFixtureVisitPaging=true;localStorage.setItem('theme','dark')});
  await c.route('**/*',async r=>{const u=r.request().url();if(new URL(u).origin!==origin)return r.abort();try{if(serve===origin)return await r.continue();return await r.fulfill({response:await r.fetch({url:u.replace(origin,serve),maxRedirects:0})})}catch(e){if(!/closed|disposed/i.test(e.message))throw e;}});
  try{
   await p.goto(origin+'/visits');
   await p.waitForFunction(()=>Boolean(window.__ivisitNativeFixture?.readVisits));
   const rows=(await p.evaluate(()=>window.__ivisitNativeFixture.readVisits())).sort((a,b)=>a.scheduled_start_at.localeCompare(b.scheduled_start_at)||a.id.localeCompare(b.id));
   assert.equal(rows.length,45);
   await p.getByRole('button',{name:/^Filter(?:s|\s.*)?$/i}).and(p.locator(':visible')).first().click(); await p.getByRole('checkbox',{name:'Appointments',exact:true}).click();await p.getByRole('button',{name:'Apply',exact:true}).and(p.locator(':visible')).click();
   const all=p.getByRole('button',{name:/^All(?:\b|$)/}).first();if(await all.count())await all.click();
   const key=attr(width),pick=(start,end)=>rows.slice(start,end).map(r=>r.id);
   await settle(p,key,pick(0,20));
   if(width<1280){
    const load=p.getByRole('button',{name:'Load more',exact:true});
    await load.click();await settle(p,key,pick(0,40));
    await load.click();await settle(p,key,pick(0,45));assert.equal(await load.count(),0);
    if(width===820){
      const removed=rows[0].id;
      assert.ok(await p.evaluate(id=>window.__ivisitNativeFixture.removeSyntheticVisit(id),removed));
      await p.getByRole('button',{name:'Refresh',exact:true}).click();await settle(p,key,pick(1,45));
    }
    console.log(width,role,'visits compact paging disclosure and scope PASS');
   }else{
    const next=p.getByRole('button',{name:'Next page',exact:true}),prev=p.getByRole('button',{name:'Previous page',exact:true});
    await next.click();await settle(p,key,pick(20,40));
    await next.click();await settle(p,key,pick(40,45));assert.ok(await next.isDisabled());
    await prev.click();await settle(p,key,pick(20,40));console.log(width,role,'visits desktop exact pagination PASS');
   }
   assert.equal(errors.length,0,errors.join('\n'));await p.screenshot({path:path.join(out,width+'-'+role+'.png')});
  }finally{await c.close();}
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
