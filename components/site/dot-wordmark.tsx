"use client";

import { useEffect, useRef } from "react";

export function DotWordmark() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(240, Math.floor(rect.width));
      const height = Math.max(84, Math.round(width * 0.28));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      // Read CSS variables so there are no raw hex codes
      const styles = window.getComputedStyle(document.documentElement);
      const starlight =
        styles.getPropertyValue("--starlight").trim() || "white";
      const lilac =
        styles.getPropertyValue("--twilight-lilac").trim() || "white";
      const displayFont =
        styles.getPropertyValue("--font-display").trim() || "sans-serif";

      // Sample glyph on an offscreen canvas at real pixel size
      const offscreen = document.createElement("canvas");
      offscreen.width = canvas.width;
      offscreen.height = canvas.height;
      const octx = offscreen.getContext("2d");
      if (!octx) return;

      octx.clearRect(0, 0, offscreen.width, offscreen.height);
      octx.fillStyle = starlight;
      octx.textAlign = "center";
      octx.textBaseline = "middle";

      const fontSize = Math.floor(offscreen.width * 0.22);
      octx.font = `700 ${fontSize}px ${displayFont}, sans-serif`;
      octx.fillText("KŌTAI", offscreen.width / 2, offscreen.height * 0.54);

      const imageData = octx.getImageData(
        0,
        0,
        offscreen.width,
        offscreen.height,
      ).data;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Tight grid, small crisp dots (2-3px radius in CSS px)
      const stepCss = width < 480 ? 5.5 : 7;
      const step = stepCss * dpr;
      const radius = (width < 480 ? 1.8 : 2.35) * dpr;

      ctx.fillStyle = starlight;
      ctx.shadowColor = lilac;
      ctx.shadowBlur = 7 * dpr;

      for (let y = step / 2; y < offscreen.height; y += step) {
        const py = Math.floor(y);
        for (let x = step / 2; x < offscreen.width; x += step) {
          const px = Math.floor(x);
          const alpha = imageData[(py * offscreen.width + px) * 4 + 3];
          if (alpha > 128) {
            ctx.beginPath();
            ctx.arc(px, py, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    draw();

    // Redraw once fonts finish loading so the sampled glyph uses the real font
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(draw);
    }

    const observer = new ResizeObserver(draw);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="mx-auto flex w-full items-center justify-center md:w-[60%]"
      role="img"
      aria-label="KŌTAI"
    >
      <canvas ref={canvasRef} className="block h-auto w-full" />
    </div>
  );
}
