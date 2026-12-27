// Real rendered filter identity across every approved operational domain.
// Synthetic fixture loopback only. No external network or mutation.
const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin='http://127.0.0.1:4568',serve=process.env.REFERENCE_CANDIDATE_ORIGIN||origin,out=process.env.FIXTURE_OUT;
assert.match(serve,/^http:\/\/127\.0\.0\.1:\d+$/);assert.ok(out);fs.mkdirSync(out,{recursive:true});
const routes={hospitals:{available:['map-pin','emerald'],busy:['ambulance','amber'],full:['bed','destructive']},emergencies:{pending_approval:['circle-alert','destructive'],in_progress:['clock-3','amber'],accepted:['check','cyan'],arrived:['check','sky'],completed:['check','emerald'],cancelled:['minus','muted'],payment_declined:['circle-alert','destructive']},pricing:{all:['badge-dollar-sign','muted'],services:['circle-dollar-sign','emerald'],rooms:['bed-double','sky'],global:['globe','muted'],override:['hospital','sky']},ambulances:{available:['circle-dot','emerald'],en_route:['route','amber'],busy:['radio','cyan'],maintenance:['wrench','amber'],offline:['power-off','muted'],returning:['undo-2','muted'],pending_approval:['clock','muted']}};
(async()=>{const b=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});let pass=0,fail=0;
try{for(const width of [390,820,1024,1280,1536])for(const theme of ['light','dark'])for(const [route,expected] of Object.entries(routes)){
 const c=await b.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage(),errors=[];p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));
 await c.addCookies([{name:'ivisit-native-fixture',value:'admin',url:origin}]);await c.addInitScript(t=>localStorage.setItem('theme',t),theme);
 await c.route('**/*',async r=>{const u=r.request().url();if(new URL(u).origin!==origin)return r.abort();try{if(serve===origin)return await r.continue();return await r.fulfill({response:await r.fetch({url:u.replace(origin,serve),maxRedirects:0})})}catch(e){if(!/closed|disposed/i.test(e.message))throw e;}});
 const key=width+'-'+theme+'-'+route;try{await p.goto(origin+'/'+route);await p.waitForFunction(()=>window.__ivisitNativeFixture?.identity?.persona==='admin');await p.getByRole('button',{name:/^Filter(?:s|\s.*)?$/i}).and(p.locator(':visible')).first().click();const sheet=p.locator('[data-phone-filter-sheet]:visible');await sheet.waitFor();
 const dots=[];
 for(const [value,[icon,tone]] of Object.entries(expected)){
  if(route==='pricing'){
   const element=sheet.locator(`[data-filter-identity="${value}"]`).first();await element.waitFor();
   const info=await element.evaluate(node=>({svg:node.getAttribute('class'),wrapper:node.parentElement.className}));
   assert.ok(info.svg?.includes('lucide-'+icon),value+' incorrect category icon '+JSON.stringify(info));assert.ok(info.wrapper.includes(tone),value+' incorrect category tone');
  }else{
   const element=sheet.locator(`[data-filter-dot="${value}"]`).first();await element.waitFor();
   assert.equal(await sheet.locator(`[data-filter-identity="${value}"]`).count(),0);
   const fill=await element.evaluate(node=>getComputedStyle(node).backgroundColor);assert.ok(fill!=='rgba(0, 0, 0, 0)'&&fill!=='transparent',value+' missing dot color');dots.push(fill);
  }
 }
 if(route!=='pricing')assert.ok(new Set(dots).size>=3,'status colors differentiated');

 assert.equal(await sheet.locator('[data-canon-hairline]').count(),0);assert.equal(errors.length,0,errors.join('\n'));await p.screenshot({path:path.join(out,key+'.png')});console.log('OPERATIONAL FILTER IDENTITY PASS',key);pass++;
 }catch(e){fail++;console.error('OPERATIONAL FILTER IDENTITY FAIL',key,e.message);await p.screenshot({path:path.join(out,key+'-failure.png')}).catch(()=>{});}finally{await c.close()}
}}finally{await b.close()};console.log('OPERATIONAL FILTER IDENTITY RESULT',pass,fail);if(fail)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1});
