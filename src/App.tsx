import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActionDeck } from './components/ActionDeck';
import { CollectionScreen } from './components/CollectionScreen';
import { ExtractionOverlay } from './components/ExtractionOverlay';
import { ExtractionQuoteScreen } from './components/ExtractionQuoteScreen';
import { FactionsScreen } from './components/FactionsScreen';
import { GameOverOverlay } from './components/GameOverOverlay';
import { HudBar } from './components/HudBar';
import { HubOverlay } from './components/HubOverlay';
import { InputGlyph } from './components/InputGlyph';
import { LootScreen } from './components/LootScreen';
import { PauseOverlay } from './components/PauseOverlay';
import { PixelIcon } from './components/PixelIcon';
import { SectorChoiceScreen } from './components/SectorChoiceScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { SimpleTitleScreen } from './components/SimpleTitleScreen';
import { TetherReturnSequence } from './components/TetherReturnSequence';
import { TerminalTab, TitleOverlay } from './components/TitleOverlay';
import { UpgradeScreen } from './components/UpgradeScreen';
import { VictoryOverlay } from './components/VictoryOverlay';
import { WeaponCacheScreen } from './components/WeaponCacheScreen';
import { CorruptedAnomalyModal } from './components/CorruptedAnomalyModal';
import { DevSandboxPanel } from './components/DevSandboxPanel';
import { MasteryLockersOverlay } from './components/MasteryLockersOverlay';
import { TunerShopOverlay } from './components/TunerShopOverlay';
import { HubFactionDialog, HubTunerDialog, TutorialPrompt } from './components/TutorialPrompt';
import { resolveEquippedSkinId } from './game/characterSkins';
import { GameEngine } from './game/engine';
import type { ClassId } from './game/classes';
import { createDefaultFactionRep, FactionId } from './game/factions';
import { createEmptyLoadout, LoadoutId, LoadoutSelection } from './game/loadout';
import {
  createDefaultSeasonalCore,
  createDefaultUpgrades,
  loadMetaProgress,
  UpgradeId,
} from './game/meta';
import { music, resolveMusicArea } from './game/music';
import { sound } from './game/sound';
import { getFactionCssVars } from './game/theme';
import { getSectorDoorSprite } from './game/doorSprites';
import type { LairIndex } from './game/sectorMap';
import {
  ControlMode,
  DifficultyTier,
  EquippedWeapon,
  GameMode,
  HudSnapshot,
  LairModifierId,
  LootCard,
  SectorModifier,
} from './game/types';
import { useGamepadMenuNav } from './hooks/useGamepadMenuNav';
import { useMenuKeyboardNav } from './hooks/useMenuKeyboardNav';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  room: 1,
  act: 1,
  roundInAct: 1,
  roundsPerAct: 3,
  wave: 1,
  totalWaves: 3,
  enemiesRemaining: 0,
  hp: 100,
  maxHp: 100,
  shards: 0,
  bankedShards: 0,
  extractedShards: 0,
  lostShards: 0,
  unsecuredCount: 0,
  securedCountThisRun: 0,
  newlyUnlockedPerks: [],
  postExfilProgress: [],
  lostPerks: [],
  insuredPerk: null,
  upgrades: createDefaultUpgrades(),
  unlockedPerkKeys: [],
  perkProgress: {},
  weaponProgress: {},
  savedRunSummary: null,
  kills: 0,
  score: 0,
  superCharge: 0,
  superReady: false,
  totemCooldownLeft: 0,
  totemCooldownTotal: 12,
  totemAvailableCharges: 1,
  totemMaxCharges: 1,
  totemActiveCount: 0,
  dashCooldownLeft: 0,
  dashCooldownTotal: 3.5,
  earthShieldCharges: 0,
  earthShieldMax: 0,
  bannerText: null,
  bannerSub: null,
  activeRewardCard: null,
  rewardCardOpacity: 0,
  perks: [],
  weapon: null,
  weaponChoices: [],
  factionId: 'vanguard',
  factionRep: createDefaultFactionRep(),
  lastFactionResult: null,
  lootRerollsLeft: 0,
  isWindfallBonus: false,
  runTimeSec: 0,
  isBossRoom: false,
  isBonusRoom: false,
  bonusDepth: 0,
  pendingBonusChest: 0,
  lastChestReward: 0,
  greedMultiplier: 1.0,
  isExtracting: false,
  tetherProgress: 0,
  sectorModifier: 'standard',
  sectorVolatileOption: 'storm_surge',
  bossKind: null,
  bossName: null,
  bossHp: 0,
  bossMaxHp: 0,
  bossPhase: 1,
  bossPhase2: false,
  bossEnraged: false,
  activeContract: null,
  bailoutAvailable: false,
  classId: 'conduit',
  kineticStacks: 0,
  kineticMaxStacks: 5,
  firewallAnchorActive: false,
  lockdownDomeActive: false,
  slagMoltenShotsLeft: 0,
  controlMode: 'desktop',
  bossPrompt: null,
  sectorPurgeTimeLeft: null,
  sectorPurgeActive: false,
  sectorPurgeTier: 0,
  bossPurgeOverclock: false,
  gamepadConnected: false,
  sectorLootSource: null,
  overclockLabel: null,
  overclockTimeLeft: 0,
  overshieldHp: 0,
  gameMode: 'boss_lair',
  masteredClasses: [],
  classMasteryAchievements: {},
  masteredSkins: {},
  selectedSkin: {},
  newlyMasteredClass: null,
  selectedStartingPerkByClass: {},
  pendingCorruptedAnomaly: null,
  corruptedAnomaly: null,
  seasonalCore: createDefaultSeasonalCore(),
  highestDifficultyUnlocked: 1,
  selectedDifficultyTier: 1,
  selectedLairModifiers: [],
  activeDifficultyTier: 1,
  activeLairModifiers: [],
  characterSkinId: null,
  selectedLoadout: createEmptyLoadout(),
  onboardingStep: 'tutorial_run',
  isTutorialRun: false,
  tutorialStep: null,
  tutorialNeedsConfirm: false,
  tutorialFrozen: false,
  hubTunerDialogueStep: null,
  hubFactionDialogue: null,
  tutorialHubTransitionAlpha: 0,
};

