const {setFixtureRole,calls}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin=process.env.FIXTURE_ORIGIN||'http://127.0.0.1:4568';
const out=process.env.FIXTURE_OUT||'/tmp/request-quick-actions';
fs.mkdirSync(out,{recursive:true});
const cases=[[390,844,'dark','org_admin'],[834,1194,'light','org_admin'],[1194,834,'dark','org_admin'],[1280,800,'light','org_admin'],[1536,960,'dark','admin'],[390,844,'light','driver'],[1536,960,'light','dispatcher']];
(async()=>{const b=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});try{
for(const [width,height,theme,role] of cases){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce',hasTouch:width<1280});
 const errors=[],writes=[];p.on('pageerror',e=>errors.push(e.message));
 const tag=width+'-'+theme+'-'+role,compact=width<1024,canCreate=['admin','org_admin'].includes(role);
 const panel=p.locator('[data-request-quick-actions]');
 async function snap(name){await p.screenshot({path:path.join(out,tag+'-'+name+'.png')});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width,'page horizontal overflow');}
 async function openPanel(){
  if(compact){
   // The approved compact shell hides chrome on downward scroll. Restore it
   // by scrolling back up, as a user would, before opening the menu. Never
   // force-click a hidden trigger or bypass menu interactions.
   const trigger=p.getByRole('button',{name:'Open account menu',exact:true});
   const scroll=await p.locator('#main-content').evaluate(e=>e.scrollTop);
   if(scroll>40){
    await p.locator('#main-content').evaluate(e=>e.scrollTo({top:0,behavior:'instant'}));
    await p.waitForFunction(()=>document.getElementById('main-content').scrollTop<=40);
   }
   await trigger.click({timeout:5000});
   await p.getByRole('button',{name:'Show quick actions',exact:true}).click();
  }
  else await p.getByRole('button',{name:'Open quick actions panel',exact:true}).click();
  await panel.waitFor({timeout:15000});
 }
 const closeSheet=async()=>{
  await p.getByRole('button',{name:'Close sheet',exact:true}).last().click();
  // Visibility alone is insufficient: the prior overlapping menu-to-modal
  // lock left the visible account/header permanently aria-hidden.
  const label=compact?'Open account menu':'Open quick actions panel';
  await p.waitForFunction(name=>{
    const node=document.querySelector('button[aria-label="'+name+'"]');
    return !!node&&!node.closest('[aria-hidden="true"],[inert]')&&getComputedStyle(node).pointerEvents!=='none'&&getComputedStyle(document.body).pointerEvents!=='none';
  },label,{timeout:5000});
  // A closing sheet can restore ARIA before the chrome's exit/fade
  // finishes. Wait for the actual accessible, visible trigger, then
  // require it to accept a pointer (no force-click or hidden selector).
  const trigger=p.getByRole('button',{name:label,exact:true});
  await trigger.waitFor({state:'visible',timeout:5000});
  await trigger.click({trial:true,timeout:5000});
 };
 const create=async()=>{await p.locator('[data-workflow-sheet-header]').filter({hasText:'Patient'}).waitFor({timeout:12000});await p.getByText('Step 1 of 4',{exact:true}).waitFor({timeout:12000});await p.getByText('Select patient',{exact:true}).waitFor({timeout:12000});await snap('create');await closeSheet();};
 try{
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await setFixtureRole(p,origin,role);
  await p.addInitScript(t=>localStorage.setItem('theme',t),theme);
  await p.goto(origin+'/emergencies');await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
  await p.locator('[data-mobile-request-row],[data-request-row]').first().waitFor({timeout:20000});
  const cta=p.getByRole('button',{name:'Create new request',exact:true});
  if(width>=1280){
   assert.equal(await cta.count(),canCreate?1:0,'header role gate');
   if(canCreate){assert.ok(await cta.evaluate(e=>e.classList.contains('surface-control')&&!e.classList.contains('bg-foreground')&&!e.classList.contains('bg-primary')),'header CTA shared film');await cta.click();await create();}
  }
  await p.getByRole('button',{name:/^All\b/}).first().click();
  await openPanel();
  const waitForRows=panel.locator('[data-request-panel-row]');await waitForRows.first().waitFor({timeout:12000});
  assert.ok(await waitForRows.count()<=4,'recents capped');assert.equal(await panel.locator('.surface-group').count(),2);
  if(compact)assert.equal(await p.locator('[data-menu-layered] button[aria-label="New request"]').count(),canCreate?1:0,'one menu create');
  assert.equal(await panel.getByRole('button',{name:'New request',exact:true}).count(),canCreate?1:0);
  assert.equal(await panel.getByRole('button',{name:'Stats',exact:true}).count(),1);assert.equal(await panel.getByRole('button',{name:'Filters',exact:true}).count(),1);
  assert.equal(await panel.getByText('Requests overview',{exact:true}).count(),0);
  if(role!=='admin')assert.equal(await panel.getByText('Other Scope Patient',{exact:true}).count(),0,'recent preview should not show another organization for scoped roles');
  for(const row of await waitForRows.all()){const size=await row.evaluate(e=>({h:e.clientHeight,w:e.clientWidth,sw:e.scrollWidth,markers:e.querySelectorAll('[data-orb-status]').length}));assert.ok(size.h<=65&&size.sw<=size.w+1&&size.markers===1,JSON.stringify(size));}
  await snap('grouped');
  if(canCreate){await panel.getByRole('button',{name:'New request',exact:true}).click();await panel.waitFor({state:'detached'});await create();await openPanel();}
  await panel.getByRole('button',{name:'Stats',exact:true}).click();await p.locator('[data-request-statistics]').waitFor({timeout:12000});await panel.waitFor({state:'detached'});await snap('stats');await closeSheet();
  await openPanel();await panel.getByRole('button',{name:'Filters',exact:true}).click();await p.getByText('Filters',{exact:true}).last().waitFor({timeout:12000});await panel.waitFor({state:'detached'});await snap('filters');await closeSheet();
  await openPanel();await waitForRows.first().waitFor({timeout:12000});const row=waitForRows.last(),id=await row.getAttribute('data-request-panel-row'),title=await row.getAttribute('aria-label');
  await row.click();await panel.waitFor({state:'detached'});await p.waitForURL(url=>url.searchParams.get('id')===id);
  const detail=width>=1280?p.locator('[data-desktop-request-workflow][data-request-record="'+id+'"] [data-profile-identity]'):p.locator('[data-profile-identity]:visible').filter({hasText:title.split(',')[0].replace(/^Open /,'')});
  await detail.waitFor({timeout:16000});await snap('exact-request');writes.push(...(await calls(p)).filter(c=>/^(console_(?:accept|dispatch|complete|cancel|update|create|release|approve|decline)|approve_cash|create_emergency)/.test(c.command)));assert.equal(writes.length,0,'quick actions opened only; no mutation');
  assert.equal(errors.length,0,errors.join(';'));console.log(tag,'Requests quick actions PASS');
 }catch(e){await snap('failed').catch(()=>{});console.log(tag,(await p.locator('body').innerText()).slice(0,1800));throw e;}finally{await p.close();}
}
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
