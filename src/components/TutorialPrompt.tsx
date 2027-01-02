import { useEffect } from 'react';
import type {
  HubFactionTourDialogue,
  HubTunerDialogueStep,
  TutorialPromptStep,
} from '../game/types';
import { InputGlyph, type GamepadButtonId } from './InputGlyph';

const TUNER_PORTRAIT_SRC = '/assets/aistudio/tuner_idle_front_1225f297.png';

export const TUNER_PERK_LINE =
  "That there is a perk. You'll need these to gain power and adventure deeper into the Biosphere.";

const TUNER_LINES: Partial<Record<TutorialPromptStep, string>> = {
  r1_intro:
    "Looks like your Tether's live. Welcome to the Outer Rings. Since this is your first run, I'm going to give you a rundown of the basics you'll need to survive down here.",
  r1_move: "[Move] to walk. Don't trip on your own cables.",
  r1_auto: "Weapon's on auto. Just stay in range and keep breathing.",
  r1_dash: '[Dash] slips you out of trouble. Use it when the baddies get close.',
  r1_ability:
    '[Ability] drops your kit. Has a lot of uses. Your totem there zaps the enemies inside it and more!',
  r1_super:
    'When your capacitor is full use your [Super]. It sends out a powerful electrical storm down onto your enemies!',
  r2_crate: "Crate's sitting right there. Stand in the ring to crack it.",
  r3_terminal:
    'That there is a Terminal. Stay within range to hack it. Expect some resistance when you collect the data.',
  door_open: "Door's open. Head on through.",
  r4_entry:
    "Looks like you made it to the end. Good work down there. Hop in the datastream and I'll pull your tether up!",
  r4_purge:
    "Heads up! That's the Purge making its way to you. AURA's off her leash and sweeping the floor; stay in the ring until I pull you out.",
};

type TokenKind = 'Move' | 'Dash' | 'Ability' | 'Super';

const TOKEN_MAP: Record<
  TokenKind,
  { keyboard: string; gamepad?: GamepadButtonId; gamepadStickLabel?: string }
> = {
  Move: { keyboard: 'WASD', gamepadStickLabel: 'L-STICK' },
  Dash: { keyboard: 'SPC', gamepad: 'A' },
  Ability: { keyboard: 'E', gamepad: 'B' },
  Super: { keyboard: 'Q', gamepad: 'Y' },
};

function renderTunerText(text: string, gamepadConnected: boolean) {
  const parts = text.split(/(\[(?:Move|Dash|Ability|Super)\])/g);
  return parts.map((part, idx) => {
    const match = part.match(/^\[(Move|Dash|Ability|Super)\]$/);
    if (!match) {
      return <span key={idx}>{part}</span>;
    }
    const cfg = TOKEN_MAP[match[1] as TokenKind];
    if (cfg.gamepadStickLabel && gamepadConnected) {
      return (
        <span
          key={idx}
          className="mx-0.5 inline-flex items-center border border-[#3FE0E0]/80 bg-[#0B1424] px-1.5 py-0.5 align-middle text-[11px] font-extrabold leading-none text-[#ECE6D4]"
        >
          {cfg.gamepadStickLabel}
        </span>
      );
    }
    return (
      <span key={idx} className="mx-0.5 inline-flex items-center align-middle">
        <InputGlyph
          keyboard={cfg.keyboard}
          gamepad={cfg.gamepad}
          gamepadConnected={gamepadConnected}
          size="sm"
        />
      </span>
    );
  });
}

const TUNER_FIXED_TOP = 'calc(max(12px, env(safe-area-inset-top, 0px)) + 42px)';
const TUNER_FIXED_WIDTH =
  'min(540px, max(200px, calc(100vw - 408px)), calc(100vw - 24px))';

interface TunerDialogBoxProps {
  text: string;
  speakerLabel?: string;
  borderColor?: string;
  showPortrait?: boolean;
  gamepadConnected?: boolean;
  needsConfirm?: boolean;
  frozen?: boolean;
  onConfirm?: () => void;
  className?: string;
}

