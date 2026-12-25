import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../ui/tooltip';
import { DockGlyph, hasDockGlyph } from '../../navigation/DockGlyph';

export const IslandNavigationItem = ({
  isBroad,
  isCentered = false,
  isSubItem = false,
  item,
  onNavigate,
  pathname,
}) => {
  const isActive = pathname === item.path;
  const iconOnly = !isBroad || isCentered;
  const iconClass = `w-5 h-5 flex-shrink-0 transition-transform duration-300 ${isActive ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground'}`;
  const buttonContent = (
    <button
      type="button"
      onClick={() => onNavigate(item.path)}
      className={`flex items-center h-10 rounded-icon transition-colors duration-200 relative overflow-hidden group ${isActive ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/50'} ${iconOnly ? 'w-10 justify-center' : `w-full ${isSubItem ? 'pl-9' : 'px-3'}`}`}
      aria-label={item.label}
      aria-current={isActive ? 'page' : undefined}
      data-desktop-nav-item={item.id}
      data-selection-style="surface"
      data-state={isActive ? 'active' : 'idle'}
    >
      {hasDockGlyph(item.path) ? <DockGlyph id={item.path} size={20} className={iconClass}/> : <item.icon className={iconClass} aria-hidden="true"/>}
      {isBroad && !isCentered && (
        <AnimatePresence>
          <motion.span
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="ml-3 text-sm font-normal truncate transition-colors duration-300"
            style={{ color: isActive ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))' }}
          >
            {item.label}
          </motion.span>
        </AnimatePresence>
      )}
    </button>
  );

  return (
    <div className={`relative flex items-center ${iconOnly ? 'w-full justify-center' : 'w-full'} px-3`}>
      {!isBroad ? (
        <Tooltip>
          <TooltipTrigger asChild>
            {buttonContent}
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={20} className="bg-foreground/35 backdrop-blur-md text-background rounded-pill px-4 py-2 font-bold tracking-wide shadow-xl">
            {item.label}
          </TooltipContent>
        </Tooltip>
      ) : buttonContent}
    </div>
  );
};
