// Native synthetic preview only; no live access.
const {setFixtureRole}=require('./native-fixture.cjs');
const runtime=require('./browser-runtime.cjs');
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const origin=process.env.FIXTURE_ORIGIN||'http://127.0.0.1:4568';
assert.match(origin,/^http:\/\/127\.0\.0\.1:4568$/);
const out=process.env.FIXTURE_OUT||path.join(os.tmpdir(),'ivisit-invitation-stack');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
 try {
 for(const [width,height] of (process.env.FIXTURE_SNOOZE_ONLY==='1'?[[320,844]]:process.env.FIXTURE_DESKTOP_ONLY==='1'?[[1280,800],[1536,960]]:[[320,844],[700,900],[1194,834],[1280,800],[1536,960]]))for(const theme of ['light','dark']){
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce',hasTouch:width<1280});
  try{
   await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
   await p.addInitScript(t=>localStorage.setItem('theme',t),theme);
   await setFixtureRole(p,origin,'org_admin');
   await p.goto(origin+'/');
   await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
   const stack=p.locator('[data-today-invitation-stack]'),setup=stack.locator('[data-get-started-invitation]'),guide=stack.locator('[data-today-guide-entry]');
   await setup.waitFor();assert.equal(await guide.count(),0);
   const toggle=p.locator('[data-today-recommendation-toggle]');
   if(await toggle.count()&&await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
   await p.waitForTimeout(450);
   assert.ok(await stack.evaluate(el=>!el.closest('#today-recommendation-details')&&(!document.querySelector('#today-recommendation-details')||Boolean(document.querySelector('#today-recommendation-details').compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING))));
   const back=stack.locator('[data-today-invitation-back]'),swap=stack.locator('[data-today-invitation-switch]');
   const first=await setup.boundingBox(),second=await back.boundingBox();
   assert.ok(second.y>first.y&&second.width<first.width&&second.y+second.height-first.y-first.height<=12,JSON.stringify({first,second}));
   const close=stack.getByRole('button',{name:'Dismiss get started'});
   const hit=await close.boundingBox();
   assert.ok(hit.width>=44&&hit.height>=44&&Math.abs(hit.x+hit.width-first.x-first.width)<2&&Math.abs(hit.y-first.y)<2,'top right hit target');
   if(width<1280)assert.equal(await close.evaluate(el=>getComputedStyle(el).opacity),'1');
   else {await p.mouse.move(0,0);await p.evaluate(()=>document.activeElement?.blur());await p.waitForTimeout(200);assert.equal(await close.evaluate(el=>getComputedStyle(el).opacity),'0');await close.focus();await p.waitForTimeout(200);assert.equal(await close.evaluate(el=>getComputedStyle(el).opacity),'1');await close.blur();}
   assert.equal(await stack.getByText('Not now',{exact:true}).count(),0);
   assert.equal(await stack.getByText('Workspace guide',{exact:true}).count(),0,'rear title must not be visible');
   const materials=await p.evaluate(()=>{const f=document.querySelector('[data-get-started-invitation]'),r=document.querySelector('[data-today-invitation-back]');const resolve=token=>{const probe=document.createElement('div');probe.style.cssText='transition:none;background:var('+token+')';document.body.append(probe);const result=getComputedStyle(probe).backgroundColor;probe.remove();return result;};return {front:resolve('--ds-surface-2'),rear:resolve('--ds-surface-1'),actualFront:getComputedStyle(f).backgroundColor,actualRear:getComputedStyle(r).backgroundColor};});
   assert.equal(materials.actualFront,materials.front,JSON.stringify(materials));assert.equal(materials.actualRear,materials.rear,JSON.stringify(materials));
   await stack.scrollIntoViewIfNeeded();
   await p.screenshot({path:path.join(out,width+'-'+theme+'-stack.png')});
   await swap.click();await guide.waitFor();assert.equal(await setup.count(),0);
   await swap.click();await setup.waitFor();assert.equal(await guide.count(),0);
   await swap.click();await guide.waitFor();
   await guide.getByRole('button',{name:/Explore your workspace|Resume workspace guide/}).click();
   await p.getByTestId('workspace-guide').waitFor();
   await p.keyboard.press('Escape'); // Pause without the explicit 24-hour Skip action.
   await p.getByTestId('workspace-guide').waitFor({state:'hidden'});
   await swap.click();await setup.waitFor();
   await stack.getByRole('button',{name:'Dismiss get started'}).click();
   await setup.waitFor({state:'hidden'});await guide.waitFor();assert.equal(await back.count(),0);
   // Pause can hide the guide too; reopen from Settings validates continued access.
   await p.reload();await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
   assert.equal(await setup.count(),0);
   await guide.waitFor();
   await p.waitForTimeout(450);
   const solo=await guide.evaluate(el=>{const parent=el.parentElement,c=getComputedStyle(parent),g=getComputedStyle(el);return {width:el.getBoundingClientRect().width, available:parent.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight),marginLeft:parseFloat(g.marginLeft),marginTop:parseFloat(g.marginTop)};});
   assert.ok(Math.abs(solo.width-solo.available)<=2&&solo.marginLeft===0&&solo.marginTop===0,'remaining guide must be full width: '+JSON.stringify(solo));
   await stack.getByRole('button',{name:'Dismiss workspace guide'}).click();await guide.waitFor({state:'hidden'});
   await p.reload();await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
   assert.equal(await setup.count(),0);assert.equal(await guide.count(),0);
   // Both X actions hide for one Today window, including after a reload.
   const snoozedUntil=await p.evaluate(()=>Math.max(...Object.keys(sessionStorage).filter(k=>k.startsWith('ivisit:today-invitation:v1:')).map(k=>JSON.parse(sessionStorage.getItem(k)).snoozedUntil||0)));
   assert.ok(snoozedUntil>Date.now()+23*60*60*1000);
   await p.clock.setFixedTime(new Date(snoozedUntil+1000));
   await p.reload();await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
   await setup.waitFor();await swap.waitFor();await swap.click();await guide.waitFor();
   await p.goto(origin+'/settings');
   await p.getByRole('button',{name:'Setup checklist',exact:true}).waitFor();
   await p.getByRole('button',{name:/Workspace guide|Resume workspace guide/}).first().waitFor();
   console.log('PASS',width,theme,'stack, hit areas, interaction, 24-hour return, Settings reopening');
  }finally{await p.close();}
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
