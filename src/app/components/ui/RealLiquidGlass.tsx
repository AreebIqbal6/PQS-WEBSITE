"use client";

import React, { useEffect, useRef } from "react";
import { DEFAULTS, LiquidGlass } from "@ybouane/liquidglass";
import type { GlassConfig } from "@ybouane/liquidglass";

// Matches @ybouane/liquidglass dist/defaults.js SHADOW_PAD = 20
const SHADOW_PAD = 20;

interface SharedRenderer {
  canvas: HTMLCanvasElement;
  uploadAndBlur: (
    src: HTMLCanvasElement,
    sx: number,
    sy: number,
    w: number,
    h: number,
    blurAmount: number
  ) => void;
  clear: () => void;
  renderGlassPanel: (config: GlassConfig, w: number, h: number, dpr: number) => void;
}

let sharedRenderer: SharedRenderer | null = null;
let sharedSourceCanvas: HTMLCanvasElement | null = null;

function getSharedGlassRenderer(): SharedRenderer | null {
  if (typeof window === "undefined") return null;
  if (sharedRenderer) return sharedRenderer;
  try {
    const dummyRoot = document.createElement("div");
    const lg = new LiquidGlass({ root: dummyRoot, glassElements: [] });
    sharedRenderer = (lg as unknown as { renderer: SharedRenderer }).renderer;
    return sharedRenderer;
  } catch {
    return null;
  }
}

function getSourceCanvas(w: number, h: number): HTMLCanvasElement {
  if (!sharedSourceCanvas) {
    sharedSourceCanvas = document.createElement("canvas");
  }
  if (sharedSourceCanvas.width !== w || sharedSourceCanvas.height !== h) {
    sharedSourceCanvas.width = w;
    sharedSourceCanvas.height = h;
  }
  return sharedSourceCanvas;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alpha = 1
) {
  if (!img.complete || img.naturalWidth === 0 || dw <= 0 || dh <= 0) return;
  const natRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (natRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) * 0.5;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) * 0.5;
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
}

/**
 * Samples the real visible page sections, photographs, and colored headings intersecting `targetRect`
 * with ZERO artificial dark smog tint — letting @ybouane/liquidglass's exact Frosted Glass preset
 * (`#glass-fp2`: blurAmount 0.5, DEFAULTS refraction/edge/brightness) diffuse true page pixels.
 * Returns `true` when the sampled backdrop center is bright (e.g. over #fafafa sections).
 */
function paintBackdropRegion(
  ctx: CanvasRenderingContext2D,
  hostEl: HTMLElement,
  targetRect: DOMRect,
  pad: number,
  dpr: number,
  variant: "dark" | "light" | "navbar"
): boolean {
  const W = Math.round((targetRect.width + pad * 2) * dpr);
  const H = Math.round((targetRect.height + pad * 2) * dpr);
  const originX = targetRect.left - pad;
  const originY = targetRect.top - pad;

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // Base surface matching page tone before intersecting sections overwrite
  ctx.fillStyle = variant === "light" ? "#f4f6f9" : "#061221";
  ctx.fillRect(0, 0, W, H);

  // 1. Paint intersecting sections' true background colors
  const sections = document.querySelectorAll<HTMLElement>("main section, main > div > section");
  sections.forEach((sec) => {
    const r = sec.getBoundingClientRect();
    if (r.bottom < originY || r.top > originY + targetRect.height + pad * 2) return;
    if (r.right < originX || r.left > originX + targetRect.width + pad * 2) return;

    const bg = getComputedStyle(sec).backgroundColor;
    if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
      ctx.fillStyle = bg;
      ctx.fillRect(
        (r.left - originX) * dpr,
        (r.top - originY) * dpr,
        r.width * dpr,
        r.height * dpr
      );
    }
  });

  // 2. Paint intersecting real photographs (Hero spools, inspector.jpg, services_hero.jpg, etc.)
  const imgs = document.querySelectorAll<HTMLImageElement>("main img");
  imgs.forEach((img) => {
    if (hostEl.contains(img)) return;
    const r = img.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return;
    if (r.bottom < originY || r.top > originY + targetRect.height + pad * 2) return;
    if (r.right < originX || r.left > originX + targetRect.width + pad * 2) return;

    const opacity = Math.max(0.32, parseFloat(getComputedStyle(img).opacity || "1"));
    drawCoverImage(
      ctx,
      img,
      (r.left - originX) * dpr,
      (r.top - originY) * dpr,
      r.width * dpr,
      r.height * dpr,
      variant === "navbar" ? Math.max(0.75, opacity) : opacity
    );
  });

  // 3. Paint intersecting typography & gold/navy accents softly so scrolling over clean sections refracts real bands
  if (variant === "navbar" || variant === "light") {
    const blocks = document.querySelectorAll<HTMLElement>(
      "main h1, main h2, main article, main [data-pqs-refract]"
    );
    blocks.forEach((el) => {
      if (hostEl.contains(el)) return;
      const r = el.getBoundingClientRect();
      if (r.width < 48 || r.height < 16) return;
      if (r.bottom < originY || r.top > originY + targetRect.height + pad * 2) return;
      if (r.right < originX || r.left > originX + targetRect.width + pad * 2) return;

      const color = getComputedStyle(el).color;
      ctx.fillStyle = color && color !== "rgba(0, 0, 0, 0)" ? color : "rgba(10, 30, 53, 0.35)";
      ctx.globalAlpha = 0.24;
      ctx.fillRect(
        (r.left - originX) * dpr,
        (r.top - originY) * dpr,
        r.width * dpr,
        r.height * dpr
      );
      ctx.globalAlpha = 1;
    });
  }

  // 4. For static dark-navy cards without underlying photography, provide subtle warm-gold/navy depth
  if (variant === "dark") {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.08)");
    grad.addColorStop(0.5, "rgba(200, 169, 81, 0.07)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0.04)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.restore();

  // Sample average relative luminance across 3 points of the glass interior for adaptive foreground contrast
  try {
    const sampleY = Math.min(H - 1, Math.max(0, Math.round(H * 0.5)));
    let lumSum = 0;
    const xs = [0.2, 0.5, 0.8];
    for (const xf of xs) {
      const sx = Math.min(W - 1, Math.max(0, Math.round(W * xf)));
      const pixel = ctx.getImageData(sx, sampleY, 1, 1).data;
      lumSum += (0.299 * pixel[0] + 0.587 * pixel[1] + 0.114 * pixel[2]) / 255;
    }
    return lumSum / xs.length > 0.55;
  } catch {
    return variant === "light";
  }
}

