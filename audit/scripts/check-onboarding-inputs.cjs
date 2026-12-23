// Offline-only, production-bundle browser regression. Build with fixture environment values documented below.
const {chromium}=require(process.env.IVISIT_PLAYWRIGHT_MODULE || '@playwright/test');
const assert=require('node:assert/strict');
const fs=require('node:fs'); const path=require('node:path');
// No actual HTTP server or live service is used. All requests are intercepted.
const base='http://127.0.0.1:3189';
const build=path.resolve(__dirname,'../../frontend/build');
const index=fs.readFileSync(path.join(build,'index.html'),'utf8');
const js=fs.readdirSync(path.join(build,'static/js')).filter(f=>f.startsWith('main.')&&f.endsWith('.js'));
if(!js.some(f=>fs.readFileSync(path.join(build,'static/js',f),'utf8').includes('fixture-anon-key'))) {
 throw new Error('Refusing to run: rebuild with REACT_APP_SUPABASE_URL=http://127.0.0.1:54321 and REACT_APP_SUPABASE_ANON_KEY=fixture-anon-key');
}
const user={id:'11111111-1111-4111-8111-111111111111',aud:'authenticated',role:'authenticated',email:'onboarding-fixture@example.invalid',email_confirmed_at:'2026-12-23T12:00:00Z',created_at:'2026-12-23T12:00:00Z',app_metadata:{provider:'email',providers:['email']},user_metadata:{full_name:'Test Organizer'},identities:[],factors:[]};
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const access_token=enc({alg:'HS256',typ:'JWT'})+'.'+enc({sub:user.id,aud:'authenticated',aal:'aal1',amr:[{method:'password',timestamp:Math.floor(Date.now()/1000)}],exp:Math.floor(Date.now()/1000)+86400,iat:Math.floor(Date.now()/1000),role:'authenticated'})+'.fixture';
const session={access_token,token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,refresh_token:'fixture-refresh',user};
const counters={signup:0,login:0,identity:0,search:[],other:[],writes:[],recover:0};
(async()=>{
const browser=await chromium.launch({...(process.env.IVISIT_BROWSER_EXECUTABLE?{executablePath:process.env.IVISIT_BROWSER_EXECUTABLE}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const context=await browser.newContext({serviceWorkers:'block',viewport:{width:Number(process.env.IVISIT_VIEWPORT_WIDTH||390),height:Number(process.env.IVISIT_VIEWPORT_HEIGHT||844)}});
const errors=[];const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error' && !/Failed to load resource/.test(m.text())) console.log('console:',m.text().slice(0,300))});
const profile={id:user.id,user_id:user.id,email:user.email,full_name:'Test Organizer',role:'viewer',onboarding_status:'pending',organization_id:null,hospital_id:null,status:'active'};
const projection={profile,organizationScope:{state:'pending_onboarding',organizationId:null,facilityIds:[],primaryFacilityId:null}};
let searchMode='empty';
await context.route('**/*',async route=>{
 const req=route.request(),url=new URL(req.url());if(url.origin===base){
 let file=path.join(build,url.pathname);
 if(!fs.existsSync(file)||fs.statSync(file).isDirectory()){if(/\.[a-zA-Z0-9]+$/.test(url.pathname))return route.fulfill({status:404,body:''});file=path.join(build,'index.html');}
 const ext=path.extname(file);
 const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
 return route.fulfill({path:file,contentType:types[ext]||'application/octet-stream'});
 }
 if(url.port!=='54321')return route.abort();
 const respond=(data,status=200)=>route.fulfill({status,contentType:'application/json',headers:{'Access-Control-Allow-Origin':base,'Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info,x-supabase-api-version,prefer','Access-Control-Allow-Methods':'GET, POST, OPTIONS, PUT, DELETE'},body:JSON.stringify(data)});
 if(req.method()==='OPTIONS')return respond({});
 let p=url.pathname;
 if(p==='/auth/v1/signup'){counters.signup++;return respond(session)}
 if(p==='/auth/v1/token'){counters.login++;return respond(session);}
 if(p==='/auth/v1/logout')return respond({});
 if(p==='/auth/v1/recover'){counters.recover++;return respond({});}
 if(p==='/auth/v1/user')return respond(user);
 if(p==='/rest/v1/rpc/get_console_identity_projection'){counters.identity++;return respond(projection)}
 if(p==='/functions/v1/search-onboarding-facilities'){
  const q=req.postDataJSON().query;counters.search.push(q);
  await new Promise(r=>setTimeout(r,550));
  if(searchMode==='error')return respond({error:'Directory unavailable fixture'},503);
  if(searchMode==='match')return respond({data:[{id:'fixture-facility',name:'Fixture Hospital',address:'1 Test Street, Lagos',provider_type:'hospital',claimable:true,ownership_state:'unowned'}]});
  return respond({data:[]})
 }
 counters.other.push(p);if(req.method()!=='GET'){counters.writes.push(p);return respond({error:'Fixture prevented outside scope'},403)}
 return respond([]);
});
try{
 await page.goto(base+'/onboarding',{waitUntil:'domcontentloaded',timeout:120000});
 await page.getByPlaceholder('Full name').waitFor({timeout:120000});
 for(const [field,value] of [['Full name','Test Organizer'],['Work email',user.email],['Password, 8 characters minimum','FixtureOnly123!']]){
  const l=page.getByPlaceholder(field);await l.click();
  await l.evaluate(e=>{e.dataset.fixtureId='original';window.fixtureEvents=[];for(const t of ['focusin','focusout','input'])document.addEventListener(t,event=>{window.fixtureEvents.push([t,event.target.placeholder,event.target.value?.length,document.activeElement?.placeholder])},true)});
  let acc='';for(const c of value){acc+=c;await page.keyboard.type(c);await page.waitForTimeout(45);const state=await l.evaluate(e=>({value:e.value,focus:document.activeElement===e,same:e.dataset.fixtureId==='original',cursor:e.selectionStart}));if(state.value!==acc||!state.focus||!state.same){console.log('BROKEN',field,acc,state,await page.evaluate(()=>({events:window.fixtureEvents?.slice(-15),url:location.href,nav:performance.getEntriesByType('navigation').map(x=>x.type)})));throw Error('typing interrupted');}} console.log('field complete',field,value.length)
 }
 console.log('account inputs passed');await page.getByRole('button',{name:'Continue',exact:true}).click();await page.getByRole('heading',{name:'Tell us who you represent'}).waitFor({timeout:30000});
 await page.getByRole('button',{name:'Hospital',exact:true}).click();
 let field=page.getByPlaceholder('Organization name');await field.click();
 for(const [i,c] of [...'Fixture Hospital'].entries()){
  await page.keyboard.type(c);await page.waitForTimeout(400);
  assert.equal(await field.inputValue(),'Fixture Hospital'.slice(0,i+1),'org value');
  assert.equal(await field.evaluate(e=>document.activeElement===e),true,'org focus');
 }
 await page.waitForTimeout(1000);console.log('new org typing preserved',counters);
 assert.equal(counters.search.length,0,'typing must cause zero searches');
 await field.press('Enter');await page.waitForTimeout(900);assert.equal(counters.search.length,1,'only deliberate search');
 await field.evaluate(e=>{e.dataset.fixtureId='original';e.focus();e.setSelectionRange(3,3)});
 await page.evaluate(s=>{const b=new BroadcastChannel('sb-127-auth-token'); b.postMessage({event:'SIGNED_IN',session:s}); setTimeout(()=>b.close(),200)},session);
 await page.waitForTimeout(900);
 const after=await field.evaluate(e=>({value:e.value,focus:document.activeElement===e,same:e.dataset.fixtureId==='original',cursor:e.selectionStart})); console.log('same session event',after);assert.deepEqual(after,{value:'Fixture Hospital',focus:true,same:true,cursor:3});assert.equal(counters.search.length,1,'no duplicate search on refresh');
 searchMode='error';await page.getByRole('button',{name:'Already listed'}).click();field=page.getByPlaceholder('Search by facility name or address');await field.click();await field.pressSequentially('Fixture Hospital',{delay:50});await page.waitForTimeout(900);assert.equal(counters.search.length,1);await field.press('Enter');await page.waitForTimeout(1000);
 console.log('error screen', (await page.locator('body').innerText()).slice(0,900));assert.equal(await field.inputValue(),'Fixture Hospital');assert.equal(await field.evaluate(e=>document.activeElement===e),true);assert.equal(await page.getByRole('button',{name:'Continue',exact:true}).isDisabled(),true);
 searchMode='match';await field.press('End');await field.pressSequentially(' NG',{delay:70});await field.press('Enter');await page.getByRole('button',{name:/Fixture Hospital/}).waitFor({timeout:10000});assert.equal(await field.evaluate(e=>document.activeElement===e),true);
 await page.getByRole('button',{name:/Fixture Hospital/}).click();await page.getByRole('button',{name:'Continue',exact:true}).click();await page.getByRole('heading',{name:'Add the review essentials'}).waitFor();console.log('existing selection -> essentials',counters);
 for(const [field,value] of [['Organization legal name','Fixture Healthcare Ltd'],['Registration number (optional)','TEST-001'],['Organization email','operations@example.invalid'],['Phone (optional)','08000000000'],['Street address','1 Test Street'],['City','Lagos'],['State','Lagos'],['Your relationship to this facility (optional)','Synthetic ownership evidence only']]){
 const x=page.getByPlaceholder(field,{exact:true});await x.click();await x.fill('');await x.pressSequentially(value,{delay:30});assert.equal(await x.inputValue(),value);assert.equal(await x.evaluate(e=>document.activeElement===e),true)}
 await page.getByRole('button',{name:'Continue',exact:true}).click();await page.getByRole('heading',{name:'Review your registration'}).waitFor();assert.equal(await page.getByRole('button',{name:'Submit registration'}).isDisabled(),true);
 await page.locator('input[type=file]').setInputFiles({name:'fixture-evidence.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 synthetic test evidence')});
 await page.getByRole('checkbox').check();
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>b.textContent.includes('Submit registration')&&!b.disabled),{},{timeout:10000});
 assert.equal(await page.getByRole('button',{name:'Submit registration'}).isEnabled(),true);
 assert.deepEqual(counters.writes,[]);
 // Another security check while evidence is selected must not discard it.
 await page.evaluate(s=>{const b=new BroadcastChannel('sb-127-auth-token');b.postMessage({event:'SIGNED_IN',session:s});setTimeout(()=>b.close(),200)},session);
 await page.waitForTimeout(900);
 assert.equal(await page.getByText('fixture-evidence.pdf',{exact:true}).isVisible(),true);
 assert.equal(await page.getByRole('checkbox').isChecked(),true);
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>b.textContent.includes('Submit registration')&&!b.disabled),{},{timeout:10000});
 assert.equal(await page.getByRole('button',{name:'Submit registration'}).isEnabled(),true);
 console.log('review reached; evidence and terms retained; no real writes',counters,errors);
 await page.getByRole('button',{name:'Sign out'}).click();
 await page.getByPlaceholder('name@organization.com').waitFor({timeout:30000});
 const loginEmail=page.getByPlaceholder('name@organization.com');
 await loginEmail.click();await loginEmail.pressSequentially(user.email,{delay:100});assert.equal(await loginEmail.inputValue(),user.email);assert.equal(counters.login,0);
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 const pw=page.getByPlaceholder('Password',{exact:true});await pw.waitFor();await pw.click();await pw.pressSequentially('FixtureOnly123!',{delay:100});assert.equal(await pw.inputValue(),'FixtureOnly123!');assert.equal(counters.login,0);
 await page.getByRole('button',{name:'Forgot password?'}).click();await page.getByText('Check your email',{exact:true}).waitFor();assert.equal(counters.recover,1);
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await page.getByRole('heading',{name:'Tell us who you represent'}).waitFor({timeout:30000});
 assert.equal(counters.login,1);assert.equal(counters.signup,1);
 await page.getByRole('button',{name:'Hospital',exact:true}).click();
 await page.getByRole('button',{name:'Register new'}).click();
 const newName=page.getByPlaceholder('Organization name');await newName.fill('');await newName.pressSequentially('New Fixture Hospital',{delay:100});
 const searchCount=counters.search.length;await page.waitForTimeout(1000);assert.equal(counters.search.length,searchCount);
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 await page.getByRole('heading',{name:'Add the review essentials'}).waitFor();
 for(const [placeholder,value] of [['Street address','2 Test Street'],['City','Lagos'],['State','Lagos']]){const x=page.getByPlaceholder(placeholder,{exact:true});await x.fill('');await x.pressSequentially(value,{delay:50});assert.equal(await x.inputValue(),value);assert.equal(await x.evaluate(el=>document.activeElement===el),true)}
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 await page.getByRole('heading',{name:'Review your registration'}).waitFor();
 await page.getByText(/New Fixture Hospital/).waitFor({timeout:10000});
 assert.equal(await page.getByRole('button',{name:'Submit registration'}).isDisabled(),true);
 console.log('new hospital registration reached review without an invitation or automatic directory search');
 await page.goto(base+'/set-password?type=recovery');
 const recoveryPassword=page.getByPlaceholder('New password',{exact:true});
 await recoveryPassword.waitFor({timeout:30000});
 await recoveryPassword.click();await recoveryPassword.pressSequentially('FixtureReset123!',{delay:100});assert.equal(await recoveryPassword.inputValue(),'FixtureReset123!');
 const confirmation=page.getByPlaceholder('Confirm password',{exact:true});await confirmation.click();await confirmation.pressSequentially('FixtureMismatch1!',{delay:100});assert.equal(await confirmation.inputValue(),'FixtureMismatch1!');
 await page.getByRole('button',{name:'Set password',exact:true}).click();await page.getByText('Passwords do not match',{exact:true}).waitFor();
 assert.deepEqual(counters.writes,[]);
 await confirmation.fill('');await confirmation.pressSequentially('FixtureReset123!',{delay:100});
 assert.equal(await confirmation.inputValue(),'FixtureReset123!');assert.equal(await confirmation.evaluate(e=>document.activeElement===e),true);
 console.log('recovery-password inputs and mismatch guard passed; no password update sent');
 
 console.log('sign in and recovery fixture passed; uninvited account redirected into onboarding',counters);
 assert.deepEqual(errors,[]);assert.deepEqual(counters.writes,[]);
} catch(e){console.error(e);console.error('visible', (await page.locator('body').innerText()).slice(0,1600));console.error('counts',counters,'errors',errors);process.exitCode=1}
finally{await browser.close()}
})();
