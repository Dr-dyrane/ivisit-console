/* Isolated HTTP transport proof only: official JS client, synthetic server, no
 * Supabase Auth/Storage backend or production data. Run node scripts/test-hospital-create-http.cjs */
const http=require('node:http'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createClient}=require('@supabase/supabase-js');
const {transformSync}=require('@babel/core');
function load(file,imports={}){
 const code=transformSync(fs.readFileSync(file,'utf8'),{plugins:['@babel/plugin-transform-modules-commonjs'],babelrc:false,configFile:false}).code;
 const m={exports:{}};new Function('require','module','exports',code)(s=>imports[s]||require(s),m,m.exports);return m.exports;
}
const dir=path.resolve(__dirname,'../src/components/pages/hospitals');
const model=load(path.join(dir,'hospitalCreateModel.js'));
const {createHospitalLiveAdapter,canLiveHospitalCreate,liveHospitalCreateEnabled}=load(path.join(dir,'hospitalCreateLiveService.js'),{'./hospitalCreateModel':model});
const actor={id:'00000000-0000-4000-8000-000000000001',role:'org_admin',onboarding_status:'complete',organization_id:'org-a',organization_scope:{state:'ready',organizationId:'org-a',verificationStatus:'verified'}};
const bytes=Buffer.from('%PDF-1.4\nsynthetic private evidence\n%%EOF');
const document=new File([bytes],'synthetic.pdf',{type:'application/pdf'});
let log=[],mode='success',bodyAtUpload;
const server=http.createServer(async(req,res)=>{
 let chunks=[];for await(const c of req)chunks.push(c);const data=Buffer.concat(chunks);
 log.push({method:req.method,url:req.url,body:data,auth:req.headers.authorization});
 res.setHeader('content-type','application/json');
 const send=(status,obj)=>{res.statusCode=status;res.end(JSON.stringify(obj));};
 if(req.url==='/auth/v1/user')return send(200,{id:mode==='wrong-user'?'foreign':actor.id,email:'synthetic@example.invalid'});
 if(req.url==='/rest/v1/rpc/search_additional_hospital_candidates'){
  if(mode==='missing-search')return send(404,{code:'PGRST202',message:'missing'});
  const args=JSON.parse(data);
  assert.equal(args.p_organization_id,actor.organization_id);
  return send(200,args.p_query?[{id:'candidate-a',name:'Synthetic hospital',address:'Synthetic road',verified:false,action:'claim',organization_id:'must-not-leak'}]:[]);
 }
 if(req.url?.startsWith('/storage/v1/object/documents/onboarding/')){
  bodyAtUpload=data;assert.equal(req.headers['x-upsert'],'false');
  assert.ok(data.includes(bytes));
  return send(200,{Key:'documents/synthetic'});
 }
 if(req.url==='/rest/v1/rpc/request_additional_hospital'){
  const args=JSON.parse(data);assert.equal(args.p_organization_id,actor.organization_id);
  assert.match(args.p_documents[0].storagePath,/^onboarding\/00000000-0000-4000-8000-000000000001\//);
  assert.equal(args.p_documents[0].sizeBytes,bytes.length);
  if(mode==='rejected')return send(400,{code:'P0001',message:'FACILITY_UNAVAILABLE'});
  if(mode==='uncertain')return send(502,{code:'XX000',message:'upstream unavailable'});
  if(mode==='existing')return send(200,{outcome:'existing',facilityId:'stable-id'});
  if(args.p_existing_facility_id){assert.equal(args.p_existing_facility_id,'candidate-a');return send(200,{outcome:'claim_review',facilityId:'candidate-a'});}
  assert.equal(args.p_latitude,6.55);assert.equal(args.p_longitude,3.33);
  return send(200,{outcome:'verification_pending',facilityId:'new-id'});
 }
 if(req.method==='DELETE'&&req.url==='/storage/v1/object/documents')return send(200,[]);
 return send(404,{message:'unexpected'});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try {
 const origin='http://127.0.0.1:'+server.address().port;
 const jwt='fixture-token',client=createClient(origin,'fixture-anon',{global:{headers:{Authorization:'Bearer '+jwt}},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const getUser=client.auth.getUser.bind(client.auth);client.auth.getUser=()=>getUser(jwt);
 const adapter=createHospitalLiveAdapter(client,true,()=> '00000000-0000-4000-8000-000000000002');
 assert.equal(liveHospitalCreateEnabled,false);
 assert.equal(canLiveHospitalCreate(true,actor),true);
 assert.equal(canLiveHospitalCreate(true,{...actor,role:'doctor'}),false);
 await assert.rejects(createHospitalLiveAdapter(client,false).search(actor,'Synthetic'),/not available/);assert.equal(log.length,0);
 await assert.rejects(adapter.search({...actor,role:'doctor'},'Synthetic'),/not available/);assert.equal(log.length,0);
 mode='wrong-user';await assert.rejects(adapter.search(actor,'Synthetic'),/account changed/);assert.equal(log.length,1);
 mode='success';const rows=await adapter.search(actor,'Synthetic');assert.deepEqual(Object.keys(rows[0]).sort(),['action','address','id','name','verified']);
 const result=await adapter.submit(actor,{candidate:rows[0],file:document});assert.equal(result.outcome,'claim_review');assert.ok(bodyAtUpload.includes(bytes));
 const registration={name:'New synthetic hospital',address:'Synthetic road',lat:'6.55',lon:'3.33',file:document};
 assert.equal((await adapter.submit(actor,registration)).outcome,'verification_pending');
 mode='missing-search';log=[];await assert.rejects(adapter.submit(actor,registration),/not available/);assert.ok(!log.some(x=>x.url.includes('/storage/')));
 mode='rejected';log=[];await assert.rejects(adapter.submit(actor,registration),/information changed/);assert.ok(log.some(x=>x.method==='DELETE'));
 mode='uncertain';log=[];await assert.rejects(adapter.submit(actor,registration),e=>e.code==='SUBMISSION_UNCERTAIN');assert.ok(!log.some(x=>x.method==='DELETE'));
 mode='existing';log=[];assert.equal((await adapter.submit(actor,registration)).facilityId,'stable-id');assert.ok(log.some(x=>x.method==='DELETE'));
 assert.ok(log.every(x=>x.auth==='Bearer '+jwt));
 console.log('PASS official Supabase JS -> loopback HTTP: gated role, authenticated search/redaction, binary evidence, claim and registration command, duplicate cleanup, rejection cleanup, uncertain retention, missing search fails closed.');
 } finally {await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
