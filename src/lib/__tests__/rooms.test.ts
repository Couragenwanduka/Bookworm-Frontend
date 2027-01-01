import { describe, expect, it } from "vitest";
import { aisles, matches, roomsFor } from "../rooms";

const pride = { title: "Pride and Prejudice", authors: ["Jane Austen"], subjects: ["Courtship -- Fiction", "Love stories", "Sisters -- Fiction"] };
const dracula = { title: "Dracula", authors: ["Bram Stoker"], subjects: ["Vampires -- Fiction", "Horror tales", "Gothic fiction"] };
const alice = { title: "Alice's Adventures in Wonderland", authors: ["Lewis Carroll"], subjects: ["Fantasy fiction", "Children's stories"] };

describe("roomsFor", () => {
  it("puts books in every room their subjects match", () => {
    expect(roomsFor(pride.subjects).map((r) => r.id)).toEqual(["romance", "fiction"]);
    expect(roomsFor(dracula.subjects).map((r) => r.id)).toEqual(["gothic", "fiction"]);
    expect(roomsFor(alice.subjects).map((r) => r.id)).toContain("children");
  });
  it("leaves unknown subjects out of every room", () => {
    expect(roomsFor(["Cookery"])).toEqual([]);
  });
});

describe("aisles", () => {
  it("lists only rooms that have books, in library order", () => {
    const out = aisles([pride, dracula]);
    expect(out.map((a) => a.room.id)).toEqual(["gothic", "romance", "fiction"]);
    expect(out.find((a) => a.room.id === "fiction")?.books).toHaveLength(2);
  });
});

describe("matches", () => {
  it("matches title or author words in any order, ignoring case and accents", () => {
    expect(matches(pride, "austen pride")).toBe(true);
    expect(matches({ title: "Les Misérables", authors: ["Victor Hugo"] }, "miserables")).toBe(true);
    expect(matches(pride, "stoker")).toBe(false);
  });
});
