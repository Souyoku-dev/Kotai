/**
 * A tiny signal for "the preloader has left". The preloader sets
 * data-preloaded on <html> and fires PRELOADED_EVENT; heavy work such as
 * Lenis and the meteors waits for it so the first frames stay smooth.
 */
export const PRELOADED_EVENT = "kotai:preloaded";

export function markPreloaded() {
  if (document.documentElement.dataset.preloaded === "1") return;
  document.documentElement.dataset.preloaded = "1";
  window.dispatchEvent(new Event(PRELOADED_EVENT));
}

/** Runs cb once the preloader has left (at once if it already has). */
export function onPreloaded(cb: () => void): () => void {
  if (document.documentElement.dataset.preloaded === "1") {
    cb();
    return () => {};
  }
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    window.removeEventListener(PRELOADED_EVENT, run);
    window.clearTimeout(safety);
    cb();
  };
  window.addEventListener(PRELOADED_EVENT, run);
  // Never wait longer than the preloader's hard cap.
  const safety = window.setTimeout(run, 1600);
  return () => {
    done = true;
    window.removeEventListener(PRELOADED_EVENT, run);
    window.clearTimeout(safety);
  };
}
