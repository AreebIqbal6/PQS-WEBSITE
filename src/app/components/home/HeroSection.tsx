"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";

const TITLE_GLASS_CONFIG = JSON.stringify({
  blurAmount: 0.34,
  chromAberration: 0.18,
  cornerRadius: 28,
  zRadius: 28,
  refraction: 1.15,
  edgeHighlight: 0.15,
  specular: 0.24,
  fresnel: 1.0,
  brightness: -0.24,
  shadowOpacity: 0.34,
});

const PRIMARY_BTN_CONFIG = JSON.stringify({
  button: true,
  cornerRadius: 16,
  zRadius: 16,
  blurAmount: 0.3,
  chromAberration: 0.14,
  refraction: 1.06,
  edgeHighlight: 0.18,
  brightness: -0.16,
  shadowOpacity: 0.28,
});

const SECONDARY_BTN_CONFIG = JSON.stringify({
  button: true,
  cornerRadius: 16,
  zRadius: 16,
  blurAmount: 0.28,
  chromAberration: 0.14,
  refraction: 1.06,
  edgeHighlight: 0.16,
  brightness: -0.22,
  shadowOpacity: 0.26,
});

const FLOAT_PANEL_1_CONFIG = JSON.stringify({
  floating: true,
  cornerRadius: 24,
  zRadius: 24,
  blurAmount: 0.24,
  chromAberration: 0.16,
  refraction: 1.12,
  edgeHighlight: 0.15,
  brightness: -0.26,
  shadowOpacity: 0.3,
});

const FLOAT_PANEL_2_CONFIG = JSON.stringify({
  floating: true,
  cornerRadius: 24,
  zRadius: 24,
  blurAmount: 0.38,
  chromAberration: 0.16,
  refraction: 1.12,
  edgeHighlight: 0.15,
  brightness: -0.26,
  shadowOpacity: 0.3,
});

const FLOAT_PANEL_3_CONFIG = JSON.stringify({
  floating: true,
  cornerRadius: 24,
  zRadius: 24,
  blurAmount: 0.32,
  chromAberration: 0.16,
  refraction: 1.12,
  edgeHighlight: 0.15,
  brightness: -0.28,
  shadowOpacity: 0.3,
});

const HERO_SLIDES = [
  {
    id: "textile-spools",
    label: "Textile & Fiber Lab",
    src: "/unsplash_0.jpg",
    alt: "Precision dyed textile yarn spools for ISO 17025 colorfastness and fiber laboratory testing",
  },
  {
    id: "microscopy",
    label: "ISO 17025 Microscopy",
    src: "/microscope.jpg",
    alt: "Laboratory quality specialist examining textile and chemical samples under an optical microscope",
  },
  {
    id: "weaving-floor",
    label: "Factory Floor QA",
    src: "/services_hero.jpg",
    alt: "Industrial weaving loom machinery audited for factory-floor quality compliance",
  },
] as const;

interface LiquidGlassInstance {
  destroy: () => void;
  markChanged: (el?: HTMLElement) => void;
}

/**
 * Real WebGL Refractive Frosted Liquid Glass Hero powered strictly by @ybouane/liquidglass.
 * Zero CSS backdrop-filter or CSS blur anywhere — optical refraction, frosting, chromatic aberration,
 * Fresnel reflections, and specular edge highlights are rendered live by WebGL shaders.
 */
