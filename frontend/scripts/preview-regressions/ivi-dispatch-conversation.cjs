const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),fs=require('fs'),assert=require('assert/strict');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR;
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);
fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});
 const results=[];
 for(const [width,role] of [[390,'dispatcher'],[1536,'dispatcher'],[390,'viewer']]){
  const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const ask=async q=>{await page.getByLabel('Ask a question',{exact:true}).fill(q);await page.getByRole('button',{name:'Send message'}).click();};
  const record={width,role,checks:[]};
  try{
   await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:90000});
   await page.getByRole('button',{name:'Demo controls'}).click();
   await page.locator('section.console-demo-panel select').first().selectOption(role);
   await page.waitForTimeout(700);
   if(await page.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true')await page.getByRole('button',{name:'Demo controls'}).click();
   await page.getByRole('button',{name:'Ask Ivi',exact:true}).first().click();
   await ask('Could you show me the dispatch queue?');
   const panel=page.getByRole('region',{name:'Ivi request conversation'});
   await panel.waitFor();
   if(role==='viewer'){
    await panel.getByText('Access unavailable',{exact:true}).waitFor();
    assert.equal(await panel.getByRole('button',{name:/REQ-RIDE1/}).count(),0);
    record.checks.push('viewer denied without data');
   }else{
    await panel.getByText('Dispatch queue',{exact:true}).waitFor();
    await panel.getByRole('button',{name:/REQ-RIDE1/}).waitFor();
    record.checks.push('natural language queue and exact ride identity');
    await ask('What about the first one?');
    await panel.getByText(/passed the readiness check. No offer was sent/).waitFor();
    record.checks.push('contextual ordinal and safe read-only readiness');
    await ask('Recheck it');
    await panel.getByText(/passed the readiness check. No offer was sent/).last().waitFor();
    await panel.getByText('Recheck it',{exact:true}).waitFor();
    record.checks.push('selected ride retained across follow-up');
    await ask('Back to the queue');
    await panel.getByText('Dispatch queue',{exact:true}).last().waitFor();
    await panel.getByRole('button',{name:/REQ-RIDE1/}).waitFor();
    record.checks.push('queue refresh preserves conversational history');
    assert.ok(await panel.getByText('What about the first one?',{exact:true}).count());
    assert.equal(await panel.getByRole('button',{name:'Confirm and send offer'}).count(),0);
   }
   assert.deepEqual(errors,[]);
   await page.screenshot({path:output+'/'+width+'-'+role+'.png'});
   console.log(width,role,'PASS',record.checks.length);
  }catch(error){
   record.failure=error.message;process.exitCode=1;
   await page.screenshot({path:output+'/'+width+'-'+role+'-FAIL.png'}).catch(()=>{});
   console.error(width,role,error.message);
  }finally{results.push(record);fs.writeFileSync(output+'/report.json',JSON.stringify(results,null,2));await context.close();}
 }
 await browser.close();
})().catch(error=>{console.error(error);process.exit(1);});
