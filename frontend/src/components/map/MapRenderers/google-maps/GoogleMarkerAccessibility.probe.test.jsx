import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {AmbulanceMarkerLayer,EmergencyMarkerLayer,HospitalMarkerLayer,UserLocationMarker} from './GoogleMapMarkerLayers';
const mockMap={};
const mockAdvancedCalls=[];
jest.mock('@vis.gl/react-google-maps',()=>({
 useMap:()=>mockMap,
 AdvancedMarkerAnchorPoint:{CENTER:'center'},
 AdvancedMarker:props=>{mockAdvancedCalls.push(props);return <div data-advanced-marker title={props.title}>{props.children}</div>;},
}));
let host,pane,root,originalGoogle;
const request={id:'request-1',display_id:'REQ-DEMO',priority:'high',service_type:'ambulance',status:'accepted',lat:1,lng:2};
const hospital={id:'hospital-1',name:'Synthetic Hospital',lat:2,lng:3};
const fleet=[{id:'vehicle-1',call_sign:'A01',lat:3,lng:4},{id:'vehicle-2',call_sign:'A02',lat:4,lng:5,liveDispatchVehicle:{heading:0}}];
const mount=(advanced,select)=>act(()=>root.render(<>
 <EmergencyMarkerLayer requests={[request]} canUseAdvancedMarkers={advanced} setSelectedMarker={select}/>
 <HospitalMarkerLayer hospitals={[hospital]} canUseAdvancedMarkers={advanced} setSelectedMarker={select}/>
 <AmbulanceMarkerLayer ambulances={fleet} canUseAdvancedMarkers={advanced} setSelectedMarker={select}/>
 <UserLocationMarker userLocation={{lat:5,lng:6}} canUseAdvancedMarkers={advanced}/>
</>));
beforeEach(()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;mockAdvancedCalls.length=0;
 host=document.createElement('div');pane=document.createElement('div');document.body.append(host,pane);root=createRoot(host);originalGoogle=window.google;
 window.google={maps:{LatLng:class{constructor(lat,lng){this.lat=lat;this.lng=lng;}},OverlayView:class{
 setMap(map){if(map){this.onAdd();this.draw();}else this.onRemove();}
 getPanes(){return {overlayMouseTarget:pane};}
 getProjection(){return {fromLatLngToDivPixel:()=>({x:10,y:10})};}
 }}};
});
afterEach(()=>{act(()=>root.unmount());expect(pane.children).toHaveLength(0);host.remove();pane.remove();window.google=originalGoogle;delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
it('actual DOM overlay marks every selectable record as keyboard button, labels live GPS, activates exact target on Enter and Space',()=>{
 const select=jest.fn();mount(false,select);
 const buttons=[...pane.querySelectorAll('[role="button"]')];
 expect(buttons.map(x=>x.getAttribute('aria-label'))).toEqual(['Request REQ-DEMO, high priority','Hospital Synthetic Hospital','Ambulance A01','Ambulance A02 · Live GPS']);
 expect(buttons.every(b=>b.tabIndex===0)).toBe(true);
 const chosen=buttons[3];chosen.focus();expect(document.activeElement).toBe(chosen);
 chosen.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
 expect(select).toHaveBeenCalledWith({type:'ambulance',data:fleet[1]});
 buttons[2].dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true,cancelable:true}));
 expect(select).toHaveBeenLastCalledWith({type:'ambulance',data:fleet[0]});
 buttons[0].dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
 expect(select).toHaveBeenCalledTimes(2);
 const user=pane.querySelector('[role="img"]');expect(user.getAttribute('aria-label')).toBe('Your location');expect(user.tabIndex).toBe(-1);
});
it('advanced marker layers supply names, live GPS suffix and exact selection callbacks to provider component',()=>{
 const select=jest.fn();mount(true,select);
 const labels=mockAdvancedCalls.map(p=>p.title);
 expect(labels).toEqual(['Request REQ-DEMO, high priority','Hospital Synthetic Hospital','Ambulance A01','Ambulance A02 · Live GPS','Your location']);
 expect(mockAdvancedCalls.slice(0,4).every(p=>typeof p.onClick==='function')).toBe(true);
 expect(mockAdvancedCalls[4].onClick).toBeUndefined();
 mockAdvancedCalls[3].onClick();expect(select).toHaveBeenCalledWith({type:'ambulance',data:fleet[1]});
});
