const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const origin='http://127.0.0.1:4568',serve=process.env.PREVIEW_SERVE_URL,out=process.env.PREVIEW_EVIDENCE_DIR,root=process.env.PREVIEW_BUILD_DIR;
assert.ok(root&&out&&/^http:\/\/127\.0\.0\.1:\d+$/.test(serve));
const {validateBuild}=require('../preview-artifact-gate.cjs');fs.mkdirSync(out,{recursive:true});
(async()=>{assert.deepEqual(await (await fetch(serve+'/ivisit-preview-build.json')).json(),validateBuild(root));const browser=await chromium.launch({channel:'chrome',headless:true});const results=[];
for(const width of [390,820,1024])for(const theme of ['light','dark']){
 const c=await browser.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});let p=await c.newPage();let r={width,theme};
 try{await c.addCookies([{name:'ivisit-native-fixture',value:'admin',url:origin},{name:'ivisit-native-domain-count',value:'12',url:origin}]);await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
 await c.route('**/*',async route=>{let u=route.request().url();if(new URL(u).origin!==origin||!['GET','HEAD'].includes(route.request().method()))return route.abort();try{return await route.fulfill({response:await route.fetch({url:u.replace(origin,serve),maxRedirects:0})})}catch{return route.abort()}});
 await p.goto(origin+'/support-tickets');await p.locator('[data-orb-status]:visible').first().waitFor();
 r.markers=await p.locator('[data-orb-status]:visible').evaluateAll(nodes=>nodes.map(n=>({state:n.dataset.orbStatus,cls:n.className,svg:n.querySelector('svg')?.innerHTML,color:getComputedStyle(n).color,title:n.title,parent:n.closest('[data-mobile-support-row],[data-tablet-record-row]')?.innerText})));
 const states=['urgent','high','open'];for(const state of states)assert.ok(r.markers.some(x=>x.state===state),state+' missing');
 const urgent=r.markers.find(x=>x.state==='urgent'),high=r.markers.find(x=>x.state==='high'),open=r.markers.find(x=>x.state==='open');assert.match(urgent.cls,/text-destructive/);assert.match(high.cls,/text-amber/);assert.match(open.cls,/text-amber/);assert.equal(new Set([urgent.svg,high.svg,open.svg]).size,3);assert.notEqual(urgent.color,open.color);
 await p.screenshot({path:out+'/'+width+'-'+theme+'-support.png'});
 await p.goto(origin+'/subscriptions');await p.locator('[data-orb-status]:visible').first().waitFor();
 r.subscribers=await p.locator('[data-orb-status]:visible').evaluateAll(nodes=>nodes.map(n=>({status:n.dataset.orbStatus,cls:n.className,color:getComputedStyle(n).color,title:n.title})));
 for(const marker of r.subscribers){if(marker.status==='pending')assert.match(marker.cls,/text-amber/);if(marker.status==='bounced')assert.match(marker.cls,/text-destructive/);if(marker.status==='active')assert.match(marker.cls,/text-emerald/);}
 await p.screenshot({path:out+'/'+width+'-'+theme+'-subscriptions.png'});r.pass=true;
 }catch(e){r.error=e.message;await p.screenshot({path:out+'/'+width+'-'+theme+'-FAIL.png'}).catch(()=>{});}finally{await c.close();}results.push(r);console.log(width,theme,r.pass,r.error);
}
fs.writeFileSync(out+'/report.json',JSON.stringify(results,null,2));await browser.close();if(results.some(r=>!r.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1})
