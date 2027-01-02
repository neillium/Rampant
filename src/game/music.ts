import { GamePhase, HudSnapshot } from './types';

export type MusicArea =
  | 'title'
  | 'hub'
  | 'explore'
  | 'anomaly'
  | 'endless'
  | 'purge'
  | 'boss'
  | 'extraction'
  | 'victory'
  | 'gameover';

export interface MusicTrackConfig {
  src: string;
  baseVolume?: number;
}

const COMBAT_TRACK: MusicTrackConfig = {
  src: '/assets/aistudio/Before_the_Final_Lock_d8a4c95c.mp3',
  baseVolume: 0.46,
};

export const EXPLORATION_MUSIC_TRACKS: readonly MusicTrackConfig[] = [
  COMBAT_TRACK,
  {
    src: '/assets/aistudio/Anatomy_of_Silence_cd9afeed.mp3',
    baseVolume: 0.46,
  },
  {
    src: '/assets/aistudio/Beneath_the_Ancient_Skeleton_c5dfc59c.mp3',
    baseVolume: 0.46,
  },
  {
    src: '/assets/aistudio/The_Obsidian_Vault_f09fa74b.mp3',
    baseVolume: 0.46,
  },
];

export const MUSIC_TRACKS: Partial<Record<MusicArea, MusicTrackConfig>> = {
  title: {
    src: '/assets/aistudio/Abandoned_Sector_d6eaa736.mp3',
    baseVolume: 0.5,
  },
  hub: {
    src: '/assets/aistudio/The_Forgotten_Terminal_0446aafb.mp3',
    baseVolume: 0.48,
  },
  explore: COMBAT_TRACK,
  anomaly: COMBAT_TRACK,
  endless: COMBAT_TRACK,
  purge: COMBAT_TRACK,
  boss: COMBAT_TRACK,
  extraction: COMBAT_TRACK,
};

const MUSIC_ENABLED_STORAGE_KEY = 'rampant_music_enabled_v1';
const MUSIC_VOLUME_STORAGE_KEY = 'rampant_music_volume_v1';
const FADE_IN_MS = 1100;
const FADE_OUT_MS = 900;

export function resolveMusicArea(
  hud: Pick<
    HudSnapshot,
    | 'phase'
    | 'bossKind'
    | 'bossHp'
    | 'isExtracting'
    | 'sectorPurgeActive'
    | 'isBonusRoom'
    | 'gameMode'
  >,
  menuOrigin: 'hub' | 'launch_menu'
): MusicArea {
  const phase: GamePhase = hud.phase;
  if (phase === 'title') return 'title';
  if (
    phase === 'weapon_cache' ||
    phase === 'upgrades' ||
    phase === 'collection' ||
    phase === 'factions' ||
    phase === 'settings'
  ) {
    return menuOrigin === 'hub' ? 'hub' : 'title';
  }
  if (phase === 'hub') return 'hub';
  if (phase === 'extracted') return 'victory';
  if (phase === 'gameover') return 'gameover';

  if (hud.bossKind && hud.bossHp > 0) return 'boss';
  if (hud.isExtracting) return 'extraction';
  if (hud.isBonusRoom) return 'endless';
  if (phase === 'extraction') return 'extraction';
  if (hud.sectorPurgeActive) return 'purge';
  if (hud.gameMode === 'gauntlet') return 'endless';
  return 'explore';
}

function isPlaylistArea(area: MusicArea | null): boolean {
  return area === 'explore' || area === 'anomaly' || area === 'endless';
}

