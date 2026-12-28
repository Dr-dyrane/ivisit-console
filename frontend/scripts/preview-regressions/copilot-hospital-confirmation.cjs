const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),fs=require('fs'),assert=require('assert/strict');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR;
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});
 const results=[];
 for(const [width,theme,pathway] of [[390,'dark','new'],[1536,'light','claim']]){
 const c=await browser.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
 await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
 await c.route('**/*',r=>new URL(r.request().url()).origin!==origin?r.abort():r.continue());
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const role=async value=>{await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('section.console-demo-panel select').first().selectOption(value);await p.waitForURL("**/");await p.waitForTimeout(800);if(await p.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true')await p.getByRole('button',{name:'Demo controls'}).click();};
 const guide=async(question='How do I add a hospital?')=>{await p.getByRole('button',{name:'Open account menu',exact:true}).first().click({timeout:20000});await p.getByRole('dialog',{name:'Navigation'}).getByRole('button',{name:'Ask Ivi',exact:true}).click();await p.getByLabel('Ask a question',{exact:true}).fill(question);await p.getByRole('button',{name:'Send message'}).click();};
 const capture=async label=>{await p.waitForTimeout(650);await p.screenshot({path:output+'/'+width+'-'+theme+'-'+label+'.png'});};
 try{
 await p.goto(origin+'/hospitals',{timeout:60000});await role('org_admin');await guide();await p.getByRole('button',{name:'Start here'}).click();
 await p.getByLabel('Search hospitals',{exact:true}).fill('Other Organization Hospital');await p.getByText('This listing cannot be claimed.',{exact:true}).waitFor();assert.ok(await p.getByRole('button',{name:/Other Organization Hospital.*Unavailable/}).isDisabled());await capture('unavailable');
 await p.getByLabel('Search hospitals',{exact:true}).fill('Benevolent');await p.getByRole('button',{name:/Benevolent Hospital.*In your organization/}).waitFor({timeout:15000});await capture('existing');
 await p.getByRole('button',{name:/Benevolent Hospital.*In your organization/}).click();await p.waitForURL('**/hospitals?id=*');await p.getByText('Benevolent Hospital',{exact:true}).first().waitFor();
 await p.goto(origin+'/hospitals');await role('org_admin');await guide('I want to add a hospital');await p.getByLabel('Search hospitals',{exact:true}).waitFor();
 await p.getByLabel('Search hospitals',{exact:true}).fill(pathway==='new'?'Copperleaf Synthetic Hospital':'Riverside');
 if(pathway==='new'){
 await p.getByText('No matching hospitals.',{exact:true}).waitFor();await capture('search');
 await p.getByRole('button',{name:'Register a different hospital'}).click();assert.equal(await p.getByLabel('Legal hospital name').inputValue(),'Copperleaf Synthetic Hospital');
 await p.getByRole('button',{name:'Continue',exact:true}).click();await p.getByLabel('Address',{exact:true}).fill('89 Synthetic Hospital Road');await p.getByRole('button',{name:'Continue',exact:true}).click();
 await p.getByLabel('Latitude',{exact:true}).fill('7.12345');await p.getByLabel('Longitude',{exact:true}).fill('4.54321');await p.getByLabel('I confirm the location coordinates for this demo.').check();await p.getByRole('button',{name:'Continue',exact:true}).click();
 }else{await p.getByRole('button',{name:/Riverside Hospital.*Claim/}).waitFor();await capture('search');await p.getByRole('button',{name:/Riverside Hospital.*Claim/}).click();}
 await p.getByLabel('Registration evidence').setInputFiles({name:'synthetic-evidence.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 synthetic isolated test')});
 await p.getByRole('button',{name:'Review',exact:true}).click();await capture('review');
 await p.getByRole('button',{name:'Submit for review'}).click();await p.getByText(pathway==='new'?'Verification pending':'Ownership claim pending',{exact:true}).waitFor({timeout:15000});await capture('receipt');
 await p.getByRole('button',{name:'Open facilities',exact:true}).click();await p.waitForURL('**/hospitals');if(pathway==='new')await p.getByText('Copperleaf Synthetic Hospital',{exact:true}).first().waitFor({timeout:15000});await capture('readback');
 if(pathway==='claim'){await guide();await p.getByRole('button',{name:'Start here'}).click();await p.getByLabel('Search hospitals').fill('Riverside');await p.getByRole('button',{name:/Riverside Hospital.*Pending review/}).waitFor();await capture('claim-readback');await p.getByRole('button',{name:'Cancel registration'}).click();await p.getByRole('button',{name:'Open facilities',exact:true}).click();}
 await role('admin');await guide();assert.equal(await p.getByRole('button',{name:'Start here'}).count(),0);await capture('denial');assert.equal(errors.length,0);results.push({width,theme,pathway,pass:true});console.log(width,theme,pathway,'PASS');
 }catch(error){await capture('FAIL');results.push({width,theme,pathway,error:error.message});console.log(width,theme,pathway,'FAIL',error.message);}
 finally{await c.close();fs.writeFileSync(output+'/report.json',JSON.stringify(results,null,2));}
 }await browser.close();if(results.some(x=>!x.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
