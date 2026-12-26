import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { canReuseHospitalPrefix, seedClampedHospitalPrefix, useHospitalsQuery } from './useHospitalsQuery';
import { getHospitalsPageData } from '../services/hospitalsService';

jest.mock('../services/hospitalsService', () => ({ getHospitalsPageData: jest.fn() }));

const base = { compact: true, offset: 0, limit: 20, actorScope: 'org-admin-A',
  filters: { organization_id: 'A', search: '' }, statsFilters: { organization_id: 'A' },
  sortKey: 'created_at', sortDirection: 'desc' };

it('permits placeholder only for monotonic growth of exact query scope', () => {
  expect(canReuseHospitalPrefix(base, {...base, limit: 40})).toBe(true);
  for (const change of [
    {actorScope:'org-admin-B'}, {filters:{organization_id:'B',search:''}},
    {filters:{organization_id:'A',search:'north'}}, {sortDirection:'asc'},
    {statsFilters:{organization_id:'B'}}, {compact:false}, {offset:20},
  ]) expect(canReuseHospitalPrefix(base, {...base, limit:40, ...change})).toBe(false);
  expect(canReuseHospitalPrefix(base,{...base,limit:20})).toBe(false);
  expect(canReuseHospitalPrefix({...base,limit:40},base)).toBe(false);
});

it('seeds a count-clamped prefix with authoritative refreshed records instead of old cache', () => {
  const client=new QueryClient();
  const before={...base,limit:40}, after={...base,limit:60};
  const stale={data:Array.from({length:40},(_,i)=>({id:'A'+(i+1)})),count:45};
  const live={data:Array.from({length:40},(_,i)=>({id:'A'+(i+2)})),count:40};
  client.setQueryData(['hospitals',before],stale);
  client.setQueryData(['hospitals',after],live);
  expect(seedClampedHospitalPrefix(client,after,40)).toBe(true);
  expect(client.getQueryData(['hospitals',before])).toEqual(live);
  expect(seedClampedHospitalPrefix(client,after,20)).toBe(false);
  expect(seedClampedHospitalPrefix(client,{...after,compact:false},40)).toBe(false);
  client.clear();
});

it('renders a real React Query prefix over 45 synthetic rows, replaces on refresh and never shows cross-scope placeholders', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div'); document.body.appendChild(host);
  const root=createRoot(host);
  const client=new QueryClient({defaultOptions:{queries:{retry:false,gcTime:0}}});
  let current;
  const View=({filter})=>{current=useHospitalsQuery(filter); return <div>{current.hospitals.map(r=>r.id).join(',')}</div>};
  let rows=Array.from({length:45},(_,i)=>({id:'A'+(i+1),organization_id:'A'}));
  let pending;
  getHospitalsPageData.mockImplementation(filter=>new Promise(resolve=>{
    pending=()=>{let data=filter.filters.organization_id==='A' ? rows : [{id:'B1',organization_id:'B'}];
      if(filter.sortDirection==='asc') data=[...data].reverse();
      resolve({ data:data.slice(filter.offset,filter.offset+filter.limit),count:data.length,stats:null });};
  }));
  const render=filter=>act(async()=>root.render(<QueryClientProvider client={client}><View filter={filter}/></QueryClientProvider>));
  const respond=()=>act(async()=>{pending(); await new Promise(r=>setTimeout(r,10));});
  try {
    await render(base); expect(current.hospitals).toEqual([]); await respond();
    expect(current.hospitals).toHaveLength(20);
    await render({...base,limit:40}); expect(current.isPlaceholderData).toBe(true); expect(current.hospitals).toHaveLength(20); await respond();
    expect(current.hospitals).toHaveLength(40);
    await render({...base,limit:60}); await respond(); expect(current.hospitals).toHaveLength(45);
    rows=rows.filter(r=>r.id!=='A2');
    await act(async()=>{ void current.refetch(); }); await respond();
    expect(current.hospitals).toHaveLength(44); expect(host.textContent.split(',')).not.toContain('A2');
    await render({...base,sortDirection:'asc'}); expect(current.hospitals).toEqual([]); expect(current.isPlaceholderData).toBe(false);
    await respond(); expect(current.hospitals[0].id).toBe('A45');
    await render({...base,actorScope:'org-admin-B',filters:{organization_id:'B'},statsFilters:{organization_id:'B'}});
    expect(current.hospitals).toEqual([]); expect(current.isPlaceholderData).toBe(false); await respond();
    expect(host.textContent).toBe('B1');
  } finally {
    await act(async()=>root.unmount()); client.clear(); host.remove(); delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
