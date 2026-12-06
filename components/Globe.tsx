"use client";

import { useEffect, useRef } from "react";
import createGlobe from "cobe";

export default function Globe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragStart = useRef<number | null>(null);
  const dragAngle = useRef(0);
  const draw = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = canvas.clientWidth;
    let angle = .6;
    const globe = createGlobe(canvas, {
      devicePixelRatio: Math.min(window.devicePixelRatio || 1, 1.75),
      width,
      height: width,
      phi: angle,
      theta: .23,
      dark: 1,
      diffuse: 1.35,
      mapSamples: 18000,
      mapBrightness: 3.6,
      mapBaseBrightness: .16,
      baseColor: [.64, .47, .43],
      markerColor: [1, .35, .24],
      glowColor: [.31, .095, .07],
      markers: [
        { location: [37.76, -122.44], size: .04 },
        { location: [40.71, -74.01], size: .05 },
        { location: [51.51, -.13], size: .045 },
        { location: [19.08, 72.88], size: .06 },
        { location: [35.68, 139.65], size: .045 },
        { location: [1.35, 103.82], size: .035 },
        { location: [-33.87, 151.21], size: .035 },
      ],
      arcs: [
        { from: [19.08, 72.88], to: [51.51, -.13] },
        { from: [19.08, 72.88], to: [1.35, 103.82] },
        { from: [40.71, -74.01], to: [51.51, -.13] },
        { from: [1.35, 103.82], to: [35.68, 139.65] },
      ],
      arcColor: [.93, .35, .23],
      arcWidth: .35,
      arcHeight: .18,
    });

    let frame = 0;
    let lastFrame = 0;
    let visible = false;
    draw.current = () => globe.update({ phi: angle + dragAngle.current, width, height: width });

    function tick(now: number) {
      if (lastFrame && dragStart.current === null) {
        angle = (angle + Math.min(now - lastFrame, 34) * .00024) % (2 * Math.PI);
      }
      lastFrame = now;
      draw.current();
      frame = requestAnimationFrame(tick);
    }

    function syncRotation() {
      cancelAnimationFrame(frame);
      lastFrame = 0;
      if (visible && !motion.matches) frame = requestAnimationFrame(tick);
    }

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncRotation();
    });
    intersection.observe(canvas);

    const resize = new ResizeObserver(() => {
      width = canvas.clientWidth;
      draw.current();
    });
    resize.observe(canvas);

    motion.addEventListener("change", syncRotation);
    draw.current();
    canvas.style.opacity = "1";

    return () => {
      cancelAnimationFrame(frame);
      intersection.disconnect();
      resize.disconnect();
      motion.removeEventListener("change", syncRotation);
      globe.destroy();
      draw.current = () => {};
    };
  }, []);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[650px]">
      <canvas
        ref={canvasRef}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          dragStart.current = event.clientX - dragAngle.current * 120;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onLostPointerCapture={() => { dragStart.current = null; }}
        onPointerMove={(event) => {
          if (!event.isPrimary || dragStart.current === null) return;
          dragAngle.current = (event.clientX - dragStart.current) / 120;
          draw.current();
        }}
        className="h-full w-full touch-pan-y cursor-grab opacity-0 transition-opacity duration-700 active:cursor-grabbing"
        style={{ contain: "layout paint size" }}
      />
    </div>
  );
}
