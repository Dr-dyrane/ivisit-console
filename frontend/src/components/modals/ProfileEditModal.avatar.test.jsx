import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { ProfileEditModal } from './ProfileEditModal';

jest.mock('../../hooks/useBreakpoint', () => ({ useBreakpoint: () => ({isMobile:false,isTablet:false}) }));
jest.mock('../../hooks/useModalChromeSuppression', () => ({useModalChromeSuppression:()=>{}}));
jest.mock('../../contexts/FeedbackContext', () => ({useFeedback:()=>({triggerFromEvent:jest.fn()}),FEEDBACK_TYPES:{CLICK:'click'}}));
jest.mock('../../hooks/useFeedback', () => ({useFeedback: () => ({triggerFromEvent: jest.fn()})}));
const mockUseAuth = jest.fn();
const mockHandleApiError = jest.fn();
const mockToastSuccess = jest.fn();
const mockToastError = jest.fn();

jest.mock('../../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock('../../utils/errorHandler', () => ({
  handleApiError: (...args) => mockHandleApiError(...args),
}));

jest.mock('../../lib/avatarUtils', () => ({
  getAvatarFallback: () => 'U',
  getAvatarUrl: (profile) => profile?.image_uri || profile?.avatar_url || '',
}));

jest.mock('../ui/button', () => ({
  buttonVariants: () => '',
  Button: ({ children, ...props }) => <button {...props}>{children}</button>,
}));

jest.mock('../ui/input', () => ({
  Input: (props) => <input {...props} />,
}));

jest.mock('../ui/label', () => ({
  Label: ({ children, ...props }) => <label {...props}>{children}</label>,
}));

jest.mock('sonner', () => ({
  toast: {
    success: (...args) => mockToastSuccess(...args),
    error: (...args) => mockToastError(...args),
  },
}));

jest.mock('framer-motion', () => {
  const ActualReact = require('react');
  const MotionDiv = ActualReact.forwardRef(({
    animate: _animate,
    exit: _exit,
    initial: _initial,
    transition: _transition,
    ...props
  }, ref) => ActualReact.createElement('div', { ...props, ref }));

  return {
    AnimatePresence: ({ children }) => children,
    useReducedMotion: () => true,
    useDragControls: () => ({ start: jest.fn() }),
    motion: { div: MotionDiv, button: ActualReact.forwardRef(({layout,whileTap,...props},ref)=>ActualReact.createElement('button',{...props,ref})) },
  };
});

const profile = {
  id: 'user-1',
  username: 'operator',
  phone: '+15550000000',
  image_uri: 'https://cdn.test/persisted-avatar.jpg',
};

const flush = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
};

const click = async (element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
};

const selectFile = async (input, file) => {
  Object.defineProperty(input, 'files', {
    configurable: true,
    value: [file],
  });

  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
};

