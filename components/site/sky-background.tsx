"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { onPreloaded } from "@/components/site/preloader-signal";

const POSTER_SRC = "/bg/sky-poster.jpg";
const VIDEO_DESKTOP_SRC = "/bg/sky-desktop.mp4";
const VIDEO_MOBILE_SRC = "/bg/sky-mobile.mp4";

// Tailwind's md breakpoint is 48rem (768px). Below it we use the mobile video.
const MOBILE_QUERY = "(max-width: 47.99rem)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

// Pages whose own opaque 3D scene fills the whole screen. The sky is hidden
// under them, so its video and meteors pause there to free the GPU.
const COVERED_PATHS = new Set(["/orrery", "/orbit-live"]);

// The video plays slower than recorded so the sky drifts instead of rushing.
const PLAYBACK_RATE = 0.6;

// One meteor at a time, every 4–9 s, so each one is a small surprise.
const MAX_METEORS = 1;
const GAP_MIN_S = 4;
const GAP_MAX_S = 9;
// Base heading (degrees below horizontal) and how far each meteor may wander.
const BASE_ANGLE_DEG = 32;
const ANGLE_JITTER_DEG = 7;

interface Meteor {
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  speed: number;
  length: number;
  width: number;
  age: number;
  life: number;
  delay: number;
}

type Rgb = [number, number, number];

