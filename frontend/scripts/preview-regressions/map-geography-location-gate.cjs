// Exact synthetic artifact. All external tiles are blocked in automated tests.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=process.env.REFERENCE_ARTIFACT_ROOT,serve=process.env.REFERENCE_CANDIDATE_ORIGIN,out=process.env.REFERENCE_OUT;
const origin='http://127.0.0.1:4568';
assert.ok(root&&serve&&out);assert.match(serve,/^http:\/\/127\.0\.0\.1:\d+$/);fs.mkdirSync(out,{recursive:true});
const {validateBuild}=require('../preview-artifact-gate.cjs'),runtime=require('./browser-runtime.cjs');
const stamp=validateBuild(root); 
(async()=>{
 assert.deepEqual(await(await fetch(serve+'/ivisit-preview-build.json')).json(),stamp);
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
 const cases=[...[390,540,820,1024,1536].flatMap(width=>['light','dark'].flatMap(theme=>['allowed','denied'].map(gps=>({width,theme,gps,tiles:'blocked',role:'admin'})))),...['light','dark'].map(theme=>({width:390,theme,gps:'timeout',tiles:'blocked',role:'org_admin'})),...['doctor','dispatcher','viewer'].map(role=>({width:1536,theme:'dark',gps:'denied',tiles:'blocked',role}))];
 const results=[];
 for(const c of cases){
  const {width,theme,gps,tiles,role}=c,height=width===390?844:width===820?1180:900;
  const result={...c,failures:[],tileRequests:0,tilesReceived:0,privateNetwork:[],unexpectedNetwork:[]},file=[width,theme,gps,tiles,role].join('-');
  const context=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block',geolocation:{latitude:33.75,longitude:-116.97,accuracy:20}});
  if(gps==='allowed')await context.grantPermissions(['geolocation'],{origin});
  else await context.addInitScript(gps=>{navigator.geolocation.getCurrentPosition=(_ok,err)=>setTimeout(()=>err({code:gps==='timeout'?3:1,message:'Synthetic failure'}),20)},gps);
  const p=await context.newPage();let privatePhase=false;
  p.setDefaultTimeout(15000);p.on('pageerror',e=>result.failures.push(e.message));
  await context.addCookies([{name:'ivisit-native-fixture',value:role,url:origin},{name:'ivisit-native-domain-count',value:'12',url:origin}]);
  await context.addInitScript(theme=>{localStorage.setItem('theme',theme);localStorage.setItem('ivisit-theme',theme)},theme);
  await context.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());
    if(!['GET','HEAD'].includes(request.method())){result.unexpectedNetwork.push('write '+request.method());return route.abort();}
    if(url.origin===origin){try{return await route.fulfill({response:await route.fetch({url:request.url().replace(origin,serve),maxRedirects:0,maxRetries:2})})}catch{return route.abort().catch(()=>{})}}
    if(url.hostname==='tile.openstreetmap.org'){
      if(privatePhase){result.privateNetwork.push(url.pathname);return route.abort();}
      // The only permitted remote resource is a tile within the fixture's Lagos
      // map vicinity (check tile coordinate centre, not user's geolocation).
      const match=url.pathname.match(/^\/(\d+)\/(\d+)\/(\d+)\.png$/);
      if(!match){result.unexpectedNetwork.push(url.pathname);return route.abort();}
      const [,z,x,y]=match.map(Number),n=2**z,lng=(x+.5)/n*360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*(y+.5)/n)))*180/Math.PI;
      if(Math.abs(lat-6.5244)>1||Math.abs(lng-3.3792)>1){result.unexpectedNetwork.push('out-of-fixture tile');return route.abort();}
      result.tileRequests++;
      return route.abort();
    }
    return route.abort();
  });
  try{
    await p.goto(origin+'/map');await p.waitForFunction(role=>window.__ivisitNativeFixture?.identity?.persona===role,role);
    if(role==='viewer'){assert.notEqual(new URL(p.url()).pathname,'/map');continue;}
    assert.equal(new URL(p.url()).pathname,'/map');
    await p.getByText(/Demo area/).first().waitFor();
    await p.locator('[data-map-fallback]').waitFor();assert.ok(await p.getByText(/Limited map/).count());
    const counts=await p.getByRole('region',{name:'Map area summary'}).count()?await p.getByRole('region',{name:'Map area summary'}).innerText():await p.getByLabel('Map area summary').innerText();
    assert.ok(counts.includes('requests')||counts.includes('Requests'));
    await p.screenshot({path:path.join(out,file+'-operations.png')});
    const action=p.getByRole('button',{name:'My location',exact:true}).first();
    await action.click();
    if(gps==='allowed'){
      await p.getByText(/Private location · no basemap/).waitFor();
      privatePhase=true;
      assert.equal(await p.locator('[data-geographic-basemap]').count(),0);
      await p.getByRole('img',{name:'You: Your location'}).waitFor();
      assert.equal(await p.getByRole('button',{name:/^(Request|Hospital|Unit):/}).count(),0);
      await p.screenshot({path:path.join(out,file+'-private.png')});
      await p.waitForTimeout(250);
      assert.equal(result.privateNetwork.length,0);
      assert.equal(await p.evaluate(()=>[localStorage,sessionStorage].some(store=>Object.values(store).some(v=>v.includes('33.75')||v.includes('-116.97')))),false);
      const after=await p.getByLabel('Map area summary').innerText();
      assert.ok(after.includes('Your location'));
      privatePhase=false;
      await p.getByRole('button',{name:/Return to Demo operations|Demo operations/,exact:true}).first().click();
      await p.locator('[data-map-fallback]').waitFor();
      assert.equal(await p.getByText(/Private location · no basemap/).count(),0);
      await p.waitForTimeout(300);
      const resumed=await p.getByLabel('Map area summary').innerText();
      // Scope totals never depend on the user's location.
      const countText=text=>text.split('\n').filter(t=>/^\d+ (requests|hospitals)$|^\d+$/.test(t.trim())).join('|');
      assert.equal(countText(resumed),countText(counts));
    }else{
      await p.getByText(gps==='denied'?/Location denied · allow browser access/:/Location timed out · retry/).first().waitFor();
      assert.equal(await p.getByText(/Private location · no basemap/).count(),0);
      assert.ok(await p.getByText(/Demo area/).count());
      await p.screenshot({path:path.join(out,file+'-location-error.png')});
    }
    result.overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);assert.equal(result.overflow,false);
    assert.deepEqual(result.unexpectedNetwork,[]);
  }catch(e){result.failures.push(e.message);await p.screenshot({path:path.join(out,file+'-failure.png')}).catch(()=>{});}
  finally{await context.unrouteAll({behavior:'ignoreErrors'});await context.close();results.push(result);console.log(file,JSON.stringify(result));}
 }
 await browser.close();
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({stamp,results},null,2));
 if(results.some(r=>r.failures.length||r.unexpectedNetwork.length||r.privateNetwork.length))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
