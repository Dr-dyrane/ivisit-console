const {setFixtureRole}=require('./native-fixture.cjs'),runtime=require('./browser-runtime.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin='http://127.0.0.1:4568',out=process.env.FIXTURE_OUT;fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
try{for(const [width,height,theme] of [[390,844,'dark'],[1536,960,'light']])for(const [role,domain] of [['admin','organizations'],['admin','hospitals'],['org_admin','hospitals']]){
 const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  await p.context().route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await p.addInitScript(t=>localStorage.setItem('theme',t),theme);
  await setFixtureRole(p,origin,role);await p.context().addCookies([{name:'ivisit-native-evidence',value:'1',url:origin}]);
  await p.goto(origin+'/'+domain+'?fixtureEvidence=1');
  await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
  const selector=domain==='organizations'?'[data-mobile-organization-row],[data-tablet-record-row],[data-organization-row]':'[data-mobile-hospital-row],[data-hospital-row]';
  const row=p.locator(selector).filter({visible:true,hasText:domain==='organizations'?'Northside Health':'Northside Hospital'}).first();
  await row.waitFor({timeout:20000});const btn=row.getByRole('button',{name:/^View |^Open /}).first();
  if(await btn.count()&&await btn.isVisible())await btn.click();else await row.click();
  await p.getByRole('button',{name:domain==='organizations'?/^Verification/:/^Record and verification/}).filter({visible:true}).last().click();
  const section=p.getByRole('region',{name:'Verification documents'}).filter({visible:true}).last();
  await section.getByText('Facility registration.pdf',{exact:true}).waitFor();
  await section.getByText('Operating licence.pdf',{exact:true}).waitFor();
  assert.equal(await section.getByText('Organization registration.pdf',{exact:true}).count(),domain==='organizations'?1:0);
  assert.equal(await section.getByRole('button',{name:/Operating licence/}).count(),role==='admin'?1:0);
  await p.screenshot({path:path.join(out,domain+'-'+role+'-'+width+'-'+theme+'.png')});
  const resp=await p.request.get(origin+'/__demo/evidence/facility-registration.pdf');assert.equal(resp.status(),200);assert.match((await resp.body()).toString('ascii'),/^%PDF/);
  const popupPromise=p.waitForEvent('popup');await section.getByRole('button',{name:/Facility registration/}).click();const popup=await popupPromise;
  await popup.waitForURL(/\/__demo\/evidence\/facility-registration\.pdf/,{timeout:15000});await popup.close();
  if(role==='org_admin')assert.equal((await p.request.get(origin+'/__demo/evidence/operating-licence.pdf')).status(),403);
  console.log('PASS',domain,role,width,theme,'populated, correct scope, PDF opened');
 }finally{await p.close();}
}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
