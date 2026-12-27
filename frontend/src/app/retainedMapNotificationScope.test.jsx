import React from 'react';
import fs from 'fs';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { AppLayout } from './AppLayout';
import { usePhoneNotifications } from '../components/common/notification-center/PhoneNotificationContext';
beforeEach(() => { global.IS_REACT_ACT_ENVIRONMENT = true; });
afterEach(() => { delete global.IS_REACT_ACT_ENVIRONMENT; });
const mockSubscribe = jest.fn();
const mockUnsubscribe = jest.fn();
let mockDeliver;
jest.mock('../components/common/notification-center/useNotificationCenterController', () => ({
  useNotificationCenterController: () => {
    const React = require('react');
    const [unreadCount, setUnreadCount] = React.useState(0);
    React.useEffect(() => {
      mockSubscribe();
      mockDeliver = () => setUnreadCount((count) => count + 1);
      return () => mockUnsubscribe();
    }, []);
    return { unreadCount };
  },
}));
jest.mock('../features/walkthrough/WalkthroughProvider', () => ({ WalkthroughProvider: ({ children }) => children }));
jest.mock('../contexts/LayoutContext', () => ({ LayoutProvider: ({ children }) => children }));
jest.mock('../contexts/MapContext', () => ({ MapProvider: ({ children }) => children }));
jest.mock('../contexts/NavigationContext', () => ({ NavigationProvider: ({ children }) => children }));
jest.mock('../contexts/NavigationCountBootstrap', () => ({ NavigationCountBootstrap: () => null }));
jest.mock('../contexts/PageDataContext', () => ({ PageDataProvider: ({ children }) => children }));
jest.mock('../features/copilot', () => ({ ConsoleCopilotProvider: ({ children }) => children }));
jest.mock('./AppShell', () => ({ AppShell: ({ children }) => children }));
const Count = ({ name }) => <output data-testid={name}>{usePhoneNotifications()?.unreadCount ?? 'none'}</output>;
function Flow() {
  const navigate = useNavigate();
  const [drill, setDrill] = React.useState(false);
  return <>
    <button onClick={() => { navigate('/emergencies'); setDrill(true); }}>Open</button>
    <button onClick={() => { navigate('/map'); setDrill(false); }}>Return</button>
    <button onClick={() => { navigate('/login'); setDrill(false); }}>Sign out</button>
    <AppLayout mapBackground={drill ? { pathname: '/map' } : undefined} foreground={drill ? <Count name="record" /> : null}>
      <Count name="map" />
    </AppLayout>
  </>;
}
test('retained map and record drill share one inbox, subscription and unread state; public routes stay quiet', () => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const click = (label) => act(() => [...host.querySelectorAll('button')].find((button) => button.textContent === label).click());
  const count = (name) => host.querySelector(`[data-testid="${name}"]`).textContent;
  act(() => root.render(<MemoryRouter initialEntries={['/map']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><Flow /></MemoryRouter>));
  expect(mockSubscribe).toHaveBeenCalledTimes(1);
  click('Open');
  expect(mockSubscribe).toHaveBeenCalledTimes(1);
  expect(mockUnsubscribe).not.toHaveBeenCalled();
  act(() => mockDeliver());
  expect(count('map')).toBe('1');
  expect(count('record')).toBe('1');
  click('Return');
  expect(mockUnsubscribe).not.toHaveBeenCalled();
  expect(count('map')).toBe('1');
  act(() => mockDeliver());
  expect(count('map')).toBe('2');
  click('Sign out');
  expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
  expect(count('map')).toBe('none');
  act(() => root.unmount());
  host.remove();
});

test('individual shells cannot create independent inbox providers', () => {
  expect(fs.readFileSync('src/app/AppShell.jsx', 'utf8')).not.toContain('PhoneNotificationProvider');
});
