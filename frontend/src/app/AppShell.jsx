import React from 'react';
import { StandaloneMapScreen } from './StandaloneMapScreen';
import { useLocation } from 'react-router-dom';
import { ConsoleStartupOverlay } from '../components/common/ConsoleStartupOverlay';
import { ContextAwareFAB } from '../components/navigation/ContextAwareFAB';
import { DynamicBottomBar } from '../components/navigation/DynamicBottomBar';
import { ContextPanelShell } from '../components/navigation/ResponsiveSidebar';
import { MobileTodayAtlasLayer } from './TodayCanvas';
import { SmartFooter } from '../components/navigation/SmartFooter';
import { SmartHeader } from '../components/navigation/SmartHeader';
import { useLayout } from '../contexts/LayoutContext';
import { useNavigation } from '../contexts/NavigationContext';
import { normalizeShellPath, shouldHideShellChrome } from './shellVisibility';
import {useShellKeyboardViewport} from './useShellKeyboardViewport';
import {useAuth} from '../contexts/AuthContext';
import {checkRouteAccess} from '../config/routes';
import {isStablePhoneRoot} from '../config/mobileNavigation';
import {usePhoneStackScroll} from './usePhoneStackScroll';
import {useNativeRouteMotion} from './useNativeRouteMotion';
import './mobileShell.css';

export const AppShell = ({ children, routeLocation }) => {
  const actualLocation = useLocation();
  const location = routeLocation || actualLocation;
  const { isScrolledDown, sidebarWidth, pageShellConfig } = useLayout();
  const { isPhone, isTablet, isMobile, usesCompactNavigation } = useNavigation();
  const hideNav = shouldHideShellChrome(location.pathname);
  const isBleedPage = !hideNav && pageShellConfig?.bleed;
  const compactChrome=!hideNav&&isPhone;
  const {profile,can,user}=useAuth();
  const compactStack=!hideNav&&usesCompactNavigation&&!isStablePhoneRoot(location.pathname,profile?.role,profile?.provider_type,path=>checkRouteAccess(path,profile,can));
  const todayCanvas=!hideNav&&location.pathname==='/';
  const mapCanvas=compactChrome&&location.pathname==='/map';
  const standaloneMap=normalizeShellPath(location.pathname)==='/map';
  useShellKeyboardViewport(compactChrome&&!standaloneMap,location.pathname);
  const sceneScope=[user?.id,profile?.id,profile?.role,profile?.organization_id,profile?.provider_type].join('|');
  const scrollPort=usePhoneStackScroll(compactChrome&&!standaloneMap&&!routeLocation,location,sceneScope,!compactStack&&!["/search","/notifications"].includes(location.pathname));
  const scene=useNativeRouteMotion(compactChrome&&!standaloneMap&&!routeLocation,location,compactStack,sceneScope);

  if(standaloneMap) return <StandaloneMapScreen inactive={Boolean(routeLocation)}>{children}</StandaloneMapScreen>;

  const shell = (
    <div data-shared-canvas={!hideNav?true:undefined} data-app-shell={compactChrome?'compact':'standard'} data-phone-stack={compactChrome&&compactStack?true:undefined} data-compact-stack={compactStack?true:undefined} data-tablet-shell={isTablet?(usesCompactNavigation?'dock':'rail'):undefined} className="relative h-screen w-full text-foreground overflow-hidden flex flex-col">
      {!hideNav && <MobileTodayAtlasLayer today={todayCanvas} />}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-button focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-foreground focus:shadow-[0_20px_64px_rgb(0_0_0/0.14)] focus:backdrop-blur-xl"
      >
        Skip to content
      </a>

      {!hideNav && <SmartHeader />}

      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        <main
          ref={scrollPort} id="main-content"
          data-today-foreground={todayCanvas?true:undefined}
          data-compact-scrollport={compactChrome&&!mapCanvas?'true':undefined}
          className={`flex-1 min-h-0 ${!hideNav ? "bg-transparent" : "bg-background dark:bg-background"} relative overflow-y-auto overflow-x-hidden ${compactChrome ? "scroll-auto" : "scroll-smooth"} ${(isMobile || isBleedPage) ? 'no-scrollbar' : 'custom-scrollbar'} ${!hideNav && !isPhone ? (usesCompactNavigation ? "pt-12 md:pt-16" : "pt-16") : ""}`}
        >
          <div
            data-shell-content
            style={{
              paddingLeft: hideNav || usesCompactNavigation ? 0 : sidebarWidth + (isBleedPage ? 20 : 48),
              paddingRight: (hideNav || usesCompactNavigation || isBleedPage) ? 0 : 48,
              paddingTop: (hideNav || usesCompactNavigation) ? 0 : (isBleedPage ? 0 : (isScrolledDown ? 0 : 16)),
              paddingBottom: hideNav || compactChrome ? 0 : 'calc(16px + var(--safe-bottom))',
            }}
            className="relative z-10"
          >
            <div ref={scene} data-native-route-scene={compactChrome&&!mapCanvas?true:undefined} data-compact-scroll-content={compactChrome&&!mapCanvas?'true':undefined} className={(hideNav || isBleedPage || usesCompactNavigation) ? "" : "md:p-6"}>
              {children}
            </div>
          </div>
        </main>

        {!hideNav && (
          <div className="flex-none z-40">
            <ContextPanelShell />
          </div>
        )}
      </div>

      {!hideNav && (
        <>
          <SmartFooter />
          {!isTablet && !pageShellConfig?.hideFab && <ContextAwareFAB />}
          <DynamicBottomBar />
        </>
      )}

      <ConsoleStartupOverlay disabled={hideNav} />
    </div>
  );
  return shell;
};
