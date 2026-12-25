import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {useHospitalBedData} from './useHospitalBedData';
import {bedManagementService} from '../../../services/bedManagementService';

jest.mock('../../../services/bedManagementService',()=>({bedManagementService:{
  getActiveReservations:jest.fn(),subscribeToReservations:jest.fn(()=>()=>{}),
}}));

test('changing facilities immediately hides old reservations and ignores obsolete responses',async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  let resolveA,resolveB;
  bedManagementService.getActiveReservations.mockImplementation(id=>new Promise(resolve=>{
    if(id==='a')resolveA=resolve;else resolveB=resolve;
  }));
  function Probe({hospitalId}){
    const result=useHospitalBedData({hospitalId,isOpen:true,isView:true});
    return <div>{result.loadingReservations ? 'Loading' : result.activeReservations.map(r=>r.id).join(',')}</div>;
  }
  try{
    await act(async()=>root.render(<Probe hospitalId="a"/>));
    expect(host.textContent).toBe('Loading');
    await act(async()=>resolveA([{id:'patient-a'}]));
    expect(host.textContent).toBe('patient-a');
    await act(async()=>root.render(<Probe hospitalId="b"/>));
    expect(host.textContent).toBe('Loading');
    await act(async()=>resolveB([{id:'patient-b'}]));
    expect(host.textContent).toBe('patient-b');
  }finally{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
