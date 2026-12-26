import { useEffect, useRef, type RefObject } from 'react';
import conduitPixelSpriteUrl from '../assets/images/conduit_px_front_rifle.png';
import type { ClassId } from '../game/classes';
import { bakeHubFloorCanvas } from '../game/arenaRenderer';
import type { FactionId } from '../game/factions';
import {
  FIREWALL_BODY_ANCHOR_X,
  FIREWALL_FRONT_IDLE_URLS,
  FIREWALL_GROUND_OFFSET_PX,
} from '../game/firewallSprites';
import {
  GLITCH_BODY_ANCHOR_X,
  GLITCH_GROUND_OFFSET_PX,
  GLITCH_POSE_URLS,
} from '../game/glitchSprites';
import { HERO_VIEW_BODY_ANCHOR_X } from '../game/heroSprites';
import compilerFrontRifleUrl from '../assets/images/compiler_px_front_rifle.png';
import compilerDroneHover0Url from '../assets/images/compiler_px_drone_hover_0.png';
import compilerDroneHover1Url from '../assets/images/compiler_px_drone_hover_1.png';
import { COMPILER_ANCHOR_X, COMPILER_ORIGIN_Y } from '../game/compilerSprites';
import { getFactionTheme } from '../game/theme';

interface TitleHubSceneProps {
  factionId: FactionId;
  classId: ClassId;
  /** Layout anchor marking the centerpiece slot above the logo. */
  anchorRef: RefObject<HTMLDivElement | null>;
  /** Changes when layout height shifts (e.g. expanding the class row) so the hub re-anchors cleanly. */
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

const MOTE_COUNT = 26;

function createSeededRng(seed: number) {
  let s = (seed >>> 0) || 1;
  return () => {
    let t = (s = (s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildMotes(seed: number): AmbientMote[] {
  const rng = createSeededRng(seed);
  const sizes: (1 | 2 | 3)[] = [1, 2, 2, 2, 3, 1];
  const out: AmbientMote[] = [];
  for (let i = 0; i < MOTE_COUNT; i++) {
    out.push({
      xFrac: 0.06 + rng() * 0.88,
      yFrac: rng(),
      size: sizes[Math.floor(rng() * sizes.length)],
      speed: 0.018 + rng() * 0.032,
      baseAlpha: 0.14 + rng() * 0.24,
      phase: rng() * Math.PI * 2,
      isSilver: i % 4 === 0,
    });
  }
  return out;
}

function buildFilaments(seed: number): FilamentLine[] {
  const rng = createSeededRng(seed);
  const lines: FilamentLine[] = [];
  for (let i = 0; i < 11; i++) {
    const spread = (i / 10 - 0.5) * 62;
    lines.push({
      xOffsetArt: Math.round(spread + (rng() - 0.5) * 4),
      heightArt: 22 + Math.floor(rng() * 28),
      yOffset: rng(),
      speed: 0.06 + rng() * 0.06,
      phase: rng() * Math.PI * 2,
      color: i % 2 === 0 ? 'magenta' : 'indigo',
      alpha: 0.18 + rng() * 0.22,
    });
  }
  return lines;
}

function drawArtPx(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  scale: number,
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(ox + ax * scale, oy + ay * scale, aw * scale, ah * scale);
}

/**
 * Draws a crisp pixel-art perspective circular pad centered at (padCenterX, padCenterY).
 */
function drawFloorPad(
  ctx: CanvasRenderingContext2D,
  padCenterX: number,
  padCenterY: number,
  scale: number,
  accentColor: string,
  pulseAlpha: number
) {
  // Art-pixel radii: wide horizontal ellipse (~68 art px across total with totem/cradle clearance)
  const rxOuter = 30;
  const ryOuter = 6;
  const ox = Math.round(padCenterX);
  const oy = Math.round(padCenterY);

  const fillEllipse = (rx: number, ry: number, color: string) => {
    ctx.fillStyle = color;
    for (let dy = -ry; dy <= ry; dy++) {
      const norm = dy / (ry + 0.35);
      const halfW = Math.round(rx * Math.sqrt(Math.max(0, 1 - norm * norm)));
      if (halfW <= 0) continue;
      ctx.fillRect(ox - halfW * scale, oy + dy * scale, halfW * 2 * scale, scale);
    }
  };

  // Dark outline base rim
  fillEllipse(rxOuter + 1, ryOuter + 1, '#0B1020');
  // Subtle raised lip edge (slightly darker navy)
  fillEllipse(rxOuter, ryOuter, '#141D30');
  // Inner recessed metallic deck
  fillEllipse(rxOuter - 2, ryOuter - 1, '#1C2740');

  // Faint faction-tinted circular ring around the pad perimeter
  ctx.save();
  ctx.globalAlpha = 0.24 + pulseAlpha * 0.14;
  ctx.fillStyle = accentColor;
  const ringRx = rxOuter - 3;
  const ringRy = ryOuter - 1;
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const px = Math.round(Math.cos(a) * ringRx);
    const py = Math.round(Math.sin(a) * ringRy);
    ctx.fillRect(ox + px * scale, oy + py * scale, scale, scale);
  }
  ctx.restore();

  // Inner faint core plate line
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#2F4560';
  ctx.fillRect(ox - 12 * scale, oy, 24 * scale, scale);
  ctx.restore();
}

/**
 * Draws a matching pixel-art Harmonic Totem (11x21 art px) with a slow pulsing crystal core.
 */
function drawHarmonicTotem(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  groundY: number,
  scale: number,
  coreColor: string,
  coreHighlight: string,
  pulse: number
) {
  // Base origin = top-left of 11x21 grid, grounded at row 20
  const ox = Math.round(centerX - 5 * scale);
  const oy = Math.round(groundY - 21 * scale);

  // Subtle flat ground shadow
  ctx.save();
  ctx.globalAlpha = 0.35;
  drawArtPx(ctx, ox, oy, scale, 1, 20, 9, 2, '#06090F');
  ctx.restore();

  // Pedestal base (outline + brass foot)
  drawArtPx(ctx, ox, oy, scale, 1, 18, 9, 3, '#0B1020');
  drawArtPx(ctx, ox, oy, scale, 2, 19, 7, 1, '#8A6A28');
  drawArtPx(ctx, ox, oy, scale, 3, 18, 5, 1, '#C9A24A');

  // Lower stem
  drawArtPx(ctx, ox, oy, scale, 3, 12, 5, 6, '#0B1020');
  drawArtPx(ctx, ox, oy, scale, 4, 13, 3, 5, '#1C2740');
  drawArtPx(ctx, ox, oy, scale, 4, 15, 3, 1, '#C9A24A');
  drawArtPx(ctx, ox, oy, scale, 5, 13, 1, 2, '#2F4560');

  // Side prongs cradling crystal
  drawArtPx(ctx, ox, oy, scale, 1, 7, 2, 6, '#0B1020');
  drawArtPx(ctx, ox, oy, scale, 8, 7, 2, 6, '#0B1020');
  drawArtPx(ctx, ox, oy, scale, 2, 8, 1, 4, '#2F4560');
  drawArtPx(ctx, ox, oy, scale, 8, 8, 1, 4, '#2F4560');
  drawArtPx(ctx, ox, oy, scale, 2, 11, 1, 1, '#C9A24A');
  drawArtPx(ctx, ox, oy, scale, 8, 11, 1, 1, '#C9A24A');

  // Floating/nested crystal body (outline)
  drawArtPx(ctx, ox, oy, scale, 4, 2, 3, 1, '#0B1020');
  drawArtPx(ctx, ox, oy, scale, 3, 3, 5, 9, '#0B1020');
  drawArtPx(ctx, ox, oy, scale, 4, 11, 3, 1, '#0B1020');

  // Crystal fill
  drawArtPx(ctx, ox, oy, scale, 4, 3, 3, 8, coreColor);
  drawArtPx(ctx, ox, oy, scale, 5, 4, 1, 4, coreHighlight);
  drawArtPx(ctx, ox, oy, scale, 4, 5, 1, 2, coreHighlight);

  // Soft pulsing aura halo around the crystal (compositor-friendly flat alpha rects)
  const haloAlpha = 0.09 + pulse * 0.16;
  ctx.save();
  ctx.globalAlpha = haloAlpha;
  drawArtPx(ctx, ox, oy, scale, 2, 2, 7, 10, coreColor);
  ctx.globalAlpha = haloAlpha * 0.55;
  drawArtPx(ctx, ox, oy, scale, 0, 1, 11, 12, coreColor);
  ctx.restore();

  // Tiny apex sparkle pixel during peak pulse
  if (pulse > 0.65) {
    ctx.save();
    ctx.globalAlpha = (pulse - 0.65) * 2.2;
    drawArtPx(ctx, ox, oy, scale, 5, 0, 1, 1, coreHighlight);
    ctx.restore();
  }
}

/**
 * Draws The Menders brass cradle holding a softly glowing Core Shard (11x11 art px).
 */
function drawBrassShardCradle(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  groundY: number,
  scale: number,
  pulse: number
) {
  const ox = Math.round(centerX - 5 * scale);
  const oy = Math.round(groundY - 12 * scale);

  // Contact shadow
  ctx.save();
  ctx.globalAlpha = 0.34;
  drawArtPx(ctx, ox, oy, scale, 1, 11, 9, 1, '#06090F');
  ctx.restore();

  // Soft cyan shard glow behind prongs
  ctx.save();
  ctx.globalAlpha = 0.12 + pulse * 0.15;
  drawArtPx(ctx, ox, oy, scale, 2, 0, 7, 7, '#3FE0E0');
  ctx.globalAlpha = 0.06 + pulse * 0.08;
  drawArtPx(ctx, ox, oy, scale, 0, -1, 11, 9, '#3FE0E0');
  ctx.restore();

  // Brass tripod/cradle outline & body
  drawArtPx(ctx, ox, oy, scale, 1, 9, 9, 3, '#0B1020');
  drawArtPx(ctx, ox, oy, scale, 2, 10, 7, 1, '#8A6A28');
  drawArtPx(ctx, ox, oy, scale, 3, 9, 5, 1, '#C9A24A');

  // Cradle arms
  drawArtPx(ctx, ox, oy, scale, 2, 5, 2, 4, '#0B1020');
  drawArtPx(ctx, ox, oy, scale, 7, 5, 2, 4, '#0B1020');
  drawArtPx(ctx, ox, oy, scale, 3, 6, 1, 3, '#C9A24A');
  drawArtPx(ctx, ox, oy, scale, 7, 6, 1, 3, '#C9A24A');

  // Glowing Core Shard diamond
  drawArtPx(ctx, ox, oy, scale, 4, 1, 3, 1, '#0B1020');
  drawArtPx(ctx, ox, oy, scale, 3, 2, 5, 5, '#0B1020');
  drawArtPx(ctx, ox, oy, scale, 4, 7, 3, 1, '#0B1020');
  drawArtPx(ctx, ox, oy, scale, 4, 2, 3, 5, '#3FE0E0');
  drawArtPx(ctx, ox, oy, scale, 5, 3, 1, 3, '#E0FCFF');
  drawArtPx(ctx, ox, oy, scale, 4, 3, 1, 1, '#E0FCFF');
}

export function TitleHubScene({ factionId, classId = 'conduit', anchorRef, layoutKey = 0 }: TitleHubSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spriteRef = useRef<HTMLImageElement | null>(null);
  const firewallSpritesRef = useRef<HTMLImageElement[]>([]);
  const glitchSpritesRef = useRef<HTMLImageElement[]>([]);
  const compilerSpriteRef = useRef<HTMLImageElement | null>(null);
  const compilerDroneSpritesRef = useRef<HTMLImageElement[]>([]);
  const measureRef = useRef<(() => void) | null>(null);
  const floorCacheRef = useRef<{
    w: number;
    h: number;
    factionId: FactionId;
    canvas: HTMLCanvasElement;
  } | null>(null);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      measureRef.current?.();
    });
    return () => window.cancelAnimationFrame(id);
  }, [layoutKey]);

