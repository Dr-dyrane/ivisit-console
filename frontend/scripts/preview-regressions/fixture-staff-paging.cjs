// Actual compact disclosure, server-backed pagination and desktop recovery against
// the exact synthetic fixture server. No live endpoints or patient data.
const {setFixtureRole}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),sp=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),path=require('node:path');
const origin='http://127.0.0.1:4568';
const attrFor=width=>width<1280?'data-mobile-doctor-row':'data-staff-row';
const ids=(p,attr)=>p.locator('['+attr+']:visible').evaluateAll((rows,key)=>rows.map(row=>row.getAttribute(key)),attr);
const read=p=>p.evaluate(()=>window.__ivisitNativeFixture.readStaff());
const windows=p=>p.evaluate(()=>window.__ivisitNativeFixture.staffReads());
const setEqual=(actual,expected)=>{assert.equal(new Set(actual).size,actual.length,'No duplicate staff records');assert.deepEqual([...actual].sort(),[...expected].sort());};
async function mount(browser,width,role,theme){
 const p=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await setFixtureRole(p,origin,role);
 await p.addInitScript(t=>{window.__ivisitFixtureStaffPaging=true;localStorage.setItem('theme',t)},theme);
 await p.goto(origin+'/doctors');await p.waitForFunction(()=>!!window.__ivisitNativeFixture?.staffReads);
 return {p,errors};
}
async function settle(p,attr,count,expected){
 const deadline=Date.now()+30000;
 while(Date.now()<deadline){
   if(attr==='data-mobile-doctor-row'){
    const more=p.locator('[data-overview-group] button[aria-expanded="false"][aria-label^="Show "]:visible');
    if(await more.count()){
      const b=more.first();assert.match(await b.getAttribute('aria-label'),/^Show \d+ more:/);
      assert.equal(await b.locator('xpath=ancestor::section[@data-overview-group][1]').locator('[data-canon-hairline]').count(),0);
      await b.click();continue;
    }
   }
   const actual=await ids(p,attr);
   if(actual.length===count&&(!expected||[...actual].sort().join() === [...expected].sort().join()))return actual;
   await p.waitForTimeout(100);
 }
 throw Error('Staff window did not settle to '+count+' unique expected records; current '+(await ids(p,attr)).length);
}
(async()=>{const browser=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});
try{
 for(const [width,role,theme] of [[390,'admin','light'],[820,'org_admin','dark']]){
   const {p,errors}=await mount(browser,width,role,theme),attr=attrFor(width);
   try{
    const rows=await read(p),count=role==='admin'?45:44;assert.equal(rows.length,count);
    if(role==='org_admin')assert.ok(rows.every(r=>r.name!=='Paging Staff 43'));
    for(const desired of [20,40,count]){
      if(desired!==20)await p.getByRole('button',{name:'Load more',exact:true}).click();
      setEqual(await settle(p,attr,desired,rows.slice(0,desired).map(r=>r.id)),rows.slice(0,desired).map(r=>r.id));
    }
    assert.equal(await p.getByRole('button',{name:'Load more',exact:true}).count(),0);
    const calls=(await windows(p)).filter(r=>r.method==='GET'&&r.limit>0&&r.order);
    for(const limit of [20,40,60])assert.ok(calls.some(r=>r.offset===0&&r.limit===limit&&r.order==='created_at.desc,id.asc'));
    if(role==='org_admin')assert.ok(calls.every(r=>r.facility&&r.facility.includes(rows[0].hospital_id)));
    const chosen=rows.find(r=>r.name==='Paging Staff 01');
    assert.ok(await p.evaluate(id=>window.__ivisitNativeFixture.removeSyntheticStaff(id),chosen.id));
    const after=await read(p);
    setEqual(await settle(p,attr,count-1,after.map(r=>r.id)),after.map(r=>r.id));
    // Search must reset the server window, not retain prior accumulated records.
    const search=p.getByPlaceholder('Search staff...').first();await search.fill('Paging Staff 39');await search.press('Enter');
    const match=after.find(r=>r.name==='Paging Staff 39');setEqual(await settle(p,attr,1,[match.id]),[match.id]);
    await search.fill('');await search.press('Enter');setEqual(await settle(p,attr,20,after.slice(0,20).map(r=>r.id)),after.slice(0,20).map(r=>r.id));
    assert.equal(errors.length,0,errors.join('\n'));await p.screenshot({path:path.join(process.env.FIXTURE_OUT,width+'-'+role+'-staff-paging.png')});
    console.log(width,role,'staff compact paging disclosure refresh and scope PASS');
   }finally{await p.close();}
 }
 const {p,errors}=await mount(browser,1536,'admin','dark'),attr=attrFor(1536);
 try{
   const rows=await read(p);assert.equal(rows.length,45);
   assert.deepEqual(await settle(p,attr,20,rows.slice(0,20).map(r=>r.id)),rows.slice(0,20).map(r=>r.id));
   const next=p.getByRole('button',{name:'Next page',exact:true}),prev=p.getByRole('button',{name:'Previous page',exact:true});
   await next.click();assert.deepEqual(await settle(p,attr,20,rows.slice(20,40).map(r=>r.id)),rows.slice(20,40).map(r=>r.id));
   await next.click();assert.deepEqual(await settle(p,attr,5,rows.slice(40).map(r=>r.id)),rows.slice(40).map(r=>r.id));
   assert.ok(await next.isDisabled());await prev.click();
   const sort=p.getByRole('button',{name:'Sort by Added',exact:true});await sort.click();
   const ascending=[...rows].sort((a,b)=>a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id));
   assert.deepEqual(await settle(p,attr,20,ascending.slice(0,20).map(r=>r.id)),ascending.slice(0,20).map(r=>r.id));assert.ok(await prev.isDisabled());
   const search=p.getByPlaceholder('Search staff...').first();await search.fill('no synthetic match');await search.press('Enter');
   await p.getByText('No matching staff',{exact:true}).waitFor();assert.equal((await ids(p,attr)).length,0);
   await p.getByRole('button',{name:'Show all staff',exact:true}).click();await settle(p,attr,20,ascending.slice(0,20).map(r=>r.id));
   assert.equal(await search.inputValue(),'');assert.equal(errors.length,0,errors.join('\n'));
   await p.screenshot({path:path.join(process.env.FIXTURE_OUT,'1536-admin-staff-paging.png')});
   console.log('1536 admin staff desktop paging sorting empty recovery PASS');
 }finally{await p.close();}
 const denied=await mount(browser,390,'driver','light');
 try{await denied.p.waitForFunction(()=>location.pathname!=='/doctors');assert.equal(await denied.p.locator('[data-mobile-doctor-row]').count(),0);assert.equal(await denied.p.getByRole('button',{name:'Add staff',exact:true}).count(),0);console.log('driver staff directory access denied PASS');}finally{await denied.p.close();}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
