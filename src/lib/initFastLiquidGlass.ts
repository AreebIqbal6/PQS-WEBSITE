export interface FastLiquidGlassInstance {
  destroy: () => void;
  markChanged: (el?: HTMLElement) => void;
}

interface InternalLiquidGlass extends FastLiquidGlassInstance {
  capture: {
    prefetchFontEmbedCSS: () => Promise<void>;
  };
  _captureGlassContent: () => Promise<void>;
  _prewarmStaticCaptures: () => Promise<void>;
  _start: () => Promise<void>;
}

/**
 * Instant-boot initializer for @ybouane/liquidglass on non-overlapping frosted panels.
 * Bypasses slow html-to-image font base64 rasterization (only needed for dragged overlapping glass)
 * so the real WebGL frosted refraction shader renders in <80ms.
 */
export async function initFastLiquidGlass(
  root: HTMLElement,
  glassElements: HTMLElement[]
): Promise<FastLiquidGlassInstance> {
  const { LiquidGlass } = await import("@ybouane/liquidglass");
  const instance = new LiquidGlass({ root, glassElements }) as unknown as InternalLiquidGlass;

  instance.capture.prefetchFontEmbedCSS = async () => {};
  instance._captureGlassContent = async () => {};
  instance._prewarmStaticCaptures = async () => {};

  await instance._start();
  return instance;
}