  useEffect(() => {
    const img = new Image();
    img.decoding = 'async';
    img.src = conduitPixelSpriteUrl;
    spriteRef.current = img;

    firewallSpritesRef.current = FIREWALL_FRONT_IDLE_URLS.map((url) => {
      const f = new Image();
      f.decoding = 'async';
      f.src = url;
      return f;
    });

    glitchSpritesRef.current = GLITCH_POSE_URLS.idle.map((url) => {
      const g = new Image();
      g.decoding = 'async';
      g.src = url;
      return g;
    });

    const compImg = new Image();
    compImg.decoding = 'async';
    compImg.src = compilerFrontRifleUrl;
    compilerSpriteRef.current = compImg;

    compilerDroneSpritesRef.current = [compilerDroneHover0Url, compilerDroneHover1Url].map((url) => {
      const d = new Image();
      d.decoding = 'async';
      d.src = url;
      return d;
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const theme = getFactionTheme(factionId);
    const motes = buildMotes(7717);
    const filaments = buildFilaments(3391);
    const sparkRng = createSeededRng(5011);
    const sparks: WeldingSpark[] = [];
    let nextSparkTimer = 0.65;

    let reducedMotion = false;
    try {
      reducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      reducedMotion = false;
    }

    let width = 0;
    let height = 0;
    let centerX = 0;
    let groundY = 0;
    let spriteScale = 3;
    let rafId = 0;
    let lastTs = 0;
    let elapsed = 0;
    let isHidden = typeof document !== 'undefined' ? document.hidden : false;

    const measure = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      // Integer pixel scale: 128px tall (4x) on modern phones/desktop, 96px tall (3x) on compact viewports
      spriteScale = width >= 390 && height >= 740 ? 4 : 3;

      const anchorEl = anchorRef.current;
      if (anchorEl) {
        const rect = anchorEl.getBoundingClientRect();
        centerX = Math.round(rect.left + rect.width / 2);
        // Reserve 10 art px below the feet for the lower ellipse of the pad
        groundY = Math.round(rect.bottom - 5 * spriteScale);
      } else {
        centerX = Math.round(width / 2);
        groundY = Math.round(height * 0.34);
      }

      const cached = floorCacheRef.current;
      if (!cached || cached.w !== width || cached.h !== height || cached.factionId !== factionId) {
        floorCacheRef.current = {
          w: width,
          h: height,
          factionId,
          canvas: bakeHubFloorCanvas(width, height, factionId, 104729),
        };
      }
    };

    const spawnWeldingBurst = () => {
      const originX = centerX + (sparkRng() < 0.62 ? 19 : -17) * spriteScale;
      const originY = groundY - Math.round((1 + sparkRng() * 2) * spriteScale);
      const count = 4 + Math.floor(sparkRng() * 4);
      const palette = ['#FF8A34', '#E6B82E', '#FFE066'];
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * (0.2 + sparkRng() * 0.62);
        const speed = 38 + sparkRng() * 78;
        sparks.push({
          x: originX + (sparkRng() - 0.5) * 6,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 10,
          life: 0,
          maxLife: 0.28 + sparkRng() * 0.32,
          size: sparkRng() < 0.45 ? 2 : 1,
          color: palette[Math.floor(sparkRng() * palette.length)],
        });
      }
    };

    const renderFrame = (dt: number) => {
      const floorCache = floorCacheRef.current;
      ctx.imageSmoothingEnabled = false;

      // 1. Dark base fill
      ctx.fillStyle = '#070a12';
      ctx.fillRect(0, 0, width, height);

      // 2. Existing machine-panel arena floor art at ~28% brightness (no border/frame lines)
      if (floorCache) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(floorCache.canvas, 0, 0, width, height);
        ctx.restore();
      }

      // 3. Soft edge vignette for focus & text legibility (no red grid or edge overlays)
      const vignette = ctx.createRadialGradient(
        centerX,
        groundY - 12 * spriteScale,
        Math.min(width, height) * 0.14,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.72
      );
      vignette.addColorStop(0, 'rgba(6, 9, 16, 0.04)');
      vignette.addColorStop(0.55, 'rgba(6, 9, 16, 0.34)');
      vignette.addColorStop(1, 'rgba(4, 6, 12, 0.78)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);

      // 4. Faction-tinted radial glow directly behind the Conduit
      const glowRadius = 56 * spriteScale;
      const glowY = groundY - 16 * spriteScale;
      const radialGlow = ctx.createRadialGradient(centerX, glowY, 4, centerX, glowY, glowRadius);
      radialGlow.addColorStop(0, `${theme.primary}38`);
      radialGlow.addColorStop(0.45, `${theme.primary}14`);
      radialGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = radialGlow;
      ctx.fillRect(centerX - glowRadius, glowY - glowRadius, glowRadius * 2, glowRadius * 2);

      // 5. Faction-specific backdrop lighting behind the centerpiece
      const totemPulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(elapsed * 2.1);

      if (factionId === 'vanguard') {
        // The Menders: warm amber overhead light cone
        const coneTopHalf = Math.round(14 * spriteScale);
        const coneBotHalf = Math.round(44 * spriteScale);
        const coneGrad = ctx.createLinearGradient(0, 0, 0, groundY + 12 * spriteScale);
        coneGrad.addColorStop(0, 'rgba(232, 184, 92, 0.16)');
        coneGrad.addColorStop(0.65, 'rgba(218, 168, 78, 0.09)');
        coneGrad.addColorStop(1, 'rgba(201, 162, 74, 0)');
        ctx.save();
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(centerX - coneTopHalf, 0);
        ctx.lineTo(centerX + coneTopHalf, 0);
        ctx.lineTo(centerX + coneBotHalf, groundY + 12 * spriteScale);
        ctx.lineTo(centerX - coneBotHalf, groundY + 12 * spriteScale);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (factionId === 'brokers') {
        // The Chorus-Bound: thin magenta/indigo filaments slowly rising behind the Conduit
        ctx.save();
        const spanH = Math.max(200, groundY + 40);
        for (let i = 0; i < filaments.length; i++) {
          const fl = filaments[i];
          const progress = reducedMotion ? fl.yOffset : (fl.yOffset + elapsed * fl.speed) % 1;
          const baseY = Math.round(groundY + 14 - progress * spanH);
          const sway = reducedMotion ? 0 : Math.round(Math.sin(elapsed * 0.9 + fl.phase) * 1.5);
          const fx = centerX + (fl.xOffsetArt + sway) * spriteScale;
          const fh = fl.heightArt * spriteScale;
          const edgeFade = Math.sin(progress * Math.PI);
          ctx.globalAlpha = fl.alpha * (0.35 + edgeFade * 0.65);
          ctx.fillStyle = fl.color === 'magenta' ? '#D43FD0' : '#9E82FF';
          ctx.fillRect(fx, baseY - fh, Math.max(1, Math.floor(spriteScale / 2)), fh);
        }
        ctx.restore();
      }

      // 6. Ambient upward drifting pixel motes (26 tiny dots in 3 discrete sizes)
      ctx.save();
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const yNorm = reducedMotion
          ? m.yFrac
          : (m.yFrac - elapsed * m.speed + 10) % 1;
        const sway = reducedMotion ? 0 : Math.sin(elapsed * 0.7 + m.phase) * 5;
        const mx = Math.round(m.xFrac * width + sway);
        const my = Math.round(yNorm * height);
        const verticalFade = Math.sin(yNorm * Math.PI);
        const alpha = m.baseAlpha * (0.4 + verticalFade * 0.6);

        ctx.globalAlpha = alpha;
        // Chorus-Bound adds pale silver motes mixed with its faction accent
        ctx.fillStyle =
          factionId === 'brokers' && m.isSilver ? '#CFD3E2' : theme.primary;
        ctx.fillRect(mx, my, m.size, m.size);
      }
      ctx.restore();

      // 7. Centerpiece floor pad
      drawFloorPad(ctx, centerX, groundY, spriteScale, theme.primary, totemPulse);

      // 8. Harmonic Totem planted beside the Conduit on the left
      const totemX = centerX - 21 * spriteScale;
      drawHarmonicTotem(
        ctx,
        totemX,
        groundY - 1 * spriteScale,
        spriteScale,
        theme.totemRing,
        theme.totemSpark,
        totemPulse
      );

      // 9. The Menders brass cradle holding a softly glowing Core Shard (right of pad)
      if (factionId === 'vanguard') {
        const shardPulse = reducedMotion ? 0.55 : 0.5 + 0.5 * Math.sin(elapsed * 2.6 + 1.1);
        drawBrassShardCradle(
          ctx,
          centerX + 22 * spriteScale,
          groundY - 1 * spriteScale,
          spriteScale,
          shardPulse
        );
      }

      // 10. Ground contact shadow under the Conduit's boots
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = '#06090F';
      ctx.fillRect(centerX - 10 * spriteScale, groundY - spriteScale, 20 * spriteScale, 2 * spriteScale);
      ctx.restore();

      // 11. Large integer-scaled nearest-neighbor character pixel sprite with idle bob / stepped frames
      if (classId === 'glitch') {
        const glFrames = glitchSpritesRef.current;
        const frameIdx = reducedMotion ? 0 : Math.floor(elapsed * 4) % 2;
        const glImg = glFrames[frameIdx] ?? glFrames[0];
        if (glImg && glImg.complete && glImg.naturalWidth > 0) {
          const drawW = glImg.naturalWidth * spriteScale;
          const drawH = glImg.naturalHeight * spriteScale;
          const drawX = Math.round(centerX - GLITCH_BODY_ANCHOR_X * spriteScale);
          const drawY = Math.round(
            groundY - drawH + (GLITCH_GROUND_OFFSET_PX - 1) * spriteScale
          );
          ctx.drawImage(glImg, drawX, drawY, drawW, drawH);
        }
      } else if (classId === 'firewall') {
        const fwFrames = firewallSpritesRef.current;
        const frameIdx = reducedMotion ? 0 : Math.floor(elapsed / 0.78) % 2;
        const fwImg = fwFrames[frameIdx] ?? fwFrames[0];
        if (fwImg && fwImg.complete && fwImg.naturalWidth > 0) {
          const drawW = fwImg.naturalWidth * spriteScale;
          const drawH = fwImg.naturalHeight * spriteScale;
          const drawX = Math.round(centerX - FIREWALL_BODY_ANCHOR_X * spriteScale);
          // Feet sit FIREWALL_GROUND_OFFSET_PX art px above bottom of canvas
          const drawY = Math.round(
            groundY - drawH + (FIREWALL_GROUND_OFFSET_PX - 1) * spriteScale
          );
          ctx.drawImage(fwImg, drawX, drawY, drawW, drawH);
        }
      } else if (classId === 'compiler') {
        const compImg = compilerSpriteRef.current;
        if (compImg && compImg.complete && compImg.naturalWidth > 0) {
          const drawW = compImg.naturalWidth * spriteScale;
          const drawH = compImg.naturalHeight * spriteScale;
          const bobOffsetPx = reducedMotion
            ? 0
            : Math.floor(elapsed / 0.8) % 2 === 1
            ? -spriteScale
            : 0;
          const drawX = Math.round(centerX - COMPILER_ANCHOR_X * spriteScale);
          const drawY = Math.round(groundY - COMPILER_ORIGIN_Y * spriteScale + bobOffsetPx);

          // Render 3 orbiting micro-drones around The Compiler at ~30 art px radius
          const droneFrames = compilerDroneSpritesRef.current;
          const droneFrameIdx = Math.floor(elapsed * 9) % (droneFrames.length || 1);
          const droneImg = droneFrames[droneFrameIdx] ?? droneFrames[0];

          const droneOrbitR = 30 * spriteScale;
          const orbitSpeed = (Math.PI * 2) / 3.5;
          const drones = [0, 1, 2].map((idx) => {
            const angle = elapsed * orbitSpeed + (idx * Math.PI * 2) / 3;
            const dx = Math.round(centerX + Math.cos(angle) * droneOrbitR);
            const dy = Math.round(groundY - 18 * spriteScale + Math.sin(angle) * (droneOrbitR * 0.42));
            const isBehind = Math.sin(angle) < 0;
            return { dx, dy, isBehind };
          });

          // Draw behind drones
          if (droneImg && droneImg.complete && droneImg.naturalWidth > 0) {
            const dw = droneImg.naturalWidth * spriteScale;
            const dh = droneImg.naturalHeight * spriteScale;
            for (const d of drones) {
              if (d.isBehind) {
                ctx.drawImage(droneImg, Math.round(d.dx - dw / 2), Math.round(d.dy - dh / 2), dw, dh);
              }
            }
          }

          // Draw Compiler body
          ctx.drawImage(compImg, drawX, drawY, drawW, drawH);

          // Draw in-front drones
          if (droneImg && droneImg.complete && droneImg.naturalWidth > 0) {
            const dw = droneImg.naturalWidth * spriteScale;
            const dh = droneImg.naturalHeight * spriteScale;
            for (const d of drones) {
              if (!d.isBehind) {
                ctx.drawImage(droneImg, Math.round(d.dx - dw / 2), Math.round(d.dy - dh / 2), dw, dh);
              }
            }
          }
        }
      } else {
        const spriteImg = spriteRef.current;
        if (spriteImg && spriteImg.complete && spriteImg.naturalWidth > 0) {
          const drawW = spriteImg.naturalWidth * spriteScale;
          const drawH = spriteImg.naturalHeight * spriteScale;
          const bobOffsetPx = reducedMotion
            ? 0
            : Math.floor(elapsed / 0.8) % 2 === 1
            ? -spriteScale
            : 0;
          const drawX = Math.round(centerX - HERO_VIEW_BODY_ANCHOR_X.front * spriteScale);
          const drawY = Math.round(groundY - drawH + bobOffsetPx);
          ctx.drawImage(spriteImg, drawX, drawY, drawW, drawH);
        }
      }

      // 12. The Harvest occasional orange & yellow pixel welding sparks near the pad
      if (factionId === 'wardens' && !reducedMotion) {
        nextSparkTimer -= dt;
        if (nextSparkTimer <= 0) {
          spawnWeldingBurst();
          nextSparkTimer = 1.15 + sparkRng() * 1.9;
        }
        ctx.save();
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            sparks.splice(i, 1);
            continue;
          }
          sp.vy += 240 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          const fade = 1 - sp.life / sp.maxLife;
          ctx.globalAlpha = Math.max(0, fade);
          ctx.fillStyle = sp.color;
          const sz = sp.size * Math.max(2, Math.floor(spriteScale / 2));
          ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sz, sz);
        }
        ctx.restore();
      } else if (factionId === 'wardens' && reducedMotion) {
        // Static welding glint dots near the pad for reduced-motion users
        ctx.save();
        ctx.fillStyle = '#FFE066';
        ctx.globalAlpha = 0.72;
        ctx.fillRect(centerX + 18 * spriteScale, groundY - 3 * spriteScale, 3, 3);
        ctx.fillStyle = '#FF8A34';
        ctx.globalAlpha = 0.55;
        ctx.fillRect(centerX + 20 * spriteScale, groundY - 5 * spriteScale, 2, 2);
        ctx.fillRect(centerX + 16 * spriteScale, groundY - 6 * spriteScale, 2, 2);
        ctx.restore();
      }
    };

    const tick = (ts: number) => {
      if (isHidden) {
        rafId = 0;
        return;
      }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      elapsed += dt;

      renderFrame(dt);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (reducedMotion || isHidden || rafId) return;
      lastTs = 0;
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

    const img = spriteRef.current;
    const fwImgs = firewallSpritesRef.current;
    const handleImgLoad = () => {
      if (reducedMotion || isHidden) renderFrame(0);
    };
    if (img && !img.complete) {
      img.addEventListener('load', handleImgLoad);
    }
    for (const f of fwImgs) {
      if (!f.complete) f.addEventListener('load', handleImgLoad);
    }

    measureRef.current = handleResize;
    measure();
    renderFrame(0);
    startLoop();

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      measureRef.current = null;
      stopLoop();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (img) {
        img.removeEventListener('load', handleImgLoad);
      }
      for (const f of fwImgs) {
        f.removeEventListener('load', handleImgLoad);
      }
    };
  }, [factionId, classId, anchorRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}
