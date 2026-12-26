// Test-only static server. It serves the exact stamped synthetic build, never
// injects HTML or proxies a request to a backend. Native store lives in page.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
// Review-only full-demo host. Never used by the production-safe promotion gate.
const crypto=require('node:crypto');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
function validateBuild(root){
 const stamp=JSON.parse(fs.readFileSync(path.join(root,'ivisit-preview-build.json'),'utf8'));
 if(stamp.origin!=='http://127.0.0.1:4568'||stamp.flags.REACT_APP_IVISIT_SYNTHETIC_DEMO!=='true'||stamp.flags.REACT_APP_CASH_FULFILLMENT_ENABLED!=='true')throw Error('Expected local full-demo artifact only');
 const actual=Object.fromEntries(Object.keys(stamp.files).map(name=>[name,digest(fs.readFileSync(path.join(root,name)))]));
 if(JSON.stringify(actual)!==JSON.stringify(stamp.files)||digest(JSON.stringify(actual))!==stamp.digest)throw Error('Full-demo artifact changed');
 return stamp;
}
const root=path.resolve(process.argv[2]||'');
const stamp=validateBuild(root);
if(stamp.origin!=='http://127.0.0.1:4568')throw Error('Exact local fixture origin required');
const roles=new Set(['admin','org_admin','org_unlinked','org_empty','dispatcher','doctor','driver','paramedic','ambulance','ambulance_service','pharmacy','clinic','sponsor','viewer','patient']);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.mp4':'video/mp4','.woff2':'font/woff2','.ico':'image/x-icon'};
http.createServer((req,res)=>{
  const url=new URL(req.url,stamp.origin);
  res.setHeader('Cache-Control','no-store');
  if(req.method==='POST'&&url.pathname==='/__demo/role'&&req.headers['x-demo-role']==='1'){
    const role=url.searchParams.get('persona');
    if(!roles.has(role)){res.writeHead(400);return res.end('Unknown fixture role');}
    res.setHeader('Set-Cookie','ivisit-native-fixture='+role+'; Path=/; SameSite=Strict');
    res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({persona:role}));
  }
  if(req.method==='POST'&&url.pathname==='/__demo/reset'&&req.headers['x-demo-reset']==='1'){
    // Each document initializes a fresh role-scoped native store.
    res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({reset:'next-document'}));
  }
  if(!['GET','HEAD'].includes(req.method)||url.pathname.startsWith('/__demo/')||url.pathname.startsWith('/rest/')||url.pathname.startsWith('/auth/')||url.pathname.startsWith('/functions/')){res.writeHead(404);return res.end();}
  let file;
  try {file=path.resolve(root,'.'+decodeURIComponent(url.pathname));}catch{res.writeHead(400);return res.end();}
  const rel=path.relative(root,file);
  if(rel.startsWith('..')||path.isAbsolute(rel)){res.writeHead(403);return res.end();}
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){
    if(path.extname(file)){res.writeHead(404);return res.end();}
    file=path.join(root,'index.html');
  }
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  if(req.method==='HEAD')return res.end();
  fs.createReadStream(file).pipe(res);
}).listen(4568,'127.0.0.1',()=>console.log('Native fixture server',stamp.digest,stamp.origin));
