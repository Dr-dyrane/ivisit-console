import { supabase } from '../lib/supabase';
import { markNotificationAsRead, dismissNotifications, getUnreadNotificationCount, createNotification } from './notificationService';
jest.mock('../lib/supabase',()=>({supabase:{from:jest.fn()}}));
const userId='11111111-1111-4111-8111-111111111111';
const id='22222222-2222-4222-8222-222222222222';
const otherId='33333333-3333-4333-8333-333333333333';
function builder(response) {
  const q={};
  for(const name of ['update','select','eq','is','in'])q[name]=jest.fn(()=>q);
  q.then=(resolve,reject)=>Promise.resolve(response).then(resolve,reject);
  return q;
}
beforeEach(()=>supabase.from.mockReset());
test('read mutation proves the recipient row; a zero-row response is not success',async()=>{
  const update=builder({error:null});
  const readback=builder({data:[],error:null});
  supabase.from.mockReturnValueOnce(update).mockReturnValueOnce(readback);
  expect(await markNotificationAsRead(id,userId)).toBe(false);
  expect(update.update).toHaveBeenCalledWith({read:true});
  expect(update.eq).toHaveBeenCalledWith('user_id',userId);
  expect(readback.eq).toHaveBeenCalledWith('user_id',userId);
});
test('read mutation accepts only confirmed own matching row',async()=>{
  for(const data of [[{id,user_id:otherId,read:true}],[{id,user_id:userId,read:false}],[{id,user_id:userId,read:true}]]){
    supabase.from.mockReturnValueOnce(builder({error:null})).mockReturnValueOnce(builder({data,error:null}));
    expect(await markNotificationAsRead(id,userId)).toBe(data[0].user_id===userId && data[0].read);
  }
});
test('dismissal requires all unique receipt rows in the same recipient scope',async()=>{
  const update=builder({error:null});
  supabase.from.mockReturnValueOnce(update).mockReturnValueOnce(builder({error:null,data:[{id,user_id:userId,dismissed_at:'2026-12-27'}]}));
  expect(await dismissNotifications([id,id,otherId],userId)).toBe(false);
  expect(update.in).toHaveBeenCalledWith('id',[id,otherId]);
  expect(update.eq).toHaveBeenCalledWith('user_id',userId);
  supabase.from.mockReturnValueOnce(builder({error:null})).mockReturnValueOnce(builder({error:null,data:[{id,user_id:userId,dismissed_at:'2026-12-27'}]}));
  expect(await dismissNotifications([id,id],userId)).toBe(true);
});
test('unread count uses recipient-active exact count and does not pretend denial is zero',async()=>{
 const query=builder({error:null,count:42});
 supabase.from.mockReturnValueOnce(query).mockReturnValueOnce(builder({error:{message:'denied'},count:null}));
 expect(await getUnreadNotificationCount(userId)).toBe(42);
 expect(query.select).toHaveBeenCalledWith('id',{count:'exact',head:true});
 expect(query.eq).toHaveBeenCalledWith('user_id',userId);
 expect(query.eq).toHaveBeenCalledWith('read',false);
 expect(query.is).toHaveBeenCalledWith('dismissed_at',null);
 expect(await getUnreadNotificationCount(userId)).toBeNull();
});
test('Console must not insert canonical events',async()=>{
 expect(await createNotification('emergency','created',id)).toBeNull();
 expect(supabase.from).not.toHaveBeenCalled();
});