function readCssColor(varName: string, fallback: Rgb): Rgb {
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const ctx = probe.getContext("2d");
  if (!ctx) return fallback;
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
  if (!raw) return fallback;
  ctx.fillStyle = raw;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

function rgba([r, g, b]: Rgb, a: number): string {
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, a))})`;
}

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * One fixed space background for every page: a looping sky video, an ink
 * overlay for readability, and a canvas of shooting stars on top.
 * Reduced motion shows the poster only, with no video and no meteors.
 * The poster is a preloaded image that paints at once; the video sits on top
 * and fades in only once it is actually playing.
 */
export function SkyBackground() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const covered = COVERED_PATHS.has(usePathname());
  const coveredRef = useRef(covered);
  // Set by the effects below; called when the page starts or stops covering the sky.
  const applyVideoRef = useRef<() => void>(() => {});
  const applyMeteorsRef = useRef<() => void>(() => {});

  useEffect(() => {
    coveredRef.current = covered;
    applyVideoRef.current();
    applyMeteorsRef.current();
  }, [covered]);

  // Video: pick the source from matchMedia, poster only under reduced motion.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    video.defaultMuted = true;
    video.defaultPlaybackRate = PLAYBACK_RATE;
    video.playbackRate = PLAYBACK_RATE;

    // Changing src resets the rate, so set it again once the new file loads.
    const keepRate = () => {
      video.playbackRate = PLAYBACK_RATE;
    };
    video.addEventListener("loadedmetadata", keepRate);

    // Fade the video in over the poster once frames are really playing.
    const onPlaying = () => setVideoReady(true);
    video.addEventListener("playing", onPlaying);

    const mqMobile = window.matchMedia(MOBILE_QUERY);
    const mqReduced = window.matchMedia(REDUCED_MOTION_QUERY);

    const apply = () => {
      if (coveredRef.current && !mqReduced.matches) {
        video.pause();
        return;
      }
      // Reduced motion, or a phone in data-saver mode: keep the still poster.
      const saveData = Boolean(
        (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
      );
      if (mqReduced.matches || saveData) {
        setVideoReady(false);
        video.pause();
        if (video.getAttribute("src")) {
          video.removeAttribute("src");
          video.load();
        }
        return;
      }

      const wanted = mqMobile.matches ? VIDEO_MOBILE_SRC : VIDEO_DESKTOP_SRC;
      if (video.getAttribute("src") !== wanted) {
        video.src = wanted;
      }
      video.playbackRate = PLAYBACK_RATE;
      const promise = video.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(() => {
          // Autoplay can be refused; the poster stays visible.
        });
      }
    };

    apply();
    applyVideoRef.current = apply;
    mqMobile.addEventListener("change", apply);
    mqReduced.addEventListener("change", apply);

    return () => {
      video.removeEventListener("loadedmetadata", keepRate);
      video.removeEventListener("playing", onPlaying);
      mqMobile.removeEventListener("change", apply);
      mqReduced.removeEventListener("change", apply);
      applyVideoRef.current = () => {};
    };
  }, []);

  // Meteors: one at a time, thin and quick, 4–9 s apart, slight random angle.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mqReduced = window.matchMedia(REDUCED_MOTION_QUERY);
    const starlight = readCssColor("--starlight", [255, 255, 255]);
    const lilac = readCssColor("--twilight-lilac", [182, 154, 216]);

    let width = 0;
    let height = 0;
    const meteors: Meteor[] = [];
    let nextShower = rand(GAP_MIN_S, GAP_MAX_S);
    let lastTime = 0;
    let raf = 0;
    // Between meteors nothing is drawn, so the loop sleeps on a timer instead
    // of clearing a full-screen canvas every frame.
    let idle = 0;

    const resize = () => {
      // On phones the address bar showing or hiding fires resize with only a
      // small height change; keep the canvas as it is then instead of
      // reallocating it mid-scroll.
      if (
        width === window.innerWidth &&
        height > 0 &&
        Math.abs(window.innerHeight - height) < 140
      ) {
        return;
      }
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnMeteor = () => {
      // Smaller streaks on small screens.
      const scale = Math.min(1, Math.max(0.6, Math.min(width, height) / 900));
      // Mostly one heading (down and to the right) with a slight random tilt.
      const angle =
        rand(BASE_ANGLE_DEG - ANGLE_JITTER_DEG, BASE_ANGLE_DEG + ANGLE_JITTER_DEG) *
        (Math.PI / 180);

      meteors.push({
        x: rand(0.05, 0.75) * width,
        y: rand(0.02, 0.45) * height,
        dirX: Math.cos(angle),
        dirY: Math.sin(angle),
        speed: rand(1500, 2100) * scale,
        length: rand(60, 110) * scale,
        width: rand(0.6, 0.95),
        age: 0,
        life: rand(0.35, 0.55),
        delay: 0,
      });
    };

    const spawnShower = () => {
      if (meteors.length < MAX_METEORS) spawnMeteor();
    };

    const drawMeteor = (m: Meteor) => {
      const t = m.age / m.life;
      // Quick fade in, slower fade out.
      const fadeIn = Math.min(1, t / 0.12);
      const fadeOut = t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1;
      const alpha = fadeIn * fadeOut;
      if (alpha <= 0) return;

      const travelled = m.speed * m.age;
      const tail = Math.min(m.length, travelled);
      const headX = m.x + m.dirX * travelled;
      const headY = m.y + m.dirY * travelled;
      const tailX = headX - m.dirX * tail;
      const tailY = headY - m.dirY * tail;

      ctx.lineCap = "round";

      // Soft glow under the streak.
      const glow = ctx.createLinearGradient(headX, headY, tailX, tailY);
      glow.addColorStop(0, rgba(lilac, 0.28 * alpha));
      glow.addColorStop(1, rgba(lilac, 0));
      ctx.strokeStyle = glow;
      ctx.lineWidth = m.width * 5;
      ctx.beginPath();
      ctx.moveTo(headX, headY);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      // Thin bright core with a fading tail.
      const core = ctx.createLinearGradient(headX, headY, tailX, tailY);
      core.addColorStop(0, rgba(starlight, 0.95 * alpha));
      core.addColorStop(0.3, rgba(starlight, 0.55 * alpha));
      core.addColorStop(1, rgba(starlight, 0));
      ctx.strokeStyle = core;
      ctx.lineWidth = m.width;
      ctx.beginPath();
      ctx.moveTo(headX, headY);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      // Glowing head.
      const headR = m.width * 4;
      const head = ctx.createRadialGradient(headX, headY, 0, headX, headY, headR);
      head.addColorStop(0, rgba(starlight, 0.9 * alpha));
      head.addColorStop(1, rgba(starlight, 0));
      ctx.fillStyle = head;
      ctx.beginPath();
      ctx.arc(headX, headY, headR, 0, Math.PI * 2);
      ctx.fill();
    };

    const frame = (now: number) => {
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
      lastTime = now;

      nextShower -= dt;
      if (nextShower <= 0) {
        spawnShower();
        nextShower = rand(GAP_MIN_S, GAP_MAX_S);
      }

      ctx.clearRect(0, 0, width, height);
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        if (m.delay > 0) {
          m.delay -= dt;
          continue;
        }
        m.age += dt;
        if (m.age >= m.life) {
          meteors.splice(i, 1);
          continue;
        }
        drawMeteor(m);
      }

      if (meteors.length === 0) {
        raf = 0;
        const wait = nextShower;
        idle = window.setTimeout(() => {
          idle = 0;
          nextShower = 0;
          lastTime = 0;
          raf = requestAnimationFrame(frame);
        }, wait * 1000);
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (raf || idle || mqReduced.matches || document.hidden || coveredRef.current) return;
      lastTime = 0;
      raf = requestAnimationFrame(frame);
    };

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (idle) window.clearTimeout(idle);
      idle = 0;
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    const onMotionChange = () => {
      if (mqReduced.matches) {
        stop();
        meteors.length = 0;
        ctx.clearRect(0, 0, width, height);
      } else {
        start();
      }
    };

    resize();
    window.addEventListener("resize", resize);
    // Meteors wait until the preloader has left.
    const cancelWait = onPreloaded(() => {
      document.addEventListener("visibilitychange", onVisibility);
      mqReduced.addEventListener("change", onMotionChange);
      applyMeteorsRef.current = () => {
        if (coveredRef.current) {
          stop();
          meteors.length = 0;
          ctx.clearRect(0, 0, width, height);
        } else {
          start();
        }
      };
      start();
    });

    return () => {
      cancelWait();
      stop();
      applyMeteorsRef.current = () => {};
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      mqReduced.removeEventListener("change", onMotionChange);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Slight blur, lower saturation and a small scale so the blurred
          edges stay off screen: a calm sky, not a busy photo. The playing
          video skips the blur: a CSS blur on video is redone every frame and
          makes every glass panel above it re-blur too. */}
      <Image
        src={POSTER_SRC}
        alt=""
        fill
        preload
        sizes="100vw"
        className="scale-[1.04] object-cover blur-[2px] saturate-[0.65]"
      />
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        tabIndex={-1}
        className={`absolute inset-0 h-full w-full scale-[1.04] object-cover saturate-[0.65] transition-opacity duration-700 ease-out motion-reduce:transition-none ${
          videoReady ? "opacity-100" : "opacity-0"
        }`}
      />
      {/* Ink gradient: darker at the top and bottom, lighter in the middle. */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,var(--sky-overlay-edge)_0%,var(--sky-overlay-mid)_38%,var(--sky-overlay-mid)_62%,var(--sky-overlay-edge)_100%)]" />
      {/* Soft vignette at the edges. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_120%_90%_at_50%_50%,transparent_55%,var(--sky-vignette)_100%)]" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
