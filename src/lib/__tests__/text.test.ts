import { describe, expect, it } from "vitest";
import { softenOpening } from "../text";

describe("softenOpening", () => {
  it("lowers the rest of a capitalised first word", () => {
    expect(softenOpening("IT is a truth universally acknowledged")).toBe("It is a truth universally acknowledged");
    expect(softenOpening("MR. Bennet was among the earliest")).toBe("Mr. Bennet was among the earliest");
    expect(softenOpening("“MY dear Mr. Bennet,” said his lady")).toBe("“My dear Mr. Bennet,” said his lady");
  });

  it("leaves ordinary openings alone", () => {
    expect(softenOpening("I am by birth a Genevese")).toBe("I am by birth a Genevese");
    expect(softenOpening("Alice was beginning to get very tired")).toBe("Alice was beginning to get very tired");
    expect(softenOpening("")).toBe("");
  });
});
