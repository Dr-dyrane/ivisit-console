import {canOfferIviBedCapacity,loadIviBedFacilities,loadIviBedSnapshot,validateIviBedDraft,confirmIviBedChange} from './iviBedCapacity';
import {getCurrentUser} from '../authService';
import {loadValidatedProfile} from '../../contexts/auth/authIdentityProjection';
import {getHospital} from './queries';
import {loadBedCapacity,changeBedCapacity,changeBedCategory} from './recoveredBedInventory';
import {demoPreviewEnabled} from '../../lib/supabase';
jest.mock('../../lib/supabase',()=>({demoPreviewEnabled:true}));
jest.mock('../authService',()=>({getCurrentUser:jest.fn()}));
jest.mock('../../contexts/auth/authIdentityProjection',()=>({loadValidatedProfile:jest.fn()}));
jest.mock('./queries',()=>({getHospital:jest.fn()}));
jest.mock('./recoveredBedInventory',()=>({...jest.requireActual('./recoveredBedInventory'),loadBedCapacity:jest.fn(),changeBedCapacity:jest.fn(),changeBedCategory:jest.fn()}));
const org='org',id='h',foreign='foreign';
const profile={id:'actor',role:'org_admin',is_active:true,organization_id:org,organization_scope:{state:'ready',organizationId:org,facilityIds:[id]}};
const actor={...profile,hospital_ids:[id,foreign]};
const snapshot={hospitalId:id,name:'Demo hospital',organizationId:org,actorId:'actor',role:'org_admin',providerType:'hospital',total:12,available:4,icu:1,
 updatedAt:'revision',activeCommitments:2,commitmentCount:2,commitmentsKey:'ids',bedAvailability:{standard:3,icu:1,available:4,total:12},categoryInventorySupported:true};
const draft={kind:'category',category:'icu',next:'2'};
const submit=extra=>confirmIviBedChange({profile,snapshot,draft,confirmed:true,...extra});
beforeEach(()=>{
 jest.clearAllMocks();getCurrentUser.mockResolvedValue(actor);loadValidatedProfile.mockResolvedValue(profile);
 getHospital.mockResolvedValue({id,organization_id:org,name:'Demo hospital',provider_type:'hospital'});
 loadBedCapacity.mockResolvedValue(snapshot);
 changeBedCategory.mockResolvedValue({confirmed:true,latest:{...snapshot,available:5,icu:2,bedAvailability:{standard:3,icu:2,available:5,total:12}}});
 changeBedCapacity.mockResolvedValue({confirmed:true,latest:{...snapshot,total:15,bedAvailability:{...snapshot.bedAvailability,total:15}}});
 require('../../lib/supabase').demoPreviewEnabled=true;
});
test('gated to synthetic organization admins with resolved scope; no live reads or writes',async()=>{
 expect(demoPreviewEnabled).toBe(true);expect(canOfferIviBedCapacity(profile)).toBe(true);
 for(const p of [{...profile,role:'dispatcher'},{...profile,is_active:false},{...profile,organization_scope:null}]){
  await expect(loadIviBedFacilities(p)).rejects.toMatchObject({outcome:'blocked'});
  await expect(submit({profile:p})).rejects.toMatchObject({outcome:'blocked'});
 }
 require('../../lib/supabase').demoPreviewEnabled=false;
 await expect(submit()).rejects.toMatchObject({outcome:'blocked'});
 expect(getCurrentUser).not.toHaveBeenCalled();expect(changeBedCategory).not.toHaveBeenCalled();
});
test('selects only exact authorized hospitals and never reads foreign one',async()=>{
 expect(await loadIviBedFacilities(profile)).toEqual([{id,name:'Demo hospital',display_id:undefined}]);
 expect(getHospital).toHaveBeenCalledTimes(1);expect(getHospital).toHaveBeenCalledWith(id,{organizationId:org});
 await expect(loadIviBedSnapshot(profile,foreign)).rejects.toMatchObject({outcome:'blocked'});
 expect(loadBedCapacity).not.toHaveBeenCalled();
});
test.each(['-1','3.5','1e4','2147483648','100','1'])('rejects invalid or unchanged counts %s',next=>expect(validateIviBedDraft(snapshot,{...draft,next})).toBeTruthy());
test('explicit confirmation only, exact revalidation, canonical category writer, and confirmed readback',async()=>{
 await expect(submit({confirmed:false})).rejects.toMatchObject({outcome:'blocked'});
 expect(changeBedCategory).not.toHaveBeenCalled();
 expect((await submit()).icu).toBe(2);
 expect(changeBedCategory).toHaveBeenCalledTimes(1);
 expect(changeBedCategory).toHaveBeenCalledWith({snapshot,category:'icu',next:'2'});
});
test.each([{updatedAt:'new'},{available:5},{activeCommitments:3},{commitmentsKey:'changed'},{bedAvailability:{standard:2,icu:2,available:4,total:12}},{name:'Different hospital'}])('blocks a changed inventory %p',async patches=>{
 loadBedCapacity.mockResolvedValue({...snapshot,...patches});
 await expect(submit()).rejects.toMatchObject({outcome:'blocked'});expect(changeBedCategory).not.toHaveBeenCalled();
});
test('blocks changed role, facility scope, and closed UI',async()=>{
 loadValidatedProfile.mockResolvedValue({...profile,organization_scope:{...profile.organization_scope,facilityIds:[]}});
 await expect(submit()).rejects.toMatchObject({outcome:'blocked'});
 loadValidatedProfile.mockResolvedValue(profile);
 await expect(submit({isCurrent:()=>false})).rejects.toMatchObject({outcome:'blocked'});
 expect(changeBedCategory).not.toHaveBeenCalled();
});
test('total and initial values use canonical receiver; reduction requires attestation',async()=>{
 await expect(submit({draft:{kind:'total',next:'10'}})).rejects.toMatchObject({outcome:'blocked'});
 expect(changeBedCapacity).not.toHaveBeenCalled();
 expect((await submit({draft:{kind:'total',next:'15'}})).total).toBe(15);
 expect(changeBedCapacity).toHaveBeenCalledWith({snapshot,next:'15',confirmedInventory:undefined});
 const blank={...snapshot,total:0,available:0,icu:0,providerSource:'manual_seed',initialInventorySupported:true,activeCommitments:0,commitmentCount:0,bedAvailability:{standard:0,icu:0}};
 expect(validateIviBedDraft(blank,{kind:'total',next:'12',initialAvailable:'13',initialIcu:'2'})).toBeTruthy();
 expect(validateIviBedDraft(blank,{kind:'total',next:'12',initialAvailable:'10',initialIcu:'2'})).toBeNull();
});
test('uncertain responses never retry or report success, even on mismatched readback',async()=>{
 changeBedCategory.mockResolvedValueOnce({confirmed:true,latest:snapshot});
 await expect(submit()).rejects.toMatchObject({outcome:'uncertain'});expect(changeBedCategory).toHaveBeenCalledTimes(1);
 changeBedCategory.mockRejectedValueOnce(new Error('timeout'));
 await expect(submit()).rejects.toMatchObject({outcome:'uncertain'});expect(changeBedCategory).toHaveBeenCalledTimes(2);
});
