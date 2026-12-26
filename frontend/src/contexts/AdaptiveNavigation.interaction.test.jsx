import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

import { NavigationProvider, AuthorizedNavigationVisit, useNavigation } from './NavigationContext';
import { getPhoneNavigationItems } from '../config/mobileNavigation';
import { PhoneDock } from '../components/navigation/PhoneDock';

let mockAuth;
beforeEach(() => { global.IS_REACT_ACT_ENVIRONMENT = true; });
afterEach(() => { delete global.IS_REACT_ACT_ENVIRONMENT; });
jest.mock('./AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('../lib/supabase', () => ({ demoPreviewEnabled: false }));
jest.mock('../components/mobile/canon/TapLink', () => ({TapLink: ({to,children,...props}) => <a href={to} {...props}>{children}</a>}));
jest.mock('../components/mobile/canon/Tap', () => ({TapButton: ({children,...props}) => <button {...props}>{children}</button>}));
jest.mock('../components/navigation/AccountOrb', () => ({AccountOrb: () => <span>Account</span>}));
jest.mock('../components/common/notification-center/PhoneNotificationContext', () => ({usePhoneNotifications: () => ({unreadCount:0})}));
jest.mock('../components/ui/tooltip', () => ({
  Tooltip: ({children}) => children, TooltipProvider: ({children}) => children,
  TooltipTrigger: ({children}) => children, TooltipContent: () => null,
}));

const account = (id, orgId = 'one') => ({user:{id},profile:{id,role:'admin',organization_id:orgId},orgId,assuranceState:{status:'satisfied'}});
function Surface({path,vertical}) {
  const {adaptiveNavigation,resetAdaptiveNavigation} = useNavigation();
  return <AuthorizedNavigationVisit path={path}>
    <PhoneDock items={getPhoneNavigationItems('admin',undefined,path,adaptiveNavigation)} activePath={path} vertical={vertical} reduceMotion />
    <button onClick={resetAdaptiveNavigation}>Reset</button>
  </AuthorizedNavigationVisit>;
}

test('rendered phone and vertical dock retain geometry and current route through learning, scope switch and reset', () => {
  localStorage.clear();
  mockAuth=account('one');
  const host=document.createElement('div');
  document.body.appendChild(host);
  const root=createRoot(host);
  const render=(path,vertical=false)=>act(()=>root.render(<NavigationProvider><Surface path={path} vertical={vertical}/></NavigationProvider>));
  const links=()=>Array.from(host.querySelectorAll('nav a')).map(a=>a.getAttribute('href'));
  const defaultLinks=['/search','/','/hospitals','/emergencies','/notifications'];
  try {
    render('/');
    expect(links()).toEqual(defaultLinks);
    for(const path of ['/pricing','/','/pricing','/','/pricing','/'])render(path);
    const learnedLinks=['/search','/','/hospitals','/pricing','/notifications'];
    expect(links()).toEqual(learnedLinks);
    render('/',true);
    expect(links()).toEqual(learnedLinks);
    render('/emergencies');
    expect(links()).toEqual(defaultLinks);
    expect(host.querySelector('[aria-current="page"]').getAttribute('href')).toBe('/emergencies');
    mockAuth=account('two');render('/');
    expect(links()).toEqual(defaultLinks);
    mockAuth=account('one','two');render('/');
    expect(links()).toEqual(defaultLinks);
    mockAuth=account('one');render('/');
    expect(links()).toEqual(learnedLinks);
    act(()=>Array.from(host.querySelectorAll('button')).find(button=>button.textContent==='Reset').click());
    expect(links()).toEqual(defaultLinks);
  } finally {act(()=>root.unmount()); host.remove(); localStorage.clear();}
});
