"use client";

// Listen settings: every English voice this browser has, best first, each
// with a preview, plus speed and pitch. The player bar reads the same choices.

import { useState, useSyncExternalStore } from "react";
import { accentOf, voiceLabel, voiceTier, type VoiceTier } from "@/lib/speech";
import { RATES, pickVoice, preview, setListenPrefs, speechSupported, useListenPrefs, useVoices } from "@/lib/voices";
import Icon from "./icons";

const SAMPLE = "It was a bright cold day in April, and the lamps in the reading room were already lit.";

const TIER_LABEL: Record<VoiceTier, string> = { natural: "Natural", enhanced: "Enhanced", standard: "Standard", novelty: "Novelty" };
const TIER_STYLE: Record<VoiceTier, string> = {
  natural: "bg-[#dcefdc] text-[#24602a]",
  enhanced: "bg-amber-soft text-amber-ink",
  standard: "bg-line/70 text-muted",
  novelty: "bg-line/70 text-muted",
};

type Platform = "mac" | "windows" | "ios" | "android" | "other";
const platformOf = (): Platform => {
  const ua = navigator.userAgent;
  if (/iPhone|iPad/.test(ua)) return "ios";
  if (/Android/.test(ua)) return "android";
  if (/Mac/.test(ua)) return "mac";
  if (/Windows/.test(ua)) return "windows";
  return "other";
};

const TIPS: Record<Platform, string> = {
  mac: "Open System Settings → Accessibility → Spoken Content → System voice → Manage Voices, download a Premium or Enhanced English voice (Zoe, Ava, Jamie and Serena sound lovely), then restart your browser.",
  windows: "Open Settings → Time & language → Speech → Add voices. Microsoft Edge also offers free “Natural” online voices that sound close to a real narrator.",
  ios: "Open Settings → Accessibility → Spoken Content → Voices → English, and download an Enhanced or Premium voice.",
  android: "Open Settings → Accessibility → Text-to-speech, choose Speech Services by Google, and install a high-quality English voice.",
  other: "Your system’s speech settings can add better voices, and Chrome and Edge offer free online voices that sound more natural.",
};

