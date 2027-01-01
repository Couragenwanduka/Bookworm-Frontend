"use client";

import { SCENES, type Scene, playScene, setAmbienceVolume, stopAmbience, useAmbience } from "@/lib/ambience";
import Icon, { type IconName } from "./icons";
import Popover from "./popover";

const ICONS: Record<Scene, IconName> = { rain: "rain", fire: "flame", night: "cricket", library: "clock", musicbox: "music" };

/** Background sound for reading: pick a scene, set the volume, or stop. */
const SoundMenu = () => {
  const a = useAmbience();
  return (
    <Popover
      label="Background sound"
      panelClass="w-72"
      button={() => (
        <>
          <Icon name={a.scene ? ICONS[a.scene] : "music"} size={18} />
          {a.scene && <span className="sound-dot" aria-hidden />}
        </>
      )}
    >
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--r-muted)]">Background sound</p>
      <ul className="mt-2 space-y-1" role="radiogroup" aria-label="Sound">
        {SCENES.map((s) => {
          const on = a.scene === s.id;
          return (
            <li key={s.id}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => void (on ? stopAmbience() : playScene(s.id))}
                className={`w-full flex items-center gap-3 rounded-xl px-2.5 py-2 text-left ${on ? "bg-[var(--r-accent)] text-[var(--r-bg)]" : "hover:bg-[var(--r-line)]"}`}
              >
                <span className={`grid place-items-center w-9 h-9 rounded-full ${on ? "bg-black/15" : "bg-[var(--r-line)]"}`}>
                  <Icon name={ICONS[s.id]} size={18} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium">{s.name}</span>
                  <span className={`block text-xs ${on ? "opacity-80" : "text-[var(--r-muted)]"}`}>{on ? "Playing · tap to stop" : s.note}</span>
                </span>
                {on && <span className="eq" aria-hidden><i /><i /><i /></span>}
              </button>
            </li>
          );
        })}
      </ul>
      <label className="flex items-center gap-3 mt-3 pt-3 border-t border-[var(--r-line)] text-sm">
        <Icon name="listen" size={16} className="text-[var(--r-muted)]" />
        <span className="sr-only">Volume</span>
        <input type="range" min={0} max={1} step={0.05} value={a.volume} onChange={(e) => setAmbienceVolume(Number(e.target.value))} className="flex-1 accent-[var(--r-accent)]" />
      </label>
      <p className="text-[11px] text-[var(--r-muted)] mt-2">Made live in your browser. It goes quieter while Listen reads aloud.</p>
    </Popover>
  );
};

export default SoundMenu;
