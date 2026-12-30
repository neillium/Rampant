export type GamepadButtonId =
  | 'A'
  | 'B'
  | 'X'
  | 'Y'
  | 'LB'
  | 'RB'
  | 'LT'
  | 'RT'
  | 'START'
  | 'SELECT';

interface InputGlyphProps {
  /** Keyboard label shown when no controller is connected (e.g. '↵', 'ESC', 'Q', 'E', 'SPC', '1', 'R'). */
  keyboard: string;
  /** Gamepad button shown when a controller is connected. If omitted, nothing is rendered in gamepad mode. */
  gamepad?: GamepadButtonId;
  /** Whether a controller is currently connected. */
  gamepadConnected?: boolean;
  /** Optional extra positioning / visibility classes (e.g. 'absolute right-2.5' or 'hidden sm:inline-flex'). */
  className?: string;
  /** Size preset: 'xs' for ActionDeck corner slots, 'sm' for compact buttons/tabs, 'md' for prominent headers/CTAs. */
  size?: 'xs' | 'sm' | 'md';
  /** Invert border highlight when drawn over a bright glowing slot (e.g. Super ready). */
  inverted?: boolean;
}

function getPadClasses(btn: GamepadButtonId): { frame: string; inner: string } {
  switch (btn) {
    case 'A':
      return { frame: 'ui-pad-frame-face', inner: 'ui-pad-face ui-pad-face-a' };
    case 'B':
      return { frame: 'ui-pad-frame-face', inner: 'ui-pad-face ui-pad-face-b' };
    case 'X':
      return { frame: 'ui-pad-frame-face', inner: 'ui-pad-face ui-pad-face-x' };
    case 'Y':
      return { frame: 'ui-pad-frame-face', inner: 'ui-pad-face ui-pad-face-y' };
    case 'LB':
    case 'RB':
      return { frame: 'ui-pad-frame-bumper', inner: 'ui-pad-bumper' };
    case 'LT':
      return { frame: 'ui-pad-frame-trigger-l', inner: 'ui-pad-trigger ui-pad-trigger-l' };
    case 'RT':
      return { frame: 'ui-pad-frame-trigger-r', inner: 'ui-pad-trigger ui-pad-trigger-r' };
    case 'START':
    case 'SELECT':
      return { frame: 'ui-pad-frame-system', inner: 'ui-pad-system' };
  }
}

function getPadSizeClass(btn: GamepadButtonId, size: 'xs' | 'sm' | 'md'): string {
  const isFace = btn === 'A' || btn === 'B' || btn === 'X' || btn === 'Y';
  const isBumper = btn === 'LB' || btn === 'RB';
  const isTrigger = btn === 'LT' || btn === 'RT';

  if (isFace) {
    if (size === 'xs') return 'h-[15px] w-[15px] text-[9px]';
    if (size === 'md') return 'h-[22px] w-[22px] text-[12px]';
    return 'h-[19px] w-[19px] text-[11px]';
  }
  if (isBumper) {
    if (size === 'xs') return 'h-[14px] min-w-[22px] px-1 text-[9px]';
    if (size === 'md') return 'h-[20px] min-w-[30px] px-1.5 text-[11px]';
    return 'h-[18px] min-w-[26px] px-1 text-[10.5px]';
  }
  if (isTrigger) {
    if (size === 'xs') return 'h-[16px] min-w-[22px] px-1 text-[9px]';
    if (size === 'md') return 'h-[22px] min-w-[28px] px-1.5 text-[11px]';
    return 'h-[20px] min-w-[25px] px-1 text-[10.5px]';
  }
  if (size === 'xs') return 'h-[14px] min-w-[28px] px-1.5 text-[8.5px]';
  if (size === 'md') return 'h-[20px] min-w-[40px] px-2 text-[10.5px]';
  return 'h-[18px] min-w-[34px] px-1.5 text-[9.5px]';
}

function getKeySizeClass(size: 'xs' | 'sm' | 'md'): string {
  if (size === 'xs') return 'border px-[3px] py-[1px] text-[9px]';
  if (size === 'md') return 'px-1.5 py-0.5 text-[11.5px]';
  return 'px-1.5 py-0.5 text-[11px]';
}

/**
 * Renders either a crisp pixel-art keyboard keycap or a matching pixel-art
 * controller button silhouette depending on whether a controller is connected.
 */
export function InputGlyph({
  keyboard,
  gamepad,
  gamepadConnected = false,
  className = '',
  size = 'sm',
  inverted = false,
}: InputGlyphProps) {
  if (gamepadConnected) {
    if (!gamepad) return null;
    const { frame, inner } = getPadClasses(gamepad);
    const sizeCls = getPadSizeClass(gamepad, size);
    const label = gamepad === 'START' ? 'MENU' : gamepad === 'SELECT' ? 'VIEW' : gamepad;
    return (
      <span
        aria-hidden="true"
        className={`ui-pad-frame ${frame} ${inverted ? 'ui-pad-frame-inverted' : ''} ${className}`}
      >
        <span
          className={`inline-flex items-center justify-center font-mono font-extrabold leading-none ${inner} ${sizeCls}`}
        >
          {label}
        </span>
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`ui-keycap pointer-events-none select-none font-mono font-bold leading-none ${getKeySizeClass(size)} ${className}`}
      style={
        size === 'xs'
          ? {
              backgroundColor: inverted ? '#ECE6D4' : '#0B1020',
              color: inverted ? '#0B1020' : '#ECE6D4',
              boxShadow: '1px 1px 0 #050811',
            }
          : undefined
      }
    >
      {keyboard}
    </span>
  );
}
