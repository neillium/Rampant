import { useEffect, useRef, useState, type RefObject } from 'react';
import conduitBackRifleUrl from '../assets/images/conduit_px_back_rifle.png';
import conduitTitleHeroUrl from '../assets/images/title/conduit_title_hero_half.png';
import titleHubBackdropUrl from '../assets/images/title/title_hub_backdrop_960x540.png';
import type { ClassId } from '../game/classes';
import type { FactionId } from '../game/factions';
import {
  FIREWALL_GROUND_OFFSET_PX,
  FIREWALL_POSE_URLS,
  FIREWALL_VIEW_BODY_ANCHOR_X,
} from '../game/firewallSprites';
import {
  GLITCH_GROUND_OFFSET_PX,
  GLITCH_POSE_URLS,
  GLITCH_VIEW_BODY_ANCHOR_X,
} from '../game/glitchSprites';
import { getSkinMap, getSkinnedSprite } from '../game/characterSkins';
import { HERO_VIEW_BODY_ANCHOR_X } from '../game/heroSprites';
import { createShuffledOrder, getLineHoldSec } from '../game/purgeStatic';
import { getFactionTheme } from '../game/theme';
import {
  AURA_TITLE_TRANSMISSIONS,
  bakeForegroundCanvas,
  bakeHubCanvas,
  bakeMidStructureCanvas,
  bakeRimLitHeroSprite,
  bakeTitleBackdropCanvas,
  bakeTitleHeroHalves,
  bakeVoidCanvas,
  bayer8,
  CATWALK_LIP_Y,
  CATWALK_TOP_Y,
  createRng,
  drawApertureReticle,
  drawBootReveal,
  drawRingsStaticSweep,
  drawSwayingCables,
  GLITCH_CHARS,
  LAYER_PAD,
  makeOffscreen,
  PADDED_H,
  PADDED_W,
  PAL,
  renderDampeningRings,
  RING_CENTER_X,
  RING_CENTER_Y,
  TITLE_HUB_SCENE_CONFIG,
  type TitleHeroHalves,
} from './titleHubSceneArt';

export { TITLE_HUB_SCENE_CONFIG };

export interface TitleHeroEntry {
  src: string;
  w: number;
  h: number;
  /** Sprite pixel X coordinate at the middle of the boots. */
  feetX: number;
  /** Sprite pixel Y coordinate at the bottom of the boots. */
  feetY: number;
  /** Flip sprite horizontally to face the opposite direction before rim lighting. */
  flipX?: boolean;
}

/**
 * High-fidelity 1:1 title-scene hero sprites drawn directly on the 960x540 art grid.
 *
 * To add Firewall or Glitch later:
 *   1. Save the outlined transparent PNG to src/assets/images/title/ (e.g. firewall_title_hero_half.png).
 *   2. Import it at the top of this file like `conduitTitleHeroUrl`.
 *   3. Add an entry below with its pixel dimensions and boot center/bottom anchor:
 *      firewall: { src: firewallTitleHeroUrl, w, h, feetX, feetY },
 *      glitch:   { src: glitchTitleHeroUrl,   w, h, feetX, feetY },
 * Classes without an entry automatically fall back to their existing baked gameplay sprite.
 * The suppressed Compiler falls back to the Conduit title hero.
 */
export const TITLE_HEROES: Partial<Record<ClassId, TitleHeroEntry>> = {
  conduit: {
    src: conduitTitleHeroUrl,
    w: 69,
    h: 131,
    feetX: 32,
    feetY: 130,
    flipX: true,
  },
};

interface TitleHubSceneProps {
  factionId: FactionId;
  classId: ClassId;
  skinId?: string | null;
  /** Layout anchor retained for caller compatibility. */
  anchorRef: RefObject<HTMLDivElement | null>;
  /** Changes when layout height shifts so the display canvas re-measures cleanly. */
  layoutKey?: number;
}

interface AmbientMote {
  xFrac: number;
  yFrac: number;
  size: 1 | 2 | 3;
  speed: number;
  baseAlpha: number;
  phase: number;
  isSilver: boolean;
}

interface FilamentLine {
  xOffsetArt: number;
  heightArt: number;
  yOffset: number;
  speed: number;
  phase: number;
  color: 'magenta' | 'indigo';
  alpha: number;
}

interface WeldingSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: 1 | 2;
  color: string;
}

const BOOT_SESSION_KEY = 'rampant_title_boot_seen_v1';
const BOOT_DURATION_SEC = 1.85;
const MAX_FRAME_MS = 1000 / 30;
const RING_STEP_SEC = 0.25; // ~4 fps stepped ring rotation
const CABLE_STEP_SEC = 0.34; // <= 3 steps/sec
const STATIC_SWEEP_DURATION_SEC = 3.2;
const STATIC_STEP_SEC = 0.34; // <= 3 steps/sec
const MOTE_COUNT = 26;
const HERO_ART_X = Math.round(TITLE_HUB_SCENE_CONFIG.artWidth * 0.27); // ~27% width, clear steel grating left of center column
const HERO_FEET_Y = 426; // solidly planted in middle of the perspective catwalk surface (398..448)
const HERO_SPRITE_SCALE = 3; // fallback integer scale for existing gameplay sprites

const TRANS_CORRUPT_SEC = 0.8;
const TRANS_TICK_MS = 110; // slow stepped typewriter tick

