const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),fs=require('fs'),assert=require('assert/strict');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR;
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});
 const results=[];
 for(const [width,theme] of [[320,'light'],[390,'dark'],[820,'light'],[1024,'dark'],[1536,'light']].filter(([w])=>!process.env.PREVIEW_DESKTOP_ONLY||w>=1024)){
  const c=await browser.newContext({viewport:{width,height:844},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
  await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
  await c.route('**/*',r=>new URL(r.request().url()).origin!==origin?r.abort():r.continue());
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  const capture=async label=>{await p.waitForTimeout(250);await p.screenshot({path:output+'/'+width+'-'+theme+'-'+label+'.png'});};
  const role=async value=>{await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('section.console-demo-panel select').first().selectOption(value);await p.waitForTimeout(600);};
  const dock=p.getByRole('navigation',{name:width>=1024?'Primary desktop':'Primary mobile'});
  try{
   await p.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:120000});await dock.waitFor({timeout:45000});
   if(width<768){
    const roles=width===390?[['admin','Hospitals'],['org_admin','Hospitals'],['dispatcher','Requests'],['doctor','Requests'],['driver','Requests'],['paramedic','Requests'],['ambulance','Requests'],['ambulance_service','Requests'],['pharmacy','Requests'],['clinic','Requests'],['sponsor','Stats'],['viewer','Settings']]:[['admin','Hospitals']];
    for(const [value,primary] of roles){
     await role(value);await dock.waitFor({timeout:20000});
     const labels=await dock.locator('a,button').evaluateAll(elements=>elements.map(e=>e.getAttribute('aria-label').split(',')[0]));
     assert.deepEqual(labels,['Search',primary,'Today','Ask Ivi','Notifications'],value);
     const box=await dock.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width+1,JSON.stringify(box));
    }
    await role('org_admin');await dock.waitFor();await capture('today');
    await dock.getByRole('link',{name:'Hospitals',exact:true}).click();await p.waitForURL('**/hospitals');await dock.waitFor();await capture('hospitals');
    await dock.getByRole('link',{name:'Today',exact:true}).click();await p.waitForURL('**/');
    await dock.getByRole('button',{name:'Ask Ivi',exact:true}).click();await p.getByLabel('Ask a question',{exact:true}).waitFor();await capture('dock-ivi');
    await p.getByRole('button',{name:'Close Ivi',exact:true}).click();
    const port=p.locator('#main-content');
    const max=await port.evaluate(e=>e.scrollHeight-e.clientHeight);
    if(max>100){await port.evaluate(e=>e.scrollTo({top:Math.min(160,e.scrollHeight-e.clientHeight),behavior:'instant'}));await p.waitForTimeout(150);await port.evaluate(e=>e.scrollTo({top:Math.max(50,e.scrollTop-45),behavior:'instant'}));await p.waitForTimeout(300);}
    const sourceScroll=await port.evaluate(e=>e.scrollTop);
    await p.getByRole('button',{name:'Open account menu',exact:true}).click();
    const menu=p.getByRole('dialog',{name:'Navigation'});
    await menu.getByText('Requests',{exact:true}).first().click();
    await p.waitForURL('**/emergencies');await p.locator('[data-phone-stack="true"]').waitFor();assert.equal(await dock.count(),0);
    await p.getByRole('button',{name:'Go back',exact:true}).waitFor();assert.equal(await p.locator('header').getByRole('button',{name:'Ask Ivi',exact:true}).count(),1);await p.getByText('Loading requests',{exact:true}).first().waitFor({state:'hidden',timeout:20000});await capture('requests-stack');
    await p.locator('header').getByRole('button',{name:'Ask Ivi',exact:true}).click();await p.getByLabel('Ask a question',{exact:true}).waitFor();await capture('stack-ivi');await p.getByRole('button',{name:'Close Ivi',exact:true}).click();
    await p.getByRole('button',{name:'Go back',exact:true}).click();await p.waitForURL('**/');await dock.waitFor();
    if(sourceScroll>0){await p.waitForFunction(top=>Math.abs(document.getElementById('main-content').scrollTop-top)<3,sourceScroll,{timeout:5000});await capture('restored-today');}
    await p.goto(origin+'/wallet',{waitUntil:'domcontentloaded'});await p.locator('[data-phone-stack="true"]').waitFor({timeout:20000});
    assert.equal(await dock.count(),0);
    assert.equal(await p.getByRole('button',{name:'Go back',exact:true}).textContent(),'');
    await p.getByRole('button',{name:'Go back',exact:true}).click();await p.waitForURL('**/');await dock.waitFor();
   }else{
    assert.ok(await dock.getByRole('link',{name:'Search',exact:true}).count());
    if(width>=1024){
     await role('org_admin');await dock.waitFor();
     const labels=await dock.locator('a,button').evaluateAll(elements=>elements.map(e=>e.getAttribute('aria-label').split(',')[0]));
     assert.deepEqual(labels,['Search','Hospitals','Today','Ask Ivi','Notifications','Open account menu']);
     await capture('vertical-dock');
     await dock.getByRole('button',{name:'Ask Ivi',exact:true}).click();await p.getByLabel('Ask a question',{exact:true}).waitFor();await capture('desktop-ivi');await p.getByRole('button',{name:'Close Ivi',exact:true}).click();
     await dock.getByRole('button',{name:'Open account menu',exact:true}).click();await p.getByRole('dialog',{name:'Navigation'}).getByText('Requests',{exact:true}).first().click();await p.waitForURL('**/emergencies');await p.getByRole('button',{name:'Go back',exact:true}).waitFor();
     await p.getByText('Loading requests',{exact:true}).first().waitFor({state:'hidden',timeout:20000});
     assert.equal(await dock.getByRole('button',{name:'Ask Ivi',exact:true}).count(),1);assert.equal(await p.locator('header').getByRole('button',{name:'Ask Ivi',exact:true}).count(),0);
     assert.equal(await p.getByRole('button',{name:'Go back',exact:true}).textContent(),'');
     const title=p.locator('header').getByRole('heading',{name:'Requests',exact:true});await title.waitFor();await p.waitForTimeout(400);const titleBox=await title.boundingBox();assert.ok(Math.abs(titleBox.x+titleBox.width/2-width/2)<3,JSON.stringify(titleBox));const demoBox=await p.getByRole('button',{name:'Demo controls'}).boundingBox();assert.ok(titleBox.y>=demoBox.y+demoBox.height-1,JSON.stringify({titleBox,demoBox}));await capture('desktop-secondary');await p.getByRole('button',{name:'Go back',exact:true}).click();await p.waitForURL('**/');
    }else{
     assert.equal(await dock.getByRole('button',{name:'Ask Ivi',exact:true}).count(),1);await capture('stable-tablet-dock');
    }
   }
   assert.equal(errors.length,0);results.push({width,theme,pass:true});console.log(width,theme,'PASS');
  }catch(e){await capture('FAIL');results.push({width,theme,error:e.message});console.log(width,theme,'FAIL',e.message);}
  finally{await c.close();fs.writeFileSync(output+'/report.json',JSON.stringify(results,null,2));}
 }
 await browser.close();if(results.some(x=>!x.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
