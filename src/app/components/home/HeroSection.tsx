"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";

const TITLE_GLASS_CONFIG = JSON.stringify({
  blurAmount: 0.48,
  chromAberration: 0.16,
  cornerRadius: 28,
  zRadius: 28,
  refraction: 1.15,
  edgeHighlight: 0.18,
  specular: 0.26,
  fresnel: 1.0,
  brightness: -0.24,
  shadowOpacity: 0.34,
});

const PRIMARY_BTN_CONFIG = JSON.stringify({
  button: true,
  cornerRadius: 16,
  zRadius: 16,
  blurAmount: 0.46,
  chromAberration: 0.14,
  refraction: 1.08,
  edgeHighlight: 0.18,
  specular: 0.24,
  fresnel: 0.95,
  brightness: -0.18,
  shadowOpacity: 0.28,
});

const SECONDARY_BTN_CONFIG = JSON.stringify({
  button: true,
  cornerRadius: 16,
  zRadius: 16,
  blurAmount: 0.46,
  chromAberration: 0.14,
  refraction: 1.08,
  edgeHighlight: 0.18,
  specular: 0.24,
  fresnel: 0.95,
  brightness: -0.22,
  shadowOpacity: 0.26,
});

const CARD_FROSTED_CONFIG = JSON.stringify({
  button: true,
  cornerRadius: 24,
  zRadius: 24,
  blurAmount: 0.5,
  chromAberration: 0.16,
  refraction: 1.14,
  edgeHighlight: 0.18,
  specular: 0.26,
  fresnel: 1.0,
  brightness: -0.26,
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

const DIVISIONS = [
  {
    id: "pqs-glass-d1",
    code: "Division 01",
    title: "ISO 17025 Testing",
    desc: "Accredited physical, chemical, fiber composition & colorfastness laboratory verification for global buyers.",
    href: "/standards/iso-17025",
  },
  {
    id: "pqs-glass-d2",
    code: "Division 02",
    title: "Global Certifications",
    desc: "End-to-end compliance readiness for GOTS, GRS, OCS, RCS, ZDHC, PPWR & EN 15343 export mandates.",
    href: "/services",
  },
  {
    id: "pqs-glass-d3",
    code: "Division 03",
    title: "Supply Chain Audits",
    desc: "Independent technical assessments, social & environmental factory inspections, and corrective action closure.",
    href: "/audits",
  },
] as const;

interface LiquidGlassInstance {
  destroy: () => void;
  markChanged: (el?: HTMLElement) => void;
}

/**
 * Fast-loading, uniformly frosted @ybouane/liquidglass WebGL Hero for PQS.
 * Zero drag glass, zero CSS backdrop-blur, smooth scene switching.
 */
export default function HeroSection() {
  const rootRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLImageElement>(null);
  const instanceRef = useRef<LiquidGlassInstance | null>(null);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [transitioning, setTransitioning] = useState(false);
  const [glassReady, setGlassReady] = useState(false);

  const activeSlide = HERO_SLIDES[activeSlideIdx];

  useEffect(() => {
    HERO_SLIDES.forEach((slide) => {
      const preload = new window.Image();
      preload.src = slide.src;
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    const initLiquidGlass = async () => {
      const root = rootRef.current;
      const bg = bgRef.current;
      if (!root) return;

      const modPromise = import("@ybouane/liquidglass");

      if (bg && !bg.complete) {
        await new Promise<void>((resolve) => {
          const done = () => resolve();
          bg.addEventListener("load", done, { once: true });
          bg.addEventListener("error", done, { once: true });
        });
      }

      const { LiquidGlass } = await modPromise;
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

  const handleSceneChange = (idx: number) => {
    if (idx === activeSlideIdx) return;
    setTransitioning(true);
    window.setTimeout(() => {
      setActiveSlideIdx(idx);
      window.requestAnimationFrame(() => {
        if (instanceRef.current && bgRef.current) {
          instanceRef.current.markChanged(bgRef.current);
        }
        window.setTimeout(() => setTransitioning(false), 180);
      });
    }, 150);
  };

  return (
    <section
      aria-label="Precision Quality Services Hero"
      className="relative w-full pt-20 bg-[#061221] overflow-hidden"
    >
      <div
        ref={rootRef}
        id="pqs-hero-liquid-root"
        data-liquid-ready={glassReady ? "true" : "false"}
        className="relative w-full min-h-[calc(100dvh-5rem)] grid grid-cols-1 lg:grid-cols-6 gap-5 sm:gap-6 px-4 sm:px-8 lg:px-14 pt-12 sm:pt-16 pb-24 sm:pb-28 content-center items-center overflow-hidden"
      >
        <img
          ref={bgRef}
          src={activeSlide.src}
          alt={activeSlide.alt}
          width={1920}
          height={1080}
          fetchPriority="high"
          decoding="sync"
          onLoad={() => {
            if (instanceRef.current && bgRef.current) {
              instanceRef.current.markChanged(bgRef.current);
            }
          }}
          className="absolute inset-0 w-full h-full object-cover object-center z-0 pointer-events-none select-none transition-opacity duration-300 ease-out"
          style={{ opacity: transitioning ? 0.55 : 1 }}
        />

        {/* Glass 1: Primary Frosted Title Panel */}
        <div
          data-liquid-glass="true"
          data-config={TITLE_GLASS_CONFIG}
          className="pqs-liquid-shell lg:col-span-6 justify-self-center w-full max-w-4xl relative z-[2] px-6 sm:px-12 py-9 sm:py-12 text-center rounded-[28px]"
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

        {/* Glass 2: Primary Frosted Button */}
        <Link
          id="pqs-glass-cta-1"
          href="/contact"
          data-liquid-glass="true"
          data-config={PRIMARY_BTN_CONFIG}
          className="pqs-liquid-shell lg:col-span-3 lg:justify-self-end justify-self-center relative z-[2] inline-flex items-center justify-center px-7 py-4 text-[#e8d28a] hover:text-white font-montserrat text-sm font-semibold no-underline transition-colors rounded-[16px]"
        >
          <span className="relative z-[2] inline-flex items-center gap-2.5 [text-shadow:0_1px_10px_rgba(0,0,0,0.85)]">
            <span>Schedule an Audit</span>
            <ArrowRight size={16} strokeWidth={2.2} />
          </span>
        </Link>

        {/* Glass 3: Secondary Frosted Button */}
        <Link
          id="pqs-glass-cta-2"
          href="/#accreditations"
          data-liquid-glass="true"
          data-config={SECONDARY_BTN_CONFIG}
          className="pqs-liquid-shell lg:col-span-3 lg:justify-self-start justify-self-center relative z-[2] inline-flex items-center justify-center px-7 py-4 text-white font-montserrat text-sm font-semibold no-underline rounded-[16px]"
        >
          <span className="relative z-[2] inline-flex items-center gap-2.5 [text-shadow:0_1px_10px_rgba(0,0,0,0.85)]">
            <ShieldCheck size={16} className="text-[#e8d28a]" />
            <span>Explore Standards</span>
          </span>
        </Link>

        {/* Glass 4–6: Clickable Frosted Division Cards (No Drag Glass!) */}
        {DIVISIONS.map((card) => (
          <Link
            key={card.id}
            id={card.id}
            href={card.href}
            data-liquid-glass="true"
            data-config={CARD_FROSTED_CONFIG}
            className="pqs-liquid-shell group lg:col-span-2 relative z-[3] p-6 sm:p-7 no-underline rounded-[24px] block"
          >
            <div className="relative z-[2] space-y-2.5 text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.8)]">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.16em] text-[#e8d28a]">
                <span>{card.code}</span>
                <ArrowUpRight
                  size={15}
                  className="text-white/85 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </div>
              <h2 className="text-lg sm:text-xl font-montserrat font-bold tracking-[-0.02em]">
                {card.title}
              </h2>
              <p className="text-xs sm:text-[13px] font-lato text-white/90 leading-relaxed">
                {card.desc}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* Smooth Scene Switcher Bar (Outside WebGL root) */}
      <div className="absolute bottom-6 inset-x-0 z-20 flex flex-wrap items-center justify-center gap-2 px-4">
        {HERO_SLIDES.map((slide, idx) => {
          const selected = idx === activeSlideIdx;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => handleSceneChange(idx)}
              aria-pressed={selected}
              className={`px-4 py-2 text-xs font-montserrat font-medium tracking-wide rounded-md border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                selected
                  ? "bg-[#C8A951] text-[#061221] border-[#C8A951] shadow-sm"
                  : "bg-[#061221]/85 text-white/90 border-white/25 hover:bg-[#0A1E35] hover:border-[#C8A951]/60"
              }`}
            >
              {slide.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
