import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface DigitSlotProps {
  char: string;
  direction: 1 | -1;
  reducedMotion: boolean;
}

function DigitSlot({ char, direction, reducedMotion }: DigitSlotProps) {
  const isDigit = char >= '0' && char <= '9';
  if (!isDigit) {
    return <span className="inline-block">{char}</span>;
  }

  if (reducedMotion) {
    return <span className="inline-block">{char}</span>;
  }

  return (
    <span className="relative inline-flex h-[1.25em] overflow-hidden align-baseline">
      <span className="invisible select-none" aria-hidden="true">
        {char}
      </span>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={char}
          initial={{ y: direction > 0 ? '85%' : '-85%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: direction > 0 ? '-85%' : '85%', opacity: 0 }}
          transition={{
            type: 'spring',
            stiffness: 440,
            damping: 34,
            mass: 0.75,
          }}
          className="absolute inset-0 flex items-center justify-center will-change-transform"
        >
          {char}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

interface NumberTickerProps {
  value: number;
  className?: string;
}

/**
 * Per-digit rolling ticker for integer counters (votes, KPIs).
 * Keeps screen-reader and SSR output clean via a single formatted text node
 * while visually rolling only the digits that changed.
 */
export function NumberTicker({ value, className = '' }: NumberTickerProps) {
  const safeValue = Number.isFinite(value) ? Math.round(value) : 0;
  const formatted = useMemo(() => safeValue.toLocaleString(), [safeValue]);
  const prevValueRef = useRef<number>(safeValue);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(prefersReducedMotion());
  }, []);

  useEffect(() => {
    if (safeValue !== prevValueRef.current) {
      setDirection(safeValue > prevValueRef.current ? 1 : -1);
      prevValueRef.current = safeValue;
    }
  }, [safeValue]);

  const chars = useMemo(() => formatted.split(''), [formatted]);

  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`}>
      <span className="sr-only">{formatted}</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {chars.map((char, idx) => {
          // Key from the right so growing digit counts (9 -> 10) preserve existing rightmost slot identities
          const posFromRight = chars.length - 1 - idx;
          return (
            <DigitSlot
              key={`slot-${posFromRight}`}
              char={char}
              direction={direction}
              reducedMotion={reducedMotion}
            />
          );
        })}
      </span>
    </span>
  );
}

interface AnimatedDecimalProps {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}

/**
 * Smooth eased numeric tween for continuous percentages (e.g. 66.7% -> 75.0%).
 */
export function AnimatedDecimal({
  value,
  decimals = 1,
  suffix = '%',
  className = '',
}: AnimatedDecimalProps) {
  const safeTarget = Number.isFinite(value) ? value : 0;
  const [displayValue, setDisplayValue] = useState(safeTarget);
  const currentRef = useRef(safeTarget);

  useEffect(() => {
    const start = currentRef.current;
    const end = safeTarget;
    if (Math.abs(end - start) < 0.001) {
      currentRef.current = end;
      setDisplayValue(end);
      return;
    }

    if (prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
      currentRef.current = end;
      setDisplayValue(end);
      return;
    }

    const durationMs = 380;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      const next = start + (end - start) * eased;
      currentRef.current = next;
      setDisplayValue(next);
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        currentRef.current = end;
        setDisplayValue(end);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [safeTarget]);

  const formatted = `${displayValue.toFixed(decimals)}${suffix}`;

  return <span className={`tabular-nums ${className}`}>{formatted}</span>;
}
