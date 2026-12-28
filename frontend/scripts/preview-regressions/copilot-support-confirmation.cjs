const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),fs=require('fs'),assert=require('assert/strict');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR;
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});
 for(const [width,theme] of [[390,'dark'],[1536,'light']]){
 const c=await browser.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
 await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
 await c.route('**/*',r=>new URL(r.request().url()).origin!==origin?r.abort():r.continue());
 const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const role=async value=>{await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('section.console-demo-panel select').first().selectOption(value);await Promise.race([p.waitForURL("**/",{timeout:15000}),p.getByRole("button",{name:"Go to Today"}).waitFor({timeout:15000})]);if(await p.getByRole("button",{name:"Go to Today"}).isVisible())await p.getByRole("button",{name:"Go to Today"}).click();await p.waitForTimeout(800);if(await p.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true')await p.getByRole('button',{name:'Demo controls'}).click();};
 const guide=async()=>{await p.getByRole('button',{name:'Open account menu',exact:true}).first().click();await p.getByRole('dialog',{name:'Navigation'}).getByRole('button',{name:'Ask Ivi',exact:true}).click();await p.getByLabel('Ask a question',{exact:true}).fill('How do I create a support request?');await p.getByRole('button',{name:'Send message'}).click();};
 try{
 await p.goto(origin+'/hospitals',{timeout:60000});await role('org_admin');await guide();await p.getByRole('button',{name:'Create here'}).click();
 await p.getByLabel('Subject',{exact:true}).fill('Synthetic cancelled request');await p.getByRole('button',{name:'Cancel request'}).click();await p.getByRole('button',{name:'Create here'}).click();assert.equal(await p.getByLabel('Subject',{exact:true}).inputValue(),'');
 await p.getByLabel('Subject',{exact:true}).fill('Synthetic Copilot request');await p.getByRole('button',{name:'Continue',exact:true}).click();
 await p.getByLabel('Message',{exact:true}).fill('Synthetic UI verification only.');await p.getByRole('button',{name:'Continue',exact:true}).click();
 await p.getByRole('button',{name:'Technical'}).click();await p.getByRole('button',{name:'Normal'}).click();await p.getByRole('heading',{name:'Review your request'}).waitFor();
 await p.waitForTimeout(650);await p.screenshot({path:output+'/'+width+'-'+theme+'-review.png'});
 await p.getByRole('button',{name:'Confirm and send'}).click();await p.getByRole('heading',{name:'Request created'}).waitFor({timeout:20000});
 await p.waitForTimeout(650);await p.screenshot({path:output+'/'+width+'-'+theme+'-receipt.png'});await p.getByRole('button',{name:'Open Support'}).click();await p.waitForURL('**/support-tickets');await p.getByText('Synthetic Copilot request',{exact:true}).first().waitFor({timeout:10000});
 await p.screenshot({path:output+'/'+width+'-'+theme+'-readback.png'});await role('dispatcher');await guide();assert.equal(await p.getByRole('button',{name:'Create here'}).count(),0);await p.screenshot({path:output+'/'+width+'-'+theme+'-denial.png'});assert.equal(errors.length,0);console.log(width,theme,'PASS');
 }catch(error){await p.screenshot({path:output+'/'+width+'-'+theme+'-FAIL.png'});throw error;}finally{await c.close();}
 }await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
