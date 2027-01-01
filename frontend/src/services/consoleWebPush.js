import { demoPreviewEnabled, supabase } from '../lib/supabase';

const KEY = 'ivisit:console-web-push:v1';
const REVOKING = KEY + ':revoking';
const TTL = 7 * 86400000;
const ROLES = new Set(['admin','org_admin','dispatcher','provider','viewer','sponsor']);
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const key = process.env.REACT_APP_CONSOLE_WEB_PUSH_PUBLIC_KEY || '';
export const webPushConfigured = !demoPreviewEnabled && /^[a-zA-Z0-9_-]{87}$/.test(key);
export const pushScope = p => p?.id && ROLES.has(p.role) && !p.staff_departed_at
  ? JSON.stringify([p.id,p.role,p.organization_id || null,p.provider_type || null]) : null;
export const pushSupported = () => typeof window !== 'undefined' && window.isSecureContext &&
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const clear = () => { try { localStorage.removeItem(KEY); } catch {} };
const write = r => localStorage.setItem(KEY, JSON.stringify(r));
let generation = 0;
let pending = null;
let pendingScope = null;
const timeout = (promise, ms=3000) => new Promise((resolve,reject) => {
  const timer=setTimeout(()=>reject(new Error('Notification service unavailable')),ms);
  Promise.resolve(promise).then(v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(e)});
});
const worker = () => timeout(navigator.serviceWorker.ready);
const decode = text => Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-text.length%4)%4)),c=>c.charCodeAt(0));
const rpc = async (name, args) => {
  const {data,error}=await timeout(supabase.rpc(name,args),5000);
  if(error) throw new Error('Notification service unavailable'); return data;
};
async function command(reg,type,lease) {
  if(!reg.active) throw new Error('Notification service unavailable');
  const c=new MessageChannel();
  try {
    await timeout(new Promise((resolve,reject)=>{
      c.port1.onmessage=e=>e.data?.ok?resolve():reject(new Error('Notification service unavailable'));
      reg.active.postMessage({type,lease},[c.port2]);
    }));
  } finally {c.port1.close();}
}
// No backend calls from Demo. Revocation is deliberately local-first, so an
// offline signout cannot leak subsequent queued notifications to the next user.
export async function revokeConsolePush({remote=true}={}) {
  generation++;
  let tombstone;
  try{tombstone=JSON.parse(localStorage.getItem(REVOKING));}catch{}
  const row=read()||tombstone; clear();
  if(!row&&!pending)return;
  // The tombstone contains only opaque device/lease identifiers. It prevents
  // an unavailable worker from falsely reporting Off after a revoke attempt.
  if(row)try{localStorage.setItem(REVOKING,JSON.stringify({id:row.id,lease:row.lease}));}catch{}
  if(!pushSupported()) throw new Error('Could not verify notification revocation');
  const reg=await worker();
  const revoke=command(reg,'console-push-revoke',row?.lease ? {id:row.lease}:null);
  const unsubscribe=reg.pushManager.getSubscription().then(s=>s?.unsubscribe());
  const cancel=remote && webPushConfigured && UUID.test(row?.id||'') && UUID.test(row?.lease||'')
    ? rpc('revoke_console_web_push',{p_id:row.id,p_lease:row.lease}) : Promise.resolve();
  const results=await Promise.allSettled([revoke,unsubscribe,cancel]);
  if(results[0].status==='rejected'||results[1].status==='rejected') throw new Error('Could not disable notifications completely');
  try{localStorage.removeItem(REVOKING)}catch{}
}
export async function reconcileConsolePush(scope) {
  if(!webPushConfigured||!scope) return 'unavailable';
  if(!pushSupported()) return 'unsupported';
  try{if(localStorage.getItem(REVOKING))await revokeConsolePush();}catch{return 'error';}
  const row=read();
  if(Notification.permission!=='granted') {
    if(row) await revokeConsolePush().catch(()=>{});
    return Notification.permission==='denied'?'denied':'off';
  }
  if(!row) return 'off';
  if(row.scope!==scope || !UUID.test(row.id||'') || !UUID.test(row.lease||'') || row.expires<=Date.now()) {
    await revokeConsolePush({remote:row.scope===scope}).catch(()=>{});return 'off';
  }
  try {
    const reg=await worker(), sub=await reg.pushManager.getSubscription();
    if(!sub) {await revokeConsolePush();return 'off';}
    const result=await rpc('get_console_web_push',{p_id:row.id,p_lease:row.lease,p_endpoint:sub.endpoint});
    if(result?.id!==row.id || result?.lease!==row.lease || !Number.isSafeInteger(result.expires) || result.expires<=Date.now() || result.expires>Date.now()+TTL+60000) {
      await revokeConsolePush();return 'off';
    }
    // The explicit opt-in remains scoped to the originally registered device/session.
    // Recover a lost worker lease only after server verification.
    if(read()?.lease!==row.lease) return 'off';
    await command(reg,'console-push-link',{id:row.lease,expires:result.expires});
    if(read()?.lease!==row.lease){await command(reg,'console-push-revoke',{id:row.lease}).catch(()=>{});return 'off';}
    return 'on';
  } catch {return 'error';}
}
export function enableConsolePush(scope) {
  if(pending) return pending;
  if(!webPushConfigured||!scope) return Promise.resolve('unavailable');
  if(!pushSupported()) return Promise.resolve('unsupported');
  if(Notification.permission==='denied') return Promise.resolve('denied');
  const myGeneration=++generation;
  pendingScope=scope;
  // This call occurs directly in the explicit user gesture, before await.
  const permission=Notification.permission==='granted'?Promise.resolve('granted'):Notification.requestPermission();
  pending=(async()=>{
    let reg,sub,receipt;
    const id=crypto.randomUUID(),lease=crypto.randomUUID();
    try{
      const answer=await permission;if(answer!=='granted')return answer==='denied'?'denied':'off';
      if(myGeneration!==generation)return 'off';
      reg=await worker();
      // Replace a stale browser subscription before link. No silent opt-in.
      const old=await reg.pushManager.getSubscription();if(old)await old.unsubscribe();
      if(myGeneration!==generation)return 'off';
      sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decode(key)});
      if(myGeneration!==generation)throw new Error('Scope changed');
      receipt=await rpc('register_console_web_push',{p_id:id,p_lease:lease,p_subscription:sub.toJSON(),p_public_key:key});
      if(receipt?.id!==id || receipt?.lease!==lease || !Number.isSafeInteger(receipt.expires) || receipt.expires<=Date.now() ||
        receipt.expires>Date.now()+TTL+60000 || JSON.stringify(receipt.scope)!==scope || myGeneration!==generation)throw new Error('Scope changed');
      await command(reg,'console-push-link',{id:lease,expires:receipt.expires});
      if(myGeneration!==generation)throw new Error('Scope changed');
      write({id,lease,expires:receipt.expires,scope});
      return 'on';
    }catch{
      if(reg)await command(reg,'console-push-revoke',{id:lease}).catch(()=>{});
      await sub?.unsubscribe().catch(()=>{});
      if(sub)await rpc('revoke_console_web_push',{p_id:id,p_lease:lease}).catch(()=>{});
      return 'error';
    }
  })().finally(()=>{pending=null;pendingScope=null});
  return pending;
}
export function revokeConsolePushIfScopeChanged(scope) {
  const row=read();
  if(row && row.scope!==scope) void revokeConsolePush({remote:false}).catch(()=>{});
  else if(pending&&pendingScope!==scope) generation++;
}
