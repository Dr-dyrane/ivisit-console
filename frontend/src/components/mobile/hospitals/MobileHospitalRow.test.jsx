import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {MobileHospitalRow} from './MobileHospitalRow';
jest.mock('../../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));

test.each([['available','check','Available'],['busy','clock-3','Busy'],['full','minus','Full'],['unknown','circle-question-mark','Unknown']])('compact facility row: %s has glyph, status, and capacity in the accessible label without extra rows',(status,glyph,label)=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const hospital={id:'h1',name:'Central Hospital',address:'123 Main Street',verified:true,status,available_beds:4,total_beds:12};const open=jest.fn();
  try{
    act(()=>root.render(<MobileHospitalRow hospital={hospital} onOpen={open}/>));
    const row=host.querySelector('[data-mobile-hospital-row]');
    expect(row.getAttribute('aria-label')).toBe(`Central Hospital, Verified facility, ${label}, 4 of 12 beds, No availability update`);
    expect(row.querySelector(`[data-orb-status="${status}"] svg.lucide-${glyph}`)).not.toBeNull();
    const marker = row.querySelector(`[data-orb-status="${status}"]`);
    expect(marker.classList.contains("bg-inherit")).toBe(true);
    expect(marker.classList.contains("bg-card")).toBe(false);
    expect(row.querySelector('[data-hospital-spatial-glyph]')).not.toBeNull();
    expect(row.querySelector('img[data-hospital-spatial-glyph][data-identity-artwork=hospital]')).not.toBeNull();
    expect(row.querySelector('[data-hospital-spatial-glyph]').closest('.spatial-identity').style.background).toBe('transparent');
    expect(row.querySelector('svg defs radialGradient')).not.toBeNull();
    expect(row.querySelector('[data-row-trailing-value]').className).toContain('font-semibold');
    expect(row.querySelector('.lucide-chevron-right')).toBeNull();
    expect(row.textContent).not.toContain('4 of 12');
    expect(row.textContent).not.toContain('Status: '+label);
    expect(row.textContent).not.toContain('No availability update');
    act(()=>row.dispatchEvent(new MouseEvent('click',{bubbles:true})));expect(open).toHaveBeenCalledWith(hospital);
  }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('selection variant reuses the hospital row, disambiguating address and action meta without bed count',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const hospital={id:'h1',name:'Central Hospital',address:'123 Main Street',verified:false,status:'unknown',available_beds:4};
  try{
    act(()=>root.render(<MobileHospitalRow hospital={hospital} showAddress trailingValue="Claim" ariaLabel="Central Hospital, Claim" onOpen={()=>{}}/>));
    const row=host.querySelector('[data-mobile-hospital-row]');
    expect(row.textContent).toContain('123 Main Street');expect(row.textContent).toContain('Claim');
    expect(row.textContent).not.toContain('4');expect(row.querySelector('svg.lucide-badge-x')).not.toBeNull();
  }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('retired record still opens historical detail but never advertises bed capacity',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const hospital={id:'retired',name:'Retired hospital',status:'offline',retired_at:'2026-12-26T00:00:00Z',available_beds:4};const open=jest.fn();
  try{act(()=>root.render(<MobileHospitalRow hospital={hospital} onOpen={open}/>));
    const row=host.querySelector('[data-mobile-hospital-row]');
    expect(row.getAttribute('aria-label')).toContain('Retired');
    expect(row.getAttribute('aria-label')).not.toContain('beds available');
    expect(row.textContent).toContain('Retired');
    act(()=>row.dispatchEvent(new MouseEvent('click',{bubbles:true})));expect(open).toHaveBeenCalledWith(hospital);
  }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test.each([
  [{total_beds:0,available_beds:0},'No beds set','No beds configured'],
  [{},'Not reported','Capacity not reported'],
  [{total_beds:10,available_beds:0},'0','0 of 10 beds'],
])('capacity row keeps unknown, unconfigured and known zero distinct', (capacity, visible, description) => {
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  try {
    const hospital={id:'h',name:'Facility',status:'full',...capacity};
    act(()=>root.render(<MobileHospitalRow hospital={hospital} onOpen={()=>{}}/>));
    const row=host.querySelector('[data-mobile-hospital-row]');
    expect(row.querySelector('[data-row-trailing-value]').textContent).toBe(visible);
    expect(row.getAttribute('aria-label')).toContain(description);
  }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
