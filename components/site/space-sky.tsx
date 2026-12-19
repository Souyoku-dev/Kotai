"use client";

import { useEffect, useRef } from "react";

interface Star {
  x: number;
  y: number;
  r: number;
  layer: 0 | 1 | 2;
  alpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  glow: boolean;
}

interface Streak {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  length: number;
  isMeteor: boolean;
}

function parseCssToRgb(varName: string): [number, number, number] {
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const ctx = probe.getContext("2d");
  if (!ctx) return [119, 115, 199];
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
  if (!raw) return [119, 115, 199];
  ctx.fillStyle = raw;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

function rgba([r, g, b]: [number, number, number], a: number): string {
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function SpaceSky() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = mqReduced.matches;

    const violetDusk = parseCssToRgb("--violet-dusk");
    const twilightLilac = parseCssToRgb("--twilight-lilac");
    const duskBlue = parseCssToRgb("--dusk-blue");
    const horizonPink = parseCssToRgb("--horizon-pink");
    const lastLight = parseCssToRgb("--last-light");
    const starlight = parseCssToRgb("--starlight");

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const stars: Star[] = [];
    const buildStars = () => {
      stars.length = 0;
      const total = Math.min(260, Math.max(130, Math.round((width * height) / 5600)));
      for (let i = 0; i < total; i++) {
        const roll = Math.random();
        const layer: 0 | 1 | 2 = roll < 0.62 ? 0 : roll < 0.9 ? 1 : 2;
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r:
            layer === 0
              ? 0.55 + Math.random() * 0.6
              : layer === 1
                ? 0.95 + Math.random() * 0.75
                : 1.45 + Math.random() * 1.15,
          layer,
          alpha:
            layer === 0
              ? 0.25 + Math.random() * 0.35
              : layer === 1
                ? 0.45 + Math.random() * 0.4
                : 0.7 + Math.random() * 0.3,
          twinkleSpeed: 0.4 + Math.random() * 1.4,
          twinklePhase: Math.random() * Math.PI * 2,
          glow: layer === 2 && Math.random() > 0.35,
        });
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
    };

    resize();
    window.addEventListener("resize", resize);

    const clouds = [
      // Largest purple leading cloud
      {
        cx: 0.38,
        cy: 0.42,
        rx: 0.48,
        ry: 0.36,
        driftX: 0.045,
        driftY: 0.025,
        period: 88,
        phase: 0.2,
        color: violetDusk,
        alpha: 0.3,
      },
      // Second wispy lilac cloud
      {
        cx: 0.72,
        cy: 0.32,
        rx: 0.38,
        ry: 0.3,
        driftX: -0.04,
        driftY: 0.03,
        period: 106,
        phase: 1.8,
        color: twilightLilac,
        alpha: 0.22,
      },
      // Smaller deep dusk-blue cloud
      {
        cx: 0.2,
        cy: 0.72,
        rx: 0.34,
        ry: 0.28,
        driftX: 0.03,
        driftY: -0.025,
        period: 76,
        phase: 3.1,
        color: duskBlue,
        alpha: 0.26,
      },
      // Small warm nebula core (horizon-pink + hint of last-light)
      {
        cx: 0.62,
        cy: 0.62,
        rx: 0.22,
        ry: 0.18,
        driftX: -0.028,
        driftY: -0.02,
        period: 68,
        phase: 4.5,
        color: horizonPink,
        alpha: 0.2,
        coreColor: lastLight,
      },
    ];

    const streaks: Streak[] = [];
    let nextShootingStar = 6 + Math.random() * 6; // 6-12s
    let nextMeteor = 30 + Math.random() * 15; // 30-45s
    let elapsed = 0;
    let lastTime = performance.now();
    let raf = 0;
    let isHidden = document.hidden;

    const spawnStreak = (isMeteor: boolean) => {
      const angle = (isMeteor ? 0.22 : 0.18) + Math.random() * 0.22; // shallow angle
      const speed = isMeteor
        ? 260 + Math.random() * 90
        : 520 + Math.random() * 200;
      const startX = -60 + Math.random() * (width * 0.65);
      const startY = Math.random() * (height * 0.45);
      streaks.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: isMeteor ? 2.1 + Math.random() * 0.7 : 0.85 + Math.random() * 0.4,
        length: isMeteor ? 220 : 120 + Math.random() * 60,
        isMeteor,
      });
    };

    const draw = (t: number, dt: number) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Soft wispy nebula clouds (purple leading)
      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        const wave = reducedMotion ? 0 : (t / c.period) * Math.PI * 2 + c.phase;
        const x = (c.cx + Math.sin(wave) * c.driftX) * width;
        const y = (c.cy + Math.cos(wave * 0.85) * c.driftY) * height;
        const r = Math.max(width * c.rx, height * c.ry);

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, (height * c.ry) / Math.max(1, width * c.rx));
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        if (c.coreColor) {
          g.addColorStop(0, rgba(c.coreColor, c.alpha * 1.15));
          g.addColorStop(0.28, rgba(c.color, c.alpha * 0.9));
          g.addColorStop(0.62, rgba(c.color, c.alpha * 0.34));
          g.addColorStop(1, rgba(c.color, 0));
        } else {
          g.addColorStop(0, rgba(c.color, c.alpha));
          g.addColorStop(0.45, rgba(c.color, c.alpha * 0.48));
          g.addColorStop(1, rgba(c.color, 0));
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. Three-layer starfield with gentle twinkle and very slow scroll parallax
      const scrollY = window.scrollY || 0;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const parallax = s.layer === 0 ? 0.025 : s.layer === 1 ? 0.055 : 0.095;
        let py = (s.y - scrollY * parallax) % height;
        if (py < 0) py += height;

        const twinkle = reducedMotion
          ? 1
          : 0.72 + 0.28 * Math.sin(t * s.twinkleSpeed + s.twinklePhase);
        const a = s.alpha * twinkle;

        if (s.glow) {
          const glowR = s.r * 5.2;
          const sg = ctx.createRadialGradient(s.x, py, 0, s.x, py, glowR);
          sg.addColorStop(0, rgba(starlight, a * 0.55));
          sg.addColorStop(0.45, rgba(twilightLilac, a * 0.16));
          sg.addColorStop(1, rgba(twilightLilac, 0));
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(s.x, py, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = rgba(starlight, a);
        ctx.beginPath();
        ctx.arc(s.x, py, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Shooting stars & rare warm meteors (disabled under reduced motion)
      if (!reducedMotion) {
        nextShootingStar -= dt;
        if (nextShootingStar <= 0) {
          spawnStreak(false);
          nextShootingStar = 6 + Math.random() * 6;
        }

        nextMeteor -= dt;
        if (nextMeteor <= 0) {
          spawnStreak(true);
          nextMeteor = 30 + Math.random() * 15;
        }

        for (let i = streaks.length - 1; i >= 0; i--) {
          const st = streaks[i];
          st.life += dt;
          if (st.life >= st.maxLife) {
            streaks.splice(i, 1);
            continue;
          }
          st.x += st.vx * dt;
          st.y += st.vy * dt;

          const progress = st.life / st.maxLife;
          const fade = Math.sin(progress * Math.PI);
          const mag = Math.hypot(st.vx, st.vy) || 1;
          const dx = (st.vx / mag) * st.length;
          const dy = (st.vy / mag) * st.length;

          const grad = ctx.createLinearGradient(st.x, st.y, st.x - dx, st.y - dy);
          if (st.isMeteor) {
            grad.addColorStop(0, rgba(starlight, 0.95 * fade));
            grad.addColorStop(0.25, rgba(lastLight, 0.85 * fade));
            grad.addColorStop(0.6, rgba(horizonPink, 0.45 * fade));
            grad.addColorStop(1, rgba(horizonPink, 0));
          } else {
            grad.addColorStop(0, rgba(starlight, 0.85 * fade));
            grad.addColorStop(0.35, rgba(twilightLilac, 0.35 * fade));
            grad.addColorStop(1, rgba(twilightLilac, 0));
          }

          ctx.strokeStyle = grad;
          ctx.lineWidth = st.isMeteor ? 2.4 : 1.3;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(st.x, st.y);
          ctx.lineTo(st.x - dx, st.y - dy);
          ctx.stroke();
        }
      }
    };

    const loop = (now: number) => {
      if (isHidden) {
        raf = 0;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;
      draw(elapsed, dt);
      if (!reducedMotion) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
      }
    };

    const onVisibility = () => {
      isHidden = document.hidden;
      if (!isHidden && !raf && !reducedMotion) {
        lastTime = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    const onMotionChange = () => {
      reducedMotion = mqReduced.matches;
      streaks.length = 0;
      draw(elapsed, 0);
      if (!reducedMotion && !isHidden && !raf) {
        lastTime = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    mqReduced.addEventListener("change", onMotionChange);

    draw(0, 0);
    if (!reducedMotion && !isHidden) {
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      mqReduced.removeEventListener("change", onMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
    />
  );
}
