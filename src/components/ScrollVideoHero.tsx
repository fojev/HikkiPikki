import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BrandLogo } from './BrandLogo';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const DEFAULT_FRAME_COUNT = 120;
const DEFAULT_FPS = 30;
const FETCH_CONCURRENCY = 4;
const DECODE_CONCURRENCY = 2;
const DECODE_LOOKAHEAD_RADIUS = 36;

type DecodedFrame = ImageBitmap | HTMLImageElement;

export interface ScrollVideoHeroProps {
  /** Base path folder for WebP frames (`frame-001.webp` .. `frame-120.webp`) */
  framesBasePath?: string;
  /** Total number of extracted frames */
  frameCount?: number;
  /** Source frame rate used to preserve exact 4-second scroll duration */
  fps?: number;
  /** Legacy MP4 props preserved for backwards compatibility */
  videoSrc?: string;
  fallbackVideoSrc?: string;
  /** Scroll pixels per second of video duration (minimum 2.5x viewport height) */
  pixelsPerSecond?: number;
}

function getFrameUrl(basePath: string, index: number): string {
  const frameNumber = String(index + 1).padStart(3, '0');
  return `${basePath}/frame-${frameNumber}.webp`;
}

function drawCover(
  ctx2d: CanvasRenderingContext2D,
  media: DecodedFrame,
  canvasWidth: number,
  canvasHeight: number,
) {
  const mediaWidth = media instanceof ImageBitmap ? media.width : media.naturalWidth;
  const mediaHeight = media instanceof ImageBitmap ? media.height : media.naturalHeight;

  if (!mediaWidth || !mediaHeight || !canvasWidth || !canvasHeight) {
    return;
  }

  const scale = Math.max(canvasWidth / mediaWidth, canvasHeight / mediaHeight);
  const drawWidth = mediaWidth * scale;
  const drawHeight = mediaHeight * scale;
  const offsetX = (canvasWidth - drawWidth) * 0.5;
  const offsetY = (canvasHeight - drawHeight) * 0.5;

  // Context is opaque ({ alpha: false }) and cover fills 100% of bounds, so clearRect is unnecessary
  ctx2d.drawImage(media, offsetX, offsetY, drawWidth, drawHeight);
}

