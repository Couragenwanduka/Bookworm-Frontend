/**
 * Splits a paragraph into pieces short enough to speak reliably. Browsers cut
 * off long utterances (Chrome stops after about 15 seconds), so each piece is
 * whole sentences up to `max` characters, and a sentence longer than that is
 * broken at a comma or, failing that, a space.
 */
export function speechChunks(text: string, max = 220): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?]+(?:[.!?]+["'”’)\]]*|$)\s*/g) ?? [clean];
  const chunks: string[] = [];
  let current = "";
  const push = (piece: string) => {
    if (current && (current + piece).length > max) {
      chunks.push(current.trim());
      current = "";
    }
    current += piece;
  };
  for (const s of sentences) {
    if (s.length <= max) {
      push(s);
      continue;
    }
    for (const part of splitLong(s, max)) push(part);
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function splitLong(sentence: string, max: number): string[] {
  const out: string[] = [];
  let rest = sentence;
  while (rest.length > max) {
    const window = rest.slice(0, max);
    let cut = Math.max(window.lastIndexOf(", "), window.lastIndexOf("; "));
    if (cut < max / 3) cut = window.lastIndexOf(" ");
    if (cut <= 0) cut = max;
    out.push(rest.slice(0, cut + 1));
    rest = rest.slice(cut + 1);
  }
  if (rest) out.push(rest);
  return out;
}

type VoiceLike = { name: string; lang: string; localService?: boolean };

export type VoiceTier = "natural" | "enhanced" | "standard" | "novelty";

// macOS ships joke voices and the robotic Eloquence set; nobody wants a novel in them.
const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;

/** How good a voice is likely to sound, judged by its name. */
export function voiceTier(v: VoiceLike): VoiceTier {
  if (NOVELTY.test(v.name)) return "novelty";
  if (/natural|neural|premium|online|google|siri/i.test(v.name)) return "natural";
  if (/enhanced/i.test(v.name)) return "enhanced";
  return "standard";
}

const ACCENTS: Record<string, string> = {
  "en-gb": "British",
  "en-us": "American",
  "en-au": "Australian",
  "en-ie": "Irish",
  "en-in": "Indian",
  "en-za": "South African",
  "en-nz": "New Zealand",
  "en-ca": "Canadian",
  "en-sc": "Scottish",
};

/** "en-GB" reads as "British". */
export function accentOf(lang: string): string {
  return ACCENTS[lang.toLowerCase().replace("_", "-")] ?? "English";
}

/** A voice's name without the browser's "(English (United Kingdom))" suffix. */
export function voiceLabel(v: VoiceLike): string {
  return v.name.replace(/\s*\((?:English|en)[^)]*\)+\s*$/i, "").replace(/^(Microsoft|Google)\s+/i, "$1 ").trim();
}

const TIER_SCORE: Record<VoiceTier, number> = { natural: 30, enhanced: 20, standard: 10, novelty: 0 };

function score(v: VoiceLike): number {
  let s = TIER_SCORE[voiceTier(v)];
  if (/samantha|daniel|serena|arthur|martha|ava|zoe|jamie|kate|oliver/i.test(v.name)) s += 3;
  if (/en[-_]gb/i.test(v.lang)) s += 1;
  return s;
}

/** English voices, best first. */
export function rankVoices<T extends VoiceLike>(voices: T[]): T[] {
  return voices.filter((v) => v.lang.toLowerCase().startsWith("en")).sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
}

/** Picks the most natural-sounding English voice the browser offers. */
export function bestVoice(voices: VoiceLike[]): number {
  let best = -1;
  let bestScore = -1;
  voices.forEach((v, i) => {
    if (!v.lang.toLowerCase().startsWith("en")) return;
    const s = score(v);
    if (s > bestScore) {
      best = i;
      bestScore = s;
    }
  });
  return best;
}
