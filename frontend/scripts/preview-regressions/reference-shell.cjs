// Canonical rendered reference, no runtime page or database changes.
// Candidate origin is private synthetic fixture only; every other origin is blocked.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const runtime=require('./browser-runtime.cjs');
const origin='http://127.0.0.1:4568';
const serve=process.env.REFERENCE_CANDIDATE_ORIGIN||origin;
assert.match(serve,/^http:\/\/127\.0\.0\.1:\d+$/);
const widths=[390,820,1024,1280,1536],themes=['light','dark'];
const routes={
  hospitals:['/hospitals','[data-mobile-hospital-row],[data-hospital-row]'],
  requests:['/emergencies','[data-mobile-request-row],[data-request-row]'],
  pricing:['/pricing','[data-mobile-pricing-row],[data-pricing-row]'],
  ambulance:['/ambulances','[data-mobile-ambulance-row],[data-ambulance-row]'],
  staff:['/doctors','[data-mobile-doctor-row],[data-staff-row]'],
  approvals:['/verification','[data-mobile-approval-row],[data-approval-row]'],
  visits:['/visits','[data-mobile-visit-row],[data-visit-row],[data-tablet-record-row]'],
};
const donorNames=['hospitals','requests','pricing','ambulance'];
const outfile=process.env.FIXTURE_OUT||process.env.REFERENCE_OUT;
assert.ok(outfile,'Require separate evidence directory');
const baselineFile=path.resolve(__dirname,'reference-shell-golden.json');
const capturing=process.argv.includes('--capture');
const wanted=capturing?donorNames:Object.keys(routes);
if(capturing){
  assert.equal(serve,'http://127.0.0.1:4716','Reference recording is pinned to V340.');
  assert.equal(require('../preview-artifact-gate.cjs').validateBuild(path.join(process.env.HOME,'ivisit-v340-transfer/production-safe')).digest,'5a296a1559b852abdf4238e11738dfcf445f766a802816d83423373520145668','Exact reference artifact required');
  assert.ok(!fs.existsSync(baselineFile),'Never overwrite approved reference.');
}
const baseline=capturing?null:JSON.parse(fs.readFileSync(baselineFile));
if(!capturing) assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(baselineFile)).digest('hex'),'f63a04e88143a8ac39eb7875fba48705875d21f3e58e281b1c9bf0ab2fd17acd','Pinned golden reference changed; explicit reference approval required');
fs.mkdirSync(outfile,{recursive:true});
function measure(selector){
 const vis=e=>e&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&getComputedStyle(e).visibility!=='hidden';
 const q=(s,r=document)=>Array.from(r.querySelectorAll(s)).find(vis);
 const dimensions=e=>{if(!vis(e))return null;let s=getComputedStyle(e),b=e.getBoundingClientRect();return {x:Math.round(b.x),w:Math.round(b.width),h:Math.round(b.height),font:s.fontSize,weight:s.fontWeight,line:s.lineHeight,radius:s.borderRadius,fg:s.color,bg:s.backgroundColor,blur:s.backdropFilter,padding:[s.paddingTop,s.paddingRight,s.paddingBottom,s.paddingLeft],gap:s.columnGap};};
 const row=q(selector), compact=row?.hasAttribute('data-canon-tap')||row?.hasAttribute('data-tablet-record-row'),group=row?.closest('[data-row-family], [data-overview-group]'),rail=q('[data-kpi-scroll-rail]');
 const search=q('input[data-search-editor], input[type=search], input[placeholder*="Search"]');
 const title=q('.text-identity, .fading-text',row)||q('p',row);
 const orb=q('.identity-orb',row);
 const heading=q('h1.console-display-heading,.console-display-heading');
 const eyebrow=heading?.parentElement?.querySelector('button,p');
 const counts={rows:Array.from(document.querySelectorAll(selector)).filter(vis).length,carets:row.querySelectorAll('.lucide-chevron-right').length,hairlines:group?group.querySelectorAll('[data-canon-hairline]').length:0,subtexts:row.querySelectorAll('[data-clc-subtext]').length,markers:row.querySelectorAll('[data-orb-status]').length};
 return {compact,overflow:document.documentElement.scrollWidth>innerWidth+1,counts,heading:dimensions(heading),eyebrow:dimensions(eyebrow),kpi:dimensions(q('[data-kpi-chip]')),kpiIcon:dimensions(q('[data-kpi-identity]')),kpiWrap:rail?getComputedStyle(rail).flexWrap:null,search:dimensions(search),row:dimensions(row),title:dimensions(title),orb:dimensions(orb),subtext:dimensions(q('[data-clc-subtext]',row)),timestamp:dimensions(q('[data-table-timestamp]',row)),canvas:dimensions(q('[data-console-canvas]'))};
}
function compare(actual,refs,name,key){
 const errors=[];
 const check=(condition,msg)=>{if(!condition)errors.push(msg)};
 check(!actual.overflow,'horizontal overflow');
 check(actual.counts.rows>0,'populated record missing');
 check(actual.heading,'missing shared display heading');
 check(actual.kpi,'missing KPI chip');
 check(actual.search,'missing search');
 const same=(field,props)=>{if(!actual[field]){errors.push('missing '+field);return}check(refs.some(r=>r[field]&&props.every(p=>JSON.stringify(r[field][p])===JSON.stringify(actual[field][p]))),field+' differs: '+props.map(p=>p+'='+JSON.stringify(actual[field][p])).join(', '))};
 if(actual.heading)same('heading',['font','weight','line','fg']);
 if(actual.kpi)same('kpi',['font','weight','radius','h']);
 if(actual.kpiIcon)same('kpiIcon',['w','h']);
 if(actual.search)same('search',['font','weight','h','radius','bg']);
 check(actual.kpiWrap==='nowrap','KPI wraps');
 if(actual.compact){
  check(actual.counts.carets===0,'decorative CLC caret');
  check(actual.counts.hairlines===0,'ordinary CLC hairline');
  check(actual.counts.subtexts<=1,'extra subtext');
  check(actual.counts.markers<=1,'duplicate identity status');
  same('row',['radius','padding','gap']);
  same('orb',['w','h','radius']);
  same('title',['font','weight','line','fg']);
  if(actual.subtext)same('subtext',['font','weight','line','fg']);
 }else {
  same('row',['radius','padding','gap']);
  if(actual.timestamp)same('timestamp',['font','weight','line','fg']);
 }
 if(actual.canvas)same('canvas',['bg']);
 return errors.map(e=>name+' '+key+': '+e);
}
async function assertExactStaticServer(){
 if(serve===origin)return; // Release gate separately checks every served asset before replay.
 const root=capturing?path.join(process.env.HOME,'ivisit-v340-transfer/production-safe'):process.env.REFERENCE_ARTIFACT_ROOT;
 assert.ok(root,'Reference replay requires exact compiled artifact root');
 const stamp=require('../preview-artifact-gate.cjs').validateBuild(root);
 const actual=await fetch(serve+'/ivisit-preview-build.json',{cache:'no-store',redirect:'error'});
 assert.ok(actual.ok,'Candidate served stamp unavailable');assert.deepEqual(await actual.json(),stamp,'Candidate server is not the specified artifact');
 for(const name of ['index.html','asset-manifest.json',...Object.keys(stamp.files).filter(f=>/^static\/(js|css)\//.test(f)&&/\.(js|css)$/.test(f))]){
  const res=await fetch(serve+'/'+name,{cache:'no-store',redirect:'error'});
  assert.ok(res.ok,'Candidate asset missing: '+name);
  assert.equal(require('node:crypto').createHash('sha256').update(Buffer.from(await res.arrayBuffer())).digest('hex'),stamp.files[name],'Candidate asset mismatch: '+name);
 }
 console.log('REFERENCE EXACT ARTIFACT',stamp.digest);
}
(async()=>{await assertExactStaticServer();const b=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args});const matrix={},failures=[];try{
 for(const width of widths)for(const theme of themes){
  const key=width+'-'+theme;matrix[key]={};
  for(const name of wanted){
  const c=await b.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
  await c.addCookies([{name:'ivisit-native-fixture',value:'admin',url:origin}]);
  await c.addInitScript(t=>{localStorage.setItem('theme',t);localStorage.setItem('ivisit-theme',t);window.__ivisitFixtureScheduledVisits=true},theme);
  await c.route('**/*',async r=>{const url=r.request().url();if(new URL(url).origin!==origin)return r.abort();try{if(serve===origin)return await r.continue();return await r.fulfill({response:await r.fetch({url:url.replace(origin,serve),maxRedirects:0})})}catch(e){if(!/disposed|closed/i.test(e.message))throw e;}});
  try{
    const p=await c.newPage(),[route,selector]=routes[name],errors=[];p.on('pageerror',e=>errors.push(e.message));
    try{
     await p.goto(origin+route);
     await p.waitForFunction(()=>window.__ivisitNativeFixture?.identity?.persona==='admin');
     if(name==='visits'){
       const toggle=p.getByRole('button',{name:'Show scheduled visits',exact:true}).or(p.getByRole('button',{name:'Appointments',exact:true})).first();
       await toggle.waitFor({timeout:15000});await toggle.click();
     }
     await p.locator(selector.split(',').map(sel=>sel+':visible').join(',')).first().waitFor({timeout:15000});
     await p.waitForTimeout(400);
     const record=await p.evaluate(measure,selector);matrix[key][name]=record;
     await p.screenshot({path:path.join(outfile,key+'-'+name+'.png')});
     assert.equal(errors.length,0,errors.join('\n'));
     if(capturing){assert.ok(record.heading&&record.kpi&&record.search&&record.orb,'Reference component missing');assert.ok(!record.overflow,'Reference overflows')}
     else{
      const fixed=baseline.matrix[key][name];
      const refs=(fixed?[fixed]:Object.values(baseline.matrix[key])).filter(r=>r.compact===record.compact);
      const problems=compare(record,refs,name,key);failures.push(...problems);
      if(problems.length)console.log('REFERENCE FAIL',name,key,problems.join(' | '));else console.log('REFERENCE PASS',name,key);
     }
     if(capturing)console.log('REFERENCE CAPTURE',name,key);
    }catch(e){failures.push(name+' '+key+': '+e.message);console.error('REFERENCE FAIL',name,key,e.message);try{fs.writeFileSync(path.join(outfile,key+'-'+name+'-diagnostic.json'),JSON.stringify(await p.evaluate(()=>({path:location.pathname,body:document.body.innerText.slice(0,3500),identity:window.__ivisitNativeFixture?.identity})),null,2));await p.screenshot({path:path.join(outfile,key+'-'+name+'-failure.png')})}catch{};}finally{await p.close()}
  }finally{await c.close()}
  }
 }
}finally{await b.close()}
 const report={schema:1,reference:'31e51405 / V340',digest:'5a296a1559b852abdf4238e11738dfcf445f766a802816d83423373520145668',matrix,failures};
 fs.writeFileSync(path.join(outfile,'reference-report.json'),JSON.stringify(report,null,2));
 const html='<!doctype html><meta charset=utf-8><title>iVisit Canonical Reference Shell</title><style>body{font:16px system-ui;background:#161618;color:white;padding:24px}section{display:flex;gap:16px;overflow:auto}figure{margin:0;flex:0 0 340px}img{width:100%;border-radius:12px}h2{margin-top:36px}small{color:#bbb}</style><h1>iVisit Canonical Reference Shell</h1><p>Approved domain donors: actual populated native synthetic renders, no runtime layout rewrite.</p>'+Object.entries(matrix).map(([key,rs])=>'<h2>'+key+'</h2><section>'+Object.entries(rs).map(([name,r])=>'<figure><img src="'+key+'-'+name+'.png"><figcaption>'+name+' · '+(r.compact?'CLC':'table')+' · '+(r.row?.h??'?')+'px</figcaption></figure>').join('')+'</section>').join('');
 fs.writeFileSync(path.join(outfile,'index.html'),html);
 if(capturing&&failures.length===0)fs.writeFileSync(baselineFile,JSON.stringify(report,null,2)+'\n');
 console.log('REFERENCE RESULT',Object.keys(matrix).length,'matrices;',failures.length,'failures');
 if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
