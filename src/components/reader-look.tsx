"use client";

import { type ReaderPrefs, setReaderPrefs, useReaderPrefs } from "@/lib/reading-size";
import Popover from "./popover";

const THEMES: { id: ReaderPrefs["theme"]; name: string; bg: string; ink: string }[] = [
  { id: "paper", name: "Paper", bg: "#fbf6ec", ink: "#2b241b" },
  { id: "sepia", name: "Sepia", bg: "#f1e4c8", ink: "#3b2e1e" },
  { id: "night", name: "Night", bg: "#1b1d1f", ink: "#d9cfbf" },
];

function Choice<T extends string | number>({ label, value, options, onPick }: { label: string; value: T; options: { id: T; name: string }[]; onPick: (v: T) => void }) {
  return (
    <div className="mt-4">
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--r-muted)]">{label}</p>
      <div className="seg mt-1.5" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={String(o.id)} type="button" role="radio" aria-checked={value === o.id} onClick={() => onPick(o.id)}>
            {o.name}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The "Aa" panel: theme, text size, spacing, alignment, typeface, daily goal. */
const ReaderLook = () => {
  const p = useReaderPrefs();
  return (
    <Popover label="Reading look" button={() => <span className="font-serif text-[15px] font-semibold leading-none">Aa</span>}>
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--r-muted)]">Theme</p>
      <div className="grid grid-cols-3 gap-2 mt-1.5" role="radiogroup" aria-label="Theme">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={p.theme === t.id}
            onClick={() => setReaderPrefs({ theme: t.id })}
            className={`rounded-xl border-2 py-3 text-sm font-medium ${p.theme === t.id ? "border-[var(--r-accent)]" : "border-transparent"}`}
            style={{ background: t.bg, color: t.ink, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.12)" }}
          >
            <span className="font-serif text-lg block leading-none mb-1">Aa</span>
            {t.name}
          </button>
        ))}
      </div>
      <Choice label="Layout" value={p.layout} onPick={(layout) => setReaderPrefs({ layout })} options={[{ id: "pages", name: "Pages" }, { id: "scroll", name: "Scroll" }]} />
      <Choice
        label="Text size"
        value={p.size}
        onPick={(size) => setReaderPrefs({ size })}
        options={[
          { id: "s", name: "S" },
          { id: "m", name: "M" },
          { id: "l", name: "L" },
          { id: "xl", name: "XL" },
        ]}
      />
      <div className="grid grid-cols-2 gap-x-3">
        <Choice label="Lines" value={p.spacing} onPick={(spacing) => setReaderPrefs({ spacing })} options={[{ id: "cozy", name: "Cozy" }, { id: "airy", name: "Airy" }]} />
        <Choice label="Edges" value={p.align} onPick={(align) => setReaderPrefs({ align })} options={[{ id: "left", name: "Ragged" }, { id: "justify", name: "Even" }]} />
      </div>
      <Choice label="Typeface" value={p.font} onPick={(font) => setReaderPrefs({ font })} options={[{ id: "serif", name: "Bookish" }, { id: "sans", name: "Clean" }]} />
      <Choice
        label="Daily goal"
        value={p.goal}
        onPick={(goal) => setReaderPrefs({ goal })}
        options={[
          { id: 10, name: "10 min" },
          { id: 20, name: "20" },
          { id: 30, name: "30" },
          { id: 60, name: "60" },
        ]}
      />
    </Popover>
  );
};

export default ReaderLook;
