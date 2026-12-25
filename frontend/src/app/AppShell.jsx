import React from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { ConsoleStartupOverlay } from '../components/common/ConsoleStartupOverlay';
import { IslandNavigation } from '../components/common/IslandNavigation';
import { ContextAwareFAB } from '../components/navigation/ContextAwareFAB';
import { DynamicBottomBar } from '../components/navigation/DynamicBottomBar';
import { ContextPanelShell } from '../components/navigation/ResponsiveSidebar';
import { MobileTodayAtlasLayer } from './TodayCanvas';
import { SmartFooter } from '../components/navigation/SmartFooter';
import { SmartHeader } from '../components/navigation/SmartHeader';
import { useLayout } from '../contexts/LayoutContext';
import { useNavigation } from '../contexts/NavigationContext';
import { PhoneNotificationProvider } from '../components/common/notification-center/PhoneNotificationContext';
import { shouldHideShellChrome } from './shellVisibility';
import {useShellKeyboardViewport} from './useShellKeyboardViewport';
import './mobileShell.css';

export const AppShell = ({ children }) => {
  const location = useLocation();
  const { isScrolledDown, sidebarWidth, pageShellConfig } = useLayout();
  const { isPhone, isTablet, isMobile, usesCompactNavigation } = useNavigation();
  const hideNav = shouldHideShellChrome(location.pathname);
  const isBleedPage = !hideNav && pageShellConfig?.bleed;
  const compactChrome=!hideNav&&isPhone;
  const todayCanvas=!hideNav&&(isPhone||isTablet)&&location.pathname==='/';
  const mapCanvas=compactChrome&&location.pathname==='/map';
  useShellKeyboardViewport(compactChrome);

  const shell = (
    <div data-app-shell={compactChrome?'compact':'standard'} data-tablet-shell={isTablet?(usesCompactNavigation?'dock':'rail'):undefined} className="relative h-screen w-full text-foreground overflow-hidden flex flex-col">
      {todayCanvas && <MobileTodayAtlasLayer />}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-button focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-foreground focus:shadow-[0_20px_64px_rgb(0_0_0/0.14)] focus:backdrop-blur-xl"
      >
        Skip to content
      </a>

      {!hideNav && <SmartHeader />}

      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {!hideNav && !usesCompactNavigation && (
          <div className="flex-none z-50">
            <IslandNavigation />
          </div>
        )}

        <main
          id="main-content"
          data-today-foreground={todayCanvas?true:undefined}
          data-compact-scrollport={compactChrome&&!mapCanvas?'true':undefined}
          className={`flex-1 min-h-0 ${todayCanvas ? "bg-transparent" : "bg-background dark:bg-background"} relative overflow-y-auto overflow-x-hidden scroll-smooth ${(isMobile || isBleedPage) ? 'no-scrollbar' : 'custom-scrollbar'} transition-all duration-300 ${!hideNav && !isPhone ? (usesCompactNavigation ? "pt-12 md:pt-16" : "pt-16") : ""}`}
        >
          <motion.div
            layout
            initial={false}
            animate={{
              paddingLeft: hideNav || usesCompactNavigation ? 0 : sidebarWidth + (isBleedPage ? 20 : 48),
              paddingRight: (usesCompactNavigation || isBleedPage) ? 0 : 48,
              paddingTop: (hideNav || usesCompactNavigation) ? 0 : (isBleedPage ? 0 : (isScrolledDown ? 0 : 16)),
              paddingBottom: hideNav || compactChrome ? 0 : 'calc(16px + var(--safe-bottom))',
            }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="relative z-10"
          >
            <div data-compact-scroll-content={compactChrome&&!mapCanvas?'true':undefined} className={(hideNav || isBleedPage || usesCompactNavigation) ? "" : "md:p-6"}>
              {children}
            </div>
          </motion.div>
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
  return (isPhone||isTablet)&&!hideNav?<PhoneNotificationProvider>{shell}</PhoneNotificationProvider>:shell;
};
