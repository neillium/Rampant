import type { CSSProperties } from 'react';
import type { FactionId } from './factions';

export type ArenaTrimStyle = 'brass' | 'hazard' | 'fiber';

export interface FactionTheme {
  id: FactionId;
  // Core UI accents
  primary: string;
  secondary: string; // brass / industrial yellow / violet trim
  tertiary: string; // ivory / steel / silver light ink
  panelBg: string;
  panelBgSoft: string;
  panelBorder: string;
  btnBg: string;
  btnBorder: string;
  btnText: string;
  glow: string;

  // In-arena environment palette (tinted by faction)
  arenaTrimStyle: ArenaTrimStyle;
  floorBase: string;
  wallBase: string;
  wallFace: string;
  wallBevel: string;
  seamColor: string;
  conduitDim: string;
  conduitBright: string;
  trimMain: string;
  trimDark: string;
  stripBase: string;
  rivet: string;
  ceramicMain: string;
  ceramicShade: string;
  kintsugiMain: string;
  labelColor: string;

  // Distinct player-side combat visuals (separated in hue/value from each other)
  playerRing: string; // player rune + totem cooldown ring around hero
  playerRingReady: string; // super/idle-ready ring accent
  totemRing: string; // Bio-Sphere Totem sanctuary ring & tether
  totemRingRgb: string;
  totemFillInner: string;
  totemFillMid: string;
  totemSpark: string;
  projectile: string; // player weapon projectiles
  projectileAccent: string; // secondary ring/core tint for gravity shots
}

/**
 * Fixed gameplay readability colors — NEVER tinted by faction so enemy threats,
 * pickups, and damage numbers stay instantly legible across all runs.
 */
export const FIXED_COMBAT_COLORS = {
  enemyOutline: '#FF334B', // consistent hot red outline on all enemies
  enemyTelegraphRgb: '255, 51, 75',
  shardFill: '#E0FCFF', // pale cyan-white pickup
  shardGlow: '#A5F3FC',
} as const;

export const FACTION_THEMES: Record<FactionId, FactionTheme> = {
  // The Menders: warm brass #C9A24A, matte ivory #ECE6D4, cyan/teal #3FE0E0
  vanguard: {
    id: 'vanguard',
    primary: '#3FE0E0',
    secondary: '#C9A24A',
    tertiary: '#ECE6D4',
    panelBg: 'rgba(8, 13, 24, 0.96)',
    panelBgSoft: 'rgba(13, 20, 34, 0.92)',
    panelBorder: 'rgba(201, 162, 74, 0.62)',
    btnBg: '#164E54',
    btnBorder: '#C9A24A',
    btnText: '#ECE6D4',
    glow: '0 0 22px rgba(63, 224, 224, 0.16)',

    arenaTrimStyle: 'brass',
    floorBase: '#1C2740',
    wallBase: '#0B1020',
    wallFace: '#1C2740',
    wallBevel: '#2F4560',
    seamColor: '#0B1020',
    conduitDim: '#1A8A96',
    conduitBright: '#3FE0E0',
    trimMain: '#C9A24A',
    trimDark: '#8A6A28',
    stripBase: '#1A8A96',
    rivet: '#8A6A28',
    ceramicMain: '#ECE6D4',
    ceramicShade: '#B8B19B',
    kintsugiMain: '#C9A24A',
    labelColor: '#ECE6D4',

    playerRing: '#C9A24A', // warm brass around hero
    playerRingReady: '#ECC978',
    totemRing: '#5BD6A0', // calm emerald-mint sanctuary ring
    totemRingRgb: '91, 214, 160',
    totemFillInner: 'rgba(91, 214, 160, 0.10)',
    totemFillMid: 'rgba(63, 224, 224, 0.03)',
    totemSpark: '#B8F7D9',
    projectile: '#3FE0E0', // crisp teal-cyan shots
    projectileAccent: '#C0FBFF',
  },

  // The Harvest: burnt orange, industrial yellow, gunmetal grey, amber/red plasma
  wardens: {
    id: 'wardens',
    primary: '#E6B82E',
    secondary: '#D96828',
    tertiary: '#D4D8DE',
    panelBg: 'rgba(13, 14, 16, 0.96)',
    panelBgSoft: 'rgba(21, 23, 27, 0.92)',
    panelBorder: 'rgba(230, 184, 46, 0.62)',
    btnBg: '#6E2F10',
    btnBorder: '#E6B82E',
    btnText: '#F4EBD3',
    glow: '0 0 22px rgba(217, 104, 40, 0.18)',

    arenaTrimStyle: 'hazard',
    floorBase: '#1E2228',
    wallBase: '#0E1013',
    wallFace: '#2C313A',
    wallBevel: '#4B5360',
    seamColor: '#0E1013',
    conduitDim: '#8F471C',
    conduitBright: '#FF8A34',
    trimMain: '#E6B82E',
    trimDark: '#7C5A14',
    stripBase: '#D96828',
    rivet: '#8F471C',
    ceramicMain: '#C7CCD4',
    ceramicShade: '#78808C',
    kintsugiMain: '#E6B82E',
    labelColor: '#E6B82E',

    playerRing: '#E6B82E', // industrial yellow around hero
    playerRingReady: '#FFE066',
    totemRing: '#99B84C', // olive-industrial sanctuary ring
    totemRingRgb: '153, 184, 76',
    totemFillInner: 'rgba(153, 184, 76, 0.10)',
    totemFillMid: 'rgba(230, 184, 46, 0.03)',
    totemSpark: '#D9ED92',
    projectile: '#FF8A34', // amber plasma shots
    projectileAccent: '#FFD07A',
  },

  // The Chorus-Bound: obsidian black, void violet, pale silver, neon magenta/indigo
  brokers: {
    id: 'brokers',
    primary: '#D43FD0',
    secondary: '#9E82FF',
    tertiary: '#CFD3E2',
    panelBg: 'rgba(9, 6, 16, 0.96)',
    panelBgSoft: 'rgba(18, 12, 31, 0.92)',
    panelBorder: 'rgba(158, 130, 255, 0.6)',
    btnBg: '#471B6A',
    btnBorder: '#9E82FF',
    btnText: '#ECEEF8',
    glow: '0 0 22px rgba(212, 63, 208, 0.18)',

    arenaTrimStyle: 'fiber',
    floorBase: '#140F22',
    wallBase: '#08050F',
    wallFace: '#231738',
    wallBevel: '#3C2961',
    seamColor: '#08050F',
    conduitDim: '#5B2B96',
    conduitBright: '#D43FD0',
    trimMain: '#9E82FF',
    trimDark: '#4A237A',
    stripBase: '#D43FD0',
    rivet: '#6E4CB8',
    ceramicMain: '#CFD3E2',
    ceramicShade: '#7B7F98',
    kintsugiMain: '#D43FD0',
    labelColor: '#CFD3E2',

    playerRing: '#CFD3E2', // pale silver around hero
    playerRingReady: '#FFFFFF',
    totemRing: '#7C5CFF', // indigo-violet sanctuary ring
    totemRingRgb: '124, 92, 255',
    totemFillInner: 'rgba(124, 92, 255, 0.10)',
    totemFillMid: 'rgba(212, 63, 208, 0.03)',
    totemSpark: '#D6CEFF',
    projectile: '#E04AD8', // neon magenta shots
    projectileAccent: '#A5B4FC',
  },
};