export interface RealLiquidGlassProps {
  /** Continuously re-sample on page scroll (e.g., fixed floating pill navbar or sticky bar). */
  liveScroll?: boolean;
  /** Corner radius in CSS pixels (use 999 for full pill). */
  cornerRadius?: number;
  /** Surface context hint. */
  variant?: "dark" | "light" | "navbar";
  /** Disable rendering when element is transparent (e.g., unscrolled top navbar). */
  active?: boolean;
  /** Exact ybouane Frosted Glass default: 0.5. */
  blurAmount?: number;
  /** Optional callback reporting whether the refracted backdrop beneath the glass is light (true) or dark (false). */
  onLuminanceChange?: (isLight: boolean) => void;
}

/**
 * Pure WebGL Frosted Glass backdrop layer matching the exact `Frosted Glass` preset
 * (`#glass-fp2`: `{ ...DEFAULTS, blurAmount: 0.5, cornerRadius }`) from https://liquid-glass.ybouane.com/.
 * Zero CSS backdrop-filter, zero drag glass, single shared WebGL context, 60fps scroll-reactive.
 */
export function RealLiquidGlassLayer({
  liveScroll = false,
  cornerRadius = 40,
  variant = "dark",
  active = true,
  blurAmount = 0.5,
  onLuminanceChange,
}: RealLiquidGlassProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastLightRef = useRef<boolean | null>(null);
  const onLumRef = useRef(onLuminanceChange);
  onLumRef.current = onLuminanceChange;

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || !active) {
      if (lastLightRef.current !== null) {
        lastLightRef.current = null;
        onLumRef.current?.(false);
      }
      return;
    }

    const renderer = getSharedGlassRenderer();
    if (!renderer) return;

    let rafId = 0;
    let isVisible = true;

    const renderOnce = () => {
      const rect = host.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const pad = SHADOW_PAD;
      const W = Math.round((rect.width + pad * 2) * dpr);
      const H = Math.round((rect.height + pad * 2) * dpr);

      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      canvas.style.left = `${-pad}px`;
      canvas.style.top = `${-pad}px`;
      canvas.style.width = `${rect.width + pad * 2}px`;
      canvas.style.height = `${rect.height + pad * 2}px`;

      const src = getSourceCanvas(W, H);
      const srcCtx = src.getContext("2d", { willReadFrequently: true });
      if (!srcCtx) return;

      const isLight = paintBackdropRegion(srcCtx, host, rect, pad, dpr, variant);
      if (lastLightRef.current !== isLight) {
        lastLightRef.current = isLight;
        onLumRef.current?.(isLight);
      }

      // Exact ybouane.com "Frosted Glass" (#glass-fp2) preset: DEFAULTS + blurAmount: 0.5 + floating: false
      const clampedRadius = Math.min(cornerRadius, rect.height / 2);
      const config: GlassConfig = {
        ...DEFAULTS,
        floating: false,
        button: false,
        cornerRadius: clampedRadius,
        zRadius: Math.min(DEFAULTS.zRadius, clampedRadius),
        blurAmount,
      };

      renderer.uploadAndBlur(src, 0, 0, W, H, config.blurAmount);
      renderer.clear();
      renderer.renderGlassPanel(config, rect.width, rect.height, dpr);

      const outCtx = canvas.getContext("2d");
      if (!outCtx) return;
      outCtx.clearRect(0, 0, W, H);
      outCtx.drawImage(renderer.canvas, 0, 0, W, H, 0, 0, W, H);
    };

    const scheduleRender = () => {
      if (rafId || (!isVisible && !liveScroll)) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        renderOnce();
      });
    };

    const visObserver = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) scheduleRender();
      },
      { rootMargin: "120px 0px" }
    );
    visObserver.observe(host);

    const resizeObserver = new ResizeObserver(() => scheduleRender());
    resizeObserver.observe(host);

    if (liveScroll) {
      window.addEventListener("scroll", scheduleRender, { passive: true });
    }

    scheduleRender();
    const settleTimer = window.setTimeout(scheduleRender, 240);

    return () => {
      window.clearTimeout(settleTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      visObserver.disconnect();
      resizeObserver.disconnect();
      if (liveScroll) {
        window.removeEventListener("scroll", scheduleRender);
      }
    };
  }, [active, liveScroll, cornerRadius, variant, blurAmount]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      data-pqs-liquid-canvas="true"
      aria-hidden="true"
      className="pointer-events-none absolute z-0"
    />
  );
}
