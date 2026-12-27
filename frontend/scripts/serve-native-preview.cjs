// Test-only static server. It serves the exact stamped synthetic build, never
// injects HTML or proxies a request to a backend. Native store lives in page.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {validateBuild}=require('./preview-artifact-gate.cjs');
const root=path.resolve(process.argv[2]||'');
const stamp=validateBuild(root);
if(stamp.origin!=='http://127.0.0.1:4568')throw Error('Exact local fixture origin required');
const roles=new Set(['admin','org_admin','org_unlinked','org_empty','onboarding_fresh','dispatcher','doctor','driver','paramedic','ambulance','ambulance_service','pharmacy','clinic','sponsor','viewer','patient']);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.mp4':'video/mp4','.woff2':'font/woff2','.ico':'image/x-icon'};
// Fictional PDF is generated in-memory and served only by the synthetic
// loopback server. The active fixture cookie keeps the role comparison honest.
const sampleEvidence={
  'facility-registration.pdf':['Facility registration','Northside Hospital','Accepted','DEMO-FAC-001'],
  'operating-licence.pdf':['Operating licence','Northside Hospital','Pending review','DEMO-LIC-002'],
  'organization-registration.pdf':['Organization registration','Northside Health','Accepted','DEMO-ORG-003'],
};
function samplePdf([title,subject,status,reference]){
  const lines=['iVisit | Verification evidence',title,subject,'Reference: '+reference,'Review: '+status,'FICTIONAL SAMPLE - NOT A VALID DOCUMENT','For isolated iVisit UI review only.'];
  const stream='BT /F1 22 Tf 56 760 Td ('+lines[0]+') Tj /F1 16 Tf '+lines.slice(1).map(line=>'0 -38 Td ('+line.replace(/[()\\]/g,'\\$&')+') Tj').join(' ')+' ET';
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'\nendstream'];
  let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((obj,i)=>{offsets.push(Buffer.byteLength(pdf));pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';});
  const xref=Buffer.byteLength(pdf);pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return Buffer.from(pdf);
}
http.createServer((req,res)=>{
  const url=new URL(req.url,stamp.origin);
  res.setHeader('Cache-Control','no-store');
  if(req.method==='GET'&&url.pathname.startsWith('/__demo/evidence/')){
    const name=url.pathname.split('/').pop(),role=req.headers.cookie?.match(/(?:^|;\s*)ivisit-native-fixture=([a-z_]+)(?:;|$)/)?.[1];
    const evidence=Object.hasOwn(sampleEvidence,name)?sampleEvidence[name]:null;
    if(!evidence||!(role==='admin'||role==='org_admin'&&name!=='operating-licence.pdf')){res.writeHead(403);return res.end('Synthetic evidence access denied');}
    res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':'inline; filename="'+name+'"','X-Content-Type-Options':'nosniff'});return res.end(samplePdf(evidence));
  }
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
