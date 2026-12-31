export type TutorialRect = { left: number; top: number; width: number; height: number };

// Find a readable rectangle inside the visible screen, excluding every target
// plus its highlight ring. Coordinates also support a phone's visual viewport.
export function placeTutorial(viewport: TutorialRect, targets: TutorialRect[]): TutorialRect {
  const margin = 16;
  const gap = 16;
  const left = viewport.left + margin;
  const top = viewport.top + margin;
  const right = viewport.left + viewport.width - margin;
  const bottom = viewport.top + viewport.height - margin;
  const obstacles = targets.map(rect => ({
    left: rect.left - gap, top: rect.top - gap,
    right: rect.left + rect.width + gap, bottom: rect.top + rect.height + gap,
  })).filter(rect => rect.right > left && rect.left < right && rect.bottom > top && rect.top < bottom);
  const xs = [...new Set([left, right, ...obstacles.flatMap(rect => [Math.max(left, rect.left), Math.min(right, rect.right)])])].sort((a, b) => a - b);
  const ys = [...new Set([top, bottom, ...obstacles.flatMap(rect => [Math.max(top, rect.top), Math.min(bottom, rect.bottom)])])].sort((a, b) => a - b);
  const preferredWidth = Math.min(440, right - left);
  let best = { left, top, width: preferredWidth, height: Math.min(480, bottom - top) };
  let bestScore = -1;
  for (const x1 of xs) for (const x2 of xs) for (const y1 of ys) for (const y2 of ys) {
    if (x2 <= x1 || y2 <= y1) continue;
    if (obstacles.some(rect => x1 < rect.right && x2 > rect.left && y1 < rect.bottom && y2 > rect.top)) continue;
    const width = Math.min(preferredWidth, x2 - x1);
    const height = Math.min(480, y2 - y1);
    // Narrow strips are much less readable than a wider, scrollable guide.
    const readability = Math.min(1, width / Math.min(320, preferredWidth));
    const score = width * height * readability ** 3;
    if (score > bestScore) {
      bestScore = score;
      best = { left: x1, top: y1, width, height };
    }
  }
  return best;
}