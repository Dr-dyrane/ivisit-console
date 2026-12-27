import React from 'react';
import { WalkthroughProvider } from '../features/walkthrough/WalkthroughProvider';
import { LayoutProvider } from '../contexts/LayoutContext';
import { MapProvider } from '../contexts/MapContext';
import { NavigationProvider } from '../contexts/NavigationContext';
import { NavigationCountBootstrap } from '../contexts/NavigationCountBootstrap';
import { PageDataProvider } from '../contexts/PageDataContext';
import { ConsoleCopilotProvider } from '../features/copilot';
import { AppShell } from './AppShell';

export const AppLayout = ({ children, mapBackground, foreground }) => (
  <MapProvider>
    <PageDataProvider>
      <NavigationProvider>
        <NavigationCountBootstrap />
        <LayoutProvider>
          <ConsoleCopilotProvider>
            <WalkthroughProvider>
            <div inert={Boolean(mapBackground)} aria-hidden={mapBackground?true:undefined} style={mapBackground?{position:"fixed",inset:0,visibility:"hidden",pointerEvents:"none"}:{display:"contents"}}>
              <AppShell routeLocation={mapBackground}>{children}</AppShell>
            </div>
            {foreground&&<div data-map-record-drill style={{position:"fixed",inset:0,zIndex:100,background:"hsl(var(--background))"}}><LayoutProvider><AppShell>{foreground}</AppShell></LayoutProvider></div>}
            </WalkthroughProvider>
          </ConsoleCopilotProvider>
        </LayoutProvider>
      </NavigationProvider>
    </PageDataProvider>
  </MapProvider>
);
