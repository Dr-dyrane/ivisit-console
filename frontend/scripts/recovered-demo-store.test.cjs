const fs=require('node:fs'),assert=require('node:assert/strict'),{test}=require('node:test'),path=require('node:path');
async function loadStore(role){
  globalThis.window={location:{origin:'http://127.0.0.1:4568'}};
  const source=fs.readFileSync(path.join(__dirname,'../src/demo/recoveredDemoStore.js'),'utf8');
  const m=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  return m.createIsolatedDemoStore(role);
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
