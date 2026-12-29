// Provider-only visual projection; group only the already authorized visible records.
// A cluster is anchored to a real member (never an invented GPS point).
const valid = item => item?.id != null && item?.lat != null && item?.lng != null &&
  item.lat !== '' && item.lng !== '' && Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lng)) &&
  Math.abs(Number(item.lat)) <= 90 && Math.abs(Number(item.lng)) <= 180;
export const visibleProviderMarkers = ({requests=[],ambulances=[],hospitals=[],showLayers={}}) =>
  [['emergency',requests,showLayers.emergencies],['ambulance',ambulances,showLayers.ambulances],['hospital',hospitals,showLayers.hospitals]]
    .flatMap(([type,records,show])=>show?(records||[]).filter(valid).map(data=>({type,data,id:`${type}:${data.id}`,lat:Number(data.lat),lng:Number(data.lng)})):[]);

const worldPoint = (point,zoom) => {
  const world=256*2**zoom, lat=Math.max(-85.05112878,Math.min(85.05112878,point.lat))*Math.PI/180;
  return {x:(point.lng+180)/360*world,y:(1-Math.asinh(Math.tan(lat))/Math.PI)/2*world,world};
};
export function groupProviderMarkers(markers,zoom=12,threshold=44,canPair=()=>true) {
  const groups=[],points=new Map();
  const ordered=[...markers].sort((a,b)=>a.id.localeCompare(b.id));
  for(const marker of ordered)points.set(marker.id,worldPoint(marker,zoom));
  for(const marker of ordered){
    const point=points.get(marker.id);
    const collisions=groups.filter(group=>group.members.some(other=>{
      const p=points.get(other.id),dx=Math.abs(point.x-p.x);
      if([marker,other].some(p=>p.type==='ambulance'&&p.data.liveDispatchVehicle))return false;
      return canPair(marker,other)&&Math.min(dx,point.world-dx)<threshold&&Math.abs(point.y-p.y)<threshold;
    }));
    if(!collisions.length){groups.push({members:[marker]});continue;}
    const [first,...rest]=collisions;
    first.members.push(marker);
    for(const group of rest){first.members.push(...group.members);groups.splice(groups.indexOf(group),1);}
  }
  return groups.map(({members})=>{
    const ordered=members.sort((a,b)=>a.id.localeCompare(b.id)),anchor=ordered[0];
    return {id:ordered.map(member=>member.id).join('|'),lat:anchor.lat,lng:anchor.lng,members:ordered};
  });
}
export const markerGroupHtml=(count,subdued=false)=>`<span class="provider-map-marker provider-marker-group${subdued?" provider-marker-receded":""}"><span class="provider-marker-ball"><span class="provider-marker-group-number">${Number(count)}</span></span></span>`;
export const groupIncludesSelection=(group,selection)=>group.members.some(marker=>marker.type===selection?.type&&marker.data.id===selection?.data?.id);

export function providerMarkerRelevant(type,data,selection,routes=[]){
  if(!selection)return true;
  if(type===selection.type&&data?.id===selection.data?.id)return true;
  // Keep actual connected endpoints visible. An unrelated unit remains selectable.
  if(!valid(data))return false;
  return routes.some(route=>route.positions?.some(point=>Math.hypot(Number(data.lat)-point[0],Number(data.lng)-point[1])<0.0001));
}
