const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('fs');
(async()=>{const b=await chromium.launch();const failures=[];try{await Promise.all([[320,740],[390,844],[768,1024],[834,1194],[1024,768],[1200,800],[1280,800],[1440,900]].flatMap(([w,h])=>['light','dark'].map(async theme=>{
const c=await b.newContext({viewport:{width:w,height:h},colorScheme:theme,reducedMotion:'reduce'});await c.addInitScript(t=>localStorage.setItem('theme',t),theme);const p=await c.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));let ref;
for(const [route,name,row] of [['/hospitals','hospital','hospital'],['/emergencies','request','request'],['/pricing','pricing','pricing']]){
try{await p.goto('http://127.0.0.1:4701'+route);await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});const heading=p.locator('h1.console-display-heading').first();await heading.waitFor({timeout:25000});await p.locator('[data-kpi-strip]').first().waitFor();await p.waitForTimeout(500);const data=await heading.evaluate(e=>{const s=getComputedStyle(e), panel=e.closest('[data-signal-panel]')||e.closest('section'), eyebrow=panel.querySelector('.signal-eyebrow-quiet'), rail=document.querySelector('[data-kpi-strip]');return {headline:e.textContent.trim(),heading:[s.fontSize,s.fontWeight,s.letterSpacing,s.lineHeight,s.color],eyebrow:eyebrow?.textContent.trim()||null,eyebrowType:eyebrow?[getComputedStyle(eyebrow).fontSize,getComputedStyle(eyebrow).fontWeight]:null,wrap:rail?.getAttribute('data-kpi-wrap'),overflow:document.documentElement.scrollWidth>innerWidth,compact:panel.getAttribute('data-signal-panel'),listSurface:document.querySelector('[data-console-surface="list"]')?.className||null}});
if(!ref)ref=data;assert.deepEqual(data.heading,ref.heading);assert.ok(data.eyebrow);assert.deepEqual(data.eyebrowType,ref.eyebrowType);assert.equal(data.wrap,'false');assert.equal(data.overflow,false);
if(name==='request'||name==='pricing'){
const cell=name==='request'?'[data-request-status-column]':'[data-pricing-scope-column]';
const header=name==='request'?'[data-request-status-header]':'[data-pricing-scope-header]';
const attr=name==='request'?'[data-request-row]':'[data-pricing-row]';
if(w>=1280){const count=await p.locator(attr).count();assert.ok(count>0);assert.equal(await p.locator(header).count(),1);assert.equal(await p.locator(cell).count(),count);
const x=await p.locator(header).evaluate(e=>e.getBoundingClientRect().x);
const cells=await p.locator(cell).evaluateAll(es=>es.map(e=>({x:e.getBoundingClientRect().x,w:e.clientWidth,scroll:e.scrollWidth,text:e.innerText})));
assert.ok(cells.every(e=>Math.abs(e.x-x)<3&&e.w>0&&e.text.trim()),JSON.stringify({x,cells}));console.log('COLUMN',w,theme,name,cells.map(c=>c.text).join('|'));
}else assert.equal(await p.locator(cell).count(),0);}
if(name==='pricing'){assert.notEqual(data.headline,'Pricing');assert.equal(data.compact,ref.compact);if(w<1280)assert.equal(await p.locator('[data-overview-group] [data-canon-hairline]').count(),0);if(w>=1280){assert.ok(await p.locator('[data-desktop-pricing-group]').count());const n=await p.locator('[data-pricing-row]').count();assert.equal(await p.locator('[data-desktop-pricing-group] [data-canon-hairline]').count(),Math.max(0,n-1));assert.equal(await p.getByRole('button',{name:'Pricing stats',exact:true}).count(),1);}}
console.log('PASS',w,theme,name,JSON.stringify(data));if(w===390||w===1440)await p.screenshot({path:`${name}-${w}-${theme}.png`});
}catch(e){failures.push([w,theme,route,e.message]);console.error('FAIL',w,theme,route,e.message);}
}if(errors.length)failures.push([w,theme,'pageErrors',errors]);await c.close();
})));}finally{await b.close();}console.log(JSON.stringify({failures}));process.exitCode=failures.length?1:0;})().catch(e=>{console.error(e);process.exit(1)});
