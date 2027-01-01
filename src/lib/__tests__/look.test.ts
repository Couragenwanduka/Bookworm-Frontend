import { describe, expect, it } from "vitest";
import { byline, firstChapter, lookFor, readingMinutes } from "../look";

describe("lookFor", () => {
  it("gives the same book the same look every time", () => {
    expect(lookFor(42, 90_000)).toEqual(lookFor(42, 90_000));
  });

  it("makes longer books thicker, within limits", () => {
    expect(lookFor(1, 10_000).width).toBeLessThan(lookFor(1, 180_000).width);
    expect(lookFor(1, 5_000_000).width).toBe(66);
  });
});

describe("firstChapter", () => {
  it("skips title pages and prefaces", () => {
    const toc = [{ title: "Front matter" }, { title: "PRIDE. and PREJUDICE" }, { title: "Chapter I." }];
    expect(firstChapter(toc)?.title).toBe("Chapter I.");
  });

  it("finds letters, acts and bare numerals", () => {
    expect(firstChapter([{ title: "Preface" }, { title: "Letter 1" }])?.title).toBe("Letter 1");
    expect(firstChapter([{ title: "Dramatis Personæ" }, { title: "Act I · Scene I." }])?.title).toBe("Act I · Scene I.");
    expect(firstChapter([{ title: "Contents note" }, { title: "IV." }])?.title).toBe("IV.");
  });

  it("falls back to the first section that is not front matter", () => {
    expect(firstChapter([{ title: "Front matter" }, { title: "Down the Rabbit-Hole" }])?.title).toBe("Down the Rabbit-Hole");
  });
});

describe("byline and readingMinutes", () => {
  it("formats authors", () => {
    expect(byline([])).toBe("Unknown author");
    expect(byline(["A", "B"])).toBe("A & B");
    expect(byline(["A", "B", "C"])).toBe("A and others");
  });

  it("never says zero minutes", () => {
    expect(readingMinutes(10)).toBe(1);
    expect(readingMinutes(2500)).toBe(10);
  });
});
