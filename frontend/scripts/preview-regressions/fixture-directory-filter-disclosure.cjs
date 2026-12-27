// Open, select, apply, reopen and clear the actual shared secondary filter.
// Synthetic fixture only; no live endpoints or mutation authority.
const {chromium}=require('playwright'),runtime=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin='http://127.0.0.1:4568',serve=process.env.REFERENCE_CANDIDATE_ORIGIN||origin,out=process.env.FIXTURE_OUT;
assert.match(serve,/^http:\/\/127\.0\.0\.1:\d+$/);assert.ok(out);fs.mkdirSync(out,{recursive:true});
const tests=[
 {route:'doctors',selector:'[data-mobile-doctor-row],[data-staff-row]',role:'checkbox',filter:'Busy',status:'busy'},
 {route:'verification',selector:'[data-mobile-approval-row],[data-approval-row]',role:'radio',filter:'Pending Review',status:'pending'},
 {route:'visits',selector:'[data-mobile-visit-row],[data-visit-row],[data-tablet-record-row]',role:'checkbox',filter:'Scheduled',status:'scheduled'},
];
(async()=>{const b=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});let failures=0;
try{
 for(const width of [390,820,1024,1280,1536])for(const theme of ['light','dark'])for(const t of tests){
  const c=await b.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage(),errors=[];
  p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));
  await c.addCookies([{name:'ivisit-native-fixture',value:'admin',url:origin}]);
  await c.addInitScript(t=>{window.__ivisitFixtureStaffPaging=true;window.__ivisitFixtureScheduledVisits=true;localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t)},theme);
  await c.route('**/*',async r=>{const u=r.request().url();if(new URL(u).origin!==origin)return r.abort();try{if(serve===origin)return await r.continue();return await r.fulfill({response:await r.fetch({url:u.replace(origin,serve),maxRedirects:0})})}catch(e){if(!/closed|disposed/i.test(e.message))throw e;}});
  const key=width+'-'+theme+'-'+t.route,rows=p.locator(t.selector.split(',').map(s=>s+':visible').join(','));
  const filterButton=p.getByRole('button',{name:/^Filter(?:s|\s.*)?$/i}).and(p.locator(':visible')).first();
  const sheet=p.locator('[data-phone-filter-sheet]:visible');
  const open=async()=>{await filterButton.click();await sheet.waitFor()};
  const apply=async()=>{await p.getByRole('button',{name:'Apply',exact:true}).and(p.locator(':visible')).click();await sheet.waitFor({state:'hidden'})};
  const choose=()=>sheet.getByRole(t.role,{name:t.filter,exact:true});
  try{
   await p.goto(origin+'/'+t.route);await p.waitForFunction(()=>window.__ivisitNativeFixture?.identity?.persona==='admin');
   if(t.route==='visits')await p.getByRole('button',{name:'Show scheduled visits',exact:true}).or(p.getByRole('button',{name:'Appointments',exact:true})).first().click();
   await rows.first().waitFor();
   // Capture actual pre-filter records. All is initially selected for Staff and
   // Visits; Approvals defaults to Pending, so clear to establish a baseline.
   await open();await sheet.getByRole('button',{name:'Clear',exact:true}).click();await apply();await rows.first().waitFor();await p.waitForTimeout(350);
   const baseline=await rows.count();assert.ok(baseline>0);await p.screenshot({path:path.join(out,key+'-directory.png')});
   await open();assert.equal(await sheet.locator('[data-canon-hairline]').count(),0);
   assert.equal(await choose().getAttribute('aria-checked'),'false');await choose().click();assert.equal(await choose().getAttribute('aria-checked'),'true');assert.equal(await choose().locator('[data-filter-identity]').count(),1);
   await p.screenshot({path:path.join(out,key+'-filters.png')});await apply();await rows.first().waitFor();await p.waitForTimeout(350);assert.ok(await rows.count()<=baseline);
   if(width<1280){const statuses=await rows.locator('[data-orb-status]').evaluateAll(nodes=>nodes.map(n=>n.dataset.orbStatus));assert.ok(statuses.length>0);assert.ok(statuses.every(status=>status.toLowerCase()===t.status),JSON.stringify(statuses));}
   await open();assert.equal(await choose().getAttribute('aria-checked'),'true');await sheet.getByRole('button',{name:'Clear',exact:true}).click();assert.equal(await choose().getAttribute('aria-checked'),'false');await apply();await rows.first().waitFor();await p.waitForTimeout(350);assert.equal(await rows.count(),baseline,'Clear restores prior directory population');
   if(t.route==='doctors'){
     const raw=await p.evaluate(()=>window.__ivisitNativeFixture.readStaff());
     if(width<1280){
       const values=await rows.evaluateAll(nodes=>nodes.map(el=>({id:el.getAttribute('data-mobile-doctor-row'),value:el.querySelector('[data-row-trailing-value]')?.textContent??null,caret:el.querySelectorAll('[data-row-chevron]').length})));
       assert.ok(values.some(v=>v.value==='0 cases'),'Known zero case count remains visible');assert.ok(values.some(v=>v.value==='2 cases'),'Known active case count remains visible');for(const value of values){const r=raw.find(x=>x.id===value.id);assert.ok(r);assert.equal(value.caret,0);const n=r.current_patients;const expected=n!=null&&Number.isInteger(Number(n))&&Number(n)>=0?n+' case'+(Number(n)===1?'':'s'):null;assert.equal(value.value,expected);}
     }
     if(width<1280){await p.getByRole('button',{name:'Open account menu'}).first().click();await p.getByRole('button',{name:'Show quick actions'}).click()}else await p.getByRole('button',{name:'Open quick actions panel'}).click();
     const panel=p.locator('[data-staff-quick-actions]:visible');await panel.waitFor();if(width<1280)assert.equal(await p.getByRole('button',{name:'Add staff',exact:true}).and(p.locator('[data-menu-layered] button')).count(),1,'No duplicate menu Add action');for(const name of ['Add staff','Schedules','Statistics','Filters'])assert.equal(await panel.getByRole('button',{name,exact:true}).locator('[data-row-chevron]').count(),1,name);assert.equal(await panel.locator('[data-mobile-doctor-row] [data-row-chevron]').count(),0);assert.equal(await panel.locator('[data-canon-hairline]').count(),0);
   }
   assert.equal(errors.length,0,errors.join('\n'));console.log('DIRECTORY FILTER PASS',key);await p.screenshot({path:path.join(out,key+'.png')});
  }catch(e){failures++;console.error('DIRECTORY FILTER FAIL',key,e.message,errors);await p.screenshot({path:path.join(out,key+'-failure.png')}).catch(()=>{})}finally{await c.close()}
 }
}finally{await b.close()};console.log('DIRECTORY FILTER RESULT',30-failures,failures);if(failures)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1});
