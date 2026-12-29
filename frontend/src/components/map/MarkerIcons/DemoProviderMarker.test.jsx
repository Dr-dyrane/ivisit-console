import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {DemoProviderMarker} from './DemoProviderMarker';
import {getProviderMarkerHtml} from './providerMarker';
import {markerGroupHtml} from './providerMarkerGroups';
import {supportsMappedDemoCorridor} from '../../../demo/osm/lagosDemoMap';

test('OSM Demo uses the exact primary provider visual for facility, unit and group including selection and heading',()=>{
 const hospital={type:'hospital',data:{id:'northside',name:'Northside <Hospital>',networkAttention:2,networkExact:false,lat:6.5244,lng:3.3792}};
 const unit={type:'ambulance',data:{id:'a02',call_sign:'A02',heading:90,lat:6.512,lng:3.396}};
 for(const member of [hospital,unit]){
   const markup=renderToStaticMarkup(<DemoProviderMarker group={{members:[member]}} routes={[]} selected />);
   expect(markup).toContain(getProviderMarkerHtml(member.type,member.data,true));
   expect(markup).not.toContain('map-spatial-pin');
 }
 const grouped=renderToStaticMarkup(<DemoProviderMarker group={{members:[hospital,unit]}} routes={[]} />);
 expect(grouped).toContain(markerGroupHtml(2));
});
test('the OSM excerpt is restricted to the eligible tracked scenario and bounded map focus',()=>{
 const common={demo:true,privateView:false,replay:{mappedRoad:true,requestId:'req',unitId:'unit'},focus:{lat:6.512,lng:3.396},selection:{type:'emergency',data:{id:'req'}}};
 expect(supportsMappedDemoCorridor(common)).toBe(true);
 for(const override of [
  {demo:false},{privateView:true},{replay:null},{replay:{...common.replay,mappedRoad:false}},
  {focus:{lat:6.5122,lng:3.3522}},
  {selection:{type:'hospital',data:{id:'other'}}},
 ])expect(supportsMappedDemoCorridor({...common,...override})).toBe(false);
});
