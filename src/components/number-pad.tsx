'use client';

import styles from './number-pad.module.css';

interface Props {
  onDigit: (n: number) => void;
  disabled?: boolean;
  counts?: number[]; // counts[1..9] — dim when all 9 placed
}

export function NumberPad({ onDigit, disabled, counts }: Props) {
  return (
    <div className={styles.pad}>
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
        const full = (counts?.[n] ?? 0) >= 9;
        return (
          <button
            key={n}
            className={`${styles.digit}${full ? ` ${styles.dim}` : ''}`}
            onClick={() => onDigit(n)}
            disabled={(disabled ?? false) || full}
            aria-label={`Enter ${n}`}
          >
            {n}
          </button>
        );
      })}
    </div>
  );
}