describe('ProfileEditModal avatar persistence', () => {
  let container;
  let root;
  let updateProfile;
  let uploadAvatar;
  let discardAvatarUpload;
  let onClose;
  let originalCreateObjectURL;
  let originalRevokeObjectURL;

  beforeEach(async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    jest.resetAllMocks();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    updateProfile = jest.fn().mockResolvedValue(profile);
    uploadAvatar = jest.fn();
    discardAvatarUpload = jest.fn().mockResolvedValue({ removed: true });
    onClose = jest.fn();
    originalCreateObjectURL = URL.createObjectURL;
    originalRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = jest.fn(() => 'blob:local-avatar-preview');
    URL.revokeObjectURL = jest.fn();

    mockUseAuth.mockReturnValue({
      user: { id: profile.id },
      profile,
      updateProfile,
      uploadAvatar,
      discardAvatarUpload,
    });

    await act(async () => {
      root.render(<ProfileEditModal isOpen onClose={onClose} />);
    });
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });

  it('keeps selection local and revokes the preview when cancelled', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' });
    const picker = document.querySelector('#avatar-upload');
    const photoAction = document.querySelector('button[aria-label="Change profile photo"]');
    expect(photoAction).not.toBeNull();
    expect(photoAction.disabled).toBe(false);
    const pickerClick = jest.spyOn(picker, 'click');
    await click(photoAction);
    expect(pickerClick).toHaveBeenCalledTimes(1);
    pickerClick.mockRestore();
    await selectFile(picker, file);
    expect(document.querySelector('[role="status"]').textContent).toContain('Photo selected. Save to apply it.');

    expect(URL.createObjectURL).toHaveBeenCalledWith(file);
    expect(document.querySelector('img[alt="Profile"]').getAttribute('src'))
      .toBe('blob:local-avatar-preview');
    expect(uploadAvatar).not.toHaveBeenCalled();

    const cancelButton = document.querySelector('[aria-label="Close profile editor"]');
    await click(cancelButton);
    expect(document.querySelector('[role="dialog"]').getAttribute('aria-label')).toBe('Discard changes?');
    await click(Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='Discard changes'));

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:local-avatar-preview');
    expect(uploadAvatar).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('uploads only during Save and writes the returned durable URL', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' });
    const upload = {
      bucket: 'images',
      path: `${profile.id}/new-avatar.png`,
      publicUrl: 'https://cdn.test/new-avatar.png',
    };
    uploadAvatar.mockResolvedValue(upload);
    await selectFile(document.querySelector('#avatar-upload'), file);

    const save = document.querySelector('[data-visual-role="workflow-primary"][form="profile-edit-form"]');
    expect(save.textContent.trim()).toBe('Save photo');
    expect(save.type).toBe('submit');
    expect(save.disabled).toBe(false);
    await click(save);
    await flush();

    expect(uploadAvatar).toHaveBeenCalledWith(file);
    expect(updateProfile).toHaveBeenCalledWith(expect.objectContaining({
      image_uri: upload.publicUrl,
    }));
    expect(discardAvatarUpload).not.toHaveBeenCalled();
    expect(mockToastSuccess).toHaveBeenCalledWith('Profile updated successfully');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('cleans a new upload and restores the persisted avatar when Save fails', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' });
    const upload = {
      bucket: 'images',
      path: `${profile.id}/failed-avatar.png`,
      publicUrl: 'https://cdn.test/failed-avatar.png',
    };
    const saveError = new Error('profile update failed');
    uploadAvatar.mockResolvedValue(upload);
    updateProfile.mockRejectedValue(saveError);
    await selectFile(document.querySelector('#avatar-upload'), file);

    const save = document.querySelector('[data-visual-role="workflow-primary"][form="profile-edit-form"]');
    expect(save.textContent.trim()).toBe('Save photo');
    expect(save.type).toBe('submit');
    expect(save.disabled).toBe(false);
    await click(save);
    await flush();

    expect(discardAvatarUpload).toHaveBeenCalledWith(upload);
    expect(mockHandleApiError).toHaveBeenCalledWith(saveError, 'update');
    expect(document.querySelector('img[alt="Profile"]').getAttribute('src'))
      .toBe('blob:local-avatar-preview');
    expect(document.querySelector('[role="alert"]').textContent).toContain('Unable to save');
    expect(onClose).not.toHaveBeenCalled();
  });
  it('blocks competing photo, save, and close actions during a pending upload', async () => {
    const file=new File(['avatar'],'avatar.png',{type:'image/png'});
    const upload={bucket:'images',path:'user-1/pending-avatar.png',publicUrl:'https://cdn.test/pending-avatar.png'};
    let resolveUpload;
    uploadAvatar.mockReturnValue(new Promise(resolve=>{resolveUpload=resolve;}));
    await selectFile(document.querySelector('#avatar-upload'),file);
    const save=document.querySelector('[data-visual-role="workflow-primary"]');
    await click(save);
    expect(uploadAvatar).toHaveBeenCalledTimes(1);
    expect(save.disabled).toBe(true);
    expect(save.getAttribute('aria-busy')).toBe('true');
    expect(save.getAttribute('data-state')).toBe('pending');
    expect(document.querySelector('button[aria-label="Change profile photo"]')).toBeNull();
    expect(document.querySelector('[aria-label="Close profile editor"]').disabled).toBe(true);
    expect(updateProfile).not.toHaveBeenCalled();
    await act(async()=>resolveUpload(upload));
    expect(updateProfile).toHaveBeenCalledWith(expect.objectContaining({image_uri:upload.publicUrl}));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('has no save on the summary, rejects pristine submits, and saves only the selected field', async () => {
    expect(document.querySelector('[data-visual-role="workflow-primary"]')).toBeNull();
    await act(async () => document.querySelector('#profile-edit-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
    expect(updateProfile).not.toHaveBeenCalled();
    await click(Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('First name')));
    const input = document.getElementById('profile-first_name');
    const save = document.querySelector('[data-visual-role="workflow-primary"]');
    expect(save.disabled).toBe(true);
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'Alex');
      input.dispatchEvent(new Event('input',{bubbles:true}));
    });
    expect(save.disabled).toBe(false);
    await click(save); await flush();
    expect(updateProfile).toHaveBeenCalledWith({first_name:'Alex',full_name:'Alex',updated_at:expect.any(String)});
    expect(document.querySelector('[data-visual-role="workflow-primary"]')).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
  });
  it('applies sample-only changes in Demo without account writes', async () => {
    mockUseAuth.mockReturnValue({user:{id:profile.id},profile,updateProfile,uploadAvatar,discardAvatarUpload,isIsolatedDemo:true});
    await act(async()=>root.render(<ProfileEditModal isOpen onClose={onClose}/>));
    await click(Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('First name')));
    const input=document.getElementById('profile-first_name');
    await act(async()=>{
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'Sample');
      input.dispatchEvent(new Event('input',{bubbles:true}));
    });
    const save=document.querySelector('[data-visual-role="workflow-primary"]');
    expect(save.textContent).toContain('Apply sample change');
    await click(save);await flush();
    expect(updateProfile).not.toHaveBeenCalled();
    expect(document.querySelector('[data-visual-role="workflow-primary"]')).toBeNull();
    expect(Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('First name')).textContent).toContain('Sample');
  });
  it('preserves a same-principal draft but refuses an externally changed field', async () => {
    await click(Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('View details')));
    await click(Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('Username')));
    const input=document.getElementById('profile-username');
    await act(async()=>{
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'newname');
      input.dispatchEvent(new Event('input',{bubbles:true}));
    });
    mockUseAuth.mockReturnValue({user:{id:profile.id},profile:{...profile,username:'different'},updateProfile,uploadAvatar,discardAvatarUpload});
    await act(async()=>root.render(<ProfileEditModal isOpen onClose={onClose}/>));
    expect(document.getElementById('profile-username').value).toBe('newname');
    await click(document.querySelector('[data-visual-role="workflow-primary"]'));
    expect(updateProfile).not.toHaveBeenCalled();
    expect(document.querySelector('[role="alert"]').textContent).toContain('changed elsewhere');
  });
  it('never uploads or writes a sample photo', async () => {
    mockUseAuth.mockReturnValue({user:{id:profile.id},profile,updateProfile,uploadAvatar,discardAvatarUpload,isIsolatedDemo:true});
    await act(async()=>root.render(<ProfileEditModal isOpen onClose={onClose}/>));
    await selectFile(document.querySelector('#avatar-upload'),new File(['avatar'],'avatar.png',{type:'image/png'}));
    await click(document.querySelector('[data-visual-role="workflow-primary"]'));
    expect(updateProfile).not.toHaveBeenCalled(); expect(uploadAvatar).not.toHaveBeenCalled();
    expect(document.querySelector('img[alt="Profile"]').getAttribute('src')).toBe('blob:local-avatar-preview');
    expect(document.querySelector('[data-visual-role="workflow-primary"]')).toBeNull();
  });
});
