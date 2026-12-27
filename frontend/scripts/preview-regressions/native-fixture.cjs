const assert=require('node:assert/strict');
const providers=new Set(['doctor','driver','paramedic','ambulance','ambulance_service','clinic','pharmacy']);
async function setFixtureRole(page,origin,persona){
  const response=await page.request.post(origin+'/__demo/role?persona='+persona,{headers:{'x-demo-role':'1'}});
  assert.ok(response.ok(),'Fixture role receiver unavailable');
  assert.equal((await response.json()).persona,persona);
  page.__ivisitExpectedPersona=persona;
  if(page.__ivisitGotoWrapped)return;
  page.__ivisitGotoWrapped=true;
  const goto=page.goto.bind(page);
  page.goto=async(...args)=>{
    const result=await goto(...args);
    // A scoped deep-link can redirect while the new synthetic store mounts.
    // Retry only a destroyed navigation context, never an identity mismatch.
    let identity;const deadline=Date.now()+20000;
    for(;;){
      try{await page.waitForFunction(()=>Boolean(window.__ivisitNativeFixture),{},{timeout:Math.max(1,deadline-Date.now())});identity=await page.evaluate(()=>window.__ivisitNativeFixture.identity);break;}
      catch(error){if(Date.now()>=deadline||!/Execution context was destroyed|Cannot find context/i.test(error.message))throw error;}
    }
    const expected=page.__ivisitExpectedPersona;
    assert.equal(identity.persona,expected);
    assert.equal(identity.role,providers.has(expected)?'provider':expected.startsWith('org_')?'org_admin':expected==='onboarding_fresh'?'patient':expected);
    if(providers.has(expected))assert.equal(identity.providerType,expected);
    if(expected==='onboarding_fresh'){assert.equal(identity.organizationId,null);assert.equal(identity.facilityIds.length,0);}
    if(expected==='org_unlinked')assert.equal(identity.organizationId,null);
    if(expected==='org_empty'){assert.ok(identity.organizationId);assert.equal(identity.facilityIds.length,0);}
    return result;
  };
}
const readRequests=(page,ref)=>page.evaluate(ref=>window.__ivisitNativeFixture.readRequests(ref),ref);
const calls=page=>page.evaluate(()=>window.__ivisitNativeFixture.calls());
const advance=(page,id,stage)=>page.evaluate(({id,stage})=>window.__ivisitNativeFixture.advance(id,stage),{id,stage});
async function delayNextDocument(page,config){
  await page.addInitScript(config=>{
    if(sessionStorage.getItem('ivisit-fixture-delayed-consumed'))return;
    sessionStorage.setItem('ivisit-fixture-delayed-consumed','1');
    window.__ivisitDelayedRequest=config;
  },config);
}
const delayState=page=>page.evaluate(()=>window.__ivisitNativeFixture.delayed());
const releaseDelay=page=>page.evaluate(()=>window.__ivisitNativeFixture.releaseLookup());
module.exports={setFixtureRole,readRequests,calls,advance,delayNextDocument,delayState,releaseDelay};
