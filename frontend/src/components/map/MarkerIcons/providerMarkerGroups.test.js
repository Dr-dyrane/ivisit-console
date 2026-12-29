import {visibleProviderMarkers,groupProviderMarkers,groupIncludesSelection,providerMarkerRelevant} from './providerMarkerGroups';
const request={id:'request',lat:6.5,lng:3.4},ambulance={id:'unit',lat:6.5,lng:3.4},hospital={id:'facility',lat:6.505,lng:3.405};
const markers=visibleProviderMarkers({requests:[request,{id:'bad',lat:null,lng:3}],ambulances:[ambulance],hospitals:[hospital],showLayers:{emergencies:true,ambulances:true,hospitals:true}});
test('overlap clusters preserve original points, separate with zoom and never lose records',()=>{
 const wide=groupProviderMarkers(markers,10),near=groupProviderMarkers(markers,17);
 expect(wide).toHaveLength(1);expect(wide[0].members).toHaveLength(3);
 expect(near).toHaveLength(2);expect(near.flatMap(group=>group.members).map(m=>m.id).sort()).toEqual(markers.map(m=>m.id).sort());
 const pair=near.find(group=>group.members.length===2);
 expect(pair.lat).toBe(6.5);expect(pair.lng).toBe(3.4);
 expect(groupIncludesSelection(pair,{type:'emergency',data:request})).toBe(true);
});
test('scope and layer visibility are preserved and selected connected markers remain prominent',()=>{
 expect(visibleProviderMarkers({requests:[request],hospitals:[hospital],showLayers:{hospitals:true}}).map(m=>m.id)).toEqual(['hospital:facility']);
 const selection={type:'emergency',data:request};
 expect(providerMarkerRelevant('ambulance',ambulance,selection,[{positions:[[6.5,3.4],[6.51,3.41]]}])).toBe(true);
 expect(providerMarkerRelevant('hospital',hospital,selection,[])).toBe(false);
 expect(providerMarkerRelevant('hospital',hospital,null,[])).toBe(true);
});
test('a marker excluded from a screen-space collision stays independently selectable',()=>{
 const separateUnit=(a,b)=>a.type!=='ambulance'&&b.type!=='ambulance';
 const groups=groupProviderMarkers(markers,10,44,separateUnit);
 expect(groups.map(group=>group.members.map(m=>m.id))).toEqual([
  ['ambulance:unit'],['emergency:request','hospital:facility'],
 ]);
});
