const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),fs=require('fs'),assert=require('assert/strict');
const origin=process.env.PREVIEW_SERVE_URL,output=process.env.PREVIEW_EVIDENCE_DIR;
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||'')&&output);fs.mkdirSync(output,{recursive:true});
(async()=>{
const browser=await chromium.launch({executablePath:await runtime.executablePath(),headless:true,args:runtime.args});
const results=[];
for(const [width,theme] of [[390,'dark'],[1536,'light'],[820,'dark'],[390,'light'],[1536,'dark']].filter(([width,theme])=>!process.env.PREVIEW_ROUTE_WIDTH||width===Number(process.env.PREVIEW_ROUTE_WIDTH)).filter(([width,theme])=>!process.env.PREVIEW_ROUTE_QUICK||width===390&&theme==='dark'||width===1536&&theme==='light'||width===820)){
 const c=await browser.newContext({viewport:{width,height:844},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
 await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
 await c.route('**/*',r=>new URL(r.request().url()).origin!==origin?r.abort():r.continue());
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const capture=async label=>{await p.waitForTimeout(300);await p.screenshot({path:output+'/'+width+'-'+theme+'-'+label+'.png'});};
 const verifyOne=async()=>{const button=p.getByRole('button',{name:'Ask Ivi',exact:true});await button.first().waitFor();assert.equal(await button.count(),1);const marks=await p.locator('[data-ivi-mark]').evaluateAll(nodes=>nodes.filter(x=>x.getBoundingClientRect().width>0&&getComputedStyle(x).visibility!=='hidden').length);assert.equal(marks,1);};
 try{
  await p.goto(origin+'/analytics',{waitUntil:'domcontentloaded',timeout:120000});await p.getByRole('button',{name:'Demo controls'}).click();await p.locator('section.console-demo-panel select').first().selectOption('admin');await p.waitForTimeout(800);if(await p.getByRole('button',{name:'Demo controls'}).getAttribute('aria-expanded')==='true')await p.getByRole('button',{name:'Demo controls'}).click();
  if(!p.url().endsWith('/analytics'))await p.goto(origin+'/analytics',{waitUntil:'domcontentloaded'});
  await p.locator('[data-analytics-experience]').waitFor();await verifyOne();await capture('analytics');
  assert.equal(await p.getByRole('button',{name:'Explain these numbers',exact:true}).count(),0);
  const back=p.getByRole('button',{name:'Go back'});await back.first().waitFor();assert.ok(await back.first().locator('svg[data-page-back-glyph]').count());
  await p.getByRole('button',{name:'Ask Ivi',exact:true}).click();await p.locator('[data-ivi-context-label]').getByText('Analytics',{exact:true}).waitFor();await p.getByText('Statistics',{exact:true}).and(p.locator(':visible')).first().waitFor();await capture('analytics-context');await p.getByRole('button',{name:'Close Ivi'}).click();
  for(const pathname of ['/','/hospitals','/emergencies','/doctors','/verification','/wallet','/support-tickets','/organizations','/health-news','/subscriptions','/insurance','/visits','/pricing','/ambulances','/users','/settings','/notifications','/search'].filter(path=>!process.env.PREVIEW_ROUTE_QUICK||['/','/search'].includes(path))){
    await p.goto(origin+pathname,{waitUntil:'domcontentloaded'});await verifyOne();if(pathname==='/search'){const input=p.getByRole('textbox',{name:'Search query'});await input.fill('Ada');await input.press('Enter');await p.getByText(/Ada/).first().waitFor();await verifyOne();assert.equal(await p.getByRole('button',{name:'Ask Ivi about these results'}).count(),0);await p.getByRole('button',{name:'Ask Ivi',exact:true}).click();await p.locator('[data-ivi-context-label]').getByText('Search',{exact:true}).waitFor();await p.getByText('Search: Ada',{exact:true}).first().waitFor();await capture('search-context');await p.getByRole('button',{name:'Close Ivi'}).click();}if(pathname==='/'){await p.getByRole('button',{name:'Ask Ivi',exact:true}).click();await p.getByRole('heading',{name:'What would you like to do?'}).waitFor();await p.getByRole('button',{name:'Close Ivi'}).click();}
  }
  assert.equal(errors.length,0,errors.join('\n'));results.push({width,theme,pass:true});console.log(width,theme,'PASS');
 }catch(error){await capture('FAIL');results.push({width,theme,error:error.message});console.log(width,theme,'FAIL',error.message);}
 finally{await c.close();fs.writeFileSync(output+'/report.json',JSON.stringify(results,null,2));}
}await browser.close();if(results.some(x=>!x.pass))process.exitCode=1;
})().catch(error=>{console.error(error);process.exit(1)});
