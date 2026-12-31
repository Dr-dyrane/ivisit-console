import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { DirectoryAddButton, SearchAdd } from './DirectoryAdd';
import { HospitalDirectoryDisclosure } from '../pages/hospitals/HospitalDirectoryDisclosure';
import { DirectoryDisclosure } from './DirectoryDisclosure';
import { SearchRow } from '../mobile/canon/SearchRow';

describe('shared directory disclosure mirrors the released hospital interaction', () => {
  let root, host;
  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  });
  afterEach(async () => { await act(async () => root.unmount()); host.remove(); delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
  it('reveals the exact real count, preserves mounted controls and restores focus on Escape', async () => {
    const activate = jest.fn();
    await act(async () => root.render(<DirectoryDisclosure headline="1,250 active requests" lead={{label:'Active',tone:'primary'}} hasFilter onSignalActivate={activate}>
      <input aria-label="Search records" defaultValue="draft"/><button type="button">Filter</button>
    </DirectoryDisclosure>));
    const toggle=host.querySelector('.hospital-disclosure-toggle'), field=host.querySelector('input');
    expect(host.querySelector('[data-expressive-number]').getAttribute('aria-label')).toBe('1,250');
    expect(host.querySelector('.hospital-tools-layer').hasAttribute('inert')).toBe(true);
    expect(host.querySelector('[aria-label="Filters active"]')).toBeTruthy();
    await act(async () => toggle.click());
    expect(host.querySelector('.hospital-tools-layer').hasAttribute('inert')).toBe(false);
    field.value='new draft';
    await act(async () => field.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})));
    expect(document.activeElement).toBe(toggle);
    expect(host.querySelector('.hospital-tools-layer').hasAttribute('inert')).toBe(true);
    await act(async () => host.querySelector('[data-actionable-signal]').click());
    expect(activate).toHaveBeenCalledTimes(1);
    expect(field.value).toBe('new draft');
  });
  it.each([DirectoryDisclosure, HospitalDirectoryDisclosure])('mounts one authorized direct action in %p', async Disclosure => {
    const open = jest.fn();
    const render = granted => act(async () => root.render(
      <Disclosure headline="Directory" lead={{label:'Directory'}}
        addControl={granted && <DirectoryAddButton aria-label="Add record" onClick={open} />}>
        <input defaultValue="draft" /><SearchAdd />
      </Disclosure>
    ));
    await render(true);
    const toggle = host.querySelector('.hospital-disclosure-toggle');
    const field = host.querySelector('input');
    const add = () => host.querySelectorAll('[aria-label="Add record"]');
    expect(add()).toHaveLength(1);
    expect(toggle.nextElementSibling).toBe(add()[0]);
    await act(async () => add()[0].click());
    await act(async () => toggle.click());
    expect(toggle.nextElementSibling).toBeNull();
    expect(add()).toHaveLength(0);
    await act(async () => toggle.click());
    expect(add()).toHaveLength(1);
    await act(async () => add()[0].click());
    expect(open).toHaveBeenCalledTimes(2);
    await render(false);
    expect(add()).toHaveLength(0);
    await act(async () => toggle.click());
    expect(host.querySelector('input')).toBe(field);
    expect(add()).toHaveLength(0);
  });
  it('keeps Invite and Create independent of focused Find',async()=>{
    const create=jest.fn(),invite=jest.fn();
    await act(async()=>root.render(<DirectoryDisclosure headline="Users" lead={{label:'Directory'}}
      addControl={<DirectoryAddButton aria-label="Create user" onClick={create}/>}
      secondaryControl={<button type="button" aria-label="Invite user" onClick={invite}>Invite</button>}>
      <input aria-label="Search users"/><SearchAdd/>
    </DirectoryDisclosure>));
    const find=host.querySelector('[aria-label="Show search and filters"]');
    const inviteButton=host.querySelector('[aria-label="Invite user"]');
    await act(async()=>host.querySelector('[aria-label="Create user"]').click());
    await act(async()=>inviteButton.click());
    await act(async()=>find.click());
    expect(host.querySelectorAll('[aria-label="Create user"]')).toHaveLength(0);
    expect(host.querySelector('[aria-label="Invite user"]')).toBeNull();
    expect(host.querySelector('[aria-haspopup="menu"]')).toBeNull();
    await act(async()=>find.click());
    await act(async()=>host.querySelector('[aria-label="Create user"]').click());
    await act(async()=>host.querySelector('[aria-label="Invite user"]').click());
    expect(create).toHaveBeenCalledTimes(2);expect(invite).toHaveBeenCalledTimes(2);
  });
  it('moves the actual search before chips and portals one filter to the header',async()=>{
    const filter=jest.fn(),stats=jest.fn();
    await act(async()=>root.render(<DirectoryDisclosure findTitle="Find requests" headline="2 requests" lead={{label:'Requests'}}>
      <><div data-kpi-strip/><SearchRow placeholder="Search requests" search="" onSearchCommit={()=>{}} onOpenFilters={filter} onOpenStats={stats} entityLabel="requests" hasFilter/></>
    </DirectoryDisclosure>));
    await act(async()=>host.querySelector('.hospital-disclosure-toggle').click());
    const search=host.querySelector('[data-directory-search]');
    expect(search.nextElementSibling.hasAttribute('data-kpi-strip')).toBe(true);
    const filterButton=host.querySelector('[data-directory-find-filter]');
    expect(filterButton.closest('.hospital-disclosure-chrome')).not.toBeNull();
    expect(filterButton.dataset.state).toBe('filtered');
    expect(host.querySelector('[aria-label="Open statistics"]')).toBeNull();
    await act(async()=>filterButton.click());expect(filter).toHaveBeenCalledTimes(1);
    await act(async()=>host.querySelector('.hospital-disclosure-toggle').click());
    expect(host.querySelector('[data-directory-find-filter]')).toBeNull();
  });
  it('does not fabricate a number for unavailable data or currencies', async () => {
    for(const headline of ['Requests did not load', '$150 recorded balance', '0 available units']) {
      await act(async () => root.render(<DirectoryDisclosure headline={headline} lead={{label:'Directory',tone:'muted'}} />));
      expect(host.querySelector('h1').getAttribute('aria-label')).toBe(headline);
      expect(Boolean(host.querySelector('[data-expressive-number]'))).toBe(headline.startsWith('0 '));
    }
  });
});
