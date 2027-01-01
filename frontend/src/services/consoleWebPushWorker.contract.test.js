/** @jest-environment node */
import fs from 'fs';
import vm from 'vm';
const code=fs.readFileSync('public/console-web-push.js','utf8');
const id='11111111-1111-4111-8111-111111111111';
const lease='22222222-2222-4222-8222-222222222222';
const other='33333333-3333-4333-8333-333333333333';
function harness(windowClient){
 const listeners={},cache=new Map(),origin='https://console.fixture.invalid';
 const self={location:{origin},registration:{getNotifications:jest.fn(async()=>[]),showNotification:jest.fn(async()=>{})},clients:{
  matchAll:jest.fn(async()=>windowClient?[windowClient]:[]),openWindow:jest.fn(async()=>{})},
  addEventListener:(type,fn)=>{listeners[type]=fn;}};
 const caches={open:async()=>({match:async key=>cache.get(key),put:async(key,val)=>cache.set(key,val),
   delete:async key=>cache.delete(key),keys:async()=>[...cache.keys()].map(url=>({url}))})};
 class FixtureResponse {constructor(body){this.body=body;} async json(){return JSON.parse(this.body);}}
 vm.runInNewContext(code,{self,caches,URL,Response:FixtureResponse,Date,encodeURIComponent,Promise});
 const event=async(type,props)=>{let task;listeners[type]({...props,waitUntil:p=>{task=p;}});await task;};
 const link=()=>event('message',{source:{url:origin+'/settings'},data:{type:'console-push-link',lease:{id:lease,expires:Date.now()+60000}},ports:[{postMessage:()=>{}}]});
 const click=(data,tag='ivisit-console:'+id)=>event('notificationclick',{notification:{tag,data,close:jest.fn()}});
 return {self,event,link,click,origin};
}
test('native click opens only the same-origin Console root, never payload routes',async()=>{
 const h=harness();await h.link();
 await h.event('push',{data:{json:()=>({kind:'ivisit-console-v1',id,lease,expires:Date.now()+60000,body:'private',url:'https://other.invalid/'})}});
 const [title,opts]=h.self.registration.showNotification.mock.calls[0];
 expect(title).toBe('iVisit Console');expect(opts.body).toBe('New update. Open Console.');
 expect(opts.data).toEqual({id,lease});
 await h.click({...opts.data,url:'https://other.invalid/'});
 expect(h.self.clients.openWindow).toHaveBeenCalledWith(h.origin+'/');
});
test('wrong lease, invalid identifier and revoked lease cannot open any window',async()=>{
 const h=harness();await h.link();
 await h.click({id,lease:other});await h.click({id:'https://other.invalid/',lease});
 await h.event('message',{source:{url:h.origin+'/settings'},data:{type:'console-push-revoke',lease:{id:lease}},ports:[]});
 await h.click({id,lease});
 expect(h.self.clients.openWindow).not.toHaveBeenCalled();
});
test('existing same-origin window is focused without changing the current route',async()=>{
 const c={url:'https://console.fixture.invalid/map',navigate:jest.fn(async()=>{}),focus:jest.fn(async()=>{})};
 const h=harness(c);await h.link();await h.click({id,lease});
 expect(c.navigate).not.toHaveBeenCalled();expect(c.focus).toHaveBeenCalled();
 expect(h.self.clients.openWindow).not.toHaveBeenCalled();
});

test('tracking hint chooses only the fixed glanceable copy and ignores supplied content',async()=>{
 const h=harness();await h.link();
 await h.event('push',{data:{json:()=>({kind:'ivisit-console-v1',id,lease,expires:Date.now()+60000,hint:'tracking',body:'private coordinates',url:'https://other.invalid/'})}});
 const [title,opts]=h.self.registration.showNotification.mock.calls[0];
 expect(title).toBe('iVisit Console');expect(opts.body).toBe('Ambulance update. Open Console.');
 expect(opts.data).toEqual({id,lease});
});
