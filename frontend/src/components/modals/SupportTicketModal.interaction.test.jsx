import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { SupportTicketModal } from './SupportTicketModal';

jest.mock('../mobile/MobileDetailSheet', () => ({
  MobileDetailSheet: ({ workflow }) => <div role="dialog">{workflow}</div>,
}));
jest.mock('../../features/copilot', () => ({ CopilotActionButton: () => null, createSupportTicketGuidanceRequest: jest.fn() }));
jest.mock('sonner', () => ({ toast: { success: jest.fn() } }));
jest.mock('../../utils/errorHandler', () => ({ handleApiError: jest.fn() }));

describe('Support ticket progressive workflow — synthetic DOM', () => {
  let host, root;
  const ticket = { id:'demo-ticket', subject:'Demo request', message:'Synthetic message', category:'general', priority:'normal', status:'open' };
  const render = props => act(() => root.render(<SupportTicketModal onSave={jest.fn()} onClose={jest.fn()} categories={['general']} priorities={[{value:'normal', label:'Normal'}]} {...props}/>));
  const button = label => [...host.querySelectorAll('button')].find(el=>el.textContent.trim()===label);
  const click = label => act(async () => button(label).click());
  beforeEach(() => { globalThis.IS_REACT_ACT_ENVIRONMENT=true; host=document.createElement('div'); document.body.append(host); root=createRoot(host); });
  afterEach(()=>{ act(()=>root.unmount()); host.remove(); delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
  it('shows overview before progressive read and no editing controls or Save in view mode',async()=>{
    render({mode:'view',ticket});
    expect(host.textContent).not.toContain('Synthetic message');
    await click('Message');
    expect(host.textContent).toContain('Synthetic message');
    expect(button('Edit message')).toBeUndefined();
    expect(host.querySelector('input,textarea')).toBeNull();
    expect(button('Save changes')).toBeUndefined();
  });
  it('keeps one field at a time and submits only the intentionally selected edit',async()=>{
    const onSave=jest.fn().mockResolvedValue(ticket);
    render({mode:'edit',ticket,onSave});
    expect(host.querySelector('input,textarea')).toBeNull();
    await click('Edit subject');
    expect(host.querySelector('#support-subject')).not.toBeNull();
    expect(host.querySelector('#support-message')).toBeNull();
    await act(async()=>host.querySelector('[data-sheet-back]').click());
    await click('Message');
    await click('Edit message');
    expect(host.querySelector('#support-message')).not.toBeNull();
    expect(host.querySelector('#support-subject')).toBeNull();
    await click('Save changes');
    expect(onSave).toHaveBeenCalledWith('demo-ticket',{message:'Synthetic message'});
    expect(host.querySelector('[data-support-overview]')).not.toBeNull();
    expect(host.querySelector('input,textarea')).toBeNull();
  });
  it('explicit denied edit flag overrides edit mode; no mutation or destructive action',async()=>{
    const onSave=jest.fn();
    render({mode:'edit',ticket,canEdit:false,onSave});
    expect(button('Edit subject')).toBeUndefined();
    expect(button('Delete request')).toBeUndefined();
    expect(button('Assign to me')).toBeUndefined();
    await click('Message');
    expect(button('Edit message')).toBeUndefined();
    expect(onSave).not.toHaveBeenCalled();
  });
  it('does not expose classification or submit before required first input',()=>{
    const onSave=jest.fn();
    render({mode:'create',onSave});
    expect(host.textContent).toContain('Step 1 of 4');
    expect(host.querySelector('#support-subject')).not.toBeNull();
    expect(host.querySelector('#support-message')).toBeNull();
    expect(button('Continue').disabled).toBe(true);
    expect(onSave).not.toHaveBeenCalled();
  });
});
