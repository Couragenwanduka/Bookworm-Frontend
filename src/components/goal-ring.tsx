"use client";

import { useReaderPrefs } from "@/lib/reading-size";
import { useMinutesToday } from "@/lib/reading-time";

/** Today's reading minutes against the daily goal, as a ring. */
const GoalRing = ({ size = 34, stroke = 3.5, children }: { size?: number; stroke?: number; children?: React.ReactNode }) => {
  const { goal } = useReaderPrefs();
  const minutes = useMinutesToday();
  const done = Math.min(1, minutes / goal);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }} title={`${minutes} of ${goal} minutes today`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--r-line)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={done >= 1 ? "#4f9a58" : "var(--r-accent)"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - done)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center">{children ?? <span className="text-[10px] font-semibold tabular-nums">{minutes}</span>}</span>
    </span>
  );
};

export default GoalRing;