export interface ClassElementalPalette {
  primary: string;
  secondary: string;
  core: string;
  outline: string;
  casing?: string;
  casingLight?: string;
  sanctuary?: string;
  sanctuaryAlt?: string;
  sanctuaryHighlight?: string;
  sanctuaryRgb?: string;
  frost?: string;
  frostLight?: string;
  flashRgba: string;
  projectile: string;
  projectileAccent: string;
}

export const CLASS_ELEMENTAL_PALETTES: Record<
  'conduit' | 'firewall' | 'glitch' | 'compiler',
  ClassElementalPalette
> = {
  // Conduit: Resonance Gold / Brass sanctuary + Arc Cyan offense/Super + Frost Blue seeking-totem patch
  conduit: {
    primary: '#22d3ee',
    secondary: '#38bdf8',
    core: '#e0f2fe',
    outline: '#0B1020',
    sanctuary: '#fbbf24',
    sanctuaryAlt: '#f59e0b',
    sanctuaryHighlight: '#fde68a',
    sanctuaryRgb: '251, 191, 36',
    frost: '#7dd3fc',
    frostLight: '#bae6fd',
    flashRgba: 'rgba(34, 211, 238, 1)',
    projectile: '#22d3ee',
    projectileAccent: '#e0f2fe',
  },
  // Firewall: Kinetic & Molten Brass / Superheated Amber
  firewall: {
    primary: '#f59e0b',
    secondary: '#fb923c',
    core: '#fde68a',
    outline: '#0B1020',
    casing: '#C9A24A',
    casingLight: '#E0B64A',
    flashRgba: 'rgba(245, 158, 11, 1)',
    projectile: '#f59e0b',
    projectileAccent: '#fde68a',
  },
  // Glitch: Silver-Violet Phase & Desync Static
  glitch: {
    primary: '#a78bfa',
    secondary: '#c4b5fd',
    core: '#e2e8f0',
    outline: '#0B1020',
    casing: '#1e1b4b',
    flashRgba: 'rgba(167, 139, 250, 0)',
    projectile: '#a78bfa',
    projectileAccent: '#e2e8f0',
  },
  // Compiler: Tungsten Gray + Deep Industrial Jade Gravity / Hard-Light
  compiler: {
    primary: '#10b981',
    secondary: '#059669',
    core: '#a7f3d0',
    outline: '#0B1020',
    casing: '#334155',
    casingLight: '#475569',
    flashRgba: 'rgba(16, 185, 129, 0)',
    projectile: '#10b981',
    projectileAccent: '#a7f3d0',
  },
};

export function getClassElementalPalette(
  id: 'conduit' | 'firewall' | 'glitch' | 'compiler'
): ClassElementalPalette {
  return CLASS_ELEMENTAL_PALETTES[id] ?? CLASS_ELEMENTAL_PALETTES.conduit;
}

export function getFactionTheme(id: FactionId): FactionTheme {
  return FACTION_THEMES[id] ?? FACTION_THEMES.vanguard;
}

/** Exposes active faction palette as CSS custom properties on the app root. */
export function getFactionCssVars(id: FactionId): CSSProperties {
  const t = getFactionTheme(id);
  return {
    '--fx-primary': t.primary,
    '--fx-secondary': t.secondary,
    '--fx-tertiary': t.tertiary,
    '--fx-panel': t.panelBg,
    '--fx-panel-soft': t.panelBgSoft,
    '--fx-border': t.panelBorder,
    '--fx-btn-bg': t.btnBg,
    '--fx-btn-border': t.btnBorder,
    '--fx-btn-text': t.btnText,
    '--fx-glow': t.glow,
  } as CSSProperties;
}
