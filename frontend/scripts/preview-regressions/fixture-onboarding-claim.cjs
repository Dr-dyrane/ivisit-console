// Synthetic read-only existing-facility claim branch. A selection is not a claim approval.
const {setFixtureRole,calls}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),sp=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true}),origin='http://127.0.0.1:4568';try{
 for(const width of [390,820,1536])for(const theme of ['light','dark']){
  const p=await b.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await setFixtureRole(p,origin,'onboarding_fresh');
  await p.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
  await p.goto(origin+'/onboarding');
  const heading=s=>p.getByRole('heading',{name:s,exact:true}),next=p.getByRole('button',{name:'Continue',exact:true});
  await heading('Tell us who you represent').waitFor();await p.getByRole('button',{name:'Hospital',exact:true}).click();await next.click();
  await heading('Find your organization').waitFor();await p.getByRole('button',{name:'Already listed',exact:true}).click();
  assert.equal(await next.isEnabled(),false);
  await p.locator('#organization-name').fill('Synthetic Managed Hospital');
  await p.getByRole('button',{name:'Search facilities',exact:true}).click();
  const owned=p.getByRole('button',{name:/Synthetic Managed Hospital/}),available=p.getByRole('button',{name:/Synthetic Review Hospital/});
  await owned.waitFor();assert.equal(await owned.isEnabled(),false);await p.getByText('Hospital already claimed.',{exact:true}).waitFor();assert.equal(await next.isEnabled(),false);
  await p.locator('#organization-name').fill('Synthetic');await p.getByRole('button',{name:'Search facilities',exact:true}).click();await available.waitFor();assert.equal(await owned.count(),0);assert.equal(await available.isEnabled(),true);
  await available.click();await p.getByText('Selected facility',{exact:true}).waitFor();await p.waitForFunction(()=>[...document.querySelectorAll('button')].some(e=>e.getAttribute('aria-label')==='Continue'&&!e.disabled));assert.equal(await next.isEnabled(),true);
  await p.screenshot({path:path.join(process.env.FIXTURE_OUT,width+'-'+theme+'-selected-claim.png')});
  await p.reload();await heading('Find your organization').waitFor();await p.getByText('Selected facility',{exact:true}).waitFor();await p.waitForFunction(()=>[...document.querySelectorAll('button')].some(e=>e.getAttribute('aria-label')==='Continue'&&!e.disabled));assert.equal(await next.isEnabled(),true);
  await next.click();await heading('How can we reach your organization?').waitFor();await p.locator('#organization-email').fill('claim@example.invalid');await next.click();
  await heading('Where is your organization?').waitFor();await p.locator('#organization-address').fill('42 Fixture Avenue');await p.locator('#organization-city').fill('Lagos');await p.locator('#organization-state').fill('Lagos');await next.click();
  await heading('Confirm the legal name').waitFor();assert.equal(await next.isEnabled(),false);await p.locator('#organization-legal-name').fill('Synthetic Review Hospital Limited');await next.click();
  await heading('Review your registration').waitFor();await p.getByText(/Synthetic Review Hospital Limited/).waitFor();await p.getByRole('button',{name:/Contact.*claim@example.invalid/}).click();await heading('How can we reach your organization?').waitFor();await p.locator('#organization-email').fill('updated@example.invalid');await p.getByRole('button',{name:'Done',exact:true}).click();await heading('Review your registration').waitFor();await p.getByText('updated@example.invalid',{exact:true}).waitFor();await p.screenshot({path:path.join(process.env.FIXTURE_OUT,width+'-'+theme+'-claim-review.png')});
  await next.click();await heading('Show your connection to this facility').waitFor();
  await next.click();await heading('Add verification documents').waitFor();
  await p.getByText('Evidence that you are authorized to claim this facility.',{exact:true}).waitFor();
  assert.equal(await next.isEnabled(),false);
  assert.ok(!(await calls(p)).some(c=>c.command==='provision_console_organization'));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  console.log(width,theme,'claim fixture PASS; managed listing denied; selected claim resumes; legal name and evidence still required; no submission');
  await p.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
