"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";

// TODO: Replace with "/hero.mp4" once public/hero.mp4 is added to the repo.
const HERO_VIDEO_SRC =
  "https://media.kolpusites.com/earth/earth_compressed.mp4";

const SEAM_MAX_OPACITY = 0.38;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function VideoHero() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const seamRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const video = videoRef.current;
    const seam = seamRef.current;
    if (!video || !seam) return;

    video.muted = true;
    video.defaultMuted = true;

    if (shouldReduceMotion) {
      video.pause();
      seam.style.opacity = "0";
      return;
    }

    const safePlay = () => {
      const promise = video.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(() => {
          // Ignore autoplay rejections.
        });
      }
    };

    const handleCanPlay = () => {
      safePlay();
    };

    const handleEnded = () => {
      video.currentTime = 0;
      safePlay();
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && video.paused) {
        safePlay();
      }
    };

    safePlay();
    video.addEventListener("canplay", handleCanPlay);
    video.addEventListener("ended", handleEnded);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let rafId = 0;
    const updateSeam = () => {
      const { duration, currentTime } = video;
      let opacity = 0;

      if (Number.isFinite(duration) && duration > 0) {
        const fadeWindow = Math.min(0.35, duration * 0.08);
        const remaining = duration - currentTime;

        if (remaining < fadeWindow) {
          const t = 1 - Math.max(0, remaining) / fadeWindow;
          opacity = SEAM_MAX_OPACITY * t * t;
        } else if (currentTime < fadeWindow) {
          const t = 1 - Math.max(0, currentTime) / fadeWindow;
          opacity = SEAM_MAX_OPACITY * t * t;
        }
      }

      seam.style.opacity = String(opacity);
      rafId = window.requestAnimationFrame(updateSeam);
    };

    rafId = window.requestAnimationFrame(updateSeam);

    return () => {
      window.cancelAnimationFrame(rafId);
      seam.style.opacity = "0";
      video.removeEventListener("canplay", handleCanPlay);
      video.removeEventListener("ended", handleEnded);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [shouldReduceMotion]);

  return (
    <section
      aria-label="KŌTAI hero"
      className="relative flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-[var(--ink)]"
    >
      <video
        ref={videoRef}
        src={HERO_VIDEO_SRC}
        autoPlay={!shouldReduceMotion}
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        className="absolute inset-0 h-full w-full object-cover opacity-100"
      />

      <div
        ref={seamRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-black opacity-0"
      />

      <div className="relative z-[2] flex w-full max-w-[900px] flex-col items-center px-6 pt-[100px] text-center max-sm:px-5 max-sm:pt-[88px] max-sm:pb-[56px]">
        <h1
          className="text-[clamp(46px,8vw,104px)] font-normal leading-[0.94] tracking-[-0.045em] text-[var(--starlight)] normal-case"
          style={{
            fontFamily: "var(--font-display), sans-serif",
            textShadow:
              "0 8px 60px rgba(0, 0, 0, 0.8), 0 2px 6px rgba(0, 0, 0, 0.65)",
          }}
        >
          <motion.span
            className="block"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.76, delay: 0.09, ease: EASE_OUT }}
          >
            From your city
          </motion.span>
          <motion.span
            className="block"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.76, delay: 0.18, ease: EASE_OUT }}
          >
            to the cosmos.
          </motion.span>
        </h1>

        <motion.p
          initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease: EASE_OUT }}
          className="mt-[22px] max-w-[620px] font-sans text-[clamp(15px,1.5vw,19px)] leading-[1.5] text-[var(--starlight)]"
          style={{
            textShadow: "0 3px 22px rgba(0, 0, 0, 0.7)",
          }}
        >
          An AI team that turns NASA and ISRO data into answers you can trust.
        </motion.p>

        <motion.div
          initial={
            shouldReduceMotion ? false : { opacity: 0, y: 10, scale: 0.965 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.64, delay: 0.4, ease: EASE_OUT }}
          className="mt-[34px] flex flex-wrap items-center justify-center gap-4 max-sm:w-full"
        >
          <Link
            href="/ask"
            className="inline-flex items-center justify-center rounded-[14px] bg-[var(--starlight)] px-[34px] py-[15px] text-[17px] font-semibold text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--twilight-lilac)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none max-sm:flex-1 max-sm:px-4 max-sm:whitespace-nowrap"
          >
            Ask KŌTAI
          </Link>
          <Link
            href="/how-it-works"
            className="inline-flex items-center justify-center rounded-[14px] border border-white/40 bg-[color-mix(in_srgb,var(--ink)_45%,transparent)] px-[34px] py-[15px] text-[17px] font-semibold text-[var(--starlight)] transition-colors duration-200 hover:bg-white/14 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none max-sm:flex-1 max-sm:px-4 max-sm:whitespace-nowrap"
          >
            How it works
          </Link>
        </motion.div>
      </div>

      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.7, delay: 0.52, ease: EASE_OUT }}
        className="absolute bottom-[54px] left-1/2 z-[2] -translate-x-1/2 whitespace-nowrap rounded-[16px] border border-white/18 bg-[color-mix(in_srgb,var(--ink)_45%,transparent)] px-[34px] py-[13px] text-[clamp(15px,1.5vw,20px)] text-[var(--starlight)] max-sm:bottom-[34px] max-[380px]:text-[14px]"
      >
        Every number, verified.
      </motion.div>
    </section>
  );
}
