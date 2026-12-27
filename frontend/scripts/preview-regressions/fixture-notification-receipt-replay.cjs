const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const origin='http://127.0.0.1:4568', serve=process.env.PREVIEW_SERVE_URL, out=process.env.PREVIEW_EVIDENCE_DIR, root=process.env.PREVIEW_BUILD_DIR;
const {validateBuild}=require('../preview-artifact-gate.cjs');
assert.ok(root&&out&&/^http:\/\/127\.0\.0\.1:\d+$/.test(serve));fs.mkdirSync(out,{recursive:true});
const wait=async(p,fn)=>p.waitForFunction(fn,undefined,{timeout:12000});
const read=p=>p.evaluate(()=>window.__ivisitNativeFixture.readNotificationReceipts());
(async()=>{
  assert.deepEqual(await (await fetch(serve+'/ivisit-preview-build.json')).json(),validateBuild(root));
  const browser=await chromium.launch({channel:'chrome',headless:true});const results=[];
  try {
    for(const [width,height,theme,role] of [[390,740,'light','org_admin'],[390,740,'dark','org_admin'],[820,900,'light','org_admin'],[820,900,'dark','org_admin'],[1536,900,'light','org_admin'],[1536,900,'dark','org_admin'],[390,740,'light','admin'],[1536,900,'dark','admin'],[390,740,'dark','doctor']]){
      const ctx=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));const name=[width,theme,role].join('-');
      try {
        await ctx.addCookies([{name:'ivisit-native-fixture',value:role,url:origin},{name:'ivisit-native-domain-count',value:'12',url:origin}]);
        await ctx.addInitScript(t=>{window.__ivisitFixtureNotificationReceipt=true;localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
        await ctx.route('**/*',async r=>{const u=r.request().url();if(new URL(u).origin!==origin||!['GET','HEAD'].includes(r.request().method()))return r.abort();try{return await r.fulfill({response:await r.fetch({url:u.replace(origin,serve),maxRedirects:0})})}catch{try{await r.abort()}catch{}}});
        await p.goto(origin+'/notifications');await wait(p,()=>Boolean(window.__ivisitNativeFixture));
        const rows=await read(p), own=rows.find(r=>r.title==='Synthetic receipt ready'),outside=rows.find(r=>r.title==='Historical out-of-scope receipt');
        assert.ok(own&&outside);assert.ok(rows.every(r=>r.user_id===own.user_id));assert.ok(!rows.some(r=>r.title==='Foreign recipient fixture'));
        const title=p.getByText('Synthetic receipt ready',{exact:true});await title.waitFor({state:'visible',timeout:12000});assert.equal(await p.getByText('Foreign recipient fixture',{exact:true}).count(),0);
        const open=p.getByRole('button',{name:'Open Synthetic receipt ready',exact:true});
        if(role==='doctor') {assert.equal(await open.count(),0,'nonfinance role must not open payment');await title.click();await wait(p,()=>window.__ivisitNativeFixture.readNotificationReceipts().then(rows=>rows.find(r=>r.title==='Synthetic receipt ready')?.read===true));assert.ok(p.url().includes('/notifications'));results.push({name,denied:true,errors});continue;}
        await open.click();await p.waitForURL(url=>url.pathname==='/wallet'&&url.searchParams.get('id')===own.target_id);await p.locator('[data-modal-shell] [data-wallet-record-summary]:visible').first().waitFor({state:'visible',timeout:12000});
        await wait(p,()=>window.__ivisitNativeFixture.readNotificationReceipts().then(rows=>rows.find(r=>r.title==='Synthetic receipt ready')?.read===true));
        const detail=p.locator('[data-modal-shell] [data-request-details-trigger] button:visible').first();await detail.click();const evidence=p.locator('[data-modal-shell] [data-wallet-record-evidence]:visible').first();await evidence.waitFor();assert.ok((await evidence.innerText()).includes(own.target_id),'different receipt reference opened');
        await p.screenshot({path:path.join(out,name+'-exact-receipt.png')});
        await p.goBack();await p.waitForURL('**/notifications');await title.waitFor();
        if(role==='org_admin'){
          await p.getByRole('button',{name:'Open Historical out-of-scope receipt',exact:true}).click();await p.waitForURL(url=>url.pathname==='/wallet'&&url.searchParams.get('id')===outside.target_id);await p.getByText('This payment is unavailable in your current workspace.',{exact:true}).waitFor();assert.equal(await p.locator('[data-modal-shell] [data-wallet-record-summary]:visible').count(),0,'out-of-scope receipt opened');
          await p.goBack();await p.waitForURL('**/notifications');await title.waitFor();
        }
        const mark=p.getByRole('button',{name:/Mark (all|shown) as read/}).first();if(await mark.isVisible())await mark.click();await wait(p,()=>window.__ivisitNativeFixture.readNotificationReceipts().then(rows=>rows.filter(r=>!r.dismissed_at).every(r=>r.read)));
        const ownSection=title.locator('xpath=ancestor::section[1]');await ownSection.getByRole('button',{name:'Clear',exact:true}).click();await wait(p,()=>window.__ivisitNativeFixture.readNotificationReceipts().then(rows=>Boolean(rows.find(r=>r.title==='Synthetic receipt ready')?.dismissed_at)));
        assert.equal(await title.count(),0);await p.screenshot({path:path.join(out,name+'-cleared.png')});assert.deepEqual(errors,[]);results.push({name,scope:role,receipt:own.target_id,foreignDenied:role==='org_admin',readback:true,clear:true,errors});
      }catch(e){results.push({name,error:e.message,errors});try{await p.screenshot({path:path.join(out,name+'-failure.png')})}catch{}}finally{await ctx.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results.at(-1)));}
    }
  }finally{await browser.close();}if(results.some(r=>r.error||r.errors.length))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
