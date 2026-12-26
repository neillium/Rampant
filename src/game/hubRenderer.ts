import type { ArenaRect } from './engineTypesFallback';
import type { HubInteractableInstance } from './hubObjects';

const OUTLINE_DARK = '#0B1020';
const PANEL_BG = '#060a12';
const METAL_MID = '#2F4560';
const METAL_DARK = '#1C2740';
const IVORY = '#ECE6D4';

function snap(n: number): number {
  return Math.round(n);
}

function drawOutlinedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline: string = OUTLINE_DARK
): void {
  const sx = snap(x);
  const sy = snap(y);
  const sw = snap(w);
  const sh = snap(h);
  ctx.fillStyle = outline;
  ctx.fillRect(sx - 1, sy - 1, sw + 2, sh + 2);
  ctx.fillStyle = fill;
  ctx.fillRect(sx, sy, sw, sh);
}

function drawPixelRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  dotSize: number,
  steps: number
): void {
  ctx.fillStyle = color;
  for (let i = 0; i < steps; i++) {
    const ang = (i / steps) * Math.PI * 2;
    const px = snap((cx + Math.cos(ang) * rx) / 2) * 2;
    const py = snap((cy + Math.sin(ang) * ry) / 2) * 2;
    ctx.fillRect(px - Math.floor(dotSize / 2), py - Math.floor(dotSize / 2), dotSize, dotSize);
  }
}

/**
 * Placeholder renderer for the Tether Portal (top-center cyan ring/gate).
 * Swap internals later with a pixel sprite without changing Hub logic.
 */
export function drawTetherPortal(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number
): void {
  const { x, y, w, h } = item.rect;
  const cx = item.cx;
  const cy = item.cy;
  const pulseOn = Math.floor(time * 4) % 2 === 0;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Base floor dais
  drawOutlinedRect(ctx, x - 6, y + h - 10, w + 12, 12, METAL_DARK);
  ctx.fillStyle = METAL_MID;
  ctx.fillRect(x - 4, y + h - 8, w + 8, 2);

  // Side gate pylons
  drawOutlinedRect(ctx, x, y + 4, 10, h - 8, METAL_MID);
  drawOutlinedRect(ctx, x + w - 10, y + 4, 10, h - 8, METAL_MID);

  // Top lintel crossbar
  drawOutlinedRect(ctx, x + 2, y, w - 4, 8, METAL_DARK);
  ctx.fillStyle = item.color;
  ctx.fillRect(x + 12, y + 2, w - 24, 2);

  // Stepped pixel cyan portal ring inside gate
  const ringCy = cy + 2;
  drawPixelRing(ctx, cx, ringCy, 20, 14, OUTLINE_DARK, 6, 20);
  drawPixelRing(ctx, cx, ringCy, 20, 14, item.color, 4, 20);
  drawPixelRing(ctx, cx, ringCy, 12, 8, pulseOn ? IVORY : item.color, 2, 12);

  // Solid center core pixel
  ctx.fillStyle = isActive || pulseOn ? IVORY : item.color;
  ctx.fillRect(cx - 2, ringCy - 2, 4, 4);

  if (isActive) {
    drawActiveOutline(ctx, x - 8, y - 2, w + 16, h + 6, item.color);
  }
  ctx.restore();
}

/**
 * Placeholder renderer for the Collections display plinth / cabinet.
 * Swap internals later with a pixel sprite without changing Hub logic.
 */
