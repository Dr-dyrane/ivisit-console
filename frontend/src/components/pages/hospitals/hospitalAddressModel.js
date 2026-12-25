const clean=value=>typeof value==='string'?value.trim():'';
const norm=value=>clean(value).toLocaleLowerCase().replace(/\s+/g,' ');
const unique=values=>[...new Map(values.map(clean).filter(Boolean).map(v=>[norm(v),v])).values()];
export function countryLabel(value){
  const code=clean(value);
  if(/^[A-Z]{2}$/i.test(code))try{return new Intl.DisplayNames(['en'],{type:'region'}).of(code.toUpperCase())||code;}catch{}
  return code;
}
export function hospitalAddressDraft(hospital={}){
  const city=clean(hospital.city),region=clean(hospital.state||hospital.region),postal=clean(hospital.postal_code||hospital.zip_code);
  const country=countryLabel(hospital.country),known=new Set([city,region,postal,country,hospital.country].map(norm).filter(Boolean));
  // Only remove exact known locality components. Preserve unfamiliar address text.
  const parts=clean(hospital.address).split(',').map(clean).filter(Boolean);
  while(parts.length>1&&known.has(norm(parts[parts.length-1])))parts.pop();
  return {street:parts.join(', '),unit:'',city,region,postal,country};
}
export function composeHospitalAddress(draft={}){
  return unique([draft.street,draft.unit,draft.city,draft.region,draft.postal,draft.country]).join(', ');
}
export function loadedHospitalSuggestions(hospitals,query){
  const value=norm(query);
  if(value.length<2)return [];
  const words=value.split(' ');
  return (hospitals||[]).filter(h=>{
    const haystack=norm([h.name,h.address,h.city].filter(Boolean).join(' '));
    return h.id&&clean(h.name)&&clean(h.address)&&words.every(word=>haystack.includes(word));
  }).sort((a,b)=>Number(norm(b.name).startsWith(value))-Number(norm(a.name).startsWith(value))).slice(0,5);
}
export function preserveAddressUnit(address,unit){
  const u=clean(unit);return u&&!norm(address).split(',').some(part=>norm(part)===norm(u))?unique([address,u]).join(', '):address;
}
