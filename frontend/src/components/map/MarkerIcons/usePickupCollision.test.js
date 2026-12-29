import {pickupOverlapsVehicle} from './usePickupCollision';
import {getProviderMarkerHtml} from './providerMarker';

const r=(left,top,width=44,height=44)=>({left,top,width,height,right:left+width,bottom:top+height});
test('quiets only measured two-axis overlap and restores normal treatment when touching or clear',()=>{
  expect(pickupOverlapsVehicle(r(10,10),r(32,36))).toBe(true);
  expect(pickupOverlapsVehicle(r(10,10),r(54,12))).toBe(false);
  expect(pickupOverlapsVehicle(r(10,10),r(14,60))).toBe(false);
  expect(pickupOverlapsVehicle(r(10,10,0),r(12,12))).toBe(false);
  expect(pickupOverlapsVehicle(undefined,r(12,12))).toBe(false);
});
test('only ambulance requests carry pickup identity, escaped as a data attribute',()=>{
  expect(getProviderMarkerHtml('emergency',{service_type:'ambulance',id:'r"1'})).toContain('data-map-pickup-id="r&quot;1"');
  expect(getProviderMarkerHtml('emergency',{service_type:'bed',id:'r1'})).not.toContain('data-map-pickup-id');
  expect(getProviderMarkerHtml('hospital',{id:'h1'})).not.toContain('data-map-pickup-id');
});
