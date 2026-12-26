const {chromium}=require('playwright');const assert=require('node:assert/strict');
const origin='http://127.0.0.1:4713';
(async()=>{const b=await chromium.launch();const failures=[];try{for(const [w,h] of [[390,844],[768,1024],[1024,768],[1280,800],[1440,900]]) await Promise.all(['light','dark'].map(async theme=>{
const c=await b.newContext({viewport:{width:w,height:h},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});await c.route('**/*',r=>new URL(r.request().url()).origin===origin&&r.request().method()==='GET'&&!/^\/(rest|auth|functions|__demo|api)\//.test(new URL(r.request().url()).pathname)?r.continue():r.abort());await c.addInitScript(t=>{sessionStorage.setItem('ivisit.console.isolated-demo.v1','synthetic');localStorage.setItem('theme',t)},theme);const p=await c.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));
try{await p.goto(origin+'/ambulances');await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});const row=p.locator('[data-mobile-ambulance-row],[data-ambulance-row]').filter({hasText:/A01/}).first();await row.waitFor({timeout:15000});await row.click();
const summary=p.getByText('Reported status',{exact:true}).last();await summary.waitFor({timeout:12000});
const body=w<600?p.locator('[data-hospital-sheet-workflow]'):p.locator('[data-canonical-fleet-detail]');
await body.getByText('Northside Hospital',{exact:true}).first().waitFor({timeout:10000});
assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
await p.screenshot({path:__dirname+'/detail-'+w+'-'+theme+'.png'});
await body.getByRole('button',{name:/dispatch readiness/i}).click();await body.getByText(/^(Ready|Not ready) for dispatch$/).waitFor({timeout:10000});console.log('READINESS',w,theme,await body.getByText(/^(Ready|Not ready) for dispatch$/).innerText());
await p.screenshot({path:__dirname+'/readiness-'+w+'-'+theme+'.png'});await p.getByRole('button',{name:'Done',exact:true}).click();await body.getByText('Reported status',{exact:true}).waitFor();
await body.getByRole('button',{name:/registration.*DEMO-001/i}).click();await body.getByRole('button',{name:'Edit registration',exact:true}).click();await p.getByLabel('Registration',{exact:true}).fill('DEMO-901');await p.getByRole('button',{name:'Continue',exact:true}).click();await p.getByRole('button',{name:'Save changes',exact:true}).click();await body.getByText('DEMO-901',{exact:true}).waitFor({timeout:12000});await p.screenshot({path:__dirname+'/edit-'+w+'-'+theme+'.png'});
assert.deepEqual(errors,[]);console.log('PASS',w,theme,'same sheet exact registration, readiness, no errors');
}catch(e){failures.push([w,theme,e.message]);console.error('FAIL',w,theme,e.message, (await p.locator('body').innerText()).slice(-3200));await p.screenshot({path:__dirname+'/fail-'+w+'-'+theme+'.png'}).catch(()=>{});}finally{await c.close()}
}));}finally{await b.close()} console.log(JSON.stringify({failures}));process.exitCode=failures.length?1:0;})().catch(e=>{console.error(e);process.exit(1)});
