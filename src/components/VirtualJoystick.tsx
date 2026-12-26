import { useCallback, useEffect, useRef, useState } from 'react';

export interface JoystickVector {
  x: number;
  y: number;
}

interface VirtualJoystickProps {
  /** Whether the joystick accepts input (e.g. playing and no modal/boss prompt). */
  active: boolean;
  /** Emits a normalized movement vector in [-1..1] with magnitude clamped to [0..1]. */
  onChange: (vec: JoystickVector) => void;
  /** Optional override for outer base radius in CSS pixels (default 52px). */
  maxRadius?: number;
  /** Radial deadzone ratio in [0..0.5] (default 0.1 = 10%). */
  deadzone?: number;
}

interface StickVisual {
  visible: boolean;
  baseX: number;
  baseY: number;
  knobX: number;
  knobY: number;
  magnitude: number;
}

const HIDDEN_STICK: StickVisual = {
  visible: false,
  baseX: 0,
  baseY: 0,
  knobX: 0,
  knobY: 0,
  magnitude: 0,
};

/**
 * Floating left-thumb virtual joystick overlay.
 * - Spawns centered at initial touch point inside the left half of the viewport.
 * - Clamps knob travel to `maxRadius` (~52px) and normalizes output with a `deadzone` (~10%).
 * - Multi-touch safe via tracked `pointerId`, independent of right-hand ActionDeck / Super taps.
 */
export function VirtualJoystick({
  active,
  onChange,
  maxRadius = 52,
  deadzone = 0.1,
}: VirtualJoystickProps) {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stick, setStick] = useState<StickVisual>(HIDDEN_STICK);

  const resetStick = useCallback(() => {
    pointerIdRef.current = null;
    setStick((prev) => (prev.visible ? { ...prev, visible: false, knobX: 0, knobY: 0, magnitude: 0 } : prev));
    onChange({ x: 0, y: 0 });
  }, [onChange]);

  useEffect(() => {
    if (!active) {
      resetStick();
    }
  }, [active, resetStick]);

  const computeAndEmit = useCallback(
    (clientX: number, clientY: number) => {
      const dx = clientX - originRef.current.x;
      const dy = clientY - originRef.current.y;
      const rawDist = Math.hypot(dx, dy);
      const clampedDist = Math.min(maxRadius, rawDist);
      const nx = rawDist > 0.001 ? dx / rawDist : 0;
      const ny = rawDist > 0.001 ? dy / rawDist : 0;
      const knobX = nx * clampedDist;
      const knobY = ny * clampedDist;

      const rawMag = clampedDist / Math.max(1, maxRadius);
      if (rawMag <= deadzone) {
        onChange({ x: 0, y: 0 });
        setStick((prev) => ({
          ...prev,
          knobX,
          knobY,
          magnitude: 0,
        }));
        return;
      }

      const scaledMag = Math.min(1, (rawMag - deadzone) / (1 - deadzone));
      onChange({
        x: nx * scaledMag,
        y: ny * scaledMag,
      });
      setStick((prev) => ({
        ...prev,
        knobX,
        knobY,
        magnitude: scaledMag,
      }));
    },
    [deadzone, maxRadius, onChange]
  );

  useEffect(() => {
    const handleWindowMove = (e: PointerEvent) => {
      if (pointerIdRef.current === null || e.pointerId !== pointerIdRef.current) return;
      e.preventDefault();
      computeAndEmit(e.clientX, e.clientY);
    };

    const handleWindowUp = (e: PointerEvent) => {
      if (pointerIdRef.current === null || e.pointerId !== pointerIdRef.current) return;
      resetStick();
    };

    window.addEventListener('pointermove', handleWindowMove, { passive: false });
    window.addEventListener('pointerup', handleWindowUp);
    window.addEventListener('pointercancel', handleWindowUp);
    window.addEventListener('blur', resetStick);

    return () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
      window.removeEventListener('pointercancel', handleWindowUp);
      window.removeEventListener('blur', resetStick);
    };
  }, [computeAndEmit, resetStick]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!active) return;
    if (pointerIdRef.current !== null) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const zone = zoneRef.current;
    if (!zone) return;

    const rect = zone.getBoundingClientRect();
    pointerIdRef.current = e.pointerId;
    originRef.current = { x: e.clientX, y: e.clientY };

    try {
      zone.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic pointer events
    }

    setStick({
      visible: true,
      baseX: e.clientX - rect.left,
      baseY: e.clientY - rect.top,
      knobX: 0,
      knobY: 0,
      magnitude: 0,
    });
    onChange({ x: 0, y: 0 });
  };

  const baseSize = maxRadius * 2;
  const knobSize = Math.round(maxRadius * 0.72);

  return (
    <div
      ref={zoneRef}
      onPointerDown={handlePointerDown}
      className="pointer-events-auto absolute top-0 bottom-0 left-0 z-10 w-1/2 touch-none select-none"
      aria-label="Movement joystick area"
    >
      {/* Floating retro sci-fi ring + inner thumb nub */}
      <div
        className={`pointer-events-none absolute transition-opacity duration-150 ${
          stick.visible ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          left: `${stick.baseX}px`,
          top: `${stick.baseY}px`,
          width: `${baseSize}px`,
          height: `${baseSize}px`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        {/* Outer translucent ring */}
        <div
          className="h-full w-full rounded-full border-2 bg-[#060a14]/35 shadow-[0_0_16px_rgba(34,211,238,0.18)] backdrop-blur-[1px]"
          style={{
            borderColor:
              stick.magnitude > 0.05
                ? 'var(--fx-primary, #22d3ee)'
                : 'rgba(148, 163, 184, 0.45)',
          }}
        >
          {/* Subtle cardinal ticks */}
          <span className="absolute top-1 left-1/2 h-1.5 w-[2px] -translate-x-1/2 bg-cyan-300/45" />
          <span className="absolute bottom-1 left-1/2 h-1.5 w-[2px] -translate-x-1/2 bg-cyan-300/45" />
          <span className="absolute top-1/2 left-1 h-[2px] w-1.5 -translate-y-1/2 bg-cyan-300/45" />
          <span className="absolute top-1/2 right-1 h-[2px] w-1.5 -translate-y-1/2 bg-cyan-300/45" />

          {/* Subtle center deadzone ring */}
          <span
            className="absolute top-1/2 left-1/2 rounded-full border border-white/20"
            style={{
              width: `${Math.round(baseSize * deadzone * 2)}px`,
              height: `${Math.round(baseSize * deadzone * 2)}px`,
              transform: 'translate(-50%, -50%)',
            }}
          />
        </div>

        {/* Inner thumb nub */}
        <div
          className="absolute top-1/2 left-1/2 rounded-full border-2 bg-[#0b1324]/80"
          style={{
            width: `${knobSize}px`,
            height: `${knobSize}px`,
            borderColor: 'var(--fx-tertiary, #67e8f9)',
            boxShadow:
              stick.magnitude > 0.05
                ? '0 0 12px var(--fx-primary, #22d3ee)'
                : '0 0 6px rgba(34,211,238,0.2)',
            transform: `translate(calc(-50% + ${stick.knobX}px), calc(-50% + ${stick.knobY}px))`,
          }}
        >
          <span
            className="absolute top-1/2 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ backgroundColor: 'var(--fx-primary, #22d3ee)' }}
          />
        </div>
      </div>
    </div>
  );
}
