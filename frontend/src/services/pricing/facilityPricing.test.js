import { supabase } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
import { changeFacilityPrice, loadFacilityPricing, parseFacilityPriceInput } from './facilityPricing';

jest.mock('../../lib/supabase', () => ({supabase: {from: jest.fn(), rpc: jest.fn()}}));
jest.mock('../authService', () => ({getCurrentUser: jest.fn()}));

const hospitalId = '00000000-1111-4000-8000-000000000001';
const otherId = '00000000-1111-4000-8000-000000000002';
const org = 'org-a';
const platform = {id:'global', hospital_id:null, service_type:'consultation', service_name:'Consultation', base_price:10, description:null, updated_at:null};
let tables;
let queries;
const setup = () => {
  tables = {hospitals: [{id:hospitalId, organization_id:org, name:'Northside Hospital'}], service_pricing:[platform], room_pricing:[]};
  queries=[];
  supabase.from.mockImplementation(table => {
    const record={table, filters:[]}; queries.push(record);
    const chain={
      select: jest.fn(() => chain),
      eq: jest.fn((key,value) => {record.filters.push([key,value]); return chain;}),
      or: jest.fn(value => {record.or=value; return chain;}),
      limit: jest.fn(async () => ({data:tables[table], count:tables[table].length, error:null})),
      single: jest.fn(async () => ({data:tables[table].find(row => record.filters.every(([key,val]) => row[key]===val)),error:null})),
    };
    return chain;
  });
  supabase.rpc.mockImplementation(async (name,{payload}) => {
    tables.service_pricing = [platform,{...platform,...payload,id:'facility-rate',updated_at:'2026-12-24'}];
    return {data:{success:true},error:null};
  });
  getCurrentUser.mockResolvedValue({role:'org_admin',organization_id:org});
};

describe('facility pricing', () => {
  beforeEach(() => {jest.clearAllMocks();setup();});
  test('invalid, unselected, and negative prices cannot be saved', () => {
    ['', '-1', '1e3', '1.111', 'Infinity', '1000000000'].forEach(value => expect(parseFacilityPriceInput(value)).toBeNull());
    expect(parseFacilityPriceInput('0')).toBe(0);
    expect(parseFacilityPriceInput('12.50')).toBe(12.5);
  });
  test('checks exact facility ownership and selects only facility or fallback rates', async () => {
    const result=await loadFacilityPricing(hospitalId);
    expect(result.rows).toEqual([expect.objectContaining({source:'fallback',amount:10,hospitalId})]);
    expect(queries[0].filters).toEqual([['id',hospitalId],['organization_id',org]]);
    expect(queries[1].or).toBe('hospital_id.is.null,hospital_id.eq.'+hospitalId);
    expect(supabase.rpc).not.toHaveBeenCalled();
  });
  test('sets a hospital override with a specific ID using existing RPC and verifies resulting price', async () => {
    const {rows}=await loadFacilityPricing(hospitalId);
    const next=await changeFacilityPrice({hospitalId,selected:rows[0],amount:'15.50'});
    expect(supabase.rpc).toHaveBeenCalledWith('upsert_service_pricing',{payload:{
      id:null, hospital_id:hospitalId, service_type:'consultation',service_name:'Consultation',base_price:15.5,description:null,
    }});
    expect(next.rows[0]).toMatchObject({amount:15.5,source:'facility',hospitalId});
  });
  test('rejects rate edits from an unrelated facility, actor, or stale snapshot', async () => {
    const {rows}=await loadFacilityPricing(hospitalId);
    await expect(changeFacilityPrice({hospitalId:otherId,selected:rows[0],amount:'20'})).rejects.toMatchObject({code:'invalid_change'});
    tables.service_pricing=[{...platform,base_price:12}];
    await expect(changeFacilityPrice({hospitalId,selected:rows[0],amount:'20'})).rejects.toMatchObject({code:'price_changed'});
    getCurrentUser.mockResolvedValue({role:'org_admin',organization_id:'other-org'});
    await expect(loadFacilityPricing(hospitalId)).rejects.toMatchObject({code:'facility_denied'});
    getCurrentUser.mockResolvedValue({role:'viewer',organization_id:org});
    await expect(loadFacilityPricing(hospitalId)).rejects.toMatchObject({code:'facility_denied'});
    expect(supabase.rpc).not.toHaveBeenCalled();
  });
  test('fails closed on duplicate fallback or out-of-scope rows', async () => {
    tables.service_pricing=[platform,{...platform,id:'other'}];
    await expect(loadFacilityPricing(hospitalId)).rejects.toMatchObject({code:'ambiguous_price'});
    tables.service_pricing=[{...platform,hospital_id:otherId}];
    await expect(loadFacilityPricing(hospitalId)).rejects.toMatchObject({code:'invalid_price'});
    expect(supabase.rpc).not.toHaveBeenCalled();
  });
  test('RPC response alone does not prove success', async () => {
    const {rows}=await loadFacilityPricing(hospitalId);
    supabase.rpc.mockResolvedValue({data:{success:true},error:null});
    await expect(changeFacilityPrice({hospitalId,selected:rows[0],amount:'20'})).rejects.toMatchObject({code:'save_unconfirmed'});
  });
});
