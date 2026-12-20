"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { onPreloaded } from "@/components/site/preloader-signal";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Site-wide smooth scrolling with Lenis, mounted once in the root layout.
 * It smooths the window's scroll only: nested scroll areas (chart overlay,
 * Explore lightbox and filters, the Ask page's chart tiles) keep their native
 * scroll, and Lenis pauses while a dialog locks the page with
 * body overflow: hidden. Under prefers-reduced-motion Lenis is not started.
 * It starts only once the preloader has left, so the first frames stay smooth.
 */
export function SmoothScroll() {
  useEffect(() => {
    const mqReduced = window.matchMedia(REDUCED_MOTION_QUERY);
    let lenis: Lenis | null = null;
    let observer: MutationObserver | null = null;

    const syncLock = () => {
      if (!lenis) return;
      if (document.body.style.overflow === "hidden") lenis.stop();
      else lenis.start();
    };

    const start = () => {
      if (lenis) return;
      lenis = new Lenis({
        autoRaf: true,
        lerp: 0.1,
        allowNestedScroll: true,
        anchors: true,
        stopInertiaOnNavigate: true,
      });
      observer = new MutationObserver(syncLock);
      observer.observe(document.body, { attributes: true, attributeFilter: ["style"] });
      syncLock();
    };

    const stop = () => {
      observer?.disconnect();
      observer = null;
      lenis?.destroy();
      lenis = null;
    };

    const apply = () => {
      if (mqReduced.matches) stop();
      else start();
    };

    const cancelWait = onPreloaded(() => {
      apply();
      mqReduced.addEventListener("change", apply);
    });
    return () => {
      cancelWait();
      mqReduced.removeEventListener("change", apply);
      stop();
    };
  }, []);

  return null;
}
