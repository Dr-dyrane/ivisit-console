/* Native synthetic only. Run from frontend:
 * FIXTURE_ORIGIN=http://127.0.0.1:4568 node scripts/preview-regressions/fixture-workspace-guide.cjs
 * Optional FIXTURE_OUT, FIXTURE_BROWSER_CHANNEL, PREVIEW_CHROMIUM_PATH, PREVIEW_CHROMIUM_MODULE.
 * Never authenticates against the live console: live-key canary checks scoped-storage isolation only.
 */
const {setFixtureRole,calls}=require('./native-fixture.cjs');
const runtime=require('./browser-runtime.cjs');
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const origin=process.env.FIXTURE_ORIGIN||'http://127.0.0.1:4568';
assert.match(origin,/^http:\/\/127\.0\.0\.1:4[56]\d{2}$/,'Synthetic loopback previews only');
const out=process.env.FIXTURE_OUT||path.join(os.tmpdir(),'ivisit-guide-evidence');
fs.mkdirSync(out,{recursive:true});
const widths=[[320,844],[390,844],[700,900],[768,1024],[1194,834],[1280,800],[1536,960]];
const title='Your Today workspace',account='Your account';
const roles={
 admin:[[title,'/'],['Hospital directory','/hospitals'],['Requests','/emergencies'],['Approvals','/verification'],[account,'/settings']],
 org_admin:[[title,'/'],['Hospital directory','/hospitals'],['Requests','/emergencies'],[account,'/settings']],
 org_unlinked:[[title,'/'],[account,'/settings']],
 dispatcher:[[title,'/'],['Requests','/emergencies'],['Live map','/map'],[account,'/settings']],
 doctor:[[title,'/'],['Visits','/visits'],['Requests','/emergencies'],[account,'/settings']],
 driver:[[title,'/'],['Requests','/emergencies'],['Live map','/map'],[account,'/settings']],
 sponsor:[[title,'/'],['Impact reporting','/analytics'],[account,'/settings']],
 viewer:[[title,'/'],[account,'/settings']],
};
const guide=p=>p.getByTestId('workspace-guide');
const entry=p=>p.locator('[data-today-guide-entry]');
const setup=p=>p.locator('[data-organization-setup-sheet]');
const mayWrite=/^(console_(?:accept|dispatch|complete|cancel|update|create|release|approve|decline|retire)|approve_cash|create_emergency)/i;
async function checkNoWrites(p){
 const writes=(await calls(p)).filter(c=>mayWrite.test(c.command||'')||['PATCH','PUT','DELETE'].includes(c.method));
 assert.equal(writes.length,0,'Guide must not mutate demo operational records: '+JSON.stringify(writes));
}
async function gotoRole(p,role,route='/'){
 await setFixtureRole(p,origin,role);
 await p.goto(origin+route);
 await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
 assert.equal(new URL(p.url()).pathname,route,'role route denied or redirected');
}
async function start(p){
 const e=entry(p);
 const swap=p.locator('[data-today-invitation-switch]');
 await e.or(swap).first().waitFor({state:"visible"});
 if(!await e.isVisible())await swap.click();
 await e.waitFor({state:"visible"});
 assert.equal(await e.evaluate(el=>Boolean(el.closest('#today-recommendation-details'))),false,'guide belongs outside Today expansion');
 await e.getByRole('button',{name:/Explore your workspace|Resume workspace guide/}).click();
 await guide(p).waitFor();
}
async function checkSheet(p,heading,w,h,theme,tag){
 const sheet=guide(p);
 await sheet.getByRole('heading',{name:heading,exact:true}).waitFor();
 await p.waitForFunction(t=>document.documentElement.classList.contains('dark')===(t==='dark'),theme);
 const dimensions=await sheet.evaluate(el=>{
  const r=el.getBoundingClientRect();
  return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,overflow:el.scrollWidth-el.clientWidth,focused:el.contains(document.activeElement),filter:getComputedStyle(el).backdropFilter,background:getComputedStyle(el).backgroundColor,animation:getComputedStyle(el).animationName};
 });
 assert.ok(dimensions.x>=-1&&dimensions.y>=-1&&dimensions.right<=w+1&&dimensions.bottom<=h+1,JSON.stringify(dimensions));
 assert.ok(dimensions.overflow<=2,'horizontal sheet overflow');
 assert.ok(dimensions.focused,'dialog must receive focus');
 assert.equal(dimensions.animation,'none','reduced motion should suppress guide entrance animation');
 assert.match(dimensions.filter,/blur\(12px\)/,'guide uses canonical reading-intensive focused sheet material');
 assert.equal(await sheet.getByRole('progressbar').count(),1);
 for(let i=0;i<7;i++){await p.keyboard.press('Tab');assert.ok(await sheet.evaluate(el=>el.contains(document.activeElement)),'Tab escaped dialog');}
 if(tag)await p.screenshot({path:path.join(out,tag+'.png')});
}
async function state(p){return p.evaluate(()=>{
 const keys=Object.keys(sessionStorage).filter(k=>k.startsWith('ivisit:guide:v1:'));
 return keys.map(key=>({key,scope:JSON.parse(key.slice('ivisit:guide:v1:'.length)),state:JSON.parse(sessionStorage.getItem(key))}));
});}
async function prepare(b,w,h,theme){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:w<1280,reducedMotion:'reduce'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await p.addInitScript(theme=>localStorage.setItem('theme',theme),theme);
 return p;
}
async function matrix(b){
 for(const [w,h] of widths)for(const theme of ['light','dark']){
  const p=await prepare(b,w,h,theme);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const tag=w+'-'+h+'-'+theme;
  try{
   await gotoRole(p,'admin');
   assert.equal(await guide(p).count(),0,'guide is optional, not forced');
   await start(p);assert.equal(await entry(p).count(),1,'one independent guide invitation');await checkSheet(p,title,w,h,theme,tag+'-entry');
   await guide(p).getByRole('button',{name:'Next',exact:true}).click();
   await checkSheet(p,'Hospital directory',w,h,theme,tag+'-next');
   await p.keyboard.press('Escape');await guide(p).waitFor({state:'hidden'});
   await entry(p).waitFor();
   // The trigger is renamed after pausing; focus must return to that same DOM button.
   await p.waitForFunction(()=>Boolean(document.activeElement?.closest('[data-today-guide-entry]'))||document.activeElement?.id==='main-content');
   await start(p);await guide(p).getByRole('heading',{name:'Hospital directory',exact:true}).waitFor();
   await guide(p).getByRole('button',{name:/Open workspace/}).click();
   await p.waitForURL(origin+'/hospitals');await guide(p).waitFor({state:'hidden'});
   await checkNoWrites(p);
   await p.goto(origin+'/');await start(p);
   await guide(p).getByRole('heading',{name:'Requests',exact:true}).waitFor();
   await guide(p).getByRole('checkbox',{name:/Don't remind me again/}).check();
   await guide(p).getByRole('button',{name:'Skip for now',exact:true}).click();
   await guide(p).waitFor({state:'hidden'});
   assert.ok((await state(p)).some(x=>x.state.quiet),'quiet choice persisted');
   await p.goto(origin+'/settings');
   await p.getByRole('button',{name:'Resume workspace guide',exact:true}).click();
   await guide(p).getByRole('heading',{name:'Requests',exact:true}).waitFor();
   while(await guide(p).getByRole('button',{name:'Next',exact:true}).count())await guide(p).getByRole('button',{name:'Next',exact:true}).click();
   await guide(p).getByRole('button',{name:'Done',exact:true}).click();await guide(p).waitFor({state:'hidden'});
   await p.getByRole('button',{name:'Restart workspace guide',exact:true}).click();
   await guide(p).getByRole('heading',{name:title,exact:true}).waitFor();
   await checkNoWrites(p);assert.deepEqual(errors,[]);
   console.log('PASS matrix',tag);
  }catch(e){await p.screenshot({path:path.join(out,tag+'-failure.png')});throw e;}finally{await p.close();}
 }
}
async function rolesAndIsolation(b){
 const p=await prepare(b,390,844,'dark');
 try{
  for(const [role,steps] of Object.entries(roles)){
   await gotoRole(p,role);await start(p);
   for(let i=0;i<steps.length;i++){
    const [heading,destination]=steps[i];
    await guide(p).getByRole('heading',{name:heading,exact:true}).waitFor();
    assert.match(await guide(p).innerText(),new RegExp((i+1)+' of '+steps.length));
    if(destination!=='/'){
     assert.equal(await guide(p).getByRole('button',{name:/Open workspace/}).count(),1);
     await guide(p).getByRole('button',{name:/Open workspace/}).click();
     await p.waitForURL(origin+destination);
     await guide(p).waitFor({state:'hidden'});
     await checkNoWrites(p);
     if(i<steps.length-1){await p.goto(origin+'/');await start(p);}
    }else await guide(p).getByRole('button',{name:'Next',exact:true}).click();
   }
   await checkNoWrites(p);
   const stored=await state(p);assert(stored.every(x=>x.scope[0]==='demo'));
   console.log('PASS role',role,steps.map(([h])=>h).join(' -> '));
  }
  await gotoRole(p,'admin');
  
  const admin=(await state(p)).find(x=>x.scope[2]==='admin');
  assert(admin&&admin.state.status==='done','admin completion isolated from other roles');
  const canary=JSON.stringify({at:99,status:'paused',quiet:true});
  const liveKey=admin.key.replace('["demo"','["live"');
  await p.evaluate(({key,value})=>{localStorage.setItem(key,value);sessionStorage.setItem(key,value);},{key:liveKey,value:canary});
  await p.goto(origin+'/settings');
  await p.getByRole('button',{name:'Restart workspace guide',exact:true}).click();
  await guide(p).getByRole('heading',{name:title,exact:true}).waitFor();
  await guide(p).getByRole('button',{name:'Skip for now',exact:true}).click();
  const isolated=await p.evaluate(key=>({local:localStorage.getItem(key),session:sessionStorage.getItem(key),demoLocal:Object.keys(localStorage).filter(k=>k.startsWith('ivisit:guide:v1:["demo"'))}),liveKey);
  assert.deepEqual(isolated,{local:canary,session:canary,demoLocal:[]});
  console.log('PASS demo storage partition (canary only, no live auth)');
 }finally{await p.close();}
}
(async()=>{
 const b=await chromium.launch(process.env.FIXTURE_BROWSER_CHANNEL?{channel:process.env.FIXTURE_BROWSER_CHANNEL,headless:true}:{executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
 try{await matrix(b);await rolesAndIsolation(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
