import React from 'react';
import { WalkthroughProvider } from '../features/walkthrough/WalkthroughProvider';
import { LayoutProvider } from '../contexts/LayoutContext';
import { MapProvider } from '../contexts/MapContext';
import { NavigationProvider } from '../contexts/NavigationContext';
import { NavigationCountBootstrap } from '../contexts/NavigationCountBootstrap';
import { PageDataProvider } from '../contexts/PageDataContext';
import { ConsoleCopilotProvider } from '../features/copilot';
import { AppShell } from './AppShell';

export const AppLayout = ({ children }) => (
  <MapProvider>
    <PageDataProvider>
      <NavigationProvider>
        <NavigationCountBootstrap />
        <LayoutProvider>
          <ConsoleCopilotProvider>
            <WalkthroughProvider>
            <AppShell>
              {children}
            </AppShell>
            </WalkthroughProvider>
          </ConsoleCopilotProvider>
        </LayoutProvider>
      </NavigationProvider>
    </PageDataProvider>
  </MapProvider>
);
