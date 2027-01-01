import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FactionId, getFactionDef } from '../game/factions';
import { sound } from '../game/sound';
import { useGamepadAdvance } from '../hooks/useGamepadAdvance';

const TYPE_TARGET_MS = 3000;
const HOLD_MS = 1200;
const FADE_MS = 600;
const GLITCH_GLYPHS = ['#', '/', '0', '1', '▓', '▒', '█'] as const;

type Phase = 'typing' | 'hold' | 'fading';

interface ExtractionQuoteScreenProps {
  factionId: FactionId;
  kind?: 'extract' | 'desync';
  onComplete: () => void;
}

interface ActiveGlitch {
  index: number;
  glyph: string;
  framesLeft: number;
}

function detectReducedMotion(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

/** Build per-character reveal timestamps with slight irregular pacing summing to ~3.0s. */
function buildRevealSchedule(length: number, totalMs: number): number[] {
  if (length <= 0) return [];
  const weights: number[] = [];
  let sum = 0;
  for (let i = 0; i < length; i++) {
    const w = 0.55 + Math.random() * 0.95;
    weights.push(w);
    sum += w;
  }
  const times: number[] = [];
  let acc = 0;
  for (let i = 0; i < length; i++) {
    acc += (weights[i] / sum) * totalMs;
    times.push(acc);
  }
  return times;
}

export function ExtractionQuoteScreen({
  factionId,
  kind = 'extract',
  onComplete,
}: ExtractionQuoteScreenProps) {
  const def = getFactionDef(factionId);
  const code = kind === 'extract' ? def.extractLogCode : def.desyncLogCode;
  const line = kind === 'extract' ? def.extractLog : def.desyncLog;

  const reducedMotion = useMemo(() => detectReducedMotion(), []);
  const scheduleRef = useRef<number[]>(buildRevealSchedule(line.length, TYPE_TARGET_MS));

  const [phase, setPhase] = useState<Phase>(reducedMotion ? 'hold' : 'typing');
  const [revealedCount, setRevealedCount] = useState<number>(reducedMotion ? line.length : 0);
  const [cursorOn, setCursorOn] = useState(true);
  const [lineShiftX, setLineShiftX] = useState(0);
  const [glitch, setGlitch] = useState<ActiveGlitch | null>(null);

  const phaseRef = useRef<Phase>(phase);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  phaseRef.current = phase;
  onCompleteRef.current = onComplete;

  const finishNow = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  // Typing loop (rAF-driven for crisp 1-3 frame glitches and clean irregular timing)
  useEffect(() => {
    if (phase !== 'typing') return;

    const startTime = performance.now();
    let rafId = 0;
    let lastShown = 0;
    let activeGlitch: ActiveGlitch | null = null;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const schedule = scheduleRef.current;

      let count = 0;
      while (count < schedule.length && elapsed >= schedule[count]) {
        count++;
      }

      if (count > lastShown) {
        const newestIdx = count - 1;
        const ch = line[newestIdx];
        if (ch && ch !== ' ') {
          sound.playKeyTick();
          // Subtle occasional glitch glyph for 1-3 frames before resolving
          if (Math.random() < 0.28) {
            activeGlitch = {
              index: newestIdx,
              glyph: GLITCH_GLYPHS[Math.floor(Math.random() * GLITCH_GLYPHS.length)],
              framesLeft: 1 + Math.floor(Math.random() * 3),
            };
          }
        }
        // Subtle occasional 1-2px horizontal shift for a single frame
        setLineShiftX(Math.random() < 0.16 ? (Math.random() < 0.5 ? -2 : 2) : 0);
        lastShown = count;
        setRevealedCount(count);
      } else {
        setLineShiftX(0);
      }

      if (activeGlitch) {
        activeGlitch.framesLeft -= 1;
        if (activeGlitch.framesLeft <= 0) {
          activeGlitch = null;
          setGlitch(null);
        } else {
          setGlitch({ ...activeGlitch });
        }
      }

      if (count >= line.length) {
        setLineShiftX(0);
        setGlitch(null);
        setPhase('hold');
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, line]);

  // Hold timer -> smooth fade-out -> hand off to already-mounted end-run screen
  useEffect(() => {
    if (phase !== 'hold') return;
    const t = window.setTimeout(() => {
      setPhase('fading');
    }, HOLD_MS);
    return () => window.clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'fading') return;
    const t = window.setTimeout(() => {
      finishNow();
    }, FADE_MS);
    return () => window.clearTimeout(t);
  }, [phase, finishNow]);

  // Gentle blinking block cursor (disabled under prefers-reduced-motion)
  useEffect(() => {
    if (reducedMotion || phase === 'fading') return;
    const id = window.setInterval(() => {
      setCursorOn((prev) => !prev);
    }, 460);
    return () => window.clearInterval(id);
  }, [reducedMotion, phase]);

  // First tap completes text instantly; second tap continues to the end-run screen
  const handleAdvance = useCallback(() => {
    if (phaseRef.current === 'typing') {
      setRevealedCount(line.length);
      setGlitch(null);
      setLineShiftX(0);
      setPhase('hold');
    } else {
      finishNow();
    }
  }, [line.length, finishNow]);

  // Keyboard support (Enter / Space) matching tap-to-skip
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAdvance]);

  useGamepadAdvance(handleAdvance, true);

  // Split visible line so the newest 2-3 chars get the brief Cyan/Magenta color split while typing
  const visibleText = line.slice(0, revealedCount);
  const splitTailLen = phase === 'typing' && !reducedMotion ? Math.min(3, visibleText.length) : 0;
  const stableLen = visibleText.length - splitTailLen;

  const renderChar = (ch: string, idx: number, isTail: boolean) => {
    const displayChar = glitch && glitch.index === idx ? glitch.glyph : ch;
    if (isTail) {
      return (
        <span
          key={idx}
          style={{
            textShadow: '-1.5px 0 #D43FD0, 1.5px 0 #3FE0E0',
          }}
        >
          {displayChar}
        </span>
      );
    }
    return displayChar;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-gamepad-clickable="true"
      aria-label={`${code}: ${line}`}
      onClick={handleAdvance}
      className="safe-top safe-bottom fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-[var(--ui-bg)] px-8 sm:px-12"
      style={{
        opacity: phase === 'fading' ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease-out`,
      }}
    >
      <div className="w-full max-w-[460px] text-left font-mono md:max-w-[640px]">
        {code && (
          <div
            className="mb-3 text-[13px] font-bold tracking-[0.18em] uppercase md:text-[14px]"
            style={{ color: 'var(--fx-secondary)', opacity: 0.72 }}
          >
            {code}
          </div>
        )}

        <p
          className="text-[15px] leading-relaxed font-medium sm:text-[17px] md:text-[19px]"
          style={{
            color: 'var(--ui-accent)',
            transform: lineShiftX !== 0 ? `translateX(${lineShiftX}px)` : undefined,
          }}
        >
          {visibleText.slice(0, stableLen)}
          {visibleText
            .slice(stableLen)
            .split('')
            .map((ch, offset) => renderChar(ch, stableLen + offset, true))}
          <span
            aria-hidden="true"
            className="ml-0.5 inline-block h-[1.08em] w-[0.6em] align-[-0.18em]"
            style={{
              backgroundColor: 'var(--ui-accent)',
              opacity: cursorOn && phase !== 'fading' ? 0.92 : 0,
            }}
          />
        </p>
      </div>
    </div>
  );
}
