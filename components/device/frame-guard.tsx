"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export const FRAME_BREAKPOINT = 520;

/**
 * On a computer, every page is shown inside the iPhone frame at "/". A page
 * opened directly at top level (a bookmark or refresh) is moved into the frame
 * at the same path. Phones and automated test browsers use the app directly.
 */
export function FrameGuard() {
  const pathname = usePathname();
  useEffect(() => {
    if (window.self !== window.top) return;
    if (navigator.webdriver) return;
    if (pathname === "/" || window.innerWidth <= FRAME_BREAKPOINT) return;
    window.location.replace(`/?screen=${encodeURIComponent(pathname + window.location.search)}`);
  }, [pathname]);
  return null;
}
