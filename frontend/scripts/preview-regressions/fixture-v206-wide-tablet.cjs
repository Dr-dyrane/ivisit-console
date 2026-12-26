const {setFixtureRole,calls,delayNextDocument,delayState,releaseDelay}=require('./native-fixture.cjs');
const {chromium}=require('playwright')
const sp=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin=process.env.FIXTURE_ORIGIN||'http://127.0.0.1:4568';
const out=process.env.FIXTURE_OUT||'v206-wide-tablet/final';
const baseline=process.env.BASELINE==='1';
const widths=[[1024,768],[1194,834]].filter(([w])=>!process.env.ONLY_WIDTH||w===Number(process.env.ONLY_WIDTH));
const geom=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,cw:el.clientWidth,sw:el.scrollWidth,ch:el.clientHeight,sh:el.scrollHeight,top:el.scrollTop,overflowY:getComputedStyle(el).overflowY,overflowX:getComputedStyle(el).overflowX};};
const stable=(page)=>page.waitForTimeout(350);
const mapLocal=async route=>{
 const u=new URL(route.request().url());if(u.origin===origin)return route.continue();
 if(u.origin==='http://127.0.0.1:4568'){
   const response=await route.fetch({url:origin+u.pathname+u.search});
   return route.fulfill({response,headers:{...response.headers(),'access-control-allow-origin':origin}})
 }
 return route.abort();
};
(async()=>{
 const browser=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});
 fs.mkdirSync(out,{recursive:true}); let failureCount=0;
 try {for(const [w,h] of widths)for(const theme of ['light','dark'].filter(t=>!process.env.ONLY_THEME||t===process.env.ONLY_THEME)){
  const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,reducedMotion:'reduce'});
  const errors=[],cmds=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',mapLocal);
  await page.addInitScript(t=>localStorage.setItem('theme',t),theme);
  const prefix=w+'-'+theme;
  const shot=async name=>{await stable(page);await page.screenshot({path:path.join(out,prefix+'-'+name+'.png')})};
  const checkDocument=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'document horizontal overflow');
  const open=async(route,persona='org_admin')=>{
   await setFixtureRole(page,origin,persona);
   await page.goto(origin+route);await page.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
  };
  try{
   if(baseline){
    await open('/hospitals');
    const p=page.locator('[data-tablet-primary-pane]'),d=page.locator('[data-tablet-detail-pane]'),work=page.locator('[data-tablet-hospital-workflow]');
    const row=page.locator('[data-mobile-hospital-row]').first();
    await row.waitFor({timeout:25000});await row.click();await work.waitFor();
    console.log(prefix,'HOSPITAL donor',JSON.stringify({p:await p.evaluate(geom),d:await d.evaluate(geom),work:await work.evaluate(geom),first:await row.evaluate(geom)}));await shot('hospital');await checkDocument();
    await open('/emergencies');const oldRow=page.locator('[data-tablet-record-row]').first();await oldRow.waitFor({timeout:25000});
    await page.locator('[data-tablet-row-trigger]').first().click();await shot('requests');console.log(prefix,'old request row',JSON.stringify(await oldRow.evaluate(geom)));
    continue;
   }
   const layout=page.locator('[data-tablet-request-layout],[data-tablet-requests-layout]');
   const primary=layout.locator('[data-tablet-primary-pane]');
   const detail=layout.locator('[data-tablet-detail-pane]');
   const work=detail.locator('[data-workflow-scrollport]').first();
   const row=page.locator('[data-mobile-request-row]');
   const first=row.first();
   const selected=page.locator('[data-mobile-request-row][aria-current=true]');
   const header=detail.locator('[data-workflow-sheet-header]');
   const details=detail.locator('[data-request-details-trigger] button');
   const body=detail.locator('[data-request-details-focus]');
   const collapse=detail.locator('[data-sheet-collapse]');
   const checkGeometry=async()=>{
     await checkDocument();
     const p=await primary.evaluate(geom),d=await detail.evaluate(geom),r=await work.evaluate(geom);
     assert.ok(p.w>270&&d.w>270&&d.x>=p.x+p.w-1,JSON.stringify({p,d,r}));
     assert.ok(p.sw<=p.cw+1 && r.sw<=r.cw+1,JSON.stringify({p,r}));
     assert.match(p.overflowY,/auto|scroll/);assert.match(r.overflowY,/auto|scroll/);
     console.log(prefix,'split geometries',JSON.stringify({p,d,r}));
   };
   await open('/hospitals');
   await page.locator('[data-mobile-hospital-row][aria-current=true]').waitFor({timeout:25000});
   const camera=page.getByRole('button',{name:'Change hospital photo',exact:true});
   await camera.waitFor({timeout:10000});await camera.click({trial:true,timeout:25000});await stable(page);
   // Capture donor pane and camera only after layout settles. The sidebar moves
   // during startup; comparing its old pane bounds to the new camera gives a false clip.
   const donorP=await page.locator('[data-tablet-hospital-layout] [data-tablet-primary-pane]').evaluate(geom);
   const donorD=await page.locator('[data-tablet-hospital-layout] [data-tablet-detail-pane]').evaluate(geom);
   const {cameraG,cameraPane}=await camera.evaluate(el=>{const r=el.getBoundingClientRect(),d=el.closest('[data-tablet-detail-pane]').getBoundingClientRect();return {cameraG:{x:r.x,y:r.y,w:r.width,h:r.height},cameraPane:{x:d.x,y:d.y,w:d.width,h:d.height}}});
   assert.ok(cameraG.x>=cameraPane.x && cameraG.x+cameraG.w<=cameraPane.x+cameraPane.w+1,JSON.stringify({cameraG,cameraPane}));
   const visibleCamera=await camera.evaluate(el=>{const r=el.getBoundingClientRect();return [r.left+8,r.left+r.width/2,r.right-8].map(x=>{const hit=document.elementFromPoint(x,r.top+r.height/2);return {x,hit:hit?.tagName,within:el.contains(hit)}});});
   assert.ok(visibleCamera.every(hit=>hit.within),JSON.stringify({visibleCamera,cameraG}));
   console.log(prefix,'camera fully visible',JSON.stringify(cameraG));
   await shot('hospital-donor');
   const navTo=async(name)=>{const item=page.getByRole('link',{name,exact:true}).or(page.getByRole('button',{name,exact:true}));await item.first().click()};
   await navTo('Requests');await page.waitForURL('**/emergencies');
   await first.waitFor({timeout:25000});await selected.waitFor({timeout:15000});await header.waitFor({timeout:15000});
   assert.equal(await first.getAttribute('aria-current'),'true','initial auto select must match first visible row');
   assert.equal(await header.count(),1,'exactly one active workflow header');
   assert.equal(await layout.getAttribute('data-tablet-request-layout')||await layout.getAttribute('data-tablet-requests-layout'),'split');
   assert.ok(await first.locator('[data-request-payment]').count(),'payment glyph missing');
   assert.ok(await first.locator('[data-request-timestamp]').count(),'timestamp missing');
   assert.ok(await first.locator('[data-orb-status]').count(),'status marker missing');
   assert.ok(Math.abs((await first.evaluate(geom)).h-72)<=2,'approved compact row 72px geometry');
   await checkGeometry();await shot('auto-selected');
   const requestP=await primary.evaluate(geom),requestD=await detail.evaluate(geom);
   for(const key of ['x','y','w','h']){
     assert.ok(Math.abs(requestP[key]-donorP[key])<2,JSON.stringify({key,donorP,requestP}));
     assert.ok(Math.abs(requestD[key]-donorD[key])<2,JSON.stringify({key,donorD,requestD}));
   }
   console.log(prefix,'exact donor geometry and live dock navigation OK');
   await navTo('Hospitals');await page.waitForURL('**/hospitals');await page.locator('[data-mobile-hospital-row][aria-current=true]').waitFor();
   await navTo('Requests');await page.waitForURL('**/emergencies');await selected.waitFor();
   // All shows a full scrollable fixture. Select a nonfirst record of a distinct patient.
   await page.getByRole('button',{name:/\bAll\b/}).first().click();await stable(page);
   const distinct=row.filter({hasText:'Assigned Demo Patient'}).first();await distinct.waitFor();
   await distinct.click();await header.waitFor();
   assert.equal(await distinct.getAttribute('aria-current'),'true');
   await details.click();await body.waitFor();assert.equal(await header.count(),1);
   const chosen=await distinct.getAttribute('aria-label')||await distinct.innerText();
   await shot('details');
   assert.match(await collapse.getAttribute('aria-label'),/request/i,'request collapse labels must not name hospital');
   const pre=await primary.evaluate(geom);
   await collapse.click();await detail.waitFor({state:'hidden'});await page.waitForFunction(id=>document.activeElement?.getAttribute('data-mobile-request-row')===id,await distinct.getAttribute('data-mobile-request-row'),{timeout:2500});
   const expanded=await primary.evaluate(geom);assert.ok(expanded.w>pre.w*1.25,JSON.stringify({pre,expanded}));
   await shot('collapsed');await distinct.click();await body.waitFor();
   assert.equal(await distinct.getAttribute('aria-current'),'true','collapse/reopen retains record');
   await shot('reopened-details');
   await page.setViewportSize({width:834,height:1194});await stable(page);
   assert.equal(await layout.getAttribute('data-tablet-request-layout')||await layout.getAttribute('data-tablet-requests-layout'),'stacked');
   await primary.waitFor({state:'hidden'});await body.waitFor();await shot('rotated-stacked-details');await checkDocument();
   await page.setViewportSize({width:w,height:h});await stable(page);await body.waitFor();
   assert.equal(await distinct.getAttribute('aria-current'),'true','resize preserves focused record');
   await checkGeometry();
   // Programmatic real layout scrollports: assert each can scroll independently
   // when content exceeds viewport, never force a synthetic overflow.
   const scrollCheck=await page.evaluate(()=>{
      const p=document.querySelector('[data-tablet-primary-pane]'),
       r=document.querySelector('[data-tablet-detail-pane] [data-workflow-scrollport]');
      const before={p:p.scrollTop,r:r.scrollTop},max={p:p.scrollHeight-p.clientHeight,r:r.scrollHeight-r.clientHeight};
      r.scrollTop=0;p.scrollTop=0;p.scrollTop=90;
      const left={p:p.scrollTop,r:r.scrollTop};r.scrollTop=90;
      const right={p:p.scrollTop,r:r.scrollTop};p.scrollTop=before.p;r.scrollTop=before.r;return {max,left,right};
   });
   console.log(prefix,'independent scroll',JSON.stringify(scrollCheck));
   assert.equal(scrollCheck.left.r,0);assert.equal(scrollCheck.left.p,scrollCheck.right.p);
   if(scrollCheck.max.p>0)assert.ok(scrollCheck.left.p>0);
   if(scrollCheck.max.r>0)assert.ok(scrollCheck.right.r>0);
   const back=detail.getByRole('button',{name:'Back to previous step'});await back.click();await details.waitFor();await stable(page);assert.equal(await details.evaluate(el=>el===document.activeElement),true,'back should focus previous Details row');
   // Actual settled filter; explicit empty cannot continue showing stale record.
   const search=page.getByPlaceholder('Search ID or facility');await search.fill('xxyy-no-fixture-request');await search.press('Enter');
   await primary.getByText('No matching requests',{exact:true}).waitFor({timeout:15000});await selected.waitFor({state:'detached'});
   if(!process.env.SKIP_KNOWN_EMPTY_DEFECT){
   await detail.locator('[data-workflow-sheet-header]:visible').waitFor({state:'detached',timeout:5000});
   assert.equal(await detail.locator('[data-workflow-sheet-header]:visible').count(),0,'empty filter stale selected workflow');
   await shot('empty-filter');
   await page.getByRole('button',{name:'Clear search',exact:true}).first().click();await first.waitFor({timeout:15000});await selected.waitFor({timeout:15000});assert.equal(await first.getAttribute('aria-current'),'true','clearing empty scope auto-selects visible first');
   await shot('clear-filter');
   }
   if(process.env.LAYOUT_ONLY==='1' || (process.env.FLOWS_ONCE==='1' && !((w===1024&&theme==='light')||(w===1194&&theme==='dark')))){
     await checkDocument();assert.deepEqual(errors,[]);console.log(prefix,'LAYOUT PASS',JSON.stringify({chosen}));continue;
   }
   // Fixture deep link + exact production-safe cash flow. This role command must
   // run through the existing app path, not a fabricated test endpoint.
   await open('/emergencies?id=REQ-CASH1');await detail.getByText('Review payment',{exact:true}).waitFor({timeout:20000});await detail.getByText('Review payment',{exact:true}).click();
   const approve=page.getByRole('button',{name:'Approve cash & accept bed',exact:true});await approve.waitFor({timeout:10000});await shot('cash-review');
   await detail.getByText('25.00 USD',{exact:true}).waitFor();await approve.click();const receipt=page.locator('[data-confirmed-action-card]');await receipt.getByText('Bed request accepted',{exact:true}).waitFor({timeout:15000});await shot('bed-accepted');
   assert.equal(await page.locator('[data-workflow-sheet-header]:visible').count(),1);assert.equal(await page.getByRole('button',{name:'Accept bed',exact:true}).count(),0);
   cmds.push(...(await calls(page)).filter(c=>c.ok).map(c=>c.command));assert.equal(cmds.filter(c=>c==='console_approve_cash_and_fulfill').length,1);assert.ok(!cmds.includes('approve_cash_payment'));assert.ok(!cmds.includes('console_accept_bed_emergency'));
   await checkDocument();
   // Deliberately delay only the explicit local synthetic lookup to expose the
   // transient default-first race. No production request is made. The visible
   // directory may load, but its default workflow must remain non-actionable.
   await delayNextDocument(page,{ref:'REQ-LOCAL2',hide:false});
   try{
    await open('/emergencies?id=REQ-LOCAL2');await first.waitFor({timeout:15000});
    const deadline=Date.now()+5000;while(!(await delayState(page)).started&&Date.now()<deadline)await page.waitForTimeout(100);
    assert.equal((await delayState(page)).started,true,'explicit scoped lookup interception not exercised');
    // The matching authorized list row can resolve an explicit link even while
    // its dedicated lookup is held. Either remain pending (no actions), or
    // show only the resolved exact target. The earlier bug consumed that
    // target then changed to REQ-CASH1 after default KPI bootstrap.
    for(let i=0;i<4;i++){
      await page.waitForTimeout(1000);
      if(await detail.locator('[data-workflow-sheet-header]:visible').count()){
        assert.equal(await detail.getByRole('button',{name:'Accept bed',exact:true}).count(),1,'resolved explicit target was replaced by unrelated actionable request');
        assert.equal(await detail.getByText('Review payment',{exact:true}).count(),0,'wrong cash request displayed after explicit lookup resolution');
      }else{
        assert.equal(await detail.getByRole('button',{name:'Cancel request',exact:true}).count(),0,'wrong request command exposed before explicit link resolved');
      }
    }
    await shot('explicit-link-isolated');
   }finally{await releaseDelay(page)}
   await detail.getByRole('button',{name:'Accept bed',exact:true}).waitFor({timeout:15000});
   assert.equal(await detail.getByText('Review payment',{exact:true}).count(),0,'wrong cash request after held lookup release');
   console.log(prefix,'held explicit-link target retained across passive KPI bootstrap');
   // A later intentional user scope change and manual row choice should
   // release the target pin, whereas passive query bootstrap must not.
   await search.fill('zero-fixture-xyz');await search.press('Enter');
   await primary.getByText('No matching requests',{exact:true}).waitFor({timeout:15000});await detail.locator('[data-workflow-sheet-header]:visible').waitFor({state:'detached',timeout:7000});
   await shot('explicit-link-search-empty');
   await page.getByRole('button',{name:'Clear search',exact:true}).first().click();await selected.waitFor({timeout:10000});
   await open('/emergencies?id=REQ-LOCAL2');await detail.getByRole('button',{name:'Accept bed',exact:true}).waitFor({timeout:15000});
   const cashRow=row.filter({hasText:'Demo Cash Rider'}).first();await cashRow.click();await detail.getByText('Demo Cash Rider',{exact:true}).waitFor({timeout:8000});assert.equal(await cashRow.getAttribute('aria-current'),'true');
   console.log(prefix,'deliberate scope and row choice override explicit pin');
   await open('/emergencies?id=REQ-LOCAL2');await detail.getByRole('button',{name:'Accept bed',exact:true}).waitFor({timeout:15000});await detail.getByRole('button',{name:'Cancel request',exact:true}).click();
   const modal=page.getByRole('dialog',{name:'Cancel request'});await modal.waitFor();await modal.getByText('Cancel REQ-LOCAL2? This cannot be undone.',{exact:true}).waitFor({timeout:2500});const confirmation=modal.getByRole('button',{name:'Cancel request',exact:true});await confirmation.waitFor();
   await shot('cancel-confirmation');
   const buttonGeom=await confirmation.evaluate(geom);assert.ok(buttonGeom.y>=0&&buttonGeom.y+buttonGeom.h<=h+1,'confirmation action clipped');assert.equal(await confirmation.evaluate(el=>Boolean(el.closest('[data-workflow-scrollport]'))),false,'command CTA must live outside confirmation scrollport');
   await confirmation.click();await receipt.getByText('Request cancelled',{exact:true}).waitFor({timeout:15000});await shot('cancelled');console.log(prefix,'exact REQ-LOCAL2 cancellation receipt verified');
   // Role-scoped fixture replay. Provider's assigned request is the only visible identity.
   await open('/emergencies','driver');await page.getByRole('button',{name:/^All\b/}).first().click({timeout:15000});await first.waitFor({timeout:15000});await page.waitForFunction(()=>document.querySelectorAll('[data-mobile-request-row]').length===1);
   assert.equal(await row.filter({hasText:'Assigned Demo Patient'}).count(),1);assert.equal(await row.filter({hasText:'Other Scope Patient'}).count(),0);
   await selected.waitFor({timeout:10000});assert.equal(await first.getAttribute('aria-current'),'true');
   assert.equal(await detail.getByRole('button',{name:'Approve cash & accept bed',exact:true}).count(),0);
   assert.equal(await detail.getByRole('button',{name:'Accept bed',exact:true}).count(),0);
   await shot('provider-scope');
   if(w===1024&&theme==='light'){
    await open('/emergencies?id=REQ-OTHER','driver');
    const unavailable=page.getByText(/unavailable in your current scope|Request unavailable|Request not available/i).first();
    await unavailable.waitFor({timeout:15000});assert.equal(await detail.locator('[data-workflow-sheet-header]:visible').count(),0,'denied explicit link falls back to actionable unrelated record');
    await shot('denied-explicit-link');console.log(prefix,'cross-scope explicit link denied without default workflow');
    await open('/emergencies','admin');await page.getByRole('button',{name:/^All\b/}).first().click({timeout:15000});await page.waitForFunction(()=>document.querySelectorAll('[data-mobile-request-row]').length===7);
    const prior=await selected.getAttribute('data-mobile-request-row');
    const cross=row.filter({hasText:'Other Scope Patient'}).first();await cross.click({button:'right'});await page.waitForFunction(id=>[...document.querySelectorAll('[data-mobile-request-row]')].some(el=>el.getAttribute('data-mobile-request-row')===id&&el.getAttribute('aria-pressed')==='true'),await cross.getAttribute('data-mobile-request-row'));
    assert.equal(await cross.getAttribute('aria-pressed'),'true','context/long-press selection missing');
    assert.equal(await selected.getAttribute('data-mobile-request-row'),prior,'bulk selection must not change focus');
    await shot('admin-bulk');
   }
   assert.deepEqual(errors,[]);console.log(prefix,'PASS',JSON.stringify({chosen,cmds}));
  }catch(e){try{await shot('failed');console.log(prefix,'FAIL BODY',((await page.locator('body').innerText()).slice(0,3500)));}catch{}failureCount++;console.error(prefix,e);}finally{await page.close()}
 }
 }finally{await browser.close()}
 if(failureCount)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
