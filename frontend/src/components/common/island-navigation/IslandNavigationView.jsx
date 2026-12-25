import React from 'react';
import { motion } from 'framer-motion';
import { MoreHorizontal } from 'lucide-react';
import { TooltipProvider } from '../../ui/tooltip';
import { IslandNavigationFooter } from './IslandNavigationFooter';
import { IslandNavigationHeader } from './IslandNavigationHeader';
import { IslandNavigationItem } from './IslandNavigationItem';
import { SidebarLayoutDialog } from './SidebarLayoutDialog';

export const IslandNavigationView = ({
  presentedNav,
  avatarToneClass,
  configOpen,
  handleBack,
  handleNavigate,
  handleNavBlur,
  handleNavKeyDown,
  handleSidebarModeSelect,
  isBroad,
  isNotHome,
  isScrolledDown,
  navWidth,
  onNavFocus,
  onNavMouseEnter,
  onNavMouseLeave,
  moreOpen,
  setMoreOpen,
  pathname,
  profile,
  setConfigOpen,
  sidebarMode,
  theme,
  toggleTheme,
  user,
}) => (
  <TooltipProvider delayDuration={0}>
    <motion.nav
      onMouseEnter={onNavMouseEnter}
      onMouseLeave={onNavMouseLeave}
      onFocus={onNavFocus}
      onBlur={handleNavBlur}
      onKeyDown={handleNavKeyDown}
      animate={{ width: navWidth, x: 0 }}
      transition={{ type: 'spring', stiffness: 250, damping: 28 }}
      className={`fixed left-0 top-0 bottom-0 z-50 flex flex-col backdrop-blur-sm ${isScrolledDown ? 'bg-background/70' : 'bg-background/30'}`}
      aria-label="Primary desktop"
      data-desktop-nav-shell="true"
      data-sidebar-presentation={isBroad ? "expanded" : "collapsed"}
      data-modal-chrome="true"
    >
      <IslandNavigationHeader
        isBroad={isBroad}
        isNotHome={isNotHome}
        onBack={handleBack}
      />

      <div className="flex-1 space-y-4 overflow-y-auto custom-scrollbar py-4 mt-4">
        <div className="space-y-1">
          {presentedNav.main.map((item) => (
            <IslandNavigationItem
              key={item.id}
              isBroad={isBroad}
              item={item}
              onNavigate={handleNavigate}
              pathname={pathname}
            />
          ))}
        </div>

        <div className="space-y-1">
          <div className="px-3">
            <button type="button" aria-label="More destinations" aria-expanded={moreOpen}
              aria-controls="island-navigation-overflow" onClick={()=>setMoreOpen(!moreOpen)}
              className={`flex min-h-11 w-full items-center rounded-button gap-2 ${!moreOpen && presentedNav.more.some(item=>item.path===pathname) ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/50"} ${isBroad ? 'px-3' : 'justify-center'}`}>
              <MoreHorizontal className="h-5 w-5 shrink-0"/>
              {isBroad && <span className="text-sm">More</span>}
            </button>
          </div>
          <div id="island-navigation-overflow" hidden={!moreOpen} className="space-y-2">
            {presentedNav.more.map(item => (
              <IslandNavigationItem key={item.id} item={item} isBroad={isBroad}
                onNavigate={handleNavigate} pathname={pathname}/>
            ))}
          </div>
        </div>
      </div>

      <IslandNavigationFooter
        showControls={moreOpen}
        avatarToneClass={avatarToneClass}
        configOpen={configOpen}
        isBroad={isBroad}
        onNavigate={handleNavigate}
        onOpenLayout={() => setConfigOpen(true)}
        onToggleTheme={toggleTheme}
        profile={profile}
        theme={theme}
        user={user}
      />

      <SidebarLayoutDialog
        onOpenChange={setConfigOpen}
        onSelectMode={handleSidebarModeSelect}
        open={configOpen}
        sidebarMode={sidebarMode}
      />
    </motion.nav>
  </TooltipProvider>
);
