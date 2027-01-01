import { beforeEach, describe, expect, it } from "vitest";
import { goalStreak, today } from "../reading-time";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  globalThis.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  } as Storage;
});

const DAY = 86_400_000;
const now = new Date(2027, 0, 10, 20).getTime();
const read = (daysAgo: number, minutes: number) => store.set(`bw-minutes-${today(now - daysAgo * DAY)}`, String(minutes * 60));

describe("goalStreak", () => {
  it("counts days in a row that met the goal", () => {
    read(0, 25);
    read(1, 20);
    read(2, 30);
    read(3, 5);
    expect(goalStreak(20, now)).toBe(3);
  });

  it("keeps yesterday's streak alive while today is still in progress", () => {
    read(0, 4);
    read(1, 20);
    read(2, 20);
    expect(goalStreak(20, now)).toBe(2);
  });

  it("is zero with no reading", () => {
    expect(goalStreak(20, now)).toBe(0);
  });
});
