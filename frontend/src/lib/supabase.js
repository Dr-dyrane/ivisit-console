import { createClient } from '@supabase/supabase-js';
import { readHostedDemoSession } from '../demo/demoSession';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

// Immutable per-document mode. A hard reload switches between clients; there
// is never a live authenticated client in a synthetic document.
export const localReviewEnabled = process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO === 'true' &&
  supabaseAnonKey === 'demo' && /^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(supabaseUrl) &&
  typeof window !== 'undefined' && ['127.0.0.1','localhost'].includes(window.location.hostname);
export const hostedDemoEnabled = !localReviewEnabled && typeof window !== 'undefined' &&
  readHostedDemoSession(window.location);
export const demoPreviewEnabled = localReviewEnabled || hostedDemoEnabled;
const liveClient = demoPreviewEnabled ? null : createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: true, autoRefreshToken: true },
  realtime: { params: { eventsPerSecond: 10 } }
});
let isolatedClient = null;
export function installPreviewDemoStore(store) {
  if (!demoPreviewEnabled) throw new Error('Synthetic demo requires an isolated Demo session.');
  const client=createClient('https://console-demo.invalid','isolated-demo-only',{
    global:{fetch:store.fetchLocal},
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
  });
  const unavailable=async()=>({data:null,error:new Error('Unavailable in isolated demo')});
  const channel={on(){return this;},subscribe(callback){callback?.('SUBSCRIBED');return this;},unsubscribe:()=>Promise.resolve('ok')};
  const auth={
    getUser:async()=>({data:{user:store.user},error:null}),
    getSession:async()=>({data:{session:{user:store.user,access_token:'isolated-demo-only'}},error:null}),
    signOut:unavailable,updateUser:unavailable,signInWithPassword:unavailable,signUp:unavailable,
    mfa:{listFactors:unavailable},
  };
  isolatedClient=new Proxy(client,{get(target,key){
    if(key==='auth')return auth;
    // Only the stamped loopback fixture supplies this synthetic document signer.
    if(key==='storage'&&localReviewEnabled&&store.fixtureSignEvidence)return {from:bucket=>bucket==='documents'?{createSignedUrl:store.fixtureSignEvidence}:target.storage.from(bucket)};
    if(key==='channel')return ()=>channel;
    if(['removeChannel','removeAllChannels'].includes(key))return ()=>Promise.resolve('ok');
    const value=target[key];return typeof value==='function'?value.bind(target):value;
  }});
}
export const supabase = new Proxy(liveClient || {},{get(target,key){
  if(demoPreviewEnabled&&!isolatedClient)throw new Error('Isolated preview store not initialized');
  const owner=isolatedClient||target,value=owner[key];
  return typeof value==='function'?value.bind(owner):value;
}});

export const subscribeToTable = (tableName, callback, filter = '*') => {
  const channel = supabase
    .channel(`${tableName}-changes`)
    .on(
      'postgres_changes',
      {
        event: filter,
        schema: 'public',
        table: tableName,
      },
      callback
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};
