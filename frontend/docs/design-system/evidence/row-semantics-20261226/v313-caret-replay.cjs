const {chromium}=require('/Users/dyrane/deoset-search/node_modules/playwright');
const assert=require('node:assert/strict');const o='http://127.0.0.1:4703';
(async()=>{const b=await chromium.launch();try{
const cases=[390,768,1024,1280,1440].flatMap(width=>['light','dark'].map(theme=>({width,theme})));
const caret='.lucide-chevron-right,.lucide-arrow-right,[data-row-chevron]';
for(let i=0;i<cases.length;i+=3)await Promise.all(cases.slice(i,i+3).map(async({width,theme})=>{
const p=await b.newPage({viewport:{width,height:900},serviceWorkers:'block',colorScheme:theme,reducedMotion:'reduce'});
try{
await p.route('**/*',r=>new URL(r.request().url()).origin===o&&r.request().method()==='GET'&&!new URL(r.request().url()).pathname.startsWith('/api/')?r.continue():r.abort());await p.addInitScript(theme=>localStorage.setItem('theme',theme),theme);
for(const route of ['/hospitals','/emergencies','/pricing','/notifications','/search']){
await p.goto(o+route);await p.getByRole('button',{name:'Demo controls'}).waitFor({timeout:30000});await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
if(route==='/search'){await p.locator('input[data-search-editor]').waitFor();const recent=p.locator('[data-overview-row]');await recent.first().waitFor();assert.equal(await recent.locator(caret).count(),0);await p.locator('input[data-search-editor]').fill('hospital');await p.waitForTimeout(1200);}
else if(route==='/hospitals')await p.locator('[data-mobile-hospital-row],[data-hospital-row]').first().waitFor();
else if(route==='/emergencies')await p.locator('[data-mobile-request-row],[data-request-row]').first().waitFor();
else if(route==='/pricing')await p.locator('[data-pricing-row],[data-overview-row]').first().waitFor();
else await p.locator('[data-notification-time]').first().waitFor();
const rows=p.locator('[data-overview-row],[data-mobile-hospital-row],[data-mobile-request-row],[data-search-request-row],[data-row-family="record"] [data-workflow-row-kind="actionable"],[data-row-family="navigation"] [data-workflow-row-kind="actionable"],[data-pricing-row],[data-hospital-row],[data-request-row],div:has(>div>div>[data-notification-trailing])').filter({visible:true});
let n=await rows.count();assert.ok(n>0,route+' rendered no records');
const fails=await rows.evaluateAll((es,caret)=>es.filter(e=>[...e.querySelectorAll(caret)].some(s=>s.getBoundingClientRect().width>0&&!s.closest('[data-disclosure-content]')&&!s.closest('button[aria-label^="View details for"],button[aria-label^="Details for"]'))).map(e=>e.innerText),caret);
assert.deepEqual(fails,[],JSON.stringify({width,theme,route,fails}));console.log('PASS',width,theme,route,n,'visible rows');
if(route==='/hospitals'){
await p.locator('[data-mobile-hospital-row],[data-hospital-row]').first().click();const nav=p.locator('[data-row-family="navigation"] [data-workflow-row-kind="actionable"]');await nav.first().waitFor();assert.equal(await nav.locator(caret).count(),0);console.log('PASS',width,theme,'hospital workflow navigation',await nav.count());
}
}
}finally{await p.close()}
}));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
