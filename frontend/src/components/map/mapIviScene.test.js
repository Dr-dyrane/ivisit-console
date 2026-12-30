import { getMapIviSuggestions, mapIviScene, mapIviSceneAnswer } from './mapIviScene';

test('scenes are allowlisted and stage replies never count records in private or unauthorized attention views',()=>{
 expect(mapIviScene('raw note or address')).toBe('network');
 expect(getMapIviSuggestions({privateLocationView:true},'fleet')).toEqual(['Map summary']);
 expect(mapIviSceneAnswer('Requests in this attention list',{network:{role:'provider',requestsReady:true,attention:[{}]}},'need')).toMatch(/unavailable/);
 expect(mapIviSceneAnswer('Bed requests in this list',{privateLocationView:true,network:{requestsReady:true,active:[{}]}},'beds')).toMatch(/unavailable/);
 expect(mapIviSceneAnswer('Bed requests in this list',{network:{requestsReady:false,active:[]}},'beds')).toMatch(/not fully loaded/);
});

test('exact selected prompts use only the ready scoped source, not a retained marker snapshot',()=>{
 const row={id:'bed-a',service_type:'bed'};
 const input={selectedMarker:{type:'emergency',data:row},mapData:{sourceState:{emergencies:{ready:true}},emergencyRequests:[]}};
 expect(getMapIviSuggestions(input,'beds')).toEqual(['Map summary']);
 input.mapData.emergencyRequests=[row];
 expect(getMapIviSuggestions(input,'beds')).toEqual(['Request status','Next step']);
 expect(getMapIviSuggestions({},'directory-record')).toEqual(['Map summary']);
});
