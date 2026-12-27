// Existing scoped Staff directory write path, exercised only on the isolated
// synthetic transport. No hosted account, patient, invitation or retirement.
const {setFixtureRole}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),sp=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),path=require('node:path');
const origin='http://127.0.0.1:4568';
(async()=>{const b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});try{
 for(const [width,role,theme] of [[390,'org_admin','light'],[820,'admin','dark'],[1536,'org_admin','dark'],[1536,'admin','light']]){
  const p=await b.newPage({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await setFixtureRole(p,origin,role);await p.addInitScript(t=>{window.__ivisitFixtureStaffPaging=true;localStorage.setItem('theme',t)},theme);
  try{
   await p.goto(origin+'/doctors');await p.waitForFunction(()=>!!window.__ivisitNativeFixture?.readStaff);
   const read=()=>p.evaluate(()=>window.__ivisitNativeFixture.readStaff());const before=await read();
   const selector=width<1280?'data-mobile-doctor-row':'data-staff-row';
   await p.locator('['+selector+']:visible').first().waitFor();
   await p.getByRole('button',{name:'Add staff',exact:true}).first().click();
   await p.waitForFunction(()=>document.activeElement?.id==='doctor-full-name');
   await p.locator('#doctor-full-name').fill('Synthetic Review Clinician');
   await p.locator('#doctor-specialty').click();await p.getByRole('option',{name:'General Practice',exact:true}).click();
   await p.locator('#doctor-email').fill('review-clinician@example.invalid');
   await p.locator('#doctor-facility').click();
   const pick=p.getByRole('option').filter({hasText:'Benevolent Hospital'}).first();await pick.waitFor();await pick.click();
   assert.equal(await p.locator('#doctor-phone:visible').count(),0);
   await p.screenshot({path:path.join(process.env.FIXTURE_OUT,width+'-'+role+'-staff-create-first.png')});
   await p.getByRole('button',{name:'Continue',exact:true}).click();await p.locator('#doctor-phone').waitFor();
   assert.equal(await p.locator('#doctor-full-name:visible').count(),0);
   await p.waitForFunction(()=>document.activeElement?.id==='doctor-phone');
   await p.locator('#doctor-phone').fill('+15555550123');
   await p.getByRole('button',{name:'Continue',exact:true}).click();await p.getByRole('region',{name:'Review new staff'}).waitFor();
   assert.equal((await read()).length,before.length,'no write before review');
   await p.screenshot({path:path.join(process.env.FIXTURE_OUT,width+'-'+role+'-staff-create-review.png')});
   await p.locator('form[data-staff-workflow-stage=create-3]').getByRole('button',{name:'Add staff',exact:true}).click();
   await p.waitForFunction(async()=> (await window.__ivisitNativeFixture.readStaff()).some(r=>r.name==='Synthetic Review Clinician'));
   const created=(await read()).find(r=>r.name==='Synthetic Review Clinician');assert.equal((await read()).length,before.length+1);assert.equal(created.profile_id,null);assert.equal(created.specialization,'General Practice');assert.equal(created.email,'review-clinician@example.invalid');
   await p.locator('#doctor-full-name').waitFor({state:'hidden'});
   const search=p.getByPlaceholder('Search staff...').first();await search.fill('Synthetic Review Clinician');await search.press('Enter');
   const row=p.locator('['+selector+'="'+created.id+'"]:visible');await row.waitFor();await row.click();
   await p.getByText('Staff details',{exact:true}).first().waitFor();assert.equal(await p.getByRole('button',{name:'Save changes',exact:true}).count(),0);
   await p.getByRole('button',{name:'View details',exact:true}).click();await p.getByRole('button',{name:/Specialty/i}).first().click();await p.getByRole('option',{name:'Emergency Medicine',exact:true}).waitFor();
   await p.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Search specialties');
   await p.screenshot({path:path.join(process.env.FIXTURE_OUT,width+'-'+role+'-staff-specialty-picker.png')});
   await p.getByRole('option',{name:'Emergency Medicine',exact:true}).click();
   await p.getByRole('button',{name:'Save changes',exact:true}).click();
   await p.waitForFunction(async id=>(await window.__ivisitNativeFixture.readStaff()).some(r=>r.id===id&&r.specialization==='Emergency Medicine'),created.id);
   await p.getByRole('button',{name:/Specialty.*Emergency Medicine/i}).first().waitFor();
   assert.equal(await p.getByRole('button',{name:'Save changes',exact:true}).count(),0);
   await p.screenshot({path:path.join(process.env.FIXTURE_OUT,width+'-'+role+'-staff-summary.png')});
   await p.getByRole('button',{name:/Full name/i}).first().click();await p.waitForFunction(()=>document.activeElement?.id==='doctor-full-name');
   await p.getByRole('button',{name:'Back to previous step',exact:true}).click();
   await p.getByRole('button',{name:'Contact and identity',exact:true}).click();await p.getByText('Staff ID',{exact:true}).waitFor();assert.equal(await p.getByText('+15555550123',{exact:true}).count(),1);
   const saved=(await read()).find(r=>r.id===created.id);assert.equal(saved.email,created.email);assert.equal(saved.hospital_id,created.hospital_id);assert.equal(saved.status,created.status);assert.equal(saved.name,created.name);
   assert.equal(errors.length,0,errors.join('\n'));await p.screenshot({path:path.join(process.env.FIXTURE_OUT,width+'-'+role+'-staff-write.png')});
   console.log(width,role,'staff create edit same-record receipt PASS');
  }finally{await p.close()}
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
