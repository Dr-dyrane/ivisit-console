// Fresh signed-in pending patient; deliberately stop before provisioning or storage submission.
const {setFixtureRole,calls}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),sp=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const browser=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true}),origin='http://127.0.0.1:4568';try{
 for(const [width,height,theme] of [[390,844,'dark'],[1536,900,'light']]){
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await setFixtureRole(p,origin,'onboarding_fresh');
  await p.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t);},theme);
  await p.goto(origin+'/onboarding');
  const heading=s=>p.getByRole('heading',{name:s,exact:true}),next=p.getByRole('button',{name:'Continue',exact:true});
  await heading('Tell us who you represent').waitFor();
  assert.equal(await next.isEnabled(),false);
  await p.getByRole('button',{name:'Hospital',exact:true}).click();
  await p.getByRole('button',{name:'Register new',exact:true}).click();
  await p.locator('#organization-name').fill('Synthetic Review Hospital');
  await next.click();
  await heading('Add the review essentials').waitFor();
  assert.equal(await next.isEnabled(),false);
  await p.locator('#organization-email').fill('review@example.invalid');
  await p.locator('#organization-address').fill('12 Synthetic Street');
  await p.locator('#organization-city').fill('Lagos');
  await p.locator('#organization-state').fill('Lagos');
  await next.click();await heading('Review your registration').waitFor();
  await p.getByText('Synthetic Review Hospital - hospital',{exact:true}).waitFor();
  await p.getByRole('button',{name:'Back',exact:true}).click();
  await heading('Add the review essentials').waitFor();
  assert.equal(await p.locator('#organization-address').inputValue(),'12 Synthetic Street');
  await next.click();await heading('Review your registration').waitFor();
  const submit=p.getByRole('button',{name:'Submit registration',exact:true});
  assert.equal(await submit.isEnabled(),false);
  await p.getByRole('checkbox').check();
  assert.equal(await submit.isEnabled(),false,'terms alone cannot replace private evidence');
  await p.locator('input[type=file]').setInputFiles({name:'synthetic-review.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n% local review only\n%%EOF')});
  await p.getByText('synthetic-review.pdf',{exact:true}).waitFor();
  await p.waitForFunction(()=>[...document.querySelectorAll('button')].some(e=>e.textContent.includes('Submit registration')&&!e.disabled));
  await p.screenshot({path:path.join(process.env.FIXTURE_OUT,width+'-'+theme+'-review-before-submit.png')});
  assert.notEqual(await p.evaluate(()=>location.pathname),'/onboarding-success');
  assert.ok(!(await calls(p)).some(c=>c.command==='provision_console_organization'),'no provisioning call');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await p.getByRole('button',{name:'Remove synthetic-review.pdf'}).click();
  assert.equal(await submit.isEnabled(),false);
  console.log(width,theme,'signed-in pending patient; organization -> essentials -> review; state retained; local document validation; no submission');
  await p.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
