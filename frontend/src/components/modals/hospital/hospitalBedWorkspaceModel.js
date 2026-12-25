import { parseHospitalCount } from './hospitalModalModel';

// Mirrors the patient app's hospitalsService.buildRoomsFromHospitalSnapshot and
// the deployed project_hospital_bed_availability RPC. Only free units are
// projected; category totals/occupancy are not stored by that contract.
const RESERVED = new Set(['available','total','occupied','capacity','utilization','last_updated','updated_at','timestamp']);
const BUILTIN = ['icu','private','maternity','pediatric','isolation','standard'];
const LABELS = {standard:'Standard beds',icu:'ICU beds',private:'Private rooms',maternity:'Maternity beds',pediatric:'Pediatric beds',isolation:'Isolation beds'};
const count = value => {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null;
  if (typeof value === 'object') {
    if (Array.isArray(value)) return null;
    for (const key of ['available','count','beds','units','value']) {
      const n=count(value[key]); if(n!==null) return n;
    }
    return null;
  }
  const n=Number(value);
  return Number.isFinite(n) ? Math.max(0,Math.round(n)) : null;
};
export function normalizeBedCategory(value) {
  const key=String(value || '').trim().toLowerCase();
  if (['general','ward','shared','standard_bed'].includes(key)) return 'standard';
  if (['vip','private_room','suite'].includes(key)) return 'private';
  if (['critical','critical_care','intensive_care'].includes(key)) return 'icu';
  return key;
}
export function bedCategoryLabel(key) {
  if(Object.prototype.hasOwnProperty.call(LABELS,key)) return LABELS[key];
  return String(key).replace(/[_-]+/g,' ').replace(/^./,c=>c.toUpperCase()) || 'Bed';
}
export function projectBedCategories(availability, icuCount, rawSnapshot) {
  const snapshot=rawSnapshot && typeof rawSnapshot==='object' && !Array.isArray(rawSnapshot)?rawSnapshot:{};
  const totalFree=availability.available ?? count(snapshot.available);
  const reportedIcu=parseHospitalCount(icuCount);
  const explicit={icu:count(snapshot.icu),private:count(snapshot.private??snapshot.vip),maternity:count(snapshot.maternity),pediatric:count(snapshot.pediatric??snapshot.peds),isolation:count(snapshot.isolation),standard:count(snapshot.standard??snapshot.general??snapshot.ward)};
  const known=new Set(['standard','icu']);
  for(const id of BUILTIN) if(explicit[id]!==null) known.add(id);
  const configured=Object.entries(snapshot).filter(([key,entry])=>!RESERVED.has(normalizeBedCategory(key))&&count(entry)!==null);
  for(const [key] of configured) { const id=key==='peds'?'pediatric':normalizeBedCategory(key); if(id) known.add(id); }
  const projected=new Map();
  const valid=totalFree!==null&&!availability.inconsistent&&!(explicit.icu===null&&reportedIcu!==null&&reportedIcu>totalFree);
  if(valid){
    let remaining=totalFree;
    const take=(category,n)=>{const used=Math.min(remaining,n??0);if(used>0)projected.set(category,used);remaining-=used;};
    for(const key of BUILTIN) take(key,explicit[key]??(key==='icu'?reportedIcu:key==='standard'?remaining:0));
    // Supabase JSONB key order matches the patient payload; numeric keys are
    // visited first by JS Object.entries. Do not alphabetically reorder buckets.
    for(const [raw,entry] of Object.entries(snapshot)){
      const key=normalizeBedCategory(raw);if(!key||projected.has(key)||RESERVED.has(key)||remaining<=0)continue;
      take(key,count(entry));
    }
    if(projected.size===0&&totalFree>0)projected.set('standard',totalFree);
    for(const key of projected.keys()) known.add(key);
  }
  const rows=[{id:'all',name:'All beds',total:availability.total,available:totalFree,unavailable:availability.inconsistent?null:availability.unavailable}];
  for(const id of known){
    // Keep unknown legacy ICU distinct from an explicitly configured zero.
    const unknown= !valid || (id==='icu'&&reportedIcu===null&&explicit.icu===null&&!projected.has(id)) || (id==='standard'&&reportedIcu===null&&explicit.icu===null&&explicit.standard===null);
    rows.push({id,name:bedCategoryLabel(id),total:null,available:unknown?null:projected.get(id)??0,unavailable:null});
  }
  return rows;
}

export function describeBedCategory(category) {
  if (category.total === null && category.available === null) return 'Not reported';
  return [category.total !== null ? `${category.total} total` : null,
    category.available !== null ? `${category.available} available` : 'Availability not reported'].filter(Boolean).join(' · ');
}

// The explicit patient-selected bed_type outranks legacy specialty. Unclassified
// historical requests remain visible in All beds, never guessed into a category.
export function reservationBedCategory(row){
  const raw=normalizeBedCategory(row?.bed_type);
  const category=raw==='peds'?'pediatric':raw;
  return category || (/ICU/i.test(row?.specialty || '')?'icu':null);
}
