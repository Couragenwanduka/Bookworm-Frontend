"use client";

// Soft background sound for the reader, made live with the Web Audio API:
// rain, a fireplace, a summer night, a quiet library and a music box. Nothing
// is downloaded. Sound starts only when the reader asks for it, fades in and
// out, and dips while Listen is reading aloud.

import { useSyncExternalStore } from "react";

export type Scene = "rain" | "fire" | "night" | "library" | "musicbox";

export const SCENES: { id: Scene; name: string; note: string }[] = [
  { id: "rain", name: "Rain on the window", note: "Steady rain, the odd drip" },
  { id: "fire", name: "Fireplace", note: "Low embers and crackles" },
  { id: "night", name: "Summer night", note: "Warm wind and crickets" },
  { id: "library", name: "Quiet library", note: "A clock, a turning page" },
  { id: "musicbox", name: "Music box", note: "Slow, gentle notes" },
];

type State = { scene: Scene | null; last: Scene; volume: number };

const KEY = "bw-ambience";
const listeners = new Set<() => void>();
let state: State | null = null;

function load(): State {
  if (state) return state;
  state = { scene: null, last: "rain", volume: 0.5 };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<State>;
    if (saved.last && SCENES.some((s) => s.id === saved.last)) state.last = saved.last;
    if (typeof saved.volume === "number") state.volume = Math.min(1, Math.max(0, saved.volume));
  } catch {
    // defaults
  }
  return state;
}

function set(change: Partial<State>) {
  state = { ...load(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify({ last: state.last, volume: state.volume }));
  } catch {
    // this page only
  }
  for (const l of listeners) l();
}

const SERVER: State = { scene: null, last: "rain", volume: 0.5 };
export function useAmbience(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    load,
    () => SERVER,
  );
}

// ---- the engine ----

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let current: { stop: () => void } | null = null;
let duckTimer: ReturnType<typeof setInterval> | null = null;

const FADE = 1.2;
const LEVEL = 0.55; // headroom under the volume slider

function audio(): { ctx: AudioContext; master: GainNode } {
  if (!ctx || !master) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
  }
  return { ctx, master };
}

function target(): number {
  const s = load();
  const speaking = typeof speechSynthesis !== "undefined" && speechSynthesis.speaking;
  return s.volume * LEVEL * (speaking ? 0.3 : 1);
}

function ramp(to: number, seconds = FADE) {
  if (!ctx || !master) return;
  const g = master.gain;
  g.cancelScheduledValues(ctx.currentTime);
  g.setValueAtTime(g.value, ctx.currentTime);
  g.linearRampToValueAtTime(to, ctx.currentTime + seconds);
}

/** A few seconds of noise. "pink" and "brown" are softer than white. */
function noise(c: AudioContext, color: "white" | "pink" | "brown", seconds = 4): AudioBuffer {
  const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, last = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    if (color === "white") d[i] = w;
    else if (color === "pink") {
      b0 = 0.997 * b0 + w * 0.029591;
      b1 = 0.985 * b1 + w * 0.032534;
      b2 = 0.95 * b2 + w * 0.048056;
      d[i] = (b0 + b1 + b2 + w * 0.05) * 2.5;
    } else {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    }
  }
  return buf;
}

function loop(c: AudioContext, buf: AudioBuffer, out: AudioNode): AudioBufferSourceNode {
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.connect(out);
  src.start();
  return src;
}

