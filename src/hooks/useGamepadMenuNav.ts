import { RefObject, useEffect, useRef } from 'react';

export type NavDirection = 'up' | 'down' | 'left' | 'right';

export interface UseGamepadMenuNavOptions {
  /** Whether a menu/modal/overlay is currently open and should receive controller navigation. */
  enabled: boolean;
  /** Container holding the active menu/overlay interactive controls. */
  containerRef: RefObject<HTMLElement | null>;
  /** Key identifying the active screen/modal state so focus resets to the first item on transitions. */
  resetKey: string;
  /** Optional handler invoked when B / Circle (button 1) is pressed. */
  onCancel?: () => void;
}

export const FOCUSABLE_SELECTOR = [
  'button:not(:disabled):not([tabindex="-1"]):not([data-gamepad-ignore="true"])',
  '[role="button"]:not([aria-disabled="true"]):not([tabindex="-1"]):not([data-gamepad-ignore="true"])',
  '[role="tab"]:not(:disabled):not([data-gamepad-ignore="true"])',
  '[role="radio"]:not(:disabled):not([data-gamepad-ignore="true"])',
  '[data-gamepad-scroll="true"]:not([data-gamepad-ignore="true"])',
  '[data-gamepad-clickable="true"]',
].join(', ');

const STICK_DEADZONE = 0.45;
const RIGHT_STICK_DEADZONE = 0.25;
const RIGHT_STICK_SCROLL_SPEED_PX = 620;
export const MENU_SCROLL_STEP_PX = 180;
const INITIAL_REPEAT_DELAY_MS = 280;
const REPEAT_INTERVAL_MS = 135;

function getConnectedGamepad(): Gamepad | null {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
  const gamepads = navigator.getGamepads();
  for (let i = 0; i < gamepads.length; i++) {
    const gp = gamepads[i];
    if (gp && gp.connected) return gp;
  }
  return null;
}

export function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function getActiveNavScope(container: HTMLElement | null): HTMLElement | null {
  if (!container) return null;
  const dialogs = container.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]');
  for (let i = dialogs.length - 1; i >= 0; i--) {
    if (isElementVisible(dialogs[i])) {
      return dialogs[i];
    }
  }
  return container;
}

export function queryFocusableItems(container: HTMLElement | null): HTMLElement[] {
  const scope = getActiveNavScope(container);
  if (!scope) return [];
  const raw = scope.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
  const items: HTMLElement[] = [];
  for (let i = 0; i < raw.length; i++) {
    const el = raw[i];
    if (!isElementVisible(el)) continue;
    if (el.hasAttribute('data-gamepad-scroll') && !isScrollableY(el)) continue;
    items.push(el);
  }
  return items;
}

export function clearGamepadFocusMarkers(): void {
  const marked = document.querySelectorAll<HTMLElement>('[data-gamepad-focused="true"]');
  for (let i = 0; i < marked.length; i++) {
    marked[i].removeAttribute('data-gamepad-focused');
  }
}

export function isScrollableY(el: HTMLElement): boolean {
  if (!isElementVisible(el)) return false;
  if (el.scrollHeight <= el.clientHeight + 2) return false;
  const style = window.getComputedStyle(el);
  return style.overflowY === 'auto' || style.overflowY === 'scroll';
}

export function canScrollInDirection(el: HTMLElement, dir: 'up' | 'down'): boolean {
  if (!isScrollableY(el)) return false;
  if (dir === 'up') return el.scrollTop > 2;
  return el.scrollTop < el.scrollHeight - el.clientHeight - 2;
}

export function findScrollableContainer(scope: HTMLElement | null): HTMLElement | null {
  if (!scope) return null;
  const explicit = scope.querySelectorAll<HTMLElement>('[data-gamepad-scroll="true"]');
  for (let i = 0; i < explicit.length; i++) {
    if (isScrollableY(explicit[i])) {
      return explicit[i];
    }
  }
  const all = scope.querySelectorAll<HTMLElement>('*');
  let best: HTMLElement | null = null;
  let bestArea = 0;
  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    if (!isScrollableY(el)) continue;
    const rect = el.getBoundingClientRect();
    const area = rect.width * rect.height;
    if (area > bestArea) {
      bestArea = area;
      best = el;
    }
  }
  return best;
}

