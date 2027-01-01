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

/** Picks the most natural-sounding English voice the browser offers. */
export function bestVoice(voices: { name: string; lang: string; localService?: boolean }[]): number {
  let best = -1;
  let bestScore = -1;
  voices.forEach((v, i) => {
    if (!v.lang.toLowerCase().startsWith("en")) return;
    let score = 1;
    if (/natural|neural|premium|enhanced/i.test(v.name)) score += 4;
    if (/google|samantha|daniel|serena|arthur|martha/i.test(v.name)) score += 2;
    if (/en[-_]gb/i.test(v.lang)) score += 1;
    if (score > bestScore) {
      best = i;
      bestScore = score;
    }
  });
  return best;
}
