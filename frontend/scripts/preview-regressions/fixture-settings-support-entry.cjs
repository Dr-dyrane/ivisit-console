const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const runtime=require('./browser-runtime.cjs');
const {validateBuild}=require('../preview-artifact-gate.cjs');
const root=process.env.PREVIEW_BUILD_DIR,out=process.env.PREVIEW_EVIDENCE_DIR,origin='http://127.0.0.1:4568',serve=process.env.PREVIEW_SERVE_URL;
assert.ok(root&&out&&/^http:\/\/127\.0\.0\.1:\d+$/.test(serve||''),'Set PREVIEW_BUILD_DIR, PREVIEW_EVIDENCE_DIR and PREVIEW_SERVE_URL (loopback only)');
fs.mkdirSync(out,{recursive:true});
(async()=>{const stamp=validateBuild(root);assert.deepEqual(await(await fetch(serve+'/ivisit-preview-build.json')).json(),stamp);const browser=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});const results=[];
async function run(width,theme,role){const c=await browser.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));const r={width,theme,role,failures:[]};
try{await c.addCookies([{name:'ivisit-native-fixture',value:role,url:origin},{name:'ivisit-native-domain-count',value:'12',url:origin}]);await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);await c.route('**/*',async route=>{const u=route.request().url();if(new URL(u).origin!==origin)return route.abort();try{return await route.fulfill({response:await route.fetch({url:u.replace(origin,serve),maxRedirects:0,maxRetries:2})});}catch(e){try{await route.abort()}catch{}}});
await p.goto(origin+'/settings');await p.waitForFunction(role=>window.__ivisitNativeFixture?.identity?.persona===role,role);
const security=p.getByRole('button',{name:'Security and help',exact:true});await security.click();const support=p.getByRole('button',{name:/^Support/}).first();
if(role==='viewer'){assert.ok(await support.isDisabled());await p.goto(origin+'/support-tickets?add=true&from=settings');await p.waitForTimeout(700);assert.equal(await p.locator('[data-support-crud]').count(),0);}
else{
 await support.click();await p.locator('[data-support-crud="create"]').waitFor();await p.waitForFunction(()=>document.activeElement?.id==='support-subject');
 assert.equal(await p.locator('form[data-support-crud] input, form[data-support-crud] textarea').count(),1);await p.locator('#support-subject').fill('Synthetic settings support request');await p.getByRole('button',{name:'Continue',exact:true}).click();await p.waitForFunction(()=>document.activeElement?.id==='support-message');
 await p.locator('#support-message').fill('Fictional test message');await p.getByRole('button',{name:'Continue',exact:true}).click();await p.getByRole('radio',{name:'Technical',exact:true}).click();await p.getByRole('button',{name:'Continue',exact:true}).click();await p.getByRole('radio',{name:'High',exact:true}).click();assert.ok(await p.getByRole('button',{name:'Create request',exact:true}).isEnabled());await p.screenshot({path:out+'/'+width+'-'+theme+'-'+role+'-settings-support-create-final-step.png'});}
assert.equal(errors.length,0);
}catch(e){r.failures.push(e.message,...errors);await p.screenshot({path:out+'/'+width+'-'+theme+'-'+role+'-settings-support-FAIL.png'}).catch(()=>{});}
finally{await p.unrouteAll({behavior:'ignoreErrors'});await c.close()}
return r;
}
try{for(const width of [390,820,1024,1280,1536])for(const theme of ['light','dark']){const batch=await Promise.all(['admin','org_admin','doctor','viewer'].map(role=>run(width,theme,role)));results.push(...batch);console.log(width,theme,batch.map(r=>[r.role,r.failures]));fs.writeFileSync(out+'/settings-support-crud-report.json',JSON.stringify(results,null,2));}}finally{await browser.close()};console.log(results.length,'checks',results.filter(r=>r.failures.length).length,'failing');if(results.some(r=>r.failures.length))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1})