export function pickDirectionalCandidate(
  items: HTMLElement[],
  current: HTMLElement | null,
  dir: NavDirection
): HTMLElement | null {
  if (items.length === 0) return null;
  if (!current || !items.includes(current)) {
    return items[0];
  }
  if (items.length === 1) return items[0];

  const curRect = current.getBoundingClientRect();
  const cx = curRect.left + curRect.width * 0.5;
  const cy = curRect.top + curRect.height * 0.5;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const item of items) {
    if (item === current) continue;
    const r = item.getBoundingClientRect();
    const ix = r.left + r.width * 0.5;
    const iy = r.top + r.height * 0.5;
    const dx = ix - cx;
    const dy = iy - cy;

    let primary = 0;
    let secondary = 0;

    if (dir === 'up') {
      if (dy >= -4) continue;
      primary = -dy;
      secondary = Math.abs(dx);
    } else if (dir === 'down') {
      if (dy <= 4) continue;
      primary = dy;
      secondary = Math.abs(dx);
    } else if (dir === 'left') {
      if (dx >= -4) continue;
      primary = -dx;
      secondary = Math.abs(dy);
    } else {
      if (dx <= 4) continue;
      primary = dx;
      secondary = Math.abs(dy);
    }

    // Weight perpendicular drift more heavily so rows/columns align crisply
    const score = primary + secondary * 2.25;
    if (score < bestScore) {
      bestScore = score;
      best = item;
    }
  }

  if (best) return best;

  // Clean wrap-around or linear fallback when reaching an edge
  const currentIdx = items.indexOf(current);
  if (dir === 'down' || dir === 'right') {
    return items[(currentIdx + 1) % items.length];
  }
  return items[(currentIdx - 1 + items.length) % items.length];
}

function readDirection(gp: Gamepad): NavDirection | null {
  const buttons = gp.buttons;
  const upBtn = Boolean(buttons[12]?.pressed);
  const downBtn = Boolean(buttons[13]?.pressed);
  const leftBtn = Boolean(buttons[14]?.pressed);
  const rightBtn = Boolean(buttons[15]?.pressed);

  if (upBtn) return 'up';
  if (downBtn) return 'down';
  if (leftBtn) return 'left';
  if (rightBtn) return 'right';

  const lx = gp.axes[0] ?? 0;
  const ly = gp.axes[1] ?? 0;
  if (Math.abs(lx) < STICK_DEADZONE && Math.abs(ly) < STICK_DEADZONE) {
    return null;
  }

  if (Math.abs(ly) >= Math.abs(lx)) {
    return ly < 0 ? 'up' : 'down';
  }
  return lx < 0 ? 'left' : 'right';
}

function isButtonPressed(button: GamepadButton | undefined): boolean {
  if (!button) return false;
  return Boolean(button.pressed || button.value > 0.5);
}

