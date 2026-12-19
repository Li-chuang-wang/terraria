import type { PanzoomObject } from '@panzoom/panzoom';
import Panzoom from '@panzoom/panzoom';
import { useCallback, useEffect, useRef } from 'react';

// The +/- buttons keep panzoom's default gentle step.
const BUTTON_ZOOM_STEP = 0.3;
// Pinch zoom makes the step proportional to the current scale. Panzoom adds
// `distanceDelta * step / 80` to the scale, so with this value spreading the
// fingers by 80px adds ~80% of the current zoom, at any zoom level. A fixed
// step (panzoom's default 0.3) adds the same absolute amount every time and
// feels far too sluggish once zoomed in.
const PINCH_RELATIVE_STEP = 0.8;
const PINCH_STEP_MIN = 0.6;
const PINCH_STEP_MAX = 12;

export interface PanZoomControls {
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
  getScale: () => number;
}

export function usePanZoom(
  containerRef: React.RefObject<HTMLDivElement | null>,
  options?: { onPanZoomEnd?: (e: PointerEvent) => void },
) {
  const instanceRef = useRef<PanzoomObject | null>(null);

  const onPanZoomEnd = options;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const pz = Panzoom(el, {
      maxScale: 80,
      minScale: 1,
      step: PINCH_RELATIVE_STEP,
      cursor: 'default',
      // Touch: pan continues while two fingers pinch, so the map stays under
      // the fingers. touchAction is already 'none' by default, which stops
      // the browser from scrolling/zooming the page under the canvas.
      pinchAndPan: true,
      handleStartEvent: (e) => {
        // Keep the desktop behaviour of stopping the browser's default
        // drag/select, but do not stopPropagation so our own tap handling
        // still receives the pointer events.
        e.preventDefault();
      },
    });

    // Panzoom reads `options.step` on every move, so updating it when a
    // gesture starts makes the pinch sensitivity follow the current zoom.
    const handlePinchStart = () => {
      const step = Math.min(PINCH_STEP_MAX, Math.max(PINCH_STEP_MIN, pz.getScale() * PINCH_RELATIVE_STEP));
      pz.setOptions({ step });
    };
    el.addEventListener('panzoomstart', handlePinchStart);

    const handleWheel = (e: WheelEvent) => {
      const isTrackpad = e.deltaMode === 0 && Math.abs(e.deltaY) < 50;
      pz.zoomWithWheel(e, { step: isTrackpad ? 0.08 : 0.3 });
    };
    el.parentElement!.addEventListener('wheel', handleWheel, { passive: false });

    if (onPanZoomEnd) {
      el.addEventListener('panzoomend', onPanZoomEnd as EventListener);
    }

    instanceRef.current = pz;

    return () => {
      el.removeEventListener('panzoomstart', handlePinchStart);
      el.parentElement!.removeEventListener('wheel', handleWheel);
      if (onPanZoomEnd) {
        el.removeEventListener('panzoomend', onPanZoomEnd as EventListener);
      }
      pz.destroy();
      instanceRef.current = null;
    };
  }, [containerRef, onPanZoomEnd]);

  const zoomIn = useCallback(() => instanceRef.current?.zoomIn({ step: BUTTON_ZOOM_STEP }), []);
  const zoomOut = useCallback(() => instanceRef.current?.zoomOut({ step: BUTTON_ZOOM_STEP }), []);
  const reset = useCallback(() => instanceRef.current?.reset(), []);
  const getScale = useCallback(() => instanceRef.current?.getScale() ?? 1, []);

  // Untransformed size of the element. offsetWidth/offsetHeight round to whole CSS px,
  // which the zoom magnifies into an offset when the element's size is fractional.
  const getLayoutSize = useCallback(() => {
    const el = containerRef.current;
    if (!el) return { width: 0, height: 0 };
    const scale = instanceRef.current?.getScale() ?? 1;
    const rect = el.getBoundingClientRect();
    return { width: rect.width / scale, height: rect.height / scale };
  }, [containerRef]);

  const panToPoint = useCallback((elX: number, elY: number) => {
    const pz = instanceRef.current;
    const el = containerRef.current;
    if (!pz || !el) return;
    const scale = pz.getScale();
    const parent = el.parentElement!.getBoundingClientRect();
    const { width, height } = getLayoutSize();
    const cx = width / 2;
    const cy = height / 2;
    const panX = (parent.width / 2 - cx) / scale - elX + cx;
    const panY = (parent.height / 2 - cy) / scale - elY + cy;
    pz.pan(panX, panY, { force: true });
  }, [containerRef, getLayoutSize]);

  // After the element is resized by `factor`, keeps the same part of it at the parent's top-left.
  const scalePan = useCallback((factor: number) => {
    const pz = instanceRef.current;
    if (!pz) return;
    const { x, y } = pz.getPan();
    pz.pan(x * factor, y * factor, { force: true });
  }, []);

  return { zoomIn, zoomOut, reset, getScale, getLayoutSize, panToPoint, scalePan, instanceRef };
}
