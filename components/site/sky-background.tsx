"use client";

import { useEffect, useRef } from "react";

const POSTER_SRC = "/bg/sky-poster.jpg";
const VIDEO_DESKTOP_SRC = "/bg/sky-desktop.mp4";
const VIDEO_MOBILE_SRC = "/bg/sky-mobile.mp4";

// Tailwind's md breakpoint is 48rem (768px). Below it we use the mobile video.
const MOBILE_QUERY = "(max-width: 47.99rem)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const MAX_METEORS = 3;
const GAP_MIN_S = 2;
const GAP_MAX_S = 6;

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
 */
export function SkyBackground() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Video: pick the source from matchMedia, poster only under reduced motion.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    video.defaultMuted = true;

    const mqMobile = window.matchMedia(MOBILE_QUERY);
    const mqReduced = window.matchMedia(REDUCED_MOTION_QUERY);

    const apply = () => {
      if (mqReduced.matches) {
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
      const promise = video.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(() => {
          // Autoplay can be refused; the poster stays visible.
        });
      }
    };

    apply();
    mqMobile.addEventListener("change", apply);
    mqReduced.addEventListener("change", apply);

    return () => {
      mqMobile.removeEventListener("change", apply);
      mqReduced.removeEventListener("change", apply);
    };
  }, []);

  // Meteors: 1–3 at a time, random diagonal paths, 2–6 s between showers.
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
    let nextShower = rand(GAP_MIN_S, GAP_MAX_S) * 0.5;
    let lastTime = 0;
    let raf = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnMeteor = (delay: number) => {
      // Smaller streaks on small screens.
      const scale = Math.min(1, Math.max(0.6, Math.min(width, height) / 900));
      const leftToRight = Math.random() < 0.5;
      // Diagonal, heading down: 20°–50° below the horizontal.
      const angle = rand(20, 50) * (Math.PI / 180);
      const dirX = Math.cos(angle) * (leftToRight ? 1 : -1);
      const dirY = Math.sin(angle);

      meteors.push({
        x: leftToRight ? rand(-0.05, 0.7) * width : rand(0.3, 1.05) * width,
        y: rand(-0.05, 0.55) * height,
        dirX,
        dirY,
        speed: rand(650, 1150) * scale,
        length: rand(140, 260) * scale,
        width: rand(1, 1.6),
        age: 0,
        life: rand(0.7, 1.3),
        delay,
      });
    };

    const spawnShower = () => {
      const roll = Math.random();
      const count = roll < 0.6 ? 1 : roll < 0.9 ? 2 : 3;
      const room = MAX_METEORS - meteors.length;
      for (let i = 0; i < Math.min(count, room); i++) {
        spawnMeteor(i === 0 ? 0 : rand(0.1, 0.6));
      }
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
      glow.addColorStop(0, rgba(lilac, 0.35 * alpha));
      glow.addColorStop(1, rgba(lilac, 0));
      ctx.strokeStyle = glow;
      ctx.lineWidth = m.width * 4;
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
      const headR = m.width * 3.2;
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

      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (raf || mqReduced.matches || document.hidden) return;
      lastTime = 0;
      raf = requestAnimationFrame(frame);
    };

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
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
    document.addEventListener("visibilitychange", onVisibility);
    mqReduced.addEventListener("change", onMotionChange);
    start();

    return () => {
      stop();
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
      <video
        ref={videoRef}
        poster={POSTER_SRC}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        tabIndex={-1}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-[var(--sky-overlay)]" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
