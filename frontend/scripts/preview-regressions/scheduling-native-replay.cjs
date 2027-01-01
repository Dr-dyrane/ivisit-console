/**
 * Native fixture replay only. Requires the verified synthetic integrated
 * candidate already served at http://127.0.0.1:4568 (never starts a server).
 * Run: PLAYWRIGHT_MODULE=/path/to/playwright CHROMIUM_PATH=/path/to/chromium node scheduling-native-replay.cjs
 * Optional EVIDENCE_DIR, SCHEDULING_ROLES=admin,org_admin, SCHEDULING_WIDTHS=390,834,1024,1280,1536.
 * 5 widths x 2 themes x 2 authorized roles by default; two denied personas.
 */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base='http://127.0.0.1:4568',out=process.env.EVIDENCE_DIR||'scheduling-native-evidence';
const widths=(process.env.SCHEDULING_WIDTHS||'390,834,1024,1280,1536').split(',').map(Number);
const roles=(process.env.SCHEDULING_ROLES||'admin,org_admin').split(',');
const themes=['light','dark'];
const fixtureDoctor='Demo Dr. Ada',fixtureFacility='Northside Hospital';
fs.mkdirSync(out,{recursive:true});const results=[];
const wait=(page,fn,arg)=>page.waitForFunction(fn,arg,{timeout:15000});
const isVisible=async loc=>loc.first().isVisible().catch(()=>false);
const visibleCount=async loc=>loc.evaluateAll(els=>els.filter(el=>el.getBoundingClientRect().width&&el.getBoundingClientRect().height).length);
const actions=async page=>page.evaluate(()=>window.__ivisitNativeFixture.calls());
const mutationCount=(calls,command)=>calls.filter(x=>x.command===command&&x.ok).length;
const snap=async(page,id,label)=>{
 // Scope the geometry to the mounted schedule dialog, and wait for its
 // transition to settle. Other route surfaces must not count as this sheet.
 const dialog=page.getByRole('dialog',{name:'Staff schedules',exact:true});
 await dialog.waitFor({state:'visible'});
 await page.waitForFunction(()=>{
  const d=[...document.querySelectorAll('[role="dialog"]')].find(el=>el.getAttribute('aria-label')==='Staff schedules');
  if(!d)return false;
  const r=d.getBoundingClientRect();
  const prev=window.__scheduleGeometry;
  window.__scheduleGeometry={x:r.x,y:r.y,width:r.width,height:r.height};
  return prev&&['x','y','width','height'].every(k=>Math.abs(prev[k]-r[k])<0.15)&&r.width>0;
 },null,{polling:120,timeout:5000});
 const measurement=await dialog.evaluate(d=>{
  const vis=el=>el.getClientRects().length&&el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0;
  const box=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,clientWidth:el.clientWidth,scrollWidth:el.scrollWidth}};
  return {viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,theme:document.documentElement.className,dialog:box(d),
   sheet:[...d.querySelectorAll('[data-workflow-sheet-header]')].filter(vis).map(box),
   scrollports:[...d.querySelectorAll('[data-workflow-scrollport]')].filter(vis).map(box)};
 });
 await page.screenshot({path:path.join(out,id+'-'+label+'.png')});
 fs.writeFileSync(path.join(out,id+'-'+label+'-geometry.json'),JSON.stringify(measurement,null,2));
 assert(measurement.documentWidth<=measurement.viewport+1,'Horizontal document overflow');
 assert(measurement.sheet.length===1,'Expected one visible workflow header');
 assert(measurement.sheet.every(x=>x.x>=-1&&x.x+x.width<=measurement.viewport+1&&x.scrollWidth<=x.clientWidth+1),'Sheet header overflow: '+JSON.stringify(measurement.sheet));
 assert(measurement.scrollports.every(x=>x.scrollWidth<=x.clientWidth+1),'Sheet scrollport wraps outside viewport: '+JSON.stringify(measurement.scrollports));
 return measurement;
};
const openSchedule=async page=>{
 const open=page.getByRole('button',{name:'Open staff schedules',exact:true});
 if(await isVisible(open)){await open.first().click();return 'navbar';}
 // Mobile can hide desktop chrome; actual supported Staff Copilot intent is
 // the same modal receiver, not a fixture-only endpoint.
 await page.goto(base+'/doctors?copilot=schedule',{waitUntil:'domcontentloaded'});
 return 'staff-copilot-intent';
};
const ready=page=>wait(page,()=>window.__ivisitNativeFixture?.identity);
const enter=async(page,role)=>{
 await page.goto(base+'/doctors',{waitUntil:'domcontentloaded'}); await ready(page);
 const identity=await page.evaluate(()=>window.__ivisitNativeFixture.identity);
 assert.equal(identity.persona,role,'Fixture persona mismatch');
 return identity;
};
const selectOption=async(page,selector,name)=>{
 await page.locator(selector).click();await page.getByRole('option',{name}).click();
};
const openState=async page=>{
 const entry=await openSchedule(page);
 await page.getByRole('heading',{name:'Staff schedules',exact:true}).waitFor({state:'visible',timeout:15000});
 const fac=page.locator('#schedule-facility');
 await fac.waitFor({state:'visible'});
 if(!(await fac.innerText()).includes(fixtureFacility))await selectOption(page,'#schedule-facility',new RegExp(fixtureFacility));
 await page.getByText('Scheduling timezone confirmed',{exact:true}).waitFor({state:'visible'});
 assert((await page.getByText('Africa/Lagos',{exact:true}).count())>0,'Expected facility-local timezone');
 await wait(page,()=>!document.querySelector('[data-testid="schedule-skeleton"]')&&!!document.querySelector('input[aria-label="Schedule start date"]'));
 return entry;
};
const contextFor=async(browser,role,width,theme)=>{
 const context=await browser.newContext({viewport:{width,height:width===390?844:900},colorScheme:theme,hasTouch:width<1024,serviceWorkers:'block'});
 await context.addCookies([{name:'ivisit-native-fixture',value:role,url:base}]);
 await context.addInitScript(theme=>{localStorage.setItem('ivisit-theme',theme);localStorage.setItem('theme',theme)},theme);
 const external=[],blockedFonts=[];await context.route('**/*',route=>{
  const url=route.request().url();if(url.startsWith(base+'/')||url===base||url.startsWith('data:')||url.startsWith('blob:'))return route.continue();
  const parsed=new URL(url),type=route.request().resourceType();
  if(['fonts.googleapis.com','fonts.gstatic.com'].includes(parsed.hostname)&&['stylesheet','font'].includes(type))blockedFonts.push({url:parsed.origin,type});
  else external.push({url:parsed.origin,type});
  return route.abort();
 });
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 return {context,page,errors,external,blockedFonts};
};
async function positive(browser,role,width,theme){
 const id=[role,width,theme].join('-'),{context,page,errors,external,blockedFonts}=await contextFor(browser,role,width,theme);
 const r={role,width,theme,status:'FAIL',screens:{}};
 try {
  r.identity=await enter(page,role);
  assert.equal(r.identity.role,role);
  r.entry=await openState(page);
  const heading=page.getByRole('heading',{name:'Staff schedules',exact:true});
  await heading.waitFor({state:'visible'});
  assert.equal(await visibleCount(page.locator('#schedule-doctor')),0,'Overview unexpectedly shows editor');
  assert.equal(await visibleCount(page.getByRole('button',{name:'Update shift',exact:true})),0,'Overview presents save');
  r.screens.overview=await snap(page,id,'overview');
  assert.equal(r.screens.overview.theme.split(/\s+/).includes('dark'),theme==='dark','Actual theme mismatch');
  await page.getByRole('button',{name:'Add shift',exact:true}).click();
  await page.locator('#schedule-doctor').waitFor({state:'visible'});
  await selectOption(page,'#schedule-doctor',new RegExp(fixtureDoctor));
  const dateInput=page.locator('#schedule-date'),date=await dateInput.getAttribute('min');
  assert(date&&await dateInput.getAttribute('max'),'Date limits missing');
  const next=new Date(date+'T00:00:00Z');next.setUTCDate(next.getUTCDate()+2);
  const day=next.toISOString().slice(0,10);await dateInput.fill(day);
  await page.locator('#schedule-start').fill('09:15');await page.locator('#schedule-end').fill('10:45');
  r.screens.create=await snap(page,id,'create');
  const before=await actions(page);
  await page.locator('form').filter({has:page.locator('#schedule-date')}).getByRole('button',{name:'Add shift',exact:true}).click();
  const row=page.getByRole('button',{name:/Demo Dr\. Ada.*09:15.*10:45/});
  await row.waitFor({state:'visible',timeout:15000});
  assert.equal(mutationCount(await actions(page),'upsert_doctor_schedule_checked'),mutationCount(before,'upsert_doctor_schedule_checked')+1,'Create receipt missing');
  r.screens.created=await snap(page,id,'created');
  await row.click();
  await page.getByRole('heading',{name:'Edit shift',exact:true}).waitFor({state:'visible'});
  assert.equal(await page.locator('#schedule-date').inputValue(),day);
  assert.equal(await page.locator('#schedule-start').inputValue(),'09:15');
  assert.equal(await page.locator('#schedule-end').inputValue(),'10:45');
  assert.equal(await page.locator('#schedule-doctor').isDisabled(),true,'Edit can move doctor');
  await page.locator('#schedule-end').fill('11:00');
  r.screens.edit=await snap(page,id,'edit');
  await page.getByRole('button',{name:'Update shift',exact:true}).click();
  const updated=page.getByRole('button',{name:/Demo Dr\. Ada.*09:15.*11:00/});
  await updated.waitFor({state:'visible',timeout:15000});
  assert.equal(await visibleCount(row),0,'Previous shift displayed after edit');
  assert.equal(mutationCount(await actions(page),'upsert_doctor_schedule_checked'),mutationCount(before,'upsert_doctor_schedule_checked')+2,'Update receipt missing');
  await updated.click();await page.getByRole('button',{name:'Remove shift',exact:true}).click();
  const confirm=page.getByRole('alertdialog',{name:'Confirm shift deletion'});
  await confirm.waitFor({state:'visible'});
  assert.equal(await visibleCount(page.getByRole('button',{name:'Update shift',exact:true})),0,'Remove prompt still presents edit Save');
  r.screens.removeConfirm=await snap(page,id,'remove-confirm');
  await confirm.getByRole('button',{name:'Keep shift',exact:true}).click();
  await updated.waitFor({state:'visible'});
  assert.equal(mutationCount(await actions(page),'delete_doctor_schedule'),mutationCount(before,'delete_doctor_schedule'),'Cancel deleted shift');
  await updated.click();await page.getByRole('button',{name:'Remove shift',exact:true}).click();
  await confirm.getByRole('button',{name:'Remove',exact:true}).click();
  await updated.waitFor({state:'hidden',timeout:15000});
  await page.getByText('Shift removed.',{exact:true}).first().waitFor({state:'visible',timeout:15000});
  assert.equal(mutationCount(await actions(page),'delete_doctor_schedule'),mutationCount(before,'delete_doctor_schedule')+1,'Remove receipt missing');
  r.screens.removed=await snap(page,id,'removed');
  assert.equal(errors.length,0,'Uncaught browser errors: '+errors.join('; '));
  assert.equal(external.length,0,'Unexpected external network: '+external.join('; '));
  r.calls=await actions(page);r.status='PASS';
 }catch(e){r.error=e.stack||String(e);r.calls=await actions(page).catch(()=>[]);r.body=await page.locator('body').innerText().catch(()=>null);await page.screenshot({path:path.join(out,id+'-FAIL.png')}).catch(()=>{});}
 finally{r.errors=errors;r.blockedExternal=external;r.blockedFonts=blockedFonts;await context.close();}
 return r;
}
async function denied(browser,role){
 const {context,page,errors,external,blockedFonts}=await contextFor(browser,role,390,'light');
 const r={role,status:'FAIL',permission:true};
 try{
  r.identity=await enter(page,role);
  await page.goto(base+'/doctors?copilot=schedule',{waitUntil:'domcontentloaded'});await ready(page);
  await page.waitForTimeout(1000);
  assert.equal(await visibleCount(page.getByRole('button',{name:'Open staff schedules',exact:true})),0);
  assert.equal(await visibleCount(page.getByRole('heading',{name:'Staff schedules',exact:true})),0);
  assert.equal(await visibleCount(page.locator('#schedule-doctor')),0);
  r.calls=await actions(page);
  assert(!r.calls.some(x=>['upsert_doctor_schedule','upsert_doctor_schedule_checked','delete_doctor_schedule','confirm_hospital_timezone'].includes(x.command)));
  assert.equal(errors.length,0);assert.equal(external.length,0);
  await page.screenshot({path:path.join(out,role+'-denied.png')});r.status='PASS';
 }catch(e){r.error=e.stack||String(e);await page.screenshot({path:path.join(out,role+'-denied-FAIL.png')}).catch(()=>{});}
 finally{r.errors=errors;r.blockedExternal=external;r.blockedFonts=blockedFonts;await context.close();}
 return r;
}
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const role of roles)for(const width of widths)for(const theme of themes){const r=await positive(browser,role,width,theme);results.push(r);console.log(r.status,role,width,theme,r.entry||'',r.error?.split('\n')[0]||'');fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));}
  for(const role of ['dispatcher','doctor']){const r=await denied(browser,role);results.push(r);console.log(r.status,role,'permission',r.error?.split('\n')[0]||'');fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));}
 }finally{await browser.close();}
 const passed=results.filter(r=>r.status==='PASS').length;console.log('RESULT',passed+'/'+results.length);if(passed!==results.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
