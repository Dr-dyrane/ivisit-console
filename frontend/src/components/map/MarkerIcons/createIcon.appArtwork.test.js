import {getAppMarkerSize,getAmbulanceSpriteBucket,getMapMarkerHtml} from './createIcon';
test('uses the original App PNG markers and exact web ratios',()=>{
 expect(getMapMarkerHtml('hospital',{},()=>'',false)).toContain('/map/app/hospital.png');
 expect(getMapMarkerHtml('hospital',{},()=>'',true)).toContain('/map/app/selected_hospital.png');
 expect(getAppMarkerSize('hospital')).toEqual([28,48]);
 expect(getAppMarkerSize('hospital',true)).toEqual([35,59]);
 expect(getMapMarkerHtml('ambulance',{heading:90},()=>'',false)).toContain('ambulance_04.png');
 expect(getMapMarkerHtml('ambulance',{},()=>'',false)).toContain('/map/app/ambulance.png');
 expect(getAmbulanceSpriteBucket(-90)).toBe(12);
 expect(getAppMarkerSize('ambulance')).toEqual([46,46]);
});
