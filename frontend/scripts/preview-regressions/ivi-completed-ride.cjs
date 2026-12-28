const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),fs=require('fs'),assert=require('assert/strict');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR;
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);fs.mkdirSync(output,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});
 for(const [width,role] of [[390,'org_admin'],[1536,'viewer']]){
  const c=await b.newContext({viewport:{width,height:844},serviceWorkers:'block'});
  let modelCalls=0;await c.route('**/*',r=>{const url=new URL(r.request().url());if(url.origin===origin)return r.continue();if(url.pathname==='/ivi-intent')modelCalls++;return r.abort();});
  const p=await c.newPage();await p.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:90000});
  await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('section.console-demo-panel select').first().selectOption(role);await p.waitForTimeout(700);
  if(await p.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true')await p.getByRole('button',{name:'Demo controls'}).click();
  await p.getByRole('button',{name:'Ask Ivi',exact:true}).first().click();
  await p.getByLabel('Ask a question',{exact:true}).fill('whos ride just git completed?');await p.getByRole('button',{name:'Send message'}).click();
  const conversation=p.getByRole('region',{name:'Ivi request conversation'});
  await conversation.waitFor();await p.getByText(/No completed rides|Latest completed ride|most recently recorded ambulance completion|Completion time unavailable|Access unavailable/).first().waitFor();
  const result=await conversation.innerText();assert.ok(!result.includes('No verified guide matched'));assert.ok(!result.includes('Rides unavailable'));assert.equal(modelCalls,0);
  if(role==='viewer')assert.match(result,/Access unavailable/);
  console.log(width,role,result.slice(0,450));await p.screenshot({path:output+'/'+role+'.png'});await c.close();
 }await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
