import { describe, expect, it } from "vitest";
import { addGameWord, removeGameWord } from "@/lib/game";
describe("Game word list", () => {
  it("adds a word with English and Korean", () => {
    expect(addGameWord([], { en: " Tree ", ko: "나무" })).toEqual([{ en: "Tree", ko: "나무" }]);
  });
  it("does not add a word missing one language or already listed", () => {
    const l = [{ en: "Tree", ko: "나무" }];
    expect(addGameWord(l, { en: "Sun", ko: "" })).toBe(l);
    expect(addGameWord(l, { en: "tree", ko: "나무" })).toBe(l);
  });
  it("deletes a word", () => {
    expect(removeGameWord([{ en: "Tree", ko: "나무" }, { en: "Sun", ko: "해" }], "Tree")).toEqual([{ en: "Sun", ko: "해" }]);
  });
});
