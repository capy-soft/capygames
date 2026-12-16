import { fmt } from "@/lib/daily";

/** Shows the puzzle's time. The play page owns the clock (usePuzzleTimer). */
export default function GameClock({ seconds }: { seconds: number }) {
  return (
    <span
      style={{
        fontFamily: "var(--kaku)",
        fontVariantNumeric: "tabular-nums",
        fontSize: "0.9rem",
        color: "var(--ink-soft)",
      }}
    >
      {fmt(seconds)}
    </span>
  );
}
