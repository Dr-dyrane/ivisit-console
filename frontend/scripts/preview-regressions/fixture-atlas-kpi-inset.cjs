// Exact synthetic candidate, read-only directory filter interactions.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),runtime=require('./browser-runtime.cjs');
const {validateBuild}=require('../preview-artifact-gate.cjs'),{setFixtureRole}=require('./native-fixture.cjs');
const origin='http://127.0.0.1:4568';
(async()=>{
 const stamp=validateBuild(process.env.REFERENCE_ARTIFACT_ROOT);
 assert.equal(stamp.origin,origin);
 assert.deepEqual(await (await fetch(origin+'/ivisit-preview-build.json')).json(),stamp);
 const b=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
 try{
 for(const width of [390,834,1440]){
  const p=await b.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await setFixtureRole(p,origin,'admin');
  for(const route of ['hospitals','emergencies','ambulances','pricing','doctors']){
   await p.goto(origin+'/'+route);
   const find=p.getByRole('button',{name:'Show search and filters',exact:true});
   await Promise.race([find.first().waitFor({timeout:15000}),p.locator('[data-kpi-scroll-rail]:visible').first().waitFor({timeout:15000})]);
   if(await find.first().isVisible())await find.first().click();
   const rail=p.locator('[data-kpi-scroll-rail]:visible').first();
   const chips=rail.locator('[data-kpi-chip]');
   await chips.first().waitFor({timeout:20000});
   const g=await rail.evaluate(el=>{const strip=el.closest('[data-kpi-strip]'),first=el.querySelector('[data-kpi-chip]'),s=getComputedStyle(strip),r=getComputedStyle(el);return {start:s.paddingInlineStart,end:s.paddingInlineEnd,railStart:r.paddingInlineStart,railEnd:r.paddingInlineEnd,first:first.getBoundingClientRect().left-el.getBoundingClientRect().left,wrap:r.flexWrap,overflow:document.documentElement.scrollWidth};});
   assert.equal(g.start,'0px');assert.equal(g.end,'0px');assert.equal(g.railStart,'0px');assert.equal(g.railEnd,'0px');assert.ok(Math.abs(g.first)<2,JSON.stringify(g));assert.equal(g.wrap,'nowrap');assert.equal(g.overflow,width);
   const other=chips.locator('xpath=self::*[@aria-pressed="false"]').first();
   if(await other.count()){const label=await other.innerText();await other.click();const selected=rail.locator('[data-kpi-chip][aria-pressed=true]');await selected.first().waitFor();assert.ok((await selected.allTextContents()).some(t=>t.replace(/\s/g,'')===label.replace(/\s/g,'')));}
   console.log(width,route,JSON.stringify(g));
  }
  await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