function filter(c: AudioContext, type: BiquadFilterType, freq: number, q = 0.7): BiquadFilterNode {
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

function gain(c: AudioContext, v: number): GainNode {
  const g = c.createGain();
  g.gain.value = v;
  return g;
}

/** A short burst of filtered noise: a crackle, a drip, a page. */
function burst(c: AudioContext, out: AudioNode, when: number, opts: { dur: number; freq: number; q?: number; level: number; type?: BiquadFilterType; sweepTo?: number }) {
  const src = c.createBufferSource();
  src.buffer = shortNoise(c);
  const f = filter(c, opts.type ?? "bandpass", opts.freq, opts.q ?? 1);
  if (opts.sweepTo) f.frequency.exponentialRampToValueAtTime(opts.sweepTo, when + opts.dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(opts.level, when + Math.min(0.004, opts.dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, when + opts.dur);
  src.connect(f).connect(g).connect(out);
  src.start(when, Math.random() * 0.5);
  src.stop(when + opts.dur + 0.05);
}

let short: AudioBuffer | null = null;
const shortNoise = (c: AudioContext) => (short ??= noise(c, "white", 1));

/** A soft tone that fades away: a cricket, a music box note. */
function tone(c: AudioContext, out: AudioNode, when: number, opts: { freq: number; dur: number; level: number; type?: OscillatorType; attack?: number }) {
  const o = c.createOscillator();
  o.type = opts.type ?? "sine";
  o.frequency.value = opts.freq;
  const g = c.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(opts.level, when + (opts.attack ?? 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, when + opts.dur);
  o.connect(g).connect(out);
  o.start(when);
  o.stop(when + opts.dur + 0.05);
}

/** A small room, so single notes ring instead of clicking. */
function reverb(c: AudioContext, seconds = 2.8): ConvolverNode {
  const len = c.sampleRate * seconds;
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  const conv = c.createConvolver();
  conv.buffer = buf;
  return conv;
}

/** Runs `step` a little ahead of time so random events land on schedule. */
function scheduler(c: AudioContext, step: (from: number, to: number) => void): () => void {
  let until = c.currentTime;
  const run = () => {
    const to = c.currentTime + 0.4;
    if (to > until) {
      step(Math.max(until, c.currentTime), to);
      until = to;
    }
  };
  run();
  const t = setInterval(run, 150);
  return () => clearInterval(t);
}

/** Random moments in [from, to) at about `perSecond`. */
function events(from: number, to: number, perSecond: number): number[] {
  const out: number[] = [];
  let t = from;
  for (;;) {
    t += -Math.log(1 - Math.random()) / perSecond;
    if (t >= to) return out;
    out.push(t);
  }
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function build(scene: Scene, c: AudioContext, out: AudioNode): { stop: () => void } {
  const bus = gain(c, 1);
  bus.connect(out);
  const sources: AudioScheduledSourceNode[] = [];
  let stopSched = () => {};

  if (scene === "rain") {
    const body = filter(c, "bandpass", 1100, 0.45);
    const hiss = filter(c, "highpass", 4500);
    body.connect(gain(c, 0.55)).connect(bus);
    hiss.connect(gain(c, 0.08)).connect(bus);
    sources.push(loop(c, noise(c, "pink"), body), loop(c, noise(c, "white"), hiss));
    stopSched = scheduler(c, (from, to) => {
      for (const t of events(from, to, 7)) burst(c, bus, t, { dur: rand(0.015, 0.04), freq: rand(2500, 6000), q: 2, level: rand(0.03, 0.1) });
      for (const t of events(from, to, 0.25)) tone(c, bus, t, { freq: rand(900, 1500), dur: 0.08, level: 0.025 });
    });
  }

  if (scene === "fire") {
    const rumble = filter(c, "lowpass", 420);
    rumble.connect(gain(c, 0.7)).connect(bus);
    const air = filter(c, "bandpass", 900, 0.6);
    air.connect(gain(c, 0.05)).connect(bus);
    sources.push(loop(c, noise(c, "brown"), rumble), loop(c, noise(c, "pink"), air));
    stopSched = scheduler(c, (from, to) => {
      for (const t of events(from, to, 5)) burst(c, bus, t, { dur: rand(0.004, 0.02), freq: rand(1800, 5000), q: 1.5, level: rand(0.05, 0.25) });
      for (const t of events(from, to, 0.3)) burst(c, bus, t, { dur: rand(0.03, 0.07), freq: rand(500, 1100), q: 2, level: rand(0.15, 0.3) });
    });
  }

  if (scene === "night") {
    const wind = filter(c, "lowpass", 500, 1);
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.07;
    const depth = gain(c, 260);
    lfo.connect(depth).connect(wind.frequency);
    lfo.start();
    wind.connect(gain(c, 0.45)).connect(bus);
    sources.push(loop(c, noise(c, "pink"), wind), lfo);
    stopSched = scheduler(c, (from, to) => {
      for (const t of events(from, to, 0.9)) {
        const f = rand(4200, 4800);
        const lvl = rand(0.006, 0.016);
        for (let k = 0; k < 3; k++) tone(c, bus, t + k * 0.07, { freq: f, dur: 0.05, level: lvl, attack: 0.008 });
      }
    });
  }

  if (scene === "library") {
    const room = filter(c, "lowpass", 220);
    room.connect(gain(c, 0.35)).connect(bus);
    sources.push(loop(c, noise(c, "brown"), room));
    let nextTick = Math.ceil(c.currentTime);
    let tock = false;
    stopSched = scheduler(c, (from, to) => {
      while (nextTick < to) {
        if (nextTick >= from) burst(c, bus, nextTick, { dur: 0.012, freq: tock ? 2200 : 2900, q: 8, level: 0.06 });
        tock = !tock;
        nextTick += 1;
      }
      for (const t of events(from, to, 1 / 35)) burst(c, bus, t, { dur: 0.45, freq: 900, sweepTo: 3500, q: 0.6, level: 0.05 });
    });
  }

  if (scene === "musicbox") {
    const room = reverb(c);
    const wet = gain(c, 0.45);
    room.connect(wet).connect(bus);
    const dry = gain(c, 0.6);
    dry.connect(bus);
    const send = gain(c, 1);
    send.connect(dry);
    send.connect(room);
    // A major pentatonic, two octaves: never a wrong note.
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
    let step = 4;
    stopSched = scheduler(c, (from, to) => {
      for (const t of events(from, to, 0.7)) {
        step = Math.min(scale.length - 1, Math.max(0, step + Math.round(rand(-2.4, 2.4))));
        const f = scale[step];
        tone(c, send, t, { freq: f, dur: 2.6, level: 0.09, type: "sine" });
        tone(c, send, t, { freq: f * 2, dur: 0.9, level: 0.025, type: "triangle" });
        if (Math.random() < 0.2) tone(c, send, t + 0.01, { freq: scale[Math.max(0, step - 2)] / 2, dur: 3, level: 0.05 });
      }
    });
  }

  return {
    stop: () => {
      stopSched();
      const end = c.currentTime + FADE + 0.2;
      for (const s of sources) {
        try {
          s.stop(end);
        } catch {
          // already stopped
        }
      }
      setTimeout(() => bus.disconnect(), (FADE + 0.4) * 1000);
    },
  };
}

/** Plays a scene, fading out whatever was playing. */
export async function playScene(scene: Scene) {
  set({ scene, last: scene });
  const { ctx: c, master: m } = audio();
  if (c.state === "suspended") await c.resume();
  const old = current;
  if (old) {
    // Cross-fade: the old scene's own bus fades with it after the master dip.
    current = null;
    ramp(0.0001, 0.5);
    setTimeout(() => old.stop(), 500);
    await new Promise((r) => setTimeout(r, 520));
  }
  if (load().scene !== scene) return; // changed again, or stopped, while fading
  current = build(scene, c, m);
  ramp(target());
  duckTimer ??= setInterval(() => {
    if (current) ramp(target(), 0.6);
  }, 700);
}

export function stopAmbience() {
  if (!current) {
    set({ scene: null });
    return;
  }
  const old = current;
  current = null;
  ramp(0.0001);
  setTimeout(() => {
    old.stop();
    if (!current && ctx) void ctx.suspend();
  }, FADE * 1000 + 100);
  if (duckTimer) {
    clearInterval(duckTimer);
    duckTimer = null;
  }
  set({ scene: null });
}

export function setAmbienceVolume(volume: number) {
  set({ volume });
  if (current) ramp(target(), 0.15);
}

let holders = 0;
let release: ReturnType<typeof setTimeout> | null = null;

/**
 * Keeps sound going while a reader page is open. Turning to the next chapter
 * remounts the page, so the stop waits a moment in case another takes over.
 */
export function holdAmbience(): () => void {
  holders++;
  if (release) {
    clearTimeout(release);
    release = null;
  }
  return () => {
    holders--;
    if (holders > 0) return;
    release = setTimeout(() => {
      if (holders === 0) stopAmbience();
    }, 1500);
  };
}
