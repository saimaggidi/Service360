import * as React from "react";

const MOBILE_BREAKPOINT = 768;
const DESKTOP_BREAKPOINT = 1024;

export interface NavigationViewportMode {
  isMobile: boolean;
  isTabletPortrait: boolean;
  isTabletLandscape: boolean;
  isDesktop: boolean;
  /** True on Mobile (< 768px) or Tablet Portrait (768px–1023px portrait) where navigation uses a drawer */
  usesDrawer: boolean;
}

function getNavigationMode(): NavigationViewportMode {
  if (typeof window === "undefined") {
    return {
      isMobile: false,
      isTabletPortrait: false,
      isTabletLandscape: false,
      isDesktop: true,
      usesDrawer: false,
    };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const isMobile = width < MOBILE_BREAKPOINT;
  const isTablet = width >= MOBILE_BREAKPOINT && width < DESKTOP_BREAKPOINT;
  const isPortrait = height >= width;
  const isTabletPortrait = isTablet && isPortrait;
  const isTabletLandscape = isTablet && !isPortrait;
  const isDesktop = width >= DESKTOP_BREAKPOINT;

  return {
    isMobile,
    isTabletPortrait,
    isTabletLandscape,
    isDesktop,
    usesDrawer: isMobile || isTabletPortrait,
  };
}

export function useNavigationMode(): NavigationViewportMode {
  const [mode, setMode] = React.useState<NavigationViewportMode>(() => getNavigationMode());

  React.useEffect(() => {
    const update = () => setMode(getNavigationMode());
    const mobileMql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const desktopMql = window.matchMedia(`(min-width: ${DESKTOP_BREAKPOINT}px)`);
    const orientationMql = window.matchMedia("(orientation: portrait)");

    mobileMql.addEventListener("change", update);
    desktopMql.addEventListener("change", update);
    orientationMql.addEventListener("change", update);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    update();

    return () => {
      mobileMql.removeEventListener("change", update);
      desktopMql.removeEventListener("change", update);
      orientationMql.removeEventListener("change", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  return mode;
}

export function useIsMobile() {
  const { isMobile } = useNavigationMode();
  return isMobile;
}
