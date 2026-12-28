const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),fs=require('fs'),assert=require('assert/strict');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR;
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});
 for(const [width,theme,role] of [[390,'dark','dispatcher'],[820,'light','org_admin'],[1536,'light','dispatcher']]){
  const c=await browser.newContext({viewport:{width,height:800},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
  await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
  await c.route('**/*',async r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const p=await c.newPage();
  const ask=async q=>{await p.getByLabel('Ask a question',{exact:true}).fill(q);await p.getByRole('button',{name:'Send message'}).click();};
  try{
    await p.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:120000});await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('section.console-demo-panel select').first().selectOption(role);await p.waitForTimeout(600);if(await p.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true')await p.getByRole('button',{name:'Demo controls'}).click();
    await p.getByRole('button',{name:'Ask Ivi',exact:true}).first().click();
    if(role==='dispatcher'){
      await ask('I need to add an ambulance');await p.getByText('Access unavailable',{exact:true}).waitFor();
      await ask('What can I do?');await p.getByText('What you can do',{exact:true}).waitFor();
      assert.match(await p.getByRole('region',{name:'Ivi conversation'}).innerText(),/ambulance operations/);
      assert.equal(await p.getByRole('button',{name:'Track a live ride'}).count(),1);
      assert.equal(await p.getByRole('button',{name:'Create a support request'}).count(),0);
    } else {
      for (const question of ['How do I add a hospital?','How do I create a support request?']){
        await ask(question);const guide=p.getByRole('region',{name:'Workflow guide'});await guide.waitFor();
        assert.equal(await guide.locator('[data-visual-role=workflow-primary]').count(),1);
        assert.equal(await guide.locator('[data-visual-role=workflow-secondary]').count(),1);
      }
    }
    await p.screenshot({path:output+'/'+width+'-followup.png'});console.log(width,role,'PASS');
  }catch(e){console.error(width,role,'FAIL',e.message);await p.screenshot({path:output+'/'+width+'-failure.png'});process.exitCode=1;}finally{await c.close();}
 }await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
