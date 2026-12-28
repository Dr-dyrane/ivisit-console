const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),fs=require('fs'),assert=require('assert/strict');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR,bridge='http://127.0.0.1:4901/ivi-intent';
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);fs.mkdirSync(output,{recursive:true});
const scenarios=[[320,'light','viewer'],[390,'dark','dispatcher'],[768,'light','doctor'],[820,'dark','org_admin'],[1024,'light','sponsor'],[1536,'light','admin']];
(async()=>{
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});
 const report=[];
 for(const [width,theme,role] of scenarios.filter(([, ,role])=>!process.env.IVI_TEST_ROLE||role===process.env.IVI_TEST_ROLE)){
  const c=await browser.newContext({viewport:{width,height:844},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
  await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
  let modelCalls=0,mode='unavailable',interrupted=false;
  await c.route('**/*',async r=>{
    if(r.request().url()===bridge){
      if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:{'access-control-allow-origin':origin,'access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type,x-ivi-preview'}});
      modelCalls++;
      if(mode==='delay'){await new Promise(resolve=>setTimeout(resolve,1800));interrupted=true;return r.fulfill({status:200,headers:{'content-type':'application/x-ndjson','access-control-allow-origin':origin},body:JSON.stringify({type:'intent',intent:{kind:'guide',topic:'support',action:'none',group:'auto',ordinal:-1}})+'\n'}).catch(()=>{});}
      return r.fulfill({status:503,headers:{'access-control-allow-origin':origin},body:'Unavailable'});
    }
    return new URL(r.request().url()).origin===origin?r.continue():r.abort();
  });
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  const result={width,theme,role,checks:[]};
  const ask=async q=>{await p.getByLabel('Ask a question',{exact:true}).fill(q);await p.getByRole('button',{name:'Send message'}).click();};
  const guide=p.getByRole('region',{name:'Workflow guide'});
  const latest=()=>p.getByRole('region',{name:'Ivi conversation'});
  try{
    await p.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:120000});await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('section.console-demo-panel select').first().selectOption(role);await p.waitForTimeout(700);if(await p.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true')await p.getByRole('button',{name:'Demo controls'}).click();
    await p.getByRole('button',{name:'Ask Ivi',exact:true}).first().click();
    await ask('What can I do?');await p.getByText('What you can do',{exact:true}).waitFor();
    assert.equal(await p.getByText('Available to you',{exact:true}).count(),0);
    assert.ok(await p.getByRole('button',{name:'Find account settings',exact:true}).count()||await p.getByRole('button',{name:/^See more/}).count());
    assert.equal(await p.getByRole('region',{name:'Ask Ivi'}).locator('[data-workflow-row-kind="actionable"]').count()<=5,true);
    result.checks.push('role capabilities and maximum four choices');
    await ask('I need to add an ambulance');
    if(role==='org_admin'){
      await guide.waitFor();assert.match(await guide.innerText(),/Review hospital ambulances/);
      await ask('What should I do next?');await guide.getByText('Step 2 of 3').waitFor();result.checks.push('fleet next step');
    }else{
      await p.getByText('Access unavailable',{exact:true}).last().waitFor();
      await ask('Why not?');await p.getByRole('status').filter({hasText:'Access unavailable'}).waitFor();
      result.checks.push('fleet permission and contextual explanation');
    }
    await ask('What can I do instead?');await p.getByRole('status').filter({hasText:'What you can do'}).waitFor();
    if(['admin','org_admin','dispatcher'].includes(role)){
      await p.getByRole('button',{name:'Dispatch an ambulance',exact:true}).waitFor();
      await ask('How do I dispatch an ambulance?');await guide.getByText('Step 1 of 3').waitFor();
      await ask('What should I do next?');await guide.getByText('Check readiness',{exact:true}).waitFor();
      await ask('Go back a step');await guide.getByText('Choose the request',{exact:true}).waitFor();
      await ask('Can you do it for me?');await p.getByRole('region',{name:'Prepare responder offer'}).waitFor();await p.getByRole('button',{name:'Cancel offer'}).click();
      assert.ok(new URL(p.url()).pathname==='/');assert.ok(await guide.locator('[data-visual-role=workflow-primary]').count()<=1);
      result.checks.push('dispatch steps, reverse and gated draft cancellation');
    }else{
      assert.equal(await p.getByRole('button',{name:'Dispatch an ambulance',exact:true}).count(),0);
      await ask('How do I dispatch an ambulance?');await p.getByRole('status').filter({hasText:'Access unavailable'}).waitFor();
      result.checks.push('dispatch denied');
    }
    // A factual language outage and a late response after Stop are deliberately injected.
    await ask('Where does the moon keep its keys?');await p.getByText('Language assistance is unavailable. Choose a verified guide below.',{exact:true}).waitFor();result.checks.push('outage fallback');
    mode='delay';await ask('Would a blue cloud manage this task?');await p.getByRole('button',{name:'Stop',exact:true}).waitFor();await p.getByRole('button',{name:'Stop',exact:true}).click();
    await p.waitForTimeout(2100);assert.equal(await guide.count(),0);assert.ok(interrupted);result.checks.push('stop invalidates delayed model response');
    assert.equal(modelCalls,2);assert.equal(errors.length,0,errors.join(';'));
    if(role==='admin'){
      await p.getByRole('button',{name:'Demo controls'}).click();
      await p.locator('section.console-demo-panel select').first().selectOption('viewer');
      await p.waitForTimeout(700);
      if(await p.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true')await p.getByRole('button',{name:'Demo controls'}).click();
      await p.getByRole('button',{name:'Ask Ivi',exact:true}).first().click();
      assert.equal(await p.getByText('Would a blue cloud manage this task?',{exact:true}).count(),0);
      await ask('How do I dispatch an ambulance?');await p.getByRole('status').filter({hasText:'Access unavailable'}).waitFor();
      result.checks.push('role switch closes old conversation and revokes dispatch');
    }
    await p.screenshot({path:output+'/'+width+'-'+role+'.png'});console.log(width,role,'PASS',result.checks.length);
  }catch(e){result.error=e.message;console.error(width,role,'FAIL',e.message);await p.screenshot({path:output+'/'+width+'-'+role+'-FAIL.png'}).catch(()=>{});process.exitCode=1;}
  finally{report.push(result);fs.writeFileSync(output+'/report.json',JSON.stringify(report,null,2));await c.close();}
 }await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
