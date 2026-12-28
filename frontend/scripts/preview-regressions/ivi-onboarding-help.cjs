// Native fixture is explicitly restricted to :4568; intercept its document and assets
// in this isolated browser, forwarding only to the candidate loopback preview.
const fixtureOrigin='http://127.0.0.1:4568';
const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),assert=require('assert/strict'),fs=require('fs');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR;
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);fs.mkdirSync(output,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});try{
 for(const width of [320,390,1536]){
 const p=await b.newPage({viewport:{width,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
 await p.context().addCookies([{name:'ivisit-native-fixture',value:'onboarding_fresh',url:fixtureOrigin}]);
 await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==fixtureOrigin||r.request().method()!=='GET')return r.abort();try{const response=await r.fetch({url:origin+u.pathname+u.search});return await r.fulfill({response});}catch{await r.abort().catch(()=>{});}});
 await p.goto(fixtureOrigin+'/onboarding');
 const next=p.getByRole('button',{name:'Continue',exact:true});
 await p.getByRole('heading',{name:'Tell us who you represent'}).waitFor();
 await p.getByRole('button',{name:'Hospital',exact:true}).click();await next.click();
 await p.getByRole('heading',{name:'Find your organization'}).waitFor();
 await p.getByRole('button',{name:'Register new',exact:true}).click();await p.locator('#organization-name').fill('Synthetic Ivi Hospital');
 await p.getByRole('button',{name:'Ask Ivi',exact:true}).click();
 await p.getByRole('button',{name:'What documents do I need?',exact:true}).click();
 await p.getByText(/PDF, JPG or PNG/).waitFor();
 assert.equal(await p.locator('#organization-name').isVisible(),false);await p.screenshot({path:output+'/'+width+'.png'});
 await p.getByRole('button',{name:'Return to registration'}).click();
 assert.equal(await p.locator('#organization-name').inputValue(),'Synthetic Ivi Hospital');
 console.log(width,'contextual help and unfinished input preserved');await p.close();
 }
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
