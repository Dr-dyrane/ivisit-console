import { supabase, demoPreviewEnabled } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
import { queryClient } from '../../lib/queryClient';
import { saveRoomPricing, saveServicePricing } from './commands';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const families = {
  service: {table:'service_pricing',type:'service_type',name:'service_name',amount:'base_price',save:saveServicePricing},
  room: {table:'room_pricing',type:'room_type',name:'room_name',amount:'price_per_night',save:saveRoomPricing},
};
const fail = code => Object.assign(new Error('Facility pricing could not be verified.'),{code});
const actor = async () => {
  const user=await getCurrentUser({force:true,quiet:true});
  if(!['admin','org_admin'].includes(user?.role)||(user.role==='org_admin'&&!user.organization_id))throw fail('facility_denied');
  return user;
};
const verifyFacility=async hospitalId=>{
  if(!UUID.test(hospitalId||''))throw fail('facility_required');
  const user=await actor();
  let query=supabase.from('hospitals').select('id,organization_id,name,bed_availability,available_beds,icu_beds_available,total_beds,base_price').eq('id',hospitalId);
  if(user.role==='org_admin')query=query.eq('organization_id',user.organization_id);
  const {data,error}=await query.single();
  if(error||!data?.organization_id||data.id!==hospitalId||(user.role==='org_admin'&&data.organization_id!==user.organization_id))throw fail('facility_denied');
  return data;
};
const facilityPageSize = 8;
export const listPricingFacilities = async ({search = '', page = 0} = {}) => {
  if (!Number.isSafeInteger(page) || page < 0 || page > 100000) throw fail('invalid_facility_page');
  const user = await actor();
  // Only plain search text may enter PostgREST's filter expression.
  const term = String(search).slice(0,100).replace(/[^\p{L}\p{M}\p{N}\s'&-]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (String(search).trim() && !term) return {rows:[],hasMore:false};
  let query = supabase.from('hospitals').select('id,name,address,display_id,organization_id').not('organization_id','is',null);
  if (user.role === 'org_admin') query = query.eq('organization_id', user.organization_id);
  if (term) query = query.or(['name','address','display_id'].map(field => field + '.ilike.%' + term + '%').join(','));
  const offset = page * facilityPageSize;
  const {data,error} = await query.order('name').order('id').range(offset, offset + facilityPageSize);
  if (error || !Array.isArray(data) || data.length > facilityPageSize + 1 || data.some(row =>
    !UUID.test(row.id) || !row.name || !row.organization_id ||
    (user.role === 'org_admin' && row.organization_id !== user.organization_id))) throw fail('incomplete_facilities');
  return {rows:data.slice(0,facilityPageSize), hasMore:data.length > facilityPageSize};
};
const validAmount=value=>(typeof value==='number'||(typeof value==='string'&&value.trim()!==''))&&Number.isFinite(Number(value))&&Number(value)>=0;
const normalizeType=value=>String(value??'').trim().toLowerCase();
const roomType=value=>{
 const type=normalizeType(value);
 if(['general','ward','shared','standard_bed'].includes(type))return 'standard';
 if(['vip','private_room','suite'].includes(type))return 'private';
 if(['critical','critical_care','intensive_care'].includes(type))return 'icu';
 return type;
};
const roomNames={standard:'Standard Bed',icu:'ICU Bed',private:'Private Room',maternity:'Maternity Bed',pediatric:'Pediatric Bed',isolation:'Isolation Bed'};
const roomName=type=>roomNames[type]||type.split(/[_-]+/).map(word=>word[0].toUpperCase()+word.slice(1)).join(' ')+' Bed';
const reservedBedKeys=new Set(['available','total','occupied','capacity','utilization','last_updated','updated_at','timestamp','peds']);
const isCount=value=>value&&typeof value==='object'&&!Array.isArray(value)
 ?['available','count','beds','units','value'].some(key=>isCount(value[key]))
 :(typeof value==='number'||typeof value==='string'&&/^\d+(?:\.0+)?$/.test(value.trim()))&&Number.isInteger(Number(value))&&Number(value)>=0;
const snapshotPrice=(facility,type)=>{
 const row=facility.bed_availability?.[type];
 if(!row||typeof row!=='object'||Array.isArray(row))return null;
 for(const key of ['price','base_price','price_per_night'])if(validAmount(row[key]))return Number(row[key]);
 return null;
};
const ambulanceTypes=[
 {type:'ambulance',name:'Basic Ambulance',aliases:['ambulance_basic','basic','bls','standard','basic_life_support','emergency','emergency_transport']},
 {type:'ambulance_advanced',name:'Advanced Ambulance',aliases:['advanced','als','cardiac','advanced_life_support']},
 {type:'ambulance_critical',name:'Critical Care Ambulance',aliases:['critical','cct','icu','intensive','critical_care','critical_care_transport']},
];
const isAmbulance=type=>ambulanceTypes.some(row=>row.type===normalizeType(type));
const positive=value=>validAmount(value)&&Number(value)>0;
const quoteRule=(row,source)=>positive(row?.base_price)?{quoteAmount:Number(row.base_price),quoteSource:source,quoteRowId:row.id,quoteUpdatedAt:row.updated_at??null}:null;
// Preserved V260 provider quote precedence: exact class and scope before
// the basic ambulance and facility base fallback, with the app default last.
const ambulanceQuote=(facility,rows,type)=>{
 const typed=rows.filter(row=>normalizeType(row.type)===normalizeType(type)),basic=rows.filter(row=>normalizeType(row.type)==='ambulance');
 return quoteRule(typed.find(row=>row.facilityRule)?.facilityRule,'hospital')
   ||quoteRule(typed.find(row=>row.platformRule)?.platformRule,'default')
   ||quoteRule(basic.find(row=>row.facilityRule)?.facilityRule,'hospital')
   ||(positive(facility.base_price)?{quoteAmount:Number(facility.base_price),quoteSource:'hospital',quoteRowId:null,quoteUpdatedAt:null}:null)
   ||quoteRule(basic.find(row=>row.platformRule)?.platformRule,'default')
   ||{quoteAmount:150,quoteSource:'default',quoteRowId:null,quoteUpdatedAt:null};
};
const unconfigured=(facility,family,type,name)=>({family,type,name,amount:null,source:'unconfigured',id:null,updatedAt:null,description:null,hospitalId:facility.id});
const configurableRooms=(facility,rows)=>{
 const categories=new Map();
 if(facility.bed_availability&&typeof facility.bed_availability==='object'&&!Array.isArray(facility.bed_availability)){
  for(const [key,value] of Object.entries(facility.bed_availability)){
   const type=roomType(key);
   if(/^[a-z][a-z0-9]*(?:[_-][a-z0-9]+)*$/.test(type)&&!reservedBedKeys.has(type)&&isCount(value))categories.set(type,(categories.get(type)||0)+1);
  }
 }
 if(!categories.size&&Number(facility.available_beds)>Number(facility.icu_beds_available))categories.set('standard',1);
 if(Number(facility.icu_beds_available)>0&&!categories.has('icu'))categories.set('icu',1);
 return [...categories].filter(([type,count])=>count===1&&!rows.some(row=>roomType(row.type)===type)).map(([type])=>({
  ...unconfigured(facility,'room',type,roomName(type)),snapshotAmount:snapshotPrice(facility,type),fallbackAmount:validAmount(facility.base_price)?Number(facility.base_price):null
 }));
};
const configurableServices=(facility,rows)=>{
 const types=new Set(rows.map(row=>normalizeType(row.type)));
 return ambulanceTypes.filter(row=>!types.has(row.type)&&!row.aliases.some(alias=>types.has(alias))).map(row=>({...unconfigured(facility,'service',row.type,row.name),...ambulanceQuote(facility,rows,row.type)}));
};
const withServiceQuotes=(facility,rows)=>rows.map(row=>isAmbulance(row.type)?{...row,...ambulanceQuote(facility,rows,row.type)}:row);
const withRoomSnapshots=(facility,rows)=>rows.map(row=>({...row,snapshotAmount:snapshotPrice(facility,row.type)}));
const readFamily=async(hospitalId,family)=>{
 const config=families[family];
 const {data,count,error}=await supabase.from(config.table).select('id,hospital_id,'+[config.type,config.name,config.amount,'description','updated_at'].join(','),{count:'exact'}).or(`hospital_id.is.null,hospital_id.eq.${hospitalId}`).limit(500);
 if(error||!Array.isArray(data)||count!==data.length)throw fail('incomplete_prices');
 const groups=new Map(), serviceKeys=new Set();
 for(const row of data){
  if(!row.id||!row[config.type]||!row[config.name]||(row.hospital_id!==null&&row.hospital_id!==hospitalId)||!validAmount(row[config.amount]))throw fail('invalid_price');
  if(family==='service'&&isAmbulance(row[config.type])){
   const key=String(row.hospital_id)+':'+normalizeType(row[config.type]);
   if(serviceKeys.has(key))throw fail('ambiguous_price');
   serviceKeys.add(key);
  }
  const type=family==='room'?roomType(row[config.type]):row[config.type],group=groups.get(type)||{},slot=row.hospital_id?'facility':'fallback';
  if(group[slot])throw fail('ambiguous_price');
  group[slot]=row;groups.set(type,group);
 }
 return [...groups].map(([type,group])=>{
  const row=group.facility||group.fallback;
  return {family,type,name:row[config.name],amount:Number(row[config.amount]),description:row.description??null,source:group.facility?'facility':'fallback',id:row.id,updatedAt:row.updated_at??null,hospitalId,
   ...(family==='service'&&isAmbulance(type)?{facilityRule:group.facility??null,platformRule:group.fallback??null}:{})};
 }).sort((a,b)=>a.name.localeCompare(b.name));
};
export const loadFacilityPricing=async hospitalId=>{
 const facility=await verifyFacility(hospitalId);
 const [services,rooms]=await Promise.all([readFamily(hospitalId,'service'),readFamily(hospitalId,'room')]);
 return {facility,rows:[...withServiceQuotes(facility,services),...withRoomSnapshots(facility,rooms)],configurable:[...configurableServices(facility,services),...configurableRooms(facility,rooms)]};
};
export const parseFacilityPriceInput=value=>{
 const string=String(value??'').trim();
 return /^\d{1,9}(\.\d{1,2})?$/.test(string)?Number(string):null;
};
export const changeFacilityPrice=async({hospitalId,selected,amount})=>{
 const parsed=parseFacilityPriceInput(amount),config=families[selected?.family];
 if(parsed===null||!config||selected.hospitalId!==hospitalId||(selected.family==='service'&&isAmbulance(selected.type)&&parsed===0&&selected.source!=='unconfigured'))throw fail('invalid_change');
 const facility=await verifyFacility(hospitalId);
 const raw=await readFamily(hospitalId,selected.family);
 const rows=selected.family==='service'?withServiceQuotes(facility,raw):withRoomSnapshots(facility,raw);
 const current=selected.source==='unconfigured'
  ?parsed>0?(selected.family==='service'?configurableServices(facility,rows):configurableRooms(facility,rows)).find(row=>row.type===selected.type):null
  :rows.find(row=>row.type===selected.type);
 const keys=['source','id','updatedAt','amount','name','description','snapshotAmount','fallbackAmount','quoteAmount','quoteSource','quoteRowId','quoteUpdatedAt'];
 if(!current||keys.some(key=>current[key]!==selected[key]))throw fail('price_changed');
 const result=await config.save({id:current.source==='facility'?current.id:null,hospital_id:hospitalId,[config.type]:current.type,[config.name]:current.name,[config.amount]:parsed,description:current.description});
 if(result?.success!==true)throw fail('save_unconfirmed');
 const verified=await loadFacilityPricing(hospitalId);
 const saved=verified.rows.find(row=>row.family===selected.family&&row.type===selected.type);
 if(saved?.source!=='facility'||saved.amount!==parsed||(saved.snapshotAmount!=null&&saved.snapshotAmount!==parsed)||(saved.quoteAmount!=null&&saved.quoteAmount!==parsed))throw fail('save_unconfirmed');
 void queryClient.invalidateQueries({queryKey:['pricing','navigation-count']});
 return verified;
};


export const pricingRetirementEnabled = demoPreviewEnabled || process.env.REACT_APP_PRICING_RETIREMENT_ENABLED === 'true';
export const canRemoveFacilityPrice = price => Boolean(pricingRetirementEnabled && UUID.test(price?.hospital_id || price?.hospitalId || '') &&
 UUID.test(price?.id || '') && ((price.family || price._pricingType)==='room' ||
 ((price.family || price._pricingType)==='service' && isAmbulance(price.type || price.service_type))));
const fallbackValid = fallback => fallback && typeof fallback==='object' && !Array.isArray(fallback) &&
 Object.keys(fallback).length>0 && Object.values(fallback).every(q=>q && positive(q.amount) &&
   typeof q.currency==='string' && /^[A-Z]{3}$/.test(q.currency) && typeof q.source==='string' &&
   q.source.length>0 && (q.row_id===null || UUID.test(q.row_id||'')));
const ordered = value => value && typeof value==='object' && !Array.isArray(value)
 ?Object.fromEntries(Object.keys(value).sort().map(key=>[key,ordered(value[key])])):value;
const retireFacilityRate = async ({hospitalId,selected,fallback,preview}) => {
 if(!pricingRetirementEnabled || !canRemoveFacilityPrice(selected) || selected.source!=='facility' ||
 selected.hospitalId!==hospitalId || !validAmount(selected.amount) || !selected.updatedAt ||
 !Number.isFinite(Date.parse(selected.updatedAt)) || (!preview&&!fallbackValid(fallback)))throw fail('invalid_removal');
 await verifyFacility(hospitalId);
 const {data,error}=await supabase.rpc('retire_facility_pricing_override',{
  p_hospital_id:hospitalId,p_family:selected.family,p_target_id:selected.id,p_expected_amount:selected.amount,
  p_expected_updated_at:selected.updatedAt,p_preview:preview,p_expected_fallback:preview?null:fallback
 });
 if(error)throw Object.assign(fail('removal_failed'),{reason:error.message});
 if(data?.success!==true || data.preview!==preview || data.hospital_id!==hospitalId || data.target_id!==selected.id ||
 !fallbackValid(data.fallback) || (!preview&&JSON.stringify(ordered(data.fallback))!==JSON.stringify(ordered(fallback))))throw fail('removal_unconfirmed');
 if(!preview)void queryClient.invalidateQueries({queryKey:['pricing','navigation-count']});
 return data.fallback;
};
export const previewFacilityPriceRemoval = args=>retireFacilityRate({...args,preview:true});
export const confirmFacilityPriceRemoval = args=>retireFacilityRate({...args,preview:false});