export default function HeroSection() {
  const rootRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLImageElement>(null);
  const instanceRef = useRef<LiquidGlassInstance | null>(null);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [glassReady, setGlassReady] = useState(false);

  const activeSlide = HERO_SLIDES[activeSlideIdx];

  useEffect(() => {
    let cancelled = false;

    const initLiquidGlass = async () => {
      const root = rootRef.current;
      const bg = bgRef.current;
      if (!root) return;

      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      if (bg && !bg.complete) {
        await new Promise<void>((resolve) => {
          const done = () => resolve();
          bg.addEventListener("load", done, { once: true });
          bg.addEventListener("error", done, { once: true });
        });
      }

      if (cancelled) return;

      const { LiquidGlass } = await import("@ybouane/liquidglass");
      if (cancelled || !rootRef.current) return;

      const glassElements = Array.from(
        rootRef.current.querySelectorAll<HTMLElement>(":scope > [data-liquid-glass='true']")
      );

      if (glassElements.length === 0) return;

      try {
        const instance = (await LiquidGlass.init({
          root: rootRef.current,
          glassElements,
        })) as LiquidGlassInstance;

        if (cancelled) {
          instance.destroy();
          return;
        }
        instanceRef.current = instance;
        setGlassReady(true);
      } catch (err) {
        console.warn("LiquidGlass WebGL init fallback:", err);
      }
    };

    initLiquidGlass();

    return () => {
      cancelled = true;
      if (instanceRef.current) {
        instanceRef.current.destroy();
        instanceRef.current = null;
      }
    };
  }, []);

  return (
    <section
      aria-label="Precision Quality Services Hero"
      className="relative w-full pt-20 bg-[#061221]"
    >
      {/*
        Single @ybouane/liquidglass WebGL Root:
        - Background <img> is a direct sibling so WebGL samples it directly via ctx.drawImage.
        - Every refractive glass panel & button is a direct child of this root.
        - Zero CSS backdrop-filter / blur anywhere.
      */}
      <div
        ref={rootRef}
        id="pqs-hero-liquid-root"
        data-liquid-ready={glassReady ? "true" : "false"}
        className="relative w-full min-h-[calc(100dvh-5rem)] grid grid-cols-1 lg:grid-cols-6 gap-5 sm:gap-6 px-4 sm:px-8 lg:px-14 py-12 sm:py-16 lg:py-20 content-center items-center overflow-hidden"
      >
        {/* Background Photography (Sampled directly by @ybouane/liquidglass WebGL shader) */}
        <img
          ref={bgRef}
          src={activeSlide.src}
          alt={activeSlide.alt}
          width={1920}
          height={1080}
          fetchPriority="high"
          onLoad={() => {
            if (instanceRef.current && bgRef.current) {
              instanceRef.current.markChanged(bgRef.current);
            }
          }}
          className="absolute inset-0 w-full h-full object-cover object-center z-0 pointer-events-none select-none"
        />

        {/* Subtle navy atmospheric scrim (pure opacity gradient, zero CSS blur) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(6, 18, 33, 0.44) 0%, rgba(6, 18, 33, 0.28) 48%, rgba(6, 18, 33, 0.64) 100%)",
          }}
        />

        {/* Glass 1: Primary Frosted Liquid Glass Hero Title Panel */}
        <div
          data-liquid-glass="true"
          data-config={TITLE_GLASS_CONFIG}
          className="lg:col-span-6 justify-self-center w-full max-w-4xl relative z-[2] px-6 sm:px-12 py-9 sm:py-12 text-center"
        >
          <div className="relative z-[2] space-y-5">
            <Link
              href="/about"
              className="inline-flex items-center gap-2.5 text-[11px] sm:text-xs font-montserrat font-semibold uppercase tracking-[0.24em] text-[#e8d28a] hover:text-white transition-colors [text-shadow:0_1px_12px_rgba(0,0,0,0.75)]"
            >
              <span className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#C8A951]" />
              <span>Making Compliance Real · ISO 17025 &amp; Global Standards</span>
            </Link>

            <h1 className="text-[clamp(2.2rem,5.2vw,4.4rem)] font-montserrat font-bold text-white leading-[1.05] tracking-[-0.03em] [text-shadow:0_2px_24px_rgba(0,0,0,0.7)]">
              Laboratory Testing &amp;
              <br />
              <span className="text-[#e8d28a] font-semibold">Certified Compliance</span>
            </h1>

            <p className="text-sm sm:text-base lg:text-[17px] font-lato text-white/95 max-w-2xl mx-auto leading-relaxed font-normal [text-shadow:0_1px_12px_rgba(0,0,0,0.75)]">
              Accredited <strong className="text-white font-semibold">ISO 17025</strong> testing
              protocols, sustainability certifications (
              <strong className="text-white font-semibold">
                GOTS, GRS, ZDHC, PPWR, EN 15343
              </strong>
              ), and factory-floor quality management tailored for international supply chains.
            </p>
          </div>
        </div>

        {/* Glass 2: Primary WebGL Liquid Glass CTA Button */}
        <Link
          id="pqs-glass-cta-1"
          href="/contact"
          data-liquid-glass="true"
          data-config={PRIMARY_BTN_CONFIG}
          className="lg:col-span-3 lg:justify-self-end justify-self-center relative z-[2] inline-flex items-center justify-center px-7 py-4 text-[#e8d28a] hover:text-white font-montserrat text-sm font-semibold no-underline transition-colors"
        >
          <span className="relative z-[2] inline-flex items-center gap-2.5 [text-shadow:0_1px_10px_rgba(0,0,0,0.85)]">
            <span>Schedule an Audit</span>
            <ArrowRight size={16} strokeWidth={2.2} />
          </span>
        </Link>

        {/* Glass 3: Secondary WebGL Liquid Glass CTA Button */}
        <Link
          id="pqs-glass-cta-2"
          href="/#accreditations"
          data-liquid-glass="true"
          data-config={SECONDARY_BTN_CONFIG}
          className="lg:col-span-3 lg:justify-self-start justify-self-center relative z-[2] inline-flex items-center justify-center px-7 py-4 text-white font-montserrat text-sm font-semibold no-underline"
        >
          <span className="relative z-[2] inline-flex items-center gap-2.5 [text-shadow:0_1px_10px_rgba(0,0,0,0.85)]">
            <ShieldCheck size={16} className="text-[#e8d28a]" />
            <span>Explore Standards</span>
          </span>
        </Link>

        {/* Glass 4: Draggable Floating Frosted Glass Panel — ISO 17025 Testing */}
        <div
          id="pqs-glass-fp1"
          data-liquid-glass="true"
          data-config={FLOAT_PANEL_1_CONFIG}
          className="lg:col-span-2 relative z-[3] p-6 sm:p-7 cursor-grab active:cursor-grabbing select-none"
        >
          <div className="relative z-[2] space-y-2.5 text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.8)]">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.16em] text-[#e8d28a]">
              <span>Division 01</span>
              <span className="text-white/80">Drag glass</span>
            </div>
            <h2 className="text-lg sm:text-xl font-montserrat font-bold tracking-[-0.02em]">
              ISO 17025 Testing
            </h2>
            <p className="text-xs sm:text-[13px] font-lato text-white/90 leading-relaxed">
              Accredited physical, chemical, fiber composition &amp; colorfastness laboratory
              verification for global buyers.
            </p>
          </div>
        </div>

        {/* Glass 5: Draggable Floating Frosted Glass Panel — Eco Certifications */}
        <div
          id="pqs-glass-fp2"
          data-liquid-glass="true"
          data-config={FLOAT_PANEL_2_CONFIG}
          className="lg:col-span-2 relative z-[3] p-6 sm:p-7 cursor-grab active:cursor-grabbing select-none"
        >
          <div className="relative z-[2] space-y-2.5 text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.8)]">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.16em] text-[#e8d28a]">
              <span>Division 02</span>
              <span className="text-white/80">Drag glass</span>
            </div>
            <h2 className="text-lg sm:text-xl font-montserrat font-bold tracking-[-0.02em]">
              Global Certifications
            </h2>
            <p className="text-xs sm:text-[13px] font-lato text-white/90 leading-relaxed">
              End-to-end compliance readiness for GOTS, GRS, OCS, RCS, ZDHC, PPWR &amp; EN 15343
              export mandates.
            </p>
          </div>
        </div>

        {/* Glass 6: Draggable Floating Frosted Glass Panel — Factory Audits */}
        <div
          id="pqs-glass-fp3"
          data-liquid-glass="true"
          data-config={FLOAT_PANEL_3_CONFIG}
          className="lg:col-span-2 relative z-[3] p-6 sm:p-7 cursor-grab active:cursor-grabbing select-none"
        >
          <div className="relative z-[2] space-y-2.5 text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.8)]">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.16em] text-[#e8d28a]">
              <span>Division 03</span>
              <span className="text-white/80">Drag glass</span>
            </div>
            <h2 className="text-lg sm:text-xl font-montserrat font-bold tracking-[-0.02em]">
              Supply Chain Audits
            </h2>
            <p className="text-xs sm:text-[13px] font-lato text-white/90 leading-relaxed">
              Independent technical assessments, social &amp; environmental factory inspections,
              and corrective action closure.
            </p>
          </div>
        </div>

        {/* Scene Switcher (lets visitors experience live WebGL refraction across 3 real PQS environments) */}
        <div className="lg:col-span-6 justify-self-center relative z-[4] flex flex-wrap items-center justify-center gap-2 pt-2">
          {HERO_SLIDES.map((slide, idx) => {
            const selected = idx === activeSlideIdx;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveSlideIdx(idx)}
                aria-pressed={selected}
                className={`px-4 py-2 text-xs font-montserrat font-medium tracking-wide rounded-md border transition-colors cursor-pointer ${
                  selected
                    ? "bg-[#C8A951] text-[#061221] border-[#C8A951]"
                    : "bg-[#061221]/85 text-white/90 border-white/25 hover:bg-[#0A1E35] hover:border-[#C8A951]/60"
                }`}
              >
                {slide.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
