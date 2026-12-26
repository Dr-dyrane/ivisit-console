import { TYPE_OPTIONS, crewToArray, crewToText } from '../../modals/ambulance/ambulanceModalModel';
const idleMetadataUnit=record=>Boolean(record&&!record.current_call&&['available','offline','maintenance'].includes(String(record.status||'').toLowerCase()));

// UI-authorized metadata only. Operational status, telemetry, current_call,
// responder ownership, and facility transfer are deliberately separate.
export const FLEET_METADATA_FIELDS=[
  {key:'license_plate',label:'Registration',title:'Edit registration',prompt:'Enter corrected registration.',required:true},
  {key:'call_sign',label:'Unit label',title:'Edit unit label',prompt:'Give this unit a unique label.',required:true,idle:true},
  {key:'vehicle_number',label:'Vehicle number',title:'Edit vehicle number',prompt:'Enter the vehicle number.',idle:true},
  {key:'type',label:'Care level',title:'Edit care level',prompt:'Choose the documented vehicle capability.',select:true,required:true,idle:true},
  {key:'crew',label:'Crew notes',title:'Edit crew notes',prompt:'Enter existing recorded crew notes, separated by commas.',idle:true,notes:true},
];
export const metadataField=key=>FLEET_METADATA_FIELDS.find(field=>field.key===key);
export const metadataDraft=(record,key)=>key==='crew'?crewToText(record?.crew):String(record?.[key]??'').trim();
const plainCrew=value=>value===null||value===undefined||typeof value==='string'||
  (Array.isArray(value)&&value.every(member=>typeof member==='string'))||
  (typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===0);
export const canEditMetadata=(record,key)=>{
  const field=metadataField(key);
  return Boolean(record&&!record.retired_at&&field&&(!field.idle||idleMetadataUnit(record))&&(!field.notes||plainCrew(record.crew)));
};
export const parseMetadataDraft=(key,value)=>{
  const field=metadataField(key);
  if(!field)return {valid:false};
  const text=String(value??'').trim();
  if(field.required&&!text)return {valid:false};
  if(field.select&&!TYPE_OPTIONS.some(type=>type.value===text))return {valid:false};
  return {valid:true,value:field.notes?crewToArray(text):text};
};
export const metadataValueMatches=(record,key,value)=>{
  if(!record)return false;
  if(key==='crew')return Array.isArray(record.crew)&&Array.isArray(value)&&JSON.stringify(record.crew)===JSON.stringify(value);
  return metadataDraft(record,key)===String(value??'').trim();
};
export const metadataDisplay=(record,key)=>{
  const value=metadataDraft(record,key);
  if(key==='type')return TYPE_OPTIONS.find(option=>option.value===value)?.label||'Not reported';
  if(key==='crew')return value?'Notes recorded':'No notes recorded';
  return value||'Not reported';
};
export const metadataProposedDisplay=(key,value)=>key==='crew'?(Array.isArray(value)&&value.length?value.join(', '):'Clear notes'):key==='type'?(TYPE_OPTIONS.find(option=>option.value===value)?.label||'Not reported'):String(value??'').trim()||'Clear value';
export const duplicateMetadata=(rows,id,stationId,key,value)=>{
  if(!['license_plate','call_sign'].includes(key))return false;
  const normalize=v=>String(v??'').trim().toLowerCase();
  return Boolean(normalize(value)&&rows.some(row=>row.id!==id&&(row.hospital_id||null)===(stationId||null)&&normalize(row[key])===normalize(value)));
};
export const exactMetadataPayload=input=>{
  const {id,...rest}=input||{};
  const keys=Object.keys(rest);
  if(!id||keys.length!==1||!metadataField(keys[0]))throw Error('Invalid fleet metadata patch');
  return {id,payload:rest};
};
