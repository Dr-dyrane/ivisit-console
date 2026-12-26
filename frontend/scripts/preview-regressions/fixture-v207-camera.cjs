const {setFixtureRole}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),sp=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),path=require('node:path');
const origin=process.env.FIXTURE_ORIGIN||'http://127.0.0.1:4568';
const final=process.env.FINAL==='1';
(async()=>{const b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});try{
const p=await b.newPage({viewport:{width:834,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin===origin)return r.continue();if(['http://127.0.0.1:4571','http://127.0.0.1:4568'].includes(u.origin)){const resp=await r.fetch({url:origin+u.pathname+u.search});return r.fulfill({response:resp,headers:{...resp.headers(),'access-control-allow-origin':origin}})}return r.abort();});
await setFixtureRole(p,origin,'org_admin');await p.addInitScript(()=>localStorage.setItem('theme','dark'));
await p.goto(origin+'/hospitals');await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});await p.locator('[data-mobile-hospital-row]').first().waitFor({timeout:20000});await p.locator('[data-mobile-hospital-row]').first().click();
const camera=p.locator('[data-photo-phase=camera]:visible');
for(const [w,h] of [[768,1024],[834,1194],[895,900],[896,900],[1023,768],[1024,768],[1050,768],[1194,834],[1279,834],[1280,834],[1366,768],[1440,900]]) {
await p.setViewportSize({width:w,height:h});await p.waitForTimeout(500);
if(!await camera.count()){const row=p.locator('[data-mobile-hospital-row]:visible,[data-hospital-row]:visible').first();if(await row.count())await row.click();}
await camera.first().waitFor({timeout:12000});const report=await camera.first().evaluate(e=>{
const b=e.getBoundingClientRect(),rect=q=>({x:q.x,y:q.y,w:q.width,h:q.height,right:q.right,bottom:q.bottom});
const ancestor=[];let a=e.parentElement,clipped=false;
while(a&&a!==document.documentElement){const s=getComputedStyle(a),r=a.getBoundingClientRect();if(/hidden|clip|scroll|auto/.test(s.overflowX)){const right=r.left+a.clientWidth;const outside=b.left <r.left-1||b.right>right+1;clipped||=outside;ancestor.push({name:a.tagName,attr:a.getAttributeNames().filter(n=>n.startsWith('data')).join(','),l:r.left,r:right,overflow:s.overflowX,outside});}a=a.parentElement}
const points=[[b.left+5,b.top+b.height/2],[b.right-5,b.top+b.height/2],[b.left+b.width/2,b.top+5],[b.left+b.width/2,b.bottom-5]].map(([x,y])=>{const hit=document.elementFromPoint(x,y);return e===hit||e.contains(hit)});
return {camera:rect(b),clipped,ancestor,points:points.every(Boolean),inViewport:b.left>=0&&b.right<=innerWidth};
});console.log(w,h,JSON.stringify(report));await p.screenshot({path:path.join(process.env.FIXTURE_OUT,w+'.png')});if(report.clipped||!report.points||!report.inViewport) console.log('CLIP/OVERLAP',w);if(final){assert.equal(report.clipped,false,'camera overflow clipping at '+w);assert.equal(report.inViewport,true,'off screen at '+w);assert.equal(report.points,true,'camera covered at '+w);}
}
await p.close();
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
