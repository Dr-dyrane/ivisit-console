import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {MemoryRouter} from 'react-router-dom';
import {MapSelectedDirectoryRecord} from './MapSelectedDirectoryRecord';
import {getHospital} from '../../services/hospitalsService';
jest.mock('../../contexts/AuthContext',()=>({useAuth:()=>({user:{id:'admin-fixture'},profile:{role:'admin'},isAdmin:()=>true})}));
jest.mock('../../services/hospitalsService',()=>({getHospital:jest.fn(),updateHospital:jest.fn()}));
jest.mock('../../hooks/useHospitalsMutations',()=>({useHospitalsMutations:()=>({})}));
jest.mock('../mobile/MobileDetailSheet',()=>({MobileDetailSheet:({workflow})=>workflow}));
jest.mock('../pages/hospitals/HospitalRecordWorkspace',()=>({HospitalRecordWorkspace:({hospital})=><div data-workspace>{hospital.verified?'Verified':'Not verified'}</div>}));
jest.mock('../mobile/ambulances/MobileAmbulanceDetailSheet',()=>({MobileAmbulanceDetailSheet:()=>null}));
jest.mock('../pages/ambulances/StandaloneFleetUnitSheet',()=>({StandaloneFleetUnitSheet:()=>null}));
jest.mock('../modals/HospitalModal',()=>({HospitalModal:()=>null}));
test('remote projected facility stays pending or unavailable until exact record succeeds',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const row={id:'00000000-1111-4000-8000-000000001001',name:'Remote site'};
 let reject;
 getHospital.mockImplementationOnce(()=>new Promise((_,fail)=>{reject=fail;}));
 getHospital.mockResolvedValueOnce({...row,verified:true});
 const host=document.createElement('div'),root=createRoot(host),client=new QueryClient({defaultOptions:{queries:{retry:false}}});
 const settle=async()=>{await act(async()=>{await new Promise(resolve=>setTimeout(resolve,30));});};
 try{
  await act(async()=>root.render(<QueryClientProvider client={client}><MemoryRouter initialEntries={["/map"]}><MapSelectedDirectoryRecord type="hospital" row={row} requireFresh/></MemoryRouter></QueryClientProvider>));
  expect(host.textContent).toMatch(/Verifying record/);
  expect(host.querySelector('[data-workspace]')).toBeNull();
  await act(async()=>reject(new Error('fixture unavailable')));await settle();
  expect(host.textContent).toMatch(/Record unavailable/);
  expect(host.querySelector('[data-workspace]')).toBeNull();
  await act(async()=>host.querySelector('button').click());await settle();
  expect(host.querySelector('[data-workspace]').textContent).toBe('Verified');
 }finally{act(()=>root.unmount());client.clear();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
