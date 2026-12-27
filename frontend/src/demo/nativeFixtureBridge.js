// Only the stamped synthetic loopback fixture server sets this cookie. Never
// active in production or other local review previews.
import { demoPreviewEnabled } from '../lib/supabase';
import { readNativeEvidence,signNativeEvidence } from './nativeEvidenceFixture';
import { readNativeSupportNews, supportNewsFixtureCount } from './nativeSupportNewsFixture';
export const fixturePersona = () => {
  if(!demoPreviewEnabled || window.location.origin!=='http://127.0.0.1:4568') return null;
  const role=document.cookie.match(/(?:^|;\s*)ivisit-native-fixture=([a-z_]+)(?:;|$)/)?.[1];
  return ['admin','org_admin','org_unlinked','org_empty','onboarding_fresh','dispatcher','doctor','driver','paramedic','ambulance','ambulance_service','pharmacy','clinic','sponsor','viewer','patient'].includes(role)?role:null;
};
export function readNativeDomainFixtureCount() {
  if (!fixturePersona()) return undefined;
  const count=document.cookie.match(/(?:^|;\s*)ivisit-native-domain-count=(0|1|12)(?:;|$)/)?.[1];
  return count===undefined?undefined:Number(count);
}
export function attachFixtureStore(store, persona, invalidate) {
  if(!fixturePersona()) return store;
  const original=store.fetchLocal;
  const supportNewsCount=supportNewsFixtureCount(window.__ivisitFixtureSupportNewsCount ?? readNativeDomainFixtureCount());
  const evidenceEnabled=/(?:^|;\s*)ivisit-native-evidence=1(?:;|$)/.test(document.cookie)||new URLSearchParams(window.location.search).get('fixtureEvidence')==='1';
  if(evidenceEnabled)store.fixtureSignEvidence=(path,expiresIn)=>Promise.resolve(signNativeEvidence(store.profile,path,expiresIn));
  let delayed=window.__ivisitDelayedRequest||null, started=false, withheld=0, release;
  const hold=new Promise(resolve=>{release=resolve;});
  const calls=[], hospitalReads=[], staffReads=[];
  const readRequests=async(ref)=>{
    const query=ref?'?display_id=eq.'+encodeURIComponent(ref):'';
    const response=await original('https://console-demo.invalid/rest/v1/emergency_requests'+query);
    if(!response.ok)throw Error('Native fixture readback failed');
    return response.json();
  };
  store.fetchLocal=async(input,init)=>{
    const request=new Request(input,init),url=new URL(request.url);
    if(evidenceEnabled&&request.method==='GET'&&url.hostname==='console-demo.invalid'&&url.pathname==='/rest/v1/organization_verification_documents')return readNativeEvidence(store.profile,request);
    if(supportNewsCount!==null){const fixture=readNativeSupportNews(store.profile,request,supportNewsCount);if(fixture)return fixture;}
    const isRequestRead=request.method==='GET'&&url.pathname==='/rest/v1/emergency_requests';
    if(delayed&&isRequestRead&&url.searchParams.get('display_id')==='eq.'+delayed.ref){started=true;await hold;}
    let result=await original(request);
    if(delayed?.hide&&isRequestRead&&!url.searchParams.has('display_id')&&!url.searchParams.has('id')){
      const json=await result.clone().json().catch(()=>null);
      if(Array.isArray(json)){
        const filtered=json.filter(row=>row.id!==delayed.id);withheld+=json.length-filtered.length;
        result=new Response(JSON.stringify(filtered),{status:result.status,headers:result.headers});
      }
    }
    if(store.fixtureRemoveHospital&&['GET','HEAD'].includes(request.method)&&url.pathname==='/rest/v1/hospitals')hospitalReads.push({
      method:request.method,offset:Number(url.searchParams.get('offset')||0),limit:Number(url.searchParams.get('limit')||0),
      order:url.searchParams.get('order'),organization:url.searchParams.get('organization_id'),range:result.headers.get('Content-Range')
    });
    if(store.fixtureRemoveStaff&&['GET','HEAD'].includes(request.method)&&url.pathname==='/rest/v1/doctors')staffReads.push({
      method:request.method,offset:Number(url.searchParams.get('offset')||0),limit:Number(url.searchParams.get('limit')||0),
      order:url.searchParams.get('order'),facility:url.searchParams.get('hospital_id'),range:result.headers.get('Content-Range')
    });
    if(request.method==='POST'&&url.pathname.startsWith('/rest/v1/rpc/'))calls.push({command:url.pathname.split('/').pop(),ok:result.ok,completedAt:Date.now()});
    return result;
  };
  window.__ivisitNativeFixture=Object.freeze({
    identity:{persona,role:store.profile.role,providerType:store.profile.provider_type||null,organizationId:store.profile.organization_id||null,facilityIds:[...store.profile.hospital_ids]},
    readRequests, calls:()=>calls.slice(),
    ...(window.__ivisitFixtureNotificationReceipt ? {
      readNotificationReceipts:async()=>{const response=await original('https://console-demo.invalid/rest/v1/notifications?select=*');if(!response.ok)throw Error('Notification fixture readback failed');return response.json();},
    }:{}),
    ...(store.fixtureRemoveHospital?{
      hospitalReads:()=>hospitalReads.slice(),
      readHospitals:async()=>{const response=await original('https://console-demo.invalid/rest/v1/hospitals?order=created_at.desc,id.asc');if(!response.ok)throw Error('Hospital fixture readback failed');return response.json();},
      removeSyntheticHospital:id=>{const removed=store.fixtureRemoveHospital(id);if(removed)invalidate();return removed;},
    }:{}),
    ...(store.fixtureRemoveStaff?{
      staffReads:()=>staffReads.slice(),
      readStaff:async()=>{const response=await original('https://console-demo.invalid/rest/v1/doctors?order=created_at.desc,id.asc');if(!response.ok)throw Error('Staff fixture readback failed');return response.json();},
      removeSyntheticStaff:id=>{const removed=store.fixtureRemoveStaff(id);if(removed)invalidate();return removed;},
    }:{}),
    ...(store.fixtureRemoveVisit?{
      readVisits:async()=>{const response=await original('https://console-demo.invalid/rest/v1/visits?request_id=is.null&order=scheduled_start_at.asc,id.asc');if(!response.ok)throw Error('Visit fixture readback failed');return response.json();},
      removeSyntheticVisit:id=>{const removed=store.fixtureRemoveVisit(id);if(removed)invalidate();return removed;},
    }:{}),
    delayed:()=>({started,withheld}),
    releaseLookup:()=>{delayed=null;release();},
    advance:(id,stage)=>{const changed=store.advance(id,stage);if(changed)invalidate();return changed;},
  });
  return store;
}
