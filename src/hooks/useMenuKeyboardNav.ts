import { RefObject, useEffect, useRef } from 'react';
import {
  canScrollInDirection,
  clearGamepadFocusMarkers,
  getActiveNavScope,
  isElementVisible,
  MENU_SCROLL_STEP_PX,
  NavDirection,
  pickDirectionalCandidate,
  queryFocusableItems,
} from './useGamepadMenuNav';

export interface UseMenuKeyboardNavOptions {
  /** Whether a menu/modal/overlay is currently open and should handle keyboard shortcuts. */
  enabled: boolean;
  /** Container holding the active menu/overlay interactive controls (same root as useGamepadMenuNav). */
  containerRef: RefObject<HTMLElement | null>;
  /** Existing menu cancel/back handler (handleMenuCancel). */
  onCancel?: () => void;
}

function isTextEntryTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (target as HTMLInputElement).type?.toLowerCase() ?? 'text';
    return type !== 'range' && type !== 'button' && type !== 'checkbox' && type !== 'radio';
  }
  return false;
}

function isRangeInput(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement && (target.type?.toLowerCase() ?? '') === 'range'
  );
}

function findShortcutTarget(scope: HTMLElement, key: string): HTMLElement | null {
  const nodes = scope.querySelectorAll<HTMLElement>(`[data-shortcut-key="${key}"]`);
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    if ((el as HTMLButtonElement).disabled) continue;
    if (el.getAttribute('aria-disabled') === 'true') continue;
    if (!isElementVisible(el)) continue;
    return el;
  }
  return null;
}

function findTabGroup(scope: HTMLElement): HTMLElement[] {
  const pickVisibleEnabled = (selector: string): HTMLElement[] => {
    const nodes = scope.querySelectorAll<HTMLElement>(selector);
    const out: HTMLElement[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if ((el as HTMLButtonElement).disabled) continue;
      if (el.getAttribute('aria-disabled') === 'true') continue;
      if (isElementVisible(el)) out.push(el);
    }
    return out;
  };

  // Prefer main Hub/Launch terminal tabs when present so Q/E matches the visible header keycaps.
  const terminalTabs = pickVisibleEnabled('[data-terminal-tab="true"]');
  if (terminalTabs.length > 1) return terminalTabs;

  const roleTabs = pickVisibleEnabled('[role="tab"]');
  if (roleTabs.length > 1) return roleTabs;

  return [];
}

/**
 * Keyboard menu shortcuts layered on top of native Tab focus and useGamepadMenuNav.
 *
 * Uses capture phase so handled menu keys call preventDefault() before engine.onKeyDown
 * sees them, guaranteeing zero double-fire with gameplay actions or pause toggling.
 */
export function useMenuKeyboardNav({
  enabled,
  containerRef,
  onCancel,
}: UseMenuKeyboardNavOptions): void {
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTextEntryTarget(e.target)) return;

      const root = containerRef.current;
      const scope = getActiveNavScope(root);
      if (!scope) return;

      // Yield entirely when an active modal owns its own keyboard handler (e.g. CorruptedAnomalyModal).
      if (scope.hasAttribute('data-kbd-owner')) return;

      const key = e.key;
      const lower = key.toLowerCase();
      const isModalScoped = Boolean(root && scope !== root);

      // Esc: dismiss active modal cancel button first, else run handleMenuCancel.
      if (key === 'Escape') {
        if (e.repeat) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        if (isModalScoped) {
          const modalCancel = scope.querySelector<HTMLElement>(
            '[data-modal-cancel="true"]:not(:disabled)'
          );
          if (modalCancel && isElementVisible(modalCancel)) {
            modalCancel.click();
            return;
          }
        }
        onCancelRef.current?.();
        return;
      }

      // Arrow navigation using the exact same spatial/directional order as gamepad nav.
      const dirMap: Record<string, NavDirection | undefined> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      };
      const dir = dirMap[key];
      if (dir) {
        // Preserve native Left/Right adjustment on sliders (e.g. volume/audio range inputs).
        if (isRangeInput(document.activeElement) && (dir === 'left' || dir === 'right')) {
          return;
        }
        const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        if (
          (dir === 'up' || dir === 'down') &&
          active &&
          active.hasAttribute('data-gamepad-scroll') &&
          canScrollInDirection(active, dir)
        ) {
          e.preventDefault();
          active.scrollTop += dir === 'down' ? MENU_SCROLL_STEP_PX : -MENU_SCROLL_STEP_PX;
          return;
        }
        const items = queryFocusableItems(root);
        if (items.length === 0) return;
        const current = active && items.includes(active) ? active : null;
        const next = pickDirectionalCandidate(items, current, dir);
        if (!next) return;
        e.preventDefault();
        clearGamepadFocusMarkers();
        try {
          next.focus({ preventScroll: true });
        } catch {
          // Ignore focus errors
        }
        if (!next.hasAttribute('data-gamepad-scroll')) {
          try {
            next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          } catch {
            // Ignore scroll errors
          }
        }
        return;
      }

      // Enter: activate the focused control, or the preferred/first button if none is focused.
      if (key === 'Enter') {
        if (e.repeat) {
          e.preventDefault();
          return;
        }
        const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        if (isRangeInput(active)) return;
        if (active && active.hasAttribute('data-gamepad-scroll')) {
          e.preventDefault();
          return;
        }
        const items = queryFocusableItems(root);
        if (active && items.includes(active)) {
          e.preventDefault();
          active.click();
          return;
        }
        if (items.length > 0) {
          const preferred =
            items.find((el) => el.getAttribute('data-gamepad-initial') === 'true') ??
            items.find((el) => !el.hasAttribute('data-gamepad-scroll')) ??
            items[0];
          e.preventDefault();
          try {
            preferred.focus({ preventScroll: true });
          } catch {
            // Ignore focus errors
          }
          if (!preferred.hasAttribute('data-gamepad-scroll')) {
            preferred.click();
          }
        }
        return;
      }

      // Numeric card shortcuts: 1-4 select cards in displayed order (never destructive actions).
      if (key === '1' || key === '2' || key === '3' || key === '4') {
        const target = findShortcutTarget(scope, key);
        if (!target) return;
        if (e.repeat) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        try {
          target.focus({ preventScroll: true });
        } catch {
          // Ignore focus errors
        }
        target.click();
        return;
      }

      // Loot reroll (R) and salvage (S), active only when the corresponding button exists and is enabled.
      if (lower === 'r' || lower === 's') {
        const target = findShortcutTarget(scope, lower);
        if (!target) return;
        if (e.repeat) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        try {
          target.focus({ preventScroll: true });
        } catch {
          // Ignore focus errors
        }
        target.click();
        return;
      }

      // Tab switching: Q / [ (previous) and E / ] (next).
      if (lower === 'q' || lower === 'e' || key === '[' || key === ']') {
        const tabs = findTabGroup(scope);
        if (tabs.length <= 1) return;
        if (e.repeat) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        const step = lower === 'e' || key === ']' ? 1 : -1;
        const selectedIdx = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
        const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const focusedIdx = active ? tabs.indexOf(active) : -1;
        const baseIdx = selectedIdx >= 0 ? selectedIdx : focusedIdx >= 0 ? focusedIdx : 0;
        const nextTab = tabs[(baseIdx + step + tabs.length) % tabs.length];
        clearGamepadFocusMarkers();
        try {
          nextTab.focus({ preventScroll: true });
        } catch {
          // Ignore focus errors
        }
        nextTab.click();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [enabled, containerRef]);
}
