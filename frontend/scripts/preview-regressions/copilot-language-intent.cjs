const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),fs=require('fs'),assert=require('assert/strict');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR,bridge='http://127.0.0.1:4901/ivi-intent';
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});
 for(const [width,theme,role] of [[320,'light','dispatcher'],[390,'dark','org_admin'],[820,'light','org_admin'],[1024,'dark','admin'],[1536,'light','org_admin']]){
  const c=await browser.newContext({viewport:{width,height:800},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
  await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
  let calls=0,mode='fixture';
  await c.route('**/*',async r=>{
   if(r.request().url()===bridge){
    if(mode==='actual-fallback')return r.continue();
    if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:{'access-control-allow-origin':origin,'access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type,x-ivi-preview'}});
    calls++;const payload=r.request().postDataJSON();assert.deepEqual(Object.keys(payload).sort(),['activeGroup','activeTopic','context','question']);assert.ok(payload.question.length<=160);
    const guide=payload.question.includes('facility');
    const intent=guide?{kind:'guide',topic:'add-hospital',action:'none',group:'auto',ordinal:-1}:{kind:'review',topic:'none',action:'oldest',group:'requests',ordinal:-1};
    return r.fulfill({status:200,headers:{'content-type':'application/x-ndjson','access-control-allow-origin':origin},body:JSON.stringify({type:'progress',stage:'interpreting'})+'\n'+JSON.stringify({type:'intent',intent})+'\n'});
   }
   return new URL(r.request().url()).origin!==origin?r.abort():r.continue();
  });
  const p=await c.newPage();p.on('pageerror',e=>console.log('PAGE ERROR',e.message));
  const ask=async q=>{await p.getByLabel('Ask a question',{exact:true}).fill(q);await p.getByRole('button',{name:'Send message'}).click();};
  const capture=async label=>{await p.waitForTimeout(150);await p.screenshot({path:output+'/'+width+'-'+label+'.png'});};
  try{
   await p.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:120000});await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('section.console-demo-panel select').first().selectOption(role);await p.waitForTimeout(700);if(await p.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true')await p.getByRole('button',{name:'Demo controls'}).click();
   await p.getByRole('button',{name:'Ask Ivi',exact:true}).first().click();
   await ask('How can our facility join the network?');
   if(role==='org_admin'){await p.getByRole('region',{name:'Workflow guide'}).waitFor();assert.match(await p.getByRole('region',{name:'Workflow guide'}).innerText(),/Add a hospital/);}
   else{await p.getByText('Access unavailable',{exact:true}).waitFor();assert.equal(await p.getByRole('button',{name:'Start here'}).count(),0);}
   assert.equal(calls,1);await capture('guide');
   await p.getByRole('button',{name:'History',exact:true}).click();const newChat=p.getByRole('button',{name:/new chat/i}).first();await newChat.click();await p.waitForTimeout(300);if(!await p.getByRole('button',{name:'Review today',exact:true}).count()){console.log(width,role,'PASS guide permission; Today review unavailable for role');continue;}await p.getByRole('button',{name:'Review today',exact:true}).click();await p.getByRole('button',{name:'Hide review',exact:true}).waitFor();
   await ask('Which requests arrived before the others?');const panel=p.getByRole('region',{name:'Ivi request conversation'});await panel.waitFor();await p.getByText('Checking requests',{exact:true}).waitFor({state:'hidden'});
   await p.waitForTimeout(250);assert.match(await panel.innerText(),/was created first|Earliest-created requests|Queue clear|Access unavailable|Partial coverage|The queue changed/);assert.equal(calls,2);await capture('review');
   mode='actual-fallback';await ask('Compare the first arrivals for me');await p.getByText('Ivi is using verified guidance',{exact:true}).waitFor();await capture('fallback');
   console.log(width,role,'PASS (fixture model + real unavailable fallback)');
  }catch(e){console.log(width,role,'FAIL',e.message);await capture('failure');process.exitCode=1;}
  finally{await c.close();}
 }await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
