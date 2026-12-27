const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.REFERENCE_CANDIDATE_ORIGIN,out=process.env.FIXTURE_OUT;
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);assert.ok(out);fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});let pass=0,fail=0;
try{for(const width of [390,820,1024,1280,1536])for(const theme of ['light','dark']){
const c=await browser.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
await c.addInitScript(t=>localStorage.setItem('theme',t),theme);await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
const key=width+'-'+theme,trigger=()=>p.getByRole('button',{name:/^Filter(?:s|\s.*)?$/i}).and(p.locator(':visible')).first(),apply=()=>p.getByRole('button',{name:'Apply',exact:true}).and(p.locator(':visible')).click(),choice=name=>p.getByRole('radio',{name,exact:true});
try{await p.goto(base+'/verification');await trigger().waitFor();assert.equal(await p.getByRole('tablist',{name:'Approval queue'}).count(),0);assert.equal(await p.getByRole('button',{name:'Providers',exact:true}).count(),0);
await trigger().click();assert.equal(await choice('Providers').getAttribute('aria-checked'),'true');assert.equal(await choice('Rejected').count(),0);
await choice('Facilities').click();await choice('Rejected').click();assert.equal(await choice('Rejected').getAttribute('aria-checked'),'true');await p.screenshot({path:out+'/'+key+'-category.png'});
await choice('Providers').click();assert.equal(await choice('Rejected').count(),0);assert.equal(await choice('All Applications').getAttribute('aria-checked'),'true');await choice('Facilities').click();await apply();await p.waitForTimeout(350);await trigger().click();assert.equal(await choice('Facilities').getAttribute('aria-checked'),'true');await p.getByRole('button',{name:'Clear',exact:true}).click();assert.equal(await choice('Providers').getAttribute('aria-checked'),'true');await apply();await p.waitForTimeout(250);
assert.equal(errors.length,0,errors.join('\n'));console.log('PASS',key);pass++;
}catch(e){console.error('FAIL',key,e.message);await p.screenshot({path:out+'/'+key+'-failure.png'}).catch(()=>{});fail++}finally{await c.close()}
}}finally{await browser.close()}console.log('RESULT',pass,fail);if(fail)process.exitCode=1})().catch(e=>{console.error(e);process.exitCode=1});
