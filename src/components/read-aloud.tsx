"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { bestVoice, speechChunks } from "@/lib/speech";
import Icon from "./icons";

const RATES = [0.8, 1, 1.25, 1.5];
const RATE_KEY = "bw-read-rate";
const VOICE_KEY = "bw-read-voice";

type Status = "idle" | "playing" | "paused" | "done";

const supported = () => typeof window !== "undefined" && "speechSynthesis" in window;
const useSupported = () =>
  useSyncExternalStore(
    () => () => {},
    supported,
    () => false,
  );

/** English voices, which load after the page in some browsers. */
function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (!supported()) return;
    const load = () => setVoices(speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en")));
    load();
    speechSynthesis.addEventListener("voiceschanged", load);
    return () => speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);
  return voices;
}

function stored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode: the choice lasts for this page.
  }
}

const blocks = () => [...document.querySelectorAll<HTMLElement>(".prose-book [data-block]")];

/** Reads the chapter out loud with the browser's own voices, a paragraph at a time. */
const ReadAloud = ({ nextHref }: { nextHref: string | null }) => {
  const ok = useSupported();
  const voices = useVoices();
  const [status, setStatus] = useState<Status>("idle");
  const [index, setIndex] = useState(0);
  const [total, setTotal] = useState(0);
  const [rate, setRate] = useState(() => Number(stored(RATE_KEY)) || 1);
  const [voiceName, setVoiceName] = useState<string | null>(() => stored(VOICE_KEY));
  // Bumped whenever playback restarts, so events from cancelled speech are ignored.
  const run = useRef(0);

  const voice = voices.find((v) => v.name === voiceName) ?? voices[bestVoice(voices)];

  const mark = (i: number | null) => {
    for (const el of document.querySelectorAll(".prose-book .speaking")) el.classList.remove("speaking");
    if (i === null) return;
    const el = blocks()[i];
    el?.classList.add("speaking");
    el?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const speakFrom = (start: number, opts: { rate?: number; voice?: SpeechSynthesisVoice } = {}) => {
    const token = ++run.current;
    speechSynthesis.cancel();
    const all = blocks();
    setTotal(all.length);
    const say = (i: number) => {
      if (token !== run.current) return;
      if (i >= all.length) {
        mark(null);
        setStatus("done");
        return;
      }
      setIndex(i);
      mark(i);
      const pieces = speechChunks(all[i].textContent ?? "");
      if (pieces.length === 0) return say(i + 1);
      pieces.forEach((text, n) => {
        const u = new SpeechSynthesisUtterance(text);
        u.rate = opts.rate ?? rate;
        const v = opts.voice ?? voice;
        if (v) {
          u.voice = v;
          u.lang = v.lang;
        }
        if (n === pieces.length - 1) u.onend = () => say(i + 1);
        u.onerror = (e) => {
          if (token === run.current && e.error !== "interrupted" && e.error !== "canceled") setStatus("idle");
        };
        speechSynthesis.speak(u);
      });
    };
    setStatus("playing");
    say(start);
  };

  // Start at the first paragraph on screen, so it picks up where the eye is.
  const start = () => {
    const all = blocks();
    const top = all.findIndex((el) => el.getBoundingClientRect().bottom > 90);
    speakFrom(Math.max(0, top));
  };

  const stop = () => {
    run.current++;
    speechSynthesis.cancel();
    mark(null);
    setStatus("idle");
  };

  // Leaving the chapter stops the voice.
  useEffect(
    () => () => {
      run.current++;
      if (supported()) speechSynthesis.cancel();
    },
    [],
  );

  const toggle = () => {
    if (status === "playing") {
      speechSynthesis.pause();
      setStatus("paused");
    } else if (status === "paused") {
      speechSynthesis.resume();
      setStatus("playing");
    } else {
      start();
    }
  };

  if (!ok) return null;
  const open = status !== "idle";

  return (
    <>
      <button
        type="button"
        onClick={open ? stop : start}
        aria-pressed={open}
        className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm ${open ? "border-amber/60 bg-amber/15 text-cream" : "border-white/20 text-cream hover:bg-white/10"}`}
      >
        <Icon name="listen" size={17} />
        <span className="hidden sm:inline">{open ? "Stop listening" : "Listen"}</span>
      </button>

      {open && (
        <div role="region" aria-label="Read aloud" className="listen-bar">
          {status === "done" ? (
            <>
              <p className="text-sm">End of the chapter.</p>
              {nextHref && (
                <Link href={nextHref} className="inline-flex items-center gap-1.5 rounded-full bg-amber text-ink text-sm font-medium px-4 py-2">
                  Next chapter <Icon name="arrow-right" size={16} />
                </Link>
              )}
            </>
          ) : (
            <>
              <button type="button" aria-label="Previous paragraph" onClick={() => speakFrom(Math.max(0, index - 1))} className="listen-btn">
                <Icon name="chevron-left" size={20} />
              </button>
              <button type="button" aria-label={status === "playing" ? "Pause" : "Play"} onClick={toggle} className="listen-btn main">
                <Icon name={status === "playing" ? "pause" : "play"} size={20} strokeWidth={status === "playing" ? 2.4 : 1.75} />
              </button>
              <button type="button" aria-label="Next paragraph" onClick={() => speakFrom(Math.min(total - 1, index + 1))} className="listen-btn">
                <Icon name="chevron-right" size={20} />
              </button>
              <p className="text-xs text-sky tabular-nums hidden sm:block">
                Paragraph {index + 1} of {total}
              </p>
              <div className="flex gap-1" role="group" aria-label="Speed">
                {RATES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={rate === r}
                    onClick={() => {
                      setRate(r);
                      store(RATE_KEY, String(r));
                      speakFrom(index, { rate: r });
                    }}
                    className={`rounded-full px-2 py-1 text-xs tabular-nums ${rate === r ? "bg-amber text-ink" : "text-sky hover:text-cream"}`}
                  >
                    {r}×
                  </button>
                ))}
              </div>
              {voices.length > 1 && (
                <label className="hidden md:flex items-center gap-1.5 text-xs text-sky">
                  <span className="sr-only">Voice</span>
                  <select
                    value={voice?.name ?? ""}
                    onChange={(e) => {
                      const v = voices.find((x) => x.name === e.target.value);
                      setVoiceName(e.target.value);
                      store(VOICE_KEY, e.target.value);
                      speakFrom(index, { voice: v });
                    }}
                    className="max-w-40 rounded-md bg-white/10 px-2 py-1 text-cream"
                  >
                    {voices.map((v) => (
                      <option key={v.name} value={v.name} className="text-ink">
                        {v.name.replace(/\s*\(.*\)$/, "")}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </>
          )}
          <button type="button" aria-label="Close read aloud" onClick={stop} className="listen-btn">
            <Icon name="close" size={18} />
          </button>
        </div>
      )}
    </>
  );
};

export default ReadAloud;
