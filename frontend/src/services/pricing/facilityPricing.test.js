import { supabase } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
import { changeFacilityPrice, loadFacilityPricing, listPricingFacilities, parseFacilityPriceInput } from './facilityPricing';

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
      not:jest.fn((...args)=>{record.not=args;return chain;}),
      order:jest.fn(key=>{record.order=[...(record.order||[]),key];return chain;}),
      range:jest.fn(async (start,end) => {
        record.range=[start,end];
        return {data:tables[table].filter(row=>row.organization_id && record.filters.every(([key,val])=>row[key]===val)).slice(start,end+1),error:null};
      }),
      limit: jest.fn(async () => {const data=tables[table].filter(row=>record.filters.every(([key,val])=>row[key]===val));return {data,count:data.length,error:null};}),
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
  test('facility picker lists only authorized organization and denies provider role',async()=>{
    tables.hospitals.push({id:otherId,organization_id:'other-org',name:'Other'});
    expect(await listPricingFacilities()).toEqual({rows:[expect.objectContaining({id:hospitalId})],hasMore:false});
    expect(queries[0].filters).toEqual([['organization_id',org]]);
    getCurrentUser.mockResolvedValue({role:'provider',organization_id:org});
    await expect(listPricingFacilities()).rejects.toMatchObject({code:'facility_denied'});
  });
  test('bounds platform results and searches beyond the first page without changing permissions', async () => {
    getCurrentUser.mockResolvedValue({role:'admin'});
    tables.hospitals = Array.from({length:12}, (_,index)=>({
      id:'00000000-1111-4000-8000-'+String(index+1).padStart(12,'0'),
      organization_id:org,name:'Northside',address:'City '+index
    }));
    const first=await listPricingFacilities();
    const next=await listPricingFacilities({search:'Northside',page:1});
    expect(first).toMatchObject({hasMore:true});
    expect(first.rows).toHaveLength(8);
    expect(next).toMatchObject({hasMore:false});
    expect(next.rows[0].address).toBe('City 8');
    expect(queries[1]).toMatchObject({range:[8,16],order:['name','id'],not:['organization_id','is',null],
      or:'name.ilike.%Northside%,address.ilike.%Northside%,display_id.ilike.%Northside%'});
    expect(supabase.rpc).not.toHaveBeenCalled();
  });
  test('keeps scope filtering when searching and rejects empty punctuation searches', async () => {
    await listPricingFacilities({search:'New,(Town)'});
    expect(queries[0]).toMatchObject({filters:[['organization_id',org]],or:'name.ilike.%New Town%,address.ilike.%New Town%,display_id.ilike.%New Town%'});
    expect(await listPricingFacilities({search:'%_,'})).toEqual({rows:[],hasMore:false});
    expect(queries).toHaveLength(1);
  });
  test('known bed categories and ambulance types preserve configurable rates with quote precedence',async()=>{
    tables.hospitals[0].bed_availability={pediatric:{available:1},icu:{available:1,price:200}};
    tables.hospitals[0].base_price=125;
    tables.room_pricing=[{id:'icu',hospital_id:null,room_type:'critical_care',room_name:'ICU',price_per_night:220}];
    const result=await loadFacilityPricing(hospitalId);
    expect(result.rows.find(row=>row.family==='room')).toMatchObject({type:'icu',snapshotAmount:200,amount:220});
    expect(result.configurable).toEqual(expect.arrayContaining([
      expect.objectContaining({family:'room',type:'pediatric',source:'unconfigured',amount:null}),
      expect.objectContaining({family:'service',type:'ambulance_critical',quoteAmount:125,quoteSource:'hospital'}),
    ]));
    const ambulance=result.configurable.find(row=>row.type==='ambulance_critical');
    await expect(changeFacilityPrice({hospitalId,selected:ambulance,amount:'0'})).rejects.toMatchObject({code:'price_changed'});
    expect(supabase.rpc).not.toHaveBeenCalled();
  });
  test('RPC response alone does not prove success', async () => {
    const {rows}=await loadFacilityPricing(hospitalId);
    supabase.rpc.mockResolvedValue({data:{success:true},error:null});
    await expect(changeFacilityPrice({hospitalId,selected:rows[0],amount:'20'})).rejects.toMatchObject({code:'save_unconfirmed'});
  });
});
