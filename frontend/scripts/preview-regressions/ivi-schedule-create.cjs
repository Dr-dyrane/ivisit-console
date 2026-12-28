const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),fs=require('fs'),assert=require('assert/strict');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR;
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);fs.mkdirSync(output,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});
 try{
  for(const [width,role] of [[390,'org_admin'],[1536,'viewer']]){
   const c=await b.newContext({viewport:{width,height:844},serviceWorkers:'block'});
   let modelCalls=0;await c.route('**/*',r=>{const url=new URL(r.request().url());if(url.origin===origin)return r.continue();if(url.pathname==='/ivi-intent')modelCalls++;return r.abort();});
   const p=await c.newPage();await p.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:90000});
   await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('section.console-demo-panel select').first().selectOption(role);await p.waitForTimeout(700);
   if(await p.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true')await p.getByRole('button',{name:'Demo controls'}).click();
   await p.getByRole('button',{name:'Ask Ivi',exact:true}).first().click();
   await p.getByLabel('Ask a question',{exact:true}).fill('add shift');await p.getByRole('button',{name:'Send message'}).click();
   const conversation=p.getByRole('region',{name:'Ivi request conversation'});
   if(role==='org_admin'){
    const panel=p.getByRole('region',{name:'Create clinician shift'});
    await panel.getByRole('button',{name:/Northside Hospital/}).click({timeout:30000});
    await panel.getByRole('button',{name:/Demo Dr\. Ada/}).click();
    for(let i=0;i<3;i++)await p.getByRole('button',{name:'Continue',exact:true}).click();
    await panel.getByRole('button',{name:'Unavailable for patient booking',exact:true}).click();
    await p.getByRole('button',{name:'Continue',exact:true}).click();
    await p.screenshot({path:output+'/schedule-review.png'});
    await p.getByRole('button',{name:'Add shift',exact:true}).click();
    const receipt=p.getByRole('region',{name:'Shift creation result'});
    await receipt.getByText('Shift added',{exact:true}).waitFor();
    assert.match(await receipt.innerText(),/Verified in Staff schedules/);console.log('Verified',await receipt.innerText());await p.screenshot({path:output+'/schedule-receipt.png'});
   }else{
     await p.getByText('Access unavailable',{exact:true}).waitFor();assert.match(await p.locator('body').innerText(),/Your current role does not have access/);
     assert.equal(await p.getByRole('region',{name:'Create clinician shift'}).count(),0);
   }
   assert.equal(modelCalls,0);console.log(width,role,'validated');await p.screenshot({path:output+'/'+role+'.png'});await c.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