export function TunerDialogBox({
  text,
  speakerLabel = 'THE TUNER',
  borderColor = '#C89D54',
  showPortrait = true,
  gamepadConnected = false,
  needsConfirm = false,
  frozen = false,
  onConfirm,
  className = '',
}: TunerDialogBoxProps) {
  return (
    <div
      role={needsConfirm ? 'dialog' : undefined}
      aria-modal={needsConfirm && frozen ? 'true' : undefined}
      aria-label={speakerLabel}
      data-kbd-owner={needsConfirm ? 'true' : undefined}
      style={{ borderColor }}
      className={`w-full max-w-[540px] rounded-none border-2 bg-[#070B14]/95 p-3 font-mono text-[#ECE6D4] shadow-[0_0_0_2px_#04060C,4px_4px_0_#04060C] ${className}`}
    >
      <div className="flex items-start gap-3">
        {showPortrait && (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#4A3B24] bg-[#0D1422]">
            <img
              src={TUNER_PORTRAIT_SRC}
              alt="The Tuner"
              className="h-11 w-11 object-contain object-bottom"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span
              className="border-b pb-0.5 text-[11px] font-extrabold uppercase tracking-[0.14em]"
              style={{ borderColor, color: '#F2C97D' }}
            >
              {speakerLabel}
            </span>
          </div>
          <p className="text-[13px] font-medium leading-relaxed text-[#ECE6D4] sm:text-[13.5px]">
            {renderTunerText(text, gamepadConnected)}
          </p>
          {needsConfirm && onConfirm && (
            <div className="mt-2.5 flex justify-end">
              <button
                type="button"
                autoFocus
                data-shortcut-key="enter"
                onClick={onConfirm}
                className="inline-flex items-center gap-1.5 rounded-none border-2 border-[#3FE0E0] bg-[#0C212A] px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-[#E6FFFF] shadow-[2px_2px_0_#04060C] transition-colors hover:bg-[#143340] focus:outline-none focus:ring-2 focus:ring-[#3FE0E0]"
              >
                <span>Confirm</span>
                <InputGlyph
                  keyboard="↵"
                  gamepad="A"
                  gamepadConnected={gamepadConnected}
                  size="sm"
                />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FixedTunerBoxSlot({
  interactive,
  children,
}: {
  interactive: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      aria-live="polite"
      style={{ top: TUNER_FIXED_TOP, width: TUNER_FIXED_WIDTH }}
      className={`${interactive ? 'pointer-events-auto' : 'pointer-events-none'} fixed left-1/2 z-30 -translate-x-1/2`}
    >
      {children}
    </div>
  );
}

interface TutorialPromptProps {
  step: TutorialPromptStep;
  needsConfirm?: boolean;
  frozen?: boolean;
  gamepadConnected?: boolean;
  onConfirm?: () => void;
}

export function TutorialPrompt({
  step,
  needsConfirm = false,
  frozen = false,
  gamepadConnected = false,
  onConfirm,
}: TutorialPromptProps) {
  const text = TUNER_LINES[step];

  useEffect(() => {
    if (!needsConfirm || !onConfirm) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) {
          onConfirm();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [needsConfirm, onConfirm]);

  if (!text) return null;

  return (
    <FixedTunerBoxSlot interactive={needsConfirm}>
      <TunerDialogBox
        text={text}
        gamepadConnected={gamepadConnected}
        needsConfirm={needsConfirm}
        frozen={frozen}
        onConfirm={onConfirm}
        className="max-w-none"
      />
    </FixedTunerBoxSlot>
  );
}

const HUB_TUNER_LINES: Record<HubTunerDialogueStep, string> = {
  greeting: 'Glad you made it. Come give me a visit when you get a second.',
  line_1:
    "See why I don't keep a spare couch down there? The AURA is an AI that used to keep our planet going. However, long ago she didn't just crash—she went rampant and turned every sector into a meat grinder.",
  line_2:
    "Weirdest part is the Blind-Spot. Alarms scream everywhere else, but aren't heard here. Either our shielding's good, or AURA's letting us be.",
  line_3:
    "Everyone here is trying to live long enough to figure out what's happening with AURA. That's where you come in. You're the expendable part. Drop in, grab what's useful, pull out before the Purge scrubs you out of existence.",
  line_4:
    "Three crews share the rafters, and none of 'em agree on a fix. Go see what they want. I don't have a dog in this fight.",
  core_terminal_wake:
    "Ah, looks like the terminal woke up. Go give it a poke and see what's up.",
  core_line_1:
    "No idea where it keeps pulling those from. Take it with you. Exfil with it and it'll become more powerful.",
  core_line_2:
    "Now that you've gotten the idea, check out the Lockers, Perks, and Upgrades. They only keep what you extract with. You'll be able to use it on your next run. If you fail to extract, you lose whatever you picked up out there.",
  core_line_3:
    "The Portal is ready when you are. If you're in need of supplies, swing by and see me anytime.",
};

interface HubTunerDialogProps {
  step: HubTunerDialogueStep;
  gamepadConnected?: boolean;
  onConfirm?: () => void;
}

export function HubTunerDialog({
  step,
  gamepadConnected = false,
  onConfirm,
}: HubTunerDialogProps) {
  const needsConfirm = step !== 'greeting' && step !== 'core_terminal_wake';
  const text = HUB_TUNER_LINES[step];

  useEffect(() => {
    if (!needsConfirm || !onConfirm) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) {
          onConfirm();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [needsConfirm, onConfirm]);

  return (
    <FixedTunerBoxSlot interactive={needsConfirm}>
      <TunerDialogBox
        text={text}
        gamepadConnected={gamepadConnected}
        needsConfirm={needsConfirm}
        frozen={needsConfirm}
        onConfirm={onConfirm}
        className="max-w-none"
      />
    </FixedTunerBoxSlot>
  );
}

const HUB_FACTION_LINES: Record<
  HubFactionTourDialogue,
  { label: string; color: string; text: string }
> = {
  menders: {
    label: 'MENDERS',
    color: '#3FE0E0',
    text: "The AURA's a wounded system, we stabilize it. Keep everyone alive, defeat the bosses, and bring home shards so we can heal Her.",
  },
  harvest: {
    label: 'HARVEST',
    color: '#F59E0B',
    text: "Mercy doesn't reboot a reactor, hard work does. Strip the sectors, jam the locks, and haul out every core shard before the Purge collects.",
  },
  chorus: {
    label: 'CHORUS-BOUND',
    color: '#C084FC',
    text: 'We are the Chorus-Bound. The choir listening to the static, so we may evolve alongside the machine-god as it is reborn.',
  },
};

interface HubFactionDialogProps {
  faction: HubFactionTourDialogue;
  gamepadConnected?: boolean;
  onConfirm?: () => void;
}

export function HubFactionDialog({
  faction,
  gamepadConnected = false,
  onConfirm,
}: HubFactionDialogProps) {
  const entry = HUB_FACTION_LINES[faction];

  useEffect(() => {
    if (!onConfirm) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) {
          onConfirm();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onConfirm]);

  return (
    <FixedTunerBoxSlot interactive>
      <TunerDialogBox
        speakerLabel={entry.label}
        borderColor={entry.color}
        showPortrait={false}
        text={entry.text}
        gamepadConnected={gamepadConnected}
        needsConfirm
        frozen
        onConfirm={onConfirm}
        className="max-w-none"
      />
    </FixedTunerBoxSlot>
  );
}
