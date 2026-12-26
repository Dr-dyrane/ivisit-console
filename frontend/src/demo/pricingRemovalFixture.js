const denied=()=>{throw new Error('Rate removal is unavailable or the quote changed.');};
const aliases={general:'standard',ward:'standard',shared:'standard',standard_bed:'standard',vip:'private',private_room:'private',suite:'private',critical:'icu',critical_care:'icu',intensive_care:'icu',peds:'pediatric'};
const roomType=value=>{const normalized=String(value||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'_');return aliases[normalized]||normalized;};
const ambulanceTypes=['ambulance','ambulance_advanced','ambulance_critical'];
const ordered=value=>value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,ordered(value[k])])):value;
const same=(a,b)=>JSON.stringify(ordered(a))===JSON.stringify(ordered(b));
// Quote precedence mirrors the App's bed/ambulance resolvers. Ambiguous rows fail closed.
export function resolveDemoFacilityQuote(facility,room,category,rows){
 category=room?roomType(category):String(category||'').trim().toLowerCase();
 const type=room?'room_type':'service_type',amount=room?'price_per_night':'base_price';
 const match=(row,k)=>room?roomType(row[type])===k:String(row[type]||'').trim().toLowerCase()===k;
 const value=x=>x!==null&&x!==undefined&&String(x).trim()!==''&&Number.isFinite(Number(x))&&Number(x)>=0;
 const positive=x=>value(x)&&Number(x)>0;
 const quote=(v,source,row_id=null)=>({amount:Number(v),currency:'USD',source,row_id});
 const select=(scope,k,source)=>{
   const matches=rows.filter(x=>x.hospital_id===scope&&match(x,k)&&(room?value(x[amount]):positive(x[amount])));
   if(matches.length>1)return denied();
   return matches.length?quote(matches[0][amount],source,matches[0].id):null;
 };
 if(room){
   const snapshot=facility.bed_availability?.[category];
   for(const key of ['price','base_price','price_per_night'])if(value(snapshot?.[key]))return quote(snapshot[key],'hospital_room_snapshot');
   return select(facility.id,category,'hospital_room_pricing')||select(null,category,'global_room_pricing')||(value(facility.base_price)?quote(facility.base_price,'hospital_base_price_fallback'):null);
 }
 if(!ambulanceTypes.includes(category))return null;
 return select(facility.id,category,category==='ambulance'?'hospital_service_pricing':'hospital_tier_pricing')
   ||select(null,category,category==='ambulance'?'global_service_pricing':'global_tier_pricing')
   ||select(facility.id,'ambulance','hospital_generic_ambulance_fallback')
   ||(positive(facility.base_price)?quote(facility.base_price,'hospital_base_price_fallback'):null)
   ||select(null,'ambulance','global_generic_ambulance_fallback')
   ||quote(150,'default_ambulance_fallback');
}
export function handleDemoPriceRemoval(p,actor,world){
 const facility=world.hospitals.find(h=>h.id===p.p_hospital_id&&!h.retired_at);
 if(!actor.is_active||!facility||!(actor.role==='admin'||actor.role==='org_admin'&&actor.organization_id===facility.organization_id))return denied();
 const room=p.p_family==='room';
 if(!room&&p.p_family!=='service'||typeof p.p_preview!=='boolean')return denied();
 const table=room?'room_pricing':'service_pricing',type=room?'room_type':'service_type',amount=room?'price_per_night':'base_price';
 const target=world[table].find(x=>x.id===p.p_target_id&&x.hospital_id===facility.id);
 if(!target||Number(target[amount])!==Number(p.p_expected_amount)||!target.updated_at||target.updated_at!==p.p_expected_updated_at)return denied();
 const key=room?roomType(target[type]):target[type];
 if(!key||!room&&!ambulanceTypes.includes(key))return denied();
 const categories=!room&&key==='ambulance'?ambulanceTypes:[key], fallback={};
 const matching=(row,category)=>room?roomType(row[type])===category:row[type]===category;
 if(world[table].filter(x=>x.hospital_id===facility.id&&matching(x,key)).length!==1)return denied();
 if(resolveDemoFacilityQuote(facility,room,key,world[table])?.row_id!==target.id)return denied();
 const remaining=world[table].filter(x=>x.id!==target.id);
 for(const category of categories){
   const next=resolveDemoFacilityQuote(facility,room,category,remaining);
   if(!next||next.amount<=0||next.row_id===target.id)return denied();
   fallback[category]=next;
 }
 // Conservative synthetic proof: only consistent fixed settlements can survive rate removal.
 const affected=(world.emergency_requests||[]).filter(x=>x.hospital_id===facility.id&&x.service_type===(room?'bed':'ambulance'));
 const payments=world.payments||[];
 const fixed=p=>p&&p.metadata?.canonical_total!=null&&/^[0-9]+(?:\.[0-9]+)?$/.test(String(p.metadata.canonical_total))&&Number(p.metadata.canonical_total)===Number(p.amount);
 if(affected.some(x=>(!['completed','cancelled'].includes(x.status)||x.card_bed_hold_intent_id)&&!payments.some(p=>p.id===x.payment_id&&p.amount===x.total_cost&&fixed(p))))return denied();
 if(payments.some(p=>p.metadata?.pricing_row_id===target.id&&!fixed(p)))return denied();
 if(!p.p_preview){
  if(!same(fallback,p.p_expected_fallback))return denied();
  world[table]=remaining;
 }
 return {success:true,preview:p.p_preview,hospital_id:facility.id,target_id:target.id,fallback};
}
