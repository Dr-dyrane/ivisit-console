import React,{act} from 'react';
import { createRoot } from 'react-dom/client';
import { HospitalLocationEditor } from './HospitalLocationEditor';
import { saveHospitalLocation } from '../../../services/hospitals/profileMediaLocation';

jest.mock('../../../services/hospitals/profileMediaLocation',()=>({
 isSyntheticProfileDemo:false,locationPayload:p=>p,saveHospitalLocation:jest.fn(),
}));
jest.mock('../../map/MapRenderers/google-maps/presentation',()=>({GOOGLE_MAPS_API_KEY:'synthetic-key',GOOGLE_MAP_ID:'synthetic-map'}));
jest.mock('@vis.gl/react-google-maps',()=>({
 APIProvider:({children})=>children,
 useMapsLibrary:()=>mockLibrary,
 Map:({onTilesLoaded,children})=><div><button onClick={onTilesLoaded}>Simulated tiles loaded</button>{children}</div>,
 Marker:()=>null,
}));
const mockLibrary={Geocoder:class {async geocode(){return {results:[{formatted_address:'Synthetic Road, Test City',geometry:{location:{lat:()=>6.55,lng:()=>3.33}}}]};}}};
test('Create uses existing map confirmation without updating any existing hospital',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const confirm=jest.fn(),host=document.createElement('div'),root=createRoot(host);
 document.body.appendChild(host);
 const button=name=>[...host.querySelectorAll('button')].find(el=>el.textContent.trim()===name);
 const setInput=(id,value)=>{const el=host.querySelector('#'+id);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));};
 try{
  await act(async()=>root.render(<HospitalLocationEditor hospital={{name:'New hospital'}} onBack={jest.fn()} onConfirmLocation={confirm}/>));
  await act(async()=>setInput('hospital-address-street','Synthetic Road'));
  await act(async()=>setInput('hospital-address-city','Test City'));
  await act(async()=>button('Continue').click());
  expect(button('Confirm location').disabled).toBe(true);
  await act(async()=>button('Simulated tiles loaded').click());
  expect(button('Confirm location').disabled).toBe(false);
  await act(async()=>button('Confirm location').click());
  expect(confirm).toHaveBeenCalledWith({address:'Synthetic Road, Test City',latitude:6.55,longitude:3.33});
  expect(saveHospitalLocation).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});