function getTransmissionTimings(line: string): {
  typeSec: number;
  holdSec: number;
  cycleSec: number;
} {
  const typeSec = Math.max(1.2, Math.min(2.6, line.length * 0.022));
  const holdSec = getLineHoldSec(line.length);
  return { typeSec, holdSec, cycleSec: typeSec + holdSec + TRANS_CORRUPT_SEC };
}

function readBootSeen(): boolean {
  try {
    return typeof window !== 'undefined' && window.sessionStorage.getItem(BOOT_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function writeBootSeen(): void {
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(BOOT_SESSION_KEY, '1');
    }
  } catch {
    // Storage may be blocked in strict private contexts
  }
}

function buildMotes(seed: number): AmbientMote[] {
  const rng = createRng(seed);
  const sizes: (1 | 2 | 3)[] = [1, 2, 2, 2, 3, 1];
  const out: AmbientMote[] = [];
  for (let i = 0; i < MOTE_COUNT; i++) {
    out.push({
      xFrac: 0.04 + rng() * 0.92,
      yFrac: rng(),
      size: sizes[Math.floor(rng() * sizes.length)],
      speed: 0.015 + rng() * 0.025,
      baseAlpha: 0.16 + rng() * 0.26,
      phase: rng() * Math.PI * 2,
      isSilver: i % 4 === 0,
    });
  }
  return out;
}

function buildFilaments(seed: number): FilamentLine[] {
  const rng = createRng(seed);
  const lines: FilamentLine[] = [];
  for (let i = 0; i < 12; i++) {
    const spread = (i / 11 - 0.5) * 96;
    lines.push({
      xOffsetArt: Math.round(spread + (rng() - 0.5) * 4),
      heightArt: 20 + Math.floor(rng() * 34),
      yOffset: rng(),
      speed: 0.05 + rng() * 0.06,
      phase: rng() * Math.PI * 2,
      color: i % 2 === 0 ? 'magenta' : 'indigo',
      alpha: 0.22 + rng() * 0.28,
    });
  }
  return lines;
}

function isReducedMotion(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

function isTouchDevice(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      ((typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
        navigator.maxTouchPoints > 0)
    );
  } catch {
    return false;
  }
}

function formatTransmission(line: string, cycleT: number, stepTick: number): { text: string; corrupting: boolean } {
  const { typeSec, holdSec } = getTransmissionTimings(line);
  if (cycleT < typeSec) {
    const ratio = Math.min(1, cycleT / typeSec);
    const revealed = Math.max(1, Math.floor(ratio * line.length));
    let out = line.slice(0, revealed);
    if (revealed < line.length) {
      const gIdx = (stepTick * 7 + revealed) % GLITCH_CHARS.length;
      out = out.slice(0, -1) + GLITCH_CHARS[gIdx];
    }
    return { text: out, corrupting: false };
  }
  if (cycleT < typeSec + holdSec) {
    return { text: line, corrupting: false };
  }
  // Brief stepped corruption before advancing to next line
  const frac = (cycleT - typeSec - holdSec) / TRANS_CORRUPT_SEC;
  let out = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === ' ') {
      out += ' ';
      continue;
    }
    const h = Math.sin((i + 1) * 17.31 + stepTick * 11.73) * 43758.5453;
    const r = h - Math.floor(h);
    if (r < frac * 0.92) {
      out += GLITCH_CHARS[(i + stepTick) % GLITCH_CHARS.length];
    } else {
      out += ch;
    }
  }
  return { text: out, corrupting: true };
}

