import { describe, expect, it } from "vitest";
import { placeTutorial, type TutorialRect } from "@/lib/tutorial-layout";

function checkPlacement(viewport: TutorialRect, targets: TutorialRect[]) {
  const box = placeTutorial(viewport, targets);
  expect(box.left).toBeGreaterThanOrEqual(viewport.left + 16);
  expect(box.top).toBeGreaterThanOrEqual(viewport.top + 16);
  expect(box.left + box.width).toBeLessThanOrEqual(viewport.left + viewport.width - 16);
  expect(box.top + box.height).toBeLessThanOrEqual(viewport.top + viewport.height - 16);
  for (const target of targets) {
    expect(box.left + box.width <= target.left - 16 || box.left >= target.left + target.width + 16 || box.top + box.height <= target.top - 16 || box.top >= target.top + target.height + 16).toBe(true);
  }
  expect(box.width).toBeGreaterThanOrEqual(280);
  expect(box.height).toBeGreaterThanOrEqual(200);
}

describe("Tutorial placement", () => {
  it("keeps the box on a tablet without covering the edit button or its ring", () => {
    checkPlacement({ left: 0, top: 0, width: 985, height: 727 }, [{ left: 668, top: 180, width: 108, height: 36 }]);
  });
  it("fits above or below a phone card instead of covering it", () => {
    checkPlacement({ left: 0, top: 0, width: 390, height: 844 }, [{ left: 24, top: 360, width: 342, height: 82 }]);
  });
  it("avoids both the sound and settings controls", () => {
    checkPlacement({ left: 0, top: 0, width: 390, height: 844 }, [{ left: 12, top: 724, width: 114, height: 44 }, { left: 310, top: 792, width: 64, height: 40 }]);
  });
  it("honors the visible viewport after a mobile viewport change", () => {
    checkPlacement({ left: 0, top: 120, width: 390, height: 500 }, [{ left: 24, top: 480, width: 342, height: 82 }]);
  });
});