import { useEffect, useState } from 'react';

/**
 * Detects a phone-sized / touch device at runtime (not just a CSS media
 * query) so that JS-only features -- pinch zoom, bottom action bar, compact
 * navbar -- are switched on for phones while desktops keep their layout.
 *
 * A coarse (touch) pointer is the main signal; a narrow viewport is used as
 * a fallback for desktop browsers with devtools device emulation, where
 * `pointer: coarse` may not be reported until a touch is emulated.
 */
function detectMobile(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const narrow = window.matchMedia('(max-width: 900px)').matches;
  return coarse && narrow;
}

export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(detectMobile);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const queries = [window.matchMedia('(pointer: coarse)'), window.matchMedia('(max-width: 900px)')];
    const update = () => { setIsMobile(detectMobile()); };
    for (const mq of queries) {
      mq.addEventListener('change', update);
    }
    window.addEventListener('orientationchange', update);
    window.addEventListener('resize', update);
    update();
    return () => {
      for (const mq of queries) {
        mq.removeEventListener('change', update);
      }
      window.removeEventListener('orientationchange', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return isMobile;
}

/**
 * On Android/iOS the soft keyboard shrinks the visual viewport. Exposes its
 * height (0 when the keyboard is hidden) and sets the `--app-vh` CSS variable
 * to the current visible height so full-height layouts shrink instead of
 * being covered by the keyboard.
 */
export function useVisualViewportHeight(): number {
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      const full = window.innerHeight;
      const kb = Math.max(0, full - vv.height - vv.offsetTop);
      // Ignore small changes caused by the browser URL bar showing/hiding.
      const next = kb > 80 ? Math.round(kb) : 0;
      setKeyboardHeight(prev => (prev === next ? prev : next));
      document.documentElement.style.setProperty('--app-vh', `${Math.round(vv.height)}px`);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);

  return keyboardHeight;
}
