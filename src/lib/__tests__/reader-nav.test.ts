import { describe, expect, it } from "vitest";
import { pageAt, pageCount } from "../reader-nav";

describe("page maths", () => {
  // A 660px column with a 72px gap: each page turn moves 732px.
  const step = 732;

  it("counts pages from the flow's width", () => {
    expect(pageCount(660, step, 72)).toBe(1);
    expect(pageCount(660 + step * 4, step, 72)).toBe(5);
    expect(pageCount(0, 0, 72)).toBe(1);
  });

  it("finds the page an element starts on, within bounds", () => {
    expect(pageAt(0, step, 5)).toBe(0);
    expect(pageAt(step * 2, step, 5)).toBe(2);
    expect(pageAt(step * 2 - 1, step, 5)).toBe(2); // rounding slack
    expect(pageAt(step * 9, step, 5)).toBe(4);
  });
});