function BossDoorSpritePreview({ lairIndex }: { lairIndex?: number }) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pulseStep, setPulseStep] = useState<0 | 1>(0);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const id = window.setInterval(() => {
      setPulseStep((prev) => (prev === 0 ? 1 : 0));
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const lair: LairIndex = lairIndex === 3 ? 3 : lairIndex === 2 ? 2 : 1;
    const sprite = getSectorDoorSprite('north', lair, 'open', 'boss', false, 0, pulseStep);
    if (!sprite) return;
    const scale = 4;
    const targetW = sprite.width * scale;
    const targetH = sprite.height * scale;
    if (canvas.width !== targetW) canvas.width = targetW;
    if (canvas.height !== targetH) canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.drawImage(sprite, 0, 0, targetW, targetH);
  }, [lairIndex, pulseStep]);

  return (
    <div className="mx-auto flex items-center justify-center border-2 border-[#0B1020] bg-[#060910] px-3 py-2 shadow-[2px_2px_0_#0B1020]">
      <canvas
        ref={previewCanvasRef}
        width={164}
        height={44}
        style={{ imageRendering: 'pixelated' }}
        className="block h-[44px] w-[164px]"
        aria-label="Boss Sector Doorway"
      />
    </div>
  );
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const menuRootRef = useRef<HTMLDivElement | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [lootChoices, setLootChoices] = useState<LootCard[]>([]);
  const [lootRoom, setLootRoom] = useState(1);
  const [lootIsBoss, setLootIsBoss] = useState(false);
  const [lootIsWindfall, setLootIsWindfall] = useState(false);
  const [dismissedReturnPhase, setDismissedReturnPhase] = useState<'extracted' | 'gameover' | null>(null);
  const [dismissedQuotePhase, setDismissedQuotePhase] = useState<'extracted' | 'gameover' | null>(null);
  const [showLaunchMenu, setShowLaunchMenu] = useState(false);
  const [hubLockedTab, setHubLockedTab] = useState<TerminalTab | null>(null);
  const [hubLockersOpen, setHubLockersOpen] = useState(false);
  const [hubTunerShopOpen, setHubTunerShopOpen] = useState(false);
  const [lockersDetailClass, setLockersDetailClass] = useState<'conduit' | 'firewall' | 'glitch' | null>(null);
  const [muted, setMuted] = useState(false);
  const [devSandboxOpen, setDevSandboxOpen] = useState(false);
  const [topInset, setTopInset] = useState(46);
  const [bottomInset, setBottomInset] = useState(130);
  const insetsRef = useRef({ top: 46, bottom: 130 });

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const onDevHotkey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '`' || e.code === 'Backquote' || e.key === 'F9') {
        e.preventDefault();
        setDevSandboxOpen((open) => !open);
      } else if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        engineRef.current?.devCycleCharacterSkin();
      }
    };
    window.addEventListener('keydown', onDevHotkey);
    return () => window.removeEventListener('keydown', onDevHotkey);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(
      canvas,
      (snapshot) => {
        setHud(snapshot);
      },
      (cards, clearedRoom, isBossReward, isWindfallBonus) => {
        setLootRoom(clearedRoom);
        setLootIsBoss(isBossReward);
        setLootIsWindfall(isWindfallBonus);
        setLootChoices(cards);
      }
    );

    engineRef.current = engine;
    engine.setHubInteractHandler((tab) => {
      if (tab === 'lockers') {
        setHubLockedTab(null);
        setHubTunerShopOpen(false);
        setLockersDetailClass(null);
        setHubLockersOpen(true);
      } else if (tab === 'tuner_shop') {
        setHubLockedTab(null);
        setHubLockersOpen(false);
        setLockersDetailClass(null);
        setHubTunerShopOpen(true);
      } else {
        setHubLockersOpen(false);
        setHubTunerShopOpen(false);
        setLockersDetailClass(null);
        setHubLockedTab(tab);
      }
    });
    engine.setInsets(insetsRef.current.top, insetsRef.current.bottom);
    engine.startLoop();

    const handleResize = () => engine.resize();
    const handlePointerDown = (e: PointerEvent) => engine.onPointerDown(e);
    const handlePointerMove = (e: PointerEvent) => engine.onPointerMove(e);
    const handlePointerUp = (e: PointerEvent) => engine.onPointerUp(e);
    const handleKeyDown = (e: KeyboardEvent) => engine.onKeyDown(e);
    const handleKeyUp = (e: KeyboardEvent) => engine.onKeyUp(e);
    const handlePersist = () => engine.persistCurrentRunState();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        engine.persistCurrentRunState();
      }
    };

    const handleGamepadConnected = (e: GamepadEvent) => engine.onGamepadConnected(e);
    const handleGamepadDisconnected = (e: GamepadEvent) => engine.onGamepadDisconnected(e);

    window.addEventListener('resize', handleResize);
    canvas.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('gamepadconnected', handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', handleGamepadDisconnected);
    // Persist full run state on pause, background, or close (mobile/Android WebView lifecycle events)
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('freeze', handlePersist);
    window.addEventListener('pagehide', handlePersist);
    window.addEventListener('beforeunload', handlePersist);
    window.addEventListener('blur', handlePersist);

    return () => {
      engine.persistCurrentRunState();
      engine.stopLoop();
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('gamepadconnected', handleGamepadConnected);
      window.removeEventListener('gamepaddisconnected', handleGamepadDisconnected);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('freeze', handlePersist);
      window.removeEventListener('pagehide', handlePersist);
      window.removeEventListener('beforeunload', handlePersist);
      window.removeEventListener('blur', handlePersist);
      engineRef.current = null;
    };
  }, []);

  const handleHudHeightChange = useCallback((heightPx: number) => {
    const nextTop = heightPx + 6;
    if (insetsRef.current.top === nextTop) return;
    insetsRef.current.top = nextTop;
    engineRef.current?.setInsets(nextTop, insetsRef.current.bottom);
    setTopInset(nextTop);
  }, []);

  const handleDeckHeightChange = useCallback((heightPx: number) => {
    // Bottom-center stacked cluster: reserve the full measured deck height plus a small margin.
    const nextBottom = heightPx + 12;
    if (insetsRef.current.bottom === nextBottom) return;
    insetsRef.current.bottom = nextBottom;
    engineRef.current?.setInsets(insetsRef.current.top, nextBottom);
    setBottomInset(nextBottom);
  }, []);

  useLayoutEffect(() => {
    engineRef.current?.setInsets(topInset, bottomInset);
  }, [topInset, bottomInset]);

  const handleOpenWeaponCache = useCallback(() => {
    engineRef.current?.openWeaponCache();
  }, []);

  const handleAcceptAnomaly = useCallback(() => {
    engineRef.current?.acceptCorruptedAnomaly();
  }, []);

  const handleSalvageAnomaly = useCallback(() => {
    engineRef.current?.salvageCorruptedAnomaly();
  }, []);

  const handleSelectFaction = useCallback((id: FactionId) => {
    engineRef.current?.selectFaction(id);
  }, []);

  const handleSelectClass = useCallback((id: ClassId) => {
    engineRef.current?.selectClass(id);
  }, []);

  const handleSelectStartingPerk = useCallback(
    (classId: ClassId, perkId: string | null) => {
      engineRef.current?.selectStartingPerk(classId, perkId);
    },
    []
  );

  const handleSelectDifficultyTier = useCallback((tier: DifficultyTier) => {
    engineRef.current?.setDifficultyTier(tier);
  }, []);

  const handleToggleLairModifier = useCallback((id: LairModifierId) => {
    engineRef.current?.toggleLairModifier(id);
  }, []);

  const handleSelectGameMode = useCallback((mode: GameMode) => {
    engineRef.current?.setGameMode(mode);
  }, []);

  const handleRerollWeapons = useCallback(() => {
    engineRef.current?.rerollWeaponCache();
  }, []);

  const handlePickWeapon = useCallback(
    (weapon: EquippedWeapon, startingPerk: LootCard | null, loadout: LoadoutSelection) => {
      setHubLockedTab(null);
      engineRef.current?.startNewRun(weapon, startingPerk, loadout);
    },
    []
  );

  const handleEnterHub = useCallback(() => {
    setShowLaunchMenu(false);
    setHubLockedTab(null);
    if (engineRef.current?.getOnboardingStep() === 'tutorial_run') {
      engineRef.current.startTutorialRun();
      return;
    }
    engineRef.current?.enterHub(true);
  }, []);

  const handleOpenLaunchMenu = useCallback(() => {
    setHubLockedTab(null);
    if (engineRef.current?.getOnboardingStep() === 'tutorial_run') {
      setShowLaunchMenu(false);
      engineRef.current.startTutorialRun();
      return;
    }
    setShowLaunchMenu(true);
    engineRef.current?.openLaunchMenu();
  }, []);

  const handleCloseHubTerminal = useCallback(() => {
    const closingTab = hubLockedTab;
    setHubLockedTab(null);
    if (closingTab === 'archive') {
      engineRef.current?.onHubArchiveClosed();
    }
  }, [hubLockedTab]);

  const handleOpenHubSettings = useCallback(() => {
    setHubLockedTab('settings');
  }, []);

  const handleToggleLoadout = useCallback((id: LoadoutId) => {
    engineRef.current?.toggleLoadoutItem(id);
  }, []);

  const handleCloseHubLockers = useCallback(() => {
    setLockersDetailClass(null);
    setHubLockersOpen(false);
  }, []);

  const handleCloseHubTunerShop = useCallback(() => {
    setHubTunerShopOpen(false);
  }, []);

  const handleReturnToOriginAfterRun = useCallback((fallbackAction: () => void) => {
    setHubLockedTab(null);
    setHubLockersOpen(false);
    setHubTunerShopOpen(false);
    setLockersDetailClass(null);
    if (engineRef.current?.getMenuOrigin() === 'hub') {
      engineRef.current.enterHub(true);
      return;
    }
    setShowLaunchMenu(true);
    fallbackAction();
  }, []);

  useEffect(() => {
    engineRef.current?.setHubMenuOpen(
      Boolean(hubLockedTab) || hubLockersOpen || hubTunerShopOpen
    );
  }, [hubLockedTab, hubLockersOpen, hubTunerShopOpen]);

  useEffect(() => {
    if (hud.phase !== 'hub') {
      if (hubLockedTab !== null) setHubLockedTab(null);
      if (hubLockersOpen) {
        setHubLockersOpen(false);
        setLockersDetailClass(null);
      }
      if (hubTunerShopOpen) {
        setHubTunerShopOpen(false);
      }
    }
  }, [hud.phase, hubLockedTab, hubLockersOpen, hubTunerShopOpen]);

  useEffect(() => {
    const menuOrigin = engineRef.current?.getMenuOrigin() ?? 'launch_menu';
    music.setArea(resolveMusicArea(hud, menuOrigin));
    music.setDucked(hud.phase === 'paused');
  }, [
    hud.phase,
    hud.bossKind,
    hud.bossHp,
    hud.isExtracting,
    hud.sectorPurgeActive,
    hud.isBonusRoom,
    hud.gameMode,
  ]);

  const handleToggleMute = useCallback(() => {
    sound.unlock();
    const next = sound.toggleMute();
    music.setMasterMuted(next);
    music.unlock();
    setMuted(next);
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleDash = useCallback(() => {
    engineRef.current?.triggerDash();
  }, []);

  const handleSuper = useCallback(() => {
    engineRef.current?.triggerSuper();
  }, []);

  const handleAbility = useCallback(() => {
    engineRef.current?.deployTotem();
  }, []);

  const handleSelectControlMode = useCallback((mode: ControlMode) => {
    engineRef.current?.setControlMode(mode);
  }, []);

  const handleSelectLoot = useCallback((card: LootCard) => {
    engineRef.current?.applyLootAndContinue(card);
  }, []);

  const handleSalvageLoot = useCallback(() => {
    engineRef.current?.salvageLootDraft();
  }, []);

  const handleSelectSector = useCallback((sector: SectorModifier) => {
    engineRef.current?.selectSectorAndEnter(sector);
  }, []);

  const handleRerollLoot = useCallback(() => {
    engineRef.current?.consumeLootReroll();
  }, []);

  const handleExtract = useCallback(() => {
    engineRef.current?.extractRun();
  }, []);

  const handleEmergencyExtract = useCallback(() => {
    engineRef.current?.emergencyExtract();
  }, []);

  const handleDismissExtractReturn = useCallback(() => {
    setDismissedReturnPhase('extracted');
  }, []);

  const handleDismissDesyncReturn = useCallback(() => {
    setDismissedReturnPhase('gameover');
  }, []);

  const handleDismissExtractQuote = useCallback(() => {
    setDismissedQuotePhase('extracted');
  }, []);

  const handleDismissDesyncQuote = useCallback(() => {
    setDismissedQuotePhase('gameover');
  }, []);

  useEffect(() => {
    if (hud.phase !== 'extracted' && hud.phase !== 'gameover') {
      if (dismissedReturnPhase !== null) setDismissedReturnPhase(null);
      if (dismissedQuotePhase !== null) setDismissedQuotePhase(null);
    }
  }, [hud.phase, dismissedReturnPhase, dismissedQuotePhase]);

  const handlePushDeeper = useCallback(() => {
    engineRef.current?.pushDeeper();
  }, []);

  const handleResumeSavedRun = useCallback(() => {
    engineRef.current?.resumeSavedRun();
  }, []);

  const handleAbandonSavedRun = useCallback(() => {
    engineRef.current?.abandonSavedRun();
  }, []);

  const handleOpenUpgrades = useCallback(() => {
    engineRef.current?.openUpgrades();
  }, []);

  const handleOpenCollection = useCallback(() => {
    engineRef.current?.openCollection();
  }, []);

  const handleOpenFactions = useCallback(() => {
    engineRef.current?.openFactions();
  }, []);

  const handleOpenSettings = useCallback(() => {
    engineRef.current?.openSettings();
  }, []);

  const handleResetAllProgress = useCallback(() => {
    engineRef.current?.resetAllProgress();
    setLootChoices([]);
    setLootRoom(1);
    setLootIsBoss(false);
    setLootIsWindfall(false);
    setDismissedQuotePhase(null);
  }, []);

  const handleBackToTitle = useCallback(() => {
    engineRef.current?.returnToTitle();
  }, []);

  const handleQuitToMenu = useCallback(() => {
    const fromHub = engineRef.current?.getMenuOrigin() === 'hub';
    setHubLockedTab(null);
    if (!fromHub) {
      setShowLaunchMenu(true);
    }
    engineRef.current?.quitToMenu();
  }, []);

  const handleBuyUpgrade = useCallback((id: UpgradeId) => {
    engineRef.current?.buyUpgrade(id);
  }, []);

  const handleEngageBoss = useCallback(() => {
    engineRef.current?.engageSectorBoss();
  }, []);

  const handleDeclineBoss = useCallback(() => {
    engineRef.current?.declineSectorBoss();
  }, []);

  const handleConfirmTutorial = useCallback(() => {
    engineRef.current?.confirmTutorialDialogue();
  }, []);

  const handleConfirmHubTuner = useCallback(() => {
    engineRef.current?.confirmHubTunerDialogue();
  }, []);

  const handleConfirmHubFaction = useCallback(() => {
    engineRef.current?.confirmHubFactionDialogue();
  }, []);

  const anomalyPromptOpen = hud.phase === 'playing' && Boolean(hud.pendingCorruptedAnomaly);
  const bossPromptOpen = hud.phase === 'playing' && Boolean(hud.bossPrompt);
  const tutorialConfirmOpen =
    hud.phase === 'playing' && Boolean(hud.isTutorialRun) && Boolean(hud.tutorialFrozen);
  const hubTunerConfirmOpen =
    hud.phase === 'hub' &&
    Boolean(hud.hubTunerDialogueStep) &&
    hud.hubTunerDialogueStep !== 'greeting' &&
    hud.hubTunerDialogueStep !== 'core_terminal_wake';
  const hubFactionConfirmOpen =
    hud.phase === 'hub' && Boolean(hud.hubFactionDialogue);
  const hubTerminalOpen =
    hud.phase === 'hub' && (hubLockedTab !== null || hubLockersOpen || hubTunerShopOpen);
  const isMenuOpen =
    (hud.phase !== 'playing' && hud.phase !== 'hub') ||
    hubTerminalOpen ||
    bossPromptOpen ||
    anomalyPromptOpen ||
    tutorialConfirmOpen ||
    hubTunerConfirmOpen ||
    hubFactionConfirmOpen;
  const isExtractReturnOpen = hud.phase === 'extracted' && dismissedReturnPhase !== 'extracted';
  const isExtractQuoteOpen =
    hud.phase === 'extracted' &&
    dismissedReturnPhase === 'extracted' &&
    dismissedQuotePhase !== 'extracted';
  const isDesyncReturnOpen = hud.phase === 'gameover' && dismissedReturnPhase !== 'gameover';
  const isDesyncQuoteOpen =
    hud.phase === 'gameover' &&
    dismissedReturnPhase === 'gameover' &&
    dismissedQuotePhase !== 'gameover';

  const menuResetKey = hubTunerShopOpen
    ? 'hub_tuner_shop'
    : hubLockersOpen
    ? lockersDetailClass
      ? `hub_lockers_${lockersDetailClass}`
      : 'hub_lockers_overview'
    : anomalyPromptOpen
    ? `anomaly_${hud.pendingCorruptedAnomaly?.anomaly.id ?? 'prompt'}`
    : bossPromptOpen
    ? 'boss_prompt'
    : tutorialConfirmOpen
    ? `tutorial_${hud.tutorialStep ?? 'confirm'}`
    : hubFactionConfirmOpen
    ? `hub_faction_${hud.hubFactionDialogue}`
    : hubTunerConfirmOpen
    ? `hub_tuner_${hud.hubTunerDialogueStep}`
    : hubTerminalOpen
    ? `hub_${hubLockedTab}`
    : isExtractReturnOpen
    ? 'extracted_return'
    : isExtractQuoteOpen
    ? 'extracted_quote'
    : isDesyncReturnOpen
    ? 'gameover_return'
    : isDesyncQuoteOpen
    ? 'gameover_quote'
    : hud.phase === 'loot'
    ? `loot_${hud.sectorLootSource ?? 'room'}_${lootRoom}_${lootIsBoss}_${lootIsWindfall}_${lootChoices.map((c) => c.id).join(',')}`
    : hud.phase === 'title'
    ? showLaunchMenu
      ? 'title_launch_menu'
      : 'title_simple'
    : hud.phase;

  const handleMenuCancel = useCallback(() => {
    if (hubTunerShopOpen) {
      handleCloseHubTunerShop();
      return;
    }
    if (hubLockersOpen) {
      if (lockersDetailClass !== null) {
        setLockersDetailClass(null);
      } else {
        handleCloseHubLockers();
      }
      return;
    }
    if (anomalyPromptOpen) {
      handleSalvageAnomaly();
      return;
    }
    if (bossPromptOpen) {
      handleDeclineBoss();
      return;
    }
    if (hubTerminalOpen) {
      handleCloseHubTerminal();
      return;
    }
    switch (hud.phase) {
      case 'paused':
        handlePause();
        break;
      case 'weapon_cache':
      case 'upgrades':
      case 'settings':
        handleBackToTitle();
        break;
      case 'collection':
      case 'factions':
        handleOpenUpgrades();
        break;
      case 'extraction':
        handlePushDeeper();
        break;
      case 'extracted':
        if (dismissedReturnPhase !== 'extracted') {
          handleDismissExtractReturn();
        } else if (dismissedQuotePhase !== 'extracted') {
          handleDismissExtractQuote();
        } else {
          handleBackToTitle();
        }
        break;
      case 'gameover':
        if (dismissedReturnPhase !== 'gameover') {
          handleDismissDesyncReturn();
        } else if (dismissedQuotePhase !== 'gameover') {
          handleDismissDesyncQuote();
        } else {
          handleBackToTitle();
        }
        break;
      default:
        break;
    }
  }, [
    hubTunerShopOpen,
    hubLockersOpen,
    lockersDetailClass,
    anomalyPromptOpen,
    bossPromptOpen,
    hubTerminalOpen,
    hud.phase,
    dismissedReturnPhase,
    dismissedQuotePhase,
    handleCloseHubTunerShop,
    handleCloseHubLockers,
    handleSalvageAnomaly,
    handleDeclineBoss,
    handleCloseHubTerminal,
    handlePause,
    handleBackToTitle,
    handleOpenUpgrades,
    handlePushDeeper,
    handleDismissExtractReturn,
    handleDismissExtractQuote,
    handleDismissDesyncReturn,
    handleDismissDesyncQuote,
  ]);

  const isTransitionScreenOpen =
    isExtractReturnOpen || isExtractQuoteOpen || isDesyncReturnOpen || isDesyncQuoteOpen;

  useGamepadMenuNav({
    enabled: isMenuOpen && !isTransitionScreenOpen,
    containerRef: menuRootRef,
    resetKey: menuResetKey,
    onCancel: handleMenuCancel,
  });

  useMenuKeyboardNav({
    enabled: isMenuOpen,
    containerRef: menuRootRef,
    onCancel: handleMenuCancel,
  });

  const showGameplayChrome = hud.phase === 'playing' || hud.phase === 'paused';

  return (
    <main
      style={getFactionCssVars(hud.factionId)}
      className="relative h-dvh w-screen overflow-hidden bg-[#04060e]"
    >
      <canvas
        ref={canvasRef}
        className="px-pixelated block h-full w-full touch-none select-none"
        aria-label="Rampant game arena"
      />

      {showGameplayChrome && (
        <>
          <HudBar
            hud={hud}
            muted={muted}
            onToggleMute={handleToggleMute}
            onPause={handlePause}
            onHeightChange={handleHudHeightChange}
          />

          {/* Subtle room/wave announcement (hidden while Tuner box is showing) */}
          {hud.bannerText &&
            hud.phase === 'playing' &&
            !hud.isTutorialRun &&
            !(hud.isTutorialRun && Boolean(hud.tutorialStep)) && (
            hud.isBossRoom && hud.bossMaxHp > 0 && hud.bossHp > 0 ? (
              <div
                className="pointer-events-none absolute left-0 right-0 z-10 flex justify-center px-4"
                style={{ top: `${Math.max(4, topInset - 4)}px` }}
              >
                <div className="px-text-shadow truncate font-mono text-[11px] font-bold tracking-wide text-[#FDE68A]">
                  {hud.bannerText}
                  {hud.bannerSub ? (
                    <span className="font-medium text-[#ECE6D4]"> · {hud.bannerSub}</span>
                  ) : null}
                </div>
              </div>
            ) : (
              <div
                className="pointer-events-none absolute left-0 right-0 z-10 flex justify-center px-4"
                style={{ top: `${topInset + 2}px` }}
              >
                <div className="text-center">
                  <div
                    className="ms-header text-base font-bold tracking-wider sm:text-lg"
                    style={{
                      color: 'var(--fx-tertiary)',
                      textShadow: '0 0 14px var(--fx-primary)',
                    }}
                  >
                    {hud.bannerText}
                  </div>
                  {hud.bannerSub && (
                    <div
                      className="mt-0.5 font-mono text-[12px] font-medium"
                      style={{ color: 'var(--fx-primary)' }}
                    >
                      {hud.bannerSub}
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {/* Queued compact reward card: bottom-right inside HUD band on sm+, top-right below top HUD on narrow screens */}
          {hud.phase === 'playing' && hud.activeRewardCard && (hud.rewardCardOpacity ?? 0) > 0 && (
            <div
              aria-live="polite"
              className="pointer-events-none fixed right-4 top-[var(--reward-top)] z-20 sm:top-auto sm:bottom-3 sm:pb-[env(safe-area-inset-bottom)]"
              style={
                {
                  '--reward-top': `${topInset + 6}px`,
                  opacity: hud.rewardCardOpacity ?? 0,
                } as CSSProperties
              }
            >
              <div
                className="flex max-w-[min(320px,calc(100vw-2rem))] items-center gap-2 rounded-none border-2 bg-[#060910] px-2.5 py-1.5 font-mono shadow-[2px_2px_0_#0B1020]"
                style={{ borderColor: hud.activeRewardCard.color }}
              >
                <div
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-none border bg-[#090E1A]"
                  style={{
                    borderColor: hud.activeRewardCard.color,
                    color: hud.activeRewardCard.color,
                  }}
                >
                  <PixelIcon name={hud.activeRewardCard.icon} className="px-pixelated h-4 w-4" />
                </div>
                <div className="min-w-0 leading-tight">
                  <div
                    className="truncate text-[12px] font-bold tracking-wide"
                    style={{ color: hud.activeRewardCard.color }}
                  >
                    {hud.activeRewardCard.name}
                  </div>
                  <div className="truncate text-[10.5px] font-medium text-[#ECE6D4]">
                    {hud.activeRewardCard.detail}
                  </div>
                </div>
              </div>
            </div>
          )}

          <ActionDeck
            hud={hud}
            onDash={handleDash}
            onSuper={handleSuper}
            onAbility={handleAbility}
            onHeightChange={handleDeckHeightChange}
          />
        </>
      )}

      {/* Underlying end-run summary rendered silently behind return/quote cinematics */}
      {hud.phase === 'extracted' && (isExtractReturnOpen || isExtractQuoteOpen) && (
        <VictoryOverlay
          hud={hud}
          onReturnToHub={handleEnterHub}
          onRestart={handleOpenWeaponCache}
        />
      )}
      {hud.phase === 'gameover' && (isDesyncReturnOpen || isDesyncQuoteOpen) && (
        <GameOverOverlay
          hud={hud}
          onReturnToHub={handleEnterHub}
          onRestart={handleOpenWeaponCache}
        />
      )}

      {/* Active Menu / Modal / Overlay Root for Full Controller Navigation */}
      <div ref={menuRootRef} className="contents">
        {/* THE TUNER onboarding dialog box */}
        {hud.phase === 'playing' && hud.isTutorialRun && hud.tutorialStep && (
          <TutorialPrompt
            step={hud.tutorialStep}
            needsConfirm={Boolean(hud.tutorialNeedsConfirm)}
            frozen={Boolean(hud.tutorialFrozen)}
            gamepadConnected={hud.gamepadConnected}
            onConfirm={handleConfirmTutorial}
          />
        )}

        {bossPromptOpen && hud.bossPrompt && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060910]/85 px-4">
            <div className="px-panel w-full max-w-xs rounded-none border-2 border-red-500 bg-[#0b0e18] p-5 text-center shadow-[4px_4px_0_#0B1020]">
              <BossDoorSpritePreview
                lairIndex={hud.bossPrompt.bossKind === 'arc' ? 3 : hud.bossPrompt.bossKind === 'cryo' ? 2 : 1}
              />
              <div className="mt-2 font-mono text-[11px] font-bold tracking-[0.22em] text-red-400">
                BOSS SECTOR DETECTED
              </div>
              <div className="ms-header mt-1.5 text-xl font-bold tracking-wide text-slate-100">
                {hud.bossPrompt.bossName}
              </div>
              <p className="mt-2 font-mono text-[11px] leading-relaxed text-slate-400">
                Entering seals the Sanctum doors until the boss falls. You can finish looting or extract first.
              </p>
              <div className="mt-4 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleEngageBoss}
                  className="flex w-full items-center justify-center gap-2 rounded-none border-2 border-red-400 bg-red-600 px-3 py-2.5 font-mono text-xs font-bold tracking-wider text-white shadow-[2px_2px_0_#0B1020] transition hover:bg-red-500 active:scale-[0.98]"
                >
                  <span>ENGAGE BOSS</span>
                  <InputGlyph
                    keyboard="ENTER"
                    gamepad="A"
                    gamepadConnected={hud.gamepadConnected}
                  />
                </button>
                <button
                  type="button"
                  onClick={handleDeclineBoss}
                  className="flex w-full items-center justify-center gap-2 rounded-none border-2 border-slate-600 bg-slate-800 px-3 py-2 font-mono text-xs font-bold tracking-wider text-slate-200 shadow-[2px_2px_0_#0B1020] transition hover:border-emerald-400 hover:text-emerald-300 active:scale-[0.98]"
                >
                  <span>NOT YET / EXTRACT</span>
                  <InputGlyph
                    keyboard="ESC"
                    gamepad="B"
                    gamepadConnected={hud.gamepadConnected}
                  />
                </button>
              </div>
            </div>
          </div>
        )}

        {hud.phase === 'title' &&
          (!showLaunchMenu ? (
            <SimpleTitleScreen
              factionId={hud.factionId}
              classId={hud.classId}
              skinId={resolveEquippedSkinId(
                hud.classId,
                hud.characterSkinId,
                hud.selectedSkin,
                hud.masteredSkins,
                hud.masteredClasses
              )}
              savedRunSummary={hud.savedRunSummary}
              gamepadConnected={hud.gamepadConnected}
              onEnterHub={handleEnterHub}
              onOpenLaunchMenu={handleOpenLaunchMenu}
              onOpenSettings={handleOpenSettings}
            />
          ) : (
            <TitleOverlay
              factionId={hud.factionId}
              classId={hud.classId}
              bankedShards={hud.bankedShards}
              savedRunSummary={hud.savedRunSummary}
              onStart={handleOpenWeaponCache}
              onResume={handleResumeSavedRun}
              onAbandon={handleAbandonSavedRun}
              onOpenUpgrades={handleOpenUpgrades}
              onOpenSettings={handleOpenSettings}
              onSelectClass={handleSelectClass}
              onSelectStartingPerk={handleSelectStartingPerk}
              hud={hud}
              muted={muted}
              onSelectFaction={handleSelectFaction}
              onSelectGameMode={handleSelectGameMode}
              onPickWeapon={handlePickWeapon}
              onRerollWeapons={handleRerollWeapons}
              onBuyUpgrade={handleBuyUpgrade}
              onSelectControlMode={handleSelectControlMode}
              onToggleMute={handleToggleMute}
              onResetAll={handleResetAllProgress}
              onSelectDifficultyTier={handleSelectDifficultyTier}
              onToggleLairModifier={handleToggleLairModifier}
              onToggleLoadout={handleToggleLoadout}
            />
          ))}

        {hud.phase === 'hub' && (
          <>
            <HubOverlay
              bankedShards={hud.bankedShards}
              onOpenSettings={handleOpenHubSettings}
            />
            {hud.hubFactionDialogue && !hubTerminalOpen && (
              <HubFactionDialog
                faction={hud.hubFactionDialogue}
                gamepadConnected={hud.gamepadConnected}
                onConfirm={handleConfirmHubFaction}
              />
            )}
            {hud.hubTunerDialogueStep && !hud.hubFactionDialogue && !hubTerminalOpen && (
              <HubTunerDialog
                step={hud.hubTunerDialogueStep}
                gamepadConnected={hud.gamepadConnected}
                onConfirm={handleConfirmHubTuner}
              />
            )}
            {hubLockedTab && (
              <TitleOverlay
                lockedTab={hubLockedTab}
                onClose={handleCloseHubTerminal}
                factionId={hud.factionId}
                classId={hud.classId}
                bankedShards={hud.bankedShards}
                savedRunSummary={hud.savedRunSummary}
                onStart={handleOpenWeaponCache}
                onResume={handleResumeSavedRun}
                onAbandon={handleAbandonSavedRun}
                onOpenUpgrades={handleOpenUpgrades}
                onOpenSettings={handleOpenSettings}
                onSelectClass={handleSelectClass}
                onSelectStartingPerk={handleSelectStartingPerk}
                hud={hud}
                muted={muted}
                onSelectFaction={handleSelectFaction}
                onSelectGameMode={handleSelectGameMode}
                onPickWeapon={handlePickWeapon}
                onRerollWeapons={handleRerollWeapons}
                onBuyUpgrade={handleBuyUpgrade}
                onSelectControlMode={handleSelectControlMode}
                onToggleMute={handleToggleMute}
                onResetAll={handleResetAllProgress}
                onSelectDifficultyTier={handleSelectDifficultyTier}
                onToggleLairModifier={handleToggleLairModifier}
                onToggleLoadout={handleToggleLoadout}
              />
            )}
            {hubLockersOpen && (
              <MasteryLockersOverlay
                activeClassId={hud.classId}
                selectedDetailClassId={lockersDetailClass}
                onSelectDetailClass={setLockersDetailClass}
                classMasteryAchievements={hud.classMasteryAchievements}
                masteredClasses={hud.masteredClasses}
                masteredSkins={hud.masteredSkins}
                selectedSkin={hud.selectedSkin}
                onSelectSkin={(cid, skin) => {
                  engineRef.current?.setSelectedSkin(cid, skin);
                }}
                onClose={handleCloseHubLockers}
                gamepadConnected={hud.gamepadConnected}
              />
            )}
            {hubTunerShopOpen && (
              <TunerShopOverlay
                bankedShards={hud.bankedShards}
                selectedLoadout={hud.selectedLoadout}
                onToggleLoadout={handleToggleLoadout}
                onClose={handleCloseHubTunerShop}
                gamepadConnected={hud.gamepadConnected}
              />
            )}
          </>
        )}

        {hud.phase === 'weapon_cache' && (
          <WeaponCacheScreen
            bankedShards={hud.bankedShards}
            unlockedPerkKeys={hud.unlockedPerkKeys}
            perkProgress={hud.perkProgress}
            weaponProgress={hud.weaponProgress}
            selectedFactionId={hud.factionId}
            classId={hud.classId}
            selectedStartingPerkByClass={hud.selectedStartingPerkByClass}
            onSelectStartingPerk={handleSelectStartingPerk}
            selectedLoadout={hud.selectedLoadout}
            onToggleLoadout={handleToggleLoadout}
            factionRep={hud.factionRep}
            choices={hud.weaponChoices}
            gameMode={hud.gameMode}
            onSelectFaction={handleSelectFaction}
            onSelectGameMode={handleSelectGameMode}
            onPick={handlePickWeapon}
            onReroll={handleRerollWeapons}
            onBack={handleBackToTitle}
            gamepadConnected={hud.gamepadConnected}
          />
        )}

        {hud.phase === 'upgrades' && (
          <UpgradeScreen
            hud={hud}
            onBuy={handleBuyUpgrade}
            onStartRun={handleOpenWeaponCache}
            onOpenCollection={handleOpenCollection}
            onOpenFactions={handleOpenFactions}
            onBack={handleBackToTitle}
          />
        )}

        {hud.phase === 'collection' && (
          <CollectionScreen
            unlockedPerkKeys={hud.unlockedPerkKeys}
            perkProgress={hud.perkProgress}
            onBack={handleOpenUpgrades}
            gamepadConnected={hud.gamepadConnected}
          />
        )}

        {hud.phase === 'factions' && (
          <FactionsScreen
            selectedFactionId={hud.factionId}
            factionRep={hud.factionRep}
            onSelectFaction={handleSelectFaction}
            onBack={handleOpenUpgrades}
          />
        )}

        {hud.phase === 'settings' && (
          <SettingsScreen
            hud={hud}
            controlMode={hud.controlMode}
            onSelectControlMode={handleSelectControlMode}
            muted={muted}
            onToggleMute={handleToggleMute}
            onResetAll={handleResetAllProgress}
            onBack={handleBackToTitle}
          />
        )}

        {hud.phase === 'paused' && (
          <PauseOverlay
            hud={hud}
            onResume={handlePause}
            onRestart={handleOpenWeaponCache}
            onQuitToMenu={handleQuitToMenu}
          />
        )}

        {anomalyPromptOpen && hud.pendingCorruptedAnomaly && (
          <CorruptedAnomalyModal
            anomaly={hud.pendingCorruptedAnomaly.anomaly}
            shardsReward={hud.pendingCorruptedAnomaly.shardsReward}
            onAccept={handleAcceptAnomaly}
            onSalvage={handleSalvageAnomaly}
            gamepadConnected={hud.gamepadConnected}
          />
        )}

        {hud.phase === 'loot' && (
          <LootScreen
            roomCleared={lootRoom}
            isBossReward={lootIsBoss}
            isWindfallBonus={lootIsWindfall}
            sectorLootSource={hud.sectorLootSource ?? null}
            rerollsLeft={hud.lootRerollsLeft}
            choices={lootChoices}
            ownedPerkIds={hud.perks.map((p) => p.baseId)}
            shards={hud.shards}
            classId={hud.classId}
            bailoutAvailable={hud.bailoutAvailable}
            gamepadConnected={hud.gamepadConnected}
            tutorialUnsecuredNote={Boolean(hud.isTutorialRun)}
            onSelect={handleSelectLoot}
            onReroll={handleRerollLoot}
            onSalvage={handleSalvageLoot}
            onEmergencyExtract={handleEmergencyExtract}
          />
        )}

        {hud.phase === 'sector_choice' && (
          <SectorChoiceScreen hud={hud} onSelectSector={handleSelectSector} />
        )}

        {hud.phase === 'extraction' && (
          <ExtractionOverlay
            hud={hud}
            onExtract={handleExtract}
            onPushDeeper={handlePushDeeper}
          />
        )}

        {hud.phase === 'extracted' &&
          (isExtractReturnOpen ? (
            <TetherReturnSequence
              kind="extract"
              shardsAmount={hud.extractedShards}
              unsecuredCount={hud.newlyUnlockedPerks.length}
              classId={hud.classId}
              skinId={resolveEquippedSkinId(
                hud.classId,
                hud.characterSkinId,
                hud.selectedSkin,
                hud.masteredSkins,
                hud.masteredClasses
              )}
              onComplete={handleDismissExtractReturn}
            />
          ) : isExtractQuoteOpen ? (
            <ExtractionQuoteScreen
              factionId={hud.lastFactionResult?.factionId ?? hud.factionId}
              kind="extract"
              onComplete={handleDismissExtractQuote}
            />
          ) : (
            <VictoryOverlay
              hud={hud}
              onReturnToHub={handleEnterHub}
              onRestart={handleOpenWeaponCache}
            />
          ))}

        {hud.phase === 'gameover' &&
          (isDesyncReturnOpen ? (
            <TetherReturnSequence
              kind="desync"
              shardsAmount={hud.lostShards}
              unsecuredCount={hud.lostPerks.length}
              classId={hud.classId}
              skinId={resolveEquippedSkinId(
                hud.classId,
                hud.characterSkinId,
                hud.selectedSkin,
                hud.masteredSkins,
                hud.masteredClasses
              )}
              onComplete={handleDismissDesyncReturn}
            />
          ) : isDesyncQuoteOpen ? (
            <ExtractionQuoteScreen
              factionId={hud.lastFactionResult?.factionId ?? hud.factionId}
              kind="desync"
              onComplete={handleDismissDesyncQuote}
            />
          ) : (
            <GameOverOverlay
              hud={hud}
              onReturnToHub={handleEnterHub}
              onRestart={handleOpenWeaponCache}
            />
          ))}
      </div>

      {(hud.tutorialHubTransitionAlpha ?? 0) > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-auto fixed inset-0 z-50 bg-[#05080f]"
          style={{ opacity: hud.tutorialHubTransitionAlpha }}
        />
      )}

      {import.meta.env.DEV && devSandboxOpen && engineRef.current && (
        <DevSandboxPanel
          engine={engineRef.current}
          hud={hud}
          onClose={() => setDevSandboxOpen(false)}
        />
      )}
    </main>
  );
}
