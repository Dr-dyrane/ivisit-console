import React from 'react';
import { useLocation } from 'react-router-dom';
import { PhoneNotificationProvider } from '../components/common/notification-center/PhoneNotificationContext';
import { shouldHideShellChrome } from './shellVisibility';
import { WalkthroughProvider } from '../features/walkthrough/WalkthroughProvider';
import { LayoutProvider } from '../contexts/LayoutContext';
import { MapProvider } from '../contexts/MapContext';
import { NavigationProvider } from '../contexts/NavigationContext';
import { NavigationCountBootstrap } from '../contexts/NavigationCountBootstrap';
import { PageDataProvider } from '../contexts/PageDataContext';
import { ConsoleCopilotProvider } from '../features/copilot';
import { AppShell } from './AppShell';

const QuietNotificationScope = ({ children }) => children;

export const AppLayout = ({ children, mapBackground, foreground }) => {
  const location = useLocation();
  // Map and its retained record-drill shell represent one authenticated inbox.
  const NotificationScope = shouldHideShellChrome(location.pathname) ? QuietNotificationScope : PhoneNotificationProvider;
  return (
  <MapProvider>
    <PageDataProvider>
      <NavigationProvider>
        <NavigationCountBootstrap />
        <LayoutProvider>
          <ConsoleCopilotProvider>
            <WalkthroughProvider>
            <NotificationScope>
            <div inert={Boolean(mapBackground)} aria-hidden={mapBackground?true:undefined} style={mapBackground?{position:"fixed",inset:0,visibility:"hidden",pointerEvents:"none"}:{display:"contents"}}>
              <AppShell routeLocation={mapBackground}>{children}</AppShell>
            </div>
            {foreground&&<div data-map-record-drill style={{position:"fixed",inset:0,zIndex:100,background:"hsl(var(--background))"}}><LayoutProvider><AppShell>{foreground}</AppShell></LayoutProvider></div>}
            </NotificationScope>
            </WalkthroughProvider>
          </ConsoleCopilotProvider>
        </LayoutProvider>
      </NavigationProvider>
    </PageDataProvider>
  </MapProvider>
  );
};
