import { describe, expect, it } from "vitest";
import { accentOf, bestVoice, rankVoices, speechChunks, voiceLabel, voiceTier } from "../speech";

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

describe("voices", () => {
  const voices = [
    { name: "Bubbles", lang: "en-US" },
    { name: "Karen", lang: "en-AU" },
    { name: "Daniel", lang: "en-GB" },
    { name: "Thomas", lang: "fr-FR" },
    { name: "Ava (Premium)", lang: "en-US" },
    { name: "Eddy (English (United Kingdom))", lang: "en-GB" },
  ];

  it("ranks natural voices first, novelty last, and drops other languages", () => {
    expect(rankVoices(voices).map((v) => v.name)).toEqual(["Ava (Premium)", "Daniel", "Karen", "Eddy (English (United Kingdom))", "Bubbles"]);
  });

  it("sorts voices into tiers", () => {
    expect(voiceTier({ name: "Google UK English Female", lang: "en-GB" })).toBe("natural");
    expect(voiceTier({ name: "Samantha (Enhanced)", lang: "en-US" })).toBe("enhanced");
    expect(voiceTier({ name: "Samantha", lang: "en-US" })).toBe("standard");
    expect(voiceTier({ name: "Grandpa (English (United States))", lang: "en-US" })).toBe("novelty");
  });

  it("names accents and tidies labels", () => {
    expect(accentOf("en-IE")).toBe("Irish");
    expect(accentOf("en_GB")).toBe("British");
    expect(voiceLabel({ name: "Reed (English (United Kingdom))", lang: "en-GB" })).toBe("Reed");
  });
});
