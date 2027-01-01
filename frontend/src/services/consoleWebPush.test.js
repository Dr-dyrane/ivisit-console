import {randomUUID} from 'crypto';
const mockRpc=jest.fn();
let mockDemo=false;
jest.mock('../lib/supabase',()=>({get demoPreviewEnabled(){return mockDemo},supabase:{rpc:(...args)=>mockRpc(...args)}}));
const KEY='ivisit:console-web-push:v1';
const user={id:'a0000000-0000-4000-8000-000000000001',role:'org_admin',organization_id:'b0000000-0000-4000-8000-000000000002'};
const scope=JSON.stringify([user.id,user.role,user.organization_id,null]);
let mod,sub,reg,permission,subscribe,unsubscribe,commands,receipt,ready,current;
function configure(){
  commands=[];receipt=null; permission=jest.fn(()=>Promise.resolve('granted'));
  Object.defineProperty(window,'isSecureContext',{configurable:true,value:true});
  Object.defineProperty(window,'PushManager',{configurable:true,value:function(){}});
  Object.defineProperty(window,'Notification',{configurable:true,value:{permission:'default',requestPermission:permission}});
  Object.defineProperty(global,'crypto',{configurable:true,value:{randomUUID}});
  Object.defineProperty(global,'MessageChannel',{configurable:true,value:class{
    constructor(){this.port1={onmessage:null,close(){}};this.port2={postMessage:data=>this.port1.onmessage?.({data})}}
  }});
  current=null;unsubscribe=jest.fn(async()=>{current=null;return true});
  sub={endpoint:'https://fcm.googleapis.com/fcm/send/test',unsubscribe,toJSON(){return {endpoint:this.endpoint,keys:{p256dh:'A'.repeat(87),auth:'B'.repeat(22)}}}};
  subscribe=jest.fn(async()=>{current=sub;return sub});
  reg={active:{postMessage:(m,ports)=>{commands.push(m);ports[0].postMessage({ok:true})}},
    pushManager:{getSubscription:jest.fn(async()=>current),subscribe}};
  ready=Promise.resolve(reg);
  Object.defineProperty(navigator,'serviceWorker',{configurable:true,get:()=>({ready})});
  mockRpc.mockReset().mockImplementation(async(name,args)=>{
    if(name==='register_console_web_push')return {data:receipt={id:args.p_id,lease:args.p_lease,expires:Date.now()+3600000,scope:JSON.parse(scope)}};
    if(name==='get_console_web_push')return {data:receipt&&args.p_endpoint===sub.endpoint?receipt:null};
    return {data:true};
  });
}
beforeEach(()=>{
  jest.resetModules();mockDemo=false;localStorage.clear();process.env.REACT_APP_CONSOLE_WEB_PUSH_PUBLIC_KEY='B'.repeat(87);configure();
  mod=require('./consoleWebPush');expect(mod.webPushConfigured).toBe(true);
});
afterEach(()=>{delete process.env.REACT_APP_CONSOLE_WEB_PUSH_PUBLIC_KEY;});
test('opt-in requests permission immediately then real browser subscribe, exact server receipt and worker link before On',async()=>{
 const promise=mod.enableConsolePush(scope);
 expect(permission).toHaveBeenCalledTimes(1);expect(subscribe).not.toHaveBeenCalled();
 expect(await promise).toBe('on');
 expect(subscribe).toHaveBeenCalledWith(expect.objectContaining({userVisibleOnly:true,applicationServerKey:expect.any(Uint8Array)}));
 expect(commands[0]).toEqual({type:'console-push-link',lease:{id:receipt.lease,expires:receipt.expires}});
 const local=JSON.parse(localStorage.getItem(KEY));expect(local).toEqual({id:receipt.id,lease:receipt.lease,expires:receipt.expires,scope});
 expect(JSON.stringify(local)).not.toContain(sub.endpoint);
});
test('denied or dismissed permission performs no subscription or RPC',async()=>{
 permission.mockResolvedValue('denied');expect(await mod.enableConsolePush(scope)).toBe('denied');
 expect(subscribe).not.toHaveBeenCalled();expect(mockRpc).not.toHaveBeenCalled();
 permission.mockResolvedValue('default');expect(await mod.enableConsolePush(scope)).toBe('off');expect(mockRpc).not.toHaveBeenCalled();
});
test('no permission prompt or backend when disabled in Demo or role unavailable',async()=>{
 mockDemo=true;jest.resetModules();mod=require('./consoleWebPush');
 expect(mod.webPushConfigured).toBe(false);expect(await mod.enableConsolePush(scope)).toBe('unavailable');expect(permission).not.toHaveBeenCalled();
 expect(mod.pushScope({...user,role:'patient'})).toBeNull();expect(mockRpc).not.toHaveBeenCalled();
});
test('refuses mismatched server scope and unsubscribes',async()=>{
 mockRpc.mockImplementation(async(name,args)=>({data:{id:args.p_id,lease:args.p_lease,expires:Date.now()+60000,scope:['wrong']}}));
 expect(await mod.enableConsolePush(scope)).toBe('error');expect(unsubscribe).toHaveBeenCalled();expect(localStorage.getItem(KEY)).toBeNull();
 expect(commands.some(m=>m.type==='console-push-revoke')).toBe(true);
});
test('reconcile verifies server is still active and exact browser endpoint',async()=>{
 await mod.enableConsolePush(scope);Notification.permission='granted';
 expect(await mod.reconcileConsolePush(scope)).toBe('on');
 expect(mockRpc).toHaveBeenLastCalledWith('get_console_web_push',expect.objectContaining({p_endpoint:sub.endpoint,p_id:receipt.id,p_lease:receipt.lease}));
 receipt=null;expect(await mod.reconcileConsolePush(scope)).toBe('off');expect(localStorage.getItem(KEY)).toBeNull();expect(unsubscribe).toHaveBeenCalled();
});
test('scope change or signout during permission prompt invalidates registration',async()=>{
 let grant;permission.mockReturnValue(new Promise(resolve=>grant=resolve));
 const pending=mod.enableConsolePush(scope);await mod.revokeConsolePush({remote:false});grant('granted');
 expect(await pending).toBe('off');expect(subscribe).not.toHaveBeenCalled();expect(mockRpc).not.toHaveBeenCalled();
});
test('revoke is local first and unsubscribes even if server unavailable',async()=>{
 await mod.enableConsolePush(scope);mockRpc.mockRejectedValue(new Error('offline'));
 const attempt=mod.revokeConsolePush();expect(localStorage.getItem(KEY)).toBeNull();await attempt;
 expect(commands).toContainEqual({type:'console-push-revoke',lease:{id:receipt.lease}});expect(unsubscribe).toHaveBeenCalled();
});
test('failed worker revoke keeps opaque tombstone and never reports false Off',async()=>{
 await mod.enableConsolePush(scope);Notification.permission='granted';
 // Existing worker is unavailable after a deployment/restart.
 ready=Promise.reject(new Error('worker offline'));ready.catch(()=>{});
 await expect(mod.revokeConsolePush()).rejects.toThrow('worker offline');
 expect(localStorage.getItem(KEY)).toBeNull();
 const tomb=JSON.parse(localStorage.getItem(KEY+':revoking'));expect(tomb).toEqual({id:receipt.id,lease:receipt.lease});
 expect(await mod.reconcileConsolePush(scope)).toBe('error');
 ready=Promise.resolve(reg);
 expect(await mod.reconcileConsolePush(scope)).toBe('off');
 expect(localStorage.getItem(KEY+':revoking')).toBeNull();expect(unsubscribe).toHaveBeenCalled();
});
