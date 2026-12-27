const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const sp=require('./browser-runtime.cjs'),{setFixtureRole,calls}=require('./native-fixture.cjs');
(async()=>{const browser=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true}), origin='http://127.0.0.1:4568';
try {
 const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await setFixtureRole(p,origin,'onboarding_fresh');
 await p.addInitScript(()=>{if(location.pathname==='/onboarding-success')history.replaceState({usr:{result:{success:true,provisioningVerified:true,authUserId:'other-account',organization:{id:'foreign-org',name:'Foreign Private Organization',walletState:'ready'}}},key:'fixture',idx:0},'')});
 await p.goto(origin+'/onboarding-success');
 await p.getByRole('heading',{name:'Registration status unavailable'}).waitFor();
 assert.equal(await p.getByText('Foreign Private Organization',{exact:false}).count(),0);
 assert.ok(!(await calls(p)).some(c=>c.command==='provision_console_organization'));
 console.log('foreign receipt rejected; no replayed writes');
 await p.goto(origin+'/onboarding');
 await p.getByRole('heading',{name:'Tell us who you represent'}).waitFor();
 await p.evaluate(()=>{const key='ivisit_onboarding_data_v2',current=JSON.parse(sessionStorage.getItem(key));sessionStorage.setItem(key,JSON.stringify({...current,step:3,card:999,data:{...current.data,organizationType:'hospital',organizationName:null,termsAccepted:true,documents:[{}]}}));sessionStorage.setItem('ivisit_onboarding_step_v2','3');});
 await p.reload(); await p.getByRole('heading',{name:'Find your organization'}).waitFor();
 assert.equal(await p.getByRole('button',{name:'Continue'}).isEnabled(),false);
 console.log('malformed high cursor rewinds; consent/documents discarded');
 await p.close();
 for(const role of ['admin','driver','doctor','org_admin']){
   const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
   await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
   await setFixtureRole(p,origin,role);await p.goto(origin+'/onboarding');
   await p.waitForFunction(()=>location.pathname!=='/onboarding'||document.body.innerText.includes('Registration unavailable'));
   assert.equal(await p.getByRole('heading',{name:'Tell us who you represent'}).count(),0);
   assert.ok(!(await calls(p)).some(c=>c.command==='provision_console_organization'));
   console.log(role+' denied fresh registration path');await p.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
