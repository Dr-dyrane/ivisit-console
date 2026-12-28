const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),fs=require('fs'),assert=require('assert/strict');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR;
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});
 for(const [width,theme] of [[320,'light'],[390,'dark'],[820,'light'],[1024,'dark'],[1536,'light']].filter(([w])=>!process.env.PREVIEW_QUICK||w===390)){
 const c=await browser.newContext({viewport:{width,height:844},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
 await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
 await c.route('**/*',r=>new URL(r.request().url()).origin!==origin?r.abort():r.continue());
 const p=await c.newPage();p.on('pageerror',e=>console.log('PAGE ERROR',e.message));
 const capture=async label=>{await p.waitForTimeout(200);await p.screenshot({path:output+'/'+width+'-'+label+'.png'});};
 const ask=async q=>{await p.getByLabel('Ask a question',{exact:true}).fill(q);await p.getByRole('button',{name:'Send message'}).click();};
 try{
 await p.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:120000});await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('section.console-demo-panel select').first().selectOption('org_admin');await p.waitForTimeout(800);if(await p.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true')await p.getByRole('button',{name:'Demo controls'}).click();await p.getByRole('button',{name:'Ask Ivi',exact:true}).first().click();await p.getByRole('button',{name:'Review today',exact:true}).click();await p.getByRole('button',{name:'Hide review',exact:true}).waitFor();await p.getByRole('button',{name:'Hide review',exact:true}).click();await p.getByRole('button',{name:'Review today',exact:true}).click();await p.getByRole('button',{name:'Hide review',exact:true}).waitFor();await capture('today');
 await ask('Which of those two came in first?');const panel=p.getByRole('region',{name:'Ivi request conversation'});await panel.waitFor();await p.getByText('Checking requests',{exact:false}).waitFor({state:'hidden'});assert.match(await panel.innerText(),/was created first|Earliest-created requests/);console.log(width,await panel.innerText());await capture('oldest');
 if((await panel.innerText()).includes('tied')){await ask('Tell me about the first one');await p.getByText('Checking requests',{exact:false}).waitFor({state:'hidden'});}
 await ask('Why?');await p.getByText('Checking requests',{exact:false}).waitFor({state:'hidden'});assert.match(await panel.innerText(),/does not explain why/);console.log(width,'WHY',await panel.innerText());await capture('why');
 await ask('Show the rest.');await p.getByText('Checking requests',{exact:false}).waitFor({state:'hidden'});assert.match(await panel.innerText(),/1 other request/);console.log(width,'REST',await panel.innerText());await capture('other');
 await ask('Open the first one');await p.waitForTimeout(1800);console.log(width,'OPEN',p.url());await capture('opened');
 assert.match(p.url(),/\/emergencies\?id=/);await p.goBack();await panel.waitFor({timeout:15000});await capture('back');await ask('Assign a unit');await p.getByText('Checking requests',{exact:false}).waitFor({state:'hidden'});assert.match(await panel.innerText(),/no assignment has been made/);await capture('handoff');
 if(width===390){await p.setViewportSize({width:1536,height:844});await panel.waitFor();assert.match(await panel.innerText(),/no assignment has been made/);await p.setViewportSize({width:390,height:844});await panel.waitFor();}
 }catch(e){console.log(width,'FAIL',e.message);await capture('fail');process.exitCode=1;}
 finally{await c.close();}
 }await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
