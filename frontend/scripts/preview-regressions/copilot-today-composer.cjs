const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),fs=require('fs'),assert=require('assert/strict');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR;
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});
 const results=[];
 for(const [width,theme] of [[390,'dark'],[1536,'light']]){
 const c=await browser.newContext({viewport:{width,height:844},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
 await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
 await c.route('**/*',r=>new URL(r.request().url()).origin!==origin?r.abort():r.continue());
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const role=async value=>{await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('section.console-demo-panel select').first().selectOption(value);await p.waitForTimeout(800);if(await p.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true')await p.getByRole('button',{name:'Demo controls'}).click();};
 const capture=async label=>{await p.waitForTimeout(350);await p.screenshot({path:output+'/'+width+'-'+theme+'-'+label+'.png'});};
 const reopen=async value=>{await p.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:120000});await role(value);await p.getByRole('button',{name:'Explain today',exact:true}).first().click({timeout:20000});await p.getByLabel('Ask a question',{exact:true}).waitFor();};
 const ask=async q=>{await p.getByLabel('Ask a question',{exact:true}).fill(q);await p.getByRole('button',{name:'Find guidance'}).click();};
 try{
 await reopen('org_admin');await capture('context-composer');
 const composer=p.locator('[data-copilot-composer]');
 const geom=await composer.boundingBox();assert.ok(geom.y+geom.height<=844&&geom.y>400,JSON.stringify(geom));
 await p.getByLabel('Ask a question',{exact:true}).focus();
 const single=await p.getByLabel('Ask a question',{exact:true}).boundingBox();await p.getByLabel('Ask a question',{exact:true}).fill('First line\nSecond line\nThird line');await p.waitForTimeout(100);const grown=await p.getByLabel('Ask a question',{exact:true}).boundingBox();assert.ok(grown.height>single.height,JSON.stringify({single,grown}));await p.getByLabel('Ask a question',{exact:true}).fill('');
 if(width===390){await p.setViewportSize({width,height:500});await p.waitForTimeout(500);const short=await composer.boundingBox();assert.ok(short.y+short.height<=501,JSON.stringify(short));await capture('short-keyboard-viewport');await p.setViewportSize({width,height:844});}
 await ask('I want to add a hospital');await p.getByLabel('Search hospitals',{exact:true}).waitFor();await capture('hospital');
 await reopen('org_admin');await ask('How do I add a hospital?');await p.getByRole('button',{name:'Start here'}).waitFor();assert.equal(await p.getByLabel('Search hospitals',{exact:true}).count(),0);await capture('guide');
 const conversation=p.getByRole('region',{name:'Copilot conversation'});await conversation.getByText('How do I add a hospital?',{exact:true}).waitFor();await p.getByLabel('Ask a question',{exact:true}).fill('How do I find account settings?');await p.getByLabel('Ask a question',{exact:true}).press('Enter');await conversation.getByText('How do I find account settings?',{exact:true}).waitFor();await conversation.getByText('How do I add a hospital?',{exact:true}).waitFor();await conversation.getByText('Open Settings',{exact:true}).first().waitFor();await capture('conversation-followup');
 await reopen('org_admin');await ask('I want to create a support ticket');await p.getByText('What can we help with?',{exact:true}).waitFor({timeout:10000});await capture('support');
 await reopen('dispatcher');await ask('I want to add a hospital');await p.getByText(/A verified organization administrator must register the hospital/).waitFor();assert.equal(await p.getByLabel('Search hospitals',{exact:true}).count(),0);await capture('denial-hospital');
 await reopen('dispatcher');await ask('I want to create a support ticket');await p.getByText(/Only platform administrators, organization administrators and providers/).waitFor();assert.equal(await p.getByRole('button',{name:'Create here',exact:true}).count(),0);await capture('denial-support');
 await reopen('admin');await ask('I want to add a hospital');await p.getByText(/A verified organization administrator must register the hospital/).waitFor();assert.equal(await p.getByRole('button',{name:'Start here',exact:true}).count(),0);await capture('denial-platform-admin');
 await p.getByLabel('Ask a question',{exact:true}).fill('delete every patient');await p.getByRole('button',{name:'Find guidance'}).click();await p.getByText('No verified guide matched. Choose an available topic below.',{exact:true}).waitFor();await capture('unknown-intent');
 assert.equal(errors.length,0);results.push({width,theme,pass:true});console.log(width,theme,'PASS');
 }catch(error){await capture('FAIL');results.push({width,theme,error:error.message});console.log(width,theme,'FAIL',error.message);}
 finally{await c.close();fs.writeFileSync(output+'/report.json',JSON.stringify(results,null,2));}
 }await browser.close();if(results.some(x=>!x.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});

