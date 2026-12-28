const {chromium}=require('playwright');
const runtime=require('./browser-runtime.cjs');
const fs=require('fs'),assert=require('assert/strict');
const output=process.env.PREVIEW_EVIDENCE_DIR;
const origin=process.env.PREVIEW_SERVE_URL;
assert.ok(output&&/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||''),'Set loopback PREVIEW_SERVE_URL and PREVIEW_EVIDENCE_DIR');
fs.mkdirSync(output,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args}); const results=[];
for(const width of [390,820,1024,1280,1536])for(const theme of ['light','dark']){
  const c=await browser.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
  await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
  await c.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin)return r.abort();return r.continue()});
  const p=await c.newPage(); const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const result={width,theme,errors,failures:[]};
  try{
    await p.goto(origin+'/hospitals',{timeout:60000});await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('section.console-demo-panel select').first().selectOption('org_admin');await p.waitForTimeout(800);
    if(await p.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true') await p.getByRole('button',{name:'Demo controls'}).click();await p.getByRole('button',{name:'Open account menu',exact:true}).first().click({timeout:15000});
    await p.getByRole('button',{name:'Ask Ivi',exact:true}).click({timeout:15000});
    await p.getByRole('heading',{name:'What would you like to do?'}).waitFor({timeout:15000});
    await p.getByRole('button',{name:'Browse guides',exact:true}).click();await p.waitForTimeout(650);assert.equal(await p.getByRole('button',{name:/^See more/}).count(),1);result.topics=await p.locator('[aria-label="Ask Ivi"]').innerText();
    await p.screenshot({path:output+'/'+width+'-'+theme+'-guide.png'});
    await p.getByLabel('Ask a question',{exact:true}).fill('How do I add a hospital?');
    await p.getByRole('button',{name:'Send message'}).click();
    await p.getByText('Step 1 of 3',{exact:true}).waitFor();
    await p.getByRole('button',{name:'Continue',exact:true}).click();
    await p.getByText('Step 2 of 3',{exact:true}).waitFor();
    await p.waitForTimeout(500);await p.screenshot({path:output+'/'+width+'-'+theme+'-step.png'});assert.equal(await p.locator('[data-workflow-progress=bar]').count(),1);
    assert.equal(await p.getByText('Review and submit',{exact:true}).count(),0);
    const card=await p.locator('[aria-label="Workflow guide"]').boundingBox();
    assert.ok(card && card.x>=-1 && card.x+card.width<=width+1);
    await p.getByRole('button',{name:'Open facilities',exact:true}).click();
    await p.waitForFunction(()=>!document.querySelector('[aria-label="Workflow guide"]'));
    assert.equal(new URL(p.url()).pathname,'/hospitals');
    assert.equal(errors.length,0,errors.join('; '));
  }catch(e){result.failures.push(e.message);await p.screenshot({path:output+'/'+width+'-'+theme+'-FAIL.png'}).catch(()=>{});}
  results.push(result);console.log(width,theme,result.failures.length?'FAIL '+result.failures.join('; '):'PASS');fs.writeFileSync(output+'/report.json',JSON.stringify(results,null,2)); await c.close();
}
await browser.close(); if(results.some(x=>x.failures.length))process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1});