export function drawCollections(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number
): void {
  const { x, y, w, h } = item.rect;
  const bob = Math.floor(time * 2) % 2 === 0 ? 0 : -2;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Pedestal base
  drawOutlinedRect(ctx, x, y + 12, w, h - 12, METAL_DARK);
  // Display cabinet glass/frame top
  drawOutlinedRect(ctx, x + 4, y, w - 8, 16, '#0d1626');
  // Cabinet trim bar
  ctx.fillStyle = item.color;
  ctx.fillRect(x + 2, y + 14, w - 4, 3);

  // Three tiny pixel relic pips inside the cabinet
  ctx.fillStyle = item.accentColor;
  ctx.fillRect(x + 10, y + 6 + bob, 4, 4);
  ctx.fillStyle = item.color;
  ctx.fillRect(x + Math.round(w / 2) - 2, y + 5 - bob, 4, 6);
  ctx.fillStyle = item.accentColor;
  ctx.fillRect(x + w - 14, y + 6 + bob, 4, 4);

  // Front shelf slats
  ctx.fillStyle = METAL_MID;
  ctx.fillRect(x + 6, y + 22, w - 12, 2);
  ctx.fillRect(x + 6, y + 28, w - 12, 2);

  if (isActive) {
    drawActiveOutline(ctx, x - 3, y - 3, w + 6, h + 6, item.color);
  }
  ctx.restore();
}

/**
 * Placeholder renderer for the Upgrades terminal console.
 * Swap internals later with a pixel sprite without changing Hub logic.
 */
export function drawUpgradesTerminal(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number
): void {
  const { x, y, w, h } = item.rect;
  const blink = Math.floor(time * 3) % 2 === 0;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Lower console body
  drawOutlinedRect(ctx, x, y + 14, w, h - 14, METAL_DARK);
  // Monitor housing
  drawOutlinedRect(ctx, x + 3, y, w - 6, 18, METAL_MID);
  // Screen face
  drawOutlinedRect(ctx, x + 6, y + 3, w - 12, 11, PANEL_BG);

  // Pixel terminal screen bars (no blur, no gradients)
  ctx.fillStyle = item.color;
  ctx.fillRect(x + 9, y + 6, 14, 2);
  ctx.fillRect(x + 9, y + 10, blink ? 22 : 12, 2);
  ctx.fillStyle = item.accentColor;
  ctx.fillRect(x + w - 12, y + 6, 3, 2);

  // Keyboard strip / brass trim
  ctx.fillStyle = item.accentColor;
  ctx.fillRect(x + 6, y + 18, w - 12, 2);
  ctx.fillStyle = IVORY;
  ctx.fillRect(x + 8, y + 24, 4, 2);
  ctx.fillRect(x + 15, y + 24, 4, 2);
  ctx.fillRect(x + 22, y + 24, 4, 2);
  ctx.fillRect(x + 29, y + 24, 4, 2);

  if (isActive) {
    drawActiveOutline(ctx, x - 3, y - 3, w + 6, h + 6, item.color);
  }
  ctx.restore();
}

/**
 * Reuses the existing lair doorway aesthetic (dark corridor cutout, glowing inner frame,
 * solid energy seal bar, center emblem pip) tinted with the exact faction color.
 * Also draws the always-visible faction label next to the doorway.
 */
export function drawDoor(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance,
  isActive: boolean,
  time: number
): void {
  const { x, y, w, h } = item.rect;
  const cx = item.cx;
  const cy = item.cy;
  const pulse = Math.floor(time * 4) % 2 === 0;
  const dir = item.doorDir ?? 'south';

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Outer 1px dark frame (#0B1020)
  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);

  // Dark corridor opening cutout matching lair doorways
  ctx.fillStyle = '#05080f';
  ctx.fillRect(x, y, w, h);

  // Inner faction-tinted frame (matches renderSectorDoors stroke style, pixel-snapped)
  ctx.strokeStyle = item.color;
  ctx.lineWidth = isActive ? 3 : 2;
  ctx.globalAlpha = isActive ? 1 : pulse ? 0.92 : 0.72;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

  // Solid energy seal bar across doorway (doors do not open yet)
  ctx.fillStyle = item.color;
  ctx.globalAlpha = isActive ? 0.9 : 0.65;
  if (dir === 'south') {
    ctx.fillRect(x + 6, cy - 1, w - 12, 3);
  } else {
    ctx.fillRect(cx - 1, y + 6, 3, h - 12);
  }

  // Center emblem pip
  ctx.globalAlpha = 1;
  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(cx - 5, cy - 5, 10, 10);
  ctx.fillStyle = item.color;
  ctx.fillRect(cx - 3, cy - 3, 6, 6);

  if (isActive) {
    drawActiveOutline(ctx, x - 3, y - 3, w + 6, h + 6, item.color);
  }

  // Always-visible faction name label next to each doorway
  ctx.globalAlpha = 1;
  ctx.font = 'bold 12px monospace';
  const tw = Math.ceil(ctx.measureText(item.label).width);
  const padX = 8;
  const bh = 21;
  const bw = tw + padX * 2;
  let lx = cx - Math.round(bw / 2);
  let ly = y - bh - 10;

  if (dir === 'west') {
    lx = x + w + 8;
    ly = cy - Math.round(bh / 2);
  } else if (dir === 'east') {
    lx = x - bw - 8;
    ly = cy - Math.round(bh / 2);
  } else if (dir === 'south') {
    lx = cx - Math.round(bw / 2);
    ly = y - bh - 10;
  }

  lx = snap(lx);
  ly = snap(ly);
  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(lx - 1, ly - 1, bw + 2, bh + 2);
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(lx, ly, bw, bh);
  ctx.strokeStyle = item.color;
  ctx.lineWidth = 1;
  ctx.strokeRect(lx + 0.5, ly + 0.5, bw - 1, bh - 1);

  ctx.fillStyle = IVORY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.label, lx + Math.round(bw / 2), ly + Math.round(bh / 2) + 1);

  ctx.restore();
}

