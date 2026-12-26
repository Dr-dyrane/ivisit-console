const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const {STAMP,REQUIRED_FLAGS,writeBuildStamp,validateBuild,validateServed,seal,verify}=require('./preview-artifact-gate.cjs');
const {MATRIX,assertCoverage,runMatrix}=require('./preview-regression-matrix.cjs');
function fixture(t) {
  const outer=fs.mkdtempSync(path.join(os.tmpdir(),'ivisit-gate-'));
  t.after(()=>fs.rmSync(outer,{recursive:true,force:true}));
  const root=path.join(outer,'candidate');
  fs.mkdirSync(path.join(root,'static','js'),{recursive:true});
  fs.writeFileSync(path.join(root,'index.html'),'<script src="/static/js/main.js"></script>');
  fs.writeFileSync(path.join(root,'asset-manifest.json'),'{"files":{"main.js":"/static/js/main.js"}}');
  fs.writeFileSync(path.join(root,'static/js/main.js'),'const working=true;');
  return {root,receipt:path.join(outer,'receipt.json')};
}
const withOrigin=(origin,extra={})=>({...REQUIRED_FLAGS,REACT_APP_SUPABASE_URL:origin,...extra});
test('missing stamp, omitted switches, unsafe cash, mutation and unexpected files fail closed',t=>{
  const {root}=fixture(t);
  assert.throws(()=>validateBuild(root),/ENOENT/);
  for(const flags of [{REACT_APP_HOSPITAL_PHOTO_WRITE_ENABLED:undefined},{REACT_APP_HOSPITAL_LOCATION_WRITE_ENABLED:'false'},{REACT_APP_CASH_FULFILLMENT_ENABLED:'true'},{REACT_APP_HOSPITAL_CREATE_CONTRACT:'true'},{REACT_APP_HOSPITAL_CREATE_CONTRACT:undefined},{REACT_APP_HOSPITAL_RETIREMENT_REVIEW_ENABLED:'true'},{REACT_APP_HOSPITAL_RETIREMENT_REVIEW_ENABLED:undefined},{REACT_APP_AMBULANCE_RETIREMENT_ENABLED:'true'},{REACT_APP_AMBULANCE_RETIREMENT_ENABLED:undefined}]){
    writeBuildStamp(root,withOrigin('http://127.0.0.1:4568',flags));
    assert.throws(()=>validateBuild(root),/production-safe/);
  }
  const stamp=writeBuildStamp(root,withOrigin('http://127.0.0.1:4568'));
  assert.deepEqual(validateBuild(root),stamp);
  fs.writeFileSync(path.join(root,'static/js/main.js'),'broken');
  assert.throws(()=>validateBuild(root),/changed/);
  fs.writeFileSync(path.join(root,'static/js/main.js'),'const working=true;');
  fs.writeFileSync(path.join(root,'untested.js'),'new');
  assert.throws(()=>validateBuild(root),/changed/);
});
test('wrong hash or HTTP 200 SPA fallback cannot masquerade as the tested preview',async t=>{
  const {root}=fixture(t);let wrong=false;
  const server=http.createServer((req,res)=>{
    const pathname=new URL(req.url,'http://127.0.0.1').pathname;
    const body=wrong&&pathname.endsWith('.js')?'<!doctype html>':fs.readFileSync(path.join(root,pathname));
    res.writeHead(200);res.end(body);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const origin='http://127.0.0.1:'+server.address().port;
  const stamp=writeBuildStamp(root,withOrigin(origin));
  await validateServed(stamp,origin);
  wrong=true;
  await assert.rejects(validateServed(stamp,origin),/Served preview asset mismatch: static\/js\/main.js/);
  await assert.rejects(validateServed(stamp,'https://example.invalid'),/loopback/);
});
test('promotion requires a successful exact-candidate receipt and explicit browser fixture',async t=>{
  const {root,receipt}=fixture(t);
  const origin='http://127.0.0.1:4568',stamp=writeBuildStamp(root,withOrigin(origin));
  await assert.rejects(seal(root,origin,receipt),/browser regression fixture directory/);
  await assert.rejects(verify(root,receipt),/ENOENT/);
  const matrix={schema:1,digest:stamp.digest,cases:MATRIX.map(item=>({name:item.name,fixture:item.file,status:'passed',sourceHash:'a'.repeat(64),logHash:'b'.repeat(64),markerCounts:item.markers.map(([,minimum])=>minimum)}))};
  const proof={schema:1,digest:stamp.digest,assetManifest:stamp.assetManifest,origin,flags:stamp.flags,fullRegression:'passed',browserRegression:matrix};
  fs.writeFileSync(receipt,JSON.stringify({...proof,browserRegression:'failed'}));
  await assert.rejects(verify(root,receipt),/Missing exact-build browser matrix/);
  fs.writeFileSync(receipt,JSON.stringify(proof));
  assert.deepEqual(await verify(root,receipt),proof);
  assert.throws(()=>assertCoverage({...matrix,cases:matrix.cases.slice(1)},stamp.digest),/Missing exact-build browser matrix/);
  assert.throws(()=>assertCoverage({...matrix,cases:matrix.cases.map((c,i)=>i===0?{...c,markerCounts:[11]}:c)},stamp.digest),/Required browser regression missing/);
  assert.throws(()=>assertCoverage(matrix,'c'.repeat(64)),/Missing exact-build browser matrix/);
  fs.writeFileSync(path.join(root,'index.html'),'new');
  await assert.rejects(verify(root,receipt),/changed/);
});
test('recognizes only marked private-demo injection and requires its worker suppression',async t=>{
  const {root}=fixture(t);
  fs.writeFileSync(path.join(root,'index.html'),'<html><head><script src="/static/js/main.js"></script></head></html>');
  fs.writeFileSync(path.join(root,'service-worker.js'),'worker');
  let changed=false,workerOn=false;
  const server=http.createServer((req,res)=>{
    const pathname=new URL(req.url,'http://127.0.0.1').pathname;
    if(pathname==='/service-worker.js'&&!workerOn){res.writeHead(404);return res.end('disabled');}
    let body=fs.readFileSync(path.join(root,pathname));
    if (pathname==='/index.html') body=body.toString().replace('</head>','<style>\n #demo-control{}</style><script>(function(){fetch("/__demo/role?persona=");})();</script></head>').replace('main.js',changed?'stale.js':'main.js');
    res.writeHead(200);res.end(body);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const origin='http://127.0.0.1:'+server.address().port,stamp=writeBuildStamp(root,withOrigin(origin));
  await validateServed(stamp,origin);
  changed=true;await assert.rejects(validateServed(stamp,origin),/asset mismatch: index.html/);
  changed=false;workerOn=true;await assert.rejects(validateServed(stamp,origin),/suppress its service worker/);
});

test('a zero-exit browser placeholder cannot satisfy the named matrix',t=>{
  const {root}=fixture(t),evidence=path.join(root,'replays'),fixtures=path.join(root,'fixtures');
  fs.mkdirSync(fixtures);fs.writeFileSync(path.join(fixtures,MATRIX[0].file),'console.log("all good");');
  assert.throws(()=>runMatrix({fixtureDir:fixtures,evidenceDir:evidence,origin:'http://127.0.0.1:4568',buildDigest:'a'.repeat(64)}),new RegExp('coverage missing: '+MATRIX[0].name));
  assert.equal(fs.readFileSync(path.join(evidence,MATRIX[0].name,'replay.log'),'utf8'),'all good\n');
});
test('all canonical named fixtures are versioned and loadable as source',()=>{
  for(const item of MATRIX){
    const file=path.join(__dirname,'preview-regressions',item.file);
    assert.ok(fs.statSync(file).size>0,item.name);
    assert.match(fs.readFileSync(file,'utf8'),/require\('\.\/browser-runtime\.cjs'\)/);
  }
});

