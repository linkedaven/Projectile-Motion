"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Returns a version number that bumps whenever the canvas is resized or web
 * fonts finish loading, so canvas painters can re-run even while paused.
 */
export function useCanvasEvents(ref: RefObject<HTMLCanvasElement | null>) {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setVersion((v) => v + 1));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  useEffect(() => {
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) setVersion((v) => v + 1);
    });
    return () => {
      active = false;
    };
  }, []);

  return version;
}
