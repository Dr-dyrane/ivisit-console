import { canEditUserField } from '../pages/users/usersPageModel';
const base={orgAdmin:true,orgId:'org1',actorId:'actor',target:{id:'target',role:'provider',organization_id:'org1'}};
test('same-org manager can change ordinary fields but not verification, transfer or auth email',()=>{
  expect(canEditUserField({...base,field:'full_name'})).toBe(true);
  for(const field of ['bvn_verified','organization_id','email']) expect(canEditUserField({...base,field})).toBe(false);
});
test('scope and elevated target checks fail closed',()=>{
  for(const role of ['admin','org_admin','sponsor'])expect(canEditUserField({...base,target:{...base.target,role},field:'full_name'})).toBe(false);
  expect(canEditUserField({...base,target:{...base.target,organization_id:'org2'},field:'full_name'})).toBe(false);
  expect(canEditUserField({...base,target:{...base.target,id:'actor'},field:'role'})).toBe(false);
  expect(canEditUserField({...base,orgAdmin:false,field:'full_name'})).toBe(false);
});
test('platform admin can change authorized access fields but never auth email',()=>{
  expect(canEditUserField({...base,admin:true,field:'bvn_verified'})).toBe(true);
  expect(canEditUserField({...base,admin:true,field:'email'})).toBe(false);
});
