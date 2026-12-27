// Real local synthetic record sheets, not screenshots of isolated components.
// The exact production-safe artifact is verified before any browser replay.
const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {validateBuild}=require('../preview-artifact-gate.cjs');
const origin='http://127.0.0.1:4568',serve=process.env.REFERENCE_CANDIDATE_ORIGIN||origin;
const out=process.env.REFERENCE_OUT,root=process.env.REFERENCE_ARTIFACT_ROOT;
assert.match(serve,/^http:\/\/127\.0\.0\.1:\d+$/);assert.ok(out&&root);
const stamp=validateBuild(root);fs.mkdirSync(out,{recursive:true});
const routes={hospitals:'[data-mobile-hospital-row]',emergencies:'[data-mobile-request-row]',pricing:'[data-mobile-pricing-row]',ambulances:'[data-mobile-ambulance-row]',doctors:'[data-mobile-doctor-row]',verification:'[data-mobile-approval-row]',visits:'[data-mobile-visit-row]',organizations:'[data-mobile-organization-row]',users:'[data-mobile-user-row]',settings:''};
(async()=>{
  assert.deepEqual(await (await fetch(serve+'/ivisit-preview-build.json')).json(),stamp);
  const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});const results=[];
  async function replay({route,selector,width,height,theme,facility}) {
    const c=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage();
    const result={route,width,height,theme,facility:!!facility,errors:[]};p.on('pageerror',e=>result.errors.push(e.message));p.setDefaultTimeout(15000);
    await c.addCookies([{name:'ivisit-native-fixture',value:'admin',url:origin}]);
    await c.addInitScript(t=>{window.__ivisitFixtureScheduledVisits=true;localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
    await c.route('**/*',async r=>{const u=r.request().url();if(new URL(u).origin!==origin)return r.abort();if(serve===origin)return r.continue();try{await r.fulfill({response:await r.fetch({url:u.replace(origin,serve),maxRedirects:0})})}catch(e){if(!/closed|disposed/i.test(e.message))throw e;}});
    const key=`${width}-${theme}-${route}${facility?'-facility':''}`;
    try {
      await p.goto(origin+'/'+route);
      if(facility){await p.getByRole('button',{name:/^Filter(?:s|\s.*)?$/i}).filter({visible:true}).first().click();await p.getByRole('radio',{name:'Facilities',exact:true}).click();await p.getByRole('button',{name:'Apply',exact:true}).filter({visible:true}).click();}
      if(selector)await p.locator(selector+':visible').first().click();else{await p.getByRole('button',{name:'Account',exact:true}).click();await p.getByText('Edit profile',{exact:false}).first().click();}
      await p.waitForTimeout(350);
      const measurement=await p.evaluate(()=>{const shell=document.querySelector('[data-modal-shell]'),port=shell?.querySelector('[data-workflow-scrollport]')||shell?.querySelector('[class*="overflow-y-auto"]');return port?{client:port.clientHeight,scroll:port.scrollHeight,top:port.scrollTop,text:port.innerText}:null});
      Object.assign(result,measurement);assert.ok(measurement,'record scrollport exists');assert.equal(measurement.top,0,'first paint starts at top');assert.ok(measurement.scroll-measurement.client<=1,`first paint overflow ${measurement.scroll-measurement.client}px`);
      if(['ambulances','pricing','doctors','verification','visits','users','settings'].includes(route))await p.getByRole('button',{name:'View details',exact:false}).filter({visible:true}).first().waitFor();
      assert.equal(result.errors.length,0,result.errors.join('\n'));
      await p.screenshot({path:path.join(out,key+'.png')});
    } catch(e){result.failure=e.message;await p.screenshot({path:path.join(out,key+'-failure.png')}).catch(()=>{});}
    finally{await p.unrouteAll({behavior:'ignoreErrors'});await c.close();}
    console.log(key,result.client,result.scroll,result.failure||'PASS');return result;
  }
  try{for(const [width,height] of [[375,667],[390,740]])for(const theme of ['dark','light']){
    const cases=Object.entries(routes).map(([route,selector])=>({route,selector,width,height,theme}));cases.push({route:'verification',selector:routes.verification,width,height,theme,facility:true});
    for(let i=0;i<cases.length;i+=5)results.push(...await Promise.all(cases.slice(i,i+5).map(replay)));
  }}finally{await browser.close()}
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({stamp,results},null,2));if(results.some(r=>r.failure))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
