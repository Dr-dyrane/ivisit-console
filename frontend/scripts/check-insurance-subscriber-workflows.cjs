const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const origin='http://127.0.0.1:4568',serve=process.env.CANDIDATE_ORIGIN||'http://127.0.0.1:4598',out=process.env.EVIDENCE_DIR||'/tmp/ivisit-insurance-subscriber-crud-evidence';fs.mkdirSync(out,{recursive:true});
const assert=(x,msg)=>{if(!x)throw Error(msg)};
async function run(browser,width,theme,role,name){
 const context=await browser.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});const p=await context.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 try {await context.addCookies([{name:'ivisit-native-fixture',value:role,url:origin},{name:'ivisit-native-domain-count',value:'12',url:origin}]);await context.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);await context.route('**/*',async r=>{const u=r.request().url();if(new URL(u).origin!==origin)return r.abort();return r.fulfill({response:await r.fetch({url:u.replace(origin,serve),maxRedirects:0})});});
 await p.goto(origin+'/'+name);await p.waitForFunction(role=>window.__ivisitNativeFixture?.identity?.persona===role,role);
 const insurance=name==='insurance';const attr=insurance?'data-insurance-workflow-stage':'data-subscriber-workflow-stage';const sel=insurance?'[data-mobile-insurance-row],[data-tablet-record-row],[data-insurance-row]':'[data-mobile-subscription-row],[data-tablet-record-row],[data-subscription-row]';
 if(role!=='admin'){await p.waitForTimeout(700);assert(!await p.locator('['+attr+']').count(),'unapproved role opened workflow');assert(!await p.locator(sel).count(),'unapproved role records exposed');return{pass:true,route:p.url(),errors};}
 await p.locator(sel).first().waitFor({timeout:10000});await p.waitForTimeout(200);
 const stage=()=>p.locator('['+attr+']:visible').last();
 if(width>=1280){const view=p.getByRole('button',{name:insurance?'View policy':'View subscriber',exact:true}).first();await view.click();}
 else if(width>=820){await p.locator('[data-tablet-row-trigger]').first().click();}
 else {await p.locator(sel).first().click();}
 await stage().waitFor({timeout:10000});await p.waitForTimeout(250);
 assert(await stage().getAttribute(attr)==='summary','not summary');
 let initial=await stage().innerText();assert(!/\bSave\b|Welcome email|Policy number|Group number/.test(initial),'details leaked into summary');
 assert(!await stage().locator('input,textarea,[data-canon-hairline]').count(),'edit or hairline present');
 await p.screenshot({path:path.join(out,[name,width,theme,'summary'].join('-')+'.png')});
 await stage().getByRole('button',{name:'View details',exact:true}).click();if(insurance)await stage().getByRole('button',{name:'Member and provider',exact:true}).click();await p.waitForTimeout(200);assert(await stage().getAttribute(attr)===(insurance?'member':'activity'),'drill not opened');
 let detail=await stage().innerText();assert(detail.includes(insurance?'Policy number':'Welcome email'),'evidence missing');
 await p.screenshot({path:path.join(out,[name,width,theme,'detail'].join('-')+'.png')});
 await p.locator('[aria-label="Back to previous step"]:visible').last().click();assert(await stage().getAttribute(attr)===(insurance?'details':'summary'),'Back failed');
 if(insurance){await stage().getByRole('button',{name:'Billing outcomes',exact:true}).click();await p.waitForTimeout(500);assert(await stage().getAttribute(attr)==='billing','billing failed');await p.screenshot({path:path.join(out,[name,width,theme,'billing'].join('-')+'.png')});}
 return {pass:true,initial,detail,errors,overflow:await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)};
 }catch(e){return {pass:false,error:e.message,errors,route:p.url(),body:(await p.locator('body').innerText().catch(()=>'' )).slice(0,700)}}finally{await context.close()}
}
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});const report={};
for(const width of [390,820,1024,1280,1536])for(const theme of ['light','dark']){let k=width+'-'+theme;report[k]=Object.fromEntries(await Promise.all(['insurance','subscriptions'].map(async n=>[n,await run(b,width,theme,'admin',n)])));console.log(k,JSON.stringify(report[k]));}
for(const role of ['org_admin','doctor','dispatcher','viewer']){report[role]=Object.fromEntries(await Promise.all(['insurance','subscriptions'].map(async n=>[n,await run(b,390,'dark',role,n)])));console.log(role,JSON.stringify(report[role]));}
await b.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));if(Object.values(report).some(r=>Object.values(r).some(v=>!v.pass||v.errors?.length||v.overflow)))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1})
