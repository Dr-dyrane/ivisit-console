import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,useNavigate,useLocation} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {OrganizationRouteScope} from './OrganizationRouteScope';
import {useOrganizationRouteFilter} from './OrganizationRouteScopeContext';
import {organizationRouteScope} from './organizationScopePolicy';
import {useAuth} from '../contexts/AuthContext';
import {getOrganization} from '../services/organizationsService';
jest.mock('../contexts/AuthContext',()=>({useAuth:jest.fn()}));
jest.mock('../services/organizationsService',()=>({getOrganization:jest.fn()}));
const org='12345678-1234-4234-a234-123456789abc',other='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const profile={id:'actor',role:'admin'};
test('rejects duplicate, invalid, unsupported and foreign scope rather than interpreting them as generic',()=>{
 expect(organizationRouteScope('?organizationId='+org,profile,'/hospitals')).toEqual({kind:'scoped',organizationId:org});
 expect(organizationRouteScope('?organizationId='+org+'&organizationId='+org,profile,'/hospitals').kind).toBe('denied');
 expect(organizationRouteScope('?organizationId=bogus',profile,'/hospitals').kind).toBe('denied');
 expect(organizationRouteScope('?organizationId='+org+'&id='+other,profile,'/hospitals').kind).toBe('denied');
 expect(organizationRouteScope('?organizationId='+org,{id:'actor',role:'org_admin',organization_id:other},'/users').kind).toBe('denied');
 expect(organizationRouteScope('?organizationId='+org,{id:'actor',role:'org_admin',organization_id:org},'/users').kind).toBe('scoped');
});
test('scope is URL-owned: authorized named filter renders after validation, clear preserves role and back restores exact organization; denied lookup never mounts data owner',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
 const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
 let navigate,resolve,landed=[];
 useAuth.mockReturnValue({profile,user:{id:profile.id}});
 getOrganization.mockImplementation(()=>new Promise(r=>resolve=r));
 const Probe=()=>{const id=useOrganizationRouteFilter();landed.push(id);return <span data-probe>{id||'All'}</span>};
 const Harness=()=>{navigate=useNavigate();const location=useLocation();return <><span>{location.search}</span><OrganizationRouteScope><Probe/></OrganizationRouteScope></>};
 const tick=()=>act(async()=>{await new Promise(r=>setTimeout(r,20))});
 try{
  await act(async()=>root.render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/users?role=provider&organizationId='+org]}><Harness/></MemoryRouter></QueryClientProvider>));
  expect(host.querySelector('[data-probe]')).toBeNull();
  await act(async()=>resolve({id:org,name:'North'}));await tick();
  expect(host.textContent).toContain('Organization: North');expect(host.querySelector('[data-probe]').textContent).toBe(org);
  await act(async()=>host.querySelector('[aria-label="Clear organization filter"]').click());
  expect(host.textContent).toContain('?role=provider');expect(host.querySelector('[data-probe]').textContent).toBe('All');
  await act(async()=>navigate(-1));
  await act(async()=>resolve({id:org,name:'North'}));await tick();
  expect(host.querySelector('[data-probe]').textContent).toBe(org);
  await act(async()=>navigate('/users?organizationId='+other));
  expect(host.querySelector('[data-probe]')).toBeNull();
  await act(async()=>resolve(null));await tick();
  expect(host.querySelector('[data-probe]')).toBeNull();expect(host.textContent).toContain('Organization unavailable');
 }finally{await act(async()=>root.unmount());client.clear();host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT}
});
