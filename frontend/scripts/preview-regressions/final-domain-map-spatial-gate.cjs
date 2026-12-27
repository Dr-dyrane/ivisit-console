// Synthetic exact-artifact gate; network and writes blocked.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const origin='http://127.0.0.1:4568',serve=process.env.REFERENCE_CANDIDATE_ORIGIN||origin;
const out=process.env.REFERENCE_OUT,root=process.env.REFERENCE_ARTIFACT_ROOT;
assert.ok(out&&root);assert.match(serve,/^http:\/\/127\.0\.0\.1:\d+$/);
fs.mkdirSync(out,{recursive:true});
const {validateBuild}=require('../preview-artifact-gate.cjs');
const stamp=validateBuild(root),runtime=require('./browser-runtime.cjs');
(async()=>{
 assert.deepEqual(await(await fetch(serve+'/ivisit-preview-build.json')).json(),stamp);
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
 const cases=[...[320,390,820,1024,1280,1536].flatMap(width=>['light','dark'].map(theme=>({width,height:width===320?640:width===390?844:width===820?1180:900,theme,role:'admin'}))),...['org_admin','doctor','dispatcher','viewer'].flatMap(role=>[390,1536].map(width=>({width,height:width===390?844:900,theme:'dark',role})))];
 const results=[];
 async function check(c){
  const {width,height,theme,role}=c;const context=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'}),p=await context.newPage();
  const r={...c,errors:[],writes:[],failures:[]},file=width+'-'+theme+'-'+role;
  p.on('pageerror',e=>r.errors.push(e.message));p.setDefaultTimeout(10000);
  await context.addCookies([{name:'ivisit-native-fixture',value:role,url:origin},{name:'ivisit-native-domain-count',value:'12',url:origin}]);
  await context.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
  await context.route('**/*',async route=>{
    const u=route.request().url();if(!['GET','HEAD'].includes(route.request().method())){r.writes.push(route.request().method());return route.abort();}
    if(new URL(u).origin!==origin)return route.abort();
    try{return await route.fulfill({response:await route.fetch({url:u.replace(origin,serve),maxRedirects:0,maxRetries:2})});}catch{try{await route.abort()}catch{}}
  });
  try{
    await p.goto(origin+'/map');await p.waitForFunction(role=>window.__ivisitNativeFixture?.identity?.persona===role,role);await p.waitForTimeout(500);
    r.mapPath=new URL(p.url()).pathname;
    if(role==='viewer'){assert.notEqual(r.mapPath,'/map');return r;}
    assert.equal(r.mapPath,'/map');
    await p.locator('[data-map-fallback]').waitFor();await p.screenshot({path:path.join(out,file+'-map.png')});
    r.scene=await p.locator('.map-spatial-plot').evaluate(e=>{const b=e.getBoundingClientRect();return {w:b.width,h:b.height,top:b.top,bottom:b.bottom,overflow:document.documentElement.scrollWidth>innerWidth+1}});
    assert.ok(Math.abs(r.scene.w-r.scene.h)<=1,'proportional lens');assert.equal(r.scene.overflow,false);
    const cluster=p.getByRole('button',{name:/nearby points/}).first();
    let point=p.getByRole('button',{name:/^(Request|Hospital|Unit):/}).first();
    if(await cluster.count()){await cluster.click();point=p.getByRole('region',{name:'Nearby map points'}).getByRole('button').nth(1);}
    assert.ok(await point.count(),'selectable actual point');
    await point.click();await p.locator('[data-map-record-disclosure]:visible').waitFor();await p.waitForTimeout(800);
    r.firstPaint=await p.locator('[data-map-record-disclosure]').evaluate(e=>{
      const panel=e.closest('.overflow-y-auto'),b=panel.getBoundingClientRect();
      return {height:panel.clientHeight,scrollHeight:panel.scrollHeight,top:b.top,bottom:b.bottom,rows:e.querySelectorAll('[data-row-family=metric]').length,commands:[...panel.querySelectorAll('button')].map(b=>b.innerText.trim()),details:e.innerText};
    });
    assert.ok(r.firstPaint.scrollHeight<=r.firstPaint.height+2,'scroll-free first paint');
    assert.ok(r.firstPaint.top>=0&&r.firstPaint.bottom<=height+1,'sheet in viewport');
    assert.ok(!r.firstPaint.details.includes('Responder location'),'secondary location behind disclosure');
    if(role==='doctor') assert.ok(!r.firstPaint.commands.some(x=>/Send unit|Close request/.test(x)),'doctor lacks command');
    await p.screenshot({path:path.join(out,file+'-first-paint.png')});
    await p.getByRole('button',{name:'View details'}).click();assert.equal(await p.getByRole('button',{name:'Hide details'}).getAttribute('aria-expanded'),'true');
    await p.getByRole('button',{name:'Hide details'}).click();
    await p.getByRole('button',{name:'Close details'}).click();
    await p.locator('[data-map-record-disclosure]:visible').waitFor({state:"hidden"});
  }catch(e){r.failures.push(e.message);await p.screenshot({path:path.join(out,file+'-failure.png')}).catch(()=>{});}
  finally{await context.unrouteAll({behavior:'ignoreErrors'});await context.close();}
  r.failures.push(...r.errors,...r.writes);return r;
 }
 try{for(let i=0;i<cases.length;i+=3){for(const r of await Promise.all(cases.slice(i,i+3).map(check))){results.push(r);console.log(r.width,r.theme,r.role,JSON.stringify(r.firstPaint),r.failures);}}}finally{await browser.close();}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(results,null,2));
 const failures=results.flatMap(r=>[...r.failures,...r.errors,...r.writes]);console.log(results.length,'cases',failures.length,'failures');if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
