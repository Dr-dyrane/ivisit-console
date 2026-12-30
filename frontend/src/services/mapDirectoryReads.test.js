import { supabase } from '../lib/supabase';
import { readMapDirectoryPage, readMapDirectoryRecord } from './mapDirectoryReads';

jest.mock('../lib/supabase', () => ({
  demoPreviewEnabled: false,
  supabase: { auth: { getSession: jest.fn() }, from: jest.fn(), rpc: jest.fn() },
}));
jest.mock('./fleetRetirementService', () => ({ activeFleetOnly: query => query.is('retired_at', null) }));

const identity = n => `11111111-1111-4111-8111-${String(n).padStart(12,'0')}`;
const admin = { id: identity(1), role: 'admin', organization_id: null, staff_departed_at: null };
const opts = { actorId: admin.id, stage: 'facilities', isCurrent: () => true };
const session = (id = admin.id, token = 'fixture-session') => ({ data: { session: { user: { id }, access_token: token } } });
const calls = [];
let actor, hospitals, fleet, onRead;
function mockQuery(table) {
  let id, range, search, selected, activeOnly;
  const chain = {};
  for (const method of ['select','eq','range','or','order','abortSignal','maybeSingle','is']) {
    chain[method] = (...parameters) => {
      calls.push([table, method, ...parameters]);
      if (method === 'select') selected = parameters[0];
      if (method === 'eq') id = parameters[1];
      if (method === 'range') range = parameters;
      if (method === 'or') search = parameters[0];
      if (method === 'is') activeOnly = true;
      return chain;
    };
  }
  chain.then = resolve => {
    if (table === 'profiles') return Promise.resolve({ data: actor }).then(resolve);
    const source = table === 'hospitals' ? hospitals : fleet;
    let data = source.filter(row => !activeOnly || !row.retired_at);
    if (id) data = data.filter(row => row.id === id);
    if (search) data = data.filter(row => row.name?.includes('Remote'));
    if (range) data = data.slice(range[0], range[1] + 1);
    if (!range) data = data[0] || null;
    if (!selected) throw new Error('Explicit projection required');
    onRead?.();
    return Promise.resolve({ data }).then(resolve);
  };
  return chain;
}

beforeEach(() => {
  calls.length = 0;
  actor = { ...admin };
  hospitals = Array.from({length: 1005},(_,i)=>({ id: identity(i+2), name: 'Hospital', phone: 'private', location: 'private' }));
  hospitals.push({ id: identity(1100), name: 'Remote hospital', display_id: 'Remote-1', address: 'One' },
    { id: identity(1101), name: 'Remote hospital', display_id: 'Remote-2', address: 'Two' });
  fleet = [{ id: identity(201), call_sign: 'Unit 1', location: 'private', retired_at: null },
    { id: identity(202), call_sign: 'Retired', retired_at: 'fixture date' }];
  onRead = null;
  supabase.auth.getSession.mockReset().mockResolvedValue(session());
  supabase.from.mockReset().mockImplementation(mockQuery);
  supabase.rpc.mockReset().mockImplementation(() => {
    const result = Promise.resolve({ data: { profile: actor } });
    result.abortSignal = () => result;
    return result;
  });
});

test('filters before paging past the pin limit and keeps duplicate names distinct by UUID', async () => {
  const result = await readMapDirectoryPage({ ...opts, search: 'Remote' });
  expect(result.rows.map(row => row.id)).toEqual([identity(1100),identity(1101)]);
  expect(result.nextOffset).toBeNull();
  const directoryCalls = calls.filter(([table]) => table === 'hospitals');
  expect(directoryCalls.map(([,method]) => method)).toEqual(['select','or','order','order','range']);
  expect(directoryCalls.slice(-3)).toEqual([
    ['hospitals','order','created_at',{ ascending:false,nullsFirst:false }],
    ['hospitals','order','id',{ ascending:true }],
    ['hospitals','range',0,20],
  ]);
});

test('returns an explicit bounded next offset without leaking geometry or private fields', async () => {
  const result = await readMapDirectoryPage({ ...opts, offset: 1000 });
  expect(result.rows).toHaveLength(7);
  expect(result.rows[0]).not.toHaveProperty('location');
  expect(result.rows[0]).not.toHaveProperty('phone');
  expect((await readMapDirectoryPage(opts)).nextOffset).toBe(20);
});