const ListenSettings = () => {
  const ok = useSyncExternalStore(() => () => {}, speechSupported, () => false);
  const platform = useSyncExternalStore(() => () => {}, platformOf, () => "other" as Platform);
  const voices = useVoices();
  const prefs = useListenPrefs();
  const [playing, setPlaying] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const chosen = pickVoice(voices, prefs.voice);

  if (!ok) return <p className="text-sm text-muted mt-3">This browser can’t read aloud. Try Chrome, Edge or Safari.</p>;

  const good = voices.filter((v) => voiceTier(v) !== "novelty");
  const list = showAll ? voices : good;
  const hasNatural = voices.some((v) => voiceTier(v) !== "standard" && voiceTier(v) !== "novelty");

  const play = (v: SpeechSynthesisVoice, p = prefs) => {
    if (playing === v.name) {
      speechSynthesis.cancel();
      setPlaying(null);
      return;
    }
    setPlaying(v.name);
    preview(v, p, SAMPLE, () => setPlaying((n) => (n === v.name ? null : n)));
  };

  return (
    <>
      {chosen && (
        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl bg-ink text-cream p-4">
          <button type="button" onClick={() => play(chosen)} aria-label={playing === chosen.name ? "Stop preview" : `Play ${voiceLabel(chosen)}`} className="grid place-items-center w-11 h-11 rounded-full bg-amber text-ink shrink-0">
            <Icon name={playing === chosen.name ? "stop" : "play"} size={20} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-[0.15em] text-amber">Reading to you</p>
            <p className="font-serif text-lg font-semibold truncate">
              {voiceLabel(chosen)} <span className="font-sans text-sm font-normal text-sky">· {accentOf(chosen.lang)}</span>
            </p>
          </div>
          {prefs.voice && (
            <button type="button" onClick={() => setListenPrefs({ voice: null })} className="text-sm text-sky hover:text-cream underline">
              Use the best available
            </button>
          )}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-5 mt-5">
        <div>
          <p className="text-sm font-medium">Speed</p>
          <div className="flex flex-wrap gap-1.5 mt-2" role="radiogroup" aria-label="Speed">
            {RATES.map((r) => (
              <button key={r} type="button" role="radio" aria-checked={prefs.rate === r} onClick={() => setListenPrefs({ rate: r })} className={`chip tabular-nums${prefs.rate === r ? " on" : ""}`}>
                {r}×
              </button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="pitch" className="text-sm font-medium flex justify-between">
            Pitch <span className="text-muted tabular-nums">{prefs.pitch === 1 ? "Natural" : prefs.pitch < 1 ? "Deeper" : "Brighter"}</span>
          </label>
          <input id="pitch" type="range" min={0.8} max={1.2} step={0.05} value={prefs.pitch} onChange={(e) => setListenPrefs({ pitch: Number(e.target.value) })} className="w-full mt-3 accent-[var(--amber-ink)]" />
        </div>
      </div>

      <div className="flex items-baseline justify-between mt-6">
        <p className="text-sm font-medium">
          Voices on this device <span className="text-muted font-normal">· {good.length}</span>
        </p>
        {voices.length > good.length && (
          <button type="button" onClick={() => setShowAll(!showAll)} className="text-sm text-amber-ink hover:underline">
            {showAll ? "Hide novelty voices" : `Show ${voices.length - good.length} novelty voices`}
          </button>
        )}
      </div>
      {voices.length === 0 ? (
        <p className="text-sm text-muted mt-3">Loading voices…</p>
      ) : (
        <ul className="mt-3 rounded-xl border border-line divide-y divide-line overflow-hidden max-h-[420px] overflow-y-auto" role="radiogroup" aria-label="Voice">
          {list.map((v) => {
            const on = chosen?.name === v.name;
            const tier = voiceTier(v);
            return (
              <li key={v.name} className={`flex items-center gap-3 px-3 py-2.5 ${on ? "bg-amber-soft" : "bg-card hover:bg-amber-soft/40"}`}>
                <button type="button" onClick={() => play(v)} aria-label={playing === v.name ? "Stop preview" : `Preview ${voiceLabel(v)}`} className={`grid place-items-center w-9 h-9 rounded-full shrink-0 ${playing === v.name ? "bg-amber text-ink" : "bg-ink/5 text-ink hover:bg-ink/10"}`}>
                  <Icon name={playing === v.name ? "stop" : "play"} size={16} />
                </button>
                <button type="button" role="radio" aria-checked={on} onClick={() => setListenPrefs({ voice: v.name })} className="flex-1 min-w-0 flex items-center gap-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium truncate">{voiceLabel(v)}</span>
                    <span className="block text-xs text-muted">
                      {accentOf(v.lang)} · {v.localService ? "works offline" : "needs internet"}
                    </span>
                  </span>
                  <span className={`text-[11px] font-medium rounded-full px-2 py-0.5 ${TIER_STYLE[tier]}`}>{TIER_LABEL[tier]}</span>
                  <span className={`grid place-items-center w-5 h-5 rounded-full border ${on ? "bg-amber-ink border-amber-ink text-white" : "border-line"}`} aria-hidden>
                    {on && <Icon name="check" size={12} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className={`mt-5 rounded-xl p-4 text-sm flex gap-3 ${hasNatural ? "bg-paper border border-line" : "bg-amber-soft"}`}>
        <Icon name="sparkles" size={20} className="text-amber-ink shrink-0 mt-0.5" />
        <div>
          <p className="font-medium">{hasNatural ? "Want even more voices?" : "Only basic voices are installed here"}</p>
          <p className="text-muted mt-1 leading-relaxed">
            Listen uses the voices built into your device, so they’re free and work offline. {TIPS[platform]}
          </p>
        </div>
      </div>
    </>
  );
};

export default ListenSettings;
