// Exact synthetic build only. No live writes, sign-out, or Demo transitions.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const runtime=require('./browser-runtime.cjs');
const {validateBuild}=require('../preview-artifact-gate.cjs');
const {setFixtureRole,calls}=require('./native-fixture.cjs');
const artifactRoot=process.env.REFERENCE_ARTIFACT_ROOT;
const origin='http://127.0.0.1:4568';
(async()=>{
 const stamp=validateBuild(artifactRoot);
 assert.equal(stamp.origin,origin);
 assert.deepEqual(await (await fetch(origin+'/ivisit-preview-build.json')).json(),stamp);
 const browser=await chromium.launch({headless:true,executablePath:await runtime.executablePath(),args:runtime.args});
 try {
 for(const width of [390,834,1440]){
  const page=await browser.newPage({viewport:{width,height:852},reducedMotion:'reduce'});
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await setFixtureRole(page,origin,'admin');
  await page.goto(origin+'/'); 
  const trigger=page.getByRole('button',{name:'Open account menu',exact:true}).first();
  await trigger.click({timeout:20000});
  const menu=page.locator('[data-menu-layered]:visible');
  await menu.waitFor();
  const verify=async()=>{
    const groups=await menu.locator('[data-group-surface]:visible').evaluateAll(els=>els.map(el=>{const s=getComputedStyle(el);return {plane:el.dataset.groupSurface,background:s.backgroundColor,image:s.backgroundImage,shadow:s.boxShadow,left:s.paddingLeft,right:s.paddingRight}}));
    assert.ok(groups.length>0);
    for(const g of groups){assert.equal(g.plane,'page');assert.equal(g.background,'rgba(0, 0, 0, 0)');assert.equal(g.image,'none');assert.equal(g.shadow,'none');assert.equal(g.left,'0px');assert.equal(g.right,'0px');}
    return groups.length;
  };
  assert.equal(await menu.getByRole('button',{name:'Today',exact:true}).getAttribute('aria-current'),'page');
  const initial=await verify();
  const more=menu.getByRole('button',{name:'More destinations'});
  await more.click();assert.equal(await more.getAttribute('aria-expanded'),'true');await verify();
  const theme=menu.getByRole('button',{name:'Toggle theme'});
  await theme.click();await verify();await theme.click();
  await menu.getByRole('button',{name:'Hospitals',exact:true}).click();
  await page.waitForURL('**/hospitals');
  await trigger.click(); await menu.getByRole('button',{name:'Show quick actions'}).click();
  await menu.getByText('Hospital actions',{exact:true}).waitFor();
  const context=await verify();
  assert.ok((await menu.getByRole('button',{name:'Show quick actions'}).getAttribute('aria-pressed'))==='true');
  assert.ok(!((await calls(page)).some(c=>/approve|dispatch|cash|payment|cancel/i.test(c.command))));
  console.log(width, 'primary:',initial,'context:',context,'groups transparent in both themes; navigation and toggle work');
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
