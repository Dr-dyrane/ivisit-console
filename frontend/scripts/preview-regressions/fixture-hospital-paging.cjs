const assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'), runtime=require('./browser-runtime.cjs');
const {validateBuild}=require('../preview-artifact-gate.cjs');
const origin='http://127.0.0.1:4568';
const build=path.resolve(process.env.PAGING_BUILD||'');
const out=path.resolve(process.env.FIXTURE_OUT||'');
assert(process.env.PAGING_BUILD&&process.env.FIXTURE_OUT);
const stamp=validateBuild(build);
assert.equal(stamp.origin,origin);
fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.mp4':'video/mp4','.woff2':'font/woff2','.woff':'font/woff','.ico':'image/x-icon'};
const report=[];
const settle=async(page,attr,count)=>{
  if(attr==='data-mobile-hospital-row'){
    // Inline CLC disclosure renders only four records per group (unless pinned).
    // Expand through the actual counted buttons, never equate DOM rows with
    // the loaded server window before the user has disclosed the remainder.
    const deadline=Date.now()+30000;
    while(Date.now()<deadline){
      const collapsed=page.locator('[data-overview-group] button[aria-expanded="false"][aria-label^="Show "]');
      if(await collapsed.count()){
        const button=collapsed.first();
        assert.match(await button.getAttribute('aria-label'),/^Show \d+ more: /);
        const rows=await button.locator('xpath=ancestor::section[@data-overview-group][1]').locator('[data-overview-row]').count();
        assert(rows>=4,'Collapsed CLC must not discard its first four rows');
        await button.click();
      }else if(await page.locator('['+attr+']').count()===count)return;
      else await page.waitForTimeout(100);
    }
    throw Error('Compact disclosure/paging did not settle to '+count);
  }
  await page.waitForFunction(({attr,count})=>document.querySelectorAll('['+attr+']').length===count,{attr,count},{timeout:30000});
};
const ids=(page,attr)=>page.locator('['+attr+']').evaluateAll((rows,attr)=>rows.map(row=>row.getAttribute(attr)),attr);
const expected=(page)=>page.evaluate(()=>window.__ivisitNativeFixture.readHospitals());
const calls=page=>page.evaluate(()=>window.__ivisitNativeFixture.hospitalReads());
const eqSet=(actual,expected)=>{assert.equal(new Set(actual).size,actual.length,'No duplicate row IDs');assert.deepEqual([...actual].sort(),[...expected].sort());};
async function mount(browser,width,height,role,theme){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
  await context.addCookies([{name:'ivisit-native-fixture',value:role,url:origin,sameSite:'Strict'}]);
  // No existing server touched: serve the exact stamped local bytes through
  // Playwright route.fulfill and abort all non-fixture/external requests.
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    if(url.pathname.startsWith('/rest/')||url.pathname.startsWith('/auth/')||url.pathname.startsWith('/functions/')||url.pathname.startsWith('/__demo/'))return route.fulfill({status:404,body:'fixture network prohibited'});
    let file=path.resolve(build,'.'+decodeURIComponent(url.pathname));
    const relative=path.relative(build,file);
    assert(!relative.startsWith('..')&&!path.isAbsolute(relative));
    if(!fs.existsSync(file)||!fs.statSync(file).isFile()){
      if(path.extname(file))return route.fulfill({status:404});
      file=path.join(build,'index.html');
    }
    return route.fulfill({path:file,contentType:types[path.extname(file)]||'application/octet-stream',headers:{'cache-control':'no-store'}});
  });
  const page=await context.newPage();
  await page.addInitScript(theme=>{window.__ivisitFixtureHospitalPaging=true;localStorage.setItem('theme',theme);},theme);
  await page.goto(origin+'/hospitals');
  await page.waitForFunction(()=>Boolean(window.__ivisitNativeFixture?.hospitalReads),{},{timeout:30000});
  assert.equal(await page.evaluate(()=>window.__ivisitNativeFixture.identity.persona),role);
  return {context,page};
}
async function checkCompact(browser,width,height,theme){
 const {context,page}=await mount(browser,width,height,'admin',theme);
 const attr='data-mobile-hospital-row';
 try {
   const full=await expected(page);assert.equal(full.length,45);
   await settle(page,attr,20);eqSet(await ids(page,attr),full.slice(0,20).map(x=>x.id));
   for(const count of [40,45]){
     const load=page.getByRole('button',{name:'Load more',exact:true});
     await load.waitFor({timeout:15000});await load.click();
     await settle(page,attr,count);eqSet(await ids(page,attr),full.slice(0,count).map(x=>x.id));
   }
   assert.equal(await page.getByRole('button',{name:'Load more',exact:true}).count(),0);
   const windows=(await calls(page)).filter(c=>c.method==='GET'&&c.limit&&c.order);
   for(const limit of [20,40,60])assert(windows.some(c=>c.offset===0&&c.limit===limit&&c.order==='created_at.desc,id.asc'));
   await page.screenshot({path:path.join(out,width+'-loaded.png')});
   // Change only the synthetic backing store and invalidate real React Query:
   // mirrors directory realtime refresh after a retirement. No delete command.
   const retired=full.filter(x=>x.name.startsWith('Paging Hospital')).slice(0,5);
   assert.equal(retired.length,5);
   for(let i=0;i<retired.length;i++){
     assert(await page.evaluate(id=>window.__ivisitNativeFixture.removeSyntheticHospital(id),retired[i].id));
     await settle(page,attr,44-i);
     assert(!(await ids(page,attr)).includes(retired[i].id));
   }
   const refreshed=await expected(page);eqSet(await ids(page,attr),refreshed.map(x=>x.id));
   const query=page.getByPlaceholder(/Search hospitals/i);await query.fill('Paging Hospital 39');
   await settle(page,attr,1);assert.equal((await ids(page,attr))[0],refreshed.find(x=>x.name==='Paging Hospital 39').id);
   await query.fill('');await settle(page,attr,20);eqSet(await ids(page,attr),refreshed.slice(0,20).map(x=>x.id));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   report.push({width,height,theme,mode:'compact',initial:20,loaded:[40,45],retired:retired.map(x=>x.id),refreshed:40,searchReset:20,queryWindows:windows});
   console.log(width,theme,'PASS compact 20/40/45, refresh/remove 45→40 including clamp, search reset, unique IDs');
 }finally{await context.close();}
 // Fresh org-admin document and scoped query checks; no other org can land.
 const scoped=await mount(browser,width,height,'org_admin',theme);
 try{
   const p=scoped.page, rows=await expected(p);assert.equal(rows.length,44);
   assert(rows.every(r=>r.organization_id===rows[0].organization_id));
   await settle(p,attr,20);eqSet(await ids(p,attr),rows.slice(0,20).map(x=>x.id));
   for(const count of [40,44]){await p.getByRole('button',{name:'Load more',exact:true}).click();await settle(p,attr,count);}
   eqSet(await ids(p,attr),rows.map(x=>x.id));
   const scopedWindows=(await calls(p)).filter(c=>c.method==='GET'&&c.limit&&c.order);
   assert(scopedWindows.every(c=>c.organization==='eq.'+rows[0].organization_id));
   report.push({width,theme,mode:'org-compact',loaded:[20,40,44],organization:rows[0].organization_id,queryWindows:scopedWindows});
   console.log(width,theme,'PASS org scope 20/40/44, exact RLS fixture IDs');
 }finally{await scoped.context.close();}
}
async function checkDesktop(browser){
 const {context,page}=await mount(browser,1440,900,'admin','dark');
 const attr='data-hospital-row';
 try {
   const full=await expected(page);assert.equal(full.length,45);
   await settle(page,attr,20);assert.deepEqual(await ids(page,attr),full.slice(0,20).map(x=>x.id));
   const next=page.getByRole('button',{name:'Next page',exact:true}),prev=page.getByRole('button',{name:'Previous page',exact:true});
   await next.click();await page.waitForFunction(({attr,id})=>document.querySelector('['+attr+']')?.getAttribute(attr)===id,{attr,id:full[20].id});await settle(page,attr,20);
   assert.deepEqual(await ids(page,attr),full.slice(20,40).map(x=>x.id));
   await next.click();await settle(page,attr,5);assert.deepEqual(await ids(page,attr),full.slice(40).map(x=>x.id));
   assert(await next.isDisabled());await page.screenshot({path:path.join(out,'1440-page3.png')});
   await prev.click();await settle(page,attr,20);
   const sort=page.getByRole('button',{name:/Sort by Created/i});
   await sort.click();
   const asc=[...full].sort((a,b)=>a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id));
   await page.waitForFunction(({attr,id})=>document.querySelector('['+attr+']')?.getAttribute(attr)===id,{attr,id:asc[0].id});
   assert.deepEqual(await ids(page,attr),asc.slice(0,20).map(x=>x.id));
   assert(await prev.isDisabled(),'sort resets desktop pagination');
   const remove=asc[0];assert(remove.name.startsWith('Paging Hospital'));
   assert(await page.evaluate(id=>window.__ivisitNativeFixture.removeSyntheticHospital(id),remove.id));
   await page.waitForFunction(({attr,id})=>!document.querySelector('['+attr+'="'+id+'"]'),{attr,id:remove.id});
   await settle(page,attr,20);
   const refresh=page.getByRole('button',{name:'Refresh hospitals',exact:true});
   await refresh.click();await refresh.waitFor({timeout:15000});
   assert.deepEqual(await ids(page,attr),asc.slice(1,21).map(x=>x.id));
   const windows=(await calls(page)).filter(c=>c.method==='GET'&&c.limit&&c.order);
   for(const offset of [0,20,40])assert(windows.some(c=>c.offset===offset&&c.limit===20&&c.order==='created_at.desc,id.asc'));
   assert(windows.some(c=>c.offset===0&&c.limit===20&&c.order==='created_at.asc,id.asc'));
   report.push({width:1440,mode:'desktop',windows:[20,20,5],sortReset:true,refresh:true,removed:remove.id,queryWindows:windows});
   console.log('1440 dark PASS desktop 20/20/5, next/back, sort resets to first page, refresh/remove');
   // Compact layouts have no sort widget by design. Respect and retain the
   // desktop selection during responsive changes rather than forcing a new sort.
   const compactAttr='data-mobile-hospital-row', liveAsc=asc.slice(1);
   await page.setViewportSize({width:390,height:844});
   await page.locator('['+compactAttr+']').first().waitFor({timeout:30000});
   // Desktop-selected record opens as the phone sheet. Dismiss it normally
   // before issuing a directory action on its underlying list.
   const dismiss=page.locator('[data-sheet-close],button[aria-label="Close details"]').first();
   if(await dismiss.isVisible())await dismiss.click();
   await settle(page,compactAttr,20);
   eqSet(await ids(page,compactAttr),liveAsc.slice(0,20).map(x=>x.id));

   await page.getByRole('button',{name:'Load more',exact:true}).click();
   await settle(page,compactAttr,40);eqSet(await ids(page,compactAttr),liveAsc.slice(0,40).map(x=>x.id));
   await page.setViewportSize({width:834,height:1194});
   await settle(page,compactAttr,40);eqSet(await ids(page,compactAttr),liveAsc.slice(0,40).map(x=>x.id));
   await page.setViewportSize({width:1440,height:900});await settle(page,attr,20);
   assert.deepEqual(await ids(page,attr),liveAsc.slice(0,20).map(x=>x.id));
   report.push({mode:'responsive-sort-continuity',desktop:20,phone:40,tablet:40,desktopReturn:20});
   console.log('1440→390→834→1440 PASS sorted-prefix continuity, compact load and desktop reset');
   // Real UI role change in same browser document clears the old principal
   // and navigates to Today; return via the Hospitals menu/page navigation.
   await page.getByRole('button',{name:'Demo controls'}).click();
   await page.locator('[aria-label="Demo settings"] select').first().selectOption('org_admin');
   await page.waitForFunction(()=>window.__ivisitNativeFixture.identity.persona==='org_admin');
   const roleRows=await expected(page);assert.equal(roleRows.length,43);assert(!roleRows.some(row=>row.id===remove.id));
   const link=page.locator('a[href="/hospitals"]').first();
   if(await link.isVisible())await link.click();
   else {
     // BrowserRouter history navigation without resetting document/cookie.
     // Role switch itself was exercised through the real user-facing control.
     await page.evaluate(()=>{history.pushState(null,'','/hospitals');dispatchEvent(new PopStateEvent('popstate'));});
   }
   await settle(page,attr,20);
   eqSet(await ids(page,attr),roleRows.slice(0,20).map(x=>x.id));
   const scopedWindows=(await calls(page)).filter(c=>c.method==='GET'&&c.limit&&c.order);
   assert(scopedWindows.length&&scopedWindows.every(c=>c.organization==='eq.'+roleRows[0].organization_id));
   report.push({width:1440,mode:'desktop-role-switch-in-document',roles:['admin','org_admin'],loaded:20,scopedTotal:roleRows.length,queryWindows:scopedWindows});
   console.log('1440 dark PASS in-document Demo role switch and scoped first page');
 }catch(error){await page.screenshot({path:path.join(out,'1440-failure.png')});console.log('Desktop failure',page.url(),(await page.locator('body').innerText()).slice(0,2500));throw error;}finally{await context.close();}
}
(async()=>{
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
 try{
   if(process.env.PAGING_ONLY!=='desktop')for(const [width,height,theme] of [[390,844,'light'],[834,1194,'dark'],[1194,834,'light']])await checkCompact(browser,width,height,theme);
   if(process.env.PAGING_ONLY!=='compact')await checkDesktop(browser);
 }finally{
   await browser.close();
   fs.writeFileSync(path.join(out,'pagination-evidence.json'),JSON.stringify({digest:stamp.digest,origin,report},null,2));
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