/** Crisp pixel corner-bracket outline highlight for the active closest interactable. */
function drawActiveOutline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  const sx = snap(x);
  const sy = snap(y);
  const sw = snap(w);
  const sh = snap(h);
  const len = 8;

  ctx.fillStyle = OUTLINE_DARK;
  // Corners outline pass
  const drawCorners = (offset: number, size: number) => {
    // Top-left
    ctx.fillRect(sx - offset, sy - offset, len + offset * 2, size);
    ctx.fillRect(sx - offset, sy - offset, size, len + offset * 2);
    // Top-right
    ctx.fillRect(sx + sw - len - offset, sy - offset, len + offset * 2, size);
    ctx.fillRect(sx + sw - size + offset, sy - offset, size, len + offset * 2);
    // Bottom-left
    ctx.fillRect(sx - offset, sy + sh - size + offset, len + offset * 2, size);
    ctx.fillRect(sx - offset, sy + sh - len - offset, size, len + offset * 2);
    // Bottom-right
    ctx.fillRect(sx + sw - len - offset, sy + sh - size + offset, len + offset * 2, size);
    ctx.fillRect(sx + sw - size + offset, sy + sh - len - offset, size, len + offset * 2);
  };

  drawCorners(1, 4);
  ctx.fillStyle = color;
  drawCorners(0, 2);
}

/** Renders all Hub interactables and faction doors via their single swappable draw functions. */
export function drawHubInteractables(
  ctx: CanvasRenderingContext2D,
  items: readonly HubInteractableInstance[],
  activeId: string | null,
  time: number
): void {
  for (const item of items) {
    const isActive = item.id === activeId;
    switch (item.kind) {
      case 'tether_portal':
        drawTetherPortal(ctx, item, isActive, time);
        break;
      case 'collections':
        drawCollections(ctx, item, isActive, time);
        break;
      case 'upgrades':
        drawUpgradesTerminal(ctx, item, isActive, time);
        break;
      case 'door':
        drawDoor(ctx, item, isActive, time);
        break;
    }
  }
}

/**
 * Draws the in-range object label (for non-door interactables) and the `[E] OPEN` / `[A] OPEN` prompt
 * above the single active closest interactable.
 */
