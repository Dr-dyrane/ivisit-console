const {setFixtureRole}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),sp=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin=process.env.LOCAL_ROUTE_ORIGIN?'http://127.0.0.1:4568':(process.env.FIXTURE_ORIGIN||'http://127.0.0.1:4568');
const serverOrigin=process.env.LOCAL_ROUTE_ORIGIN||origin;
async function serveLocal(route) {const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();if(serverOrigin===origin)return route.continue();const headers={...route.request().headers()};delete headers.host;if(headers.origin)headers.origin=serverOrigin;const response=await route.fetch({url:serverOrigin+u.pathname+u.search,headers});return route.fulfill({response});}
const output=process.env.FIXTURE_OUT||path.join(__dirname,'v206-small-desktop');
const rowSel='[data-request-row]';
async function snapshot(p,name){
  const m=await p.evaluate(()=>{
    const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,client:e.clientHeight,scroll:e.scrollHeight,top:e.scrollTop,sw:e.scrollWidth,cw:e.clientWidth}};
    const list=document.querySelector('[aria-label="Requests list"],[aria-label="Hospitals list"]'),rail=document.querySelector('[data-console-surface="rail"]');
    return {viewport:{w:innerWidth,h:innerHeight,doc:document.documentElement.scrollWidth},stage:rect(document.querySelector('[data-workspace-stage-content]')),list:rect(list),rail:rail?rect(rail):null,rows:[...document.querySelectorAll('[data-request-row],[data-hospital-row]')].map(e=>({...rect(e),text:e.innerText})),scrollports:[...document.querySelectorAll('[data-detail-rail-body],[data-workflow-scrollport]')].map(rect),rowFades:[...document.querySelectorAll('[data-request-row] .fading-text')].map(e=>({ws:getComputedStyle(e).whiteSpace,wo:e.clientWidth,sw:e.scrollWidth,masked:e.hasAttribute('data-text-overflow')})),markers:[...document.querySelectorAll('[data-request-row] [data-orb-status]')].map(e=>e.getAttribute('data-orb-status')),pay:[...document.querySelectorAll('[data-request-payment]')].map(e=>({method:e.getAttribute('data-request-payment'),w:rect(e).w,h:rect(e).h})),title:document.querySelector('[data-signal-panel] h1')?.textContent,eyebrow:document.querySelector('[data-actionable-signal]')?.textContent,headers:[...document.querySelectorAll('[data-workflow-sheet-header]')].filter(e=>rect(e).h>0).map(e=>e.innerText)};
  });
  await p.screenshot({path:path.join(output,name+'.png')});
  fs.writeFileSync(path.join(output,name+'.json'),JSON.stringify(m,null,2));
  console.log(name,JSON.stringify({viewport:m.viewport,list:m.list,rail:m.rail,rows:m.rows.map(x=>[x.w,x.h]),scrollports:m.scrollports,title:m.title,headers:m.headers}));
  assert.equal(m.viewport.doc,m.viewport.w, 'global horizontal overflow');
  return m;
}
(async()=>{fs.mkdirSync(output,{recursive:true});const b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});
try{for(const [w,h] of [[1280,720],[1440,900]].filter(([w])=>!process.env.FIXTURE_WIDTH||w===Number(process.env.FIXTURE_WIDTH)))for(const theme of ['dark','light'].filter(t=>!process.env.FIXTURE_THEME||t===process.env.FIXTURE_THEME)){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,reducedMotion:'reduce'});
 try{
  await p.route('**/*',serveLocal);
  await setFixtureRole(p,serverOrigin,'org_admin');
  await p.addInitScript(t=>localStorage.setItem('theme',t),theme);
  await p.goto(origin+'/hospitals');
  await p.locator('[data-hospital-row]').first().waitFor({timeout:25000});
  await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
  await p.locator('[data-workspace-stage="hospitals"] [data-kpi-chip]').first().waitFor({timeout:20000});
  // The shared shell opens asynchronously after first data; wait for the actual settled desktop pane before capturing the donor.
  await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(1800);const hospital=await snapshot(p,w+'-'+theme+'-hospital');
  const camera=p.getByRole('button',{name:'Change hospital photo'});
  await camera.waitFor({timeout:7000});
  const cameraGeometry=await camera.evaluate(e=>{const c=e.getBoundingClientRect(),r=e.closest('[data-detail-rail-body]').getBoundingClientRect();return {gap:r.right-c.right,w:c.width,h:c.height,hit:document.elementFromPoint(c.x+c.width/2,c.y+c.height/2)===e||e.contains(document.elementFromPoint(c.x+c.width/2,c.y+c.height/2))}});
  console.log('camera',w,theme,JSON.stringify(cameraGeometry));
  assert.ok(cameraGeometry.gap>=16 && cameraGeometry.w>=44 && cameraGeometry.hit,'camera clipping');
  await p.getByRole('button',{name:'Filters',exact:true}).click();
  const hospitalFilter=p.locator('[data-modal-shell]').filter({has:p.locator('[data-phone-filter-sheet]')});
  await hospitalFilter.waitFor();
  const hospitalFilterMaterial=await hospitalFilter.evaluate(e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).backdropFilter,getComputedStyle(e).backgroundImage]);
  console.log('hospital filter material',w,theme,JSON.stringify(hospitalFilterMaterial));
  assert.ok(hospitalFilterMaterial[1].includes('blur(4px)'));
  await p.screenshot({path:path.join(output,w+'-'+theme+'-hospital-filter.png')});
  await hospitalFilter.getByRole('button',{name:'Close sheet'}).click();
  await p.getByRole('button',{name:'Hospital stats',exact:true}).click();
  const hospitalStats=p.locator('[data-modal-shell]').filter({has:p.locator('[data-hospital-statistics]')});await hospitalStats.waitFor();
  assert.deepEqual(await hospitalStats.evaluate(e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).backdropFilter,getComputedStyle(e).backgroundImage]),hospitalFilterMaterial);
  await p.screenshot({path:path.join(output,w+'-'+theme+'-hospital-stats.png')});
  await hospitalStats.getByRole('button',{name:'Close sheet'}).click();
  await p.getByRole('link',{name:'Requests',exact:true}).click();
  await p.waitForURL('**/emergencies');await p.locator(rowSel).first().waitFor({timeout:25000});
  await p.getByRole('button',{name:/\bAll\b/}).first().click();
  await p.locator(rowSel).locator('xpath=self::*[contains(@aria-label, \"Ready to accept\")]').first().waitFor({timeout:20000});
  await p.waitForTimeout(1800);
  const directory=await snapshot(p,w+'-'+theme+'-requests');
  const create=p.getByRole('button',{name:'Create new request',exact:true});
  await create.click();
  const createDialog=p.getByRole('dialog').last();await createDialog.waitFor();
  await createDialog.locator('[data-workflow-sheet-header]').filter({hasText:'Patient'}).waitFor();
  await createDialog.getByText('Step 1 of 4',{exact:true}).waitFor();
  await createDialog.getByText('Select patient',{exact:true}).waitFor();
  assert.ok(await createDialog.getByRole('button',{name:'Continue',exact:true}).count(),'desktop did not use guided request workflow');
  await p.screenshot({path:path.join(output,w+'-'+theme+'-new-request.png')});
  await createDialog.getByRole('button',{name:'Close sheet'}).click();
  await p.getByRole('button',{name:'Filters',exact:true}).click();
  const requestFilter=p.locator('[data-modal-shell]').filter({has:p.locator('[data-phone-filter-sheet]')});await requestFilter.waitFor();
  assert.deepEqual(await requestFilter.evaluate(e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).backdropFilter,getComputedStyle(e).backgroundImage]),hospitalFilterMaterial);
  await p.screenshot({path:path.join(output,w+'-'+theme+'-request-filter.png')});
  await requestFilter.getByRole('button',{name:'Close sheet'}).click();
  await p.getByRole('button',{name:'Request statistics',exact:true}).click();
  const requestStats=p.locator('[data-modal-shell]').filter({has:p.locator('[data-request-statistics]')});await requestStats.waitFor();
  assert.deepEqual(await requestStats.evaluate(e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).backdropFilter,getComputedStyle(e).backgroundImage]),hospitalFilterMaterial);
  await p.screenshot({path:path.join(output,w+'-'+theme+'-request-stats.png')});
  await requestStats.getByRole('button',{name:'Close sheet'}).click();
  assert.equal(directory.stage.w,hospital.stage.w);if(process.env.EXPECT_RAIL_PARITY==='1')assert.equal(directory.rail.w,hospital.rail.w,'rail width differs');else if(directory.rail.w!==hospital.rail.w)console.warn('Known rail mismatch',w,theme,hospital.rail.w,directory.rail.w);
  assert.ok(directory.rowFades.every(x=>x.ws==='nowrap'));assert.equal(directory.markers.length,directory.rows.length);
  assert.ok(directory.pay.every(x=>x.h===32&&x.w===32),'approved compact payment glyph size');
  assert.equal(await p.locator(rowSel).filter({hasText:'Other Scope Patient'}).count(),0,'scope leak');
  const bed=p.locator(rowSel).locator('xpath=self::*[contains(@aria-label, \"Ready to accept\")]').first();
  await bed.click();await p.getByRole('button',{name:'Accept bed',exact:true}).waitFor({timeout:10000});
  const summary=await snapshot(p,w+'-'+theme+'-bed-summary');
  assert.equal(summary.headers.length,1,'duplicate header');assert.equal(summary.scrollports.length,1,'nested scroll');
  const rail=p.locator('[data-workflow-scrollport]').first(),directoryScroll=p.getByRole('region',{name:'Requests list'});
  const saved=await directoryScroll.evaluate(n=>n.scrollTop);
  if(summary.scrollports[0].scroll>summary.scrollports[0].client+1){
    await rail.evaluate(n=>n.scrollTop=n.scrollHeight);
    await p.waitForTimeout(160);
    const scrolled=await snapshot(p,w+'-'+theme+'-summary-scrolled');
    assert.ok(scrolled.scrollports[0].top>0,'summary scroll failed');
    assert.equal(await directoryScroll.evaluate(n=>n.scrollTop),saved,'right pane moved list');
  }
  const details=p.getByRole('button',{name:'Details',exact:true}).last();
  await details.click();await p.getByRole('button',{name:'Back to previous step',exact:true}).waitFor();
  const focused=await snapshot(p,w+'-'+theme+'-bed-details');
  assert.equal(focused.headers.length,1);
  await rail.evaluate(n=>n.scrollTop=n.scrollHeight);
  await p.waitForTimeout(180);
  const scrolled=await snapshot(p,w+'-'+theme+'-rail-scrolled');
  assert.equal(await directoryScroll.evaluate(n=>n.scrollTop),saved,'right pane moved list');
  if(focused.scrollports[0].scroll>focused.scrollports[0].client+1)assert.ok(scrolled.scrollports[0].top>0,'overflowing details did not scroll');
  await p.getByRole('button',{name:'Back to previous step',exact:true}).click();
  await p.waitForTimeout(180);
  assert.equal(await p.evaluate(()=>document.activeElement?.textContent?.trim()),'Details');
  await p.getByRole('button',{name:'Close request details',exact:true}).click();
  await p.waitForTimeout(160);
  const closed=await snapshot(p,w+'-'+theme+'-collapsed');
  assert.ok(closed.list.w>summary.list.w,'closing did not expand list');
  assert.ok(await p.evaluate(()=>document.activeElement.hasAttribute('data-request-row')),'focus not returned to row');
  await bed.click();await p.getByRole('button',{name:'Accept bed',exact:true}).waitFor();
  const cash=p.locator(rowSel).filter({has:p.locator('[data-request-payment="cash"]')}).first();
  await cash.click();await p.waitForTimeout(200);
  await snapshot(p,w+'-'+theme+'-cash-summary');
  await p.getByRole('link',{name:'Hospitals',exact:true}).click();await p.waitForURL('**/hospitals');await p.locator('[data-hospital-row]').first().waitFor();
  await p.locator('[data-workspace-stage-content]').waitFor();await p.getByRole('region',{name:'Hospitals list'}).waitFor();await p.waitForTimeout(260);await snapshot(p,w+'-'+theme+'-hospital-return');
  if(process.env.EXPECT_RAIL_PARITY==='1' && w===1280 && theme==='dark'){
    await p.route(u=>u.pathname.includes('/rest/v1/emergency_requests') && (u.search.includes('REQ-LOCAL2') || u.search.includes('00000000-1111-4000-8000-000000000007')),async r=>{await new Promise(resolve=>setTimeout(resolve,350));await serveLocal(r);});
    await p.addInitScript(()=>{window.badDeepLink=[];new MutationObserver(()=>{const selected=document.querySelector('[data-request-row][data-state="selected"]');const workflow=document.querySelector('[data-desktop-request-workflow]');if(workflow&&workflow.getAttribute('data-request-record')!=='00000000-1111-4000-8000-000000000007')window.badDeepLink.push(workflow.getAttribute('data-request-record')||'missing record');}).observe(document,{childList:true,subtree:true,attributes:true});});
    await p.goto(origin+'/emergencies?id=REQ-LOCAL2');
    await p.getByRole('button',{name:'Accept bed',exact:true}).waitFor({timeout:25000});
    const bad=await p.evaluate(()=>window.badDeepLink);console.log('deep link observations',JSON.stringify(bad));
    assert.equal(bad.length,0,JSON.stringify(bad));
    assert.equal(await p.locator('[data-desktop-request-workflow]').getAttribute('data-request-record'),'00000000-1111-4000-8000-000000000007');
    await snapshot(p,w+'-'+theme+'-scoped-deeplink');
  }
 } catch(e){ console.error(w,theme,e);await p.screenshot({path:path.join(output,w+'-'+theme+'-failure.png')});throw e; } finally {await p.close();}
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
