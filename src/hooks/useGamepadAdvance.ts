import { useEffect, useRef, useState } from 'react';

interface UseGamepadAdvanceOptions {
  /** Also treat B (buttons[1]) as an advance/skip trigger (e.g. TetherReturnSequence). */
  allowB?: boolean;
}

function isButtonPressed(button: GamepadButton | undefined): boolean {
  if (!button) return false;
  return Boolean(button.pressed || button.value > 0.5);
}

function readConnectedGamepads(): Gamepad[] {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return [];
  }
  const list = navigator.getGamepads();
  const connected: Gamepad[] = [];
  for (let i = 0; i < list.length; i++) {
    const gp = list[i];
    if (gp && gp.connected) connected.push(gp);
  }
  return connected;
}

function isAnyGamepadButtonPressed(gamepads: Gamepad[], idx: number): boolean {
  for (let i = 0; i < gamepads.length; i++) {
    if (isButtonPressed(gamepads[i].buttons[idx])) return true;
  }
  return false;
}

function hasAnyButtonActivity(gamepads: Gamepad[]): boolean {
  for (let i = 0; i < gamepads.length; i++) {
    const buttons = gamepads[i].buttons;
    for (let b = 0; b < buttons.length; b++) {
      if (isButtonPressed(buttons[b])) return true;
    }
  }
  return false;
}

/**
 * Edge-triggered gamepad advance/skip hook for cutscene and quote overlays.
 * Polls navigator.getGamepads() on requestAnimationFrame for A (0), Start (9),
 * and optionally B (1). Buttons already held on mount/enable must be released
 * once before they can fire.
 */
export function useGamepadAdvance(
  onAdvance: () => void,
  enabled: boolean,
  options?: UseGamepadAdvanceOptions
): { gamepadActive: boolean } {
  const allowB = Boolean(options?.allowB);
  const onAdvanceRef = useRef(onAdvance);
  onAdvanceRef.current = onAdvance;

  const [gamepadActive, setGamepadActive] = useState<boolean>(
    () => readConnectedGamepads().length > 0
  );

  // Track active input device (gamepadconnected/disconnected + last input used)
  useEffect(() => {
    const onConnect = () => setGamepadActive(true);
    const onDisconnect = () => setGamepadActive(readConnectedGamepads().length > 0);
    const onPointerOrKey = () => setGamepadActive(false);

    window.addEventListener('gamepadconnected', onConnect);
    window.addEventListener('gamepaddisconnected', onDisconnect);
    window.addEventListener('keydown', onPointerOrKey);
    window.addEventListener('pointerdown', onPointerOrKey);
    return () => {
      window.removeEventListener('gamepadconnected', onConnect);
      window.removeEventListener('gamepaddisconnected', onDisconnect);
      window.removeEventListener('keydown', onPointerOrKey);
      window.removeEventListener('pointerdown', onPointerOrKey);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const watchIndices = allowB ? [0, 9, 1] : [0, 9];
    const initialPads = readConnectedGamepads();
    // Require any button already held on mount/enable to be released once before firing.
    const needsRelease = new Map<number, boolean>();
    const prevPressed = new Map<number, boolean>();
    for (const idx of watchIndices) {
      const held = isAnyGamepadButtonPressed(initialPads, idx);
      needsRelease.set(idx, held);
      prevPressed.set(idx, held);
    }

    let rafId = 0;

    const poll = () => {
      const gamepads = readConnectedGamepads();
      if (gamepads.length > 0) {
        if (hasAnyButtonActivity(gamepads)) {
          setGamepadActive((prev) => (prev ? prev : true));
        }

        let triggered = false;
        for (const idx of watchIndices) {
          const pressed = isAnyGamepadButtonPressed(gamepads, idx);
          if (needsRelease.get(idx)) {
            if (!pressed) {
              needsRelease.set(idx, false);
            }
          } else if (pressed && !prevPressed.get(idx)) {
            triggered = true;
          }
          prevPressed.set(idx, pressed);
        }

        if (triggered) {
          onAdvanceRef.current();
        }
      }

      rafId = requestAnimationFrame(poll);
    };

    rafId = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(rafId);
  }, [enabled, allowB]);

  return { gamepadActive };
}
