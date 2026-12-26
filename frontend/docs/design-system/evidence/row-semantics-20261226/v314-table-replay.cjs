const {chromium}=require('/Users/dyrane/deoset-search/node_modules/playwright');const assert=require('node:assert/strict');const o='http://127.0.0.1:4704';
(async()=>{const b=await chromium.launch();try{await Promise.all([1280,1440].flatMap(width=>['light','dark'].map(async theme=>{const p=await b.newPage({viewport:{width,height:900},reducedMotion:'reduce',colorScheme:theme,serviceWorkers:'block'});try{await p.route('**/*',r=>new URL(r.request().url()).origin===o&&r.request().method()==='GET'?r.continue():r.abort());await p.addInitScript(t=>localStorage.setItem('theme',t),theme);let donor;
for(const [route,prefix,attr,button]of [['/emergencies','request','data-request-row','Details for'],['/hospitals','hospital','data-hospital-row','View details for']]){
 await p.goto(o+route);await p.locator('[data-'+prefix+'-timestamp]').first().waitFor({timeout:20000});const rows=p.locator('['+attr+']');const cells=p.locator('[data-'+prefix+'-timestamp]');
 const data=await cells.evaluateAll(es=>es.map(e=>{const a=e.querySelector('[data-table-time]'),b=e.querySelector('[data-table-day]');const css=x=>{const s=getComputedStyle(x);return [s.fontSize,s.fontWeight,s.lineHeight,s.color,s.textAlign,s.fontVariantNumeric]};return{time:a.innerText,day:b.innerText,timeCSS:css(a),dayCSS:css(b),overflow:e.scrollWidth>e.clientWidth};}));
 assert.ok(data.length>0);assert.ok(data.every(d=>!d.overflow&&d.time&&d.day));assert.equal(await rows.locator('button[aria-label^="'+button+'"] .lucide-chevron-right').count(),await rows.count());
 if(donor){assert.deepEqual(data[0].timeCSS,donor.timeCSS);assert.deepEqual(data[0].dayCSS,donor.dayCSS)}else donor=data[0];
 console.log('PASS',width,theme,prefix,JSON.stringify(data[0]),'rows',data.length);
}
await p.goto(o+'/pricing');await p.locator('[data-pricing-row]').first().waitFor();assert.equal(await p.locator('[data-pricing-row] .lucide-chevron-right').count(),0);console.log('PASS',width,theme,'pricing no redundant table caret');
}finally{await p.close()}})));}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