test('fresh exact lookup uses UUID and fleet retirement scope', async () => {
  const row = await readMapDirectoryRecord({ ...opts, stage: 'fleet', id: identity(201) });
  expect(row.call_sign).toBe('Unit 1');
  expect(row).not.toHaveProperty('location');
  expect(await readMapDirectoryRecord({ ...opts, stage: 'fleet', id: identity(202) })).toBeNull();
  expect(calls).toContainEqual(['ambulances','eq','id',identity(201)]);
  expect(calls).toContainEqual(['ambulances','is','retired_at',null]);
});

test.each(['org_admin','dispatcher','provider','viewer'])('denies %s, without querying public foreign verified facilities', async role => {
  actor = { ...admin, role, organization_id: identity(15) };
  await expect(readMapDirectoryPage(opts)).rejects.toMatchObject({ code:'MAP_DIRECTORY_DENIED' });
  expect(supabase.from).not.toHaveBeenCalledWith('hospitals');
});

test.each([null,session(identity(2))])('fails closed without the expected signed-in session', async result => {
  supabase.auth.getSession.mockResolvedValue(result || { data: { session: null } });
  await expect(readMapDirectoryRecord({ ...opts, id: identity(1100) })).rejects.toMatchObject({ code:'MAP_DIRECTORY_DENIED' });
  expect(supabase.from).not.toHaveBeenCalled();
});

test('discards a row if the actor loses the admin role during the read', async () => {
  onRead = () => { actor.role = 'org_admin'; };
  await expect(readMapDirectoryRecord({ ...opts, id: identity(1100) })).rejects.toMatchObject({ code:'MAP_DIRECTORY_DENIED' });
});

test('discards results on session change during the read', async () => {
  onRead = () => supabase.auth.getSession.mockResolvedValue(session(admin.id,'new-session'));
  await expect(readMapDirectoryPage(opts)).rejects.toMatchObject({ name:'AbortError' });
});

test('discards a superseded request and passes cancellation through the reader', async () => {
  let latest = true;
  const controller = new AbortController();
  onRead = () => { latest = false; };
  await expect(readMapDirectoryPage({ ...opts, signal: controller.signal, isCurrent: () => latest })).rejects.toMatchObject({ name:'AbortError' });
  expect(calls).toContainEqual(['hospitals','abortSignal',controller.signal]);
});

test('1001st assigned fleet entry preserves station scope only for exact canonical detail', async () => {
  const assigned = {id:identity(3002),call_sign:'Scoped remote unit',hospital_id:identity(3000),organization_id:identity(3001),location:'private'};
  fleet = [...Array.from({length:1000}, (_,n)=>({id:identity(n+2),call_sign:'Unit',hospital_id:identity(1)})), assigned];
  const context = {...opts,stage:'fleet'};
  const page = await readMapDirectoryPage({...context,offset:1000});
  expect(page.rows).toHaveLength(1);
  expect(page.rows[0]).not.toHaveProperty('hospital_id');
  expect(page.rows[0]).not.toHaveProperty('organization_id');
  const exact = await readMapDirectoryRecord({...context,id:assigned.id});
  expect(exact).toMatchObject({id:assigned.id,hospital_id:assigned.hospital_id,organization_id:assigned.organization_id});
  expect(exact).not.toHaveProperty('location');
  expect(calls).toContainEqual(['ambulances','select','id,call_sign,vehicle_number,display_id,type,status,hospital_id,organization_id']);
  actor = {...admin,role:'org_admin',organization_id:assigned.organization_id};
  await expect(readMapDirectoryRecord({...context,id:assigned.id})).rejects.toMatchObject({code:'MAP_DIRECTORY_DENIED'});
  expect(supabase.from).toHaveBeenCalledTimes(2);
});

test.each([
  ['explicit disabled', {is_active:false}],
  ['malformed optional status', {is_active:null}],
  ['departed', {staff_departed_at:'2026-12-29T00:00:00Z'}],
  ['missing departure marker', {staff_departed_at:undefined}],
  ['missing organization identity', {organization_id:undefined}],
  ['wrong projection identity', {id:identity(17)}],
])('fails closed on %s before directory access', async (_name, fields) => {
  actor = {...admin,...fields};
  await expect(readMapDirectoryPage(opts)).rejects.toMatchObject({code:'MAP_DIRECTORY_DENIED'});
  expect(supabase.from).not.toHaveBeenCalled();
});

test('accepts the actual hosted projection without an is_active field',async()=>{
  expect(Object.hasOwn(actor,'is_active')).toBe(false);
  expect((await readMapDirectoryPage(opts)).rows).toHaveLength(20);
});

test('discards result when legacy activity marker is withdrawn during a read',async()=>{
  onRead=()=>{actor.is_active=false;};
  await expect(readMapDirectoryPage(opts)).rejects.toMatchObject({code:'MAP_DIRECTORY_DENIED'});
});
