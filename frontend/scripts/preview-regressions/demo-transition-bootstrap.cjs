const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const runtime = require('./browser-runtime.cjs');
const source = fs.readFileSync(path.join(__dirname, '../../public/index.html'), 'utf8');
const start = source.indexOf('<!-- A mode switch deliberately');
const stop = source.indexOf('</script>', start) + '</script>'.length;
const block = source.slice(start, stop);
assert(block.includes('ivisit.console.demo-transition.v1'));
const fixture = '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"><button>Account settings</button></div>' + block + '</body></html>';
const transitionKey = 'ivisit.console.demo-transition.v1', modeKey = 'ivisit.console.isolated-demo.v1';
(async () => {
 const server = http.createServer((_request,response) => response.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture));
 await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
 const origin = 'http://127.0.0.1:' + server.address().port;
 const browser = await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args||[],headless:true});
 try {
  let count=0;
  for (const width of [390, 768, 1024, 1280, 1920]) for (const dark of [false,true]) {
   for (const reducedMotion of ['reduce','no-preference']) {
    const page=await browser.newPage({ viewport:{width,height:900}, reducedMotion });
    await page.goto(origin+'/settings');
    assert.equal(await page.locator('#console-demo-transition').isVisible(),false);
    for (const direction of ['enter','exit']) {
     await Promise.all([
      page.waitForNavigation(),
      page.evaluate(({direction,dark,transitionKey,modeKey})=>{
       if(direction==='enter')sessionStorage.setItem(modeKey,'synthetic'); else sessionStorage.removeItem(modeKey);
       sessionStorage.setItem(transitionKey,JSON.stringify({direction,dark,expires:Date.now()+10000}));
       location.replace(direction==='enter'?'/':'/settings');
      },{direction,dark,transitionKey,modeKey})
     ]);
     const overlay=page.locator('#console-demo-transition');
     await overlay.waitFor();
     assert.equal(await overlay.getAttribute('data-phase'),'arriving');
     assert.equal(await overlay.locator('[data-demo-transition-label]').textContent(),direction==='enter'?'Entering Demo\u2026':'Returning to live\u2026');
     assert.equal(await page.locator('#root').getAttribute('inert'),'');
     assert.equal(await page.evaluate(key=>sessionStorage.getItem(key),transitionKey),null);
     const visual=await overlay.evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,bg:getComputedStyle(el).backgroundColor,animation:getComputedStyle(el).animationName,ring:getComputedStyle(el.querySelector('.console-demo-transition-ring')).animationName}));
     assert.equal(visual.width,width);assert.equal(visual.height,900);
     assert.equal(visual.bg,dark?'rgb(0, 0, 0)':'rgb(248, 250, 252)');
     assert.equal(visual.animation,'none');
     assert.equal(visual.ring,reducedMotion==='reduce'?'none':'ivisit-demo-transition-spin');
     count++;
    }
    await page.close();
   }
  }
  const page=await browser.newPage();
  await page.goto(origin+'/settings');
  for(const test of [{receipt:'not json',marker:null},{receipt:JSON.stringify({direction:'enter',expires:Date.now()-100}),marker:'synthetic'},{receipt:JSON.stringify({direction:'enter',expires:Date.now()+10000}),marker:null}]){
   await Promise.all([page.waitForNavigation(),page.evaluate(({test,transitionKey,modeKey})=>{
    sessionStorage.setItem(transitionKey,test.receipt);
    if(test.marker)sessionStorage.setItem(modeKey,test.marker);else sessionStorage.removeItem(modeKey);
    location.replace('/');
   },{test,transitionKey,modeKey})]);
   assert.equal(await page.locator('#console-demo-transition').isVisible(),false);
   assert.equal(await page.locator('#root').getAttribute('inert'),null);
  }
  console.log('PASS: '+count+' real navigation arrivals at five widths, both themes, both motion settings; malformed, stale, mismatched receipts remain inert.');
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1);});
