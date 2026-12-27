// Compare final-domain visible heading treatment with the *same mounted build's*
// approved Hospital/Requests donors. The pinned reference-shell/surfaces gates
// still separately protect those donors. This gate never uses live data.
const {chromium}=require('playwright');
const runtime=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {validateBuild}=require('../preview-artifact-gate.cjs');
const origin='http://127.0.0.1:4568',serve=process.env.REFERENCE_CANDIDATE_ORIGIN||origin;
const root=process.env.REFERENCE_ARTIFACT_ROOT,out=process.env.REFERENCE_OUT;
assert.match(serve,/^http:\/\/127\.0\.0\.1:\d+$/);assert.ok(root&&out,'Exact candidate artifact root and new evidence directory required');
const stamp=validateBuild(root);
const widths=[390,820,1024,1280,1536],themes=['light','dark'];
const directories=['hospitals','emergencies','insurance','wallet','subscriptions','support-tickets','health-news','analytics'];
const selectors={heading:'.console-display-heading',eyebrow:'.signal-eyebrow-quiet',kpi:'[data-kpi-chip]',search:'input[data-search-editor],input[type=search],input[placeholder*="Search"]'};
function measure(selectors){
 const visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden';};
 const first=s=>[...document.querySelectorAll(s)].find(visible);
 const metric=e=>{if(!e)return null;const s=getComputedStyle(e),r=e.getBoundingClientRect();return {text:e.innerText?.trim()||'',font:s.fontSize,weight:s.fontWeight,line:s.lineHeight,fg:s.color,bg:s.backgroundColor,radius:s.borderRadius,w:Math.round(r.width),h:Math.round(r.height),y:Math.round(r.y),image:s.backgroundImage,blur:s.backdropFilter};};
 const heading=first(selectors.heading), eyebrow=first(selectors.eyebrow), kpi=first(selectors.kpi),search=first(selectors.search);
 const canvas=first('[data-console-canvas]'),group=first('[data-row-family=record] > .surface-group'),orb=first('[data-row-family=record] .identity-orb');
 return {heading:metric(heading),fallbackHeading:metric(first('h1')),eyebrow:metric(eyebrow),kpi:metric(kpi),search:metric(search),canvas:metric(canvas),group:metric(group),orb:metric(orb),overflow:document.documentElement.scrollWidth>innerWidth+1,buttons:[...document.querySelectorAll('button')].filter(visible).map(b=>b.getAttribute('aria-label')||b.innerText.trim()).filter(Boolean).slice(0,30)};
}
const equal=(a,b,keys)=>a&&b&&keys.every(k=>a[k]===b[k]);
fs.mkdirSync(out,{recursive:true});
(async()=>{const response=await fetch(serve+'/ivisit-preview-build.json',{redirect:'error'});assert.ok(response.ok);assert.deepEqual(await response.json(),stamp);
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
 const matrix={},fail=[];
 try{for(const width of widths)for(const theme of themes){
  const key=width+'-'+theme;matrix[key]={};
  const batch=await Promise.all(directories.map(async name=>{const c=await browser.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
   try{await c.addCookies([{name:'ivisit-native-fixture',value:'admin',url:origin},{name:'ivisit-native-domain-count',value:'12',url:origin}]);
    await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
    await c.route('**/*',async r=>{const u=r.request().url();if(new URL(u).origin!==origin)return r.abort();if(serve===origin)return r.continue();try{return await r.fulfill({response:await r.fetch({url:u.replace(origin,serve),maxRedirects:0,maxRetries:2})});}catch{try{await r.abort()}catch{}}});
    await p.goto(origin+'/'+name);await p.waitForFunction(()=>window.__ivisitNativeFixture?.identity?.persona==='admin');await p.locator('h1:visible').first().waitFor();await p.waitForTimeout(700);
    const result=await p.evaluate(measure,selectors);await p.screenshot({path:path.join(out,key+'-'+name+'.png')});return [name,{...result,errors}];
   }catch(e){return [name,{error:e.message,errors}];}finally{await c.unrouteAll({behavior:'ignoreErrors'});await c.close();}}));
  Object.assign(matrix[key],Object.fromEntries(batch));const refs=batch.slice(0,2).map(([,x])=>x);
  for(const [name,a] of batch){const reject=msg=>fail.push({key,name,msg});
   if(a.error||a.errors?.length){reject(a.error||a.errors.join(';'));continue;}if(a.overflow)reject('horizontal overflow');
   if(!a.heading)reject('missing shared decorative display heading');
   else if(!refs.some(x=>equal(x.heading,a.heading,['font','weight','line','fg'])))reject('display typography mismatch');
   if(!a.eyebrow)reject('missing quiet signal eyebrow');
   else if(!refs.some(x=>equal(x.eyebrow,a.eyebrow,['font','weight','line','radius'])))reject('quiet eyebrow typography mismatch');
   if(a.heading&&a.eyebrow&&a.eyebrow.y>=a.heading.y)reject('eyebrow is not above heading');
   if(a.heading&&a.eyebrow&&a.eyebrow.text===a.heading.text)reject('duplicate eyebrow and headline');
   if(a.kpi&&!refs.some(x=>equal(x.kpi,a.kpi,['font','weight','radius','h'])))reject('KPI chip treatment differs');
   if(a.search&&!refs.some(x=>equal(x.search,a.search,['font','weight','h','radius','bg'])))reject('search row treatment differs');
   if(a.canvas&&!refs.some(x=>equal(x.canvas,a.canvas,['bg','image'])))reject('canvas background token differs');
   if(a.group&&!refs.some(x=>equal(x.group,a.group,['bg','radius'])))reject('record group background/radius differs');
   if(a.orb&&!refs.some(x=>equal(x.orb,a.orb,['w','h','radius'])))reject('record identity wrapper geometry differs');
  }
  console.log(key,'measured',batch.length,'cumulative mismatches',fail.length);
 }}finally{await browser.close();}
 fs.writeFileSync(path.join(out,'final-domain-heading-report.json'),JSON.stringify({digest:stamp.digest,matrix,fail},null,2));
 console.log('FINAL DOMAIN HEADINGS',Object.keys(matrix).length,'matrices',fail.length,'mismatches');if(fail.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