export function drawHubActivePrompt(
  ctx: CanvasRenderingContext2D,
  item: HubInteractableInstance | null,
  gamepadConnected: boolean
): void {
  if (!item) return;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const keyText = gamepadConnected ? 'A' : 'E';
  const promptText = `[${keyText}] OPEN`;
  const dir = item.doorDir;

  ctx.font = 'bold 12px monospace';
  const promptW = Math.ceil(ctx.measureText(promptText).width) + 16;
  const nameW = !item.alwaysShowLabel
    ? Math.ceil(ctx.measureText(item.label).width) + 16
    : 0;

  let anchorX = item.cx;
  let anchorY = item.rect.y - 12;

  if (dir === 'west') {
    anchorX = item.rect.x + item.rect.w + 56;
    anchorY = item.cy - 22;
  } else if (dir === 'east') {
    anchorX = item.rect.x - 62;
    anchorY = item.cy - 22;
  } else if (dir === 'south') {
    anchorX = item.cx;
    anchorY = item.rect.y - 38;
  }

  // Prompt badge
  const px = snap(anchorX - Math.round(promptW / 2));
  const py = snap(anchorY - 21);
  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(px - 1, py - 1, promptW + 2, 23);
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(px, py, promptW, 21);
  ctx.strokeStyle = item.color;
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, promptW - 1, 20);
  ctx.fillStyle = item.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(promptText, px + Math.round(promptW / 2), py + 11);

  // Object name label shown only when player is in range (non-doors)
  if (!item.alwaysShowLabel) {
    const nx = snap(anchorX - Math.round(nameW / 2));
    const ny = py - 24;
    ctx.fillStyle = OUTLINE_DARK;
    ctx.fillRect(nx - 1, ny - 1, nameW + 2, 22);
    ctx.fillStyle = PANEL_BG;
    ctx.fillRect(nx, ny, nameW, 20);
    ctx.fillStyle = IVORY;
    ctx.fillText(item.label, nx + Math.round(nameW / 2), ny + 10.5);
  }

  ctx.restore();
}

/**
 * Hub minimap anchored in the exact same top-right position/style as renderSectorMinimap.
 * Shows the hub room, player position, interactables, and the three faction doors.
 */
export function drawHubMinimap(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  arena: ArenaRect,
  playerX: number,
  playerY: number,
  items: readonly HubInteractableInstance[],
  activeId: string | null,
  topAnchorY?: number
): void {
  const mapW = 96;
  const mapH = 66;
  const panelW = mapW + 14;
  const panelH = mapH + 28;
  const ox = snap(Math.max(8, viewW - panelW - 12));
  const oy = snap((topAnchorY ?? arena.y) + 8);
  const rx = ox + 7;
  const ry = oy + 7;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Outer panel matching renderSectorMinimap style
  ctx.fillStyle = 'rgba(6, 10, 18, 0.86)';
  ctx.fillRect(ox, oy, panelW, panelH);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(ox, oy, panelW, panelH);

  // Room floor block
  ctx.fillStyle = 'rgba(51, 65, 85, 0.52)';
  ctx.fillRect(rx, ry, mapW, mapH);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1;
  ctx.strokeRect(rx + 0.5, ry + 0.5, mapW - 1, mapH - 1);

  // Map each interactable & faction door
  for (const item of items) {
    const nx = Math.max(0, Math.min(1, (item.cx - arena.x) / Math.max(1, arena.w)));
    const ny = Math.max(0, Math.min(1, (item.cy - arena.y) / Math.max(1, arena.h)));
    const mx = snap(rx + nx * (mapW - 4));
    const my = snap(ry + ny * (mapH - 4));
    const size = item.id === activeId ? 6 : 4;
    ctx.fillStyle = OUTLINE_DARK;
    ctx.fillRect(mx - 1, my - 1, size + 2, size + 2);
    ctx.fillStyle = item.color;
    ctx.fillRect(mx, my, size, size);
  }

  // Player dot
  const pnx = Math.max(0, Math.min(1, (playerX - arena.x) / Math.max(1, arena.w)));
  const pny = Math.max(0, Math.min(1, (playerY - arena.y) / Math.max(1, arena.h)));
  const pmx = snap(rx + pnx * (mapW - 4));
  const pmy = snap(ry + pny * (mapH - 4));
  ctx.fillStyle = OUTLINE_DARK;
  ctx.fillRect(pmx - 1, pmy - 1, 6, 6);
  ctx.fillStyle = IVORY;
  ctx.fillRect(pmx, pmy, 4, 4);

  // Footer label
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = '#cbd5e1';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HUB', ox + Math.round(panelW / 2), oy + mapH + 17);

  ctx.restore();
}
