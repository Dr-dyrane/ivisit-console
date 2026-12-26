const denied=()=>{throw new Error('Rate removal is unavailable or the quote changed.');};
const aliases={general:'standard',ward:'standard',shared:'standard',standard_bed:'standard',vip:'private',private_room:'private',suite:'private',critical:'icu',critical_care:'icu',intensive_care:'icu',peds:'pediatric'};
const roomType=value=>{const normalized=String(value||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'_');return aliases[normalized]||normalized;};
const ambulanceTypes=['ambulance','ambulance_advanced','ambulance_critical'];
const ordered=value=>value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,ordered(value[k])])):value;
const same=(a,b)=>JSON.stringify(ordered(a))===JSON.stringify(ordered(b));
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
 // In Demo only the explicit canonical, positive pricing rows are proved; never fabricate a fallback.
 const remaining=world[table].filter(x=>x.id!==target.id);
 for(const category of categories){
  const tiers=[remaining.filter(x=>x.hospital_id===facility.id&&matching(x,category)),remaining.filter(x=>x.hospital_id===null&&matching(x,category))];
  if(!room&&category!=='ambulance')tiers.splice(1,0,remaining.filter(x=>x.hospital_id===facility.id&&x[type]==='ambulance'));
  if(!room&&category!=='ambulance')tiers.push(remaining.filter(x=>x.hospital_id===null&&x[type]==='ambulance'));
  const tier=tiers.find(x=>x.length);
  if(!tier||tier.length!==1||!Number.isFinite(Number(tier[0][amount]))||Number(tier[0][amount])<=0)return denied();
  const row=tier[0];
  fallback[category]={amount:Number(row[amount]),currency:row.currency||'USD',source:row.hospital_id?'facility':'platform',row_id:row.id};
 }
 // Conservative synthetic proof: history quoting this row and unsettled affected requests block removal.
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
