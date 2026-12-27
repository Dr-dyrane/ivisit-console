// Contextual identity: synthetic-only record opening. No change to backend authority.
const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin='http://127.0.0.1:4568',serve=process.env.REFERENCE_CANDIDATE_ORIGIN||origin,out=process.env.FIXTURE_OUT;
assert.match(serve,/^http:\/\/127\.0\.0\.1:\d+$/);assert.ok(out);fs.mkdirSync(out,{recursive:true});
const routes={
 doctors:'[data-mobile-doctor-row],[data-staff-row]',
 visits:'[data-mobile-visit-row],[data-visit-row],[data-tablet-record-row]',
 verification:'[data-mobile-approval-row],[data-approval-row]',
 emergencies:'[data-mobile-request-row],[data-request-row]'
};
(async()=>{const b=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});let failures=0,total=0;
try{for(const width of [390,820,1024,1280,1536])for(const theme of ['light','dark'])for(const [route,selector] of Object.entries(routes)){
 const key=width+'-'+theme+'-'+route,c=await b.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage(),errors=[];
 p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
 await c.addCookies([{name:'ivisit-native-fixture',value:'admin',url:origin}]);await c.addInitScript(t=>{window.__ivisitFixtureScheduledVisits=true;localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
 await c.route('**/*',async r=>{const u=r.request().url();if(new URL(u).origin!==origin)return r.abort();try{if(serve===origin)return await r.continue();return await r.fulfill({response:await r.fetch({url:u.replace(origin,serve),maxRedirects:0})})}catch(e){if(!/closed|disposed/i.test(e.message))throw e;}});
 total++;
 try{
  await p.goto(origin+'/'+route);await p.waitForFunction(()=>window.__ivisitNativeFixture?.identity?.persona==='admin');
  if(route==='visits')await p.getByRole('button',{name:'Show scheduled visits',exact:true}).or(p.getByRole('button',{name:'Appointments',exact:true})).first().click();
  const row=p.locator(selector.split(',').map(s=>s+':visible').join(',')).first();await row.waitFor();
  if(route==='doctors'){
   const avatar=row.locator('[data-profile-orb]');await avatar.waitFor();
   assert.ok(await avatar.locator('img,[class*="header-account-orb-initial"]').count(),'Staff directory must identify the person, not substitute a specialty symbol');
   if(await row.getAttribute('data-mobile-doctor-row')!==null){assert.equal(await row.locator('[data-orb-status]').count(),1,'Compact Staff status marker remains independent');assert.equal(await row.locator('.identity-orb > svg.lucide-stethoscope').count(),0);}
  }
  await row.click();await p.waitForTimeout(300);
  const hero=p.locator('[data-profile-identity]:visible').last();await hero.waitFor();
  assert.ok((await hero.locator('h3').innerText()).trim());const orb=hero.locator('[data-profile-orb]');await orb.waitFor();
  assert.ok(await orb.locator('img,[class*="header-account-orb-initial"]').count());
  if(route==='doctors')assert.equal(await hero.locator('svg.lucide-stethoscope').count(),0);
  if(route==='visits'&&width>=820)assert.equal(await p.locator('[data-modal-shell]:visible').count(),0,'Embedded record should not open a second sheet');
  assert.equal(errors.length,0,errors.join('\n'));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  await p.screenshot({path:path.join(out,key+'.png')});console.log('PERSON CONTEXT PASS',key);
 }catch(e){failures++;console.error('PERSON CONTEXT FAIL',key,e.message,errors);await p.screenshot({path:path.join(out,key+'-failure.png')}).catch(()=>{})}finally{await c.close()}
}
}finally{await b.close()}console.log('PERSON CONTEXT RESULT',total-failures,failures);if(failures)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1});
