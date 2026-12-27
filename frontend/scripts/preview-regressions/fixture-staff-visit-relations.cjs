const {setFixtureRole}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),sp=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true}),origin='http://127.0.0.1:4568';try{
 for(const width of [390,1536])for(const role of ['admin','org_admin'])for(const source of ['staff','scheduled']){
  const p=await b.newPage({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());await setFixtureRole(p,origin,role);await p.addInitScript(()=>{window.__ivisitFixtureScheduledVisits=true;localStorage.setItem('theme','dark')});
  await p.goto(origin+'/search');await p.getByRole('textbox',{name:'Search query'}).fill(source==='staff'?'Ada':'APT-DEMO-10');
  const row=source==='staff'?p.locator('[data-mobile-doctor-row]:visible').filter({hasText:'Demo Dr. Ada'}).first():p.locator('[data-search-visit-row]:visible').filter({hasText:'APT-DEMO-10'}).first();
  await row.waitFor();const id=await row.getAttribute(source==='staff'?'data-mobile-doctor-row':'data-search-visit-row');assert.ok(id);await row.click();
  await p.waitForURL(url=>url.pathname===(source==='staff'?'/doctors':'/visits')&&url.searchParams.get('id')===id&&(source==='staff'||url.searchParams.get('source')==='scheduled'));
  if(source==='staff')await p.getByText('Staff details',{exact:true}).first().waitFor();else await p.locator('[data-visit-record-summary]:visible').waitFor();
  const action=p.getByRole('button',{name:source==='staff'?'Explain staff status':'Explain visit lifecycle',exact:true}).last();await action.click();
  const cop=p.locator('[data-copilot-mobile-body]:visible,[data-copilot-rail]:visible').first();await cop.waitFor();await p.waitForFunction(()=>[...document.querySelectorAll('[data-copilot-mobile-body],[data-copilot-rail]')].some(e=>e.getBoundingClientRect().width>0&&e.innerText.length>20));
  assert.equal(await cop.getByRole('button',{name:/confirm|approve|save changes/i}).and(p.locator(':visible')).count(),0);assert.equal(errors.length,0);
  await p.screenshot({path:path.join(process.env.FIXTURE_OUT,width+'-'+role+'-'+source+'-record-copilot.png')});console.log(width,role,source,'exact Search record to Copilot PASS');await p.close();
 }
 for(const [role,want] of [['admin',10],['org_admin',10],['org_empty',0],['driver',null]]){
  const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());await setFixtureRole(p,origin,role);await p.addInitScript(()=>{window.__ivisitFixtureScheduledVisits=true;localStorage.setItem('theme','light')});
  await p.goto(origin+'/');await p.getByRole('button',{name:'Open account menu'}).first().click();await p.locator('[data-menu-layered]').waitFor();const more=p.getByRole('button',{name:'More destinations'});if(await more.count())await more.first().click();
  const row=p.locator('[data-menu-layered]').getByRole('button',{name:'Visits',exact:true});if(want===null){assert.equal(await row.count(),0);}else{await row.waitFor();await p.waitForFunction(want=>[...document.querySelectorAll('[data-menu-layered] button[aria-label=Visits]')].some(e=>e.getAttribute('aria-description')===want+' records'),want);}
  await p.screenshot({path:path.join(process.env.FIXTURE_OUT,'nav-count-'+role+'.png')});console.log(role,want,'scoped exact Visit navigation count PASS');await p.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