function shuffleTracks(tracks: readonly MusicTrackConfig[]): MusicTrackConfig[] {
  const copy = [...tracks];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

interface ActiveSlot {
  src: string;
  baseVolume: number;
  audio: HTMLAudioElement;
  fadeFactor: number;
  fadeTarget: number;
  onEnded?: () => void;
}

class MusicEngine {
  private currentArea: MusicArea | null = null;
  private active: ActiveSlot | null = null;
  private fadingOut: ActiveSlot[] = [];
  private rafId: number | null = null;
  private lastTickAt = 0;

  private explorationQueue: MusicTrackConfig[] = [];
  private lastExplorationSrc: string | null = null;

  private masterMuted = false;
  private enabled = true;
  private volume = 0.7;
  private ducked = false;
  private duckFactor = 1;
  private tabHidden = false;
  private pendingUnlock = false;
  private unlockListenersAttached = false;

  constructor() {
    if (typeof window === 'undefined') return;
    try {
      const savedEnabled = localStorage.getItem(MUSIC_ENABLED_STORAGE_KEY);
      if (savedEnabled === 'false') this.enabled = false;
      const savedVolume = localStorage.getItem(MUSIC_VOLUME_STORAGE_KEY);
      if (savedVolume !== null) {
        const parsed = Number(savedVolume);
        if (Number.isFinite(parsed)) {
          this.volume = Math.max(0, Math.min(1, parsed));
        }
      }
    } catch {
      // Ignore
    }

    this.tabHidden = document.visibilityState === 'hidden';
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.attachUnlockListeners();
  }

  private handleVisibilityChange = (): void => {
    this.tabHidden = document.visibilityState === 'hidden';
    if (this.tabHidden) {
      if (this.active && !this.active.audio.paused) {
        this.active.audio.pause();
      }
      for (const slot of this.fadingOut) {
        if (!slot.audio.paused) slot.audio.pause();
      }
    } else if (this.shouldPlayAudio() && this.active) {
      this.tryPlay(this.active);
    }
  };

  private handleFirstGesture = (): void => {
    this.unlock();
  };

  private attachUnlockListeners(): void {
    if (this.unlockListenersAttached || typeof window === 'undefined') return;
    this.unlockListenersAttached = true;
    window.addEventListener('pointerdown', this.handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', this.handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', this.handleFirstGesture, { capture: true, passive: true });
  }

  public unlock(): void {
    if (!this.active || !this.shouldPlayAudio()) return;
    if (this.pendingUnlock || this.active.audio.paused) {
      this.tryPlay(this.active);
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(val: boolean): void {
    this.enabled = val;
    try {
      localStorage.setItem(MUSIC_ENABLED_STORAGE_KEY, val ? 'true' : 'false');
    } catch {
      // Ignore
    }
    this.syncPlaybackState();
  }

  public toggleEnabled(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(val: number): void {
    this.volume = Math.max(0, Math.min(1, val));
    try {
      localStorage.setItem(MUSIC_VOLUME_STORAGE_KEY, String(this.volume));
    } catch {
      // Ignore
    }
    this.applyVolumes();
  }

  public setMasterMuted(muted: boolean): void {
    this.masterMuted = muted;
    this.syncPlaybackState();
  }

  public setDucked(ducked: boolean): void {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    this.ensureTicking();
  }

  private pickNextExplorationTrack(avoidSrc?: string | null): MusicTrackConfig {
    if (this.explorationQueue.length === 0) {
      this.explorationQueue = shuffleTracks(EXPLORATION_MUSIC_TRACKS);
      const lastAvoid = avoidSrc ?? this.lastExplorationSrc;
      if (
        this.explorationQueue.length > 1 &&
        lastAvoid &&
        this.explorationQueue[this.explorationQueue.length - 1]?.src === lastAvoid
      ) {
        const lastIdx = this.explorationQueue.length - 1;
        const first = this.explorationQueue[0];
        this.explorationQueue[0] = this.explorationQueue[lastIdx];
        this.explorationQueue[lastIdx] = first;
      }
    }

    let next = this.explorationQueue.pop()!;
    if (avoidSrc && next.src === avoidSrc && EXPLORATION_MUSIC_TRACKS.length > 1) {
      if (this.explorationQueue.length === 0) {
        this.explorationQueue = shuffleTracks(
          EXPLORATION_MUSIC_TRACKS.filter((t) => t.src !== avoidSrc)
        );
      }
      const alt = this.explorationQueue.pop();
      if (alt) {
        this.explorationQueue.unshift(next);
        next = alt;
      }
    }

    this.lastExplorationSrc = next.src;
    return next;
  }

  private resolveTrackForArea(area: MusicArea): MusicTrackConfig | undefined {
    if (isPlaylistArea(area)) {
      return this.pickNextExplorationTrack(this.active?.src ?? null);
    }
    return MUSIC_TRACKS[area];
  }

  private hasTrackForArea(area: MusicArea | null): boolean {
    if (!area) return false;
    return isPlaylistArea(area) || Boolean(MUSIC_TRACKS[area]);
  }

  public setArea(area: MusicArea): void {
    if (this.currentArea === area) return;
    this.currentArea = area;
    const track = this.resolveTrackForArea(area);

    if (!track) {
      this.fadeOutActive();
      return;
    }

    this.activateTrack(track, !isPlaylistArea(area));
  }

  private activateTrack(track: MusicTrackConfig, shouldLoop: boolean): void {
    if (this.active && this.active.src === track.src) {
      this.active.baseVolume = track.baseVolume ?? 0.5;
      this.active.fadeTarget = 1;
      this.active.audio.loop = shouldLoop;
      this.bindEndedHandler(this.active, shouldLoop);
      if (this.shouldPlayAudio() && this.active.audio.paused) {
        this.tryPlay(this.active);
      }
      this.ensureTicking();
      return;
    }

    this.fadeOutActive();

    const existingIdx = this.fadingOut.findIndex((s) => s.src === track.src);
    if (existingIdx !== -1) {
      const [recovered] = this.fadingOut.splice(existingIdx, 1);
      recovered.baseVolume = track.baseVolume ?? 0.5;
      recovered.fadeTarget = 1;
      recovered.audio.loop = shouldLoop;
      this.bindEndedHandler(recovered, shouldLoop);
      this.active = recovered;
      if (this.shouldPlayAudio() && recovered.audio.paused) {
        this.tryPlay(recovered);
      }
      this.ensureTicking();
      return;
    }

    if (typeof Audio === 'undefined') return;
    const audio = new Audio(track.src);
    audio.loop = shouldLoop;
    audio.preload = 'auto';
    audio.volume = 0;

    const slot: ActiveSlot = {
      src: track.src,
      baseVolume: track.baseVolume ?? 0.5,
      audio,
      fadeFactor: 0,
      fadeTarget: 1,
    };
    this.bindEndedHandler(slot, shouldLoop);
    this.active = slot;

    if (this.shouldPlayAudio()) {
      this.tryPlay(slot);
    }
    this.ensureTicking();
  }

  private bindEndedHandler(slot: ActiveSlot, shouldLoop: boolean): void {
    this.detachEndedHandler(slot);
    if (shouldLoop) return;
    const onEnded = () => {
      if (this.active !== slot) return;
      if (!isPlaylistArea(this.currentArea)) return;
      const finished = this.active;
      this.active = null;
      this.disposeSlot(finished);
      const nextTrack = this.pickNextExplorationTrack(finished.src);
      this.activateTrack(nextTrack, false);
    };
    slot.onEnded = onEnded;
    slot.audio.addEventListener('ended', onEnded);
  }

  private detachEndedHandler(slot: ActiveSlot): void {
    if (slot.onEnded) {
      slot.audio.removeEventListener('ended', slot.onEnded);
      slot.onEnded = undefined;
    }
  }

  private disposeSlot(slot: ActiveSlot): void {
    this.detachEndedHandler(slot);
    slot.audio.pause();
    slot.audio.removeAttribute('src');
    slot.audio.load();
  }

  private shouldPlayAudio(): boolean {
    return this.enabled && !this.masterMuted && !this.tabHidden && this.volume > 0;
  }

  private tryPlay(slot: ActiveSlot): void {
    try {
      const p = slot.audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          this.pendingUnlock = false;
          this.ensureTicking();
        }).catch(() => {
          slot.fadeFactor = 0;
          this.pendingUnlock = true;
        });
      } else {
        this.pendingUnlock = false;
        this.ensureTicking();
      }
    } catch {
      slot.fadeFactor = 0;
      this.pendingUnlock = true;
    }
  }

  private fadeOutActive(): void {
    if (!this.active) return;
    this.detachEndedHandler(this.active);
    this.active.fadeTarget = 0;
    this.fadingOut.push(this.active);
    this.active = null;
    this.ensureTicking();
  }

  private syncPlaybackState(): void {
    if (!this.shouldPlayAudio()) {
      if (this.active && !this.active.audio.paused) {
        this.active.audio.pause();
      }
      for (const slot of this.fadingOut) {
        if (!slot.audio.paused) slot.audio.pause();
      }
      this.applyVolumes();
      return;
    }

    if (this.active) {
      this.active.fadeTarget = 1;
      if (this.active.audio.paused) {
        this.active.fadeFactor = 0;
        this.tryPlay(this.active);
      }
      this.ensureTicking();
    } else if (this.hasTrackForArea(this.currentArea)) {
      const area = this.currentArea!;
      this.currentArea = null;
      this.setArea(area);
    }
    this.applyVolumes();
  }

  private computeTargetVolume(slot: ActiveSlot): number {
    if (!this.enabled || this.masterMuted) return 0;
    const curvedFade = Math.pow(Math.max(0, Math.min(1, slot.fadeFactor)), 1.8);
    return Math.max(0, Math.min(1, slot.baseVolume * this.volume * this.duckFactor * curvedFade));
  }

  private applyVolumes(): void {
    if (this.active) {
      this.active.audio.volume = this.computeTargetVolume(this.active);
    }
    for (const slot of this.fadingOut) {
      slot.audio.volume = this.computeTargetVolume(slot);
    }
  }

  private ensureTicking(): void {
    if (this.rafId !== null || typeof window === 'undefined') return;
    this.lastTickAt = performance.now();
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    const dtMs = Math.max(0, Math.min(100, now - this.lastTickAt));
    this.lastTickAt = now;
    const fadeInStep = dtMs / FADE_IN_MS;
    const fadeOutStep = dtMs / FADE_OUT_MS;

    let needsMoreFrames = false;

    const targetDuck = this.ducked ? 0.55 : 1;
    if (Math.abs(this.duckFactor - targetDuck) > 0.005) {
      const duckStep = dtMs / 350;
      if (this.duckFactor < targetDuck) {
        this.duckFactor = Math.min(targetDuck, this.duckFactor + duckStep);
      } else {
        this.duckFactor = Math.max(targetDuck, this.duckFactor - duckStep);
      }
      needsMoreFrames = true;
    } else {
      this.duckFactor = targetDuck;
    }

    if (this.active) {
      if (!this.active.audio.paused && this.active.fadeFactor < this.active.fadeTarget) {
        this.active.fadeFactor = Math.min(this.active.fadeTarget, this.active.fadeFactor + fadeInStep);
        if (this.active.fadeFactor < this.active.fadeTarget) needsMoreFrames = true;
      }
      this.active.audio.volume = this.computeTargetVolume(this.active);
    }

    const remainingFades: ActiveSlot[] = [];
    for (const slot of this.fadingOut) {
      slot.fadeFactor = Math.max(0, slot.fadeFactor - fadeOutStep);
      slot.audio.volume = this.computeTargetVolume(slot);
      if (slot.fadeFactor > 0.004 && !slot.audio.paused) {
        remainingFades.push(slot);
        needsMoreFrames = true;
      } else {
        this.disposeSlot(slot);
      }
    }
    this.fadingOut = remainingFades;

    if (needsMoreFrames && typeof window !== 'undefined') {
      this.rafId = window.requestAnimationFrame(this.tick);
    } else {
      this.rafId = null;
    }
  };
}

export const music = new MusicEngine();
