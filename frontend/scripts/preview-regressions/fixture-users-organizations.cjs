// Integrated, local-only acceptance matrix for the two identity/registry domains.
const {setFixtureRole}=require('./native-fixture.cjs');
const runtime=require('./browser-runtime.cjs');
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin='http://127.0.0.1:4568',out=process.env.FIXTURE_OUT;
assert.ok(out,'FIXTURE_OUT required');fs.mkdirSync(out,{recursive:true});
const rowSelector={users:'[data-mobile-user-row],[data-tablet-record-row],[data-user-row]',organizations:'[data-mobile-organization-row],[data-tablet-record-row],[data-organization-row]'};
async function openRecord(page,domain){
 const row=page.locator(rowSelector[domain]).filter({visible:true}).first();await row.waitFor({timeout:20000});
 const tableAction=row.getByRole('button',{name:/^View /}).first(),tabletAction=row.getByRole('button',{name:/^Open /}).first();
 if(await tableAction.count()&&await tableAction.isVisible())await tableAction.click();
 else if(await tabletAction.count()&&await tabletAction.isVisible())await tabletAction.click();
 else await row.click();
}
(async()=>{const b=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});try{
 for(const [width,height] of [[320,844],[700,900],[1194,834],[1280,800],[1536,960]])for(const theme of ['light','dark'])for(const domain of ['users','organizations']){
  const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block',hasTouch:width<1280});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  try{await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());await p.addInitScript(t=>localStorage.setItem('theme',t),theme);await setFixtureRole(p,origin,'admin');await p.goto(origin+'/'+domain);
  await p.locator(rowSelector[domain]).filter({visible:true}).first().waitFor({timeout:20000});
  await p.waitForTimeout(250);assert.equal(await p.locator('[data-overview-group] [data-canon-hairline]:visible').count(),0,'CLC hairline');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'page overflow');
  await p.screenshot({path:path.join(out,`${domain}-${width}-${theme}-directory.png`)});
  await openRecord(p,domain);
  if(domain==='users') {await p.getByText('View details',{exact:true}).filter({visible:true}).last().waitFor({timeout:15000});assert.equal(await p.getByRole('button',{name:'Save changes',exact:true}).filter({visible:true}).count(),0);}
  else {await p.locator('[data-organization-first-paint]:visible').last().waitFor({timeout:15000});assert.equal(await p.getByRole('button',{name:'Save changes',exact:true}).filter({visible:true}).count(),0);}
  await p.screenshot({path:path.join(out,`${domain}-${width}-${theme}-detail.png`)});
  if(domain==='users'){
    const current=p.locator('[data-user-workflow-stage]:visible').last();
    await current.getByRole('button',{name:'View details',exact:true}).click();
    await current.getByRole('button',{name:'Contact and identity'}).click();
    await current.getByText('Email',{exact:true}).waitFor();
    await p.getByRole('button',{name:'Back to previous step'}).filter({visible:true}).last().click();
    await current.getByRole('button',{name:'Contact and identity'}).waitFor();
    await current.getByRole('button',{name:/Full name/}).click();
    const input=current.locator('#user-field');
    await input.waitFor();
    assert.equal(await input.evaluate(el=>document.activeElement===el),true,'inline field auto-focus');
    await p.getByRole('button',{name:'Back to previous step'}).filter({visible:true}).last().click();
    await current.getByRole('button',{name:'Contact and identity'}).waitFor();
  }
  if(domain==='organizations'){
    assert.equal(await p.getByRole('button',{name:/^Documents/}).filter({visible:true}).count(),0);
    const documents=p.getByRole('button',{name:/^Verification/}).filter({visible:true}).last();
    await documents.waitFor();await documents.click();
    await p.getByText('No documents yet.',{exact:true}).filter({visible:true}).last().waitFor();
    assert.equal(await p.getByRole('button',{name:/^Save changes/}).filter({visible:true}).count(),0);
    await p.screenshot({path:path.join(out,`documents-${width}-${theme}.png`)});
  }
  assert.equal(errors.length,0,errors.join(';'));console.log(`PASS ${domain} ${width} ${theme}`);
  }catch(e){await p.screenshot({path:path.join(out,`${domain}-${width}-${theme}-failure.png`)}).catch(()=>{});throw e;}finally{await p.close();}
 }
}finally{await b.close();}})().catch(e=>{console.error(e.message);process.exitCode=1;});
