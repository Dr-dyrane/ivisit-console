import {demoReplayReadScope} from './useDemoMapReplay';
jest.mock('../../../lib/supabase',()=>({}));
jest.mock('../mapViewModel',()=>({}));
jest.mock('../useSimulatedRide',()=>({}));

test('demo replay resets on access changes, not an equivalent facility ordering',()=>{
  const user={id:'demo-user'}, profile={role:'org_admin',organization_id:'demo-org',status:'active',is_active:true,organization_scope:{facilityIds:['b','a']}};
  const key=demoReplayReadScope(user,profile);
  expect(demoReplayReadScope(user,{...profile,organization_scope:{facilityIds:['a','b']}})).toBe(key);
  expect(demoReplayReadScope(user,{...profile,organization_scope:{facilityIds:['a']}})).not.toBe(key);
  expect(demoReplayReadScope(user,{...profile,status:'inactive'})).not.toBe(key);
  expect(demoReplayReadScope(user,{...profile,is_active:false})).not.toBe(key);
});
