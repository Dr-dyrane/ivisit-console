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
 for(const [width,height] of [[320,844],[700,900],[1194,834],[1280,800],[1536,960]])for(const theme of ['light','dark']){
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce',hasTouch:width<1280});
  try{
   await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
   await p.addInitScript(t=>localStorage.setItem('theme',t),theme);
   await setFixtureRole(p,origin,'org_admin');
   await p.goto(origin+'/');
   await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
   const stack=p.locator('[data-today-invitation-stack]'),setup=stack.locator('[data-get-started-invitation]'),guide=stack.locator('[data-today-guide-entry]');
   await setup.waitFor();await guide.waitFor();
   const toggle=p.locator('[data-today-recommendation-toggle]');
   if(await toggle.count()&&await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
   await p.waitForTimeout(450);
   assert.ok(await stack.evaluate(el=>!el.closest('#today-recommendation-details')&&(!document.querySelector('#today-recommendation-details')||Boolean(document.querySelector('#today-recommendation-details').compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING))));
   const first=await setup.boundingBox(),second=await guide.boundingBox();
   assert.ok(second.y<first.y+first.height*0.35&&second.y>first.y&&second.width<first.width,JSON.stringify({first,second}));
   for(const label of ['Dismiss get started','Dismiss workspace guide']){
     const hit=await stack.getByRole('button',{name:label}).boundingBox();
     assert.ok(hit.width>=44&&hit.height>=44,label);
   }
   assert.equal(await stack.getByText('Not now',{exact:true}).count(),0);
   assert.equal(await guide.locator('[data-today-guide-subtitle]').isVisible(),false,'tucked card must not render a second full row');
   const materials=await p.evaluate(()=>{const f=document.querySelector('[data-get-started-invitation]'),r=document.querySelector('[data-today-guide-face]');const resolve=token=>{const probe=document.createElement('div');probe.style.cssText='transition:none;background:var('+token+')';document.body.append(probe);const result=getComputedStyle(probe).backgroundColor;probe.remove();return result;};const front=resolve('--ds-surface-2'),rear=resolve('--ds-surface-1');return {front, rear, actualFront:getComputedStyle(f).backgroundColor,actualRear:getComputedStyle(r).backgroundColor};});
   assert.equal(materials.actualFront,materials.front,JSON.stringify(materials));assert.equal(materials.actualRear,materials.rear,JSON.stringify(materials));
   assert.ok(second.y+second.height>first.y+first.height+48,'rear guide action must remain exposed');
   await stack.scrollIntoViewIfNeeded();
   await p.screenshot({path:path.join(out,width+'-'+theme+'-stack.png')});
   await guide.getByRole('button',{name:/Explore your workspace|Resume workspace guide/}).click();
   await p.getByTestId('workspace-guide').waitFor();
   await p.getByRole('button',{name:'Skip for now',exact:true}).click();
   await p.getByTestId('workspace-guide').waitFor({state:'hidden'});
   await stack.getByRole('button',{name:'Dismiss get started'}).click();
   await setup.waitFor({state:'hidden'});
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
   await p.goto(origin+'/settings');
   await p.getByRole('button',{name:'Setup checklist',exact:true}).waitFor();
   await p.getByRole('button',{name:/Workspace guide|Resume workspace guide/}).first().waitFor();
   console.log('PASS',width,theme,'stack, hit areas, interaction, persistent dismissal, Settings reopening');
  }finally{await p.close();}
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
