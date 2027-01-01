import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MobileAmbulanceRow} from './MobileAmbulanceRow';
jest.mock('../../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));

test('fleet spatial identity remains separate from care-level differentiation and availability',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const open=jest.fn();
  const a={id:'a',type:'BLS',status:'available',call_sign:'A-1'},b={id:'b',type:'ALS',status:'available',call_sign:'A-2'};
  try {
    act(()=>root.render(<>{[a,b].map(ambulance=><MobileAmbulanceRow key={ambulance.id} ambulance={ambulance} onOpen={open}/>)}</>));
    const rows=[...host.querySelectorAll('[data-mobile-ambulance-row]')];
    expect(rows).toHaveLength(2);
    for(const row of rows) {
      expect(row.querySelector('[data-spatial-record-glyph=ambulance]')).not.toBeNull();
      expect(row.querySelector('.spatial-identity').style.background).toBe('transparent');
      expect(row.querySelector('[data-orb-status=available]')).not.toBeNull();
      expect(row.getAttribute('aria-label')).toContain('Available');
      expect(row.textContent).not.toContain('Available');
      expect(row.querySelector('[data-fleet-timestamp]')).toBeNull();
    }
    expect(rows[0].querySelector('[data-ambulance-classification=basic]')).not.toBeNull();
    expect(rows[0].querySelector('[data-identity-artwork=ambulance-bls]')).not.toBeNull();
    expect(rows[1].querySelector('[data-ambulance-classification=advanced]')).not.toBeNull();
    expect(rows[1].querySelector('[data-identity-artwork=ambulance-als]')).not.toBeNull();
    act(()=>rows[0].dispatchEvent(new MouseEvent('click',{bubbles:true})));
    expect(open).toHaveBeenCalledWith(a);
  } finally {act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('fleet row explicitly exposes station and actual record update, never a creation time as an update',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const unit={id:'a',status:'en_route',call_sign:'A-1',station_name:'North Station',created_at:'2026-12-24T08:00:00Z',updated_at:'2026-12-27T08:00:00Z'};
  try {
    act(()=>root.render(<MobileAmbulanceRow ambulance={unit} showStation onOpen={()=>{}}/>));
    const row=host.querySelector('[data-mobile-ambulance-row]');
    expect(row.getAttribute('aria-label')).toContain('En route');
    expect(row.textContent).not.toContain('En route');
    expect(host.querySelector('[data-fleet-timestamp]').textContent).toMatch(/^North Station · .+ · .+$/);
    expect(row.textContent).not.toContain('Updated');
    act(()=>root.render(<MobileAmbulanceRow ambulance={{...unit,updated_at:null}} showStation onOpen={()=>{}}/>));
    expect(host.querySelector('[data-fleet-timestamp]').textContent).toBe('North Station');
    expect(host.querySelector('[data-mobile-ambulance-row]').getAttribute('aria-label')).toContain('Update not reported');
  } finally {act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
