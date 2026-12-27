// Real rendered standard isolated Demo; no native fixture cookie or live transport.
const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs');const assert=require('node:assert/strict');
const base=process.env.REFERENCE_CANDIDATE_ORIGIN,out=process.env.FIXTURE_OUT;
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);assert.ok(out);require('node:fs').mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});let pass=0,fail=0;
try{for(const width of [390,820,1024,1280,1536])for(const theme of ['light','dark']){
 const c=await b.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
 await c.addInitScript(t=>localStorage.setItem('theme',t),theme);
 await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 const key=width+'-'+theme;
 try{await p.goto(base+'/visits');const rows=p.locator('[data-mobile-visit-row]:visible,[data-visit-row]:visible,[data-tablet-record-row]:visible');await rows.first().waitFor();
 await p.waitForTimeout(350);
 const baseline=await rows.count();assert.ok(baseline>=5,key+' too few visits '+baseline);
 assert.equal(await p.getByRole('button',{name:'Show scheduled visits',exact:true}).count(),0);
 const filter=async()=>{await p.getByRole('button',{name:/^Filter(?:s|\s.*)?$/i}).and(p.locator(':visible')).first().click();};
 const apply=async()=>{await p.getByRole('button',{name:'Apply',exact:true}).and(p.locator(':visible')).click();await rows.first().waitFor();await p.waitForTimeout(350)};
 await p.screenshot({path:out+'/'+key+'-mixed.png'});
 await filter();await p.getByRole('checkbox',{name:'Appointments',exact:true}).click();await apply();
 const appointmentText=(await rows.allTextContents()).join(' ');assert.match(appointmentText,/In person|Async consult/i);
 await p.screenshot({path:out+'/'+key+'-appointments.png'});
 await filter();await p.getByRole('button',{name:'Clear',exact:true}).click();await apply();
 await filter();await p.getByRole('checkbox',{name:'Visit history',exact:true}).click();await apply();
 const historyText=(await rows.allTextContents()).join(' ');assert.doesNotMatch(historyText,/Async consult|In person/i);
 assert.ok(await rows.count()>0);assert.equal(errors.length,0,errors.join('\n'));
 await p.screenshot({path:out+'/'+key+'-history.png'});console.log('PASS',key,baseline,await rows.count());pass++;
 }catch(e){console.error('FAIL',key,e.message);await p.screenshot({path:out+'/'+key+'-failure.png'}).catch(()=>{});fail++;}finally{await c.close();}
}}finally{await b.close()}console.log('RESULT',pass,fail);if(fail)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1});
