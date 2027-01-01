// How a book looks on the shelf. The look comes from the book's id, so the
// same book always has the same colour and height.

const PALETTE: ReadonlyArray<readonly [bg: string, fg: string]> = [
  ["#192E32", "#FFC25E"],
  ["#243F46", "#A0C6D0"],
  ["#8C5F16", "#FFF1D6"],
  ["#FFC25E", "#192E32"],
  ["#54838F", "#FFF9EF"],
  ["#A0C6D0", "#192E32"],
  ["#F1E4C8", "#8C5F16"],
  ["#2f4d55", "#FFC25E"],
  ["#6B4A22", "#FFC25E"],
  ["#3d5f55", "#F5EFE3"],
];

function hash(n: number): number {
  let x = (n * 2654435761) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519) >>> 0;
  x ^= x >>> 13;
  return x >>> 0;
}

export type Look = {
  background: string;
  color: string;
  height: number;
  width: number;
};

/** Spine size grows a little with the book's length. */
export function lookFor(id: number, wordCount: number): Look {
  const h = hash(id);
  const [background, color] = PALETTE[h % PALETTE.length];
  const thickness = Math.min(1, wordCount / 200_000);
  return {
    background,
    color,
    height: 190 + (h % 50),
    width: Math.round(40 + thickness * 26),
  };
}

export function byline(authors: string[]): string {
  if (authors.length === 0) return "Unknown author";
  if (authors.length <= 2) return authors.join(" & ");
  return `${authors[0]} and others`;
}

export function readingMinutes(words: number): number {
  return Math.max(1, Math.round(words / 250));
}

const SECTION = /\b(chapter|letter|book|part|volume|canto|act|scene|stave|adventure)\b|^[ivxlc]+\.?$/i;

/** The first section that looks like the start of the story itself. */
export function firstChapter<T extends { title: string }>(chapters: T[]): T | undefined {
  return chapters.find((c) => SECTION.test(c.title.trim())) ?? chapters.find((c) => c.title !== "Front matter") ?? chapters[0];
}
