// Empty demo evidence register and in-scope access UI. File permissions are
// separately verified by verificationEvidenceReader.test.js, with no live data.
const {setFixtureRole}=require('./native-fixture.cjs');
const runtime=require('./browser-runtime.cjs');
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin='http://127.0.0.1:4568',out=process.env.FIXTURE_OUT;
assert.ok(out);fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
try{for(const [width,height] of [[390,844],[1536,960]])for(const role of ['admin','org_admin']){
 const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await setFixtureRole(p,origin,role);await p.goto(origin+'/hospitals');
  await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
  const row=p.locator(width<1280?'[data-mobile-hospital-row]':'[data-hospital-row]').filter({visible:true}).first();
  await row.waitFor();const btn=row.getByRole('button',{name:/^View |^Open /}).first();
  if(await btn.count()&&await btn.isVisible())await btn.click();else await row.click();
  assert.equal(await p.getByRole('button',{name:/^Documents/}).filter({visible:true}).count(),0);
  const documents=p.getByRole('button',{name:/^Record and verification/}).filter({visible:true}).last();
  await documents.waitFor();await documents.click();
  await p.getByText('No documents yet.',{exact:true}).filter({visible:true}).last().waitFor();
  await p.screenshot({path:path.join(out,width+'-'+role+'.png')});
  console.log('PASS hospital document entry',width,role);
 }finally{await p.close();}
}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
