const fs=require('node:fs'),assert=require('node:assert/strict'),{test}=require('node:test'),path=require('node:path');
async function loadStore(role){
  globalThis.window={location:{origin:'http://127.0.0.1:4568'}};
  // The recovered store now imports maintained fixture modules. A data URL
  // cannot resolve those relative imports; compile only repo source in this
  // isolated test process using the project's existing Babel transform.
  const Module=require('node:module'),babel=require('@babel/core');
  const root=path.resolve(__dirname,'../src')+path.sep;
  const original=Module._extensions['.js'];
  Module._extensions['.js']=(mod,file)=>{
    if(!file.startsWith(root))return original(mod,file);
    const {code}=babel.transformSync(fs.readFileSync(file,'utf8'),{filename:file,babelrc:false,configFile:false,plugins:['@babel/plugin-transform-modules-commonjs']});
    mod._compile(code,file);
  };
  try{return require('../src/demo/recoveredDemoStore').createIsolatedDemoStore(role);}finally{Module._extensions['.js']=original;}
}
test('V260 isolated transport preserves role-specific facility and photo contracts',async()=>{
  const admin=await loadStore('admin');
  assert.equal(admin.profile.role,'admin');
  const read=()=>admin.fetchLocal('https://console-demo.invalid/rest/v1/hospitals?select=*').then(res=>res.json());
  const hospitals=await read();assert.equal(hospitals.length,6);
  const hospital=hospitals[0],body=new FormData();
  body.append('hospital_id',hospital.id);body.append('expected_image',hospital.image||'');body.append('photo',new Blob([new Uint8Array([137,80,78,71])],{type:'image/png'}),'test.png');
  const result=await admin.fetchLocal('https://console-demo.invalid/functions/v1/hospital-media-upload',{method:'POST',body});
  const saved=await result.json();assert.equal(result.status,200);assert.equal(saved.success,true);assert.equal(saved.id,hospital.id);
  const current=(await read()).find(row=>row.id===hospital.id);assert.equal(current.image,saved.image);assert.equal(current.image_source,'hospital_upload');
  const dispatcher=await loadStore('dispatcher');
  const rejected=await dispatcher.fetchLocal('https://console-demo.invalid/functions/v1/hospital-media-upload',{method:'POST',body});
  assert.notEqual(rejected.status,200);
  const external=await admin.fetchLocal('https://example.invalid/rest/v1/hospitals');assert.notEqual(external.status,200);
});

