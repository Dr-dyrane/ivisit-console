// Local synthetic preview only. A candidate cannot be sealed if the tested bytes
// change, if release-safe switches drift, or if either regression command fails.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {runNpm}=require('./run-npm.cjs');
const {runMatrix,assertCoverage,verifyLogs}=require('./preview-regression-matrix.cjs');

const STAMP = 'ivisit-preview-build.json';
const REQUIRED_FLAGS = Object.freeze({
  REACT_APP_IVISIT_SYNTHETIC_DEMO: 'true',
  REACT_APP_HOSPITAL_PHOTO_WRITE_ENABLED: 'true',
  REACT_APP_HOSPITAL_LOCATION_WRITE_ENABLED: 'true',
  REACT_APP_CASH_FULFILLMENT_ENABLED: 'false',
  REACT_APP_HOSPITAL_CREATE_CONTRACT: 'false',
  REACT_APP_HOSPITAL_RETIREMENT_REVIEW_ENABLED: 'false',
  REACT_APP_HOSPITAL_RETIREMENT_FINAL_ENABLED: 'false',
  REACT_APP_PRICING_RETIREMENT_ENABLED: 'false',
  REACT_APP_AMBULANCE_RETIREMENT_ENABLED: 'false',
});
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const must = (value,message) => { if (!value) throw new Error(message); };
function files(root, relative = '') {
  return fs.readdirSync(path.join(root, relative), { withFileTypes: true })
    .sort((a,b)=>a.name.localeCompare(b.name)).flatMap(entry => {
      const name = path.posix.join(relative,entry.name);
      must(!entry.isSymbolicLink(), 'Preview artifact may not contain symbolic links: '+name);
      return entry.isDirectory() ? files(root,name) : [name];
    });
}
function tree(root) {
  return Object.fromEntries(files(root).filter(name=>name!==STAMP)
    .map(name=>[name,sha256(fs.readFileSync(path.join(root,name)))]));
}
function localOrigin(value) {
  const url=new URL(value);
  must(url.protocol==='http:' && ['127.0.0.1','localhost','[::1]'].includes(url.hostname)
    && url.pathname==='/' && !url.username && !url.password && !url.search && !url.hash,
    'Only a local loopback preview origin is allowed');
  return url.origin;
}
function writeBuildStamp(root,env) {
  const artifact=tree(root);
  must(artifact['index.html'] && artifact['asset-manifest.json'],'Missing preview build entry/manifest');
  const candidate={
    schema:1,
    origin:localOrigin(env.REACT_APP_SUPABASE_URL),
    flags:Object.fromEntries(Object.keys(REQUIRED_FLAGS).map(key=>[key,env[key]])),
    assetManifest:artifact['asset-manifest.json'], digest:sha256(JSON.stringify(artifact)), files:artifact,
  };
  fs.writeFileSync(path.join(root,STAMP),JSON.stringify(candidate,null,2)+'\n');
  return candidate;
}
function validateBuild(root) {
  const stamp=readJson(path.join(root,STAMP));
  must(stamp.schema===1,'Unknown preview build stamp');
  must(same(stamp.flags,REQUIRED_FLAGS),'Preview promotion requires production-safe feature switches');
  localOrigin(stamp.origin);
  const actual=tree(root);
  must(same(actual,stamp.files) && sha256(JSON.stringify(actual))===stamp.digest
    && actual['asset-manifest.json']===stamp.assetManifest,'Preview artifact changed after build');
  return stamp;
}
async function validateServed(stamp,origin) {
  origin=localOrigin(origin);
  must(origin===stamp.origin,'Preview server origin differs from compiled origin');
  // Every compiled asset is hashed, including lazy JS chunks. The private
  // demo server intentionally injects its local role control before </head>
  // and suppresses the service worker, protecting against stale PWA caches.
  // Normalize exactly the marked demo injection, not arbitrary HTML changes.
  // Close each loopback transport: a long synchronous replay can otherwise
  // leave a stale HTTP keepalive socket in the gate process.
  let demoInjected = false;
  for (const [name,hash] of Object.entries(stamp.files).sort(([a],[b])=>a==='index.html'?-1:b==='index.html'?1:a.localeCompare(b))) {
    const url=new URL(name.split('/').map(encodeURIComponent).join('/'),origin+'/');
    url.searchParams.set('ivisit-check',stamp.digest);
    const response=await fetch(url,{cache:'no-store',redirect:'error',headers:{Connection:'close'},signal:AbortSignal.timeout(30000)});
    if (name==='service-worker.js' && demoInjected) {
      must(response.status===404,'Synthetic preview must suppress its service worker');
      continue;
    }
    let bytes=Buffer.from(await response.arrayBuffer());
    if(name==='index.html' && sha256(bytes)!==hash){
      const html=bytes.toString('utf8'), begin=html.indexOf('<style>\n #demo-control{'), end=html.indexOf('</head>',begin);
      const injection=begin>=0&&end>begin?html.slice(begin,end):'';
      must(injection.includes('</style><script>(function(){') && injection.includes('/__demo/role?persona=')
        && injection.endsWith('</script>'),'Unexpected served preview HTML injection');
      bytes=Buffer.from(html.slice(0,begin)+html.slice(end));
      demoInjected=true;
    }
    must(response.ok && sha256(bytes)===hash,'Served preview asset mismatch: '+name);
  }
  const response=await fetch(origin+'/'+STAMP+'?ivisit-check='+stamp.digest,{cache:'no-store',redirect:'error',headers:{Connection:'close'},signal:AbortSignal.timeout(30000)});
  must(response.ok && same(await response.json(),stamp),'Served preview build stamp mismatch');
}
const run=(args,env)=>{
  const result=runNpm(args,{stdio:'inherit',env});
  must(!result.error && result.status===0,'Regression gate failed: npm '+args.join(' '));
};
async function seal(root,origin,receiptFile,fixtureDir,evidenceDir) {
  must(fixtureDir&&evidenceDir,'Supply the established browser regression fixture directory and evidence output directory');
  const stamp=validateBuild(root);
  await validateServed(stamp,origin);
  const env={...process.env,CI:'true',PREVIEW_BUILD_PATH:path.resolve(root),PREVIEW_ORIGIN:localOrigin(origin),FIXTURE_ORIGIN:localOrigin(origin)};
  run(['test','--','--watchAll=false','--runInBand'],env);
  const matrix=runMatrix({fixtureDir,evidenceDir,origin:localOrigin(origin),buildDigest:stamp.digest,env});
  assertCoverage(matrix,stamp.digest);verifyLogs(matrix,evidenceDir);
  must(same(validateBuild(root),stamp),'Candidate changed during regression replay');
  await validateServed(stamp,origin);
  const receipt={schema:1,digest:stamp.digest,assetManifest:stamp.assetManifest,flags:stamp.flags,
    origin:stamp.origin,fullRegression:'passed',browserRegression:matrix,checkedAt:new Date().toISOString()};
  // Store outside the candidate; otherwise its addition would change the tested bytes.
  const relative=path.relative(path.resolve(root),path.resolve(receiptFile));
  must(relative.startsWith('..'+path.sep) || relative==='..','Receipt must be outside candidate build directory');
  fs.writeFileSync(receiptFile,JSON.stringify(receipt,null,2)+'\n');
  return receipt;
}
async function verify(root,receiptFile,origin) {
  const stamp=validateBuild(root),receipt=readJson(receiptFile);
  must(receipt.schema===1 && receipt.digest===stamp.digest && receipt.assetManifest===stamp.assetManifest
    && same(receipt.flags,stamp.flags) && receipt.origin===stamp.origin && receipt.fullRegression==='passed'
    && receipt.browserRegression,'No passing receipt for exact candidate');
  assertCoverage(receipt.browserRegression,stamp.digest);
  if(origin) await validateServed(stamp,origin);
  return receipt;
}
if(require.main===module){
  (async()=>{
    const [command,root,receipt,origin,...rest]=process.argv.slice(2);
    must(root && receipt,'Usage: preview-artifact-gate.cjs seal BUILD RECEIPT ORIGIN FIXTURE_DIR EVIDENCE_DIR | verify BUILD RECEIPT [ORIGIN]');
    const result=command==='seal'
      ? await seal(root,origin,receipt,rest[0],rest[1])
      : command==='verify' ? await verify(root,receipt,origin) : (()=>{throw new Error('Unknown gate command');})();
    console.log('Preview gate passed:',result.digest);
  })().catch(error=>{console.error(error.message);process.exitCode=1;});
}
module.exports={STAMP,REQUIRED_FLAGS,sha256,writeBuildStamp,validateBuild,validateServed,seal,verify};
