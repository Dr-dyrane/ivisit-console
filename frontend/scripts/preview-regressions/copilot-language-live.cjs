const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),fs=require('fs'),assert=require('assert/strict');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR,bridge='http://127.0.0.1:4901/ivi-intent';
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});
 for(const [width,theme,role] of [[390,'dark','org_admin'],[1536,'light','dispatcher']]){
  const c=await browser.newContext({viewport:{width,height:800},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
  await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
  await c.route('**/*',async r=>r.request().url()===bridge||new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const p=await c.newPage(),requests=[];
  p.on('response',r=>{if(r.url()===bridge&&r.request().method()==='POST')requests.push(r)});
  const ask=async q=>{await p.getByLabel('Ask a question',{exact:true}).fill(q);await p.getByRole('button',{name:'Send message'}).click();};
  try{
    await p.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:120000});await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('section.console-demo-panel select').first().selectOption(role);await p.waitForTimeout(700);if(await p.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true')await p.getByRole('button',{name:'Demo controls'}).click();
    await p.getByRole('button',{name:'Ask Ivi',exact:true}).first().click();
    await ask('How can our facility join the network?');
    if(role==='org_admin'){await p.getByRole('region',{name:'Workflow guide'}).waitFor({timeout:20000});assert.match(await p.getByRole('region',{name:'Workflow guide'}).innerText(),/Add a hospital/);}
    else{await p.getByText('Access unavailable',{exact:true}).waitFor({timeout:20000});assert.equal(await p.getByRole('button',{name:'Start here'}).count(),0);}
    assert.equal(requests.length,1);assert.equal(requests[0].status(),200);
    await p.screenshot({path:output+'/'+width+'-live-openai.png'});
    if(role==='org_admin'){await p.setViewportSize({width:820,height:900});await p.getByRole('region',{name:'Workflow guide'}).waitFor();await p.screenshot({path:output+'/820-live-resize.png'});}
    console.log(width,role,'PASS real OpenAI and role-scoped render');
  }catch(e){console.log(width,role,'FAIL',e.message);await p.screenshot({path:output+'/'+width+'-failure.png'});process.exitCode=1;}
  finally{await c.close();}
 }await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
