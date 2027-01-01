import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {MapRecordIdentity, MapRecordOverview, MapRecordDisclosure} from './MapRecordOverview';

jest.mock('../ui/LocationCell',()=>({LocationCell:({location,pickupLocation})=><span>{location || pickupLocation}</span>}));
const render = (marker,check) => {
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  try{act(()=>root.render(<><MapRecordIdentity marker={marker}/><MapRecordOverview marker={marker}/></>));check(host);}
  finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
};
test('patient identity and decision-relevant facts, no repeated status or editable controls',()=>{
  render({type:'emergency',data:{id:'fixture',status:'accepted',patient:{full_name:'Sample Patient'},priority:'high',patient_location:'Patient address',responder_location:'Responder address'}},host=>{
    expect(host.querySelector('[data-profile-orb]')).not.toBeNull();
    expect(host.textContent).toContain('Sample Patient');
    expect(host.textContent.match(/Accepted/g)).toHaveLength(1);
    expect(host.textContent).toContain('Patient address');
    expect(host.textContent).toContain('Responder address');
    expect(host.textContent).not.toContain('No contact');
    expect(host.querySelector('button,input,[data-canon-hairline]')).toBeNull();
  });
});
test('zero beds is a real fact; missing fleet count remains unavailable',()=>{
  render({type:'hospital',data:{name:'Sample Hospital',available_beds:0}},host=>{
    expect(host.textContent).toContain('Available beds0');
    expect(host.textContent).toContain('FleetNot recorded');
    expect(host.querySelector('button,input,[data-canon-hairline]')).toBeNull();
  });
});

test('first-paint disclosure keeps secondary patient and responder facts behind a deliberate action', () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  try {
    act(()=>root.render(<MapRecordDisclosure marker={{type:'emergency',data:{id:'record',priority:'high',patient_location:'Patient address',responder_location:'Responder address'}}}/>));
    expect(host.textContent).toContain('High');
    expect(host.textContent).not.toContain('Patient address');
    expect(host.textContent).not.toContain('Responder address');
    const toggle=host.querySelector('button');expect(toggle.getAttribute('aria-expanded')).toBe('false');
    act(()=>toggle.click());
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(host.textContent).toContain('Patient address');
    expect(host.textContent).toContain('Responder address');
    act(()=>toggle.click());
    expect(host.textContent).not.toContain('Responder address');
  } finally { act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT; }
});

test.each([['hospital',undefined,'hospital'],['ambulance','ALS','ambulance-als'],['ambulance','BLS','ambulance-bls'],['ambulance',undefined,'ambulance-unknown']])('map record header %s %s uses the truthful identity', (type,classification,asset)=>{
  render({type,data:{name:'Synthetic record',type:classification}},host=>{
    expect(host.querySelector('[data-map-record-identity] [data-identity-artwork]').dataset.identityArtwork).toBe(asset);
  });
});
