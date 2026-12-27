// Synthetic local flow only: real saved facts, roles, and UI token checks.
const {setFixtureRole,calls}=require('./native-fixture.cjs');
const runtime=require('./browser-runtime.cjs');
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const origin=process.env.FIXTURE_ORIGIN||'http://127.0.0.1:4568';
assert.match(origin,/^http:\/\/127\.0\.0\.1:4568$/);
const out=process.env.FIXTURE_OUT||path.join(os.tmpdir(),'ivisit-setup-evidence');
fs.mkdirSync(out,{recursive:true});
const setup=p=>p.locator('[data-organization-setup-sheet]');
async function open(p){
 const card=p.locator('[data-get-started]');
 await card.waitFor({state:'attached'});
 await p.waitForTimeout(350);
 if(!(await card.isVisible())||await card.evaluate(el=>Boolean(el.closest('[inert]'))))await p.locator('[data-today-recommendation-toggle]').click();
 await card.click();
 await setup(p).waitFor();
}
async function createPage(b,width,height,theme,role){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce',hasTouch:width<1280});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await p.addInitScript(t=>localStorage.setItem('theme',t),theme);
 await setFixtureRole(p,origin,role);
 await p.goto(origin+'/');
 await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
 return p;
}
(async()=>{
 const b=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
 try{
 for(const [w,h] of (process.env.SETUP_ROUTE_ONLY?[]:[[320,844],[700,900],[1194,834],[1280,800],[1536,960]]))for(const theme of ['light','dark']){
  const p=await createPage(b,w,h,theme,'org_admin');
  try{
   await open(p);
   const sheet=setup(p);
   await sheet.locator('[data-setup-input]').waitFor();
   assert.equal(await sheet.locator('[data-setup-input]').count(),1);
   assert.equal(await sheet.locator('[data-workflow-progress=donut]').count(),1);
   assert.equal(await sheet.getByRole('region',{name:'Your facility'}).count(),0);
   assert.equal(await sheet.getByRole('region',{name:'Your account'}).count(),0);
   await p.waitForTimeout(500);
   assert.equal(await sheet.locator('[data-setup-input]').evaluate(el=>document.activeElement===el),true);
   await p.screenshot({path:path.join(out,w+'-'+theme+'-first.png')});
   await sheet.getByRole('textbox',{name:'Phone number',exact:true}).fill('abc');
   assert.equal(await p.getByRole('button',{name:'Apply sample & continue'}).isDisabled(),true);
   await sheet.getByRole('textbox',{name:'Phone number',exact:true}).fill('+1 555 010 0123');
   await p.getByRole('button',{name:'Apply sample & continue'}).click();
   await p.waitForFunction(()=>!document.querySelector('[data-setup-input]')||document.querySelector('[data-organization-setup-next]')?.innerText.includes('Your facility'));
   const facilityPhone=sheet.getByRole('textbox',{name:'Facility phone number'});
   if(await facilityPhone.count()){await facilityPhone.fill('+1 555 010 0456');await p.getByRole('button',{name:'Apply sample & continue'}).click();await facilityPhone.waitFor({state:'detached'});}
   const nextBeforePause=await sheet.locator('[data-organization-setup-next]').innerText();
   await p.getByRole('button',{name:'Continue later'}).click();
   await sheet.waitFor({state:'hidden'});
   assert.equal(await p.locator('[data-get-started]').count(),0);
   await p.goto(origin+'/settings');
   await p.getByRole('button',{name:'Setup checklist',exact:true}).click();
   await sheet.waitFor();
   await p.waitForFunction(expected=>document.querySelector('[data-organization-setup-next]')?.innerText===expected,nextBeforePause);
   await p.getByRole('button',{name:'View setup checklist'}).click();
   await sheet.getByRole('region',{name:'Your facility'}).waitFor();
   await sheet.getByRole('region',{name:'Your account'}).waitFor();
   await sheet.getByRole('region',{name:'Explore iVisit'}).waitFor();
   assert.equal(await sheet.locator('[data-canon-hairline]').count(),0);
   const metrics=await sheet.evaluate(el=>{const dialog=el.closest('[role=dialog]');const r=dialog.getBoundingClientRect();return {x:r.x,right:r.right,overflow:dialog.scrollWidth-dialog.clientWidth,background:getComputedStyle(dialog).backgroundColor}});
   assert.ok(metrics.x>=-1&&metrics.right<=w+1&&metrics.overflow<=2,JSON.stringify(metrics));
   await p.screenshot({path:path.join(out,w+'-'+theme+'.png')});
   const more=sheet.getByRole('button',{name:/Show \d+ more: Your facility/});
   if(await more.count()){await more.click();await sheet.getByRole('button',{name:'Show less: Your facility'}).waitFor();}
   const writes=(await calls(p)).filter(c=>['PATCH','PUT','DELETE'].includes(c.method));
   assert.equal(writes.length,0);
   console.log('PASS setup',w,theme,metrics.background);
  }finally{await p.close();}
 }
 const p=await createPage(b,390,844,'dark','admin');
 try{
  await p.goto(origin+'/settings');await p.getByRole('button',{name:'Setup checklist',exact:true}).click();await setup(p).waitFor();
  await p.getByRole('button',{name:'View setup checklist'}).click();
  assert.equal(await setup(p).getByRole('region',{name:'Your facility'}).count(),0);
  await setup(p).getByRole('button',{name:/^Workspace guide/}).click();
  await p.getByTestId('workspace-guide').waitFor();
  await p.getByRole('button',{name:'Skip for now',exact:true}).click();
  await p.getByTestId('workspace-guide').waitFor({state:'hidden'});
  await p.goto(origin+'/settings');
  await p.getByRole('button',{name:'Setup checklist',exact:true}).click();
  await setup(p).waitFor();
  await p.getByRole('button',{name:'View setup checklist'}).click();
  await setup(p).getByRole('button',{name:/^Profile/}).click();
  await p.waitForURL(url=>url.pathname==='/settings');
  await p.getByRole('dialog').getByText('First name',{exact:true}).waitFor();
  console.log('PASS account route, guide handoff and Settings reopen');
 }finally{await p.close();}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
