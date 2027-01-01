import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,useNavigate,useLocation} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {OrganizationRouteScope} from './OrganizationRouteScope';
import {useOrganizationRouteFilter} from './OrganizationRouteScopeContext';
import {organizationRouteScope,scopedOrganizationDestination} from './organizationScopePolicy';
import {useAuth} from '../contexts/AuthContext';
import {getOrganization} from '../services/organizationsService';

jest.mock('../contexts/AuthContext',()=>({useAuth:jest.fn()}));
jest.mock('../services/organizationsService',()=>({getOrganization:jest.fn()}));

const org='12345678-1234-4234-a234-123456789abc';
const other='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const admin={id:'synthetic-admin',role:'admin'};
const own={id:'synthetic-org-admin',role:'org_admin',organization_id:org};
const destination=scopedOrganizationDestination('/verification?queue=organizations',org);
let host,root,client,navigate;
const receiver=jest.fn();
function Probe(){
  const organizationId=useOrganizationRouteFilter();
  receiver(organizationId);
  return <span data-approval-receiver>{organizationId||'All'}</span>;
}
function Harness(){
  navigate=useNavigate();
  const location=useLocation();
  return <><span data-url>{location.pathname+location.search}</span><OrganizationRouteScope><Probe/></OrganizationRouteScope></>;
}
const mount=async (path,profile)=>{
  useAuth.mockReturnValue({profile,user:{id:profile.id}});
  await act(async()=>root.render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><Harness/></MemoryRouter></QueryClientProvider>));
};
const tick=()=>act(async()=>{await new Promise(r=>setTimeout(r,20))});
const visible=()=>host.querySelector('[data-approval-receiver]');
beforeEach(()=>{
  jest.clearAllMocks();globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  host=document.createElement('div');document.body.append(host);root=createRoot(host);
  client=new QueryClient({defaultOptions:{queries:{retry:false}}});
});
afterEach(async()=>{
  await act(async()=>root.unmount());client.clear();host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
test('admin verification queue retains exact scope, then explicit clear retains queue and back restores scope',async()=>{
  let resolve;
  getOrganization.mockImplementation(()=>new Promise(r=>resolve=r));
  expect(destination).toBe('/verification?queue=organizations&organizationId='+org);
  await mount(destination,admin);
  expect(visible()).toBeNull();
  expect(getOrganization).toHaveBeenCalledWith(org);
  await act(async()=>resolve({id:org,name:'Synthetic North'}));await tick();
  expect(visible().textContent).toBe(org);
  expect(host.textContent).toContain('Organization: Synthetic North');
  await act(async()=>host.querySelector('[aria-label="Clear organization filter"]').click());
  expect(host.querySelector('[data-url]').textContent).toBe('/verification?queue=organizations');
  expect(visible().textContent).toBe('All');
  await act(async()=>navigate(-1));
  expect(visible()).toBeNull();
  await act(async()=>resolve({id:org,name:'Synthetic North'}));await tick();
  expect(visible().textContent).toBe(org);
});
test('same organization administrator mounts scoped receiver without removable filter',async()=>{
  getOrganization.mockResolvedValue({id:org,name:'Synthetic North'});
  await mount(destination,own);await tick();
  expect(visible().textContent).toBe(org);
  expect(host.querySelector('[aria-label="Clear organization filter"]')).toBeNull();
});
test.each([
  [destination,{...own,organization_id:other}],
  ['/verification?queue=organizations&organizationId=invalid',admin],
  [destination+'&organizationId='+org,admin],
  [destination+'&id='+other,admin],
  ['/verification?queue=providers&organizationId='+org,admin],
])('denied scope never mounts approval receiver or starts organization lookup: %s',async(path,profile)=>{
  expect(organizationRouteScope(path.split('?')[1],profile,'/verification').kind).toBe('denied');
  await mount(path,profile);
  expect(visible()).toBeNull();
  expect(receiver).not.toHaveBeenCalled();
  expect(getOrganization).not.toHaveBeenCalled();
  expect(host.textContent).toContain('Organization unavailable');
});
test('wrong exact canonical organization response does not mount receiver',async()=>{
  getOrganization.mockResolvedValue({id:other,name:'Synthetic other'});
  await mount(destination,admin);await tick();
  expect(getOrganization).toHaveBeenCalledWith(org);
  expect(visible()).toBeNull();
  expect(receiver).not.toHaveBeenCalled();
  expect(host.textContent).toContain('Organization unavailable');
});
