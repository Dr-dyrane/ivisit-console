import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import { HospitalPatientPhoto, resolvePatientHospitalPhoto } from './HospitalPatientPhoto';
test('uses canonical patient image with supported provenance and confidence',()=>{
 const hospital={id:'h',image:'https://example.test/hospital.jpg',image_source:'hospital_upload',image_confidence:1};
 expect(resolvePatientHospitalPhoto(hospital)).toEqual({uri:hospital.image,source:'hospital_upload',generic:false});
});
test('does not misrepresent low-confidence, broken, or unsupported sources as a facility photo',()=>{
 for(const hospital of [{image:'https://example.test/hospital.jpg',image_source:'hospital_upload',image_confidence:0.1},{image:'javascript:bad'},{image:'https://logo.clearbit.com/example.test'}]){
  expect(resolvePatientHospitalPhoto(hospital).generic).toBe(true);
 }
});
test('missing photos use stable patient default and remain labelled generic',()=>{
 const a=resolvePatientHospitalPhoto({id:'h'});expect(a.generic).toBe(true);expect(a.uri).toEqual(resolvePatientHospitalPhoto({id:'h'}).uri);
});

test('photo is visual only; required attribution is retained without internal explanations',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'), root=createRoot(host);
 document.body.appendChild(host);
 try {
  await act(async()=>root.render(<HospitalPatientPhoto hospital={{id:'h'}}/>));
  expect(host.querySelector('img')).toBeTruthy();
  expect(host.querySelector('[data-photo-treatment=sheet-hero]')).toBeTruthy();
  expect(host.querySelector('img').parentElement.style.maskImage).toContain('linear-gradient');
  expect(host.textContent).toBe('');
  await act(async()=>root.render(<HospitalPatientPhoto hospital={{id:'h',name:'Hospital',image:'https://example.test/photo.jpg',image_source:'provider_photo',image_confidence:1,image_attribution_text:'Photographer'}}/>));
  expect(host.textContent).toBe('Photographer');
 }finally{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
test('local review uses the same control for explicit upload and confirmation',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'),root=createRoot(host),choose=jest.fn(),upload=jest.fn();
 document.body.appendChild(host);
 try{
  const hospital={id:'h',name:'Hospital'};
  await act(async()=>root.render(<HospitalPatientPhoto hospital={hospital} onChangePhoto={choose}/>));
  expect(host.querySelector('[data-photo-phase]').dataset.photoPhase).toBe('camera');
  await act(async()=>root.render(<HospitalPatientPhoto hospital={hospital} onChangePhoto={choose} previewUri="blob:local-preview" onConfirmPhoto={upload} photoReady/>));
  expect(host.querySelector('img').src).toBe('blob:local-preview');
  expect(host.querySelector('[data-photo-phase]').dataset.photoPhase).toBe('review');
  expect(upload).not.toHaveBeenCalled();
  await act(async()=>host.querySelector('[data-photo-phase]').click());expect(upload).toHaveBeenCalledTimes(1);
  await act(async()=>root.render(<HospitalPatientPhoto hospital={hospital} onChangePhoto={choose} photoConfirmed/>));
  expect(host.querySelector('[data-photo-phase]').dataset.photoPhase).toBe('confirmed');
  expect(host.querySelector('[data-photo-phase]').disabled).toBe(true);
 }finally{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
