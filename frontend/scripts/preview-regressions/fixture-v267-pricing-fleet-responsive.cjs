const {setFixtureRole}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),path=require('node:path');
const origin='http://127.0.0.1:4568';
const size=n=>n.evaluate(e=>{const box=e.getBoundingClientRect();return {x:box.x,w:box.width};});
const near=(a,b,label)=>assert.ok(Math.abs(a-b)<=2,label+': '+a+' vs '+b);
(async()=>{
const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
try{
for(const [width,height,theme] of [[834,1194,'light'],[1194,834,'dark']])
for(const role of ['admin','org_admin']){
 const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
 try{
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await setFixtureRole(p,origin,role);await p.addInitScript(t=>localStorage.setItem('theme',t),theme);
 await p.goto(origin+'/hospitals');await p.locator('[data-mobile-hospital-row]').first().waitFor({timeout:20000});
 const donor=await size(p.locator('[data-hospital-content-frame]'));
 const primary=await size(p.locator('[data-tablet-primary-pane]'));
 const split=width===1194;
 for(const [route,rowAttr] of [['pricing','data-mobile-pricing-row'],['ambulances','data-mobile-ambulance-row']]){
  await p.goto(origin+'/'+route);
  const row=p.locator('['+rowAttr+']').first();
  await row.waitFor({timeout:20000});
  const shell=p.locator('[data-tablet-canonical-layout]'),pane=p.locator('[data-tablet-detail-pane]');
  const frame=p.locator('[data-canonical-content-frame]');
  assert.equal(await shell.getAttribute('data-tablet-canonical-layout'),split?'split':'stacked');
  const before=await size(frame);
  near(before.w,donor.w,route+' shared donor frame width');
  near(before.x,donor.x,route+' shared donor frame x');
  near((await size(p.locator('[data-tablet-primary-pane]'))).w,primary.w,route+' shared donor pane');
  assert.equal(await pane.isVisible(),split);
  if(!split)near(before.w,640,'stacked directory 40rem cap');
  const picked=p.locator('['+rowAttr+']').last();const identifier=await picked.getAttribute(rowAttr);
  await picked.click();await pane.waitFor({state:'visible'});
  const dismiss=p.locator(split?'[data-sheet-collapse]':'[data-sheet-close]');
  await dismiss.waitFor();
  if(split)assert.equal(await picked.getAttribute('aria-current'),'true');
  await p.screenshot({path:path.join(process.env.FIXTURE_OUT,width+'-'+role+'-'+route+'-selected.png')});
  await dismiss.click();await pane.waitFor({state:'hidden'});near((await size(frame)).w,640,'collapsed directory 40rem cap');
  const same=p.locator('['+rowAttr+'="'+identifier+'"]');await same.click();await pane.waitFor({state:'visible'});
  if(split)assert.equal(await same.getAttribute('aria-current'),'true');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  console.log(width,role,theme,route,'canonical responsive directory, collapse and exact reopen PASS');
 }
 }finally{await p.close();}
}
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
