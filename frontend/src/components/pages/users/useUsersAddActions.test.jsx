import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { useUsersAddActions } from './useUsersAddActions';
let mockEnabled = true;
jest.mock('../../../services/consoleUserActivation',()=>({get consoleUserCreationEnabled(){return mockEnabled;}}));
jest.mock('./DemoRosterSheet',()=>({usePendingTrigger:()=>({current:null})}));
it('uses direct Create only where authorized and leaves prior Invite and roster menu actions intact',async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div'),root=createRoot(host);document.body.append(host);
  let result;
  const callbacks={setSelectedUser:jest.fn(),setInvitePreset:jest.fn(),setModalMode:jest.fn(),handleInvite:jest.fn(),openPending:jest.fn()};
  const Probe=props=>{result=useUsersAddActions({...callbacks,...props});return null;};
  const render=props=>act(async()=>root.render(<Probe {...props}/>));
  try{
    await render({canManage:true,isIsolatedDemo:false});
    expect(result.canCreate).toBe(true);
    expect(result.addActions).toBeUndefined();
    expect(result.openCreate()).toBe(true);
    expect(callbacks.setSelectedUser).toHaveBeenCalledWith(null);
    expect(callbacks.setInvitePreset).toHaveBeenCalledWith(null);
    expect(callbacks.setModalMode).toHaveBeenCalledWith('create-account');
    expect(callbacks.handleInvite).not.toHaveBeenCalled();

    mockEnabled=false; await render({canManage:true,isIsolatedDemo:false});
    expect(result.canCreate).toBe(false);expect(result.openCreate()).toBe(false);
    expect(result.addActions.map(action=>action.label)).toEqual(['Invite user']);
    result.addActions[0].onSelect();expect(callbacks.handleInvite).toHaveBeenCalled();

    mockEnabled=true;await render({canManage:true,isIsolatedDemo:true,roster:{}});
    expect(result.canCreate).toBe(false);expect(result.openCreate()).toBe(false);
    expect(result.addActions.map(action=>action.label)).toEqual(['Add user','Invite user','Pending people']);
    result.addActions[0].onSelect();expect(callbacks.openPending).toHaveBeenCalledWith('roster-add');
    result.addActions[2].onSelect();expect(callbacks.openPending).toHaveBeenCalledWith('roster');
    expect(result.addActions.every(action=>action.afterMenuClose)).toBe(true);

    await render({canManage:false,isIsolatedDemo:false});
    expect(result.canCreate).toBe(false);expect(result.openCreate()).toBe(false);expect(result.addActions).toBeUndefined();
  }finally{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
