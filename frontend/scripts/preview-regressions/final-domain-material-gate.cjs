// Exact local synthetic fixture filter/statistics/record presentation checks.
// No mutation or remote requests; run after integrating the final domain fixes.
const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {validateBuild}=require('../preview-artifact-gate.cjs');
const origin='http://127.0.0.1:4568',serve=process.env.REFERENCE_CANDIDATE_ORIGIN||origin;
const root=process.env.REFERENCE_ARTIFACT_ROOT,out=process.env.REFERENCE_OUT;
assert.match(serve,/^http:\/\/127\.0\.0\.1:\d+$/);assert.ok(root&&out);
const stamp=validateBuild(root);
const routes={hospitals:'[data-mobile-hospital-row],[data-hospital-row]',emergencies:'[data-mobile-request-row],[data-request-row]',insurance:'[data-mobile-insurance-row],[data-insurance-row],[data-tablet-record-row]',wallet:'[data-mobile-payment-row],[data-payment-row],[data-tablet-record-row]',subscriptions:'[data-mobile-subscription-row],[data-subscription-row],[data-tablet-record-row]','support-tickets':'[data-mobile-support-row],[data-support-row],[data-tablet-record-row]','health-news':'[data-mobile-health-news-row],[data-health-news-row],[data-tablet-record-row]'};
const sheetSelector='[data-filter-sheet-shell]:visible,[data-modal-shell]:visible,[role=dialog]:visible';
function inspect(){
 const vis=e=>{let b=e.getBoundingClientRect();return b.width>0&&b.height>0&&getComputedStyle(e).visibility!=='hidden'};
 const all=s=>[...document.querySelectorAll(s)].filter(vis);
 const overlay=all('[data-filter-sheet-shell],[data-modal-shell]').at(-1)||all('[role=dialog]').at(-1);
 const shell=overlay||all('[data-tablet-detail-pane]').at(-1)||all('[data-console-surface=rail]').at(-1);
 if(!shell)return null;
 const s=getComputedStyle(shell), b=shell.getBoundingClientRect();
 // Probe the actual loaded CSS tokens; never persist these test nodes.
 const probe=cls=>{const n=document.createElement('div');n.className=cls;document.body.append(n);const st=getComputedStyle(n),v={material:st.backgroundColor,blur:st.backdropFilter};n.remove();return v;};
 const tokens=[probe('bg-background/[0.78] backdrop-blur-[4px] dark:bg-background/[0.74]'),probe('bg-background/[0.86] backdrop-blur-[12px] dark:bg-background/[0.88]')];
 const groups=[...shell.querySelectorAll('[data-row-family] > .surface-group')].filter(vis).map(e=>({bg:getComputedStyle(e).backgroundColor,radius:getComputedStyle(e).borderRadius}));
 const hairlines=all('[data-canon-hairline]').filter(e=>shell.contains(e));
 return {overlay:Boolean(overlay),material:s.backgroundColor,blur:s.backdropFilter,radius:s.borderRadius,width:Math.round(b.width),tokens,groups,hairlines:hairlines.length,forbiddenHairlines:hairlines.filter(e=>!['field','setting'].includes(e.closest('[data-row-family]')?.dataset.rowFamily)).length,overflow:document.documentElement.scrollWidth>innerWidth+1,head:shell.innerText.split('\n').filter(Boolean).slice(0,6)};
}
fs.mkdirSync(out,{recursive:true});
(async()=>{const response=await fetch(serve+'/ivisit-preview-build.json',{redirect:'error'});assert.ok(response.ok);assert.deepEqual(await response.json(),stamp);
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true}),report={},fail=[];
 try{for(const width of [390,820,1024,1280,1536])for(const theme of ['light','dark']){
 const key=width+'-'+theme;const pairs=await Promise.all(Object.entries(routes).map(async ([name,selector])=>{
  const c=await browser.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
  await c.addCookies([{name:'ivisit-native-fixture',value:'admin',url:origin},{name:'ivisit-native-domain-count',value:'12',url:origin}]);await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
  await c.route('**/*',async r=>{const u=r.request().url();if(new URL(u).origin!==origin)return r.abort();if(serve===origin)return r.continue();return r.fulfill({response:await r.fetch({url:u.replace(origin,serve),maxRedirects:0})});});
  const rows=p.locator(selector.split(',').map(s=>s+':visible').join(','));const go=async()=>{await p.goto(origin+'/'+name);await p.waitForFunction(()=>window.__ivisitNativeFixture?.identity?.persona==='admin');await rows.first().waitFor();};
  const actions={
   filters:async()=>{await p.getByRole('button',{name:/^Filter(?:s|\s.*)?$/i}).and(p.locator(':visible')).first().click();await p.locator(sheetSelector).last().waitFor();},
   statistics:async()=>{const button=p.getByRole('button',{name:/^(?:Open .*analytics|.*\b(?:stats|statistics|analytics))$/i}).and(p.locator(':visible')).first();if(!await button.count()){await p.getByRole('button',{name:'Open quick actions panel'}).click();await p.getByRole('button',{name:/stats|statistics|analytics/i}).and(p.locator(':visible')).last().click();}else await button.click();await p.locator(sheetSelector).last().waitFor();},
   record:async()=>{const row=rows.first();const trigger=row.locator('[data-tablet-row-trigger],button[aria-label^="View"],button[aria-label^="Details"]').first();if(await trigger.count())await trigger.click();else await row.click();await p.waitForTimeout(300);if(width>=1280&&!await p.locator(sheetSelector).count()){const detail=p.getByRole('button',{name:/^Details$|^Open details$|^View details$|^Manage hospital$|^Open full article details$|^View policy$|^View ticket$/i}).and(p.locator(':visible')).first();if(await detail.count())await detail.click();}},
  };
  const result={};try{for(const [kind,action] of Object.entries(actions)){try{errors.length=0;await go();await action();await p.waitForTimeout(350);const got=await p.evaluate(inspect);assert.ok(got,kind+' no applicable surface opened');assert.ok(got.head.length,'empty surface');assert.ok(!got.overflow,'horizontal overflow');assert.equal(kind==='record'?got.forbiddenHairlines:got.hairlines,0,'forbidden hairline');assert.equal(errors.length,0,errors.join(';'));if(got.overlay)assert.ok(got.tokens.some(t=>t.material===got.material&&t.blur===got.blur),'legacy sheet material or blur: '+got.material+' '+got.blur);result[kind]=got;}catch(e){result[kind]={error:e.message};}await p.screenshot({path:path.join(out,key+'-'+name+'-'+kind+'.png')}).catch(()=>{});}}finally{await c.close();}return [name,result];
 }));report[key]=Object.fromEntries(pairs);for(const [name,rs]of pairs)for(const [kind,value]of Object.entries(rs))if(value.error)fail.push({key,name,kind,error:value.error});console.log(key,'measured',pairs.length*3,'mismatches',fail.length);
 }}finally{await browser.close();}
 fs.writeFileSync(path.join(out,'final-domain-material-report.json'),JSON.stringify({digest:stamp.digest,report,fail},null,2));console.log('MATERIAL GATE',Object.keys(report).length,'matrices;',fail.length,'failures');if(fail.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
