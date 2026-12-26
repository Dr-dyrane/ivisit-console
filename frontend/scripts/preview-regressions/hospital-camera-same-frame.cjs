// Guard against stale pane measurement during responsive rail transitions.
const {chromium}=require('playwright');const assert=require('node:assert/strict');const path=require('node:path');
const origin=process.env.PREVIEW_ORIGIN||'http://127.0.0.1:3047';
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.PREVIEW_CHROMIUM_PATH});try{
 for(const [w,h] of [[1024,768],[1194,834],[834,1194],[1440,900],[390,844]])for(const theme of ['light','dark']){
  const p=await b.newPage({viewport:{width:w,height:h},isMobile:w<600,hasTouch:w<1280,reducedMotion:'reduce'});
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await p.addInitScript(t=>localStorage.setItem('theme',t),theme);
  await p.goto(origin);await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('.console-demo-panel select').first().selectOption('org_admin');
  await p.evaluate(()=>{history.pushState({},'','/hospitals');window.dispatchEvent(new PopStateEvent('popstate'))});
  if(w<1000)await p.locator('[data-mobile-hospital-row]').first().click();
  const cam=p.getByRole('button',{name:'Change hospital photo',exact:true});await cam.waitFor({timeout:30000});await cam.click({trial:true});await p.waitForTimeout(800);
  const v=await cam.evaluate(e=>{const r=e.getBoundingClientRect();const owner=e.closest('[data-tablet-detail-pane],[data-console-surface="rail"],[data-modal-shell]');const q=owner?.getBoundingClientRect();return {box:{l:r.left,r:r.right,w:r.width},owner:q?{l:q.left,r:q.right}:null,hits:[r.left+8,r.left+r.width/2,r.right-8].map(x=>e.contains(document.elementFromPoint(x,r.top+r.height/2)))}});
  assert.ok(v.owner,JSON.stringify(v));assert.ok(v.box.w>=43.5,JSON.stringify(v));assert.ok(v.box.l>=v.owner.l-1&&v.box.r<=v.owner.r+1,JSON.stringify(v));assert.ok(v.hits.every(Boolean),JSON.stringify(v));
  if(w===1024){
   const [chooser]=await Promise.all([p.waitForEvent('filechooser'),cam.click()]);
   await chooser.setFiles(path.resolve(process.cwd(),'src/components/pages/hospitals/patient-hospital-fallback.png'));
   const upload=p.getByRole('button',{name:'Upload photo'});await upload.waitFor();await upload.click();
   await p.locator('[data-photo-phase=confirmed]').waitFor({timeout:15000});await cam.waitFor({timeout:15000});
   console.log('PASS',w,theme,'select -> review -> upload -> confirmed -> camera');
  }
  console.log('PASS',w,theme,JSON.stringify(v));await p.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
