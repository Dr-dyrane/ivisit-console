// Synthetic exact-artifact check; no hosted or live writes.
const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {validateBuild}=require('../preview-artifact-gate.cjs');
const origin='http://127.0.0.1:4568',serve=process.env.REFERENCE_CANDIDATE_ORIGIN||origin;
const out=process.env.REFERENCE_OUT,root=process.env.REFERENCE_ARTIFACT_ROOT;
assert.match(serve,/^http:\/\/127\.0\.0\.1:\d+$/);assert.ok(out&&root);
const stamp=validateBuild(root);fs.mkdirSync(out,{recursive:true});
(async()=>{
 assert.deepEqual(await (await fetch(serve+'/ivisit-preview-build.json')).json(),stamp);
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
 const results=[];
 const cases=[...([390,820,1024,1280,1536].flatMap(width=>['light','dark'].map(theme=>({width,theme,role:'admin'})))),...['org_admin','doctor','dispatcher','viewer'].flatMap(role=>[390,1536].map(width=>({width,theme:'dark',role})))];
 async function perCase({width,theme,role}){
  const c=await browser.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage(),result={width,theme,role,errors:[],writes:[],failures:[]};
  p.on('pageerror',e=>result.errors.push(e.message));p.setDefaultTimeout(10000);
  await c.addCookies([{name:'ivisit-native-fixture',value:role,url:origin},{name:'ivisit-native-domain-count',value:'12',url:origin}]);
  await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
  await c.route('**/*',async r=>{const u=r.request().url();if(!['GET','HEAD'].includes(r.request().method())){result.writes.push(r.request().method());return r.abort();}if(new URL(u).origin!==origin)return r.abort();try{return await r.fulfill({response:await r.fetch({url:u.replace(origin,serve),maxRedirects:0,maxRetries:2})});}catch{try{await r.abort()}catch{}}});
  try{
   await p.goto(origin+'/map');await p.waitForFunction(role=>window.__ivisitNativeFixture?.identity?.persona===role,role);await p.waitForTimeout(600);
   result.mapPath=new URL(p.url()).pathname;
   if(role==='viewer'){assert.notEqual(result.mapPath,'/map','viewer map denied');}
   else if(result.mapPath==='/map'){
    const cluster=p.getByRole('button',{name:/nearby points/}).first();
    let row=p.getByRole('button',{name:/^(Request|Hospital|Ambulance):/}).first();
    if(await cluster.count()){await cluster.click();row=p.getByRole('region',{name:'Nearby map points'}).getByRole('button').nth(1);}
    if(await row.count()){
     await row.click();await p.locator('[data-map-record-overview]:visible').first().waitFor();
     result.overview=await p.evaluate(()=>{
      const visible=e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0;
      const o=[...document.querySelectorAll('[data-map-record-overview]')].find(visible),i=[...document.querySelectorAll('[data-map-record-identity]')].find(visible);
      return {identity:i?.innerText,avatar:!!i?.querySelector('[data-profile-orb]'),body:o?.innerText,group:!!o?.querySelector('[data-row-family="metric"] .surface-group'),hairlines:o?.querySelectorAll('[data-canon-hairline]').length,inputs:o?.querySelectorAll('input,textarea,select').length,commands:[...document.querySelectorAll('button')].filter(visible).map(b=>b.innerText.trim()).filter(v=>/^(Send unit|Close request|Confirm close|Save)$/.test(v)),overflow:document.documentElement.scrollWidth>innerWidth+1};
     });
     assert.ok(result.overview.identity);assert.equal(result.overview.hairlines,0);assert.equal(result.overview.inputs,0);assert.equal(result.overview.group,true);assert.equal(result.overview.overflow,false);assert.ok(!result.overview.commands.includes('Save'));
     if(role==='doctor')assert.equal(result.overview.commands.length,0,'doctor read-only dispatch controls');
     if(/^.*Request ·/.test(result.overview.identity))assert.ok(result.overview.avatar,'request person identity');
     await p.screenshot({path:path.join(out,width+'-'+theme+'-'+role+'-map.png')});
    }else result.noMapRecord=true;
   }
   await p.goto(origin+'/analytics');await p.waitForFunction(role=>window.__ivisitNativeFixture?.identity?.persona===role,role);await p.waitForTimeout(600);result.analyticsPath=new URL(p.url()).pathname;
   if(result.analyticsPath==='/analytics'){
    let btn=p.getByRole('button',{name:/^(Statistics|Overview|Analytics stats|Open analytics|View analytics statistics)$/i}).filter({visible:true}).first();
    if(!await btn.count()){await p.getByRole('button',{name:'Open quick actions panel'}).click();btn=p.getByRole('button',{name:/Stats|Statistics/i}).filter({visible:true}).last();}
    await btn.click();const sheet=p.locator('[data-analytics-statistics]:visible');await sheet.waitFor();result.analytics=await sheet.evaluate(e=>({text:e.innerText,hairlines:e.querySelectorAll('[data-canon-hairline]').length,inputs:e.querySelectorAll('input,textarea,select').length,save:[...e.querySelectorAll('button')].some(b=>b.textContent==='Save'),overflow:document.documentElement.scrollWidth>innerWidth+1}));
    assert.equal(result.analytics.hairlines,0);assert.equal(result.analytics.inputs,0);assert.equal(result.analytics.save,false);assert.equal(result.analytics.overflow,false);
    await p.screenshot({path:path.join(out,width+'-'+theme+'-'+role+'-analytics.png')});
   }
  }catch(e){result.failures.push(e.message);result.buttons=await p.locator('button:visible').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')||n.textContent).slice(0,40)).catch(()=>[]);}
  finally{await p.unrouteAll({behavior:'ignoreErrors'});await c.close();}
  if(result.errors.length||result.writes.length)result.failures.push(...result.errors,...result.writes);
  console.log(width,theme,role,result.mapPath,result.analyticsPath,result.failures);
  return result;
 }
 try{for(let i=0;i<cases.length;i+=3)results.push(...await Promise.all(cases.slice(i,i+3).map(perCase)));}finally{await browser.close();}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(results,null,2));const failures=results.flatMap(r=>r.failures);console.log(results.length,'cases',failures.length,'failures');if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
