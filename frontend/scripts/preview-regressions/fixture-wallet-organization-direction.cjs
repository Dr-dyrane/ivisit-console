const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const origin='http://127.0.0.1:4568',serve=process.env.PREVIEW_SERVE_URL,out=process.env.PREVIEW_EVIDENCE_DIR,root=process.env.PREVIEW_BUILD_DIR;
assert.ok(root&&out&&/^http:\/\/127\.0\.0\.1:\d+$/.test(serve));
const {validateBuild}=require('../preview-artifact-gate.cjs');
fs.mkdirSync(out,{recursive:true});
const selectors='[data-mobile-payment-row], [data-tablet-row-trigger], [data-payment-row]';
const trigger='[data-request-details-trigger] button:visible, [data-wallet-record-rail] [data-info-disclosure] summary:visible';
(async()=>{
 assert.deepEqual(await(await fetch(serve+'/ivisit-preview-build.json')).json(),validateBuild(root));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const results=[];
 try {
 for(const [width,height,theme] of [[320,568,'light'],[320,568,'dark'],[390,664,'light'],[390,664,'dark'],[820,900,'light'],[820,900,'dark'],[1536,900,'light'],[1536,900,'dark']]){
  const name=`${width}x${height}-${theme}`;
  const context=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
  const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  try {
   await context.addCookies([{name:'ivisit-native-fixture',value:'org_admin',url:origin},{name:'ivisit-native-domain-count',value:'12',url:origin}]);
   await context.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
   await context.route('**/*',async r=>{const u=r.request().url();if(new URL(u).origin!==origin||!['GET','HEAD'].includes(r.request().method()))return r.abort();try{return await r.fulfill({response:await r.fetch({url:u.replace(origin,serve),maxRedirects:0})})}catch{try{await r.abort()}catch{}}});
   await p.goto(origin+'/wallet?tab=payments');
   await p.waitForFunction(()=>window.__ivisitNativeFixture?.identity?.persona==='org_admin');
   await p.locator(selectors).first().waitFor({state:'visible'});
   assert.equal(await p.getByRole('tab',{name:/Transactions|Transaction History/i}).count(),0,'Organization ledger leaked');
   assert.ok(await p.getByText('Credits · Patient receipts',{exact:true}).count(),'No receipt group');
   assert.ok(await p.getByText('Debits · iVisit fees',{exact:true}).count(),'No fee group');
   const all=await p.locator(selectors).evaluateAll(els=>els.map(e=>({text:e.innerText,bounds:{x:e.getBoundingClientRect().x,right:e.getBoundingClientRect().right},amount:[...e.querySelectorAll('*')].filter(n=>n.childElementCount===0&&/^[+-]\s*\$?\s*[\d.]/.test(n.textContent.trim())).map(n=>({text:n.textContent.trim(),color:getComputedStyle(n).color,weight:getComputedStyle(n).fontWeight})),icons:[...e.querySelectorAll('svg')].map(n=>n.getAttribute('class')||'')})));
   assert.ok(all.some(r=>r.amount.some(a=>a.text.startsWith('+')&&Number(a.weight)>=600)),'No signed bold receipt');
   assert.ok(all.some(r=>r.amount.some(a=>a.text.startsWith('-')&&Number(a.weight)>=600)),'No signed bold fee');
   const credit=all.find(r=>r.amount.some(a=>a.text.startsWith('+'))),debit=all.find(r=>r.amount.some(a=>a.text.startsWith('-')));
   assert.notEqual(credit.amount.find(a=>a.text.startsWith('+')).color,debit.amount.find(a=>a.text.startsWith('-')).color,'Direction color identity is identical');
   assert.ok(credit.icons.some(c=>c.includes('arrow-down-left'))&&debit.icons.some(c=>c.includes('arrow-up-right')),'Direction glyphs missing');
   assert.ok(all.every(r=>r.bounds.right<=width+1),'Horizontal row clipping');
   for(const direction of ['receipt','fee']){
    const row=direction==='fee'?p.locator(selectors).filter({hasText:'iVisit platform fee'}).first():p.locator(selectors).filter({hasText:/\+\s*\$/}).first();
    await row.click();
    const summary=p.locator('[data-wallet-record-summary]:visible').first();await summary.waitFor({state:'visible'});
    const text=await summary.innerText();assert.match(text,direction==='fee'?/Recorded iVisit fee/:/Gross patient receipt/);
    const details=p.locator(trigger).first();await details.waitFor({state:'visible'});await p.waitForTimeout(250);
    const bb=await details.boundingBox();assert.ok(bb&&bb.y>=0&&bb.y+bb.height<=height+1,`First paint detail inaccessible at ${name}: ${JSON.stringify(bb)}`);
    assert.equal(await summary.locator('[data-canon-hairline],input,textarea').count(),0,'First paint row grammar');
    await p.screenshot({path:path.join(out,`${name}-${direction}-summary.png`)});
    await details.click();const evidence=p.locator('[data-wallet-record-evidence]:visible').first();await evidence.waitFor({state:'visible'});assert.match(await evidence.innerText(),/Reference/);
    await p.screenshot({path:path.join(out,`${name}-${direction}-details.png`)});
    // Re-open list independently; do not accidentally select another record by focus.
    await p.goto(origin+'/wallet?tab=payments');await p.locator(selectors).first().waitFor({state:'visible'});
   }
   assert.deepEqual(errors,[]);results.push({name,rows:all.length,passed:true});
  } catch(e){results.push({name,error:e.message,errors});await p.screenshot({path:path.join(out,`${name}-failure.png`)}).catch(()=>{});}
  finally{await context.close()}
  fs.writeFileSync(path.join(out,'organization-direction-report.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results.at(-1)));
 }
 }finally{await browser.close()}
 assert.ok(results.every(r=>r.passed),JSON.stringify(results));
})().catch(e=>{console.error(e.message);process.exitCode=1});