test('native Demo terminal cancellation preserves canonical timestamp and clears only active assignment pointers',async()=>{
  const store=await loadStore('admin');
  const base='https://console-demo.invalid/rest/v1/';
  const read=table=>store.fetchLocal(base+table+'?select=*').then(res=>res.json());
  const rpc=(name,params)=>store.fetchLocal(base+'rpc/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(params)});
  const rows=await read('emergency_requests');
  const pending=rows.find(row=>row.status==='pending_approval'&&row.service_type==='bed');
  const assigned=rows.find(row=>row.service_type==='ambulance'&&row.current_responder_assignment_id&&row.responder_id);
  assert.ok(pending&&assigned);
  for(const original of [pending,assigned]){
    const result=await rpc('console_cancel_emergency',{p_request_id:original.id,p_reason:'cancelled_from_console'});
    assert.equal(result.status,200);
    const saved=(await read('emergency_requests')).find(row=>row.id===original.id);
    assert.equal(saved.status,'cancelled');
    assert.ok(saved.cancelled_at&&Number.isFinite(Date.parse(saved.cancelled_at)));
    for(const key of ['ambulance_id','dispatch_organization_id','current_responder_assignment_id','responder_id','responder_location'])assert.equal(saved[key],null,key);
    const retry=await rpc('console_cancel_emergency',{p_request_id:original.id,p_reason:'cancelled_from_console'});
    assert.equal(retry.status,200);
    assert.equal((await read('emergency_requests')).find(row=>row.id===original.id).cancelled_at,saved.cancelled_at);
    if(original.current_responder_assignment_id){
      const assignment=(await read('emergency_responder_assignments')).find(row=>row.id===original.current_responder_assignment_id);
      assert.equal(assignment.status,'cancelled');assert.ok(assignment.ended_at);
      const ambulance=(await read('ambulances')).find(row=>row.id===original.ambulance_id);
      assert.notEqual(ambulance.current_call,original.id);
    }
  }
});

// The App's canonical failure behavior is not a payment success or capacity allocation.
test('native Demo capacity and crew failure retain payment, request and reservation state',async()=>{
  const store=await loadStore('admin'),base='https://console-demo.invalid/rest/v1/';
  const read=table=>store.fetchLocal(base+table+'?select=*').then(res=>res.json());
  const rpc=(name,params)=>store.fetchLocal(base+'rpc/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(params)});
  const rows=await read('emergency_requests');
  const bed=rows.find(row=>row.display_id==='REQ-CASH1'),cashRide=rows.find(row=>row.display_id==='REQ-CASH-RIDE'),paidRide=rows.find(row=>row.display_id==='REQ-RIDE1');
  const hospital=(await read('hospitals')).find(row=>row.id===bed.hospital_id);
  const stock=await rpc('update_hospital_by_admin',{target_hospital_id:hospital.id,payload:{bed_category_inventory:{version:'bed-category-inventory-v1',expected_updated_at:hospital.updated_at,expected_bed_availability:hospital.bed_availability,category:'standard',available:0}}});
  assert.equal(stock.status,200,await stock.text());
  const before=(await read('hospitals')).find(row=>row.id===hospital.id);
  for(const name of ['approve_cash_payment','console_approve_cash_and_fulfill']){
    const denied=await rpc(name,{p_request_id:bed.id,p_payment_id:bed.payment_id});assert.notEqual(denied.status,200);assert.match(await denied.text(),/bed capacity|No bed is available/);
    const saved=(await read('emergency_requests')).find(row=>row.id===bed.id);assert.equal(saved.status,'pending_approval');assert.equal(saved.payment_status,'pending');assert.equal((await read('payments')).find(row=>row.id===bed.payment_id).status,'pending');
    assert.deepEqual((await read('hospitals')).find(row=>row.id===hospital.id).bed_availability,before.bed_availability);
  }
  const available=(await read('ambulances')).find(row=>row.call_sign==='A01');
  assert.equal((await rpc('console_dispatch_emergency',{p_request_id:paidRide.id,p_ambulance_id:available.id,p_hospital_id:paidRide.hospital_id})).status,200);
  for(const name of ['approve_cash_payment','console_approve_cash_and_fulfill']){const denied=await rpc(name,{p_request_id:cashRide.id,p_payment_id:cashRide.payment_id});assert.notEqual(denied.status,200);assert.match(await denied.text(),/No eligible ambulance/);}
  const saved=(await read('emergency_requests')).find(row=>row.id===cashRide.id);assert.equal(saved.status,'pending_approval');assert.equal(saved.payment_status,'pending');assert.equal((await read('payments')).find(row=>row.id===cashRide.payment_id).status,'pending');assert.equal((await read('ambulances')).find(row=>row.id===available.id).current_call,paidRide.id);
});

test('native Demo cross-org and unassigned requests and linked visits are unreadable and immutable',async()=>{
  const base='https://console-demo.invalid/rest/v1/';
  for(const role of ['org_admin','dispatcher','doctor','driver','patient']){
    const store=await loadStore(role);const read=table=>store.fetchLocal(base+table+'?select=*').then(res=>res.json());
    for(const table of ['emergency_requests','visits','payments'])assert.ok(!(await read(table)).some(row=>row.display_id==='REQ-OTHER'||row.request_id==='00000000-1111-4000-8000-000000000101'||row.emergency_request_id==='00000000-1111-4000-8000-000000000101'),role+table);
    for(const name of ['decline_cash_payment','console_cancel_emergency']){const denied=await store.fetchLocal(base+'rpc/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_request_id:'00000000-1111-4000-8000-000000000101',p_payment_id:'00000000-1111-4000-8000-000000000102',p_reason:'test'})});assert.notEqual(denied.status,200,role+name);}
  }
});

test('native Demo cash ride approval reserves and offers once, responder stages reject duplicate execution', async()=>{
  const store=await loadStore('admin'),base='https://console-demo.invalid/rest/v1/';
  const read=table=>store.fetchLocal(base+table+'?select=*').then(res=>res.json());
  const request=(await read('emergency_requests')).find(r=>r.display_id==='REQ-CASH-RIDE');
  const approve=()=>store.fetchLocal(base+'rpc/approve_cash_payment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_request_id:request.id,p_payment_id:request.payment_id})});
  assert.equal((await approve()).status,200);
  const saved=(await read('emergency_requests')).find(r=>r.id===request.id);
  assert.equal(saved.status,'in_progress');assert.equal(saved.payment_status,'completed');assert.ok(saved.current_responder_assignment_id);
  assert.equal((await approve()).status,200);
  assert.equal((await read('emergency_responder_assignments')).filter(r=>r.emergency_request_id===request.id).length,1);
  assert.equal(store.events().find(e=>e.id===request.id).stage,'accept');
  assert.equal(store.advance(request.id,'accept'),true);assert.equal(store.advance(request.id,'accept'),false);
  assert.equal(store.events().find(e=>e.id===request.id).stage,'arrive');
  assert.equal(store.advance(request.id,'arrive'),true);assert.equal(store.advance(request.id,'arrive'),false);
  assert.equal(store.events().find(e=>e.id===request.id).stage,'acknowledge');
});