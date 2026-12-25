import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getAccessibleNav } from '../../../config/navigation';
import { hospitalFleetParentPath } from '../../../config/navigation';
import { useAuth } from '../../../contexts/AuthContext';
import { useNavigation } from '../../../contexts/NavigationContext';
import { useLayout } from '../../../contexts/LayoutContext';
import { useTheme } from '../../../contexts/ThemeContext';
import {
  getActiveNavigationGroup,
  getAvatarToneClass,
  getIsBroad,
  normalizeNavigationPathname,
  projectIslandNavigation,
} from './islandNavigationModel';

export const useIslandNavigationController = () => {
  const { sidebarMode, setSidebarMode, isScrolledDown } = useLayout();
  const { isWideTablet } = useNavigation();
  const { profile, user, can } = useAuth();
  const { toggle, theme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [isHovered, setIsHovered] = useState(false);
  const [isFocusWithin, setIsFocusWithin] = useState(false);
  const [openGroups, setOpenGroups] = useState([]);
  const [moreOpen, setMoreOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const parentPath=hospitalFleetParentPath(location,profile?.role);
  const pathname = parentPath ? '/hospitals' : normalizeNavigationPathname(location.pathname);

  const accessibleNav = useMemo(
    () => getAccessibleNav(profile, can),
    [profile, can],
  );
  const presentedNav = useMemo(() => projectIslandNavigation(accessibleNav), [accessibleNav]);
  const isBroad = useMemo(
    () => getIsBroad({ sidebarMode, isHovered, isFocusWithin }),
    [sidebarMode, isHovered, isFocusWithin],
  );

  useEffect(() => {
    const activeGroup = getActiveNavigationGroup(accessibleNav, pathname);
    if (presentedNav.main.some(item => item.path === pathname)) return;
    if (activeGroup) { setOpenGroups([activeGroup]); setMoreOpen(true); }
  }, [pathname, accessibleNav, presentedNav]);

  const closeSmartReveal = () => {
    if (sidebarMode !== 'smart') return;
    setIsHovered(false);
    setIsFocusWithin(false);
  };

  const handleNavigate = (path) => {
    closeSmartReveal();
    navigate(path);
  };

  const handleBack = () => {
    closeSmartReveal();
    if(parentPath) navigate(parentPath); else navigate(-1);
  };

  const handleNavBlur = (event) => {
    const nextTarget = event.relatedTarget;
    if (!event.currentTarget.contains(nextTarget)) {
      closeSmartReveal();
    }
  };

  const handleNavKeyDown = (event) => {
    if (event.key === 'Tab' && sidebarMode === 'smart') {
      setIsHovered(false);
    }

    if (event.key === 'Escape') {
      closeSmartReveal();
    }
  };

  const handleSidebarModeSelect = (mode) => {
    setSidebarMode(mode);
    setTimeout(() => setConfigOpen(false), 200);
  };

  const toggleGroup = (groupId) => {
    setOpenGroups((previous) => previous.includes(groupId) ? [] : [groupId]);
  };

  return {
    accessibleNav,
    presentedNav,
    showCompactLabels: Boolean(isWideTablet),
    avatarToneClass: getAvatarToneClass(profile?.role),
    configOpen,
    handleBack,
    handleNavigate,
    handleNavBlur,
    handleNavKeyDown,
    handleSidebarModeSelect,
    isBroad,
    isNotHome: pathname !== '/',
    isScrolledDown,
    navWidth: isBroad ? 260 : 72,
    onNavFocus: () => setIsFocusWithin(true),
    onNavMouseEnter: () => setIsHovered(true),
    onNavMouseLeave: () => setIsHovered(false),
    openGroups,
    moreOpen,
    setMoreOpen,
    pathname,
    profile,
    setConfigOpen,
    sidebarMode,
    theme,
    toggleGroup,
    toggleTheme: toggle,
    user,
  };
};
