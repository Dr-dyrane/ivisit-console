const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),fs=require('fs'),assert=require('assert/strict');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR;
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);fs.mkdirSync(output,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});
 try {
 const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 const p=await c.newPage();await p.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:90000});
 await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('section.console-demo-panel select').first().selectOption('dispatcher');await p.waitForTimeout(700);
 if(await p.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true')await p.getByRole('button',{name:'Demo controls'}).click();
 await p.getByRole('button',{name:'Ask Ivi',exact:true}).first().click();
 const ask=async(q)=>{await p.getByLabel('Ask a question',{exact:true}).fill(q);await p.getByRole('button',{name:'Send message'}).click();};
 await ask('Dispatch an ambulance');
 const panel=p.getByRole('region',{name:'Prepare responder offer'});
 await panel.waitFor();await p.getByText('Choose an ambulance request',{exact:true}).waitFor();
 await p.waitForTimeout(1200);console.log('queue',await panel.innerText());await p.screenshot({path:output+'/queue.png'});
 await panel.getByRole('button',{name:/REQ-RIDE1/}).click();
 await p.getByText('Review the offer',{exact:true}).waitFor();await p.screenshot({path:output+'/review.png'});
 await p.getByRole('button',{name:'Confirm and send offer'}).click();
 await p.getByText('Responder offer sent',{exact:true}).waitFor();
 await p.getByText('Awaiting responder acceptance',{exact:true}).waitFor();
 await p.screenshot({path:output+'/receipt.png'});console.log('confirmed offer');
 } finally {await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