async function decodeFrameBlob(blob: Blob, compactDecode: boolean): Promise<DecodedFrame> {
  if (typeof createImageBitmap === 'function') {
    if (compactDecode) {
      try {
        return await createImageBitmap(blob, {
          resizeWidth: 1080,
          resizeQuality: 'high',
        });
      } catch {
        // Fallback when resize options are unsupported by the browser
      }
    }
    return await createImageBitmap(blob);
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = objectUrl;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function ScrollVideoHero({
  framesBasePath = '/frames/hero',
  frameCount = DEFAULT_FRAME_COUNT,
  fps = DEFAULT_FPS,
  videoSrc = '/videos/hero-animation-optimized.mp4',
  fallbackVideoSrc = '/videos/hero-animation.mp4',
  pixelsPerSecond = 380,
}: ScrollVideoHeroProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bottomBlendRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) {
      return;
    }

    const ctx2d = canvas.getContext('2d', { alpha: false });
    if (!ctx2d) {
      return;
    }

    let isDisposed = false;
    let gsapCtx: gsap.Context | null = null;
    let rafId: number | null = null;
    let targetFrameIndex = 0;
    let lastExactDrawnIndex = -1;
    let lastRenderedIndex = -1;
    let decodedCount = 0;
    let activeDecodeWorkers = 0;

    const isCompactViewport =
      window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 768;
    const maxDecodedBitmaps = isCompactViewport ? 48 : 84;

    const abortController = new AbortController();
    const frameBlobs: Array<Blob | null> = new Array(frameCount).fill(null);
    const frames: Array<DecodedFrame | null> = new Array(frameCount).fill(null);
    const fetchStates: Array<'idle' | 'loading' | 'ready' | 'error'> = new Array(frameCount).fill(
      'idle',
    );
    const decodeInFlight = new Set<number>();

    // Seed coarse keyframes across the timeline so fast initial jumps have nearby frames early
    const coarseSeeds = new Set<number>();
    const stride = Math.max(1, Math.floor(frameCount / 10));
    for (let i = 0; i < frameCount; i += stride) {
      coarseSeeds.add(i);
    }
    coarseSeeds.add(frameCount - 1);

    const syncCanvasSize = () => {
      const rect = section.getBoundingClientRect();
      // Match source 1440px resolution ceiling on desktop so drawImage avoids costly upsampling
      const maxDpr = rect.width >= 1280 ? 1 : 1.5;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const nextWidth = Math.max(1, Math.round(rect.width * dpr));
      const nextHeight = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
        lastExactDrawnIndex = -1;
        lastRenderedIndex = -1;
      }
    };

    const findNearestReadyFrame = (desiredIndex: number): number => {
      if (frames[desiredIndex]) {
        return desiredIndex;
      }
      for (let offset = 1; offset < frameCount; offset++) {
        const prev = desiredIndex - offset;
        if (prev >= 0 && frames[prev]) {
          return prev;
        }
        const next = desiredIndex + offset;
        if (next < frameCount && frames[next]) {
          return next;
        }
      }
      return -1;
    };

    const cancelPendingDraw = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const drawFrameNow = () => {
      cancelPendingDraw();
      if (isDisposed || lastExactDrawnIndex === targetFrameIndex) {
        return;
      }

      const renderIndex = findNearestReadyFrame(targetFrameIndex);
      if (renderIndex === -1) {
        return;
      }

      const frameMedia = frames[renderIndex];
      if (!frameMedia) {
        return;
      }

      if (renderIndex !== lastRenderedIndex || lastExactDrawnIndex === -1) {
        drawCover(ctx2d, frameMedia, canvas.width, canvas.height);
        lastRenderedIndex = renderIndex;
      }

      if (renderIndex === targetFrameIndex) {
        lastExactDrawnIndex = targetFrameIndex;
      }
    };

    const scheduleDraw = () => {
      if (isDisposed || rafId !== null) {
        return;
      }
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        drawFrameNow();
      });
    };

    const evictFurthestBitmapIfNeeded = () => {
      while (decodedCount > maxDecodedBitmaps) {
        let furthestIndex = -1;
        let furthestDistance = -1;

        for (let i = 0; i < frameCount; i++) {
          if (!frames[i] || i === targetFrameIndex || i === lastRenderedIndex) {
            continue;
          }
          const distance = Math.abs(i - targetFrameIndex);
          if (distance > furthestDistance) {
            furthestDistance = distance;
            furthestIndex = i;
          }
        }

        if (furthestIndex === -1) {
          return;
        }

        const evicted = frames[furthestIndex];
        if (evicted instanceof ImageBitmap) {
          evicted.close();
        }
        frames[furthestIndex] = null;
        decodedCount--;
      }
    };

    const pickNextFrameToDecode = (): number => {
      if (frameBlobs[targetFrameIndex] && !frames[targetFrameIndex] && !decodeInFlight.has(targetFrameIndex)) {
        return targetFrameIndex;
      }

      for (let offset = 1; offset <= DECODE_LOOKAHEAD_RADIUS; offset++) {
        const next = targetFrameIndex + offset;
        if (next < frameCount && frameBlobs[next] && !frames[next] && !decodeInFlight.has(next)) {
          return next;
        }
        const prev = targetFrameIndex - offset;
        if (prev >= 0 && frameBlobs[prev] && !frames[prev] && !decodeInFlight.has(prev)) {
          return prev;
        }
      }

      return -1;
    };

    const decodeOne = async (index: number) => {
      const blob = frameBlobs[index];
      if (!blob || isDisposed || frames[index] || decodeInFlight.has(index)) {
        return;
      }

      decodeInFlight.add(index);
      try {
        const decoded = await decodeFrameBlob(blob, isCompactViewport);
        if (isDisposed) {
          if (decoded instanceof ImageBitmap) {
            decoded.close();
          }
          return;
        }

        if (!frames[index]) {
          frames[index] = decoded;
          decodedCount++;
          evictFurthestBitmapIfNeeded();
        } else if (decoded instanceof ImageBitmap) {
          decoded.close();
        }

        if (index === targetFrameIndex || lastRenderedIndex === -1) {
          scheduleDraw();
        }
      } catch {
        // Ignore transient decode failure
      } finally {
        decodeInFlight.delete(index);
      }
    };

    const kickDecodeQueue = () => {
      while (!isDisposed && activeDecodeWorkers < DECODE_CONCURRENCY) {
        const nextIndex = pickNextFrameToDecode();
        if (nextIndex === -1) {
          break;
        }
        activeDecodeWorkers++;
        void (async () => {
          try {
            let current = nextIndex;
            while (!isDisposed && current !== -1) {
              await decodeOne(current);
              current = pickNextFrameToDecode();
            }
          } finally {
            activeDecodeWorkers--;
          }
        })();
      }
    };

    const pickNextFrameToFetch = (): number => {
      let bestIndex = -1;
      let bestScore = Number.POSITIVE_INFINITY;

      for (let i = 0; i < frameCount; i++) {
        if (fetchStates[i] !== 'idle') {
          continue;
        }
        const distance = Math.abs(i - targetFrameIndex);
        const coarseBonus = coarseSeeds.has(i) && distance > 8 ? -frameCount * 0.25 : 0;
        const score = distance + coarseBonus;
        if (score < bestScore) {
          bestScore = score;
          bestIndex = i;
        }
      }

      return bestIndex;
    };

    const loadSingleFrame = async (index: number): Promise<boolean> => {
      if (isDisposed || fetchStates[index] !== 'idle') {
        return false;
      }

      fetchStates[index] = 'loading';
      try {
        const response = await fetch(getFrameUrl(framesBasePath, index), {
          signal: abortController.signal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const blob = await response.blob();
        if (isDisposed) {
          return false;
        }

        frameBlobs[index] = blob;
        fetchStates[index] = 'ready';

        if (index === 0 && lastRenderedIndex === -1) {
          await decodeOne(0);
        } else if (Math.abs(index - targetFrameIndex) <= DECODE_LOOKAHEAD_RADIUS) {
          kickDecodeQueue();
        }
        return true;
      } catch {
        if (!isDisposed) {
          fetchStates[index] = 'error';
        }
        return false;
      }
    };

    const startProgressivePreload = () => {
      const runWorker = async () => {
        while (!isDisposed) {
          const nextIndex = pickNextFrameToFetch();
          if (nextIndex === -1) {
            return;
          }
          await loadSingleFrame(nextIndex);
        }
      };

      for (let w = 0; w < FETCH_CONCURRENCY; w++) {
        void runWorker();
      }
    };

    const initScrollAnimation = () => {
      if (isDisposed || gsapCtx) {
        return;
      }

      const duration = frameCount / fps;

      gsapCtx = gsap.context(() => {
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () =>
              `+=${Math.max(
                Math.round(window.innerHeight * 2.5),
                Math.round(duration * pixelsPerSecond),
              )}`,
            pin: true,
            pinSpacing: true,
            scrub: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            refreshPriority: 10,
            onUpdate: (self) => {
              const clampedProgress = Math.min(Math.max(self.progress, 0), 1);
              const nextFrame = Math.min(
                frameCount - 1,
                Math.max(0, Math.round(clampedProgress * (frameCount - 1))),
              );

              if (nextFrame !== targetFrameIndex) {
                targetFrameIndex = nextFrame;
                drawFrameNow();
                kickDecodeQueue();
              }
            },
          },
        });

        if (progressBarRef.current) {
          timeline.to(
            progressBarRef.current,
            {
              scaleX: 1,
              ease: 'none',
              duration: 1,
            },
            0,
          );
        }

        if (overlayRef.current) {
          timeline.to(
            overlayRef.current,
            {
              opacity: 0.15,
              y: -16,
              ease: 'power1.out',
              duration: 0.35,
            },
            0.05,
          );
          timeline.to(
            overlayRef.current,
            {
              opacity: 0,
              ease: 'power1.in',
              duration: 0.2,
            },
            0.76,
          );
        }

        if (bottomBlendRef.current) {
          timeline.to(
            bottomBlendRef.current,
            {
              opacity: 1,
              ease: 'power1.inOut',
              duration: 0.24,
            },
            0.76,
          );
        }
      }, section);

      // Re-sort and sync downstream ScrollTriggers after async pin creation
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    };

    const resizeObserver = new ResizeObserver(() => {
      if (isDisposed) {
        return;
      }
      syncCanvasSize();
      scheduleDraw();
    });

    syncCanvasSize();
    resizeObserver.observe(section);

    // Load frame 0 immediately to guarantee first-frame render without blank screen,
    // then initialize ScrollTrigger and progressively stream remaining frames.
    void loadSingleFrame(0).then((loadedFirstFrame) => {
      if (isDisposed) {
        return;
      }
      if (!loadedFirstFrame) {
        setLoadError(true);
        return;
      }
      setLoadError((prev) => (prev ? false : prev));
      drawFrameNow();
      initScrollAnimation();
      startProgressivePreload();
    });

    return () => {
      isDisposed = true;
      abortController.abort();
      resizeObserver.disconnect();
      cancelPendingDraw();
      if (gsapCtx) {
        gsapCtx.revert();
      }
      for (let i = 0; i < frames.length; i++) {
        const frame = frames[i];
        if (frame instanceof ImageBitmap) {
          frame.close();
        }
        frames[i] = null;
        frameBlobs[i] = null;
      }
      decodeInFlight.clear();
    };
  }, [framesBasePath, frameCount, fps, pixelsPerSecond]);

  return (
    <section
      ref={sectionRef}
      className="hero-video-section"
      aria-label="Hikki Pikki Hair Oil Product Animation"
    >
      <canvas
        ref={canvasRef}
        className="hero-video-media"
        aria-label="Hikki Pikki Adiwasi Hair Oil scroll-driven animation"
      />

      <div className="hero-video-scrim" aria-hidden="true" />
      <div ref={bottomBlendRef} className="hero-bottom-blend" aria-hidden="true" />

      <div ref={overlayRef} className="hero-video-overlay">
        <header className="hero-brand-bar">
          <BrandLogo className="hero-brand-logo" loading="eager" />
          <span className="hero-tag">Cold-Pressed Botanical Elixir</span>
        </header>

        <div className="hero-bottom-bar">
          <div className="hero-headline-group">
            <p className="hero-eyebrow">Heritage Herbal Infusion</p>
            <h1 className="hero-title">Rooted in Forest Alchemy.</h1>
            <p className="hero-subtitle">
              Slow-steeped with wild Adivasi botanicals, bhringraj, and cold-pressed sesame to
              restore density and natural sheen.
            </p>
          </div>

          <div className="hero-scroll-cue" aria-hidden="true">
            <span>Scroll to reveal</span>
            <div className="hero-progress-track">
              <div ref={progressBarRef} className="hero-progress-fill" />
            </div>
          </div>
        </div>
      </div>

      {loadError && (
        <div className="hero-missing-video-notice" role="status">
          <p>
            Waiting for hero animation frames or video asset at{' '}
            <code>public{fallbackVideoSrc || videoSrc}</code>.
          </p>
        </div>
      )}
    </section>
  );
}
