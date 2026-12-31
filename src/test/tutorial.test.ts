import { beforeEach, describe, expect, it } from "vitest";
import { markTutorialSeen, readTutorialSeen, shouldAutoOpenTutorial, TUTORIAL_SEEN_STORE } from "@/lib/tutorial";

describe("First-visit tutorial", () => {
  beforeEach(() => localStorage.removeItem(TUTORIAL_SEEN_STORE));

  it("opens automatically before the tutorial has been seen, but not afterward", () => {
    expect(shouldAutoOpenTutorial(null)).toBe(true);
    expect(shouldAutoOpenTutorial("seen")).toBe(false);
  });

  it("remembers on this device when the tutorial is skipped or finished", () => {
    expect(readTutorialSeen()).toBeNull();
    markTutorialSeen();
    expect(readTutorialSeen()).toBe("seen");
    expect(shouldAutoOpenTutorial(readTutorialSeen())).toBe(false);
  });
});
