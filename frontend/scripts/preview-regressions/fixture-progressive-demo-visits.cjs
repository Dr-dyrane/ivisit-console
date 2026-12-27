// Real rendered standard isolated Demo; no native fixture cookie or live transport.
const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),assert=require('node:assert/strict');
const base=process.env.REFERENCE_CANDIDATE_ORIGIN,out=process.env.FIXTURE_OUT;
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);assert.ok(out);require('node:fs').mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});let failed=0;
try{for(const width of [390,820,1024,1280,1536])for(const theme of ['light','dark']){
 const c=await b.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(10000);const errors=[];p.on('pageerror',e=>errors.push(e.message));await c.addInitScript(t=>localStorage.setItem('theme',t),theme);
 await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());const key=width+'-'+theme;
 try{await p.goto(base+'/visits');const rows=p.locator('[data-mobile-visit-row]:visible,[data-visit-row]:visible,[data-tablet-record-row]:visible');await rows.first().waitFor();
 await p.getByRole('button',{name:/^Filter(?:s|\s.*)?$/i}).and(p.locator(':visible')).first().click();await p.getByRole('checkbox',{name:'Appointments',exact:true}).click();await p.getByRole('button',{name:'Apply',exact:true}).and(p.locator(':visible')).click();await rows.first().waitFor();await p.waitForTimeout(400);
 const row=width<1280?rows.filter({has:p.locator('[data-orb-status=scheduled],[data-orb-status=Scheduled]')}).first():rows.filter({hasText:/Scheduled/i}).first();await row.click();await p.waitForTimeout(350);
 const summary=p.locator('[data-visit-record-summary]:visible');await summary.first().waitFor();assert.equal(await summary.locator('[data-canon-hairline]').count(),0);assert.equal(await summary.getByRole('button',{name:'Save',exact:true}).count(),0);
 await summary.getByRole('button',{name:/Manage appointment/i}).first().click();
 const action=p.getByRole('button',{name:/Reschedule/i}).and(p.locator(':visible')).first();await action.waitFor();await action.click();await p.getByLabel('New facility-local start').waitFor();
 assert.equal(await p.getByRole('button',{name:/^Reschedule$/i}).and(p.locator(':visible')).count(),0);await p.screenshot({path:out+'/'+key+'-progressive.png'});await p.getByRole('button',{name:'Appointment actions',exact:true}).click();await action.waitFor();assert.equal(await p.getByLabel('New facility-local start').count(),0);assert.equal(errors.length,0);console.log('PASS',key);
 }catch(e){failed++;console.log('FAIL',key,e.message);await p.screenshot({path:out+'/'+key+'-failure.png'}).catch(()=>{});}finally{await c.close()}
}}finally{await b.close()}if(failed)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1})