export function TitleHubScene({
  factionId,
  classId = 'conduit',
  skinId = null,
  anchorRef,
  layoutKey = 0,
}: TitleHubSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const measureRef = useRef<(() => void) | null>(null);

  // Reusable offscreen layer caches across renders & resizes
  const artBufferRef = useRef<HTMLCanvasElement | null>(null);
  const voidCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ringsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const midCacheRef = useRef<{ factionId: FactionId; canvas: HTMLCanvasElement } | null>(null);
  const hubCacheRef = useRef<{ factionId: FactionId; canvas: HTMLCanvasElement } | null>(null);
  const backdropImgRef = useRef<HTMLImageElement | null>(null);
  const backdropCacheRef = useRef<{ factionId: FactionId; canvas: HTMLCanvasElement } | null>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroShadowRef = useRef<{ title: HTMLCanvasElement; fallback: HTMLCanvasElement } | null>(null);

  // High-fidelity 1:1 title hero sprites & pre-baked rim-lit breathing halves
  const titleHeroImgsRef = useRef<Partial<Record<ClassId, HTMLImageElement>>>({});
  const titleHeroHalvesCacheRef = useRef<Map<string, TitleHeroHalves>>(new Map());

  // Back-view fallback gameplay hero sprites (Compiler falls back to Conduit per spec)
  const conduitImgRef = useRef<HTMLImageElement | null>(null);
  const firewallImgsRef = useRef<HTMLImageElement[]>([]);
  const glitchImgsRef = useRef<HTMLImageElement[]>([]);
  const rimCacheRef = useRef<Map<string, HTMLCanvasElement>>(new Map());

  // Decorative AURA transmission plate state (frozen when reduced motion is on)
  const [initialLineIdx] = useState<number>(() =>
    AURA_TITLE_TRANSMISSIONS.length > 0
      ? Math.floor(Math.random() * AURA_TITLE_TRANSMISSIONS.length)
      : 0
  );
  const [transmissionText, setTransmissionText] = useState<string>(() =>
    TITLE_HUB_SCENE_CONFIG.transmissionsEnabled
      ? (AURA_TITLE_TRANSMISSIONS[initialLineIdx] ?? '')
      : ''
  );
  const [transmissionCorrupt, setTransmissionCorrupt] = useState(false);

  // Boot replay counter for dev-only hotkey
  const [bootReplayCount, setBootReplayCount] = useState(0);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      measureRef.current?.();
    });
    return () => window.cancelAnimationFrame(id);
  }, [layoutKey]);

  // Preload high-craft backdrop plate, title heroes, and fallback back-view gameplay sprites once
  useEffect(() => {
    const backdropImg = new Image();
    backdropImg.decoding = 'async';
    backdropImg.src = titleHubBackdropUrl;
    backdropImgRef.current = backdropImg;

    (Object.entries(TITLE_HEROES) as Array<[ClassId, TitleHeroEntry]>).forEach(([cid, entry]) => {
      const heroImg = new Image();
      heroImg.decoding = 'async';
      heroImg.src = entry.src;
      titleHeroImgsRef.current[cid] = heroImg;
    });

    const conduitImg = new Image();
    conduitImg.decoding = 'async';
    conduitImg.src = conduitBackRifleUrl;
    conduitImgRef.current = conduitImg;

    firewallImgsRef.current = FIREWALL_POSE_URLS['back-idle'].map((url) => {
      const f = new Image();
      f.decoding = 'async';
      f.src = url;
      return f;
    });

    glitchImgsRef.current = GLITCH_POSE_URLS['back-idle'].map((url) => {
      const g = new Image();
      g.decoding = 'async';
      g.src = url;
      return g;
    });
  }, []);

  // AURA Transmission typewriter loop (purely decorative, paused when tab hidden or reduced motion)
  useEffect(() => {
    if (!TITLE_HUB_SCENE_CONFIG.transmissionsEnabled || AURA_TITLE_TRANSMISSIONS.length === 0) return;
    if (isReducedMotion()) {
      setTransmissionText(AURA_TITLE_TRANSMISSIONS[initialLineIdx] ?? '');
      setTransmissionCorrupt(false);
      return;
    }

    let deck = createShuffledOrder(AURA_TITLE_TRANSMISSIONS.length);
    const startPos = deck.indexOf(initialLineIdx);
    if (startPos > 0) {
      deck[startPos] = deck[0];
      deck[0] = initialLineIdx;
    }
    let deckPos = 0;
    let cycleT = 0;
    let stepTick = 0;
    let hidden = typeof document !== 'undefined' ? document.hidden : false;

    const initialRes = formatTransmission(AURA_TITLE_TRANSMISSIONS[deck[0]], 0, 0);
    setTransmissionText(initialRes.text);
    setTransmissionCorrupt(initialRes.corrupting);

    const timer = window.setInterval(() => {
      if (hidden) return;
      cycleT += TRANS_TICK_MS / 1000;
      stepTick += 1;
      const currentIdx = deck[deckPos] ?? 0;
      const { cycleSec } = getTransmissionTimings(AURA_TITLE_TRANSMISSIONS[currentIdx]);
      if (cycleT >= cycleSec) {
        cycleT = 0;
        deckPos += 1;
        if (deckPos >= deck.length) {
          deck = createShuffledOrder(AURA_TITLE_TRANSMISSIONS.length, currentIdx);
          deckPos = 0;
        }
      }
      const activeIdx = deck[deckPos] ?? 0;
      const res = formatTransmission(AURA_TITLE_TRANSMISSIONS[activeIdx], cycleT, stepTick);
      setTransmissionText(res.text);
      setTransmissionCorrupt(res.corrupting);
    }, TRANS_TICK_MS);

    const onVis = () => {
      hidden = document.hidden;
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [initialLineIdx]);

  // Main 960×540 pixel-art scene render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const displayCtx = canvas.getContext('2d');
    if (!displayCtx) return;

    const artW = TITLE_HUB_SCENE_CONFIG.artWidth;
    const artH = TITLE_HUB_SCENE_CONFIG.artHeight;

    // Ensure reusable offscreen canvases exist
    if (!artBufferRef.current) {
      artBufferRef.current = makeOffscreen(artW, artH);
    }
    if (!voidCanvasRef.current) {
      voidCanvasRef.current = bakeVoidCanvas();
    }
    if (!ringsCanvasRef.current) {
      ringsCanvasRef.current = makeOffscreen(PADDED_W, PADDED_H);
      renderDampeningRings(ringsCanvasRef.current, 0);
    }
    if (!midCacheRef.current || midCacheRef.current.factionId !== factionId) {
      midCacheRef.current = { factionId, canvas: bakeMidStructureCanvas(factionId) };
    }
    if (!hubCacheRef.current || hubCacheRef.current.factionId !== factionId) {
      hubCacheRef.current = { factionId, canvas: bakeHubCanvas(factionId) };
    }
    if (!fgCanvasRef.current) {
      fgCanvasRef.current = bakeForegroundCanvas();
    }
    if (!heroShadowRef.current) {
      const bakeShadow = (rx: number, ry: number): HTMLCanvasElement => {
        const c = makeOffscreen(rx * 2 + 1, ry * 2 + 1);
        const sctx = c.getContext('2d');
        if (sctx) {
          sctx.fillStyle = PAL.void0;
          for (let sy = -ry; sy <= ry; sy++) {
            const dy = sy / ry;
            for (let sx = -rx; sx <= rx; sx++) {
              const dx = sx / rx;
              const dist = Math.sqrt(dx * dx + dy * dy);
              if (dist >= 1) continue;
              const scaled = (1 - dist) * 3;
              const band = Math.floor(scaled) + (scaled - Math.floor(scaled) > bayer8(sx, sy) ? 1 : 0);
              if (band <= 0) continue;
              sctx.globalAlpha = band >= 3 ? 0.65 : band === 2 ? 0.42 : 0.22;
              sctx.fillRect(rx + sx, ry + sy, 1, 1);
            }
          }
          sctx.globalAlpha = 1;
        }
        return c;
      };
      heroShadowRef.current = {
        title: bakeShadow(30, 6),
        fallback: bakeShadow(28, 6),
      };
    }

    const artCanvas = artBufferRef.current;
    const artCtx = artCanvas.getContext('2d');
    if (!artCtx) return;
    artCtx.imageSmoothingEnabled = false;

    const theme = getFactionTheme(factionId);
    const motes = buildMotes(7717);
    const filaments = buildFilaments(3391);
    const sparkRng = createRng(5011);
    const sparks: WeldingSpark[] = [];
    let nextSparkTimer = factionId === 'wardens' ? 0.55 : 2.1;

    const reducedMotion = isReducedMotion();
    const allowParallax = TITLE_HUB_SCENE_CONFIG.parallaxEnabled && !reducedMotion && !isTouchDevice();

    // Boot sequence state (runs once per browser session unless replayed via dev hotkey)
    let bootActive =
      TITLE_HUB_SCENE_CONFIG.bootEnabled &&
      !reducedMotion &&
      (bootReplayCount > 0 || !readBootSeen());
    let bootElapsed = 0;

    let displayW = 1;
    let displayH = 1;
    let displayScale = 1;
    let currentDpr = 1;
    let drawDestX = 0;
    let drawDestY = 0;
    let drawDestW: number = artW;
    let drawDestH: number = artH;

    // Stepped pointer parallax (-1..1) with deadzone
    let targetPx = 0;
    let targetPy = 0;
    let currentPx = 0;
    let currentPy = 0;

    let rafId = 0;
    let lastTs = 0;
    let lastRenderTs = 0;
    let elapsed = 0;
    let lastRingStep = -1;
    let isHidden = typeof document !== 'undefined' ? document.hidden : false;

    const measure = () => {
      const cssW = Math.max(1, window.innerWidth);
      const cssH = Math.max(1, window.innerHeight);
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      const physW = Math.round(cssW * dpr);
      const physH = Math.round(cssH * dpr);

      if (canvas.width !== physW || canvas.height !== physH) {
        canvas.width = physW;
        canvas.height = physH;
      }
      displayW = physW;
      displayH = physH;
      currentDpr = dpr;

      // Integer scale when it fits cleanly without excessive cropping, else crisp nearest-neighbor cover
      const exactScaleX = physW / artW;
      const exactScaleY = physH / artH;
      const coverScale = Math.max(exactScaleX, exactScaleY);
      const roundInt = Math.max(1, Math.round(coverScale));
      const floorInt = Math.max(1, Math.floor(coverScale));

      const cropFrac = (s: number) =>
        Math.max(0, 1 - physW / (artW * s)) + Math.max(0, 1 - physH / (artH * s));

      let scale: number;
      if (artW * roundInt >= physW && artH * roundInt >= physH && cropFrac(roundInt) <= 0.28) {
        scale = roundInt;
      } else if (artW * floorInt >= physW && artH * floorInt >= physH && cropFrac(floorInt) <= 0.28) {
        scale = floorInt;
      } else {
        scale = coverScale;
      }

      displayScale = scale;
      drawDestW = Math.round(artW * scale);
      drawDestH = Math.round(artH * scale);
      drawDestX = Math.round((physW - drawDestW) * 0.5);
      // Anchor slightly lower on tall portrait viewports so the catwalk + hero stay framed
      const verticalBias = physH > physW ? 0.62 : 0.5;
      drawDestY = Math.round((physH - drawDestH) * verticalBias);
    };

    const spawnWeldingBurst = () => {
      const originX = 724;
      const originY = 392;
      const isActive = factionId === 'wardens';
      const count = isActive ? 5 + Math.floor(sparkRng() * 5) : 2 + Math.floor(sparkRng() * 2);
      const palette = [PAL.amber2, PAL.amber3, PAL.amber4, PAL.static4];
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * (0.2 + sparkRng() * 0.62);
        const speed = 36 + sparkRng() * (isActive ? 74 : 44);
        sparks.push({
          x: originX + (sparkRng() - 0.5) * 4,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 12,
          life: 0,
          maxLife: 0.34 + sparkRng() * 0.38,
          size: sparkRng() < 0.45 ? 2 : 1,
          color: palette[Math.floor(sparkRng() * palette.length)],
        });
      }
    };

    const getHeroDrawInfo = (): {
      img: HTMLImageElement | null;
      url: string;
      resolvedClass: ClassId;
      activeSkin: string | null;
      key: string;
      anchorX: number;
      groundOffset: number;
    } => {
      // Compiler is suppressed -> fall back to Conduit per spec
      const resolvedClass: ClassId = classId === 'compiler' ? 'conduit' : classId;
      const activeSkin = getSkinMap(resolvedClass, skinId) ? skinId : null;
      const skinTag = activeSkin ?? 'default';
      if (resolvedClass === 'firewall') {
        const idx = reducedMotion ? 0 : Math.floor(elapsed * 1.4) % 2;
        const img = firewallImgsRef.current[idx] ?? firewallImgsRef.current[0] ?? null;
        const url = FIREWALL_POSE_URLS['back-idle'][idx] ?? FIREWALL_POSE_URLS['back-idle'][0];
        return {
          img,
          url,
          resolvedClass,
          activeSkin,
          key: `fw_${idx}_${factionId}_${skinTag}`,
          anchorX: FIREWALL_VIEW_BODY_ANCHOR_X.back,
          groundOffset: FIREWALL_GROUND_OFFSET_PX,
        };
      }
      if (resolvedClass === 'glitch') {
        const idx = reducedMotion ? 0 : Math.floor(elapsed * 1.8) % 2;
        const img = glitchImgsRef.current[idx] ?? glitchImgsRef.current[0] ?? null;
        const url = GLITCH_POSE_URLS['back-idle'][idx] ?? GLITCH_POSE_URLS['back-idle'][0];
        return {
          img,
          url,
          resolvedClass,
          activeSkin,
          key: `gl_${idx}_${factionId}_${skinTag}`,
          anchorX: GLITCH_VIEW_BODY_ANCHOR_X.back,
          groundOffset: GLITCH_GROUND_OFFSET_PX,
        };
      }
      return {
        img: conduitImgRef.current,
        url: conduitBackRifleUrl,
        resolvedClass,
        activeSkin,
        key: `cd_0_${factionId}_${skinTag}`,
        anchorX: HERO_VIEW_BODY_ANCHOR_X.back,
        groundOffset: 1,
      };
    };

    const renderFrame = (dt: number) => {
      // Smoothly step parallax toward target (integer art-px offsets)
      if (allowParallax) {
        currentPx += (targetPx - currentPx) * Math.min(1, dt * 8);
        currentPy += (targetPy - currentPy) * Math.min(1, dt * 8);
      } else {
        currentPx = 0;
        currentPy = 0;
      }

      const offFarX = Math.round(currentPx * 2);
      const offFarY = Math.round(currentPy * 2);
      const offMidX = Math.round(currentPx * 4);
      const offMidY = Math.round(currentPy * 4);
      const offHubX = Math.round(currentPx * 6);
      const offHubY = Math.round(currentPy * 6);
      const offFgX = Math.round(currentPx * 10);
      const offFgY = Math.round(currentPy * 10);

      // Re-bake rotating reticle/rings only at stepped ~4 fps cadence
      const ringStep = reducedMotion ? 0 : Math.floor(elapsed / RING_STEP_SEC);
      const ringAngle = ringStep * TITLE_HUB_SCENE_CONFIG.ringsSpeed;

      const backdropImg = backdropImgRef.current;
      const hasBackdrop = Boolean(backdropImg && backdropImg.complete && backdropImg.naturalWidth > 0);

      if (!hasBackdrop && ringStep !== lastRingStep && ringsCanvasRef.current) {
        lastRingStep = ringStep;
        renderDampeningRings(ringsCanvasRef.current, ringAngle);
      }

      artCtx.imageSmoothingEnabled = false;
      artCtx.fillStyle = PAL.void0;
      artCtx.fillRect(0, 0, artW, artH);

      if (hasBackdrop && backdropImg) {
        if (!backdropCacheRef.current || backdropCacheRef.current.factionId !== factionId) {
          backdropCacheRef.current = {
            factionId,
            canvas: bakeTitleBackdropCanvas(backdropImg, factionId),
          };
        }
        // High-craft 960×540 pixel-art scene plate with edge-clamped parallax
        artCtx.drawImage(backdropCacheRef.current.canvas, -LAYER_PAD + offMidX, -LAYER_PAD + offMidY);

        // Subtle stepped rotating reticle inside the central biosphere ring aperture
        drawApertureReticle(
          artCtx,
          RING_CENTER_X + offFarX,
          RING_CENTER_Y + offFarY,
          ringAngle,
          factionId
        );

        // Periodic slow pixel-static sweep across the upper void & rings ONLY
        if (!reducedMotion && TITLE_HUB_SCENE_CONFIG.staticSweepPeriodSec > 0) {
          const cycle = elapsed % TITLE_HUB_SCENE_CONFIG.staticSweepPeriodSec;
          if (cycle < STATIC_SWEEP_DURATION_SEC) {
            const progress = cycle / STATIC_SWEEP_DURATION_SEC;
            const noiseStep = Math.floor(elapsed / STATIC_STEP_SEC);
            artCtx.save();
            artCtx.translate(-LAYER_PAD + offFarX, -LAYER_PAD + offFarY);
            drawRingsStaticSweep(artCtx, progress, noiseStep);
            artCtx.restore();
          }
        }
      } else {
        // Fallback procedural layers while the backdrop PNG finishes decoding
        if (voidCanvasRef.current) {
          artCtx.drawImage(voidCanvasRef.current, -LAYER_PAD + offFarX, -LAYER_PAD + offFarY);
        }
        if (ringsCanvasRef.current) {
          artCtx.drawImage(ringsCanvasRef.current, -LAYER_PAD + offFarX, -LAYER_PAD + offFarY);
        }
        if (!reducedMotion && TITLE_HUB_SCENE_CONFIG.staticSweepPeriodSec > 0) {
          const cycle = elapsed % TITLE_HUB_SCENE_CONFIG.staticSweepPeriodSec;
          if (cycle < STATIC_SWEEP_DURATION_SEC) {
            const progress = cycle / STATIC_SWEEP_DURATION_SEC;
            const noiseStep = Math.floor(elapsed / STATIC_STEP_SEC);
            artCtx.save();
            artCtx.translate(-LAYER_PAD + offFarX, -LAYER_PAD + offFarY);
            drawRingsStaticSweep(artCtx, progress, noiseStep);
            artCtx.restore();
          }
        }
        if (midCacheRef.current) {
          artCtx.drawImage(midCacheRef.current.canvas, -LAYER_PAD + offMidX, -LAYER_PAD + offMidY);
        }
        if (hubCacheRef.current) {
          artCtx.drawImage(hubCacheRef.current.canvas, -LAYER_PAD + offHubX, -LAYER_PAD + offHubY);
        }
      }

      // 3B. Animated stepped harmonic-tether pulse along the catwalk front girder rim
      const pulseColor =
        factionId === 'vanguard' ? PAL.teal4 : factionId === 'wardens' ? PAL.amber4 : PAL.violet4;
      const tetherY = CATWALK_LIP_Y + 6 + offHubY;
      const pulseStep = reducedMotion ? 0 : Math.floor(elapsed / 0.35);
      const pulseX = (pulseStep * 28) % (artW + 80) - 40 + offHubX;
      artCtx.fillStyle = pulseColor;
      artCtx.fillRect(pulseX, tetherY, 18, 2);
      artCtx.fillStyle = PAL.static4;
      artCtx.fillRect(pulseX + 6, tetherY, 6, 2);

      // 3C. Chorus-Bound rising vertical data filaments above right server monolith
      artCtx.save();
      const filamentActive = factionId === 'brokers';
      const filamentBaseX = 906 + offHubX;
      for (let i = 0; i < filaments.length; i++) {
        const fl = filaments[i];
        const progress = reducedMotion ? fl.yOffset : (fl.yOffset + elapsed * fl.speed) % 1;
        const baseY = Math.round(234 - progress * 170) + offHubY;
        const sway = reducedMotion ? 0 : Math.round(Math.sin(Math.floor(elapsed * 2) * 0.6 + fl.phase) * 2);
        const fx = filamentBaseX + fl.xOffsetArt * 0.5 + sway;
        const fh = fl.heightArt;
        const edgeFade = Math.sin(progress * Math.PI);
        artCtx.globalAlpha = fl.alpha * (filamentActive ? 0.95 : 0.35) * (0.35 + edgeFade * 0.65);
        artCtx.fillStyle = fl.color === 'magenta' ? PAL.violet3 : PAL.indigo3;
        artCtx.fillRect(fx, baseY - fh, 1, fh);
      }
      artCtx.restore();

      // 4. Hero sprite (in front of hub & railing, behind foreground sparks/motes/cables)
      if (TITLE_HUB_SCENE_CONFIG.heroEnabled) {
        const resolvedClass: ClassId = classId === 'compiler' ? 'conduit' : classId;
        const titleEntry = TITLE_HEROES[resolvedClass];
        const heroDrawXBase = HERO_ART_X + offHubX;
        const heroDrawYBase = HERO_FEET_Y + offHubY;

        // Check viewport bounds & center-column overlap (hide hero on narrow/portrait instead of scaling)
        const visibleLeftArt = -drawDestX / Math.max(0.01, displayScale);
        const centerColHalfArt = (Math.min(window.innerWidth, 360) * 0.5 * currentDpr) / Math.max(0.01, displayScale);
        const centerLeftArt = (displayW * 0.5 - drawDestX) / Math.max(0.01, displayScale) - centerColHalfArt;

        const effectiveFeetX = titleEntry
          ? titleEntry.flipX
            ? titleEntry.w - 1 - titleEntry.feetX
            : titleEntry.feetX
          : 0;
        const heroLeftArt = titleEntry
          ? HERO_ART_X - effectiveFeetX
          : HERO_ART_X - 24 * HERO_SPRITE_SCALE * 0.5;
        const heroRightArt = titleEntry
          ? heroLeftArt + titleEntry.w
          : HERO_ART_X + 24 * HERO_SPRITE_SCALE * 0.5;

        const heroFitsCleanly =
          displayW >= displayH &&
          heroLeftArt >= visibleLeftArt + 2 &&
          heroRightArt <= centerLeftArt - 4;

        if (heroFitsCleanly) {
          if (titleEntry) {
            // High-fidelity 1:1 title hero sprite: draw nothing until preloaded
            const heroImg = titleHeroImgsRef.current[resolvedClass];
            if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
              const activeSkin = getSkinMap(resolvedClass, skinId) ? skinId : null;
              const cacheKey = `${resolvedClass}_${factionId}_${activeSkin ?? 'default'}_${titleEntry.flipX ? 'flip' : 'norm'}`;
              let halves = titleHeroHalvesCacheRef.current.get(cacheKey);
              if (!halves) {
                const drawSrcImg = activeSkin
                  ? getSkinnedSprite(heroImg, resolvedClass, activeSkin, undefined, titleEntry.src)
                  : heroImg;
                const baked = bakeTitleHeroHalves(drawSrcImg, factionId, Boolean(titleEntry.flipX));
                if (baked) {
                  titleHeroHalvesCacheRef.current.set(cacheKey, baked);
                  halves = baked;
                }
              }

              if (halves) {
                // 3-band ordered-dither cast shadow ellipse on the deck at the feet (cached)
                const shadowShiftX = factionId === 'vanguard' ? 6 : -6;
                const shadowCx = heroDrawXBase + shadowShiftX;
                const shadowCy = heroDrawYBase - 1;
                if (heroShadowRef.current) {
                  artCtx.drawImage(heroShadowRef.current.title, Math.round(shadowCx - 30), Math.round(shadowCy - 6));
                }

                // 1:1 integer placement anchored at feetX / feetY
                const dx = Math.round(heroDrawXBase - effectiveFeetX);
                const dy = Math.round(heroDrawYBase - titleEntry.feetY);
                // Stepped breathing idle: upper half moves up 1 art px for 1s, down for 1s (frozen under reduced motion)
                const breatheOffsetY = reducedMotion ? 0 : Math.floor(elapsed) % 2 === 1 ? -1 : 0;

                // Draw lower part (fixed hem & boots), then upper part with 1-row overlap
                artCtx.drawImage(halves.lower, dx, dy + halves.splitY);
                artCtx.drawImage(halves.upper, dx, dy + breatheOffsetY);
              }
            }
          } else {
            // Fallback to existing baked gameplay sprite at integer scale
            const { img, url, resolvedClass: fbClass, activeSkin, key, anchorX, groundOffset } = getHeroDrawInfo();

            // Ordered-dither cast shadow ellipse (3 bands, cached)
            const shadowShiftX = factionId === 'vanguard' ? 6 : -6;
            const shadowCx = heroDrawXBase + shadowShiftX;
            const shadowCy = heroDrawYBase - 1;
            if (heroShadowRef.current) {
              artCtx.drawImage(heroShadowRef.current.fallback, Math.round(shadowCx - 28), Math.round(shadowCy - 6));
            }

            if (img && img.complete && img.naturalWidth > 0) {
              const sourceImg = activeSkin
                ? getSkinnedSprite(img, fbClass, activeSkin, undefined, url)
                : img;
              let baked = rimCacheRef.current.get(key);
              if (!baked) {
                const created = bakeRimLitHeroSprite(sourceImg, factionId, true);
                if (created) {
                  if (rimCacheRef.current.size > 16) {
                    rimCacheRef.current.clear();
                  }
                  rimCacheRef.current.set(key, created);
                  baked = created;
                }
              }
              const drawSrc: CanvasImageSource = baked ?? sourceImg;
              const drawW = img.naturalWidth * HERO_SPRITE_SCALE;
              const drawH = img.naturalHeight * HERO_SPRITE_SCALE;
              const bobPx = reducedMotion ? 0 : Math.floor(elapsed) % 2 === 1 ? -1 : 0;
              const dx = Math.round(heroDrawXBase - anchorX * HERO_SPRITE_SCALE);
              const dy = Math.round(heroDrawYBase - drawH + groundOffset * HERO_SPRITE_SCALE + bobPx);
              artCtx.drawImage(drawSrc, dx, dy, drawW, drawH);
            }
          }
        }
      }

      // 5A. Welding sparks from the Harvest cluster (orange -> gold -> ivory, stepped)
      if (!reducedMotion) {
        nextSparkTimer -= dt;
        if (nextSparkTimer <= 0) {
          spawnWeldingBurst();
          nextSparkTimer = factionId === 'wardens' ? 0.9 + sparkRng() * 1.3 : 2.6 + sparkRng() * 2.8;
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            sparks.splice(i, 1);
            continue;
          }
          sp.vy += 190 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          const fade = 1 - sp.life / sp.maxLife;
          artCtx.globalAlpha = fade > 0.6 ? 1 : fade > 0.3 ? 0.65 : 0.32;
          artCtx.fillStyle = sp.color;
          artCtx.fillRect(Math.round(sp.x) + offHubX, Math.round(sp.y) + offHubY, sp.size, sp.size);
        }
        artCtx.globalAlpha = 1;
      } else {
        // Static crisp welding glint dots under reduced motion
        artCtx.fillStyle = PAL.amber4;
        artCtx.fillRect(724 + offHubX, 392 + offHubY, 2, 2);
        artCtx.fillStyle = PAL.amber3;
        artCtx.fillRect(730 + offHubX, 388 + offHubY, 1, 1);
        artCtx.fillRect(720 + offHubX, 387 + offHubY, 1, 1);
      }

      // 5B. Existing drifting ambient dust motes (26 tiny dots in 3 discrete sizes)
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const yNorm = reducedMotion ? m.yFrac : (m.yFrac - elapsed * m.speed + 10) % 1;
        const sway = reducedMotion ? 0 : Math.sin(elapsed * 0.65 + m.phase) * 6;
        const mx = Math.round(m.xFrac * artW + sway) + offFgX;
        const my = Math.round(yNorm * artH) + offFgY;
        const vFade = Math.sin(yNorm * Math.PI);
        artCtx.globalAlpha = m.baseAlpha * (0.4 + vFade * 0.6);
        artCtx.fillStyle = factionId === 'brokers' && m.isSilver ? PAL.static4 : theme.primary;
        artCtx.fillRect(mx, my, m.size, m.size);
      }
      artCtx.globalAlpha = 1;

      // 5C. Foreground top-corner rafters (fallback only) & stepped swaying hanging cables
      if (!hasBackdrop && fgCanvasRef.current) {
        artCtx.drawImage(fgCanvasRef.current, -LAYER_PAD + offFgX, -LAYER_PAD + offFgY);
      }
      const steppedCableTime = reducedMotion ? 0 : Math.floor(elapsed / CABLE_STEP_SEC) * CABLE_STEP_SEC;
      drawSwayingCables(artCtx, offFgX, offFgY, steppedCableTime);

      // 6. Boot sequence dithered static reveal (once per session; never blocks button clicks!)
      if (bootActive) {
        bootElapsed += dt;
        const progress = Math.min(1, bootElapsed / BOOT_DURATION_SEC);
        const stepIdx = Math.floor(bootElapsed / 0.12);
        drawBootReveal(artCtx, artW, artH, progress, stepIdx);
        if (progress >= 1) {
          bootActive = false;
          writeBootSeen();
        }
      }

      // Final crisp nearest-neighbor blit onto DPR-sized display canvas
      displayCtx.imageSmoothingEnabled = false;
      displayCtx.fillStyle = PAL.void0;
      displayCtx.fillRect(0, 0, displayW, displayH);
      displayCtx.drawImage(artCanvas, 0, 0, artW, artH, drawDestX, drawDestY, drawDestW, drawDestH);
    };

    const tick = (ts: number) => {
      if (isHidden) {
        rafId = 0;
        return;
      }
      if (!lastTs) lastTs = ts;
      if (lastRenderTs && ts - lastRenderTs < MAX_FRAME_MS) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.08, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      lastRenderTs = ts;
      elapsed += dt;

      renderFrame(dt);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (reducedMotion || isHidden || rafId) return;
      lastTs = 0;
      lastRenderTs = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleResize = () => {
      measure();
      if (reducedMotion || isHidden) {
        renderFrame(0);
      }
    };

    const handleVisibility = () => {
      isHidden = document.hidden;
      if (isHidden) {
        stopLoop();
      } else {
        measure();
        if (reducedMotion) {
          renderFrame(0);
        } else {
          startLoop();
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!allowParallax) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      const deadzone = 0.08;
      targetPx = Math.abs(nx) < deadzone ? 0 : nx;
      targetPy = Math.abs(ny) < deadzone ? 0 : ny;
    };

    const handleSkipBoot = (e?: Event) => {
      if (bootActive) {
        bootActive = false;
        writeBootSeen();
        if (reducedMotion) renderFrame(0);
      }
      // Dev-only replay key ('b') to re-trigger the boot sequence
      if (
        import.meta.env.DEV &&
        e instanceof KeyboardEvent &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        e.key.toLowerCase() === 'b'
      ) {
        const t = e.target as HTMLElement | null;
        if (
          t &&
          (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)
        ) {
          return;
        }
        setBootReplayCount((c) => c + 1);
      }
    };

    const handleImgLoad = () => {
      if (reducedMotion || isHidden) renderFrame(0);
    };
    const imgs = [
      backdropImgRef.current,
      ...Object.values(titleHeroImgsRef.current),
      conduitImgRef.current,
      ...firewallImgsRef.current,
      ...glitchImgsRef.current,
    ].filter((i): i is HTMLImageElement => Boolean(i));
    for (const img of imgs) {
      if (!img.complete) img.addEventListener('load', handleImgLoad);
    }

    measureRef.current = handleResize;
    measure();
    renderFrame(0);
    startLoop();

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('keydown', handleSkipBoot);
    window.addEventListener('pointerdown', handleSkipBoot, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      measureRef.current = null;
      stopLoop();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('keydown', handleSkipBoot);
      window.removeEventListener('pointerdown', handleSkipBoot);
      document.removeEventListener('visibilitychange', handleVisibility);
      for (const img of imgs) {
        img.removeEventListener('load', handleImgLoad);
      }
    };
  }, [factionId, classId, skinId, anchorRef, bootReplayCount]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
        style={{ imageRendering: 'pixelated' }}
      />
      {TITLE_HUB_SCENE_CONFIG.transmissionsEnabled && transmissionText && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 bottom-3 z-[2] flex justify-center px-4"
        >
          <div className="flex max-w-[min(680px,calc(100vw-2rem))] items-start gap-2 border-2 border-[#0B1020] bg-[#070B16]/85 px-3 py-1.5 font-mono text-[11px] leading-[1.45] tracking-[0.08em] text-[#8E9AA8] shadow-[2px_2px_0_#0B1020]">
            <span className="shrink-0 text-[#48C4C4]">&gt;</span>
            <span
              className={`min-w-0 whitespace-normal break-words ${
                transmissionCorrupt ? 'text-[#C8C4B4]' : 'text-[#8E9AA8]'
              }`}
            >
              {transmissionText}
            </span>
          </div>
        </div>
      )}
    </>
  );
}