export function useGamepadMenuNav({
  enabled,
  containerRef,
  resetKey,
  onCancel,
}: UseGamepadMenuNavOptions): void {
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  const focusedElRef = useRef<HTMLElement | null>(null);
  const needsResetFocusRef = useRef(true);
  const prevButtonsRef = useRef<boolean[]>([]);
  const lastDirRef = useRef<NavDirection | null>(null);
  const nextRepeatAtRef = useRef<number>(0);
  const showHighlightRef = useRef(false);

  // Trigger auto-focus of first item whenever menu opens or active screen changes
  useEffect(() => {
    if (enabled) {
      needsResetFocusRef.current = true;
      lastDirRef.current = null;
      nextRepeatAtRef.current = 0;
      const gp = getConnectedGamepad();
      if (gp) {
        // Sync current button state on open so holding/pressing A to enter doesn't double-fire
        prevButtonsRef.current = gp.buttons.map((b) => isButtonPressed(b));
        showHighlightRef.current = true;
      }
    } else {
      focusedElRef.current = null;
      clearGamepadFocusMarkers();
    }
  }, [enabled, resetKey]);

  // Hide controller highlight ring when user switches back to mouse pointer
  useEffect(() => {
    if (!enabled) return;
    const hideFocusHighlight = () => {
      if (!showHighlightRef.current) return;
      showHighlightRef.current = false;
      clearGamepadFocusMarkers();
    };
    window.addEventListener('pointermove', hideFocusHighlight, { passive: true });
    window.addEventListener('mousedown', hideFocusHighlight, { passive: true });
    return () => {
      window.removeEventListener('pointermove', hideFocusHighlight);
      window.removeEventListener('mousedown', hideFocusHighlight);
    };
  }, [enabled]);

  // Main requestAnimationFrame polling loop while a menu/overlay is active
  useEffect(() => {
    if (!enabled) {
      clearGamepadFocusMarkers();
      return;
    }

    let rafId = 0;
    let lastFrameAt = 0;

    const applyFocus = (el: HTMLElement | null, scrollIntoView: boolean) => {
      clearGamepadFocusMarkers();
      focusedElRef.current = el;
      if (!el) return;
      if (showHighlightRef.current) {
        el.setAttribute('data-gamepad-focused', 'true');
      }
      try {
        el.focus({ preventScroll: true });
      } catch {
        // Ignore focus errors on non-focusable custom elements
      }
      if (scrollIntoView) {
        try {
          el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        } catch {
          // Ignore scroll errors
        }
      }
    };

    const tick = (now: number) => {
      const scope = getActiveNavScope(containerRef.current);
      const isModalScoped = Boolean(scope && scope !== containerRef.current);
      const items = queryFocusableItems(containerRef.current);
      const gp = getConnectedGamepad();

      // Auto-focus preferred/first available interactive element on modal/overlay open or DOM replacement
      const currentValid = Boolean(
        focusedElRef.current && items.includes(focusedElRef.current)
      );
      if (needsResetFocusRef.current || !currentValid) {
        if (items.length > 0) {
          needsResetFocusRef.current = false;
          if (gp) {
            showHighlightRef.current = true;
          }
          const preferred = isModalScoped
            ? items.find((el) => el.getAttribute('data-gamepad-initial') === 'true') ?? items[0]
            : items[0];
          applyFocus(preferred, false);
        } else {
          focusedElRef.current = null;
        }
      }

      const dt = lastFrameAt > 0 ? Math.min(0.05, Math.max(0, (now - lastFrameAt) / 1000)) : 0;
      lastFrameAt = now;

      if (gp) {
        const curr = gp.buttons.map((b) => isButtonPressed(b));
        const prev = prevButtonsRef.current;
        const justPressed = (idx: number) => Boolean(curr[idx] && !prev[idx]);

        // Right Stick vertical (axes[3]): smooth scroll for the active scrollable panel
        const ry = gp.axes[3] ?? 0;
        if (Math.abs(ry) > RIGHT_STICK_DEADZONE && dt > 0) {
          const scrollTarget = findScrollableContainer(scope);
          if (scrollTarget) {
            const norm =
              (Math.abs(ry) - RIGHT_STICK_DEADZONE) / (1 - RIGHT_STICK_DEADZONE);
            const delta = Math.sign(ry) * norm * RIGHT_STICK_SCROLL_SPEED_PX * dt;
            scrollTarget.scrollTop += delta;
          }
        }

        // Directional navigation with initial delay + smooth repeat rate
        const dir = readDirection(gp);
        if (dir) {
          showHighlightRef.current = true;
          const isNewDir = dir !== lastDirRef.current;
          if (isNewDir || now >= nextRepeatAtRef.current) {
            const current = focusedElRef.current;
            const isVertical = dir === 'up' || dir === 'down';
            // If focused on a scroll region that still has room in this direction, scroll it first.
            if (
              isVertical &&
              current &&
              current.hasAttribute('data-gamepad-scroll') &&
              canScrollInDirection(current, dir)
            ) {
              current.scrollTop += dir === 'down' ? MENU_SCROLL_STEP_PX : -MENU_SCROLL_STEP_PX;
            } else {
              const nextEl = pickDirectionalCandidate(items, current, dir);
              if (nextEl) {
                applyFocus(nextEl, !nextEl.hasAttribute('data-gamepad-scroll'));
              } else if (isVertical) {
                const scrollTarget = findScrollableContainer(scope);
                if (scrollTarget && canScrollInDirection(scrollTarget, dir)) {
                  scrollTarget.scrollTop +=
                    dir === 'down' ? MENU_SCROLL_STEP_PX : -MENU_SCROLL_STEP_PX;
                }
              }
            }
            lastDirRef.current = dir;
            nextRepeatAtRef.current =
              now + (isNewDir ? INITIAL_REPEAT_DELAY_MS : REPEAT_INTERVAL_MS);
          }
        } else {
          lastDirRef.current = null;
          nextRepeatAtRef.current = 0;
        }

        // Triggers LT (6) / RT (7): Cycle loadout tabs (e.g. Weapon -> Perk -> Supply)
        const ltPressed = justPressed(6);
        const rtPressed = justPressed(7);
        if (ltPressed || rtPressed) {
          const loadoutTabs = Array.from(
            scope?.querySelectorAll<HTMLElement>(
              '[data-loadout-tab="true"]:not(:disabled):not([data-gamepad-ignore="true"])'
            ) ?? []
          ).filter(isElementVisible);
          if (loadoutTabs.length > 1) {
            showHighlightRef.current = true;
            const currentTabIdx = loadoutTabs.findIndex(
              (el) => el.getAttribute('aria-selected') === 'true'
            );
            const baseIdx = currentTabIdx >= 0 ? currentTabIdx : 0;
            const step = rtPressed ? 1 : -1;
            const targetTab =
              loadoutTabs[(baseIdx + step + loadoutTabs.length) % loadoutTabs.length];
            if (targetTab) {
              targetTab.click();
              applyFocus(targetTab, false);
            }
          }
        }

        // Shoulder buttons LB (4) / RB (5): Cycle factions when present, otherwise cycle menu tabs
        const lbPressed = justPressed(4);
        const rbPressed = justPressed(5);
        if (lbPressed || rbPressed) {
          const factionRadios = Array.from(
            scope?.querySelectorAll<HTMLElement>(
              '[data-faction-radio="true"]:not(:disabled):not([data-gamepad-ignore="true"])'
            ) ?? []
          ).filter(isElementVisible);
          if (factionRadios.length > 1) {
            showHighlightRef.current = true;
            const currentFactionIdx = factionRadios.findIndex(
              (el) => el.getAttribute('aria-checked') === 'true'
            );
            const baseIdx = currentFactionIdx >= 0 ? currentFactionIdx : 0;
            const step = rbPressed ? 1 : -1;
            const nextFaction =
              factionRadios[(baseIdx + step + factionRadios.length) % factionRadios.length];
            if (nextFaction) {
              nextFaction.click();
              applyFocus(nextFaction, false);
            }
          } else {
            const terminalTabs = Array.from(
              scope?.querySelectorAll<HTMLElement>(
                '[data-terminal-tab="true"]:not(:disabled):not([data-gamepad-ignore="true"])'
              ) ?? []
            ).filter(isElementVisible);
            const tabs =
              terminalTabs.length > 1
                ? terminalTabs
                : Array.from(
                    scope?.querySelectorAll<HTMLElement>(
                      '[role="tab"]:not(:disabled):not([data-gamepad-ignore="true"])'
                    ) ?? []
                  ).filter(isElementVisible);
            if (tabs.length > 1) {
              showHighlightRef.current = true;
              const currentTabIdx = tabs.findIndex(
                (t) => t.getAttribute('aria-selected') === 'true'
              );
              const baseIdx = currentTabIdx >= 0 ? currentTabIdx : 0;
              const step = rbPressed ? 1 : -1;
              const nextTab = tabs[(baseIdx + step + tabs.length) % tabs.length];
              if (nextTab) {
                nextTab.click();
                applyFocus(nextTab, false);
              }
            }
          }
        }

        // A / Cross (button 0): Activate/click currently focused button or card
        if (justPressed(0)) {
          showHighlightRef.current = true;
          const target =
            focusedElRef.current && items.includes(focusedElRef.current)
              ? focusedElRef.current
              : items[0] ?? null;
          if (target && !target.hasAttribute('data-gamepad-scroll')) {
            applyFocus(target, false);
            target.click();
          }
        }

        // B / Circle (button 1): Dismiss active modal first, else Back / Cancel / Close
        if (justPressed(1)) {
          const modalCancelBtn = isModalScoped
            ? scope?.querySelector<HTMLElement>('[data-modal-cancel="true"]:not(:disabled)') ?? null
            : null;
          if (modalCancelBtn) {
            modalCancelBtn.click();
          } else {
            onCancelRef.current?.();
          }
        }

        prevButtonsRef.current = curr;
      } else {
        lastDirRef.current = null;
        nextRepeatAtRef.current = 0;
        prevButtonsRef.current = [];
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      clearGamepadFocusMarkers();
    };
  }, [enabled, containerRef, resetKey]);
}
