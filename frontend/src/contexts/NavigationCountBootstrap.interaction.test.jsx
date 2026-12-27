import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {NavigationProvider,useNavigation} from './NavigationContext';
import {NavigationCountBootstrap} from './NavigationCountBootstrap';
import {readScopedNavigationCount} from '../services/navigationCounts';
let mockAuth;
jest.mock('./AuthContext',()=>({useAuth:()=>mockAuth}));
jest.mock('../lib/supabase',()=>({demoPreviewEnabled:false}));
jest.mock('../services/navigationCounts',()=>({
  NAVIGATION_COUNT_ROUTES:{'/hospitals':{key:'hospitals'},'/emergencies':{key:'emergency'},'/wallet':{key:'wallet'}},
  getNavigationCountRoutes:(scope,allowed)=>scope?['/hospitals','/emergencies','/wallet'].filter(p=>allowed.includes(p)):[],
  readScopedNavigationCount:jest.fn(),
}));
const account=(id,role='admin')=>({user:{id},profile:{id,role,organization_id:'org'},orgId:'org',assuranceState:{status:'satisfied'}});
function MenuProbe(){const {navigationCounts}=useNavigation();return <output>{JSON.stringify(Object.fromEntries(Object.entries(navigationCounts).map(([k,v])=>[k,v.value])))}</output>}
test('cold boot populates without visits, mutation invalidation refreshes, scope switch clears immediately',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const client=new QueryClient({defaultOptions:{queries:{retry:false}}}),host=document.createElement('div'),root=createRoot(host);document.body.append(host);
 const settle=()=>act(async()=>{await new Promise(r=>setTimeout(r,25));});
 const render=()=>act(async()=>root.render(<QueryClientProvider client={client}><NavigationProvider><NavigationCountBootstrap/><MenuProbe/></NavigationProvider></QueryClientProvider>));
 const read=()=>JSON.parse(host.querySelector('output').textContent);
 let total=6;let payments=4;let resolveNew;
 readScopedNavigationCount.mockImplementation(async(path,scope)=>{
   if(JSON.parse(scope)[1]==='second')return new Promise(resolve=>{if(path==='/hospitals')resolveNew=resolve;else resolve(0)});
   return path==='/hospitals'?total:path==='/wallet'?payments:7;
 });
 try{
   mockAuth=account('first');await render();await settle();
   expect(read()).toEqual({'/hospitals':6,'/emergencies':7,'/wallet':4});
   total=8;await act(async()=>client.invalidateQueries({queryKey:['hospitals']}));await settle();
   expect(read()['/hospitals']).toBe(8);
   payments=5;await act(async()=>window.dispatchEvent(new CustomEvent('paymentsDataChanged')));await settle();
   expect(read()['/wallet']).toBe(5);
   mockAuth=account('second');await render();
   expect(read()['/hospitals']).toBeUndefined();await settle();expect(read()['/emergencies']).toBe(0);
   await act(async()=>resolveNew(2));await settle();expect(read()['/hospitals']).toBe(2);
 }finally{await act(async()=>root.unmount());client.clear();host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
