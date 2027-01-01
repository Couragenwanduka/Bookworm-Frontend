import { describe, expect, it } from "vitest";
import { bestVoice, speechChunks } from "../speech";

describe("speechChunks", () => {
  it("keeps short paragraphs whole", () => {
    expect(speechChunks("  It is a truth.   Universally   acknowledged. ")).toEqual(["It is a truth. Universally acknowledged."]);
  });

  it("packs whole sentences up to the limit", () => {
    const chunks = speechChunks("One two three. Four five six. Seven eight nine.", 30);
    expect(chunks).toEqual(["One two three. Four five six.", "Seven eight nine."]);
    expect(chunks.every((c) => c.length <= 30)).toBe(true);
  });

  it("breaks a long sentence at a comma, then at a space", () => {
    const long = "a".repeat(20) + ", " + "b ".repeat(30) + "end.";
    const chunks = speechChunks(long, 40);
    expect(chunks.every((c) => c.length <= 41)).toBe(true);
    expect(chunks.join(" ").replace(/\s+/g, " ")).toBe(long.replace(/\s+/g, " ").trim());
  });

  it("keeps closing quotes with their sentence", () => {
    expect(speechChunks("“Hello.” She left.", 10)).toEqual(["“Hello.”", "She left."]);
  });

  it("returns nothing for empty text", () => {
    expect(speechChunks("   ")).toEqual([]);
  });
});

describe("bestVoice", () => {
  it("prefers a natural English voice and skips other languages", () => {
    const voices = [
      { name: "Thomas", lang: "fr-FR" },
      { name: "Fred", lang: "en-US" },
      { name: "Daniel (Enhanced)", lang: "en-GB" },
    ];
    expect(bestVoice(voices)).toBe(2);
    expect(bestVoice([{ name: "Thomas", lang: "fr-FR" }])).toBe(-1);
  });
});
