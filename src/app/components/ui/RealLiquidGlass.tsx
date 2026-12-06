"use client";

import React, { useEffect, useRef } from "react";
import { DEFAULTS, LiquidGlass } from "@ybouane/liquidglass";
import type { GlassConfig } from "@ybouane/liquidglass";

const SHADOW_PAD = 32;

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
 * Samples the real visible page sections & images intersecting `targetRect`
 * so fixed/floating or overlaid WebGL liquid glass refracts the true live page underneath.
 */
function paintBackdropRegion(
  ctx: CanvasRenderingContext2D,
  hostEl: HTMLElement,
  targetRect: DOMRect,
  pad: number,
  dpr: number,
  variant: "dark" | "light" | "navbar"
) {
  const W = Math.round((targetRect.width + pad * 2) * dpr);
  const H = Math.round((targetRect.height + pad * 2) * dpr);
  const originX = targetRect.left - pad;
  const originY = targetRect.top - pad;

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // Base fallback fill matching PQS navy/light surface
  ctx.fillStyle = variant === "light" ? "#f4f6f9" : "#061221";
  ctx.fillRect(0, 0, W, H);

  // 1. Paint intersecting sections' real background colors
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

  // 2. Paint intersecting real page photographs (Hero spools, inspector.jpg, services_hero.jpg, etc.)
  const imgs = document.querySelectorAll<HTMLImageElement>("main img");
  imgs.forEach((img) => {
    if (hostEl.contains(img)) return;
    const r = img.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return;
    if (r.bottom < originY || r.top > originY + targetRect.height + pad * 2) return;
    if (r.right < originX || r.left > originX + targetRect.width + pad * 2) return;

    const opacity = Math.max(0.28, parseFloat(getComputedStyle(img).opacity || "1"));
    drawCoverImage(
      ctx,
      img,
      (r.left - originX) * dpr,
      (r.top - originY) * dpr,
      r.width * dpr,
      r.height * dpr,
      variant === "navbar" ? Math.max(0.62, opacity) : opacity
    );
  });

  // 2b. For live-scrolling glass bars, sample intersecting headings & dark cards so scrolling over light bands visibly refracts moving bands
  if (variant === "navbar" || variant === "light") {
    const blocks = document.querySelectorAll<HTMLElement>("main h1, main h2, main article, main [data-pqs-refract]");
    blocks.forEach((el) => {
      if (hostEl.contains(el)) return;
      const r = el.getBoundingClientRect();
      if (r.width < 48 || r.height < 16) return;
      if (r.bottom < originY || r.top > originY + targetRect.height + pad * 2) return;
      if (r.right < originX || r.left > originX + targetRect.width + pad * 2) return;
      ctx.fillStyle = variant === "navbar" ? "rgba(200, 169, 81, 0.22)" : "rgba(10, 30, 53, 0.08)";
      ctx.fillRect(
        (r.left - originX) * dpr,
        (r.top - originY) * dpr,
        r.width * dpr,
        r.height * dpr
      );
    });
  }

  // 3. Calibrated optical tint & specular ambient wash for crisp legibility across both dark navy and white sections
  if (variant === "navbar") {
    ctx.fillStyle = "rgba(10, 30, 53, 0.56)";
    ctx.fillRect(0, 0, W, H);
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "rgba(200, 169, 81, 0.16)");
    grad.addColorStop(0.5, "rgba(21, 50, 84, 0.20)");
    grad.addColorStop(1, "rgba(200, 169, 81, 0.12)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  } else if (variant === "dark") {
    ctx.fillStyle = "rgba(10, 30, 53, 0.42)";
    ctx.fillRect(0, 0, W, H);
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "rgba(200, 169, 81, 0.14)");
    grad.addColorStop(0.48, "rgba(21, 50, 84, 0.24)");
    grad.addColorStop(1, "rgba(200, 169, 81, 0.10)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = "rgba(255, 255, 255, 0.34)";
    ctx.fillRect(0, 0, W, H);
  }

  ctx.restore();
}

export interface RealLiquidGlassProps {
  /** Whether the glass should continuously re-sample on page scroll (e.g., fixed navbar or sticky bar). */
  liveScroll?: boolean;
  /** Corner radius in CSS pixels (use 999 for pill navbar). */
  cornerRadius?: number;
  /** Surface tone calibration. */
  variant?: "dark" | "light" | "navbar";
  /** Disable rendering when element is transparent (e.g., unscrolled navbar). */
  active?: boolean;
  /** Frosted blur strength (0.35 - 0.55). */
  blurAmount?: number;
}

/**
 * Pure WebGL Frosted Liquid Glass backdrop layer powered by @ybouane/liquidglass's real GlassRenderer.
 * Zero CSS backdrop-filter, zero drag glass, single shared WebGL context, 60fps scroll-reactive.
 */
export function RealLiquidGlassLayer({
  liveScroll = false,
  cornerRadius = 20,
  variant = "dark",
  active = true,
  blurAmount = 0.44,
}: RealLiquidGlassProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || !active) return;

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
      const srcCtx = src.getContext("2d");
      if (!srcCtx) return;

      paintBackdropRegion(srcCtx, host, rect, pad, dpr, variant);

      const clampedRadius = Math.min(cornerRadius, rect.height / 2);
      const config: GlassConfig = {
        ...DEFAULTS,
        floating: false,
        button: false,
        cornerRadius: clampedRadius,
        zRadius: Math.min(24, clampedRadius),
        blurAmount,
        chromAberration: variant === "navbar" ? 0.17 : 0.14,
        refraction: variant === "navbar" ? 1.16 : 1.12,
        edgeHighlight: variant === "navbar" ? 0.24 : 0.18,
        specular: variant === "navbar" ? 0.30 : 0.24,
        fresnel: 1.0,
        brightness: variant === "light" ? 0.16 : variant === "navbar" ? -0.14 : -0.16,
        shadowOpacity: variant === "navbar" ? 0.34 : 0.24,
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
      if (rafId || !isVisible) return;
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

    // Initial render + refresh once images settle
    scheduleRender();
    const settleTimer = window.setTimeout(scheduleRender, 260);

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
