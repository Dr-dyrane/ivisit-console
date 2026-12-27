import {createMapRecordState,getMapRecordReturn} from './mapRecordReturn';
const map={pathname:'/map',search:'',hash:'',key:'map-key'};
it.each(['/emergencies','/hospitals','/ambulances'])('retains only a valid Map drill destination %s',path=>{
 const destination=path+'?id=record';
 const state=createMapRecordState(map,destination,2);
 expect(getMapRecordReturn({pathname:path,search:'?id=record',state})).toEqual(state.mapRecordReturn);
 expect(getMapRecordReturn({pathname:path,search:'?id=other',state})).toBeNull();
 expect(getMapRecordReturn({pathname:'/settings',search:'?id=record',state})).toBeNull();
});
it('does not mark ordinary record navigation or allow arbitrary return routes',()=>{
 expect(createMapRecordState({pathname:'/emergencies'},'/hospitals?id=1',0)).toBeUndefined();
 expect(createMapRecordState(map,'/settings?id=1',0)).toBeUndefined();
 expect(getMapRecordReturn({pathname:'/emergencies',search:'?id=1',state:{mapRecordReturn:{location:{pathname:'https://example.com'},destination:'/emergencies?id=1'}}})).toBeNull();
});
